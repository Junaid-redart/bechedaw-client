export type DashboardRole = "user" | "seller" | "admin" | string;

export interface DashboardNavigationItem {
  label: string;
  href: string;
}

const buyerLinks: DashboardNavigationItem[] = [
  { label: "Buyer overview", href: "/dashboard/user" },
  { label: "Notifications", href: "/dashboard/notifications" },
  { label: "Orders", href: "/dashboard/user/orders" },
  { label: "Payments", href: "/dashboard/user/payments" },
  { label: "Reviews", href: "/dashboard/user/reviews" },
  { label: "Shopping assistant", href: "/dashboard/user/assistant" },
  { label: "Wishlist", href: "/dashboard/user/wishlist" },
  { label: "Profile", href: "/dashboard/user/profile" },
];

const sellerLinks: DashboardNavigationItem[] = [
  { label: "Seller overview", href: "/dashboard/seller" },
  { label: "Notifications", href: "/dashboard/notifications" },
  { label: "Listings", href: "/dashboard/seller/listings" },
  { label: "Create listing", href: "/dashboard/seller/listings/create" },
  { label: "Sales and orders", href: "/dashboard/seller/sales" },
  { label: "Payments", href: "/dashboard/seller/payments" },
  { label: "Purchases", href: "/dashboard/seller/purchases" },
  { label: "Seller profile", href: "/dashboard/seller/profile" },
];

const adminLinks: DashboardNavigationItem[] = [
  { label: "Admin overview", href: "/dashboard/admin" },
  { label: "Notifications", href: "/dashboard/notifications" },
  { label: "Listings", href: "/dashboard/admin/listings" },
  { label: "Orders", href: "/dashboard/admin/orders" },
  { label: "Categories", href: "/dashboard/admin/categories" },
  { label: "Reviews", href: "/dashboard/admin/reviews" },
  { label: "Users", href: "/dashboard/admin/users" },
  { label: "Sellers", href: "/dashboard/admin/sellers" },
  { label: "Transactions", href: "/dashboard/admin/transactions" },
];

export function getDashboardNavigation(
  role: DashboardRole,
  sellerStatus?: string,
): DashboardNavigationItem[] {
  if (role === "admin") return adminLinks;
  if (role === "seller" && sellerStatus === "approved") {
    return [...sellerLinks, ...buyerLinks.slice(1)];
  }
  if (role === "seller") {
    return [...buyerLinks, { label: "Seller application status", href: "/dashboard/seller/status" }];
  }
  return [
    ...buyerLinks,
    ...(sellerStatus === "pending"
      ? [{ label: "Seller application status", href: "/dashboard/seller/status" }]
      : [{ label: "Become a seller", href: "/dashboard/user/become-seller" }]),
  ];
}

export function getActiveDashboardHref(
  pathname: string,
  items: readonly DashboardNavigationItem[],
): string | null {
  return [...items]
    .sort((left, right) => right.href.length - left.href.length)
    .find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))?.href ?? null;
}

export function getDashboardProfileHref(role: DashboardRole, sellerStatus?: string): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller" && sellerStatus === "approved") return "/dashboard/seller/profile";
  if (role === "seller") return "/dashboard/seller/status";
  return "/dashboard/user/profile";
}
