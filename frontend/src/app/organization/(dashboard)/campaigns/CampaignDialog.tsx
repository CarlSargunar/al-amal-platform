"use client";

import { useState } from "react";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import { FileInput, Input, Select, Textarea } from "@/components/Field";
import { Alert } from "@/components/States";
import { toast } from "@/components/Toast";
import { ApiError, del, errorText, post, put } from "@/lib/api";
import { CAMPAIGN_STATUS, type OwnCampaign } from "@/lib/campaigns";
import { IMAGE_TYPES, shrinkImage, uploadFile } from "@/lib/upload";

const day = (value?: string) => (value ?? new Date().toISOString()).slice(0, 10);

export default function CampaignDialog({
  campaign,
  onClose,
  onSaved,
}: {
  campaign: OwnCampaign | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    title: campaign?.title ?? "",
    description: campaign?.description ?? "",
    target: campaign ? String(campaign.target_amount) : "",
    start: day(campaign?.start_date),
    end: campaign ? day(campaign.end_date) : "",
    status: campaign?.status ?? "ACTIVE",
  });
  type Key = keyof typeof values;
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Key | "photo", string>>>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const field = (key: Key) => ({
    value: values[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setValues((v) => ({ ...v, [key]: value }));
      setErrors((old) => ({ ...old, [key]: undefined }));
    },
  });

  const run = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await work();
      toast(message);
      onSaved();
    } catch (err) {
      setProblem(errorText(err));
      setBusy(false);
    }
  };

  const save = () => {
    const { title, description, target, start, end, status } = values;
    const found = {
      ...(title.trim() ? {} : { title: "اكتب عنوان الحملة" }),
      ...(description.trim() ? {} : { description: "اكتب وصفاً قصيراً" }),
      ...(/^[1-9]\d{0,8}$/.test(target) ? {} : { target: "اكتب مبلغاً صحيحاً بالدولار، مثل 5000" }),
      ...(start ? {} : { start: "اختر تاريخ البداية" }),
      ...(end && end >= start ? {} : { end: "اختر تاريخاً بعد البداية" }),
      ...(!photo || IMAGE_TYPES.includes(photo.type) ? {} : { photo: "اختر صورة JPEG أو PNG" }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    run(async () => {
      const image = photo && (await uploadFile("/api/campaigns/upload-url", await shrinkImage(photo), IMAGE_TYPES));
      const data = {
        title: title.trim(),
        description: description.trim(),
        target_amount: Number(target),
        start_date: start,
        end_date: end,
        status,
        ...(image ? { image } : {}),
      };
      if (campaign) await put(`/api/campaigns/${campaign.id}`, data);
      else await post("/api/campaigns", data);
    }, campaign ? "حفظنا التعديل" : "نشرنا الحملة");
  };

  const remove = () =>
    run(async () => {
      try {
        await del(`/api/campaigns/${campaign!.id}`);
      } catch (err) {
        // The database keeps every campaign that has donations.
        if (err instanceof ApiError && err.status >= 400)
          throw new ApiError(err.status, "تعذر حذف الحملة. إن كانت قد استقبلت تبرعات فغيّروا حالتها إلى «متوقفة».");
        throw err;
      }
    }, "حذفنا الحملة");

  if (campaign && removing)
    return (
      <Dialog title="حذف الحملة" onClose={onClose}>
        <div className="space-y-4">
          <p>ستُحذف «{campaign.title}» ولن تظهر للمتبرعين. لا يمكن التراجع.</p>
          {problem && <Alert>{problem}</Alert>}
          <Button look="danger" busy={busy} className="w-full" onClick={remove}>
            حذف
          </Button>
          <Button look="line" disabled={busy} className="w-full" onClick={() => setRemoving(false)}>
            رجوع
          </Button>
        </div>
      </Dialog>
    );

  return (
    <Dialog title={campaign ? "تعديل الحملة" : "حملة جديدة"} onClose={onClose}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Input label="العنوان" {...field("title")} />
        <Textarea label="الوصف" hint="ما الذي سيوفره التبرع؟ لا تذكروا أسماء المرضى." {...field("description")} />
        <Input label="المبلغ المستهدف بالدولار" inputMode="numeric" dir="ltr" {...field("target")} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="البداية" type="date" {...field("start")} />
          <Input label="النهاية" type="date" {...field("end")} />
        </div>
        {campaign && <Select label="الحالة" options={CAMPAIGN_STATUS} {...field("status")} />}
        <FileInput
          label="صورة (اختياري)"
          hint={campaign?.image ? "اتركوها فارغة لإبقاء الصورة الحالية." : "JPEG أو PNG. نصغّرها لتفتح بسرعة."}
          accept={IMAGE_TYPES}
          file={photo}
          onChange={setPhoto}
          error={errors.photo}
        />
        {problem && <Alert>{problem}</Alert>}
        <Button type="submit" busy={busy} busyText="جارٍ الحفظ" className="w-full">
          {campaign ? "حفظ" : "نشر الحملة"}
        </Button>
        {campaign && (
          <Button look="danger" disabled={busy} className="w-full" onClick={() => setRemoving(true)}>
            حذف الحملة
          </Button>
        )}
      </form>
    </Dialog>
  );
}
