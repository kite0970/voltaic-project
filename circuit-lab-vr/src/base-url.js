import * as THREE from 'three';

const rawBase =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';

export const APP_BASE = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export function withBase(url) {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) return url;
  if (APP_BASE === '/' || url.startsWith(APP_BASE)) return url;
  return APP_BASE + url.slice(1);
}

if (APP_BASE !== '/') {
  THREE.DefaultLoadingManager.setURLModifier((url) => withBase(url));
}
