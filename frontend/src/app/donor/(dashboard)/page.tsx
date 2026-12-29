"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Button from "@/components/Button";
import { Main } from "@/components/Header";
import Progress from "@/components/Progress";
import { Empty, Failed, Loading } from "@/components/States";
import type { PublicCampaign } from "@/lib/campaigns";
import { date } from "@/lib/labels";
import { useLoad } from "@/lib/useLoad";

// The payment code is only downloaded by someone who is about to donate.
const DonateDialog = dynamic(() => import("./DonateDialog"), { ssr: false });

export default function DonorPage() {
  const { data, error, reload } = useLoad<PublicCampaign[]>("/api/donor/dashboard");
  const [chosen, setChosen] = useState<PublicCampaign | null>(null);

  return (
    <Main>
      <h1 className="text-3xl md:text-4xl">الحملات</h1>
      <p className="mb-6 mt-1">نشرتها مؤسسات تحققنا منها ووافقنا عليها.</p>
      {!data && (error ? <Failed message={error} onRetry={reload} /> : <Loading />)}
      {data?.length === 0 && <Empty title="لا توجد حملات الآن">ستظهر هنا حين تنشر مؤسسة حملة جديدة.</Empty>}
      <ul>
        {data?.map((campaign) => (
          <li key={campaign.id} className="border-t border-line py-8 md:flex md:gap-10">
            {campaign.image && (
              // A signed address that changes every time, so next/image could never reuse its copy.
              // The picture is made small when the organization uploads it.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={campaign.image}
                alt=""
                loading="lazy"
                decoding="async"
                width={640}
                height={400}
                className="mb-4 aspect-[8/5] w-full rounded-lg bg-soft object-cover md:mb-0 md:w-80 md:shrink-0 md:self-start"
              />
            )}
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h2 className="wrap-anywhere text-2xl">{campaign.title}</h2>
                <p className="text-mute">{campaign.organization.name}</p>
              </div>
              <p className="max-w-prose whitespace-pre-line wrap-anywhere">{campaign.description}</p>
              <Progress collected={campaign.collected_amount} target={campaign.target_amount} />
              {campaign.status === "ACTIVE" ? (
                <>
                  <p className="text-mute">تاريخ الانتهاء: {date(campaign.end_date)}</p>
                  <Button onClick={() => setChosen(campaign)} className="w-full sm:w-auto">
                    تبرع لهذه الحملة
                  </Button>
                </>
              ) : (
                <p className="font-semibold">اكتملت هذه الحملة ولا تستقبل تبرعات جديدة.</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {chosen && <DonateDialog campaign={chosen} onClose={() => setChosen(null)} onPaid={reload} />}
    </Main>
  );
}
