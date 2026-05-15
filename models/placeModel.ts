import { supabase } from "@/lib/supabase";
import type { Place, PlaceImage } from "@/types";

const fallbackPlaces: Place[] = [
  {
    id: 1,
    name: "Tiệm Cafe Tháng Tư",
    category: "Cafe",
    district: "Cầu Giấy",
    address: "12 ngõ 34 Trần Thái Tông, Cầu Giấy, Hà Nội",
    map_url:
      "https://www.google.com/maps/search/?api=1&query=Tiệm Cafe Tháng Tư Hà Nội",
    price_min: 40000,
    price_max: 70000,
    opening_hours: "08:00 - 22:30",
    description:
      "Không gian sáng, yên tĩnh, hợp để học bài hoặc làm việc trong ngày.",
    image_url:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1200&auto=format&fit=crop",
    tags: ["Yên tĩnh", "Học bài", "Wifi"],
    rating_avg: 4.8,
    is_active: true,
    created_at: "2026-05-12T00:00:00.000Z",
    place_images: [
      {
        id: 1,
        place_id: 1,
        image_url:
          "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1400&auto=format&fit=crop",
        alt_text: "Không gian quán cafe",
        is_cover: true,
        sort_order: 1,
      },
      {
        id: 2,
        place_id: 1,
        image_url:
          "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1200&auto=format&fit=crop",
        alt_text: "Bàn cafe cạnh cửa sổ",
        sort_order: 2,
      },
    ],
  },
  {
    id: 2,
    name: "Bún Chả Hương Liên",
    category: "Quán ăn",
    district: "Hai Bà Trưng",
    address: "24 Lê Văn Hưu, Hai Bà Trưng, Hà Nội",
    map_url:
      "https://www.google.com/maps/search/?api=1&query=Bún Chả Hương Liên Hà Nội",
    price_min: 50000,
    price_max: 100000,
    opening_hours: "10:00 - 20:30",
    description: "Quán bún chả quen thuộc, hợp đi nhóm và ăn nhanh buổi trưa.",
    image_url:
      "https://images.unsplash.com/photo-1559847844-5315695dadae?q=80&w=1200&auto=format&fit=crop",
    tags: ["Món Việt", "No bụng"],
    rating_avg: 4.6,
    is_active: true,
    created_at: "2026-05-11T00:00:00.000Z",
    place_images: [
      {
        id: 3,
        place_id: 2,
        image_url:
          "https://images.unsplash.com/photo-1559847844-5315695dadae?q=80&w=1400&auto=format&fit=crop",
        alt_text: "Món ăn Việt Nam",
        is_cover: true,
        sort_order: 1,
      },
    ],
  },
  {
    id: 3,
    name: "The Coffee House",
    category: "Cafe",
    district: "Hoàn Kiếm",
    address: "23M Hai Bà Trưng, Hoàn Kiếm, Hà Nội",
    map_url:
      "https://www.google.com/maps/search/?api=1&query=The Coffee House Hoàn Kiếm Hà Nội",
    price_min: 45000,
    price_max: 80000,
    opening_hours: "07:00 - 22:00",
    description: "Cafe trung tâm, tiện làm việc và hẹn bạn bè.",
    image_url:
      "https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1200&auto=format&fit=crop",
    tags: ["Làm việc", "Wifi", "Ổ điện"],
    rating_avg: 4.4,
    is_active: true,
    created_at: "2026-05-10T00:00:00.000Z",
    place_images: [
      {
        id: 4,
        place_id: 3,
        image_url:
          "https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1400&auto=format&fit=crop",
        alt_text: "Quầy cafe",
        is_cover: true,
        sort_order: 1,
      },
    ],
  },
  {
    id: 4,
    name: "Lẩu Wang",
    category: "Quán ăn",
    district: "Đống Đa",
    address: "134 Thái Hà, Đống Đa, Hà Nội",
    map_url:
      "https://www.google.com/maps/search/?api=1&query=Lẩu Wang Đống Đa Hà Nội",
    price_min: 150000,
    price_max: 250000,
    opening_hours: "10:00 - 22:30",
    description: "Quán lẩu hợp tụ tập nhóm đông, nhiều lựa chọn set ăn.",
    image_url:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop",
    tags: ["Lẩu", "Nhóm đông", "Ngon"],
    rating_avg: 4.7,
    is_active: true,
    created_at: "2026-05-09T00:00:00.000Z",
    place_images: [
      {
        id: 5,
        place_id: 4,
        image_url:
          "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1400&auto=format&fit=crop",
        alt_text: "Không gian nhà hàng",
        is_cover: true,
        sort_order: 1,
      },
    ],
  },
];

const fallbackPlaceImages = fallbackPlaces.flatMap(
  (place) => place.place_images ?? []
);

export async function getPlaces() {
  const { data, error } = await supabase
    .from("places")
    .select("*, place_images(*)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data?.length ? (data as Place[]) : fallbackPlaces;
}

export async function getPlaceImages() {
  const { data, error } = await supabase
    .from("place_images")
    .select("*")
    .order("place_id", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    return fallbackPlaceImages;
  }

  return data?.length ? (data as PlaceImage[]) : fallbackPlaceImages;
}

export async function getPlaceImagesByPlaceId(placeId: number) {
  const { data, error } = await supabase
    .from("place_images")
    .select("*")
    .eq("place_id", placeId)
    .order("sort_order", { ascending: true });

  const fallbackImages = fallbackPlaceImages.filter(
    (image) => image.place_id === placeId
  );

  if (error) {
    return fallbackImages;
  }

  return data?.length ? (data as PlaceImage[]) : fallbackImages;
}

export async function getPlaceById(id: number) {
  const { data, error } = await supabase
    .from("places")
    .select("*, place_images(*)")
    .eq("id", id)
    .single();

  if (error) {
    const fallbackPlace = fallbackPlaces.find((place) => place.id === id);

    if (fallbackPlace) {
      return fallbackPlace;
    }

    return {
      id,
      name: `Place #${id}`,
      category: "Địa điểm",
      district: "Đang cập nhật",
      address: "Đang cập nhật",
      is_active: true,
    } satisfies Place;
  }

  return data as Place;
}

export async function searchPlaces(query: string) {
  const { data, error } = await supabase
    .from("places")
    .select("*, place_images(*)")
    .eq("is_active", true)
    .or(
      `name.ilike.%${query}%,category.ilike.%${query}%,district.ilike.%${query}%,description.ilike.%${query}%`
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  if (data?.length) {
    return data as Place[];
  }

  const normalizedQuery = query.trim().toLowerCase();

  return fallbackPlaces.filter((place) =>
    [
      place.name,
      place.category,
      place.district,
      place.description,
      ...(place.tags ?? []),
    ]
      .filter((value): value is string => Boolean(value))
      .some((value) => value.toLowerCase().includes(normalizedQuery))
  );
}
