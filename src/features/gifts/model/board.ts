import type { BoardEntry, TopDonor } from "./types";

/** Board entries at or above the threshold, newest first. */
export const recentBoard = (entries: readonly BoardEntry[], thresholdUah: number) =>
  entries
    .filter((entry) => entry.amountUah >= thresholdUah)
    .sort((a, b) => b.date.localeCompare(a.date));

const nameKey = (name: string) => name.toLocaleLowerCase("uk").replace(/\s+/g, " ").trim();

/**
 * Top donors: confirmed purchases grouped by the donor's shown name, summed.
 * Anonymous purchases never form a donor. Only donors whose total reaches the
 * threshold are listed.
 */
export const topDonors = (entries: readonly BoardEntry[], thresholdUah: number): TopDonor[] => {
  const groups = new Map<string, TopDonor>();
  for (const entry of entries) {
    if (!entry.donorName) continue;
    const key = nameKey(entry.donorName);
    const current = groups.get(key);
    if (current) {
      current.totalUah += entry.amountUah;
      current.purchases += 1;
      if (entry.date > current.lastDate) {
        current.lastDate = entry.date;
        current.photoUrl = entry.donorPhotoUrl ?? current.photoUrl;
      }
    } else {
      groups.set(key, {
        name: entry.donorName,
        totalUah: entry.amountUah,
        purchases: 1,
        photoUrl: entry.donorPhotoUrl,
        lastDate: entry.date,
      });
    }
  }
  return [...groups.values()]
    .filter((donor) => donor.totalUah >= thresholdUah)
    .sort((a, b) => b.totalUah - a.totalUah || b.lastDate.localeCompare(a.lastDate));
};
