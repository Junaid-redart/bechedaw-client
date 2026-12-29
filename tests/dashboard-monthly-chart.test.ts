import assert from "node:assert/strict";
import { test } from "node:test";
import { isDashboardChartEmpty, type DashboardMonthMetric } from "../src/components/marketplace/dashboard-monthly-chart";

const series = [
  { key: "orders" as const, label: "Orders" },
  { key: "revenue" as const, label: "Amount paid" },
];

test("buyer chart treats missing backend rows as an empty state", () => {
  assert.equal(isDashboardChartEmpty([], series), true);
});

test("buyer chart treats real all-zero backend metrics as an empty state", () => {
  const row: DashboardMonthMetric = {
    _id: "2026-12", label: "Dec", orders: 0, revenue: 0, applications: 0, approvals: 0, listings: 0,
  };
  assert.equal(isDashboardChartEmpty([row], series), true);
});

test("buyer chart renders when any returned backend metric is nonzero", () => {
  const row: DashboardMonthMetric = {
    _id: "2026-12", label: "Dec", orders: 1, revenue: 0, applications: 0, approvals: 0, listings: 0,
  };
  assert.equal(isDashboardChartEmpty([row], series), false);
});
