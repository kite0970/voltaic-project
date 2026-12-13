/**
 * 짧은 효과음. 파일 없이 브라우저에서 바로 만든다.
 * 끄기 설정은 이 브라우저에만 기억한다(없어도 동작).
 */

const KEY = "voltaic-sound-muted";
let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();

export const soundStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  get: () => muted,
  getServer: () => false,
  toggle() {
    muted = !muted;
    try {
      window.localStorage.setItem(KEY, muted ? "1" : "0");
    } catch {}
    listeners.forEach((fn) => fn());
    if (!muted) sfx.click();
  },
};

function tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
  if (muted || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {}
}

export const sfx = {
  /** 스위치 딸깍 */
  click: () => {
    tone(2400, 0.025, "square", 0.03);
    tone(1200, 0.03, "square", 0.02, undefined, 0.018);
  },
  /** 버튼이 눌려 들어감 */
  press: () => tone(180, 0.07, "triangle", 0.09, 120),
  /** 전원 켜짐: 올라가는 짧은 소리 */
  on: () => tone(420, 0.12, "sine", 0.06, 880),
  /** 전원 꺼짐: 내려가는 짧은 소리 */
  off: () => tone(700, 0.12, "sine", 0.05, 300),
  /** 경고: 삐 삐 */
  warn: () => {
    tone(880, 0.08, "triangle", 0.06);
    tone(880, 0.08, "triangle", 0.06, undefined, 0.14);
  },
  /** 위험: 낮게 지잉 */
  danger: () => tone(150, 0.4, "sawtooth", 0.06, 90),
  /** 성공: 띵 */
  ok: () => {
    tone(660, 0.1, "sine", 0.05);
    tone(990, 0.16, "sine", 0.05, undefined, 0.09);
  },
};

/** 제품이 동작하는 동안 반복해 나는 소리. 초인종은 딩동, 전신기는 삐 신호, 모터 제품은 윙 소리. 멈추는 함수를 돌려준다 */
export function productSound(kind: "bell" | "beep" | "motor" | "none"): () => void {
  if (kind === "none" || typeof window === "undefined") return () => {};
  const timers: number[] = [];
  if (kind === "bell") {
    const ring = () => {
      tone(784, 0.5, "sine", 0.07);
      tone(622, 0.7, "sine", 0.07, undefined, 0.45);
    };
    ring();
    timers.push(window.setInterval(ring, 1800));
  } else if (kind === "beep") {
    const code = () => {
      tone(760, 0.12, "sine", 0.06);
      tone(760, 0.32, "sine", 0.06, undefined, 0.22);
      tone(760, 0.12, "sine", 0.06, undefined, 0.66);
    };
    code();
    timers.push(window.setInterval(code, 1400));
  } else {
    const hum = () => tone(110, 0.62, "sawtooth", 0.012);
    hum();
    timers.push(window.setInterval(hum, 560));
  }
  return () => timers.forEach((t) => window.clearInterval(t));
}
