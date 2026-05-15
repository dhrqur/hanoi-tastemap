import {
  ChevronDown,
  MapPin,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import FavoriteButton from "@/app/components/FavoriteButton";
import SiteHeader from "@/app/components/SiteHeader";
import { getPlaces } from "@/models/placeModel";
import type { Place } from "@/types";

export const dynamic = "force-dynamic";

const fallbackImage =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop";

const filterGroups = [
  {
    label: "Khu vực",
    param: "district",
    defaultValue: "Tất cả khu vực",
    options: ["Ba Đình", "Đống Đa", "Cầu Giấy", "Hoàn Kiếm", "Tây Hồ"],
  },
  {
    label: "Danh mục",
    param: "category",
    defaultValue: "Tất cả danh mục",
    options: ["Cafe", "Quán ăn"],
  },
  {
    label: "Mức giá",
    param: "price",
    defaultValue: "Mọi mức giá",
    options: ["Dưới 100k", "100k - 200k", "Trên 200k"],
  },
  {
    label: "Mục đích",
    param: "purpose",
    defaultValue: "Tất cả mục đích",
    options: ["Học bài", "Đi nhóm", "Làm việc", "View đẹp"],
  },
];

type ExplorePageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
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

function matchesPrice(place: Place, price?: string) {
  if (!price) {
    return true;
  }

  const min = place.price_min ?? 0;
  const max = place.price_max ?? min;

  if (price === "Dưới 100k") {
    return min < 100000;
  }

  if (price === "100k - 200k") {
    return max >= 100000 && min <= 200000;
  }

  if (price === "Trên 200k") {
    return max > 200000;
  }

  return true;
}

function buildFilterHref(
  params: Record<string, string | string[] | undefined>,
  key: string,
  value?: string
) {
  const nextParams = new URLSearchParams();

  for (const [paramKey, paramValue] of Object.entries(params)) {
    const normalizedValue = Array.isArray(paramValue) ? paramValue[0] : paramValue;

    if (normalizedValue && paramKey !== key) {
      nextParams.set(paramKey, normalizedValue);
    }
  }

  if (value) {
    nextParams.set(key, value);
  }

  const queryString = nextParams.toString();
  return queryString ? `/explore?${queryString}` : "/explore";
}

function filterPlaces(
  places: Place[],
  params: Record<string, string | string[] | undefined>
) {
  const query = getParam(params, "q")?.trim().toLowerCase();
  const district = getParam(params, "district");
  const category = getParam(params, "category");
  const price = getParam(params, "price");
  const purpose = getParam(params, "purpose")?.toLowerCase();

  return places.filter((place) => {
    const searchable = [
      place.name,
      place.category,
      place.district,
      place.description,
      ...(place.tags ?? []),
    ]
      .filter((value): value is string => Boolean(value))
      .join(" ")
      .toLowerCase();

    return (
      (!query || searchable.includes(query)) &&
      (!district || place.district === district) &&
      (!category || place.category === category) &&
      matchesPrice(place, price) &&
      (!purpose || searchable.includes(purpose))
    );
  });
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = (await searchParams) ?? {};
  const places = filterPlaces(await getPlaces(), params);
  const query = getParam(params, "q") ?? "";

  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-black leading-tight text-[#10231A] md:text-4xl">
              Khám phá địa điểm
            </h1>
            <p className="mt-2 text-sm font-medium text-[#647067]">
              Tìm quán hợp khu vực, ngân sách và mục đích của bạn.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#006C32] shadow-sm">
            <SlidersHorizontal size={16} />
            {places.length} địa điểm
          </div>
        </div>

        <form className="mt-7 flex overflow-hidden rounded-2xl border border-[#D8E8D8] bg-white shadow-sm">
          <input
            name="q"
            defaultValue={query}
            className="min-w-0 flex-1 px-5 py-4 text-sm font-medium outline-none placeholder:text-[#9AA69D] md:px-6 md:py-5"
            placeholder="Tìm theo tên quán, món ăn, khu vực..."
          />
          <button className="m-1.5 flex items-center gap-2 rounded-xl bg-[#006C32] px-5 text-sm font-black text-white hover:bg-[#064E3B] md:px-8">
            <Search size={17} />
            <span className="hidden sm:inline">Tìm kiếm</span>
          </button>
        </form>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {filterGroups.map((filter) => {
            const activeValue = getParam(params, filter.param);

            return (
              <div
                key={filter.label}
                className="rounded-2xl border border-[#D8E8D8] bg-white p-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span>
                    <span className="block text-xs font-bold uppercase text-[#8A988D]">
                      {filter.label}
                    </span>
                    <span className="mt-1 block text-sm font-black text-[#10231A]">
                      {activeValue ?? filter.defaultValue}
                    </span>
                  </span>
                  <ChevronDown size={17} className="text-[#8A988D]" />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={buildFilterHref(params, filter.param)}
                    className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#006C32]"
                  >
                    Tất cả
                  </Link>
                  {filter.options.map((option) => (
                    <Link
                      key={option}
                      href={buildFilterHref(params, filter.param, option)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        activeValue === option
                          ? "bg-[#006C32] text-white"
                          : "bg-[#F7FAF6] text-[#647067]"
                      }`}
                    >
                      {option}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {places.length ? (
          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {places.map((place) => (
              <article
                key={place.id}
                className="group relative overflow-hidden rounded-3xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <Link
                  href={`/places/${place.id}`}
                  className="block focus:outline-none focus-visible:ring-4 focus-visible:ring-[#BDD753]"
                >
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

                    <div className="mt-1 flex items-center gap-1 text-xs font-medium text-[#647067]">
                      <MapPin size={14} />
                      {place.district}
                    </div>

                    <div className="mt-3 flex items-center justify-end text-sm">
                      <span className="font-bold text-[#006C32]">
                        {formatPrice(place)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#F7FAF6] px-2.5 py-1 text-[11px] font-bold text-[#647067]">
                        {place.place_images?.length ?? 0} ảnh
                      </span>
                      {place.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#006C32]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>

                <FavoriteButton
                  placeId={place.id}
                  showLabel={false}
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#006C32] shadow-sm hover:bg-white disabled:cursor-not-allowed disabled:opacity-70"
                />
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-[2rem] border border-dashed border-[#D8E8D8] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006C32]">
              <Search size={22} />
            </div>
            <h2 className="mt-4 text-xl font-black text-[#10231A]">
              Không tìm thấy địa điểm
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#647067]">
              Thử đổi từ khóa hoặc nới bộ lọc để xem thêm gợi ý phù hợp.
            </p>
            <Link
              href="/explore"
              className="mt-5 inline-flex rounded-full bg-[#006C32] px-5 py-2.5 text-sm font-black text-white"
            >
              Xóa bộ lọc
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
