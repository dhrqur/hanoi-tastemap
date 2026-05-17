"use client";

import { Bookmark, Coffee, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      setIsLoggedIn(Boolean(session));
      setIsAuthLoading(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(Boolean(session));
      setIsAuthLoading(false);
    });

    void loadSession();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    router.refresh();

    if (pathname === "/favorites" || pathname.startsWith("/admin")) {
      router.push("/");
    }
  }

  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <Link href="/" className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#ECFDF5]">
          <Coffee size={21} className="text-[#006C32]" />
          <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-[#F7FAF6] bg-[#BDD753]" />
        </div>

        <div className="leading-tight">
          <p className="text-base font-black text-[#006C32]">
            Hanoi TasteMap
          </p>
          <p className="text-xs font-bold text-[#647067]">
            ăn gì, cafe đâu?
          </p>
        </div>
      </Link>

      <nav className="hidden items-center gap-12 text-sm font-extrabold text-[#10231A] md:flex">
        <Link href="/" className="transition hover:text-[#006C32]">
          Trang chủ
        </Link>
        <Link href="/explore" className="transition hover:text-[#006C32]">
          Khám phá
        </Link>
        <Link href="/chatbot" className="transition hover:text-[#006C32]">
          AI gợi ý
        </Link>
      </nav>

      <div className="flex items-center gap-6">
        <Link
          href="/favorites"
          aria-label="Danh sách đã lưu"
          className="hidden text-[#006C32] md:block"
        >
          <Bookmark size={22} />
        </Link>

        {isLoggedIn ? (
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-full bg-[#006C32] px-7 py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#064E3B]"
          >
            <LogOut size={16} />
            Đăng xuất
          </button>
        ) : (
          <Link
            href="/login"
            aria-disabled={isAuthLoading}
            className="rounded-full bg-[#006C32] px-7 py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#064E3B]"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
}
