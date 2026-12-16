/** Set only to verified business information approved for public display. */
export function getPublicSellerInfo() {
  return {
    name: process.env.KF_PUBLIC_SELLER_NAME?.trim(),
    address: process.env.KF_PUBLIC_SELLER_ADDRESS?.trim(),
    phone: process.env.KF_PUBLIC_SUPPORT_PHONE?.trim(),
  };
}
