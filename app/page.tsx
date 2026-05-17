import {
  Bot,
  ChevronDown,
  MessageCircle,
  Navigation,
  Search,
} from "lucide-react";
import Link from "next/link";
import FavoriteButton from "./components/FavoriteButton";
import SiteHeader from "./components/SiteHeader";
import { getFeaturedPlaces } from "@/models/placeModel";
import type { Place } from "@/types";

const samplePlaces = [
  {
    id: 1,
    name: "Tiệm Cafe Tháng Tư",
    district: "Cầu Giấy",
    category: "Cafe",
    price: "40k - 70k",
    image:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop",
  },
  {
    id: 2,
    name: "The Coffee House",
    district: "Hoàn Kiếm",
    category: "Cafe",
    price: "45k - 80k",
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop",
  },
  {
    id: 3,
    name: "Tranquil Books & Coffee",
    district: "Hoàn Kiếm",
    category: "Cafe",
    price: "50k - 90k",
    image:
      "https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1200&auto=format&fit=crop",
  },
  {
    id: 4,
    name: "Bún Chả Hương Liên",
    district: "Ba Đình",
    category: "Quán ăn",
    price: "50k - 100k",
    image:
      "https://images.unsplash.com/photo-1559847844-5315695dadae?q=80&w=1200&auto=format&fit=crop",
  },
  {
    id: 5,
    name: "Lumi Rooftop",
    district: "Tây Hồ",
    category: "Cafe",
    price: "80k - 160k",
    image:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=1200&auto=format&fit=crop",
  },
];

export const dynamic = "force-dynamic";

const fallbackImage =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop";

const districts = ["Ba Đình", "Đống Đa", "Cầu Giấy", "Hoàn Kiếm", "Tây Hồ"];

const quickPrompts = [
  "Gợi ý quán cafe yên tĩnh để học bài ở Cầu Giấy",
  "Quán ăn ngon dưới 150k ở Đống Đa?",
  "Quán cafe view đẹp quanh Hồ Tây",
];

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
    return `Tu ${place.price_min / 1000}k`;
  }

  return "Dang cap nhat";
}

export default async function HomePage() {
  const places = await getFeaturedPlaces();

  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 pb-8 pt-4">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#D8E8D8] bg-[#EAF7EA] px-6 py-8 shadow-sm md:px-10 md:py-10">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(234,247,234,0.98),rgba(236,253,245,0.82),rgba(236,253,245,0.56))]" />
          <div className="absolute inset-y-0 right-0 hidden w-[58%] opacity-25 lg:block">
            {/* <div className="h-full w-full bg-[url('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1600&auto=format&fit=crop')] bg-cover bg-center" /> */}
          </div>

          <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
            <div className="max-w-2xl">
              <p className="text-sm font-black uppercase tracking-wide text-[#006C32]">
                HONG BIẾT
              </p>
              <h1 className="mt-2 text-4xl font-black leading-tight text-[#10231A] md:text-5xl">
                HÔM NAY
                <br />
                ĂN GÌ!!!!!!
              </h1>

              <form
                action="/explore"
                className="mt-6 flex max-w-2xl flex-col gap-2 rounded-2xl border border-[#D8E8D8] bg-white p-2 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <Search size={19} className="shrink-0 text-[#006C32]" />
                  <input
                    name="q"
                    className="w-full bg-transparent py-3 text-sm font-semibold text-[#10231A] outline-none placeholder:text-[#9AA69D]"
                    placeholder="Bạn muốn gì hôm nay?"
                  />
                </div>
                <button className="rounded-xl bg-[#006C32] px-7 py-3 text-sm font-black text-white transition hover:bg-[#064E3B]">
                  Tìm kiếm
                </button>
              </form>

              <div className="mt-5 flex flex-wrap gap-3 text-sm font-extrabold text-[#006C32]">
                <Link href="/explore?q=view%20đẹp">#viewdep</Link>
                <Link href="/explore?q=học%20bài">#hocbai</Link>
                <Link href="/explore?q=yên%20tĩnh">#yentinh</Link>
                <Link href="/explore?q=rooftop">#rooftop</Link>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-[#D8E8D8] bg-white/95 p-5 shadow-[0_18px_45px_rgba(0,108,50,0.10)] backdrop-blur">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-black text-[#064E3B]">
                      Gợi ý bởi AI ✨
                    </h2>
                    <Bot size={18} className="text-[#006C32]" />
                  </div>
                  <p className="mt-2 text-sm font-semibold leading-6 text-[#647067]">
                    Bạn cần gợi ý quán theo nhu cầu? Hỏi AI ngay nhé!
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {quickPrompts.map((prompt) => (
                  <Link
                    key={prompt}
                    href={`/chatbot?prompt=${encodeURIComponent(prompt)}`}
                    className="block w-full rounded-2xl bg-[#F7FAF6] px-4 py-3 text-left text-sm font-bold leading-5 text-[#10231A] transition hover:bg-[#ECFDF5]"
                  >
                    {prompt}
                  </Link>
                ))}
              </div>

              <Link
                href="/chatbot"
                className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3 text-sm font-black text-white transition hover:bg-[#064E3B]"
              >
                <MessageCircle size={17} />
                Chat với AI
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {districts.map((district) => (
            <Link
              key={district}
              href={`/explore?district=${encodeURIComponent(district)}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-4 py-2.5 text-sm font-black text-[#006C32] transition hover:bg-[#DDF3E6]"
            >
              <Navigation size={15} />
              {district}
            </Link>
          ))}

          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-black text-[#006C32] shadow-sm transition hover:bg-[#ECFDF5]"
          >
            <Navigation size={15} />
            Xem thêm
            <ChevronDown size={15} />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-[#10231A] md:text-3xl">
              Quán được yêu thích
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#647067]">
              Một vài địa điểm nổi bật để bạn bắt đầu.
            </p>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl font-black text-[#006C32] shadow-sm transition hover:bg-[#ECFDF5]">
              ‹
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl font-black text-[#006C32] shadow-sm transition hover:bg-[#ECFDF5]">
              ›
            </button>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {places.map((place) => (
            <article
              key={place.id}
              className="group relative overflow-hidden rounded-[1.6rem] border border-[#D8E8D8] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <Link href={`/places/${place.id}`} className="block">
              <div className="relative h-40 overflow-hidden">
                <img
                  src={getCoverImage(place)}
                  alt={place.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="p-4">
                <h3 className="line-clamp-1 text-base font-black text-[#10231A]">
                  {place.name}
                </h3>
                <p className="mt-1 text-sm font-bold text-[#647067]">
                  {place.district} · {place.category}
                </p>
                <div className="mt-4 flex items-center justify-end">
                  <p className="shrink-0 text-sm font-black text-[#006C32]">
                    {formatPrice(place)}
                  </p>
                </div>
              </div>
              </Link>

              <FavoriteButton
                placeId={place.id}
                showLabel={false}
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#006C32] shadow-sm hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-70"
              />
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
