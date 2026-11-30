import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const pretendard = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-pretendard", weight: "45 920", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "VOLTAIC — 초보자를 위한 전기 회로 시뮬레이터",
  description: "부품을 놓고 단자를 클릭하면 끝. 실시간으로 계산되는 전기 회로 프로토타이핑.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // 브라우저 확장 프로그램이 html·body에 속성을 붙여 생기는 하이드레이션 경고를 막는다
    <html lang="ko" className={`${pretendard.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
