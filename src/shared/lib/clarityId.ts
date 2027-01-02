/** Microsoft Clarity project ids are short lowercase alphanumeric strings. */
export const parseClarityId = (value: string | undefined) => {
  const id = value?.trim() ?? "";
  return /^[a-z0-9]{6,20}$/.test(id) ? id : null;
};

/** The fund's Clarity project (public: it is printed in every page). The env var overrides it. */
export const DEFAULT_CLARITY_ID = "102jmk2hylt";

export const getClarityId = () =>
  parseClarityId(process.env.NEXT_PUBLIC_CLARITY_ID) ?? DEFAULT_CLARITY_ID;
