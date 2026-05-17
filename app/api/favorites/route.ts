import { createClient } from "@supabase/supabase-js";

type FavoritePayload = {
  placeId?: unknown;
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
    return "SUPABASE_SERVICE_ROLE_KEY dang la publishable key. Hay thay bang service_role key hoac secret key.";
  }

  if (key.startsWith("sb_secret_")) {
    return null;
  }

  const role = getLegacyJwtRole(key);

  if (role !== "service_role") {
    return "SUPABASE_SERVICE_ROLE_KEY khong phai service_role key.";
  }

  return null;
}

function parsePlaceId(value: unknown) {
  const placeId = Number(value);

  return Number.isInteger(placeId) && placeId > 0 ? placeId : null;
}

function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      error:
        "Chua cau hinh NEXT_PUBLIC_SUPABASE_URL hoac SUPABASE_SERVICE_ROLE_KEY.",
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

async function requireUser(
  request: Request,
  client: NonNullable<ReturnType<typeof getSupabaseAdmin>["client"]>
) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!token) {
    return {
      user: null,
      response: Response.json({ message: "Chua dang nhap." }, { status: 401 }),
    };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      response: Response.json(
        { message: "Phien dang nhap khong hop le." },
        { status: 401 }
      ),
    };
  }

  return { user, response: null };
}

export async function GET(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const { user, response } = await requireUser(request, client);

  if (!user) {
    return response;
  }

  const url = new URL(request.url);
  const placeId = parsePlaceId(url.searchParams.get("placeId"));

  let query = client.from("favorites").select(
    "id, place_id, created_at, places(*, place_images(*))"
  );

  query = query.eq("user_id", user.id);

  if (placeId) {
    query = query.eq("place_id", placeId);
  }

  const { data, error: selectError } = await query.order("created_at", {
    ascending: false,
  });

  if (selectError) {
    return Response.json({ message: selectError.message }, { status: 500 });
  }

  return Response.json({ favorites: data ?? [] });
}

export async function POST(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const { user, response } = await requireUser(request, client);

  if (!user) {
    return response;
  }

  const payload = (await request.json()) as FavoritePayload;
  const placeId = parsePlaceId(payload.placeId);

  if (!placeId) {
    return Response.json({ message: "Dia diem khong hop le." }, { status: 400 });
  }

  const { data: existingFavorite, error: findError } = await client
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("place_id", placeId)
    .maybeSingle();

  if (findError) {
    return Response.json({ message: findError.message }, { status: 500 });
  }

  if (existingFavorite) {
    return Response.json({ favorite: { place_id: placeId } });
  }

  const { error: insertError } = await client.from("favorites").insert({
    user_id: user.id,
    place_id: placeId,
  });

  if (insertError) {
    return Response.json({ message: insertError.message }, { status: 500 });
  }

  return Response.json({ favorite: { place_id: placeId } });
}

export async function DELETE(request: Request) {
  const { client, error } = getSupabaseAdmin();

  if (!client) {
    return Response.json({ message: error }, { status: 500 });
  }

  const { user, response } = await requireUser(request, client);

  if (!user) {
    return response;
  }

  const url = new URL(request.url);
  const placeId = parsePlaceId(url.searchParams.get("placeId"));

  if (!placeId) {
    return Response.json({ message: "Dia diem khong hop le." }, { status: 400 });
  }

  const { error: deleteError } = await client
    .from("favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("place_id", placeId);

  if (deleteError) {
    return Response.json({ message: deleteError.message }, { status: 500 });
  }

  return Response.json({ ok: true });
}
