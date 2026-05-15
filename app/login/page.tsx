import { Suspense } from "react";
import SiteHeader from "@/app/components/SiteHeader";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto flex max-w-xl px-6 py-12">
        <Suspense
          fallback={
            <div className="w-full rounded-[2rem] border border-[#D8E8D8] bg-white p-8 text-sm font-black text-[#647067] shadow-sm">
              Đang tải đăng nhập...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
