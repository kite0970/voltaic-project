import fs from 'node:fs/promises';
import vm from 'node:vm';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { modelRegistry } from '../src/model-config.js';

// Node.js shim for EXT_texture_webp (validates WebP RIFF header without DOM/Canvas)
if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
if (typeof globalThis.createImageBitmap === 'undefined') {
  globalThis.createImageBitmap = async (blob) => {
    const buf = new Uint8Array(await blob.arrayBuffer());
    if (buf.byteLength < 12 || String.fromCharCode(...buf.slice(0, 4)) !== 'RIFF' || String.fromCharCode(...buf.slice(8, 12)) !== 'WEBP') {
      throw new Error('Invalid WebP texture payload');
    }
    return { width: 1, height: 1, close() {} };
  };
}

// Node.js compatible Draco decoder backed by the self-hosted public/draco/draco_decoder.js
async function createNodeDracoLoader() {
  const code = await fs.readFile(new URL('../public/draco/draco_decoder.js', import.meta.url), 'utf8');
  const sandbox = { console, performance, setTimeout, clearTimeout, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, ArrayBuffer, DataView, Math, Date, TextDecoder };
  sandbox.self = sandbox;
  vm.runInNewContext(code, sandbox);
  const draco = await new Promise((resolve) => sandbox.DracoDecoderModule({ onModuleLoaded: resolve }));

  const typedArrayMap = { Float32Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array };
  const heapMap = {
    Float32Array: (n, ptr) => new Float32Array(draco.HEAPF32.buffer, ptr, n),
    Int8Array: (n, ptr) => new Int8Array(draco.HEAP8.buffer, ptr, n),
    Int16Array: (n, ptr) => new Int16Array(draco.HEAP16.buffer, ptr, n),
    Int32Array: (n, ptr) => new Int32Array(draco.HEAP32.buffer, ptr, n),
    Uint8Array: (n, ptr) => new Uint8Array(draco.HEAPU8.buffer, ptr, n),
    Uint16Array: (n, ptr) => new Uint16Array(draco.HEAPU16.buffer, ptr, n),
    Uint32Array: (n, ptr) => new Uint32Array(draco.HEAPU32.buffer, ptr, n),
  };
  const dtMap = {
    Float32Array: draco.DT_FLOAT32,
    Int8Array: draco.DT_INT8,
    Int16Array: draco.DT_INT16,
    Int32Array: draco.DT_INT32,
    Uint8Array: draco.DT_UINT8,
    Uint16Array: draco.DT_UINT16,
    Uint32Array: draco.DT_UINT32,
  };

  return {
    preload() {},
    decodeDracoFile(buffer, callback, attributeIDs, attributeTypes) {
      const decoder = new draco.Decoder();
      const bytes = new Int8Array(buffer);
      const geoType = decoder.GetEncodedGeometryType(bytes);
      const dracoGeo = geoType === draco.TRIANGULAR_MESH ? new draco.Mesh() : new draco.PointCloud();
      const status = geoType === draco.TRIANGULAR_MESH
        ? decoder.DecodeArrayToMesh(bytes, bytes.byteLength, dracoGeo)
        : decoder.DecodeArrayToPointCloud(bytes, bytes.byteLength, dracoGeo);
      if (!status.ok() || dracoGeo.ptr === 0) {
        draco.destroy(dracoGeo);
        draco.destroy(decoder);
        throw new Error('Draco decode failed: ' + status.error_msg());
      }

      const geometry = new BufferGeometry();
      const numPoints = dracoGeo.num_points();
      for (const [name, uniqueId] of Object.entries(attributeIDs)) {
        const typeName = attributeTypes[name] || 'Float32Array';
        const attr = decoder.GetAttributeByUniqueId(dracoGeo, uniqueId);
        if (!attr || attr.ptr === 0) continue;
        const numComps = attr.num_components();
        const numValues = numPoints * numComps;
        const Typed = typedArrayMap[typeName] || Float32Array;
        const byteLen = numValues * Typed.BYTES_PER_ELEMENT;
        const ptr = draco._malloc(byteLen);
        decoder.GetAttributeDataArrayForAllPoints(dracoGeo, attr, dtMap[typeName] || draco.DT_FLOAT32, byteLen, ptr);
        const array = new Typed(heapMap[typeName](numValues, ptr));
        draco._free(ptr);
        geometry.setAttribute(name, new BufferAttribute(array, numComps));
      }

      if (geoType === draco.TRIANGULAR_MESH) {
        const numFaces = dracoGeo.num_faces();
        const numIndices = numFaces * 3;
        const byteLen = numIndices * 4;
        const ptr = draco._malloc(byteLen);
        decoder.GetTrianglesUInt32Array(dracoGeo, byteLen, ptr);
        const index = new Uint32Array(draco.HEAPU32.buffer, ptr, numIndices).slice();
        draco._free(ptr);
        geometry.setIndex(new BufferAttribute(index, 1));
      }

      draco.destroy(dracoGeo);
      draco.destroy(decoder);
      callback(geometry);
    },
  };
}

const dracoLoader = await createNodeDracoLoader();
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

const report = [];
for (const m of Object.values(modelRegistry)) {
  const b = await fs.readFile(new URL('../public' + m.url, import.meta.url));
  const data = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  const box = new Box3().setFromObject(data.scene);
  const size = box.getSize(new Vector3());
  if (![size.x, size.y, size.z].every((x) => x > 0 && Number.isFinite(x))) {
    throw Error(m.id + ' invalid bounds');
  }
  let meshes = 0;
  data.scene.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      if (!o.geometry.attributes.position || !o.material) {
        throw Error(m.id + ' missing geometry/material');
      }
    }
  });
  report.push({
    id: m.id,
    loaded: true,
    meshes,
    size: size.toArray(),
    electricalSupported: m.supported,
  });
}

// Also validate the 11 VR prop GLBs (excluding vr_guide_tablet.glb per main tablet policy)
const vrPropFiles = [
  'vr_bench_power_supply',
  'vr_lab_chair',
  'vr_lab_monitor',
  'vr_multimeter',
  'vr_power_supply_5v',
  'vr_probe_black',
  'vr_probe_red',
  'vr_smart_door_lifesize',
  'vr_trash_bin',
  'vr_workbench_main',
  'vr_workbench_test',
];
for (const file of vrPropFiles) {
  const b = await fs.readFile(new URL(`../public/models_vr_props/${file}.glb`, import.meta.url));
  const data = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  const box = new Box3().setFromObject(data.scene);
  const size = box.getSize(new Vector3());
  if (![size.x, size.y, size.z].every((x) => x > 0 && Number.isFinite(x))) {
    throw Error(file + ' invalid bounds');
  }
}

await fs.writeFile(
  new URL('../glb-load-verification.json', import.meta.url),
  JSON.stringify(report, null, 2) + '\n'
);
console.log(
  `${report.length}/${Object.keys(modelRegistry).length} component GLBs + ${vrPropFiles.length}/${vrPropFiles.length} VR prop GLBs parsed with Draco+WebP.`
);
