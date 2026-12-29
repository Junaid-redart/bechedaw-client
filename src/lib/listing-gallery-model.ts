export type ListingGallery = {
  images: string[];
  activeImage: string | null;
  activeIndex: number;
};

export function getListingGallery(images: string[], requestedIndex: number): ListingGallery {
  const usableImages = images.filter((image) => image.trim().length > 0).map((image) => image.trim());
  const activeIndex = usableImages.length === 0
    ? 0
    : Math.min(Math.max(Number.isInteger(requestedIndex) ? requestedIndex : 0, 0), usableImages.length - 1);

  return {
    images: usableImages,
    activeImage: usableImages[activeIndex] ?? null,
    activeIndex,
  };
}
