import { FlowBar } from "./FlowBar";
import { PortalBar } from "./PortalBar";
import { ResetGate } from "./ResetGate";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-shell flex min-h-screen flex-col text-ink">
      <div className="rail-wire-progress" aria-hidden />
      <ResetGate />
      <PortalBar />
      <SiteHeader />
      <FlowBar />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
