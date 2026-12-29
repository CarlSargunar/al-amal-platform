"use client";

import { useState } from "react";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import { Input, Select } from "@/components/Field";
import { Main } from "@/components/Header";
import { Alert, Empty, Failed, Loading } from "@/components/States";
import Table from "@/components/Table";
import { toast } from "@/components/Toast";
import { errorText, post } from "@/lib/api";
import { date, LIMBS } from "@/lib/labels";
import { describeItem, limb, useOrganization, type StockItem } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";

type Granted = StockItem & { requests: { patient: { name: string } | null }[] };

export default function InventoryPage() {
  const { id } = useOrganization();
  const stock = useLoad<StockItem[]>(`/api/prosthetics/${id}/recent/inventory`);
  const granted = useLoad<Granted[]>(`/api/prosthetics/organization/${id}/granted`);
  const [open, setOpen] = useState<StockItem | "new" | null>(null);

  const items = stock.data && [...stock.data].sort((a, b) => a.id - b.id);
  const given = granted.data?.flatMap((item) =>
    item.requests.map((r, i) => ({ id: `${item.id}-${i}`, item, patient: r.patient?.name ?? "" }))
  );

  return (
    <Main>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl md:text-4xl">المخزون</h1>
        <Button onClick={() => setOpen("new")}>إضافة طرف</Button>
      </div>
      {stock.error ? <Failed message={stock.error} onRetry={stock.reload} /> : !items && <Loading />}
      {items?.length === 0 && <Empty title="المخزون فارغ">أضيفوا الأطراف المتوفرة لديكم لتتمكنوا من تسليمها.</Empty>}
      {items && items.length > 0 && (
        <Table
          caption="الأطراف المتوفرة"
          rows={items}
          columns={[
            { name: "الطرف", cell: (i) => <strong className="font-semibold">{limb(i.name)}</strong> },
            { name: "التفاصيل", cell: describeItem },
            { name: "الكمية", cell: (i) => (i.quantity > 0 ? i.quantity : "نفد") },
            { name: "آخر تحديث", cell: (i) => date(i.updated_at) },
            {
              name: "الإجراء",
              action: true,
              cell: (i) => (
                <Button look="line" onClick={() => setOpen(i)} aria-label={`تعديل ${limb(i.name)}، ${describeItem(i)}`}>
                  تعديل
                </Button>
              ),
            },
          ]}
        />
      )}

      <section className="mt-12">
        <h2 className="mb-4 text-2xl">أطراف سلّمتموها</h2>
        {granted.error ? <Failed message={granted.error} onRetry={granted.reload} /> : !given && <Loading rows={1} />}
        {given?.length === 0 && <Empty title="لم تسجّلوا أي تسليم بعد" />}
        {given && given.length > 0 && (
          <Table
            caption="أطراف سلّمتموها"
            rows={given}
            columns={[
              { name: "المريض", cell: (g) => <strong className="font-semibold">{g.patient}</strong> },
              { name: "الطرف", cell: (g) => limb(g.item.name) },
              { name: "التفاصيل", cell: (g) => describeItem(g.item) },
            ]}
          />
        )}
      </section>

      {open && (
        <ItemDialog
          item={open === "new" ? null : open}
          all={items ?? []}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            stock.reload();
          }}
        />
      )}
    </Main>
  );
}

const COLOURS = ["أبيض", "أسود"];
const SIZES = ["S", "M", "L", "XL"];
const MATERIALS = ["الكربون", "الألمنيوم", "البلاستيك", "الحديد"];
const options = (values: string[], current = "") =>
  Object.fromEntries([...new Set([...values, current])].filter(Boolean).map((v) => [v, v]));

function ItemDialog({
  item,
  all,
  onClose,
  onSaved,
}: {
  item: StockItem | null;
  all: StockItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [details, setDetails] = useState<Record<string, string>>(item?.details ?? {});
  const [errors, setErrors] = useState<{ name?: string; quantity?: string }>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const run = async (path: string, data: object, message: string) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await post(path, data);
      toast(message);
      onSaved();
    } catch (err) {
      setProblem(errorText(err));
      setBusy(false);
    }
  };

  const save = () => {
    const found = {
      ...(name ? {} : { name: "اختر الطرف" }),
      ...(/^\d{1,5}$/.test(quantity) ? {} : { quantity: "اكتب عدداً صحيحاً، مثل 3" }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const data = {
      name,
      quantity: Number(quantity),
      details: Object.fromEntries(Object.entries(details).filter(([, value]) => value)),
    };
    const twin = all.find((i) => i.id !== item?.id && i.name === name && describeItem(i) === describeItem(data));
    if (twin) {
      setProblem("هذا الطرف موجود بالتفاصيل نفسها. عدّلوا كميته بدلاً من إضافته مرة أخرى.");
      return;
    }
    if (item) run("/api/prosthetics/update", { id: item.id, ...data }, "حفظنا التعديل");
    else run("/api/prosthetics/create", data, "أضفنا الطرف إلى المخزون");
  };

  const detail = (key: string) => ({
    value: details[key] ?? "",
    empty: "غير محدد",
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setDetails((d) => ({ ...d, [key]: value }));
    },
  });

  if (item && removing)
    return (
      <Dialog title="حذف من المخزون" onClose={onClose}>
        <div className="space-y-4">
          <p>
            سيُحذف «{limb(item.name)}» ({describeItem(item)}) من المخزون. لا يمكن التراجع.
          </p>
          {problem && <Alert>{problem}</Alert>}
          <Button
            look="danger"
            busy={busy}
            className="w-full"
            onClick={() => run("/api/prosthetics/delete", { id: item.id }, "حذفنا الطرف من المخزون")}
          >
            حذف
          </Button>
          <Button look="line" disabled={busy} className="w-full" onClick={() => setRemoving(false)}>
            رجوع
          </Button>
        </div>
      </Dialog>
    );

  return (
    <Dialog title={item ? "تعديل الطرف" : "إضافة طرف"} onClose={onClose}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Select
          label="الطرف"
          options={LIMBS}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={name ? undefined : errors.name}
        />
        <Input
          label="الكمية"
          inputMode="numeric"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          error={errors.quantity}
        />
        <Select label="المقاس (اختياري)" options={options(SIZES, item?.details?.size)} {...detail("size")} />
        <Select label="اللون (اختياري)" options={options(COLOURS, item?.details?.color)} {...detail("color")} />
        <Select label="المادة (اختياري)" options={options(MATERIALS, item?.details?.material)} {...detail("material")} />
        {problem && <Alert>{problem}</Alert>}
        <Button type="submit" busy={busy} busyText="جارٍ الحفظ" className="w-full">
          حفظ
        </Button>
        {item && (
          <Button look="danger" disabled={busy} className="w-full" onClick={() => setRemoving(true)}>
            حذف من المخزون
          </Button>
        )}
      </form>
    </Dialog>
  );
}
