import { createClient } from "@supabase/supabase-js";

type AdminPayload = {
  id?: unknown;
  placeId?: unknown;
  rating?: unknown;
  content?: unknown;
  isVisible?: unknown;
};

type PlaceSummary = {
  id: number;
  name: string;
  district: string;
};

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

function parsePositiveInteger(value: unknown) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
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

  const allowedEmails = getAllowedAdminEmails();

  if (!allowedEmails.includes(user.email.toLowerCase())) {
    return "Tài khoản này không có quyền admin.";
  }

  return null;
}

function validateExperienceInput(payload: AdminPayload) {
  const placeId = parsePositiveInteger(payload.placeId);
  const rating = Number(payload.rating);
  const content =
    typeof payload.content === "string" ? payload.content.trim() : "";
  const isVisible =
    typeof payload.isVisible === "boolean" ? payload.isVisible : false;

  if (!placeId) {
    return { error: "Địa điểm không hợp lệ." };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Đánh giá không hợp lệ." };
  }

  if (content.length < 10) {
    return { error: "Nội dung cần ít nhất 10 ký tự." };
  }

  return {
    error: null,
    values: {
      place_id: placeId,
      rating,
      content,
      is_visible: isVisible,
    },
  };
}

async function listExperiences(client: NonNullable<ReturnType<typeof getSupabaseAdmin>["client"]>) {
  const { data: experiences, error } = await client
    .from("experiences")
    .select("id, place_id, rating, content, is_visible, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message, experiences: null, places: null };
  }

  const { data: placeRows, error: placesError } = await client
    .from("places")
    .select("id, name, district")
    .order("name", { ascending: true });

  if (placesError) {
    return { error: placesError.message, experiences: null, places: null };
  }

  return {
    error: null,
    experiences: experiences ?? [],
    places: (placeRows ?? []) as PlaceSummary[],
  };
}

export async function GET(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const adminError = await getAdminAuthError(request, client);

  if (adminError) {
    return Response.json({ message: adminError }, { status: 401 });
  }

  const result = await listExperiences(client);

  if (result.error) {
    return Response.json({ message: result.error }, { status: 500 });
  }

  return Response.json({
    experiences: result.experiences,
    places: result.places,
  });
}

export async function POST(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const adminError = await getAdminAuthError(request, client);

  if (adminError) {
    return Response.json({ message: adminError }, { status: 401 });
  }

  const payload = (await request.json()) as AdminPayload;
  const input = validateExperienceInput(payload);

  if (input.error || !input.values) {
    return Response.json({ message: input.error }, { status: 400 });
  }

  const { error: insertError } = await client
    .from("experiences")
    .insert(input.values);

  if (insertError) {
    return Response.json({ message: insertError.message }, { status: 500 });
  }

  const result = await listExperiences(client);

  return Response.json({
    experiences: result.experiences,
    places: result.places,
  });
}

export async function PATCH(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const adminError = await getAdminAuthError(request, client);

  if (adminError) {
    return Response.json({ message: adminError }, { status: 401 });
  }

  const payload = (await request.json()) as AdminPayload;
  const id = parsePositiveInteger(payload.id);

  if (!id) {
    return Response.json({ message: "Bình luận không hợp lệ." }, { status: 400 });
  }

  const input = validateExperienceInput(payload);

  if (input.error || !input.values) {
    return Response.json({ message: input.error }, { status: 400 });
  }

  const { error: updateError } = await client
    .from("experiences")
    .update(input.values)
    .eq("id", id);

  if (updateError) {
    return Response.json({ message: updateError.message }, { status: 500 });
  }

  const result = await listExperiences(client);

  return Response.json({
    experiences: result.experiences,
    places: result.places,
  });
}

export async function DELETE(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const adminError = await getAdminAuthError(request, client);

  if (adminError) {
    return Response.json({ message: adminError }, { status: 401 });
  }

  const url = new URL(request.url);
  const id = parsePositiveInteger(url.searchParams.get("id"));

  if (!id) {
    return Response.json({ message: "Bình luận không hợp lệ." }, { status: 400 });
  }

  const { error: deleteError } = await client
    .from("experiences")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return Response.json({ message: deleteError.message }, { status: 500 });
  }

  const result = await listExperiences(client);

  return Response.json({
    experiences: result.experiences,
    places: result.places,
  });
}
