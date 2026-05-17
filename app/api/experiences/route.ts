import { createClient } from "@supabase/supabase-js";

type ExperiencePayload = {
  placeId?: unknown;
  rating?: unknown;
  content?: unknown;
};

function parsePlaceId(value: unknown) {
  const placeId = Number(value);

  return Number.isInteger(placeId) && placeId > 0 ? placeId : null;
}

function getLegacyJwtRole(key: string) {
  if (!key.startsWith("eyJ")) {
    return null;
  }

  try {
    let payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");

    while (payload.length % 4) {
      payload += "=";
    }

    const data = JSON.parse(Buffer.from(payload, "base64").toString("utf8")) as {
      role?: string;
    };

    return data.role ?? null;
  } catch {
    return null;
  }
}

function validateServiceRoleKey(key: string) {
  if (key.startsWith("sb_publishable_")) {
    return "SUPABASE_SERVICE_ROLE_KEY đang là publishable key. Hãy thay bằng service_role key hoặc secret key.";
  }

  if (key.startsWith("sb_secret_")) {
    return null;
  }

  const role = getLegacyJwtRole(key);

  if (role !== "service_role") {
    return "SUPABASE_SERVICE_ROLE_KEY không phải service_role key.";
  }

  return null;
}

type PlaceSummary = {
  id: number;
  name: string;
  category: string;
  district: string;
  tags?: string[] | null;
};

const reviewTemplates = [
  [
    {
      rating: 5,
      content:
        "Không gian dễ chịu, nhân viên thân thiện và cảm giác khá thoải mái để ngồi lâu. Mình sẽ quay lại khi cần một chỗ quen ở khu này.",
    },
    {
      rating: 4,
      content:
        "Vị trí dễ tìm, chất lượng ổn so với tầm giá. Đi giờ cao điểm hơi đông nên nên ghé sớm nếu muốn chọn chỗ đẹp.",
    },
  ],
  [
    {
      rating: 5,
      content:
        "Ấn tượng nhất là không gian sạch sẽ và cách phục vụ nhanh. Hợp để đi cùng bạn bè hoặc ghé một mình đều ổn.",
    },
    {
      rating: 4,
      content:
        "Tổng thể khá ổn, món và đồ uống ra nhanh. Nếu ở gần khu này thì đây là một lựa chọn đáng lưu lại.",
    },
  ],
  [
    {
      rating: 4,
      content:
        "Không quá ồn, ngồi nói chuyện thoải mái. Giá hợp lý và địa điểm cũng dễ kết hợp với lịch đi chơi trong ngày.",
    },
    {
      rating: 5,
      content:
        "Mình thích cách bài trí và cảm giác ở đây. Trải nghiệm tốt hơn kỳ vọng, nhất là vào khung giờ không quá đông.",
    },
  ],
];

function getSeedReviews(place: PlaceSummary) {
  const templates = reviewTemplates[place.id % reviewTemplates.length];
  const context =
    place.category === "Cafe"
      ? ` ở ${place.district} để uống cafe hoặc làm việc nhẹ`
      : ` ở ${place.district} để ăn cùng bạn bè`;

  return templates.map((template) => ({
    place_id: place.id,
    rating: template.rating,
    content: `${template.content} ${place.name} là một điểm${context}.`,
    is_visible: true,
  }));
}

async function seedVisibleExperiences(
  supabase: any,
  placeId: number
) {
  const { data: place, error: placeError } = await supabase
    .from("places")
    .select("id, name, category, district, tags")
    .eq("id", placeId)
    .maybeSingle();

  if (placeError || !place) {
    return [];
  }

  const { data, error } = await supabase
    .from("experiences")
    .insert(getSeedReviews(place as PlaceSummary))
    .select("id, rating, content, created_at");

  if (error) {
    return [];
  }

  return data ?? [];
}

export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ experiences: [] });
  }

  const keyError = validateServiceRoleKey(serviceRoleKey);

  if (keyError) {
    return Response.json({ experiences: [] });
  }

  const url = new URL(request.url);
  const placeId = parsePlaceId(url.searchParams.get("placeId"));

  if (!placeId) {
    return Response.json({ message: "Địa điểm không hợp lệ." }, { status: 400 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase
    .from("experiences")
    .select("id, rating, content, created_at")
    .eq("place_id", placeId)
    .eq("is_visible", true)
    .order("created_at", { ascending: false });

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  if (data?.length) {
    return Response.json({ experiences: data });
  }

  const seededExperiences = await seedVisibleExperiences(supabase, placeId);

  return Response.json({ experiences: seededExperiences });
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json(
      {
        message:
          "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trong .env.local để gửi trải nghiệm ẩn danh.",
      },
      { status: 500 }
    );
  }

  const keyError = validateServiceRoleKey(serviceRoleKey);

  if (keyError) {
    return Response.json({ message: keyError }, { status: 500 });
  }

  const body = (await request.json()) as ExperiencePayload;
  const placeId = parsePlaceId(body.placeId);
  const rating = Number(body.rating);
  const content =
    typeof body.content === "string" ? body.content.trim() : "";

  if (!placeId) {
    return Response.json({ message: "Địa điểm không hợp lệ." }, { status: 400 });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ message: "Đánh giá không hợp lệ." }, { status: 400 });
  }

  if (content.length < 10) {
    return Response.json(
      { message: "Nội dung cần ít nhất 10 ký tự." },
      { status: 400 }
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase
    .from("experiences")
    .insert({
      place_id: placeId,
      rating,
      content,
      is_visible: false,
    })
    .select("id, rating, content, created_at")
    .single();

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  return Response.json({ message: "Đã gửi trải nghiệm.", experience: data });
}
