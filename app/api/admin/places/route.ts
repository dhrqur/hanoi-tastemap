import { createClient } from "@supabase/supabase-js";

type PlacePayload = {
  id?: unknown;
  name?: unknown;
  category?: unknown;
  district?: unknown;
  address?: unknown;
  mapUrl?: unknown;
  priceMin?: unknown;
  priceMax?: unknown;
  openingHours?: unknown;
  description?: unknown;
  imageUrl?: unknown;
  tags?: unknown;
  amenities?: unknown;
  isActive?: unknown;
  isFeatured?: unknown;
  featuredOrder?: unknown;
  places?: unknown;
};

const featuredTag = "__featured";
const featuredOrderPrefix = "__featured_order:";

const placeCategories = ["Cafe", "Quán ăn"];

const hanoiDistricts = [
  "Ba Đình",
  "Hoàn Kiếm",
  "Tây Hồ",
  "Long Biên",
  "Cầu Giấy",
  "Đống Đa",
  "Hai Bà Trưng",
  "Hoàng Mai",
  "Thanh Xuân",
  "Sóc Sơn",
  "Đông Anh",
  "Gia Lâm",
  "Nam Từ Liêm",
  "Thanh Trì",
  "Bắc Từ Liêm",
  "Mê Linh",
  "Hà Đông",
  "Sơn Tây",
  "Ba Vì",
  "Phúc Thọ",
  "Đan Phượng",
  "Hoài Đức",
  "Quốc Oai",
  "Thạch Thất",
  "Chương Mỹ",
  "Thanh Oai",
  "Thường Tín",
  "Phú Xuyên",
  "Ứng Hòa",
  "Mỹ Đức",
];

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

function getAllowedAdminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      error:
        "Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.",
      client: null,
    };
  }

  const keyError = validateServiceRoleKey(serviceRoleKey);

  if (keyError) {
    return { error: keyError, client: null };
  }

  return {
    error: null,
    client: createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }),
  };
}

async function getAdminAuthError(
  request: Request,
  client: NonNullable<ReturnType<typeof getSupabaseAdmin>["client"]>
) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!token) {
    return "Chưa đăng nhập.";
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);

  if (error || !user?.email) {
    return "Phiên đăng nhập không hợp lệ.";
  }

  if (!getAllowedAdminEmails().includes(user.email.toLowerCase())) {
    return "Tài khoản này không có quyền admin.";
  }

  return null;
}

function parsePositiveInteger(value: unknown) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

