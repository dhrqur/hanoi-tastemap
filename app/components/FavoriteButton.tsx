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
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) {
        return;
      }

      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("favorites")
        .select("id")
        .eq("user_id", user.id)
        .eq("place_id", placeId)
        .maybeSingle();

      if (!isMounted) {
        return;
      }

      setIsFavorite(Boolean(data && !error));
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
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (isFavorite) {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("place_id", placeId);

      if (error) {
        setMessage(error.message);
      } else {
        setIsFavorite(false);
      }
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        place_id: placeId,
      });

      if (error) {
        setMessage(error.message);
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
