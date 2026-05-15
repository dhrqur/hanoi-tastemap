"use client";

import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import { useRef, useState } from "react";
import type { PlaceImage } from "@/types";

type PlaceImageGalleryProps = {
  images: PlaceImage[];
  placeName: string;
  fallbackImage?: string;
};

export default function PlaceImageGallery({
  images,
  placeName,
  fallbackImage,
}: PlaceImageGalleryProps) {
  const sortedImages = [...images].sort((first, second) => {
    if (first.is_cover !== second.is_cover) {
      return first.is_cover ? -1 : 1;
    }

    return (first.sort_order ?? 0) - (second.sort_order ?? 0);
  });
  const displayImages = sortedImages.length
    ? sortedImages
    : fallbackImage
      ? [
          {
            id: 0,
            place_id: 0,
            image_url: fallbackImage,
            alt_text: placeName,
          },
        ]
      : [];
  const [activeImage, setActiveImage] = useState(displayImages[0]);
  const thumbnailListRef = useRef<HTMLDivElement>(null);

  function scrollThumbnails(direction: "left" | "right") {
    thumbnailListRef.current?.scrollBy({
      left: direction === "left" ? -360 : 360,
      behavior: "smooth",
    });
  }

  if (!activeImage) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[1.35rem] bg-white shadow-sm">
        <img
          src={activeImage.image_url}
          alt={activeImage.alt_text ?? placeName}
          className="h-[360px] w-full object-cover md:h-[560px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />
        {activeImage.alt_text ? (
          <p className="absolute left-8 top-1/2 max-w-[260px] -translate-y-1/2 text-xl font-semibold leading-8 text-white drop-shadow md:left-10 md:text-2xl">
            {activeImage.alt_text}
          </p>
        ) : null}
        <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-black text-[#006C32] shadow-sm">
          <Images size={17} />
          {displayImages.length} ảnh
        </div>
      </div>

      {displayImages.length > 1 ? (
        <div className="relative">
          <button
            type="button"
            aria-label="Xem ảnh trước"
            onClick={() => scrollThumbnails("left")}
            className="absolute -left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#006C32] shadow-md transition hover:bg-[#DDF3E6]"
          >
            <ChevronLeft size={22} />
          </button>

          <div
            ref={thumbnailListRef}
            className="flex snap-x gap-3 overflow-x-auto scroll-smooth px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {displayImages.map((image) => {
              const isActive = image.id === activeImage.id;

              return (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(image)}
                  onMouseEnter={() => setActiveImage(image)}
                  onFocus={() => setActiveImage(image)}
                  className={`h-24 w-[120px] shrink-0 snap-start overflow-hidden rounded-xl bg-white shadow-sm transition md:h-28 md:w-[150px] ${
                    isActive
                      ? "ring-4 ring-[#C36A2D]"
                      : "hover:-translate-y-0.5 hover:shadow-md"
                  }`}
                >
                  <img
                    src={image.image_url}
                    alt={image.alt_text ?? placeName}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Xem ảnh tiếp theo"
            onClick={() => scrollThumbnails("right")}
            className="absolute -right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#006C32] shadow-md transition hover:bg-[#DDF3E6]"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
