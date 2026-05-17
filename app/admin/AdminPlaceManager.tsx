"use client";

import {
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

export type AdminPlace = {
  id: number;
  name: string;
  category: string;
  district: string;
  address: string;
  map_url?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  opening_hours?: string | null;
  description?: string | null;
  image_url?: string | null;
  tags?: string[] | null;
  amenities?: string[] | null;
  rating_avg?: number | null;
  is_active?: boolean | null;
  is_featured?: boolean | null;
  featured_order?: number | null;
  created_at?: string;
  place_images?: Array<{
    id: number;
    place_id: number;
    image_url: string;
    alt_text?: string | null;
    is_cover?: boolean | null;
    sort_order?: number | null;
    created_at?: string;
  }>;
};

type AdminPlaceManagerProps = {
  accessToken: string;
  initialPlaces: AdminPlace[];
};

type PlacesResponse = {
  message?: string;
  place?: {
    id: number;
  };
  places?: AdminPlace[];
};

type PlaceDraft = {
  id?: number;
  name: string;
  category: string;
  district: string;
  address: string;
  mapUrl: string;
  priceMin: string;
  priceMax: string;
  openingHours: string;
  description: string;
  imageUrl: string;
  tags: string;
  amenities: string;
  isActive: boolean;
  isFeatured: boolean;
  featuredOrder: string;
};

type PlaceDraftErrors = Partial<Record<keyof PlaceDraft, string>>;

const emptyDraft: PlaceDraft = {
  name: "",
  category: "Cafe",
  district: "Ba Đình",
  address: "",
  mapUrl: "",
  priceMin: "",
  priceMax: "",
  openingHours: "",
  description: "",
  imageUrl: "",
  tags: "",
  amenities: "",
  isActive: true,
  isFeatured: false,
  featuredOrder: "",
};

const hanoiDistricts = [
  "Ba Đình",
  "Hoàn Kiếm",
  "Tây Hồ",
  "Long Biên",
  "Cầu Giấy",
  "Đống Đa",
  "Hai Bà Trưng",
  "Hoàng Mai",
  "Thanh Xuân",
  "Sóc Sơn",
  "Đông Anh",
  "Gia Lâm",
  "Nam Từ Liêm",
  "Thanh Trì",
  "Bắc Từ Liêm",
  "Mê Linh",
  "Hà Đông",
  "Sơn Tây",
  "Ba Vì",
  "Phúc Thọ",
  "Đan Phượng",
  "Hoài Đức",
  "Quốc Oai",
  "Thạch Thất",
  "Chương Mỹ",
  "Thanh Oai",
  "Thường Tín",
  "Phú Xuyên",
  "Ứng Hòa",
  "Mỹ Đức",
];

const placeCategories = ["Cafe", "Quán ăn"];

function parseDraftAmount(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

function isValidUrl(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return true;
  }

  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function validatePlaceDraft(draft: PlaceDraft) {
  const name = draft.name.trim();
  const address = draft.address.trim();
  const priceMin = parseDraftAmount(draft.priceMin);
  const priceMax = parseDraftAmount(draft.priceMax);
  const featuredOrder = draft.featuredOrder.trim()
    ? Number(draft.featuredOrder)
    : null;
  const errors: PlaceDraftErrors = {};

  if (!name) {
    errors.name = "Tên quán là bắt buộc.";
  }

  if (!placeCategories.includes(draft.category)) {
    errors.category = "Danh mục không hợp lệ.";
  }

  if (!hanoiDistricts.includes(draft.district)) {
    errors.district = "Khu vực không hợp lệ.";
  }

  if (!address) {
    errors.address = "Địa chỉ là bắt buộc.";
  }

  if (Number.isNaN(priceMin)) {
    errors.priceMin = "Giá phải là số không âm.";
  }

  if (Number.isNaN(priceMax)) {
    errors.priceMax = "Giá phải là số không âm.";
  }

  if (priceMin !== null && priceMax !== null && priceMax < priceMin) {
    errors.priceMax = "Giá cao nhất phải lớn hơn hoặc bằng giá thấp nhất.";
  }

  if (!isValidUrl(draft.mapUrl)) {
    errors.mapUrl = "Google Maps URL không hợp lệ.";
  }

  if (
    draft.featuredOrder.trim() &&
    (featuredOrder === null ||
      !Number.isInteger(featuredOrder) ||
      featuredOrder <= 0)
  ) {
    errors.featuredOrder = "Thứ tự hiển thị phải là số nguyên dương.";
  }

  return errors;
}

function getFirstErrorField(errors: PlaceDraftErrors) {
  return (
    ([
      "name",
      "category",
      "district",
      "address",
      "priceMin",
      "priceMax",
      "mapUrl",
      "featuredOrder",
    ] as Array<keyof PlaceDraft>).find((field) => errors[field]) ?? null
  );
}

const fieldMap: Record<string, keyof PlaceDraft> = {
  name: "name",
  ten: "name",
  "tên": "name",
  category: "category",
  "danh mục": "category",
  district: "district",
  "khu vực": "district",
  address: "address",
  "địa chỉ": "address",
  map_url: "mapUrl",
  mapurl: "mapUrl",
  price_min: "priceMin",
  pricemin: "priceMin",
  price_max: "priceMax",
  pricemax: "priceMax",
  opening_hours: "openingHours",
  openinghours: "openingHours",
  description: "description",
  "mô tả": "description",
  tags: "tags",
  amenities: "amenities",
  is_active: "isActive",
  isactive: "isActive",
  is_featured: "isFeatured",
  isfeatured: "isFeatured",
  featured_order: "featuredOrder",
  featuredorder: "featuredOrder",
};

function toText(value: unknown) {
  return value === null || value === undefined ? "" : String(value).trim();
}

function toBoolean(value: unknown) {
  if (typeof value === "boolean") {
    return value;
  }

  const normalized = toText(value).toLowerCase();

  return !["false", "0", "no", "không", "ẩn"].includes(normalized);
}

function placeToDraft(place: AdminPlace): PlaceDraft {
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    district: place.district,
    address: place.address,
    mapUrl: place.map_url ?? "",
    priceMin: place.price_min ? String(place.price_min) : "",
    priceMax: place.price_max ? String(place.price_max) : "",
    openingHours: place.opening_hours ?? "",
    description: place.description ?? "",
    imageUrl: place.image_url ?? "",
    tags: (place.tags ?? []).join(", "),
    amenities: (place.amenities ?? []).join(", "),
    isActive: place.is_active ?? true,
    isFeatured: place.is_featured ?? false,
    featuredOrder: place.featured_order ? String(place.featured_order) : "",
  };
}

function normalizeImportedRows(rows: Record<string, unknown>[]) {
  return rows
    .map((row) => {
      const draft = { ...emptyDraft };

      for (const [key, value] of Object.entries(row)) {
        const normalizedKey = key.trim().toLowerCase();
        const mappedKey = fieldMap[normalizedKey];

        if (!mappedKey) {
          continue;
        }

        if (mappedKey === "isActive") {
          draft.isActive = toBoolean(value);
        } else {
          draft[mappedKey] = toText(value) as never;
        }
      }

      return draft;
    })
    .filter((row) => row.name && row.category && row.district && row.address);
}

export default function AdminPlaceManager({
  accessToken,
  initialPlaces,
}: AdminPlaceManagerProps) {
  const [places, setPlaces] = useState(initialPlaces);
  const [draft, setDraft] = useState<PlaceDraft>(emptyDraft);
  const [editDraft, setEditDraft] = useState<PlaceDraft>(emptyDraft);
  const [draftErrors, setDraftErrors] = useState<PlaceDraftErrors>({});
  const [editDraftErrors, setEditDraftErrors] = useState<PlaceDraftErrors>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [deletingPlaceId, setDeletingPlaceId] = useState<number | null>(null);
  const [uploadingPlaceId, setUploadingPlaceId] = useState<number | null>(null);
  const [settingCoverImageId, setSettingCoverImageId] = useState<number | null>(null);
  const [deletingImageId, setDeletingImageId] = useState<number | null>(null);
  const [pendingDeletedImageIds, setPendingDeletedImageIds] = useState<
    Record<number, number[]>
  >({});
  const [altTextDraft, setAltTextDraft] = useState<Record<number, string>>({});
  const [newPlaceImages, setNewPlaceImages] = useState<File[]>([]);
  const [newPlaceCoverIndex, setNewPlaceCoverIndex] = useState(0);
  const createFieldRefs = useRef<Partial<Record<keyof PlaceDraft, HTMLElement | null>>>({});
  const editFieldRefs = useRef<Partial<Record<keyof PlaceDraft, HTMLElement | null>>>({});

  function focusFirstInvalidField(
    errors: PlaceDraftErrors,
    refs: React.MutableRefObject<Partial<Record<keyof PlaceDraft, HTMLElement | null>>>
  ) {
    const field = getFirstErrorField(errors);

    if (!field) {
      return;
    }

    window.setTimeout(() => {
      refs.current[field]?.focus();
      refs.current[field]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 0);
  }

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return places;
    }

    return places.filter((place) =>
      [place.name, place.category, place.district, place.address]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [places, query]);

  const requestPlaces = useCallback(
    async (
      method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
      body?: Record<string, unknown>,
      queryString = ""
    ) => {
      const response = await fetch(`/api/admin/places${queryString}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = (await response.json()) as PlacesResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Thao tác quán thất bại.");
      }

      if (result.places) {
        setPlaces(result.places);
      }
    },
    [accessToken]
  );

  async function refreshPlaces() {
    setIsRefreshing(true);
    setMessage("");

    try {
      await requestPlaces("GET");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsRefreshing(false);
    }
  }

  async function createPlace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validatePlaceDraft(draft);

    if (getFirstErrorField(validationErrors)) {
      setDraftErrors(validationErrors);
      focusFirstInvalidField(validationErrors, createFieldRefs);
      return;
    }

    setDraftErrors({});
    setIsCreating(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/places", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(draft),
      });
      const result = (await response.json()) as PlacesResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Không thêm được quán.");
      }

      if (result.place?.id && newPlaceImages.length) {
        for (const [index, file] of newPlaceImages.entries()) {
          await uploadPlaceImage(result.place.id, file, {
            isCover: index === newPlaceCoverIndex,
            altText: draft.name,
            silent: true,
          });
        }
      } else if (result.places) {
        setPlaces(result.places);
      }

      setDraft(emptyDraft);
      setDraftErrors({});
      setNewPlaceImages([]);
      setNewPlaceCoverIndex(0);
      setMessage("Đã thêm quán.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsCreating(false);
    }
  }

  async function savePlace() {
    if (!editingId) {
      return;
    }

    const validationErrors = validatePlaceDraft(editDraft);

    if (getFirstErrorField(validationErrors)) {
      setEditDraftErrors(validationErrors);
      focusFirstInvalidField(validationErrors, editFieldRefs);
      return;
    }

    setEditDraftErrors({});
    setIsSaving(true);
    setMessage("");

    try {
      await requestPlaces("PATCH", { ...editDraft, id: editingId });
      const imageIdsToDelete = pendingDeletedImageIds[editingId] ?? [];

      for (const imageId of imageIdsToDelete) {
        await deletePlaceImageOnServer(editingId, imageId);
      }

      if (imageIdsToDelete.length) {
        await requestPlaces("GET");
      }

      setPendingDeletedImageIds((current) => {
        const next = { ...current };
        delete next[editingId];
        return next;
      });
      setEditingId(null);
      setMessage("Đã lưu quán.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deletePlace(id: number) {
    if (!window.confirm("Xóa quán này? Nếu quán đang có dữ liệu liên quan, Supabase có thể chặn xóa.")) {
      return;
    }

    setDeletingPlaceId(id);
    setMessage("");

    try {
      await requestPlaces("DELETE", undefined, `?id=${id}`);
      setMessage("Đã xóa quán.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setDeletingPlaceId(null);
    }
  }

  async function importFile(file: File) {
    setIsImporting(true);
    setMessage("");

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
        defval: "",
      });
      const importedPlaces = normalizeImportedRows(rows);

      if (!importedPlaces.length) {
        throw new Error("Không tìm thấy dòng hợp lệ trong file.");
      }

      await requestPlaces("POST", { places: importedPlaces });
      setMessage(`Đã import ${importedPlaces.length} quán.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setIsImporting(false);
    }
  }

  async function uploadPlaceImage(
    placeId: number,
    file: File,
    options?: {
      isCover?: boolean;
      altText?: string;
      silent?: boolean;
    }
  ) {
    setUploadingPlaceId(placeId);

    if (!options?.silent) {
      setMessage("");
    }

    try {
      const formData = new FormData();
      formData.append("placeId", String(placeId));
      formData.append("file", file);
      formData.append("isCover", String(options?.isCover ?? false));
      formData.append("altText", options?.altText ?? altTextDraft[placeId] ?? "");

      const response = await fetch("/api/admin/place-images", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });
      const result = (await response.json()) as PlacesResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Không tải được ảnh.");
      }

      if (result.places) {
        setPlaces(result.places);
      }

      if (!options?.silent) {
        setAltTextDraft((current) => ({ ...current, [placeId]: "" }));
        setMessage("Đã tải ảnh lên.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không rõ lỗi.");
    } finally {
      setUploadingPlaceId(null);
    }
  }

  async function setCoverImage(placeId: number, imageId: number) {
    setSettingCoverImageId(imageId);
    setMessage("");

    try {
      const response = await fetch("/api/admin/place-images", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ placeId, imageId }),
      });
      const result = (await response.json()) as PlacesResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Khong dat duoc anh bia.");
      }

      if (result.places) {
        setPlaces(result.places);
      }

    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Khong ro loi.");
    } finally {
      setSettingCoverImageId(null);
    }
  }

  async function deletePlaceImageOnServer(placeId: number, imageId: number) {
    setDeletingImageId(imageId);

    try {
      const response = await fetch(
        `/api/admin/place-images?placeId=${placeId}&imageId=${imageId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const result = (await response.json()) as PlacesResponse;

      if (!response.ok) {
        throw new Error(result.message ?? "Khong xoa duoc anh.");
      }

      if (result.places) {
        setPlaces(result.places);
      }
    } finally {
      setDeletingImageId(null);
    }
  }

  function deletePlaceImage(placeId: number, imageId: number) {
    if (!window.confirm("Xoa anh nay khoi quan?")) {
      return;
    }

    setPendingDeletedImageIds((current) => ({
      ...current,
      [placeId]: Array.from(new Set([...(current[placeId] ?? []), imageId])),
    }));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
      <section className="rounded-[1.75rem] border border-[#D8E8D8] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black">Thêm quán</h2>
          <Plus size={19} className="text-[#006C32]" />
        </div>

        {message ? (
          <div className="mt-4 rounded-2xl bg-[#ECFDF5] px-4 py-3 text-sm font-bold text-[#006C32]">
            {message}
          </div>
        ) : null}

        <form className="mt-5 space-y-3" onSubmit={createPlace}>
          <PlaceFields
            draft={draft}
            errors={draftErrors}
            fieldRefs={createFieldRefs}
            onChange={setDraft}
            onClearError={(field) =>
              setDraftErrors((current) => ({ ...current, [field]: undefined }))
            }
          />

          <div className="rounded-2xl border border-dashed border-[#D8E8D8] bg-[#F7FAF6] p-4">
            <div className="flex items-center gap-2 text-sm font-black text-[#006C32]">
              <ImagePlus size={17} />
              Ảnh của quán mới
            </div>
            <p className="mt-2 text-xs font-semibold leading-5 text-[#647067]">
              Chọn một hoặc nhiều ảnh. Ảnh được tải lên sau khi quán được tạo.
            </p>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                setNewPlaceImages(files);
                setNewPlaceCoverIndex(0);
              }}
              className="mt-4 w-full text-sm font-semibold text-[#647067] file:mr-3 file:rounded-full file:border-0 file:bg-[#006C32] file:px-4 file:py-2 file:text-sm file:font-black file:text-white"
            />

            {newPlaceImages.length ? (
              <div className="mt-4 space-y-2">
                {newPlaceImages.map((file, index) => (
                  <label
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-[#647067]"
                  >
                    <span className="min-w-0 truncate">{file.name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[#10231A]">
                      <input
                        type="radio"
                        name="new-place-cover"
                        checked={newPlaceCoverIndex === index}
                        onChange={() => setNewPlaceCoverIndex(index)}
                        className="h-4 w-4 accent-[#006C32]"
                      />
                      Ảnh bìa
                    </span>
                  </label>
                ))}
              </div>
            ) : null}
          </div>

          <button
            disabled={isCreating}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-5 py-3 text-sm font-black text-white hover:bg-[#064E3B] disabled:opacity-60"
          >
            {isCreating ? <Loader2 size={17} className="animate-spin" /> : null}
            Thêm quán
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-dashed border-[#D8E8D8] bg-[#F7FAF6] p-4">
          <div className="flex items-center gap-2 text-sm font-black text-[#006C32]">
            <FileSpreadsheet size={17} />
            Import Excel / CSV
          </div>
          <p className="mt-2 text-xs font-semibold leading-5 text-[#647067]">
            File cần có cột: name, category, district, address. Có thể thêm
            price_min, price_max, opening_hours, description, tags.
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                void importFile(file);
                event.target.value = "";
              }
            }}
            className="mt-4 w-full text-sm font-semibold text-[#647067] file:mr-3 file:rounded-full file:border-0 file:bg-[#006C32] file:px-4 file:py-2 file:text-sm file:font-black file:text-white"
          />
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-[#D8E8D8] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-lg font-black">Danh sách quán</h2>
            <p className="mt-1 text-sm font-semibold text-[#647067]">
              {places.length} quán trong hệ thống
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm quán..."
              className="min-w-0 rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-2.5 text-sm font-semibold outline-none focus:border-[#006C32]"
            />
            <button
              type="button"
              onClick={() => void refreshPlaces()}
              disabled={isRefreshing}
              aria-label="Tải lại"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[#006C32] disabled:opacity-60"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        <div className="mt-5 max-h-[760px] space-y-3 overflow-y-auto pr-1">
          {filteredPlaces.map((place) => {
            const isEditing = editingId === place.id;
            const visibleImages = (place.place_images ?? []).filter(
              (image) => !pendingDeletedImageIds[place.id]?.includes(image.id)
            );

            return (
              <article
                key={place.id}
                className="rounded-3xl border border-[#D8E8D8] bg-[#F7FAF6] p-4"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#006C32]">
                        {place.category}
                      </span>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#647067]">
                        {place.is_active === false ? "Đang ẩn" : "Đang mở"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-black text-[#10231A]">
                      {place.name}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-[#647067]">
                      {place.district} · {place.address}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(place.id);
                        setEditDraft(placeToDraft(place));
                        setEditDraftErrors({});
                        setPendingDeletedImageIds((current) => {
                          const next = { ...current };
                          delete next[place.id];
                          return next;
                        });
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#006C32] shadow-sm"
                      aria-label="Sửa quán"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePlace(place.id)}
                      disabled={deletingPlaceId === place.id}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-500 shadow-sm"
                      aria-label="Xóa quán"
                    >
                      {deletingPlaceId === place.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-3 rounded-2xl bg-white p-4">
                    <PlaceFields
                      draft={editDraft}
                      errors={editDraftErrors}
                      fieldRefs={editFieldRefs}
                      onChange={setEditDraft}
                      onClearError={(field) =>
                        setEditDraftErrors((current) => ({
                          ...current,
                          [field]: undefined,
                        }))
                      }
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDeletedImageIds((current) => {
                            const next = { ...current };
                            delete next[place.id];
                            return next;
                          });
                          setEditingId(null);
                          setEditDraftErrors({});
                        }}
                        className="inline-flex items-center gap-2 rounded-2xl bg-[#F7FAF6] px-4 py-2.5 text-sm font-black text-[#647067]"
                      >
                        <X size={16} />
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => void savePlace()}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 rounded-2xl bg-[#006C32] px-4 py-2.5 text-sm font-black text-white"
                      >
                        {isSaving ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}
                        Lưu
                      </button>
                    </div>
                  </div>
                ) : null}

                {isEditing ? (
                <div className="mt-4 rounded-2xl bg-white p-4">
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-black text-[#006C32]">
                        <ImagePlus size={17} />
                        Ảnh của quán
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#647067]">
                        Tải ảnh lên từ máy, ảnh đầu tiên sẽ tự làm ảnh bìa nếu
                        quán chưa có ảnh.
                      </p>
                    </div>

                    <div className="grid gap-2 md:grid-cols-[minmax(160px,1fr)_minmax(150px,1fr)] xl:min-w-[420px]">
                      <input
                        value={altTextDraft[place.id] ?? ""}
                        onChange={(event) =>
                          setAltTextDraft((current) => ({
                            ...current,
                            [place.id]: event.target.value,
                          }))
                        }
                        placeholder="Mô tả ảnh"
                        className="rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-2.5 text-sm font-semibold outline-none focus:border-[#006C32]"
                      />
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#006C32] px-4 py-2.5 text-sm font-black text-white hover:bg-[#064E3B]">
                        {uploadingPlaceId === place.id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <ImagePlus size={16} />
                        )}
                        Tải ảnh
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          disabled={uploadingPlaceId === place.id}
                          onChange={(event) => {
                            const file = event.target.files?.[0];

                            if (file) {
                              void uploadPlaceImage(place.id, file);
                              event.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {visibleImages.length ? (
                    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
                      {visibleImages
                        .slice()
                        .sort(
                          (first, second) =>
                            (first.sort_order ?? 0) - (second.sort_order ?? 0)
                        )
                        .map((image) => (
                          <div
                            key={image.id}
                            className="relative overflow-hidden rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6]"
                          >
                            <button
                              type="button"
                              onClick={() => void deletePlaceImage(place.id, image.id)}
                              disabled={deletingImageId === image.id}
                              aria-label="Xoa anh"
                              className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-500 shadow-sm hover:bg-red-50 disabled:opacity-70"
                            >
                              {deletingImageId === image.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Trash2 size={13} />
                              )}
                            </button>
                            <img
                              src={image.image_url}
                              alt={image.alt_text ?? place.name}
                              className="h-24 w-full object-cover"
                            />
                            {image.is_cover ? (
                              <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[10px] font-black text-[#006C32] shadow-sm">
                                Ảnh bìa
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void setCoverImage(place.id, image.id)}
                                disabled={settingCoverImageId === image.id}
                                className="absolute inset-x-2 bottom-2 rounded-full bg-white/95 px-2 py-1.5 text-[10px] font-black text-[#006C32] shadow-sm hover:bg-[#ECFDF5] disabled:opacity-70"
                              >
                                {settingCoverImageId === image.id
                                  ? "Đang đặt..."
                                  : "Đặt làm bìa"}
                              </button>
                            )}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-2xl bg-[#F7FAF6] px-4 py-3 text-xs font-bold text-[#647067]">
                      Quán này chưa có ảnh trong thư viện.
                    </p>
                  )}
                </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function PlaceFields({
  draft,
  errors,
  fieldRefs,
  onChange,
  onClearError,
}: {
  draft: PlaceDraft;
  errors: PlaceDraftErrors;
  fieldRefs: React.MutableRefObject<Partial<Record<keyof PlaceDraft, HTMLElement | null>>>;
  onChange: React.Dispatch<React.SetStateAction<PlaceDraft>>;
  onClearError: (field: keyof PlaceDraft) => void;
}) {
  function update(key: keyof PlaceDraft, value: string | boolean) {
    onChange((current) => ({ ...current, [key]: value }));
    onClearError(key);
  }

  function fieldClass(field: keyof PlaceDraft) {
    return `rounded-2xl border bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none ${
      errors[field]
        ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-[#D8E8D8] focus:border-[#006C32]"
    }`;
  }

  function errorText(field: keyof PlaceDraft) {
    return errors[field] ? (
      <p className="mt-1.5 px-1 text-xs font-bold text-red-600">
        {errors[field]}
      </p>
    ) : null;
  }

  return (
    <div className="space-y-3">
      <input
        ref={(node) => {
          fieldRefs.current.name = node;
        }}
        value={draft.name}
        onChange={(event) => update("name", event.target.value)}
        placeholder="Tên quán"
        className={`w-full ${fieldClass("name")}`}
      />
      {errorText("name")}
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          ref={(node) => {
            fieldRefs.current.category = node;
          }}
          value={draft.category}
          onChange={(event) => update("category", event.target.value)}
          className={`w-full ${fieldClass("category")}`}
        >
          {placeCategories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {errorText("category")}
        <select
          ref={(node) => {
            fieldRefs.current.district = node;
          }}
          value={draft.district}
          onChange={(event) => update("district", event.target.value)}
          className={`w-full ${fieldClass("district")}`}
        >
          {hanoiDistricts.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
        {errorText("district")}
      </div>
      <input
        ref={(node) => {
          fieldRefs.current.address = node;
        }}
        value={draft.address}
        onChange={(event) => update("address", event.target.value)}
        placeholder="Địa chỉ"
        className={`w-full ${fieldClass("address")}`}
      />
      {errorText("address")}
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          ref={(node) => {
            fieldRefs.current.priceMin = node;
          }}
          value={draft.priceMin}
          onChange={(event) => update("priceMin", event.target.value)}
          placeholder="Giá thấp nhất"
          className={`w-full ${fieldClass("priceMin")}`}
        />
        {errorText("priceMin")}
        <input
          ref={(node) => {
            fieldRefs.current.priceMax = node;
          }}
          value={draft.priceMax}
          onChange={(event) => update("priceMax", event.target.value)}
          placeholder="Giá cao nhất"
          className={`w-full ${fieldClass("priceMax")}`}
        />
        {errorText("priceMax")}
      </div>
      <input
        value={draft.openingHours}
        onChange={(event) => update("openingHours", event.target.value)}
        placeholder="Giờ mở cửa"
        className="w-full rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none focus:border-[#006C32]"
      />
      <input
        ref={(node) => {
          fieldRefs.current.mapUrl = node;
        }}
        value={draft.mapUrl}
        onChange={(event) => update("mapUrl", event.target.value)}
        placeholder="Google Maps URL"
        className={`w-full ${fieldClass("mapUrl")}`}
      />
      {errorText("mapUrl")}
      <textarea
        value={draft.description}
        onChange={(event) => update("description", event.target.value)}
        placeholder="Mô tả"
        rows={3}
        className="w-full resize-none rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold leading-6 outline-none focus:border-[#006C32]"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          value={draft.tags}
          onChange={(event) => update("tags", event.target.value)}
          placeholder="Tags, cách nhau bằng dấu phẩy"
          className="rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none focus:border-[#006C32]"
        />
        <input
          value={draft.amenities}
          onChange={(event) => update("amenities", event.target.value)}
          placeholder="Tiện ích, cách nhau bằng dấu phẩy"
          className="rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] px-4 py-3 text-sm font-semibold outline-none focus:border-[#006C32]"
        />
      </div>
      <div>
        <div className="rounded-2xl bg-[#F7FAF6] px-4 py-3">
          <label className="flex items-center gap-3 text-sm font-bold text-[#10231A]">
            <input
              type="checkbox"
              checked={draft.isFeatured}
              onChange={(event) => update("isFeatured", event.target.checked)}
              className="h-4 w-4 accent-[#006C32]"
            />
            Hiển thị ở Quán được yêu thích
          </label>

          {draft.isFeatured ? (
            <div className="mt-3">
              <input
                ref={(node) => {
                  fieldRefs.current.featuredOrder = node;
                }}
                value={draft.featuredOrder}
                onChange={(event) => update("featuredOrder", event.target.value)}
                placeholder="Thứ tự hiển thị, ví dụ 1"
                className={`w-full ${fieldClass("featuredOrder")}`}
              />
              {errorText("featuredOrder")}
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <label className="flex items-center gap-3 rounded-2xl bg-[#F7FAF6] px-4 py-3 text-sm font-bold text-[#10231A]">
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={(event) => update("isActive", event.target.checked)}
            className="h-4 w-4 accent-[#006C32]"
          />
          Đang hoạt động
        </label>
      </div>
    </div>
  );
}
