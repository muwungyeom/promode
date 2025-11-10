import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 이미지 생성기",
  description: "AI를 사용하여 텍스트로부터 이미지를 생성합니다",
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
