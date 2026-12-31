import { CampaignHeader } from "../campaign-header";
import { ChannelLinks } from "../channel-links";
import { getPublishedCampaign } from "../get-published-campaign";

export default async function LinksPage({ params }: PageProps<"/admin/campaigns/[id]/links">) {
  const campaign = await getPublishedCampaign((await params).id);
  return (
    <>
      <CampaignHeader campaign={campaign} tab="links" />
      <ChannelLinks links={campaign.links} />
    </>
  );
}
