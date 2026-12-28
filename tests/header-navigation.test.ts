import assert from "node:assert/strict";
import { test } from "node:test";
import { getHeaderAccountRoutes } from "../src/lib/site-navigation";

test("pending sellers keep buyer order and profile links until approval", () => {
  assert.deepEqual(getHeaderAccountRoutes({ role: "seller", sellerStatus: "pending" }), {
    dashboardHref: "/dashboard/seller/status",
    approvedSeller: false,
    ordersHref: "/dashboard/user/orders",
    profileHref: "/dashboard/user/profile",
  });
});

test("approved sellers receive seller workspace and purchase links", () => {
  assert.deepEqual(getHeaderAccountRoutes({ role: "seller", sellerStatus: "approved" }), {
    dashboardHref: "/dashboard/seller",
    approvedSeller: true,
    ordersHref: "/dashboard/seller/purchases",
    profileHref: "/dashboard/seller/profile",
  });
});

test("administrators receive the admin dashboard route", () => {
  assert.deepEqual(getHeaderAccountRoutes({ role: "admin" }), {
    dashboardHref: "/dashboard/admin",
    approvedSeller: false,
    ordersHref: "/dashboard/user/orders",
    profileHref: "/dashboard/user/profile",
  });
});
