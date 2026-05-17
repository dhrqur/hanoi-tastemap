import { createClient } from "@supabase/supabase-js";

function getAllowedAdminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json(
      { message: "Chưa cấu hình Supabase admin key." },
      { status: 500 }
    );
  }

  if (!token) {
    return Response.json({ message: "Chưa đăng nhập." }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user?.email) {
    return Response.json({ message: "Phiên đăng nhập không hợp lệ." }, { status: 401 });
  }

  const allowedEmails = getAllowedAdminEmails();
  const isAdmin = allowedEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    return Response.json(
      { message: "Tài khoản này không có quyền admin." },
      { status: 403 }
    );
  }

  return Response.json({ email: user.email });
}
