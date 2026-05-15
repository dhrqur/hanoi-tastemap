"use client";

import { Bot, Loader2, MapPin, Send, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type SuggestedPlace = {
  id: number;
  name: string;
  district: string;
  category: string;
  price: string;
  image: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  places?: SuggestedPlace[];
};

type ChatbotClientProps = {
  initialPrompt: string;
};

function cleanAssistantContent(content: string) {
  return content
    .replace(/(?:Bạn có thể xem thêm chi tiết tại:?\s*)?\/places\/\d+/gi, "")
    .replace(/(?:Xem thêm chi tiết tại:?\s*)/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ChatbotClient({ initialPrompt }: ChatbotClientProps) {
  const [input, setInput] = useState(initialPrompt);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Bạn mô tả nhu cầu, ngân sách, khu vực hoặc mood muốn đi. Mình sẽ gợi ý địa điểm phù hợp trong Hanoi TasteMap.",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();
    if (!message || isLoading) {
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      { role: "user", content: message },
    ]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });
      const data = (await response.json()) as {
        reply?: string;
        places?: SuggestedPlace[];
      };

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: "assistant",
          content:
            data.reply ??
            "Mình chưa có gợi ý phù hợp, thử nói rõ hơn nhé.",
          places: data.places ?? [],
        },
      ]);
    } catch {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: "assistant",
          content:
            "Chưa gọi được AI. Kiểm tra API route hoặc cấu hình OpenRouter nhé.",
          places: [],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-[2rem] border border-[#D8E8D8] bg-white p-6 shadow-sm md:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#006C32]">
          <Bot size={24} />
        </div>
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-[#006C32]">
            AI gợi ý
          </p>
          <h1 className="mt-1 text-3xl font-black md:text-4xl">
            Bạn muốn tìm chỗ như thế nào?
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-[#647067]">
            AI sẽ dựa trên danh sách địa điểm hiện có để gợi ý quán ăn hoặc
            cafe phù hợp.
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {messages.map((message, index) => {
          const assistantText =
            message.role === "assistant"
              ? cleanAssistantContent(message.content)
              : message.content;

          return (
            <div
              key={`${message.role}-${index}`}
              className={`max-w-2xl rounded-[1.5rem] px-5 py-4 text-sm font-semibold leading-6 ${
                message.role === "user"
                  ? "ml-auto bg-[#006C32] text-white"
                  : "bg-[#ECFDF5] text-[#10231A]"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="mb-2 flex items-center gap-2 font-black text-[#006C32]">
                  <Sparkles size={16} />
                  Gợi ý
                </div>
              ) : null}

              {assistantText ? <p className="whitespace-pre-line">{assistantText}</p> : null}

              {message.role === "assistant" && message.places?.length ? (
                <div className="-mx-1 mt-4 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
                  {message.places.map((place) => (
                    <Link
                      key={place.id}
                      href={`/places/${place.id}`}
                      className="group w-64 shrink-0 snap-start overflow-hidden rounded-2xl border border-[#D8E8D8] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="h-32 overflow-hidden bg-[#F7FAF6]">
                        {place.image ? (
                          <img
                            src={place.image}
                            alt={place.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : null}
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-black text-[#006C32]">
                            {place.category}
                          </span>
                        </div>
                        <h2 className="mt-3 line-clamp-2 text-base font-black text-[#10231A]">
                          {place.name}
                        </h2>
                        <div className="mt-2 flex items-center gap-1 text-xs font-bold text-[#647067]">
                          <MapPin size={13} />
                          {place.district}
                        </div>
                        <p className="mt-3 text-sm font-black text-[#006C32]">
                          {place.price}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm font-black text-[#647067]">
            <Loader2 size={17} className="animate-spin" />
            AI đang tìm gợi ý...
          </div>
        ) : null}
      </div>

      <form
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#D8E8D8] bg-[#F7FAF6] p-2 sm:flex-row"
        onSubmit={sendMessage}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm font-semibold outline-none placeholder:text-[#9AA69D]"
          placeholder="Ví dụ: quán cafe yên tĩnh dưới 80k ở Cầu Giấy"
        />
        <button
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#006C32] px-6 py-3 text-sm font-black text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-70"
        >
          <Send size={17} />
          Gửi
        </button>
      </form>
    </div>
  );
}
