/** Microsoft Clarity project ids are short lowercase alphanumeric strings. */
export const parseClarityId = (value: string | undefined) => {
  const id = value?.trim() ?? "";
  return /^[a-z0-9]{6,20}$/.test(id) ? id : null;
};

export const getClarityId = () => parseClarityId(process.env.NEXT_PUBLIC_CLARITY_ID);
