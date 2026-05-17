"use client";

import { Bookmark, Heart, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Place } from "@/types";

type FavoriteRow = {
  place_id: number;
  places: Place | Place[] | null;
};

const fallbackImage =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop";

function normalizePlace(row: FavoriteRow) {
  if (Array.isArray(row.places)) {
    return row.places[0] ?? null;
  }

  return row.places;
}

function getCoverImage(place: Place) {
  return (
    place.place_images?.find((image) => image.is_cover)?.image_url ??
    place.place_images?.[0]?.image_url ??
    place.image_url ??
    fallbackImage
  );
}

function formatPrice(place: Place) {
  if (place.price_min && place.price_max) {
    return `${place.price_min / 1000}k - ${place.price_max / 1000}k`;
  }

  if (place.price_min) {
    return `Từ ${place.price_min / 1000}k`;
  }

  return "Đang cập nhật";
}

export default function FavoritesList() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadFavorites() {
    setIsLoading(true);
    setErrorMessage("");

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setNeedsLogin(true);
      setIsLoading(false);
      return;
    }

    setNeedsLogin(false);

    const response = await fetch("/api/favorites", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (!response.ok) {
      const data = (await response.json()) as { message?: string };
      setErrorMessage(data.message ?? "Chua the tai danh sach yeu thich.");
      setPlaces([]);
      setIsLoading(false);
      return;
    }

    const data = (await response.json()) as { favorites?: FavoriteRow[] };
    const rows = data.favorites ?? [];
    setPlaces(rows.map(normalizePlace).filter((place): place is Place => Boolean(place)));
    setIsLoading(false);
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadFavorites();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  async function removeFavorite(placeId: number) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setNeedsLogin(true);
      return;
    }

    const response = await fetch(`/api/favorites?placeId=${placeId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (!response.ok) {
      const data = (await response.json()) as { message?: string };
      setErrorMessage(data.message ?? "Chua the bo yeu thich.");
      return;
    }

    setPlaces((currentPlaces) =>
      currentPlaces.filter((place) => place.id !== placeId)
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-[2rem] border border-[#D8E8D8] bg-white px-6 py-16 text-center shadow-sm">
        <Loader2 className="mx-auto animate-spin text-[#006C32]" size={28} />
        <p className="mt-4 text-sm font-black text-[#647067]">
          Đang tải danh sách yêu thích...
        </p>
      </div>
    );
  }

  if (needsLogin) {
    return (
      <EmptyState
        title="Cần đăng nhập"
        description="Bạn cần đăng nhập để lưu và xem danh sách yêu thích trên nhiều thiết bị."
        actionHref="/login?next=/favorites"
        actionLabel="Đăng nhập"
      />
    );
  }

  if (errorMessage) {
    return (
      <EmptyState
        title="Chưa thể tải yêu thích"
        description={errorMessage}
        actionHref="/explore"
        actionLabel="Khám phá địa điểm"
      />
    );
  }

  if (!places.length) {
    return (
      <EmptyState
        title="Danh sách đã lưu"
        description="Bạn chưa lưu địa điểm nào. Hãy khám phá vài quán nổi bật và quay lại đây sau."
        actionHref="/explore"
        actionLabel="Khám phá địa điểm"
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-[#006C32]">
            Yêu thích
          </p>
          <h1 className="mt-1 text-3xl font-black">Danh sách đã lưu</h1>
          <p className="mt-2 text-sm font-semibold text-[#647067]">
            {places.length} địa điểm bạn đã lưu để xem lại sau.
          </p>
        </div>
        <Link
          href="/explore"
          className="text-sm font-black text-[#006C32] hover:text-[#064E3B]"
        >
          Khám phá thêm
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {places.map((place) => (
          <article
            key={place.id}
            className="group relative overflow-hidden rounded-[1.6rem] border border-[#D8E8D8] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <Link href={`/places/${place.id}`} className="block">
              <div className="relative h-44 overflow-hidden">
                <img
                  src={getCoverImage(place)}
                  alt={place.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-[#006C32] shadow-sm">
                  {place.category}
                </span>
              </div>
              <div className="p-4">
                <h2 className="text-base font-black text-[#10231A]">
                  {place.name}
                </h2>
                <p className="mt-1 text-sm font-bold text-[#647067]">
                  {place.district}
                </p>
                <div className="mt-3 flex items-center justify-end">
                  <p className="text-sm font-black text-[#006C32]">
                    {formatPrice(place)}
                  </p>
                </div>
              </div>
            </Link>

            <button
              type="button"
              aria-label={`Bỏ lưu ${place.name}`}
              onClick={() => removeFavorite(place.id)}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-red-500 shadow-sm hover:bg-red-50"
            >
              <Trash2 size={16} />
            </button>

            <div className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-500 shadow-sm">
              <Heart size={15} fill="currentColor" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="rounded-[2rem] border border-dashed border-[#D8E8D8] bg-white px-6 py-16 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006C32]">
        <Bookmark size={26} />
      </div>
      <h1 className="mt-5 text-3xl font-black">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-[#647067]">
        {description}
      </p>
      <Link
        href={actionHref}
        className="mt-6 inline-flex rounded-full bg-[#006C32] px-6 py-3 text-sm font-black text-white hover:bg-[#064E3B]"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
