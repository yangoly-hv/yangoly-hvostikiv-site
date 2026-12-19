const DONOR_PHOTO_RETENTION_MS = 48 * 60 * 60 * 1_000;
const MAX_PHOTOS_PER_RUN = 50;

/** Donor uploads that never became part of a paid gift (nothing references them). */
export const orphanDonorPhotosQuery = `
  *[
    _type == "sanity.imageAsset" &&
    source.name == "donor-upload" &&
    dateTime(_createdAt) < dateTime($before) &&
    count(*[references(^._id)]) == 0
  ] | order(_createdAt asc)[0...${MAX_PHOTOS_PER_RUN}]._id
`;

/**
 * Deletes donor photos uploaded more than 48 hours ago that no gift purchase
 * uses: the donor closed the payment page or the payment failed.
 */
export async function cleanupDonorPhotos(now = Date.now()) {
  const { default: contentClient } = await import("@/shared/lib/sanity");
  const before = new Date(now - DONOR_PHOTO_RETENTION_MS).toISOString();
  const ids = await contentClient.fetch<string[]>(orphanDonorPhotosQuery, { before });
  if (!ids?.length) return 0;
  const transaction = contentClient.transaction();
  ids.forEach((id) => transaction.delete(id));
  await transaction.commit();
  return ids.length;
}
