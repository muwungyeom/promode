import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "상품 이미지 수집기",
  description: "상품 페이지의 이미지를 수집하고 편집할 수 있는 웹 애플리케이션",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
