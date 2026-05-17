"use client";

import { Heart, Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type FavoriteButtonProps = {
  placeId: number;
  className?: string;
  showLabel?: boolean;
};

export default function FavoriteButton({
  placeId,
  className,
  showLabel = true,
}: FavoriteButtonProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadFavoriteState() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      if (!session) {
        setIsLoading(false);
        return;
      }

      const response = await fetch(`/api/favorites?placeId=${placeId}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!isMounted) {
        return;
      }

      if (response.ok) {
        const data = (await response.json()) as { favorites?: unknown[] };
        setIsFavorite(Boolean(data.favorites?.length));
      }

      setIsLoading(false);
    }

    void loadFavoriteState();

    return () => {
      isMounted = false;
    };
  }, [placeId]);

  async function toggleFavorite() {
    setMessage("");
    setIsLoading(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (isFavorite) {
      const response = await fetch(`/api/favorites?placeId=${placeId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const data = (await response.json()) as { message?: string };
        setMessage(data.message ?? "Chua the bo yeu thich.");
      } else {
        setIsFavorite(false);
      }
    } else {
      const response = await fetch("/api/favorites", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ placeId }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { message?: string };
        setMessage(data.message ?? "Chua the them yeu thich.");
      } else {
        setIsFavorite(true);
      }
    }

    setIsLoading(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggleFavorite}
        disabled={isLoading}
        aria-label={isFavorite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"}
        aria-pressed={isFavorite}
        className={
          className ??
          "flex w-full items-center justify-center gap-2 rounded-2xl border border-[#D8E8D8] bg-white px-5 py-3.5 text-sm font-black text-[#006C32] hover:bg-[#ECFDF5] disabled:cursor-not-allowed disabled:opacity-70"
        }
      >
        {isLoading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
        )}
        {showLabel ? (
          <span>{isFavorite ? "Đã thêm yêu thích" : "Thêm vào yêu thích"}</span>
        ) : null}
      </button>

      {message ? (
        <p className="mt-2 text-xs font-semibold text-red-600">{message}</p>
      ) : null}
    </div>
  );
}
