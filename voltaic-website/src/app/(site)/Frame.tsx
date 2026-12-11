"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sfx } from "../design/sound";
import { STEPS, EXTRA } from "./flow";
import { useProgress } from "./progress";
import { WireBand } from "./WireBand";

/**
 * Volume. 1 v2.4 구역 틀 (DESIGN_SYSTEM_PLAN 6장).
 * 위에는 글자와 겹치지 않는 전선 여백(wire-zone), 아래는 왼쪽 주요 콘텐츠 + 오른쪽 스티키 레일의 비대칭 그리드.
 * 구역 사이에는 실선을 긋지 않고, 전선 여백과 정해진 거리로만 나눈다.
 */
export function Section({ id, bus, rail, children, label }: { id?: string; bus: number; rail?: React.ReactNode; children: React.ReactNode; label?: string }) {
  return (
    <section id={id} className="spec-section v1-ground" aria-label={label}>
      <WireBand bus={bus} />
      <div className="section-body">
        {rail ? (
          <div className="section-grid">
            <div className="section-content">{children}</div>
            <aside className="section-rail" aria-label="이동과 요약 레일">
              {rail}
            </aside>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** 구역 제목: 위에 붙이고, 설명과는 L4(clamp 56~84px), 설명과 첫 콘텐츠는 L3(56px) */
export function SectionHead({ no, title, spec, lead }: { no?: number; title: string; spec?: string; lead?: string }) {
  return (
    <>
      <div className="section-heading-row" style={lead ? undefined : { marginBottom: "var(--gap-body-content)" }}>
        <div className="section-heading-left">
          {no !== undefined && <span className="v1-chip">{String(no).padStart(2, "0")}</span>}
          <h2 className="text-display font-bold">{title}</h2>
        </div>
        {spec && <span className="num text-[12px] text-ink-3">{spec}</span>}
      </div>
      {lead && <p className="section-lead">{lead}</p>}
    </>
  );
}

export function RailCard({ head, on = true, children }: { head: string; on?: boolean; children?: React.ReactNode }) {
  return (
    <div className="rail-card">
      <span className="rail-head">
        <span className={`terminal-dot ${on ? "is-energized" : ""}`} />
        {head}
      </span>
      {children}
    </div>
  );
}

export function RailKV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="rail-kv">
      {rows.map(([k, val]) => (
        <div key={k} className="rail-kv-row">
          <dt>{k}</dt>
          <dd>{val}</dd>
        </div>
      ))}
    </dl>
  );
}

export const toTop = () => {
  sfx.click();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

/** 페이지 이동 버튼: 이전 단계, 다음 단계. 그리고 맨 위로 가는 스크롤 버튼 */
export function StepMoves() {
  const path = usePathname();
  const i = STEPS.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  const prev = i > 0 ? STEPS[i - 1] : i < 0 && path.startsWith(EXTRA.href) ? STEPS[STEPS.length - 1] : null;
  const next = i >= 0 ? STEPS[i + 1] ?? null : null;
  return (
    <div className="rail-moves">
      <span className="rail-head">PAGE / 단계 이동</span>
      <div className="rail-btn-row">
        {prev ? (
          <Link href={prev.href} className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>이전 단계</small>
              {prev.label}
            </span>
            ←
          </Link>
        ) : (
          <Link href="/" className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>처음 화면</small>홈
            </span>
            ←
          </Link>
        )}
        {next ? (
          <Link href={next.href} className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>다음 단계</small>
              {next.label}
            </span>
            →
          </Link>
        ) : (
          <Link href="/me" className="rail-btn" onClick={() => sfx.click()}>
            <span>
              <small>마지막</small>내 기록
            </span>
            →
          </Link>
        )}
      </div>
      <button onClick={toTop} className="rail-btn">
        맨 위로 <span aria-hidden>↑</span>
      </button>
    </div>
  );
}

/** 단계 페이지의 레일 요약: STAGE 번호, 하는 일, 진행 */
export function StageCard({ extra }: { extra?: [string, React.ReactNode][] }) {
  const path = usePathname();
  const p = useProgress();
  const st = STEPS.find((s) => path === s.href || path.startsWith(s.href + "/"));
  if (!st) {
    return (
      <RailCard head={path.startsWith(EXTRA.href) ? "RAIL / 심화" : "RAIL / 내 기록"}>
        <p className="rail-copy">{path.startsWith(EXTRA.href) ? "다섯 단계를 마친 뒤 보는 전기기능사 실기 회로입니다." : "다섯 단계에서 한 일을 모아 봅니다."}</p>
        {extra && <RailKV rows={extra} />}
      </RailCard>
    );
  }
  const c = st.count(p);
  return (
    <RailCard head={`RAIL 0${st.no} / STAGE ${c.done >= c.of ? "DONE" : "ENERGIZED"}`} on={c.done < c.of}>
      <p className="rail-copy">{st.link.here}</p>
      <RailKV rows={[["단계", `${st.no} / ${STEPS.length}`], ["목표", st.goal], ["진행", `${c.done} / ${c.of}`], ...(extra ?? [])]} />
    </RailCard>
  );
}

/** 구역이 없는 페이지(회로 만들기, 회로도 배우기, 내 기록)의 레일 */
export function PageRail({ extra }: { extra?: [string, React.ReactNode][] }) {
  return (
    <>
      <StepMoves />
      <StageCard extra={extra} />
    </>
  );
}
