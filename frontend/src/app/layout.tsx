import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "리드마그넷 CRM",
  description: "신청 페이지 배포와 채널별 성과 관리",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="font-sans">
      <body className="min-h-dvh break-keep">{children}</body>
    </html>
  );
}
