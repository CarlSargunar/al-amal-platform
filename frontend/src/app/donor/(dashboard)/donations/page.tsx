"use client";

import { ButtonLink } from "@/components/Button";
import { Main } from "@/components/Header";
import { Empty, Failed, Loading } from "@/components/States";
import Table from "@/components/Table";
import { date, money } from "@/lib/labels";
import { useLoad } from "@/lib/useLoad";

type Donation = { amount: number; refunded: number; date: string; campaign: string; organization: string };

export default function DonationsPage() {
  const { data, error, reload } = useLoad<{ donations: Donation[] }>("/api/donor/my-donations");
  // The API answers with an object in place of the list when there is no donor profile yet.
  const donations = data && (Array.isArray(data.donations) ? data.donations : []);

  return (
    <Main>
      <h1 className="mb-6 text-3xl md:text-4xl">تبرعاتي</h1>
      {!donations && (error ? <Failed message={error} onRetry={reload} /> : <Loading />)}
      {donations?.length === 0 && (
        <Empty title="لم تتبرع بعد">
          <p>يظهر كل تبرع هنا بعد أن يصلنا تأكيد الدفع.</p>
          <ButtonLink href="/donor" className="mt-4">
            تصفح الحملات
          </ButtonLink>
        </Empty>
      )}
      {donations && donations.length > 0 && (
        <Table
          caption="تبرعاتي"
          rows={donations.map((d, id) => ({ ...d, id }))}
          columns={[
            { name: "الحملة", cell: (d) => <strong className="font-semibold">{d.campaign}</strong> },
            { name: "المؤسسة", cell: (d) => d.organization },
            { name: "التاريخ", cell: (d) => date(d.date) },
            {
              name: "المبلغ",
              cell: (d) => (
                <>
                  {money(d.amount)}
                  {d.refunded > 0 && <span className="block text-mute">أُعيد منها {money(d.refunded)}</span>}
                </>
              ),
            },
          ]}
        />
      )}
    </Main>
  );
}
