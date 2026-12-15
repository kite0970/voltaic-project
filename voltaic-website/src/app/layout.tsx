import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const pretendard = localFont({ src: "./fonts/PretendardVariable.woff2", variable: "--font-pretendard", weight: "45 920", display: "swap" });
const kimm = localFont({
  src: [
    { path: "../../public/fonts/KIMM_Light.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/KIMM_bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-kimm",
  display: "swap",
});
const elice = localFont({
  src: [
    { path: "../../public/fonts/EliceDigitalBaeum_Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/EliceDigitalBaeum_Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-elice",
  display: "swap",
});
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Volume. 1 처음 배우는 전기 회로",
  description: "부품을 놓고 단자를 클릭하면 끝. 실시간으로 계산되는 전기 회로 프로토타이핑.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // 브라우저 확장 프로그램이 html·body에 속성을 붙여 생기는 하이드레이션 경고를 막는다
    <html lang="ko" className={`${pretendard.variable} ${kimm.variable} ${elice.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
