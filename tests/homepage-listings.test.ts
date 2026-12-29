import assert from "node:assert/strict";
import test from "node:test";
import { fetchHomepageListings } from "../src/lib/homepage-listings";
import type { PaginatedListings } from "../src/lib/marketplace-types";

const result = (ids: string[]): PaginatedListings => ({
  items: ids.map((id) => ({
    id,
    title: `Listing ${id}`,
    description: "A real public listing",
    images: [],
    price: 100,
    condition: "used",
    location: "Dhaka",
    status: "approved",
    isFeatured: id.startsWith("featured"),
    views: 0,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    category: null,
    seller: null,
  })),
  pagination: { page: 1, limit: 4, total: ids.length, totalPages: ids.length ? 1 : 0, hasPreviousPage: false, hasNextPage: false },
});

test("homepage listing loader uses featured listings when available", async () => {
  const paths: string[] = [];
  const featured = result(["featured-1"]);
  const loaded = await fetchHomepageListings(async (path) => {
    paths.push(path);
    return featured;
  });

  assert.deepEqual(paths, ["/listings?featured=true&limit=4"]);
  assert.equal(loaded, featured);
});

test("homepage listing loader falls back to public listings when none are featured", async () => {
  const paths: string[] = [];
  const publicListings = result(["approved-1", "approved-2"]);
  const loaded = await fetchHomepageListings(async (path) => {
    paths.push(path);
    return path.includes("featured=true") ? result([]) : publicListings;
  });

  assert.deepEqual(paths, ["/listings?featured=true&limit=4", "/listings?limit=4"]);
  assert.equal(loaded, publicListings);
});

test("homepage listing loader keeps the genuine empty response when both feeds are empty", async () => {
  const loaded = await fetchHomepageListings(async () => result([]));
  assert.deepEqual(loaded.items, []);
});

test("homepage listing loader propagates API failures", async () => {
  const failure = new Error("Marketplace unavailable");
  await assert.rejects(fetchHomepageListings(async () => { throw failure; }), failure);
});
