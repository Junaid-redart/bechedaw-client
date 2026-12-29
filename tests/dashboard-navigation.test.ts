import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getActiveDashboardHref,
  getDashboardNavigation,
  getDashboardProfileHref,
} from "../src/lib/dashboard-navigation-model";

test("buyer navigation exposes buyer routes and never admin controls", () => {
  const links = getDashboardNavigation("user");
  assert.ok(links.some((link) => link.href === "/dashboard/user/orders"));
  assert.ok(links.some((link) => link.href === "/dashboard/user/become-seller"));
  assert.ok(links.every((link) => !link.href.startsWith("/dashboard/admin")));
});

test("pending sellers retain buyer tools and only see application status", () => {
  const links = getDashboardNavigation("seller", "pending");
  assert.ok(links.some((link) => link.href === "/dashboard/user/orders"));
  assert.ok(links.some((link) => link.href === "/dashboard/seller/status"));
  assert.ok(links.every((link) => !link.href.startsWith("/dashboard/seller/listings")));
});

test("approved sellers receive seller tools and buyer purchase links", () => {
  const links = getDashboardNavigation("seller", "approved");
  assert.ok(links.some((link) => link.href === "/dashboard/seller/listings"));
  assert.ok(links.some((link) => link.href === "/dashboard/user/orders"));
  assert.ok(links.every((link) => !link.href.startsWith("/dashboard/admin")));
});

test("admin navigation is restricted to admin workspace links", () => {
  const links = getDashboardNavigation("admin");
  assert.ok(links.some((link) => link.href === "/dashboard/admin/transactions"));
  assert.ok(links.every((link) => link.href === "/dashboard/notifications" || link.href.startsWith("/dashboard/admin")));
});

test("active route selects the deepest matching navigation entry", () => {
  const links = getDashboardNavigation("user");
  assert.equal(getActiveDashboardHref("/dashboard/user/orders/abc/review", links), "/dashboard/user/orders");
  assert.equal(getActiveDashboardHref("/dashboard/user/assistant", links), "/dashboard/user/assistant");
  assert.equal(getActiveDashboardHref("/dashboard/unknown", links), null);
});

test("account link points to the current role's safe workspace", () => {
  assert.equal(getDashboardProfileHref("user"), "/dashboard/user/profile");
  assert.equal(getDashboardProfileHref("seller", "pending"), "/dashboard/seller/status");
  assert.equal(getDashboardProfileHref("seller", "approved"), "/dashboard/seller/profile");
  assert.equal(getDashboardProfileHref("admin"), "/dashboard/admin");
});
