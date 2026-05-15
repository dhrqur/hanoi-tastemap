import SiteHeader from "@/app/components/SiteHeader";
import ChatbotClient from "./ChatbotClient";

type ChatbotPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getPrompt(params: Record<string, string | string[] | undefined>) {
  const prompt = params.prompt;
  return Array.isArray(prompt) ? prompt[0] : prompt;
}

export default async function ChatbotPage({ searchParams }: ChatbotPageProps) {
  const params = (await searchParams) ?? {};
  const prompt =
    getPrompt(params) ?? "Gợi ý cho mình một quán cafe yên tĩnh ở Hà Nội";

  return (
    <main className="min-h-screen bg-[#F7FAF6] text-[#10231A]">
      <SiteHeader />

      <section className="mx-auto max-w-5xl px-6 py-10">
        <ChatbotClient initialPrompt={prompt} />
      </section>
    </main>
  );
}
