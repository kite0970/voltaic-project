import { FlowBar } from "./FlowBar";
import { ResetGate } from "./ResetGate";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <ResetGate />
      <SiteHeader />
      <FlowBar />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
