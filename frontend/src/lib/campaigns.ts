export type Campaign = {
  id: number;
  title: string;
  description: string;
  image: string | null;
  collected_amount: number;
  target_amount: number;
  start_date: string;
  end_date: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELED";
};
export type PublicCampaign = Campaign & { organization: { id: number; name: string; phone: string } };
// The organization's own list has the stored key in image, and the address in imageUrl.
export type OwnCampaign = Campaign & { imageUrl: string | null };

export const CAMPAIGN_STATUS = { ACTIVE: "نشطة", COMPLETED: "مكتملة", CANCELED: "متوقفة" };
