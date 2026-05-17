"use client";

import { Loader2, MessageSquareText, Star, X } from "lucide-react";
import { useEffect, useState } from "react";

type ShareExperienceButtonProps = {
  placeId: number;
  onSubmitted?: () => void;
};

export type SharedExperience = {
  id: number;
  rating: number;
  content: string;
  created_at: string;
};

const anonymousName = "Người dùng ẩn danh";

export default function ShareExperienceButton({
  placeId,
  onSubmitted,
}: ShareExperienceButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsLoading(true);

    const response = await fetch("/api/experiences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        placeId,
        rating,
        content: content.trim(),
      }),
    });
    const result = (await response.json()) as {
      message?: string;
      experience?: SharedExperience;
    };

    if (!response.ok) {
      setMessage(result.message ?? "Không gửi được trải nghiệm.");
      setIsLoading(false);
      return;
    }

    setContent("");
    setRating(5);
    setIsLoading(false);
    setIsOpen(false);
    onSubmitted?.();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setMessage("");
        }}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-5 py-3 text-sm font-black text-emerald-800 hover:bg-emerald-100"
      >
        <MessageSquareText size={17} />
        Chia sẻ trải nghiệm của bạn
      </button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-experience-title"
        >
          <div className="w-full max-w-lg rounded-[1.75rem] bg-white p-5 shadow-2xl md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase text-emerald-700">
                  {anonymousName}
                </p>
                <h3
                  id="share-experience-title"
                  className="mt-1 text-2xl font-black text-slate-950"
                >
                  Chia sẻ trải nghiệm
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng popup"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="text-sm font-black text-slate-800">
                  Đánh giá
                </label>
                <div className="mt-2 flex gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} sao`}
                      aria-pressed={rating === value}
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                        value <= rating
                          ? "border-[#BDD753] bg-[#ECFDF5] text-[#006C32]"
                          : "border-slate-200 bg-white text-slate-300"
                      }`}
                    >
                      <Star
                        size={19}
                        fill={value <= rating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="experience-content"
                  className="text-sm font-black text-slate-800"
                >
                  Nội dung
                </label>
                <textarea
                  id="experience-content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  required
                  minLength={10}
                  rows={5}
                  placeholder="Bạn thấy không gian, món ăn, giá cả hoặc phục vụ thế nào?"
                  className="mt-2 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-6 text-slate-800 outline-none focus:border-[#006C32] focus:bg-white"
                />
              </div>

              {message ? (
                <p className="rounded-2xl bg-[#F7FAF6] px-4 py-3 text-sm font-bold text-[#647067]">
                  {message}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-slate-700 hover:bg-slate-200"
                >
                  Để sau
                </button>
                <button
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3 text-sm font-black text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : null}
                  Gửi trải nghiệm
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
