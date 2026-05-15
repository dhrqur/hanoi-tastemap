import { getPlaces } from "@/models/placeModel";
import type { Place } from "@/types";

type OpenRouterResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

type SuggestedPlace = {
  id: number;
  name: string;
  district: string;
  category: string;
  price: string;
  image: string;
};

function getPlaceImage(place: Place) {
  const coverImage =
    place.place_images?.find((image) => image.is_cover) ??
    place.place_images?.[0];

  return coverImage?.image_url ?? place.image_url ?? "";
}

function formatPrice(place: Place) {
  const formatAmount = (value: number) =>
    value >= 1000 ? `${Math.round(value / 1000)}k` : `${value}k`;

  if (place.price_min && place.price_max) {
    return `${formatAmount(place.price_min)} - ${formatAmount(place.price_max)}`;
  }

  if (place.price_min) {
    return `Từ ${formatAmount(place.price_min)}`;
  }

  if (place.price_max) {
    return `Dưới ${formatAmount(place.price_max)}`;
  }

  return "Đang cập nhật";
}

function getSuggestedPlaces(reply: string, places: Place[]) {
  const ids = Array.from(reply.matchAll(/\/places\/(\d+)/g))
    .map((match) => Number(match[1]))
    .filter((id) => Number.isFinite(id));
  const uniqueIds = Array.from(new Set(ids));

  return uniqueIds
    .map((id) => places.find((place) => place.id === id))
    .filter((place): place is Place => Boolean(place))
    .map<SuggestedPlace>((place) => ({
      id: place.id,
      name: place.name,
      district: place.district,
      category: place.category,
      price: formatPrice(place),
      image: getPlaceImage(place),
    }));
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return Response.json({
        reply:
          "Chưa cấu hình OPENROUTER_API_KEY trong .env.local. Thêm key rồi restart dev server để dùng AI.",
        places: [],
      });
    }

    const body = (await request.json()) as { message?: string };
    const message = body.message?.trim();

    if (!message) {
      return Response.json(
        { reply: "Bạn nhập nhu cầu trước nhé.", places: [] },
        { status: 400 }
      );
    }

    const places = await getPlaces().catch(() => []);
    const placeContext = places
      .slice(0, 12)
      .map((place) =>
        [
          `ID: ${place.id}`,
          `Tên: ${place.name}`,
          `Danh mục: ${place.category}`,
          `Khu vực: ${place.district}`,
          `Giá: ${place.price_min ?? "?"}-${place.price_max ?? "?"}`,
          `Tags: ${(place.tags ?? []).join(", ")}`,
          `Mô tả: ${place.description ?? ""}`,
        ].join(" | ")
      )
      .join("\n");

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "Hanoi TasteMap",
        },
        body: JSON.stringify({
          model: process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "system",
              content:
                "Bạn là trợ lý Hanoi TasteMap. Trả lời bằng tiếng Việt, ngắn gọn, chỉ gợi ý địa điểm có trong dữ liệu. Với mỗi địa điểm được gợi ý, luôn nhắc đường dẫn đúng dạng /places/{id} để giao diện có thể hiển thị card địa điểm. Không bịa địa điểm ngoài dữ liệu.",
            },
            {
              role: "user",
              content: `Dữ liệu địa điểm:\n${
                placeContext || "Chưa có dữ liệu địa điểm."
              }\n\nNhu cầu người dùng: ${message}`,
            },
          ],
        }),
      }
    );

    const data = (await response.json()) as OpenRouterResponse;

    if (!response.ok) {
      throw new Error(
        data.error?.message ?? `OpenRouter API lỗi ${response.status}`
      );
    }

    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      return Response.json({
        reply: "OpenRouter chưa trả về nội dung. Bạn thử hỏi lại nhé.",
        places: [],
      });
    }

    return Response.json({
      reply,
      places: getSuggestedPlaces(reply, places),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không rõ lỗi từ API.";

    return Response.json(
      {
        reply: `Chưa kết nối được OpenRouter: ${message}`,
        places: [],
      },
      { status: 200 }
    );
  }
}
