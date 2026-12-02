export function encodeDescription(description) {
  return JSON.stringify({ version: 1, type: description.type, sdp: description.sdp });
}

export function decodeDescription(text, type) {
  let parsed;
  try {
    parsed = JSON.parse(text.trim());
  } catch {
    throw Error('연결 코드를 그대로 붙여 넣으세요.');
  }
  if (
    parsed.version !== 1 ||
    parsed.type !== type ||
    typeof parsed.sdp !== 'string' ||
    !parsed.sdp.startsWith('v=0')
  ) {
    throw Error(type === 'offer' ? '올바른 송출 코드를 넣으세요.' : '올바른 응답 코드를 넣으세요.');
  }
  return { type: parsed.type, sdp: parsed.sdp };
}

export function waitForIce(peer, timeout = 8000) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      const sdp = peer.localDescription?.sdp || '';
      if (sdp.includes('a=candidate:')) {
        resolve();
        return;
      }
      reject(Error('네트워크 후보 수집 시간이 초과됐습니다. 같은 Wi-Fi와 브라우저 권한을 확인하세요.'));
    }, timeout);
    const changed = () => {
      if (peer.iceGatheringState === 'complete') {
        cleanup();
        resolve();
      }
    };
    function cleanup() {
      clearTimeout(timer);
      peer.removeEventListener('icegatheringstatechange', changed);
    }
    peer.addEventListener('icegatheringstatechange', changed);
    changed();
  });
}

export function createMirrorPeer(onState) {
  if (!globalThis.RTCPeerConnection) {
    throw Error('이 브라우저는 다른 기기 영상 연결을 지원하지 않습니다.');
  }
  const peer = new RTCPeerConnection({ iceServers: [] });
  peer.addEventListener('connectionstatechange', () => onState(peer.connectionState));
  return peer;
}

export async function createMirrorOffer(peer, stream) {
  for (const track of stream.getVideoTracks()) {
    track.contentHint = 'detail';
    const sender = peer.addTrack(track, stream);
    try {
      const parameters = sender.getParameters();
      parameters.encodings = parameters.encodings?.length ? parameters.encodings : [{}];
      parameters.encodings[0].maxBitrate = 2500000;
      parameters.encodings[0].maxFramerate = 24;
      parameters.degradationPreference = 'maintain-resolution';
      await sender.setParameters(parameters);
    } catch {}
  }
  await peer.setLocalDescription(await peer.createOffer());
  await waitForIce(peer);
  return encodeDescription(peer.localDescription);
}

export async function createMirrorAnswer(peer, offer) {
  await peer.setRemoteDescription(decodeDescription(offer, 'offer'));
  await peer.setLocalDescription(await peer.createAnswer());
  await waitForIce(peer);
  return encodeDescription(peer.localDescription);
}

export function normalizeCode(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

async function requestSignaling(url, options = {}, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(url, {
    cache: 'no-store',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw Error(data?.error || `로컬 미러링 서버 응답 오류 (${response.status})`);
  }
  return data;
}

export async function checkLocalSignaling(fetchImpl = globalThis.fetch) {
  if (!fetchImpl) return { ok: false, urls: [] };
  try {
    const data = await requestSignaling('/api/mirror/health', { method: 'GET' }, fetchImpl);
    return { ok: !!data?.ok, urls: Array.isArray(data?.urls) ? data.urls : [] };
  } catch {
    return { ok: false, urls: [] };
  }
}

export function createSignalingRoom(fetchImpl = globalThis.fetch) {
  return requestSignaling('/api/mirror/rooms', { method: 'POST' }, fetchImpl);
}

export function requestSpectatorJoin(code, fetchImpl = globalThis.fetch) {
  const clean = normalizeCode(code);
  if (clean.length < 4) throw Error('4자리 방 코드를 입력하세요.');
  return requestSignaling(`/api/mirror/rooms/${encodeURIComponent(clean)}/join`, { method: 'POST' }, fetchImpl);
}

export function pollHostRoom(code, hostToken, fetchImpl = globalThis.fetch) {
  return requestSignaling(
    `/api/mirror/rooms/${encodeURIComponent(code)}/host-poll?token=${encodeURIComponent(hostToken)}`,
    { method: 'GET' },
    fetchImpl,
  );
}

export function uploadOffer(code, hostToken, sessionId, offer, fetchImpl = globalThis.fetch) {
  return requestSignaling(
    `/api/mirror/rooms/${encodeURIComponent(code)}/offer`,
    {
      method: 'PUT',
      body: JSON.stringify({ hostToken, sessionId, offer }),
    },
    fetchImpl,
  );
}

export function pollSpectatorRoom(code, sessionId, fetchImpl = globalThis.fetch) {
  return requestSignaling(
    `/api/mirror/rooms/${encodeURIComponent(code)}/spectator-poll?sessionId=${encodeURIComponent(sessionId)}`,
    { method: 'GET' },
    fetchImpl,
  );
}

export function uploadAnswer(code, sessionId, answer, fetchImpl = globalThis.fetch) {
  return requestSignaling(
    `/api/mirror/rooms/${encodeURIComponent(code)}/answer`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, answer }),
    },
    fetchImpl,
  );
}

export async function closeSignalingRoom(code, hostToken, fetchImpl = globalThis.fetch) {
  if (!code || !hostToken || !fetchImpl) return;
  try {
    await requestSignaling(
      `/api/mirror/rooms/${encodeURIComponent(code)}?token=${encodeURIComponent(hostToken)}`,
      { method: 'DELETE' },
      fetchImpl,
    );
  } catch {}
}
