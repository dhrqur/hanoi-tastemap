import SiteHeader from "@/app/components/SiteHeader";
import AdminGate from "./AdminGate";

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 py-8">
        <AdminGate />
      </section>
    </main>
  );
}
