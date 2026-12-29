"use client";

import { useState } from "react";
import Button, { ButtonLink } from "@/components/Button";
import { Main } from "@/components/Header";
import Status from "@/components/Status";
import { Empty, Failed, Loading } from "@/components/States";
import Table from "@/components/Table";
import { date } from "@/lib/labels";
import { limb, useOrganization, type OrgRequest } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";
import RequestDialog from "./RequestDialog";

export default function OurRequestsPage() {
  const { id } = useOrganization();
  const { data, error, reload } = useLoad<OrgRequest[]>(`/api/requests/${id}/recent?limit=100`);
  const [chosen, setChosen] = useState<OrgRequest | null>(null);
  // What still needs work comes first.
  const rows = data && [...data].sort((a, b) => +(a.status === "COMPLETED") - +(b.status === "COMPLETED"));

  return (
    <Main>
      <h1 className="text-3xl md:text-4xl">طلبات مؤسستنا</h1>
      <p className="mb-6 mt-1">الطلبات التي قبلتموها. ما يحتاج إلى متابعة يظهر أولاً.</p>
      {error ? <Failed message={error} onRetry={reload} /> : !rows && <Loading />}
      {rows?.length === 0 && (
        <Empty title="لم تقبلوا أي طلب بعد">
          <ButtonLink href="/organization" className="mt-4">
            عرض الطلبات الجديدة
          </ButtonLink>
        </Empty>
      )}
      {rows && rows.length > 0 && (
        <Table
          caption="طلبات مؤسستنا"
          rows={rows}
          columns={[
            { name: "الاسم", cell: (r) => <strong className="font-semibold">{r.patient.name}</strong> },
            { name: "الحالة", cell: (r) => <Status status={r.status} /> },
            { name: "الطرف المطلوب", cell: (r) => limb(r.patient.disability_type) },
            { name: "المدينة", cell: (r) => r.patient.city },
            { name: "تاريخ الطلب", cell: (r) => date(r.created_at) },
            {
              name: "الإجراء",
              action: true,
              cell: (r) => (
                <Button look="line" onClick={() => setChosen(r)} aria-label={`متابعة طلب ${r.patient.name}`}>
                  {r.status === "COMPLETED" ? "عرض" : "متابعة"}
                </Button>
              ),
            },
          ]}
        />
      )}
      {chosen && <RequestDialog request={chosen} onClose={() => setChosen(null)} onSaved={reload} />}
    </Main>
  );
}
