export type HeaderAccountRoutes = {
  dashboardHref: string;
  approvedSeller: boolean;
  ordersHref: string;
  profileHref: string;
};

export function getHeaderAccountRoutes(user?: { role?: string; sellerStatus?: string }): HeaderAccountRoutes {
  const approvedSeller = user?.role === "seller" && user.sellerStatus === "approved";
  const dashboardHref = user?.role === "admin"
    ? "/dashboard/admin"
    : user?.role === "seller"
      ? approvedSeller ? "/dashboard/seller" : "/dashboard/seller/status"
      : "/dashboard/user";

  return {
    dashboardHref,
    approvedSeller,
    ordersHref: approvedSeller ? "/dashboard/seller/purchases" : "/dashboard/user/orders",
    profileHref: approvedSeller ? "/dashboard/seller/profile" : "/dashboard/user/profile",
  };
}
