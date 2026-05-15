import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Hanoi TasteMap",
  description: "Gợi ý quán ăn và cafe tại Hà Nội",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        className={`${nunito.className} min-h-screen bg-[#F7FAF6] antialiased`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}