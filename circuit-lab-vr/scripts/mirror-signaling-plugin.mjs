import crypto from 'node:crypto';
import { getLanIPv4Addresses } from './ensure-dev-cert.mjs';

const DEFAULT_TTL_MS = 30 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;

export function normalizeRoomCode(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

class SignalingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createMirrorRoomStore({
  ttlMs = DEFAULT_TTL_MS,
  now = () => Date.now(),
  random = Math.random,
} = {}) {
  const rooms = new Map();

  function prune() {
    const cutoff = now() - ttlMs;
    for (const [code, room] of rooms.entries()) {
      if (room.updatedAt < cutoff) rooms.delete(code);
    }
  }

  function requireRoom(rawCode) {
    prune();
    const code = normalizeRoomCode(rawCode);
    const room = rooms.get(code);
    if (!room) throw new SignalingError(404, '방 코드를 찾을 수 없습니다. VR 기기의 4자리 코드를 확인하세요.');
    return room;
  }

  function requireHost(room, hostToken) {
    if (!hostToken || room.hostToken !== hostToken) {
      throw new SignalingError(403, '송출 기기 인증이 일치하지 않습니다.');
    }
  }

  function generateCode() {
    for (let attempt = 0; attempt < 200; attempt++) {
      const code = String(1000 + Math.floor(random() * 9000));
      if (!rooms.has(code)) return code;
    }
    for (let n = 1000; n <= 9999; n++) {
      const code = String(n);
      if (!rooms.has(code)) return code;
    }
    throw new SignalingError(503, '생성 가능한 방 코드가 부족합니다.');
  }

  return {
    prune,
    size: () => {
      prune();
      return rooms.size;
    },
    createRoom() {
      prune();
      const code = generateCode();
      const hostToken = crypto.randomUUID();
      const timestamp = now();
      rooms.set(code, {
        code,
        hostToken,
        createdAt: timestamp,
        updatedAt: timestamp,
        sessionId: null,
        pendingJoin: false,
        offer: null,
        answer: null,
        answerDelivered: false,
      });
      return { code, hostToken };
    },
    joinRoom(rawCode) {
      const room = requireRoom(rawCode);
      const sessionId = crypto.randomUUID();
      room.sessionId = sessionId;
      room.pendingJoin = true;
      room.offer = null;
      room.answer = null;
      room.answerDelivered = false;
      room.updatedAt = now();
      return { code: room.code, sessionId };
    },
    pollHost(rawCode, hostToken) {
      const room = requireRoom(rawCode);
      requireHost(room, hostToken);
      room.updatedAt = now();
      if (room.pendingJoin && room.sessionId) {
        return { status: 'join-requested', sessionId: room.sessionId };
      }
      if (room.answer && !room.answerDelivered && room.sessionId) {
        room.answerDelivered = true;
        return { status: 'answer-ready', sessionId: room.sessionId, answer: room.answer };
      }
      return { status: 'waiting', sessionId: room.sessionId };
    },
    setOffer(rawCode, hostToken, sessionId, offer) {
      const room = requireRoom(rawCode);
      requireHost(room, hostToken);
      if (!sessionId || room.sessionId !== sessionId) {
        throw new SignalingError(409, '관전자 연결 세션이 변경되었습니다. 다시 시도합니다.');
      }
      if (typeof offer !== 'string' || !offer.trim()) {
        throw new SignalingError(400, '송출 코드(offer)가 비어 있습니다.');
      }
      room.offer = offer;
      room.pendingJoin = false;
      room.answer = null;
      room.answerDelivered = false;
      room.updatedAt = now();
      return { ok: true };
    },
    pollSpectator(rawCode, sessionId) {
      const room = requireRoom(rawCode);
      if (!sessionId || room.sessionId !== sessionId) {
        throw new SignalingError(409, '다른 관전자가 연결을 시작했습니다. 다시 연결을 눌러주세요.');
      }
      room.updatedAt = now();
      if (room.offer) {
        return { status: 'offer-ready', sessionId: room.sessionId, offer: room.offer };
      }
      return { status: 'waiting', sessionId: room.sessionId };
    },
    setAnswer(rawCode, sessionId, answer) {
      const room = requireRoom(rawCode);
      if (!sessionId || room.sessionId !== sessionId) {
        throw new SignalingError(409, '관전자 연결 세션이 만료되었습니다. 다시 연결을 눌러주세요.');
      }
      if (typeof answer !== 'string' || !answer.trim()) {
        throw new SignalingError(400, '응답 코드(answer)가 비어 있습니다.');
      }
      room.answer = answer;
      room.answerDelivered = false;
      room.updatedAt = now();
      return { ok: true };
    },
    deleteRoom(rawCode, hostToken) {
      const room = requireRoom(rawCode);
      requireHost(room, hostToken);
      rooms.delete(room.code);
      return { ok: true };
    },
  };
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        reject(new SignalingError(413, '요청 크기가 제한을 초과했습니다.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new SignalingError(400, '올바른 JSON 요청이 아닙니다.'));
      }
    });
    req.on('error', () => reject(new SignalingError(400, '요청을 읽는 중 오류가 발생했습니다.')));
  });
}

