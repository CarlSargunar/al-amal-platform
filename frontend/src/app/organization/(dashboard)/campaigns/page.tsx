"use client";

import { useState } from "react";
import Button from "@/components/Button";
import { Main } from "@/components/Header";
import Progress from "@/components/Progress";
import { Empty, Failed, Loading } from "@/components/States";
import { CAMPAIGN_STATUS, type OwnCampaign } from "@/lib/campaigns";
import { date } from "@/lib/labels";
import { useOrganization } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";
import CampaignDialog from "./CampaignDialog";

export default function CampaignsPage() {
  const { id } = useOrganization();
  const { data, error, reload } = useLoad<OwnCampaign[]>(`/api/campaigns/${id}`);
  const [open, setOpen] = useState<OwnCampaign | "new" | null>(null);

  return (
    <Main>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl md:text-4xl">الحملات</h1>
        <Button onClick={() => setOpen("new")}>حملة جديدة</Button>
      </div>
      {error ? <Failed message={error} onRetry={reload} /> : !data && <Loading />}
      {data?.length === 0 && <Empty title="لم تنشروا أي حملة بعد">تظهر الحملة للمتبرعين فور نشرها.</Empty>}
      <ul>
        {data?.map((campaign) => (
          <li key={campaign.id} className="grid gap-4 border-t border-line py-6 md:grid-cols-[1.3fr_1fr_auto] md:items-center md:gap-10">
            <div className="min-w-0">
              <h2 className="wrap-anywhere text-xl">{campaign.title}</h2>
              <p className="text-mute">
                {CAMPAIGN_STATUS[campaign.status]}، من {date(campaign.start_date)} إلى {date(campaign.end_date)}
              </p>
            </div>
            <Progress collected={campaign.collected_amount} target={campaign.target_amount} />
            <Button look="line" onClick={() => setOpen(campaign)} aria-label={`تعديل ${campaign.title}`}>
              تعديل
            </Button>
          </li>
        ))}
      </ul>
      {open && (
        <CampaignDialog
          campaign={open === "new" ? null : open}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            reload();
          }}
        />
      )}
    </Main>
  );
}