function parseText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function parseList(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((item) => parseText(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/[;,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function getVisibleTags(tags: string[]) {
  return tags.filter(
    (tag) => tag !== featuredTag && !tag.startsWith(featuredOrderPrefix)
  );
}

function getFeaturedOrder(tags: string[]) {
  const orderTag = tags.find((tag) => tag.startsWith(featuredOrderPrefix));
  const featuredOrder = orderTag
    ? Number(orderTag.replace(featuredOrderPrefix, ""))
    : null;

  return featuredOrder !== null && Number.isInteger(featuredOrder) && featuredOrder > 0
    ? featuredOrder
    : null;
}

function applyFeaturedTags(tags: string[], isFeatured: boolean, featuredOrder: number | null) {
  const visibleTags = getVisibleTags(tags);

  if (!isFeatured) {
    return visibleTags;
  }

  return [
    ...visibleTags,
    featuredTag,
    ...(featuredOrder ? [`${featuredOrderPrefix}${featuredOrder}`] : []),
  ];
}

function decorateAdminPlace(place: Record<string, unknown>) {
  const tags = Array.isArray(place.tags)
    ? place.tags.filter((tag): tag is string => typeof tag === "string")
    : [];

  return {
    ...place,
    tags: getVisibleTags(tags),
    is_featured: tags.includes(featuredTag),
    featured_order: getFeaturedOrder(tags),
  };
}

function isValidUrl(value: string) {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizePlace(payload: PlacePayload) {
  const name = parseText(payload.name);
  const category = parseText(payload.category);
  const district = parseText(payload.district);
  const address = parseText(payload.address);
  const mapUrl = parseText(payload.mapUrl);
  const priceMin = parseNumber(payload.priceMin);
  const priceMax = parseNumber(payload.priceMax);
  const isFeatured =
    typeof payload.isFeatured === "boolean" ? payload.isFeatured : false;
  const featuredOrder = parsePositiveInteger(payload.featuredOrder);
  const tags = applyFeaturedTags(parseList(payload.tags), isFeatured, featuredOrder);

  if (!name) {
    return { error: "Tên quán là bắt buộc." };
  }

  if (!category) {
    return { error: "Danh mục là bắt buộc." };
  }

  if (!placeCategories.includes(category)) {
    return { error: "Danh mục không hợp lệ." };
  }

  if (!district) {
    return { error: "Khu vực là bắt buộc." };
  }

  if (!hanoiDistricts.includes(district)) {
    return { error: "Khu vực không hợp lệ." };
  }

  if (!address) {
    return { error: "Địa chỉ là bắt buộc." };
  }

  if (Number.isNaN(priceMin) || Number.isNaN(priceMax)) {
    return { error: "Giá phải là số không âm." };
  }

  if (priceMin !== null && priceMax !== null && priceMax < priceMin) {
    return { error: "Giá cao nhất phải lớn hơn hoặc bằng giá thấp nhất." };
  }

  if (!isValidUrl(mapUrl)) {
    return { error: "Google Maps URL không hợp lệ." };
  }

  return {
    error: null,
    values: {
      name,
      category,
      district,
      address,
      map_url: mapUrl || null,
      price_min: priceMin,
      price_max: priceMax,
      opening_hours: parseText(payload.openingHours) || null,
      description: parseText(payload.description) || null,
      tags,
      amenities: parseList(payload.amenities),
      is_active:
        typeof payload.isActive === "boolean" ? payload.isActive : true,
    },
  };
}

async function requireAdmin(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return { client: null, response: Response.json({ message: error }, { status: 500 }) };
  }

  const adminError = await getAdminAuthError(request, client);

  if (adminError) {
    return {
      client: null,
      response: Response.json({ message: adminError }, { status: 401 }),
    };
  }

  return { client, response: null };
}

async function listPlaces(
  client: NonNullable<ReturnType<typeof getSupabaseAdmin>["client"]>
) {
  const { data, error } = await client
    .from("places")
    .select(
      "id, name, category, district, address, map_url, price_min, price_max, opening_hours, description, image_url, tags, amenities, rating_avg, is_active, created_at, place_images(id, place_id, image_url, alt_text, is_cover, sort_order, created_at)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message, places: null };
  }

  return { error: null, places: (data ?? []).map(decorateAdminPlace) };
}

export async function GET(request: Request) {
  const { client, response } = await requireAdmin(request);

  if (!client) {
    return response;
  }

  const result = await listPlaces(client);

  if (result.error) {
    return Response.json({ message: result.error }, { status: 500 });
  }

  return Response.json({ places: result.places });
}

export async function POST(request: Request) {
  const { client, response } = await requireAdmin(request);

  if (!client) {
    return response;
  }

  const payload = (await request.json()) as PlacePayload;
  const rawPlaces = Array.isArray(payload.places) ? payload.places : [payload];
  const rows = [];

  for (const rawPlace of rawPlaces) {
    const normalized = normalizePlace(rawPlace as PlacePayload);

    if (normalized.error || !normalized.values) {
      return Response.json({ message: normalized.error }, { status: 400 });
    }

    rows.push(normalized.values);
  }

  const { error } = await client.from("places").insert(rows);

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  const result = await listPlaces(client);

  return Response.json({ places: result.places });
}

export async function PUT(request: Request) {
  const { client, response } = await requireAdmin(request);

  if (!client) {
    return response;
  }

  const payload = (await request.json()) as PlacePayload;
  const normalized = normalizePlace(payload);

  if (normalized.error || !normalized.values) {
    return Response.json({ message: normalized.error }, { status: 400 });
  }

  const { data, error } = await client
    .from("places")
    .insert(normalized.values)
    .select("id")
    .single();

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  const result = await listPlaces(client);

  return Response.json({ place: data, places: result.places });
}

export async function PATCH(request: Request) {
  const { client, response } = await requireAdmin(request);

  if (!client) {
    return response;
  }

  const payload = (await request.json()) as PlacePayload;
  const id = parsePositiveInteger(payload.id);

  if (!id) {
    return Response.json({ message: "Quán không hợp lệ." }, { status: 400 });
  }

  const normalized = normalizePlace(payload);

  if (normalized.error || !normalized.values) {
    return Response.json({ message: normalized.error }, { status: 400 });
  }

  const { error } = await client
    .from("places")
    .update(normalized.values)
    .eq("id", id);

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  const result = await listPlaces(client);

  return Response.json({ places: result.places });
}

export async function DELETE(request: Request) {
  const { client, response } = await requireAdmin(request);

  if (!client) {
    return response;
  }

  const url = new URL(request.url);
  const id = parsePositiveInteger(url.searchParams.get("id"));

  if (!id) {
    return Response.json({ message: "Quán không hợp lệ." }, { status: 400 });
  }

  const { error } = await client.from("places").delete().eq("id", id);

  if (error) {
    return Response.json({ message: error.message }, { status: 500 });
  }

  const result = await listPlaces(client);

  return Response.json({ places: result.places });
}
