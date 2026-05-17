"use client";

import { Loader2, LogIn } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsLoading(true);

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (result.error) {
      setMessage(result.error.message);
      setIsLoading(false);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setMessage("Đã tạo tài khoản. Kiểm tra email để xác nhận nếu Supabase yêu cầu.");
      setIsLoading(false);
      return;
    }

    window.alert("Đăng nhập thành công.");
    let destination = nextPath;
    const session = result.data.session;

    if (session && nextPath === "/") {
      const adminResponse = await fetch("/api/admin/me", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (adminResponse.ok) {
        destination = "/admin";
      }
    }

    router.push(destination);
    router.refresh();
  }

  return (
    <div className="w-full rounded-[2rem] border border-[#D8E8D8] bg-white p-6 shadow-sm md:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006C32]">
        <LogIn size={24} />
      </div>
      <h1 className="mt-5 text-3xl font-black">
        {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
      </h1>
      <p className="mt-2 text-sm font-semibold leading-6 text-[#647067]">
        Đăng nhập để lưu địa điểm yêu thích và xem lại trên nhiều thiết bị.
      </p>

      <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          required
          className="w-full rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none focus:border-[#006C32]"
        />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mật khẩu"
          required
          minLength={6}
          className="w-full rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none focus:border-[#006C32]"
        />

        {message ? (
          <p className="rounded-2xl bg-[#F7FAF6] px-4 py-3 text-sm font-bold text-[#647067]">
            {message}
          </p>
        ) : null}

        <button
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3 text-sm font-black text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? <Loader2 size={17} className="animate-spin" /> : null}
          {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setMessage("");
        }}
        className="mt-5 text-sm font-black text-[#006C32] hover:text-[#064E3B]"
      >
        {mode === "login"
          ? "Chưa có tài khoản? Tạo tài khoản"
          : "Đã có tài khoản? Đăng nhập"}
      </button>
    </div>
  );
}
