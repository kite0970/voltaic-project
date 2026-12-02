export function fmtOhm(r: number): string {
  if (!Number.isFinite(r)) return "∞ Ω";
  if (r >= 1e6) return `${trim(r / 1e6)}MΩ`;
  if (r >= 1e3) return `${trim(r / 1e3)}kΩ`;
  return `${trim(r)}Ω`;
}

export function fmtV(v: number): string {
  return `${v.toFixed(2)} V`;
}

export function fmtI(a: number): string {
  const abs = Math.abs(a);
  if (abs >= 1) return `${a.toFixed(2)} A`;
  if (abs < 1e-4) return "0 mA";
  return `${(a * 1000).toFixed(1)} mA`;
}

export function fmtW(w: number): string {
  const abs = Math.abs(w);
  if (abs >= 1) return `${w.toFixed(2)} W`;
  if (abs < 1e-5) return "0 W";
  return `${(w * 1000).toFixed(1)} mW`;
}

function trim(n: number) {
  return Number(n.toPrecision(3)).toString();
}

/** 초보용: 0이 아닌 유효숫자 3자리까지만, 끝의 0은 뺀다 (3 V, 0.3 A, 0.45 W) */
export const FRIENDLY = {
  V: (v: number) => `${trim(v)} V`,
  I: (a: number) => (Math.abs(a) < 1e-4 ? "0 A" : Math.abs(a) >= 0.0095 ? `${trim(a)} A` : `${trim(a * 1000)} mA`),
  R: fmtOhm,
  P: (w: number) => (Math.abs(w) < 1e-5 ? "0 W" : Math.abs(w) >= 0.0095 ? `${trim(w)} W` : `${trim(w * 1000)} mW`),
};

export const PRECISE = { V: fmtV, I: fmtI, R: fmtOhm, P: fmtW };
