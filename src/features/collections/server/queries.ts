/**
 * Fundraisers shown on the site: switched on and not past their end date.
 * `$today` is the Kyiv calendar day, so a fundraiser ending on the 31st is still
 * shown on the 31st. Pinned (`main`) first, then sortOrder, then newest.
 */
export const activeCollectionsQuery = `
  *[
    _type == "collection" &&
    isActive != false &&
    (!defined(endDate) || endDate >= $today)
  ] | order(coalesce(main, false) desc, coalesce(sortOrder, 100000) asc, _createdAt desc){
    _id,
    "slug": slug.current,
    title,
    description,
    image{asset, crop, hotspot, alt, "url": asset->url},
    amount,
    amountCollected,
    amountCollectedOnSite,
    monobankJarUrl,
    monobankLongJarId,
    endDate
  }
`;
