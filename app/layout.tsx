import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "豆豆家庭学习管家",
  description: "在客厅 Pad 上展示豆豆的每日作业、老师通知和完成进度。"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
