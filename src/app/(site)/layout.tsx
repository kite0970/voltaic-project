import { FlowBar } from "./FlowBar";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <SiteHeader />
      <FlowBar />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
