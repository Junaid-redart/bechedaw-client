import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { getHeaderAccountRoutes } from "../src/lib/site-navigation";

const footer = readFileSync(join(process.cwd(), "src/components/layout/site-footer.tsx"), "utf8");
const contactPage = readFileSync(join(process.cwd(), "src/app/contact/page.tsx"), "utf8");
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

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

test("footer and Contact page show the real email as a mailto link without social placeholders", () => {
  for (const markup of [footer, contactPage]) {
    assert.match(markup, /href="mailto:junaidrashid534@gmail\.com"/);
    assert.match(markup, /junaidrashid534@gmail\.com/);
    assert.doesNotMatch(markup, /Instagram|Facebook|\bX\s*[·-]\s*soon|coming soon/i);
  }
  assert.match(contactPage, /Contact Bechedaw/);
  assert.match(contactPage, /contact-content/);
  assert.match(css, /@media\s*\(max-width:\s*540px\)[\s\S]*?\.contact-content\s*\{[^}]*grid-template-columns:\s*1fr/);
});
