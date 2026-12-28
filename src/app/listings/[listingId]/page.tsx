import type { Metadata } from "next";
import { ListingDetail } from "@/components/marketplace/listing-detail";

export const metadata: Metadata = { title: "Listing details" };

export default async function ListingDetailsPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  return <ListingDetail listingId={listingId} />;
}
