import assert from "node:assert/strict";
import test from "node:test";
import { getListingGallery } from "../src/lib/listing-gallery-model";

test("listing gallery returns every usable image and the requested active photo", () => {
  assert.deepEqual(getListingGallery([" /one.jpg ", "", "/two.jpg"], 1), {
    images: ["/one.jpg", "/two.jpg"],
    activeImage: "/two.jpg",
    activeIndex: 1,
  });
});

test("listing gallery safely clamps an out-of-range selection", () => {
  assert.deepEqual(getListingGallery(["/one.jpg", "/two.jpg"], 12), {
    images: ["/one.jpg", "/two.jpg"],
    activeImage: "/two.jpg",
    activeIndex: 1,
  });
});

test("empty listing gallery has no selected image", () => {
  assert.deepEqual(getListingGallery(["", "  "], -1), {
    images: [],
    activeImage: null,
    activeIndex: 0,
  });
});
