"use client";

import { useEffect, useState } from "react";
import { APPLIANCES, type Appliance, applianceAt, fmtWh, timesOfBulb } from "@/lib/appliances";
import { encodeCircuit } from "@/lib/community";
import { levelSpec } from "@/lib/levels";
import { useCommunity } from "@/store/community";
import { useEditor } from "@/store/editor";
import { usePower, useProfile } from "@/store/profile";
import { CircuitThumb } from "../community/CircuitThumb";
import { LevelChooser } from "./LevelChooser";
import { PromotionCard } from "./Progression";

/** 오른쪽 위 프로필: 내 수준·가전 레벨, 표시 설정, 수준 바꾸기 */
export function ProfileButton() {
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const level = useProfile((s) => s.level)!;
  const spec = levelSpec(level);
  const power = usePower();
  const reward = useProfile((s) => s.lastReward);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition ${
          spec.playful
            ? "border-amber-300 bg-amber-50 text-[#0F172A] hover:border-amber-400"
            : "border-slate-200 text-slate-700 hover:border-slate-400"
        }`}
      >
        {spec.badge && <span className="text-base">{spec.badge}</span>}
        {spec.name}
        {spec.playful && (
          <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black">
            LV.{power.level} {applianceAt(power.level).emoji} · ⚡{fmtWh(power.wh)}
          </span>
        )}
      </button>

      {spec.playful && reward && <RewardChip key={reward.id} wh={reward.wh} />}

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-40 mt-2 max-h-[80vh] w-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400">내 수준 · {spec.tier}</p>
                <p className="text-base font-black text-[#0F172A]">
                  {spec.badge} {spec.name}
                </p>
              </div>
              <button
                onClick={() => {
                  setChoosing(true);
                  setOpen(false);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-slate-400"
              >
                수준 바꾸기
              </button>
            </div>
            <Nickname />
            {level !== "pro" && (
              <div className="mt-3">
                <PromotionCard compact />
              </div>
            )}
            {spec.playful ? <PowerCard power={power} /> : <DisplaySettings />}
            {level !== "sprout" && level !== "kid" && <MyPosts />}
          </div>
        </>
      )}
      {choosing && <LevelChooser onClose={() => setChoosing(false)} />}
    </div>
  );
}

function Nickname() {
  const nickname = useProfile((s) => s.nickname);
  const setNickname = useProfile((s) => s.setNickname);
  return (
    <label className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
      <span className="shrink-0 text-[11px] font-bold text-slate-400">닉네임</span>
      <input
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        placeholder="회로 광장에 표시돼요"
        className="min-w-0 flex-1 bg-transparent text-xs font-bold text-[#0F172A] outline-none placeholder:font-medium placeholder:text-slate-400"
      />
    </label>
  );
}

/** 내 캐릭터(가전)와 모은 전기, 가전 도감 */
function PowerCard({ power }: { power: ReturnType<typeof usePower> }) {
  const [info, setInfo] = useState<Appliance | null>(null);
  const me = applianceAt(power.level);
  const upcoming = APPLIANCES[power.level];
  return (
    <div className="mt-3">
      <div className="rounded-2xl bg-[#0F172A] p-4 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-400">⚡ 내 캐릭터 · 푼 문제 {power.count}개</span>
          <InfoButton onClick={() => setInfo(info === me ? null : me)} dark />
        </div>
        <div className="mt-1 flex items-center gap-3">
          <span className="mascot-bob text-4xl">{me.emoji}</span>
          <div>
            <p className="text-lg font-black">
              LV.{me.level} {me.name}
            </p>
            <p className="text-xs font-bold text-amber-300">모은 전기 {fmtWh(power.wh)}</p>
          </div>
        </div>
        {upcoming && (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-amber-400"
                style={{ width: `${((power.wh - me.whPerDay) / (upcoming.whPerDay - me.whPerDay)) * 100}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {fmtWh(upcoming.whPerDay)} 모으면 {upcoming.emoji} {upcoming.name}! 문제 하나 풀 때마다 전기가 쏙 모여요
            </p>
          </>
        )}
      </div>

      <p className="mb-2 mt-4 text-[11px] font-bold text-slate-400">가전 도감 · 레벨이 오를수록 전기를 많이 먹어요</p>
      <div className="grid grid-cols-3 gap-2">
        {APPLIANCES.map((a) => {
          const got = a.level <= power.level;
          return (
            <div
              key={a.level}
              className={`relative rounded-xl border p-2 text-center ${got ? "border-amber-200 bg-amber-50" : "border-slate-100 bg-slate-50"}`}
            >
              <InfoButton onClick={() => setInfo(info === a ? null : a)} className="absolute right-1 top-1" />
              <div className={`text-2xl ${got ? "" : "opacity-30 grayscale"}`}>{got ? a.emoji : "❔"}</div>
              <div className="text-[10px] font-black text-[#0F172A]">LV.{a.level}</div>
              <div className="truncate text-[10px] font-semibold text-slate-500">{got ? a.name : "???"}</div>
            </div>
          );
        })}
      </div>

      {info && (
        <div className="pop-in mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-slate-700">
          <p className="font-black text-[#0F172A]">
            {info.level <= power.level ? `${info.emoji} ${info.name}` : `LV.${info.level} ??? (아직 비밀)`}
          </p>
          {info.level <= power.level ? (
            <>
              <p className="mt-1 font-mono font-bold text-amber-800">
                {info.watts}W × {info.hoursPerDay}시간 = {fmtWh(info.whPerDay)}
              </p>
              <p className="mt-1">{info.fact}</p>
              {info.level > 1 && <p className="mt-1 font-bold">깜빡깜빡 전구 {timesOfBulb(info).toLocaleString("ko-KR")}개만큼 먹어요!</p>}
            </>
          ) : (
            <p className="mt-1">전기를 {fmtWh(info.whPerDay)}까지 모으면 정체가 밝혀져요!</p>
          )}
          <p className="mt-2 text-[10px] text-slate-400">Wh(와트시) = 힘(W) × 쓴 시간. 하루 동안 쓰는 전기의 양이에요.</p>
        </div>
      )}
    </div>
  );
}

