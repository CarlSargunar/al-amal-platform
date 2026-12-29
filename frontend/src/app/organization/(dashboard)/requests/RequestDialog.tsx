"use client";

import { useState } from "react";
import Button, { ButtonLink } from "@/components/Button";
import Dialog from "@/components/Dialog";
import { Select } from "@/components/Field";
import { Alert, Failed, Loading } from "@/components/States";
import { toast } from "@/components/Toast";
import { errorText, put } from "@/lib/api";
import { describeItem, limb, useOrganization, type OrgRequest, type StockItem } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";
import PatientDetails from "../PatientDetails";

type Step = "details" | "deliver" | "release";

export default function RequestDialog({
  request,
  onClose,
  onSaved,
}: {
  request: OrgRequest;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>("details");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { patient, status } = request;

  const save = async (change: object, message: string) => {
    setBusy(true);
    setError(undefined);
    try {
      await put(`/api/requests/${request.id}/status`, change);
      toast(message);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  const back = (
    <Button look="line" disabled={busy} onClick={() => setStep("details")} className="w-full">
      رجوع
    </Button>
  );

  return (
    <Dialog title={patient.name} onClose={onClose}>
      {step === "details" && (
        <>
          <PatientDetails request={request} />
          {error && <Alert>{error}</Alert>}
          {status !== "COMPLETED" && (
            <div className="mt-6 space-y-3">
              {status !== "ASSIGNED" && (
                <Button
                  busy={busy}
                  className="w-full"
                  onClick={() => save({ status: "ASSIGNED" }, "سيرى المريض أن طرفاً خُصّص له.")}
                >
                  اخترنا طرفاً له
                </Button>
              )}
              <Button
                look={status === "ASSIGNED" ? "main" : "line"}
                disabled={busy}
                className="w-full"
                onClick={() => setStep("deliver")}
              >
                سلّمنا الطرف
              </Button>
              <Button look="line" disabled={busy} className="w-full" onClick={() => setStep("release")}>
                لا نستطيع متابعة الطلب
              </Button>
            </div>
          )}
        </>
      )}
      {step === "deliver" && (
        <Deliver
          type={patient.disability_type}
          busy={busy}
          error={error}
          onSave={(inventory_id) =>
            save({ status: "COMPLETED", inventory_id }, "سجّلنا التسليم وأنقصنا الطرف من المخزون.")
          }
          back={back}
        />
      )}
      {step === "release" && (
        <div className="space-y-4">
          <p>سيعود الطلب إلى قائمة الطلبات الجديدة لتتمكن مؤسسة أخرى من قبوله.</p>
          {error && <Alert>{error}</Alert>}
          <Button
            look="danger"
            busy={busy}
            className="w-full"
            onClick={() => save({ status: "PENDING" }, "عاد الطلب إلى الطلبات الجديدة.")}
          >
            إعادة الطلب
          </Button>
          {back}
        </div>
      )}
    </Dialog>
  );
}

function Deliver({
  type,
  busy,
  error,
  onSave,
  back,
}: {
  type: string;
  busy: boolean;
  error?: string;
  onSave: (id: number) => void;
  back: React.ReactNode;
}) {
  const { id } = useOrganization();
  const stock = useLoad<StockItem[]>(`/api/prosthetics/${id}/recent/inventory`);
  const [chosen, setChosen] = useState("");
  const [missing, setMissing] = useState(false);
  const available = stock.data?.filter((item) => item.name === type && item.quantity > 0);

  if (!available) return stock.error ? <Failed message={stock.error} onRetry={stock.reload} /> : <Loading />;
  if (available.length === 0)
    return (
      <div className="space-y-4">
        <p>لا يوجد في مخزونكم طرف من نوع «{limb(type)}». أضيفوه أولاً ثم سجّلوا التسليم.</p>
        <ButtonLink href="/organization/inventory" className="w-full">
          فتح المخزون
        </ButtonLink>
        {back}
      </div>
    );

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setMissing(!chosen);
        if (chosen) onSave(Number(chosen));
      }}
    >
      <Select
        label={`أي طرف سلّمتم؟ (${limb(type)})`}
        options={Object.fromEntries(available.map((i) => [i.id, `${describeItem(i)} (المتوفر: ${i.quantity})`]))}
        value={chosen}
        onChange={(e) => setChosen(e.target.value)}
        error={missing && !chosen ? "اختر الطرف" : undefined}
      />
      <p>ينقص المخزون بواحد ويكتمل الطلب. لا يمكن التراجع بعد التأكيد.</p>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" busy={busy} className="w-full">
        تأكيد التسليم
      </Button>
      {back}
    </form>
  );
}
