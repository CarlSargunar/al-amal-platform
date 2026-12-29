"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import { Input } from "@/components/Field";
import { Main } from "@/components/Header";
import { Alert, Empty, Failed, Loading } from "@/components/States";
import Table from "@/components/Table";
import { toast } from "@/components/Toast";
import { ApiError, errorText, put } from "@/lib/api";
import { date } from "@/lib/labels";
import { limb, type OrgRequest } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";
import PatientDetails from "./PatientDetails";

const LIMIT = 50;

export default function NewRequestsPage() {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const { data, error, reload } = useLoad<OrgRequest[]>(
    `/api/requests/recent?limit=${LIMIT}&search=${encodeURIComponent(search)}`
  );
  const [chosen, setChosen] = useState<OrgRequest | null>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  // Waits for a pause in the typing, to save requests on a slow connection.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 400);
    return () => clearTimeout(timer);
  }, [typed]);

  const close = () => {
    setChosen(null);
    setProblem(undefined);
  };
  const accept = async (request: OrgRequest) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await put(`/api/requests/${request.id}/status`, { status: "INPROGRESS" });
      close();
      toast(`قبلتم طلب ${request.patient.name}. تجدونه في «طلبات مؤسستنا».`);
      reload();
    } catch (err) {
      const taken = err instanceof ApiError && err.status === 404;
      setProblem(taken ? "لم يعد هذا الطلب متاحاً، فقد قبلته مؤسسة أخرى." : errorText(err));
      if (taken) reload();
    }
    setBusy(false);
  };

  return (
    <Main>
      <h1 className="text-3xl md:text-4xl">الطلبات الجديدة</h1>
      <p className="mb-6 mt-1">طلبات لم تقبلها أي مؤسسة بعد. الأحدث أولاً.</p>
      <div className="mb-6 max-w-sm">
        <Input label="ابحث بالاسم أو المدينة" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </div>
      {error ? <Failed message={error} onRetry={reload} /> : !data && <Loading />}
      {data?.length === 0 &&
        (search ? (
          <Empty title="لا توجد نتائج">جرّب اسماً أو مدينة أخرى.</Empty>
        ) : (
          <Empty title="لا توجد طلبات جديدة الآن">يظهر هنا كل طلب جديد فور إرساله.</Empty>
        ))}
      {data && data.length > 0 && (
        <Table
          caption="الطلبات الجديدة"
          rows={data}
          columns={[
            { name: "الاسم", cell: (r) => <strong className="font-semibold">{r.patient.name}</strong> },
            { name: "الطرف المطلوب", cell: (r) => limb(r.patient.disability_type) },
            { name: "العمر", cell: (r) => r.patient.age },
            { name: "المدينة", cell: (r) => r.patient.city },
            { name: "تاريخ الطلب", cell: (r) => date(r.created_at) },
            {
              name: "الإجراء",
              action: true,
              cell: (r) => (
                <Button look="line" onClick={() => setChosen(r)} aria-label={`عرض طلب ${r.patient.name}`}>
                  عرض
                </Button>
              ),
            },
          ]}
        />
      )}
      {data?.length === LIMIT && <p className="mt-4 text-mute">نعرض أحدث {LIMIT} طلباً. استخدم البحث للوصول إلى غيرها.</p>}

      {chosen && (
        <Dialog title={chosen.patient.name} onClose={close}>
          <PatientDetails request={chosen} />
          <p className="my-5">عند قبول الطلب يصبح من مسؤولية مؤسستكم، ولا يظهر للمؤسسات الأخرى.</p>
          {problem && <Alert>{problem}</Alert>}
          <Button busy={busy} onClick={() => accept(chosen)} className="mt-4 w-full">
            قبول الطلب
          </Button>
        </Dialog>
      )}
    </Main>
  );
}
