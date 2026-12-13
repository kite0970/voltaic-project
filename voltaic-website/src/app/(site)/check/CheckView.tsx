"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { btn } from "../../design/kit";
import { productSound, sfx } from "../../design/sound";
import { CHECK_ITEMS } from "../flow";
import { objectOf } from "../objects";
import { Cart } from "../parts/Cart";
import { progress, useProgress } from "../progress";
import { SubSection } from "../SubNav";
import { ObjectKit } from "./ObjectOpen";
import { MiniChecklist } from "./MiniChecklist";

const ObjectStage3D = dynamic(() => import("../safety/ObjectStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 불러오는 중…</div>,
});

/** 제품마다 동작할 때 나는 소리 */
const SOUND: Record<string, "bell" | "beep" | "motor" | "none"> = { doorbell: "bell", telegraph: "beep", fan: "motor", handfan: "motor", robotvac: "motor", doorlock: "motor" };
/** 제품마다 동작하면 보이는 모습 */
const SHOW: Record<string, string> = {
  flashlight: "렌즈에서 불빛이 나옵니다",
  doorbell: "부저가 딩동 울리고 버튼이 눌립니다",
  telegraph: "전건이 눌리며 삐 신호가 울립니다",
  desklamp: "갓 안의 LED가 켜져 책상을 비춥니다",
  handfan: "모터가 날개를 돌려 바람을 냅니다",
  robotvac: "브러시와 센서가 돌고 표시등이 켜집니다",
  fan: "모터가 날개를 돌립니다",
  pulllamp: "전구가 켜집니다",
  doorlock: "걸쇠가 들어가고 문이 열립니다",
};

export default function CheckView() {
  const p = useProgress();
  const [on, setOn] = useState(false);
  const obj = objectOf(p.object);
  const allO = CHECK_ITEMS.every((c) => p.answers[c.id] === "o");
  const ready = p.assembly;

  // 동작하는 동안 제품 소리가 난다. 제품이 바뀌거나 전원을 끄면 멈춘다
  useEffect(() => {
    if (!on) return;
    return productSound(SOUND[obj.id] ?? "none");
  }, [on, obj.id]);
  useEffect(() => setOn(false), [obj.id]);

  const press = () => {
    if (!ready) return;
    const next = !on;
    if (next) {
      sfx.on();
      progress.objectRan();
    } else sfx.off();
    setOn(next);
  };

  return (
    <>
      <SubSection id="follow" no={1} title={`${obj.name} 배선 정리와 덮개 결합`} note="동작시키기 전에 전선을 정리해 덮개에 끼이지 않게 하고, 덮개를 닫은 뒤 나사를 하나씩 다시 조입니다.">
        <ObjectKit obj={obj} mode="close" />
      </SubSection>

      <SubSection id="run" no={2} title={`${obj.name} 동작 확인`} note="4단계 전선 배선하기에서 연결한 회로 그대로입니다. 오른쪽 노란 전원 공급 버튼을 눌러 제품이 실제로 동작하는지 보고, 아래 점검표를 O 또는 X로 채우십시오.">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="relative h-[clamp(380px,46vw,620px)] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
              <ObjectStage3D id={obj.id} on={on} />
              <span className={`absolute left-3 top-3 rounded-sm px-2.5 py-1 text-caption font-bold ${on ? "bg-ok text-ink" : "bg-surface/90 text-ink-2"}`}>
                {on ? `${obj.name} 동작 중: ${SHOW[obj.id] ?? obj.line}` : ready ? "PB1을 누르면 전원이 들어갑니다" : "덮개를 먼저 결합하십시오"}
              </span>
            </div>
          </div>
          <aside className="flex flex-col gap-3">
            {/* 전원 공급: 노란 버튼 한 번이면 켜진 채로 유지되고, 다시 누르면 꺼진다 */}
            <button type="button" aria-pressed={on} disabled={!ready} onClick={press} className={`${ready ? btn.primary : btn.disabled} min-h-[72px] w-full text-[20px]`}>
              {!ready ? "덮개 결합을 마치면 누를 수 있습니다" : on ? "전원 차단" : "전원 공급"}
            </button>
            <p className={`text-caption font-semibold ${on ? "text-ok-ink" : "text-ink-3"}`}>{on ? "처음에는 잠깐만 켜고 부품이 뜨거워지지 않는지 확인하십시오." : "PB1을 눌러 전원을 공급하면 제품이 동작합니다."}</p>
            <div className="mt-8">
              <MiniChecklist />
            </div>
            <a href="#cart" className={`${allO ? btn.secondary : btn.disabled} w-full`} aria-disabled={!allO} onClick={(e) => (allO ? sfx.click() : e.preventDefault())}>
              {allO ? "장바구니로 ↓" : "점검표를 모두 O로 채우면 장바구니가 열립니다"}
            </a>
          </aside>
        </div>
      </SubSection>


      <SubSection id="cart" no={3} title="장바구니" note={`${obj.name}에 쓴 부품을 그대로 담았습니다. 구입할 부품을 골라 쇼핑몰에서 찾으십시오.`}>
        {allO ? (
          <Cart circuit={obj.circuit} title={obj.name} />
        ) : (
          <div className="rounded-md border-2 border-dashed border-line-strong bg-surface px-5 py-8 text-center">
            <p className="text-lead font-bold">점검표를 모두 O로 채우면 열립니다.</p>
            <a href="#run" className={`${btn.secondary} mt-3`}>
              동작 확인으로 ↑
            </a>
          </div>
        )}
      </SubSection>
    </>
  );
}
