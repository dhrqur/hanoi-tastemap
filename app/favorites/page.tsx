import SiteHeader from "@/app/components/SiteHeader";
import FavoritesList from "./FavoritesList";

export default function FavoritesPage() {
  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <FavoritesList />
      </section>
    </main>
  );
}