function InfoButton({ onClick, dark, className = "" }: { onClick(): void; dark?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label="자세히 보기"
      className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black ${
        dark ? "bg-white/15 text-white hover:bg-white/30" : "bg-[#1E3A8A]/10 text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
      } ${className}`}
    >
      !
    </button>
  );
}

/** 준전문가 이상: 화면 구성 켜고 끄기 */
function DisplaySettings() {
  const level = useProfile((s) => s.level)!;
  const display = useProfile((s) => s.display);
  const setDisplay = useProfile((s) => s.setDisplay);
  const guideLines = useEditor((s) => s.guideLines);
  const setGuideLines = useEditor((s) => s.setGuideLines);
  if (level === "pro") {
    return (
      <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
        가이드·미션 없이 계측·BOM 중심으로 표시합니다.
      </p>
    );
  }
  return (
    <div className="mt-3 flex flex-col gap-1">
      <p className="mb-1 text-[11px] font-bold text-slate-400">표시 설정</p>
      <Toggle label="만들기 가이드" on={display.guidePanel} onChange={(guidePanel) => setDisplay({ guidePanel })} />
      <Toggle label="회색 가이드 선" on={guideLines} onChange={setGuideLines} />
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange(v: boolean): void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
    >
      {label}
      <span className={`relative h-4 w-7 rounded-full transition ${on ? "bg-[#1E3A8A]" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** 회로 광장에 내가 올린 회로 */
function MyPosts() {
  const mine = useCommunity((s) => s.mine);
  const remove = useCommunity((s) => s.remove);
  const { loadDoc, toast } = useEditor.getState();
  return (
    <div className="mt-4">
      <p className="mb-2 text-[11px] font-bold text-slate-400">내가 올린 회로 ({mine.length})</p>
      {mine.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">회로 광장에서 ‘지금 회로 올리기’로 올릴 수 있어요.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {mine.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2">
              <CircuitThumb doc={p.doc} className="h-10 w-14 shrink-0 rounded bg-slate-50" />
              <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#0F172A]">{p.title}</span>
              <button onClick={() => loadDoc(p.doc)} className="text-[11px] font-bold text-[#1E3A8A]">
                열기
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${location.origin}${location.pathname}#c=${encodeCircuit(p.doc)}`);
                    toast("공유 링크를 복사했어요");
                  } catch {
                    toast("링크를 복사하지 못했어요");
                  }
                }}
                className="text-[11px] font-bold text-slate-500"
              >
                링크
              </button>
              <button onClick={() => remove(p.id)} className="text-[11px] font-bold text-red-500">
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 문제를 풀면 프로필 아래에 적립량이 잠깐 떴다 사라진다 (시선을 뺏지 않게 작게) */
function RewardChip({ wh }: { wh: number }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 1400);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return null;
  return (
    <span className="toast-in pointer-events-none absolute right-2 top-full mt-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
      +{fmtWh(wh)}
    </span>
  );
}
