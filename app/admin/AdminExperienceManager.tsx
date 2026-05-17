"use client";

import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

export type AdminExperience = {
  id: number;
  place_id: number;
  rating: number;
  content: string;
  is_visible: boolean;
  created_at: string;
};

export type PlaceSummary = {
  id: number;
  name: string;
  district: string;
};

type AdminResponse = {
  message?: string;
  experiences?: AdminExperience[];
  places?: PlaceSummary[];
};

type FilterValue = "all" | "pending" | "visible";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Chưa rõ";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getPlaceLabel(place?: PlaceSummary) {
  if (!place) {
    return "Địa điểm không rõ";
  }

  return `${place.name} · ${place.district}`;
}

type AdminExperienceManagerProps = {
  accessToken: string;
  adminEmail: string;
  initialExperiences: AdminExperience[];
  initialPlaces: PlaceSummary[];
};

export default function AdminExperienceManager({
  accessToken,
  adminEmail,
  initialExperiences,
  initialPlaces,
}: AdminExperienceManagerProps) {
  const [experiences, setExperiences] =
    useState<AdminExperience[]>(initialExperiences);
  const [places, setPlaces] = useState<PlaceSummary[]>(initialPlaces);
  const [filter, setFilter] = useState<FilterValue>("pending");
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState("");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState({
    placeId: "",
    rating: 5,
    content: "",
    isVisible: false,
  });
  const [newDraft, setNewDraft] = useState({
    placeId: "",
    rating: 5,
    content: "",
    isVisible: false,
  });

  const placeById = useMemo(() => {
    return new Map(places.map((place) => [place.id, place]));
  }, [places]);

  const filteredExperiences = useMemo(() => {
    if (filter === "pending") {
      return experiences.filter((experience) => !experience.is_visible);
    }

    if (filter === "visible") {
      return experiences.filter((experience) => experience.is_visible);
    }

    return experiences;
  }, [experiences, filter]);

  const counts = useMemo(
    () => ({
      all: experiences.length,
      pending: experiences.filter((experience) => !experience.is_visible)
        .length,
      visible: experiences.filter((experience) => experience.is_visible).length,
    }),
    [experiences]
  );

  async function requestAdmin(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    body?: Record<string, unknown>,
    queryString = ""
  ) {
    const response = await fetch(`/api/admin/experiences${queryString}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = (await response.json()) as AdminResponse;

    if (!response.ok) {
      throw new Error(result.message ?? "Thao tác admin thất bại.");
    }

    if (result.experiences) {
      setExperiences(result.experiences);
    }

    if (result.places) {
      setPlaces(result.places);
      setNewDraft((current) => ({
        ...current,
        placeId: current.placeId || String(result.places?.[0]?.id ?? ""),
      }));
    }

    return result;
  }

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/experiences", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const result = (await response.json()) as AdminResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Không tải được dữ liệu admin.");
      }

      setExperiences(result.experiences ?? []);
      setPlaces(result.places ?? []);
      setNewDraft((current) => ({
        ...current,
        placeId: current.placeId || String(result.places?.[0]?.id ?? ""),
      }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  async function createExperience(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    try {
      await requestAdmin("POST", newDraft);
      setNewDraft((current) => ({
        ...current,
        rating: 5,
        content: "",
        isVisible: false,
      }));
      setMessage("Đã thêm bình luận.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsLoading(false);
    }
  }

  function startEdit(experience: AdminExperience) {
    setEditingId(experience.id);
    setEditDraft({
      placeId: String(experience.place_id),
      rating: experience.rating,
      content: experience.content,
      isVisible: experience.is_visible,
    });
  }

  async function saveEdit(id: number) {
    setIsLoading(true);
    setMessage("");

    try {
      await requestAdmin("PATCH", {
        id,
        ...editDraft,
      });
      setEditingId(null);
      setMessage("Đã lưu bình luận.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsLoading(false);
    }
  }

  async function toggleVisible(experience: AdminExperience) {
    setTogglingId(experience.id);
    setMessage("");

    try {
      await requestAdmin("PATCH", {
        id: experience.id,
        placeId: experience.place_id,
        rating: experience.rating,
        content: experience.content,
        isVisible: !experience.is_visible,
      });
      setToast(
        experience.is_visible
          ? "Đã ẩn bình luận."
          : "Đã duyệt và hiển thị bình luận."
      );
      window.setTimeout(() => setToast(""), 2200);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteExperience(id: number) {
    const confirmed = window.confirm("Xóa bình luận này?");

    if (!confirmed) {
      return;
    }

    setIsLoading(true);
    setMessage("");

    try {
      await requestAdmin("DELETE", undefined, `?id=${id}`);
      setMessage("Đã xóa bình luận.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-[#006C32]">
            Admin
          </p>
          <h1 className="mt-1 text-3xl font-black">
            Quản lý bình luận trải nghiệm
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-[#647067]">
            Duyệt bình luận chờ hiển thị, sửa nội dung, thêm bình luận thủ công
            hoặc xóa bình luận không phù hợp.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D8E8D8] bg-white px-5 py-3 text-sm font-bold text-[#647067] shadow-sm">
          Đang đăng nhập: <span className="text-[#006C32]">{adminEmail}</span>
        </div>
      </div>

      {message ? (
        <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {message}
        </div>
      ) : null}

      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-[#10231A] px-4 py-3 text-sm font-black text-white shadow-xl">
          {toast}
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="rounded-[1.75rem] border border-[#D8E8D8] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black">Thêm bình luận</h2>
            <Plus size={19} className="text-[#006C32]" />
          </div>

          <form className="mt-5 space-y-4" onSubmit={createExperience}>
            <label className="block">
              <span className="text-xs font-black uppercase text-[#647067]">
                Địa điểm
              </span>
              <select
                value={newDraft.placeId}
                onChange={(event) =>
                  setNewDraft((current) => ({
                    ...current,
                    placeId: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-bold outline-none focus:border-[#006C32]"
              >
                {places.map((place) => (
                  <option key={place.id} value={place.id}>
                    {getPlaceLabel(place)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-black uppercase text-[#647067]">
                Số sao
              </span>
              <input
                type="number"
                min={1}
                max={5}
                value={newDraft.rating}
                onChange={(event) =>
                  setNewDraft((current) => ({
                    ...current,
                    rating: Number(event.target.value),
                  }))
                }
                className="mt-2 w-full rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-bold outline-none focus:border-[#006C32]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-black uppercase text-[#647067]">
                Nội dung
              </span>
              <textarea
                value={newDraft.content}
                onChange={(event) =>
                  setNewDraft((current) => ({
                    ...current,
                    content: event.target.value,
                  }))
                }
                rows={5}
                className="mt-2 w-full resize-none rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold leading-6 outline-none focus:border-[#006C32]"
              />
            </label>

            <label className="flex items-center gap-3 rounded-2xl bg-[#F7FAF6] px-4 py-3 text-sm font-bold text-[#10231A]">
              <input
                type="checkbox"
                checked={newDraft.isVisible}
                onChange={(event) =>
                  setNewDraft((current) => ({
                    ...current,
                    isVisible: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#006C32]"
              />
              Hiển thị ngay
            </label>

            <button
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3 text-sm font-black text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? <Loader2 size={17} className="animate-spin" /> : null}
              Thêm bình luận
            </button>
          </form>
        </section>

        <section className="rounded-[1.75rem] border border-[#D8E8D8] bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-black">Danh sách bình luận</h2>
              <p className="mt-1 text-sm font-semibold text-[#647067]">
                {counts.pending} chờ duyệt · {counts.visible} đang hiển thị
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["pending", `Chờ duyệt (${counts.pending})`],
                  ["visible", `Đang hiển thị (${counts.visible})`],
                  ["all", `Tất cả (${counts.all})`],
                ] as Array<[FilterValue, string]>
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-full px-4 py-2 text-xs font-black ${
                    filter === value
                      ? "bg-[#006C32] text-white"
                      : "bg-[#ECFDF5] text-[#006C32]"
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => void loadData()}
                disabled={isLoading}
                aria-label="Tải lại"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7FAF6] text-[#006C32] disabled:opacity-60"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          <div className="mt-5 max-h-[720px] space-y-3 overflow-y-auto pr-1">
            {filteredExperiences.map((experience) => {
              const isEditing = editingId === experience.id;
              const place = placeById.get(experience.place_id);

              return (
                <article
                  key={experience.id}
                  className={`rounded-3xl border p-4 ${
                    experience.is_visible
                      ? "border-[#BDE8CA] bg-[#F3FCF6]"
                      : "border-amber-200 bg-amber-50/60"
                  }`}
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${
                            experience.is_visible
                              ? "bg-[#ECFDF5] text-[#006C32]"
                              : "bg-white text-amber-700"
                          }`}
                        >
                          {experience.is_visible ? "Đang hiển thị" : "Chờ duyệt"}
                        </span>
                        <span className="text-xs font-bold text-[#647067]">
                          {formatDate(experience.created_at)}
                        </span>
                      </div>

                      <h3 className="mt-2 text-sm font-black text-[#10231A]">
                        {getPlaceLabel(place)}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => toggleVisible(experience)}
                        disabled={togglingId === experience.id}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#006C32] shadow-sm"
                        aria-label={
                          experience.is_visible
                            ? "Ẩn bình luận"
                            : "Hiển thị bình luận"
                        }
                      >
                        {togglingId === experience.id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : experience.is_visible ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(experience)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#006C32] shadow-sm"
                        aria-label="Sửa bình luận"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExperience(experience.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-500 shadow-sm"
                        aria-label="Xóa bình luận"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-4 space-y-3">
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_100px_140px]">
                        <select
                          value={editDraft.placeId}
                          onChange={(event) =>
                            setEditDraft((current) => ({
                              ...current,
                              placeId: event.target.value,
                            }))
                          }
                          className="rounded-2xl border border-[#D8E8D8] bg-white px-4 py-3 text-sm font-bold outline-none focus:border-[#006C32]"
                        >
                          {places.map((placeOption) => (
                            <option key={placeOption.id} value={placeOption.id}>
                              {getPlaceLabel(placeOption)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={editDraft.rating}
                          onChange={(event) =>
                            setEditDraft((current) => ({
                              ...current,
                              rating: Number(event.target.value),
                            }))
                          }
                          className="rounded-2xl border border-[#D8E8D8] bg-white px-4 py-3 text-sm font-bold outline-none focus:border-[#006C32]"
                        />
                        <label className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#10231A]">
                          <input
                            type="checkbox"
                            checked={editDraft.isVisible}
                            onChange={(event) =>
                              setEditDraft((current) => ({
                                ...current,
                                isVisible: event.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-[#006C32]"
                          />
                          Hiển thị
                        </label>
                      </div>

                      <textarea
                        value={editDraft.content}
                        onChange={(event) =>
                          setEditDraft((current) => ({
                            ...current,
                            content: event.target.value,
                          }))
                        }
                        rows={4}
                        className="w-full resize-none rounded-2xl border border-[#D8E8D8] bg-white px-4 py-3 text-sm font-semibold leading-6 outline-none focus:border-[#006C32]"
                      />

                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-black text-[#647067]"
                        >
                          <X size={16} />
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(experience.id)}
                          className="inline-flex items-center gap-2 rounded-2xl bg-[#006C32] px-4 py-2.5 text-sm font-black text-white"
                        >
                          <Save size={16} />
                          Lưu
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <p className="text-sm font-semibold leading-6 text-[#10231A]">
                        {experience.content}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-sm font-black text-[#006C32]">
                        <Check size={16} />
                        {experience.rating}/5 sao
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            {!filteredExperiences.length ? (
              <div className="rounded-3xl border border-dashed border-[#D8E8D8] bg-[#F7FAF6] px-5 py-12 text-center">
                <p className="text-sm font-black text-[#647067]">
                  Chưa có bình luận trong bộ lọc này.
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
