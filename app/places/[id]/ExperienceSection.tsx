"use client";

import { Star, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ShareExperienceButton, {
  type SharedExperience,
} from "./ShareExperienceButton";

type ExperienceSectionProps = {
  placeId: number;
};

type ExperienceItem = SharedExperience & {
  source?: "database";
};

const anonymousName = "Người dùng ẩn danh";

function formatTime(value: string, source?: ExperienceItem["source"]) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Vừa xong";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1 text-[#006C32]">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={14}
          fill={value <= rating ? "currentColor" : "none"}
          className={value <= rating ? "text-[#006C32]" : "text-slate-300"}
        />
      ))}
    </div>
  );
}

export default function ExperienceSection({ placeId }: ExperienceSectionProps) {
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [visibleCount, setVisibleCount] = useState(4);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadExperiences() {
      try {
        const response = await fetch(`/api/experiences?placeId=${placeId}`);
        const result = (await response.json()) as {
          experiences?: SharedExperience[];
        };

        if (!isMounted) {
          return;
        }

        const databaseExperiences =
          result.experiences?.map((experience) => ({
            ...experience,
            source: "database" as const,
          })) ?? [];

        setExperiences(databaseExperiences);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadExperiences();

    return () => {
      isMounted = false;
    };
  }, [placeId]);

  const visibleExperiences = useMemo(
    () => experiences.slice(0, visibleCount),
    [experiences, visibleCount]
  );
  const hasMore = visibleCount < experiences.length;

  return (
    <section className="mt-8 rounded-[2rem] bg-white p-6 shadow-sm md:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-950">
            Trải nghiệm từ người đã đi
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Góc nhìn thực tế để bạn chọn chỗ hợp gu hơn.
          </p>
        </div>

        <ShareExperienceButton
          placeId={placeId}
          onSubmitted={() =>
            setNotice("Đã gửi trải nghiệm. Bình luận sẽ hiển thị sau khi được duyệt.")
          }
        />
      </div>

      {notice ? (
        <div className="mt-5 flex items-start justify-between gap-3 rounded-2xl border border-[#D8E8D8] bg-[#ECFDF5] px-4 py-3 text-sm font-bold text-[#006C32]">
          <p>{notice}</p>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="shrink-0 text-xs font-black text-[#064E3B]"
          >
            Đóng
          </button>
        </div>
      ) : null}

      <div className="mt-6 max-h-[560px] overflow-y-auto pr-1">
        <div className="grid gap-4 md:grid-cols-2">
          {visibleExperiences.map((review) => (
            <article
              key={`${review.source}-${review.id}`}
              className="rounded-3xl border border-slate-100 bg-slate-50 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-800 shadow-sm">
                    <UserRound size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      {anonymousName}
                    </h3>
                    <p className="text-xs font-semibold text-slate-400">
                      {formatTime(review.created_at, review.source)}
                    </p>
                  </div>
                </div>

                <RatingStars rating={review.rating} />
              </div>

              <p className="mt-4 text-sm font-medium leading-6 text-slate-600">
                {review.content}
              </p>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-slate-400">
          {isLoading
            ? "Đang tải bình luận..."
            : `${experiences.length} bình luận`}
        </p>

        {hasMore ? (
          <button
            type="button"
            onClick={() => setVisibleCount((current) => current + 4)}
            className="rounded-2xl bg-[#ECFDF5] px-5 py-2.5 text-sm font-black text-[#006C32] hover:bg-[#DDF3E6]"
          >
            Xem thêm bình luận
          </button>
        ) : null}
      </div>
    </section>
  );
}
