"use client";

import { Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import AdminExperienceManager, {
  type AdminExperience,
  type PlaceSummary,
} from "./AdminExperienceManager";
import AdminPlaceManager, { type AdminPlace } from "./AdminPlaceManager";

type AdminState =
  | { status: "loading" }
  | {
      status: "allowed";
      token: string;
      email: string;
      experiences: AdminExperience[];
      places: PlaceSummary[];
      adminPlaces: AdminPlace[];
    }
  | { status: "login" }
  | { status: "denied"; message: string };

export default function AdminGate() {
  const [state, setState] = useState<AdminState>({ status: "loading" });
  const [activeTab, setActiveTab] = useState<"places" | "experiences">(
    "places"
  );

  useEffect(() => {
    let isMounted = true;

    async function checkAdmin() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      if (!session) {
        setState({ status: "login" });
        return;
      }

      const response = await fetch("/api/admin/me", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      const result = (await response.json()) as {
        email?: string;
        message?: string;
      };

      if (!isMounted) {
        return;
      }

      if (!response.ok) {
        setState({
          status: "denied",
          message: result.message ?? "Không có quyền admin.",
        });
        return;
      }

      const headers = {
        Authorization: `Bearer ${session.access_token}`,
      };
      const [dataResponse, placesResponse] = await Promise.all([
        fetch("/api/admin/experiences", { headers }),
        fetch("/api/admin/places", { headers }),
      ]);
      const dataResult = (await dataResponse.json()) as {
        experiences?: AdminExperience[];
        places?: PlaceSummary[];
        message?: string;
      };
      const placesResult = (await placesResponse.json()) as {
        places?: AdminPlace[];
        message?: string;
      };

      if (!isMounted) {
        return;
      }

      if (!dataResponse.ok) {
        setState({
          status: "denied",
          message: dataResult.message ?? "Không tải được dữ liệu admin.",
        });
        return;
      }

      if (!placesResponse.ok) {
        setState({
          status: "denied",
          message: placesResult.message ?? "Không tải được dữ liệu quán.",
        });
        return;
      }

      setState({
        status: "allowed",
        token: session.access_token,
        email: result.email ?? session.user.email ?? "",
        experiences: dataResult.experiences ?? [],
        places: dataResult.places ?? [],
        adminPlaces: placesResult.places ?? [],
      });
    }

    void checkAdmin();

    return () => {
      isMounted = false;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div className="rounded-[2rem] border border-[#D8E8D8] bg-white px-6 py-16 text-center shadow-sm">
        <Loader2 className="mx-auto animate-spin text-[#006C32]" size={28} />
        <p className="mt-4 text-sm font-black text-[#647067]">
          Đang kiểm tra quyền admin...
        </p>
      </div>
    );
  }

  if (state.status === "login") {
    return (
      <AdminEmptyState
        title="Cần đăng nhập"
        description="Bạn cần đăng nhập bằng tài khoản admin để vào trang quản trị."
        actionHref="/login?next=/admin"
        actionLabel="Đăng nhập"
      />
    );
  }

  if (state.status === "denied") {
    return (
      <AdminEmptyState
        title="Không có quyền admin"
        description={state.message}
        actionHref="/"
        actionLabel="Về trang chủ"
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-[#006C32]">
            Admin
          </p>
          <h1 className="mt-1 text-3xl font-black">Bảng quản trị</h1>
          <p className="mt-2 text-sm font-semibold text-[#647067]">
            Đang đăng nhập: <span className="text-[#006C32]">{state.email}</span>
          </p>
        </div>

        <div className="flex rounded-2xl border border-[#D8E8D8] bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("places")}
            className={`rounded-xl px-5 py-2.5 text-sm font-black ${
              activeTab === "places"
                ? "bg-[#006C32] text-white"
                : "text-[#006C32]"
            }`}
          >
            Quán
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("experiences")}
            className={`rounded-xl px-5 py-2.5 text-sm font-black ${
              activeTab === "experiences"
                ? "bg-[#006C32] text-white"
                : "text-[#006C32]"
            }`}
          >
            Bình luận
          </button>
        </div>
      </div>

      {activeTab === "places" ? (
        <AdminPlaceManager
          accessToken={state.token}
          initialPlaces={state.adminPlaces}
        />
      ) : (
        <AdminExperienceManager
          accessToken={state.token}
          adminEmail={state.email}
          initialExperiences={state.experiences}
          initialPlaces={state.places}
        />
      )}
    </div>
  );
}

function AdminEmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="rounded-[2rem] border border-dashed border-[#D8E8D8] bg-white px-6 py-16 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006C32]">
        <ShieldAlert size={26} />
      </div>
      <h1 className="mt-5 text-3xl font-black">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-[#647067]">
        {description}
      </p>
      <Link
        href={actionHref}
        className="mt-6 inline-flex rounded-full bg-[#006C32] px-6 py-3 text-sm font-black text-white hover:bg-[#064E3B]"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
