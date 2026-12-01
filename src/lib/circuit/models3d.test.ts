import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { part } from "../templates";
import { BATTERY_VOLTAGES, CATALOG } from "./catalog";
import {
  BATTERY_MODELS_3D,
  MODELS_3D,
  VARIANT_MODELS_3D,
  getModel3dSpec,
  rotateVec3Y,
  size3dOf,
  terminalWorldPosition3d,
} from "./models3d";
import { E12_VALUES } from "./advice";
import { decodeResistorBands, encodeResistorBands } from "./resistorColorCode";
import type { ComponentType } from "./types";

const PUBLIC_DIR = path.resolve(__dirname, "../../../public");

function parseGlbHeaderAndJson(filePath: string) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.subarray(0, 4).toString("ascii");
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  const jsonStr = buf.subarray(20, 20 + jsonLen).toString("utf8");
  return {
    magic,
    version,
    totalLen,
    fileLen: buf.length,
    jsonType,
    gltf: JSON.parse(jsonStr) as {
      materials?: { name: string }[];
      accessors: { min: [number, number, number]; max: [number, number, number] }[];
    },
  };
}

describe("3D 부품 메타데이터 및 단자 좌표 (models3d.ts)", () => {
  const allTypes = Object.keys(CATALOG) as ComponentType[];

  it("CATALOG의 27종 전체 부품이 MODELS_3D에 누락 없이 정의되어 있고 단자 목록이 정확히 일치한다", () => {
    expect(Object.keys(MODELS_3D).sort()).toEqual([...allTypes].sort());

    for (const type of allTypes) {
      const cat = CATALOG[type];
      const spec = MODELS_3D[type];
      expect(spec, `${type} spec missing`).toBeDefined();
      expect(Object.keys(spec.terminals).sort(), `${type} terminals mismatch`).toEqual([...cat.terminals].sort());

      const [w, h, d] = spec.size;
      expect(w).toBeGreaterThan(0);
      expect(h).toBeGreaterThan(0);
      expect(d).toBeGreaterThan(0);

      for (const term of cat.terminals) {
        const [tx, ty, tz] = spec.terminals[term];
        expect(Math.abs(tx), `${type}:${term} X out of bounds`).toBeLessThanOrEqual(w / 2 + 1);
        expect(ty, `${type}:${term} Y below 0`).toBeGreaterThanOrEqual(0);
        expect(ty, `${type}:${term} Y above height`).toBeLessThanOrEqual(h + 1);
        expect(Math.abs(tz), `${type}:${term} Z out of bounds`).toBeLessThanOrEqual(d / 2 + 1);
      }
    }
  });

  it("배터리 6가지 전압(1.5V ~ 24V)별 3D 모델이 모두 정의되어 있고 getModel3dSpec이 전압별로 분기한다", () => {
    for (const v of BATTERY_VOLTAGES) {
      const spec = BATTERY_MODELS_3D[v];
      expect(spec, `battery ${v}V missing`).toBeDefined();
      expect(Object.keys(spec.terminals).sort()).toEqual(["+", "-"]);

      const batComp = part("battery", `BT_${v}`, 10, 10, { voltage: v });
      expect(getModel3dSpec(batComp).url).toBe(spec.url);
    }
  });

  it("모든 참조된 .glb 파일이 public/models/에 실제로 존재하며 GLB 2.0 헤더·치수·재질 목록이 일치한다", () => {
    const allSpecs = [
      ...Object.values(MODELS_3D),
      ...Object.values(BATTERY_MODELS_3D),
      ...Object.values(VARIANT_MODELS_3D),
    ];

    for (const spec of allSpecs) {
      const fullPath = path.join(PUBLIC_DIR, spec.url);
      expect(fs.existsSync(fullPath), `Missing GLB file: ${spec.url}`).toBe(true);

      const { magic, version, totalLen, fileLen, jsonType, gltf } = parseGlbHeaderAndJson(fullPath);
      expect(magic).toBe("glTF");
      expect(version).toBe(2);
      expect(totalLen).toBe(fileLen);
      expect(jsonType).toBe(0x4e4f534a);

      const glbMats = (gltf.materials ?? []).map((m) => m.name).sort();
      expect([...spec.materials].sort(), `Materials mismatch in ${spec.url}`).toEqual(glbMats);

      const full = gltf as unknown as {
        meshes?: { primitives: { attributes: Record<string, number> }[] }[];
        accessors: { type: string; count: number; min?: number[]; max?: number[] }[];
      };
      const mergedMin = [Infinity, Infinity, Infinity];
      const mergedMax = [-Infinity, -Infinity, -Infinity];
      for (const mesh of full.meshes ?? []) {
        for (const prim of mesh.primitives) {
          const posIdx = prim.attributes.POSITION;
          const acc = posIdx !== undefined ? full.accessors[posIdx] : undefined;
          if (acc?.min && acc?.max) {
            for (let i = 0; i < 3; i++) {
              mergedMin[i] = Math.min(mergedMin[i], acc.min[i]);
              mergedMax[i] = Math.max(mergedMax[i], acc.max[i]);
            }
          }
        }
      }
      const actualDims = mergedMax.map((mx, i) => Number((mx - mergedMin[i]).toFixed(2)));
      expect(spec.size[0]).toBeCloseTo(actualDims[0], 1);
      expect(spec.size[1]).toBeCloseTo(actualDims[1], 1);
      expect(spec.size[2]).toBeCloseTo(actualDims[2], 1);
      expect(mergedMin[1]).toBeCloseTo(0, 3);
    }
  });

  it("회전(rot 0~3)에 따른 3D 크기 및 단자 월드 좌표 계산이 정확하다", () => {
    expect(rotateVec3Y([10, 5, 2], 0)).toEqual([10, 5, 2]);
    expect(rotateVec3Y([10, 5, 2], 1)).toEqual([-2, 5, 10]);
    expect(rotateVec3Y([10, 5, 2], 2)).toEqual([-10, 5, -2]);
    expect(rotateVec3Y([10, 5, 2], 3)).toEqual([2, 5, -10]);

    const r0 = part("resistor", "R1", 22, 12);
    const r1 = { ...r0, rot: 1 as const };
    expect(size3dOf(r0)).toEqual([10.8, 2.4, 7.2]);
    expect(size3dOf(r1)).toEqual([7.2, 2.4, 10.8]);

    const p1 = terminalWorldPosition3d(r0, "1");
    const p2 = terminalWorldPosition3d(r0, "2");
    expect(p2[0] - p1[0]).toBeCloseTo(10.0, 4);
    expect(p1[1]).toBeCloseTo(0.5, 4);
  });

  it("단일 저항 3D 모델(resistor.glb)에 TEXCOORD_0(UV 좌표)가 포함되어 있어 텍스처 교체만으로 4색띠/5색띠/오차 변경이 가능하다", () => {
    const resistorGlbPath = path.join(PUBLIC_DIR, MODELS_3D.resistor.url);
    const { gltf } = parseGlbHeaderAndJson(resistorGlbPath);
    const fullGltf = gltf as unknown as {
      meshes: { primitives: { attributes: Record<string, number> }[] }[];
      accessors: { type: string; count: number; min?: number[]; max?: number[] }[];
    };

    for (const prim of fullGltf.meshes[0].primitives) {
      expect(prim.attributes.TEXCOORD_0).toBeDefined();
      const uvAcc = fullGltf.accessors[prim.attributes.TEXCOORD_0];
      expect(uvAcc.type).toBe("VEC2");
      expect(uvAcc.count).toBeGreaterThan(0);
      if (uvAcc.min && uvAcc.max) {
        expect(uvAcc.min[0]).toBeGreaterThanOrEqual(0);
        expect(uvAcc.max[0]).toBeLessThanOrEqual(1);
      }
    }

    // IEC 60062 대표 저항값들의 4색띠/5색띠 인코딩 및 양방향 디코딩 검증
    expect(encodeResistorBands(1, 4, 5).colors).toEqual(["brown", "black", "gold", "gold"]);
    expect(encodeResistorBands(4.7, 4, 5).colors).toEqual(["yellow", "violet", "gold", "gold"]);
    expect(encodeResistorBands(330, 4, 5).colors).toEqual(["orange", "orange", "brown", "gold"]);
    expect(encodeResistorBands(470, 4, 5).colors).toEqual(["yellow", "violet", "brown", "gold"]);
    expect(encodeResistorBands(1000, 4, 1).colors).toEqual(["brown", "black", "red", "brown"]);
    expect(encodeResistorBands(330, 5, 1).colors).toEqual(["orange", "orange", "black", "black", "brown"]);
    expect(encodeResistorBands(4700, 5, 1).colors).toEqual(["yellow", "violet", "black", "brown", "brown"]);

    for (const ohms of E12_VALUES) {
      for (const bands of [4, 5] as const) {
        for (const tol of [1, 2, 5, 10] as const) {
          const enc = encodeResistorBands(ohms, bands, tol);
          expect(enc.colors).toHaveLength(bands);
          const dec = decodeResistorBands(enc.colors);
          expect(dec.resistance).toBeCloseTo(ohms, 4);
          expect(dec.bands).toBe(bands);
          expect(dec.tolerance).toBe(tol);
        }
      }
    }
  });
});
