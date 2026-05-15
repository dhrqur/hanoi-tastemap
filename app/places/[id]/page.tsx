import {
  Clock,
  MapPin,
  Navigation,
  UserRound,
  Wallet,
} from "lucide-react";
import FavoriteButton from "@/app/components/FavoriteButton";
import SiteHeader from "@/app/components/SiteHeader";
import { notFound } from "next/navigation";
import { getPlaceById, getPlaceImagesByPlaceId } from "@/models/placeModel";
import type { Place } from "@/types";
import PlaceImageGallery from "./PlaceImageGallery";

export const dynamic = "force-dynamic";

const fallbackImage =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1400&auto=format&fit=crop";

const reviews = [
  {
    user: "Minh Anh",
    time: "2 ngày trước",
    content:
      "Không gian sáng, bàn ngồi thoải mái và khá yên tĩnh vào buổi chiều. Mình ghé để làm việc, wifi ổn và nhân viên rất dễ chịu.",
  },
  {
    user: "Quang Huy",
    time: "1 tuần trước",
    content:
      "Đồ uống ổn so với giá, vị trí dễ tìm. Cuối tuần hơi đông nên nên đến sớm nếu muốn chọn chỗ đẹp gần cửa sổ.",
  },
];

type PlacePageProps = {
  params: Promise<{ id: string }>;
};

function formatPrice(place: Place) {
  if (place.price_min && place.price_max) {
    return `${place.price_min / 1000}k - ${place.price_max / 1000}k`;
  }

  if (place.price_min) {
    return `Từ ${place.price_min / 1000}k`;
  }

  return "Đang cập nhật";
}

export default async function PlaceDetailPage({ params }: PlacePageProps) {
  const { id } = await params;
  const placeId = Number(id);

  if (!Number.isInteger(placeId)) {
    notFound();
  }

  let place: Place;

  try {
    place = await getPlaceById(placeId);
  } catch {
    notFound();
  }

  const dbImages = await getPlaceImagesByPlaceId(placeId);
  const images = dbImages.length ? dbImages : place.place_images ?? [];

  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
          <PlaceImageGallery
            images={images}
            placeName={place.name}
            fallbackImage={place.image_url ?? fallbackImage}
          />

          <aside className="rounded-[2rem] bg-white p-6 shadow-sm md:p-7">
            <div className="flex flex-wrap gap-2">
              {place.tags?.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"
                >
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="mt-5 text-3xl font-black leading-tight text-slate-950 md:text-4xl">
              {place.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-500">
                <MapPin size={16} />
                {place.district}
              </div>
            </div>

            {place.description ? (
              <p className="mt-5 text-sm font-medium leading-6 text-slate-600">
                {place.description}
              </p>
            ) : null}

            <div className="mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 text-emerald-700" size={20} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Địa chỉ
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {place.address}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Clock className="mt-0.5 text-emerald-700" size={20} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Giờ mở cửa
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {place.opening_hours ?? "Đang cập nhật"}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Wallet className="mt-0.5 text-emerald-700" size={20} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Mức giá
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {formatPrice(place)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 grid gap-3 md:grid-cols-2">
              {place.map_url ? (
                <a
                  href={place.map_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3.5 text-sm font-black text-white hover:bg-[#064E3B]"
                >
                  <Navigation size={18} />
                  Xem trên Google Maps
                </a>
              ) : null}

              <FavoriteButton
                placeId={place.id}
              />
            </div>
          </aside>
        </div>

        <section className="mt-8 rounded-[2rem] bg-white p-6 shadow-sm md:p-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-950">
                Trải nghiệm từ người đã đi
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Góc nhìn thực tế để bạn chọn chỗ hợp gu hơn.
              </p>
            </div>

            <button className="rounded-2xl bg-emerald-50 px-5 py-3 text-sm font-black text-emerald-800 hover:bg-emerald-100">
              Chia sẻ trải nghiệm của bạn
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <article
                key={review.user}
                className="rounded-3xl border border-slate-100 bg-slate-50 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-800 shadow-sm">
                      <UserRound size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        {review.user}
                      </h3>
                      <p className="text-xs font-semibold text-slate-400">
                        {review.time}
                      </p>
                    </div>
                  </div>

                </div>

                <p className="mt-4 text-sm font-medium leading-6 text-slate-600">
                  {review.content}
                </p>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
