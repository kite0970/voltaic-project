import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enterXRWithSafeBaseLayer } from './xr-store.js';

test('enterXRWithSafeBaseLayer masks createProjectionLayer during enterXR and restores it on success', async () => {
  class FakeXRWebGLBinding {
    createProjectionLayer() {
      return 'layer';
    }
  }
  const fakeGlobal = { XRWebGLBinding: FakeXRWebGLBinding };
  let seenDuringEnter = true;
  const fakeStore = {
    async enterXR(mode) {
      assert.equal(mode, 'immersive-vr');
      seenDuringEnter = 'createProjectionLayer' in FakeXRWebGLBinding.prototype;
      return { id: 'session-ok' };
    },
  };

  const session = await enterXRWithSafeBaseLayer(fakeStore, 'immersive-vr', fakeGlobal);
  assert.deepEqual(session, { id: 'session-ok' });
  assert.equal(seenDuringEnter, false);
  assert.equal('createProjectionLayer' in FakeXRWebGLBinding.prototype, true);
  assert.equal(typeof FakeXRWebGLBinding.prototype.createProjectionLayer, 'function');
});

test('enterXRWithSafeBaseLayer restores createProjectionLayer even when enterXR rejects', async () => {
  class FakeXRWebGLBinding {
    createProjectionLayer() {
      return 'layer';
    }
  }
  const fakeGlobal = { XRWebGLBinding: FakeXRWebGLBinding };
  const fakeStore = {
    async enterXR() {
      throw new Error('session denied');
    },
  };

  await assert.rejects(() => enterXRWithSafeBaseLayer(fakeStore, 'immersive-vr', fakeGlobal), /session denied/);
  assert.equal('createProjectionLayer' in FakeXRWebGLBinding.prototype, true);
});

test('enterXRWithSafeBaseLayer handles missing XRWebGLBinding or non-configurable property cleanly', async () => {
  const fakeStore = {
    async enterXR(mode) {
      return { mode };
    },
  };
  assert.deepEqual(await enterXRWithSafeBaseLayer(fakeStore, 'immersive-vr', {}), { mode: 'immersive-vr' });

  function NonConfigBinding() {}
  Object.defineProperty(NonConfigBinding.prototype, 'createProjectionLayer', {
    value: () => 'locked',
    configurable: false,
  });
  assert.deepEqual(
    await enterXRWithSafeBaseLayer(fakeStore, 'immersive-vr', { XRWebGLBinding: NonConfigBinding }),
    { mode: 'immersive-vr' }
  );
  assert.equal('createProjectionLayer' in NonConfigBinding.prototype, true);
});

test('Canvas enables xrCompatible + high-performance WebGL context and uses enterXRWithSafeBaseLayer', () => {
  const mainSrc = fs.readFileSync(new URL('./main.jsx', import.meta.url), 'utf8');
  const xrSrc = fs.readFileSync(new URL('./xr.jsx', import.meta.url), 'utf8');
  assert.match(mainSrc, /xrCompatible:true/);
  assert.match(mainSrc, /powerPreference:'high-performance'/);
  assert.match(mainSrc, /webglcontextlost/);
  assert.match(xrSrc, /enterXRWithSafeBaseLayer\(store,mode\)/);
});
