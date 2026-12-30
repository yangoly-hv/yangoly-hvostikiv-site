const giftFields = `
  _id,
  _createdAt,
  "slug": slug.current,
  title,
  category,
  priceUah,
  allowCustomAmount,
  minAmountUah,
  image,
  shortDescription,
  why,
  recipient,
  isUrgent,
  sortOrder
`;

export const activeGiftsQuery = `
  *[_type == "gift" && isActive != false && defined(slug.current)]
    | order(coalesce(sortOrder, 999) asc, _createdAt asc){ ${giftFields} }
`;

export const giftBySlugQuery = `
  *[_type == "gift" && isActive != false && slug.current == $slug][0]{ ${giftFields} }
`;

const purchaseFields = `
  _id,
  giftTitle,
  "giftSlug": gift->slug.current,
  quantity,
  amountUah,
  donorName,
  isAnonymous,
  comment,
  shelterReply,
  donorPhoto,
  reportPhotos,
  paidAt,
  confirmedAt
`;

/** Purchases the manager confirmed in the Studio. */
export const confirmedPurchasesQuery = `
  *[_type == "giftPurchase" && status == "confirmed"]
    | order(coalesce(confirmedAt, paidAt) desc)[0...400]{ ${purchaseFields} }
`;

export const giftPurchasesForGiftQuery = `
  *[_type == "giftPurchase" && status == "confirmed" && gift._ref == $giftId]
    | order(coalesce(confirmedAt, paidAt) desc)[0...12]{ ${purchaseFields} }
`;

const reportFields = `
  _id,
  "slug": slug.current,
  periodStart,
  periodEnd,
  items[]{ giftTitle, count, amountUah },
  catalogUah,
  donationsUah,
  purchasesCount,
  paymentsCount,
  photos,
  note
`;

export const giftReportsQuery = `
  *[_type == "giftReport" && defined(slug.current)] | order(periodEnd desc)[0...24]{ ${reportFields} }
`;

