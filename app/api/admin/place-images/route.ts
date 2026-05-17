import { createClient } from "@supabase/supabase-js";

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

function parsePositiveInteger(value: FormDataEntryValue | null) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseBoolean(value: FormDataEntryValue | null) {
  return String(value ?? "").toLowerCase() === "true";
}

function parseJsonPositiveInteger(value: unknown) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function getSafeFileName(name: string) {
  const extension = name.split(".").pop()?.toLowerCase() || "jpg";
  const baseName = name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return `${baseName || "image"}-${Date.now()}.${extension}`;
}

async function ensureBucket(
  client: NonNullable<ReturnType<typeof getSupabaseAdmin>["client"]>,
  bucket: string
) {
  const { data } = await client.storage.getBucket(bucket);

  if (data) {
    return null;
  }

  const { error } = await client.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: "5MB",
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  });

  return error?.message ?? null;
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

  return { error: null, places: data ?? [] };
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

  const formData = await request.formData();
  const placeId = parsePositiveInteger(formData.get("placeId"));
  const file = formData.get("file");
  const isCover = parseBoolean(formData.get("isCover"));
  const altText = String(formData.get("altText") ?? "").trim();

  if (!placeId) {
    return Response.json({ message: "Quán không hợp lệ." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return Response.json({ message: "Chưa chọn tệp ảnh." }, { status: 400 });
  }

  if (!file.type.startsWith("image/")) {
    return Response.json({ message: "Tệp tải lên phải là ảnh." }, { status: 400 });
  }

  const bucket = process.env.PLACE_IMAGE_BUCKET ?? "place-images";
  const bucketError = await ensureBucket(client, bucket);

  if (bucketError) {
    return Response.json({ message: bucketError }, { status: 500 });
  }

  const filePath = `${placeId}/${getSafeFileName(file.name)}`;
  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return Response.json({ message: uploadError.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = client.storage.from(bucket).getPublicUrl(filePath);

  if (isCover) {
    await client
      .from("place_images")
      .update({ is_cover: false })
      .eq("place_id", placeId);
  }

  const { data: existingImages } = await client
    .from("place_images")
    .select("id")
    .eq("place_id", placeId);
  const shouldBeCover = isCover || !existingImages?.length;

  const { error: insertError } = await client.from("place_images").insert({
    place_id: placeId,
    image_url: publicUrl,
    alt_text: altText || null,
    is_cover: shouldBeCover,
    sort_order: (existingImages?.length ?? 0) + 1,
  });

  if (insertError) {
    return Response.json({ message: insertError.message }, { status: 500 });
  }

  if (shouldBeCover) {
    await client
      .from("places")
      .update({ image_url: publicUrl })
      .eq("id", placeId);
  }

  const result = await listPlaces(client);

  if (result.error) {
    return Response.json({ message: result.error }, { status: 500 });
  }

  return Response.json({ places: result.places });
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

  const payload = (await request.json()) as {
    placeId?: unknown;
    imageId?: unknown;
  };
  const placeId = parseJsonPositiveInteger(payload.placeId);
  const imageId = parseJsonPositiveInteger(payload.imageId);

  if (!placeId || !imageId) {
    return Response.json({ message: "Anh bia khong hop le." }, { status: 400 });
  }

  const { data: image, error: imageError } = await client
    .from("place_images")
    .select("id, image_url")
    .eq("id", imageId)
    .eq("place_id", placeId)
    .single();

  if (imageError || !image) {
    return Response.json(
      { message: imageError?.message ?? "Khong tim thay anh." },
      { status: 404 }
    );
  }

  const { error: clearError } = await client
    .from("place_images")
    .update({ is_cover: false })
    .eq("place_id", placeId);

  if (clearError) {
    return Response.json({ message: clearError.message }, { status: 500 });
  }

  const { error: coverError } = await client
    .from("place_images")
    .update({ is_cover: true })
    .eq("id", imageId)
    .eq("place_id", placeId);

  if (coverError) {
    return Response.json({ message: coverError.message }, { status: 500 });
  }

  const { error: placeError } = await client
    .from("places")
    .update({ image_url: image.image_url })
    .eq("id", placeId);

  if (placeError) {
    return Response.json({ message: placeError.message }, { status: 500 });
  }

  const result = await listPlaces(client);

  if (result.error) {
    return Response.json({ message: result.error }, { status: 500 });
  }

  return Response.json({ places: result.places });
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
  const placeId = parseJsonPositiveInteger(url.searchParams.get("placeId"));
  const imageId = parseJsonPositiveInteger(url.searchParams.get("imageId"));

  if (!placeId || !imageId) {
    return Response.json({ message: "Anh khong hop le." }, { status: 400 });
  }

  const { data: image, error: imageError } = await client
    .from("place_images")
    .select("id, place_id, image_url, is_cover")
    .eq("id", imageId)
    .eq("place_id", placeId)
    .single();

  if (imageError || !image) {
    return Response.json(
      { message: imageError?.message ?? "Khong tim thay anh." },
      { status: 404 }
    );
  }

  const { error: deleteError } = await client
    .from("place_images")
    .delete()
    .eq("id", imageId)
    .eq("place_id", placeId);

  if (deleteError) {
    return Response.json({ message: deleteError.message }, { status: 500 });
  }

  const bucket = process.env.PLACE_IMAGE_BUCKET ?? "place-images";
  const storagePrefix = `/storage/v1/object/public/${bucket}/`;
  const storagePath = image.image_url.includes(storagePrefix)
    ? image.image_url.split(storagePrefix)[1]
    : null;

  if (storagePath) {
    await client.storage.from(bucket).remove([storagePath]);
  }

  if (image.is_cover) {
    const { data: nextCover } = await client
      .from("place_images")
      .select("id, image_url")
      .eq("place_id", placeId)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextCover) {
      await client
        .from("place_images")
        .update({ is_cover: true })
        .eq("id", nextCover.id);
      await client
        .from("places")
        .update({ image_url: nextCover.image_url })
        .eq("id", placeId);
    } else {
      await client.from("places").update({ image_url: null }).eq("id", placeId);
    }
  }

  const result = await listPlaces(client);

  if (result.error) {
    return Response.json({ message: result.error }, { status: 500 });
  }

  return Response.json({ places: result.places });
}