function buildUrls(protocol, port, ips) {
  const hostIps = ips.length ? ips : getLanIPv4Addresses();
  return hostIps.map((ip) => `${protocol}://${ip}:${port}`);
}

export function attachMirrorSignaling(middlewares, store, getServerInfo) {
  middlewares.use(async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/mirror')) return next();
    const url = new URL(req.url, 'https://localhost');
    const pathname = url.pathname;
    const method = req.method || 'GET';

    try {
      if (method === 'GET' && pathname === '/api/mirror/health') {
        const info = getServerInfo();
        return sendJson(res, 200, {
          ok: true,
          protocol: info.protocol,
          port: info.port,
          urls: buildUrls(info.protocol, info.port, info.ips),
        });
      }

      if (method === 'POST' && pathname === '/api/mirror/rooms') {
        return sendJson(res, 201, store.createRoom());
      }

      const match = pathname.match(/^\/api\/mirror\/rooms\/([^/]+)(?:\/([^/]+))?$/);
      if (!match) return sendJson(res, 404, { error: '지원하지 않는 미러링 API 경로입니다.' });

      const code = decodeURIComponent(match[1]);
      const action = match[2] || '';

      if (method === 'POST' && action === 'join') {
        return sendJson(res, 200, store.joinRoom(code));
      }
      if (method === 'GET' && action === 'host-poll') {
        const token = url.searchParams.get('token') || '';
        return sendJson(res, 200, store.pollHost(code, token));
      }
      if (method === 'PUT' && action === 'offer') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setOffer(code, body.hostToken, body.sessionId, body.offer));
      }
      if (method === 'GET' && action === 'spectator-poll') {
        const sessionId = url.searchParams.get('sessionId') || '';
        return sendJson(res, 200, store.pollSpectator(code, sessionId));
      }
      if (method === 'PUT' && action === 'answer') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setAnswer(code, body.sessionId, body.answer));
      }
      if (method === 'DELETE' && action === '') {
        const token = url.searchParams.get('token') || '';
        return sendJson(res, 200, store.deleteRoom(code, token));
      }

      return sendJson(res, 405, { error: '허용되지 않는 HTTP 메서드입니다.' });
    } catch (error) {
      const status = error instanceof SignalingError ? error.status : 500;
      return sendJson(res, status, { error: error.message || '미러링 시그널링 오류' });
    }
  });
}

export function mirrorSignalingPlugin({ https = false, ips = [] } = {}) {
  const store = createMirrorRoomStore();

  function setup(server) {
    let activePort = server.config?.server?.port || 5173;
    const protocol = https ? 'https' : 'http';

    attachMirrorSignaling(server.middlewares, store, () => ({
      protocol,
      port: activePort,
      ips,
    }));

    server.httpServer?.once('listening', () => {
      const address = server.httpServer.address();
      if (address && typeof address === 'object') activePort = address.port;
      if (!https) return;
      const urls = buildUrls(protocol, activePort, ips);
      const primary = urls[0] || `${protocol}://localhost:${activePort}`;
      console.log('\n────────────────────────────────────────────────────────────');
      console.log('  VOLT SPACE · Meta Quest VR & 관전자 미러링 HTTPS 서버 실행 중');
      console.log(`  • Meta Quest 접속 주소 : ${primary}`);
      console.log(`  • 다른 노트북 관전 주소 : ${primary}/?spectator=1`);
      if (urls.length > 1) {
        console.log(`  • 기타 LAN 주소       : ${urls.slice(1).join(', ')}`);
      }
      console.log('  ※ 최초 접속 시 브라우저 경고에서 [고급 → 계속 진행]을 1회 눌러주세요.');
      console.log('────────────────────────────────────────────────────────────\n');
    });
  }

  return {
    name: 'volt-mirror-signaling',
    configureServer: setup,
    configurePreviewServer: setup,
  };
}
