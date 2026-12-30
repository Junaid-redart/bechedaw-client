export function getRegistrationRoleData(isSellerRegistration: boolean) {
  return {
    role: isSellerRegistration ? "seller" as const : "user" as const,
    sellerStatus: isSellerRegistration ? "pending" as const : "none" as const,
  };
}
