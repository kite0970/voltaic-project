import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { copySpectatorCamera } from './view-math';
import {
  createMirrorPeer,
  createMirrorOffer,
  createMirrorAnswer,
  decodeDescription,
  normalizeCode,
  checkLocalSignaling,
  createSignalingRoom,
  requestSpectatorJoin,
  pollHostRoom,
  uploadOffer,
  pollSpectatorRoom,
  uploadAnswer,
  closeSignalingRoom,
} from './mirror-core';

const CONNECTION_LABELS = {
  idle: '대기',
  new: '연결 준비 중',
  connecting: '연결 중',
  connected: '영상 송출 중',
  disconnected: '연결 끊김',
  failed: '연결 실패',
  closed: '종료',
};

export function MirrorRenderer({ enabled, host, output, onReady, onError }) {
  const { gl, scene, camera } = useThree();
  const renderer = useRef(null);
  const view = useRef(new THREE.PerspectiveCamera());
  const last = useRef(-Infinity);

  useEffect(() => {
    if (!enabled) {
      onReady(false);
      return;
    }
    let r;
    let stream;
    try {
      r = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true });
      r.setSize(960, 540);
      r.setPixelRatio(1);
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = gl.toneMapping;
      r.toneMappingExposure = gl.toneMappingExposure;
      r.domElement.setAttribute('aria-label', '착용자 시점 미러링 영상');
      r.domElement.dataset.mirror = 'true';
      host.current?.appendChild(r.domElement);
      stream = r.domElement.captureStream?.(24) || null;
      renderer.current = r;
      output.current = { canvas: r.domElement, stream };
      onReady(true);
    } catch (e) {
      onError('미러링 렌더러를 만들 수 없습니다: ' + e.message);
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
      renderer.current = null;
      output.current = null;
      r?.domElement.remove();
      r?.dispose();
      r?.forceContextLoss();
      onReady(false);
    };
  }, [enabled]);

  // Take over the final render only, so XR eye matrices are up to date before sampling.
  useFrame(({ clock }) => {
    if (gl.xr.isPresenting && gl.xr.getSession?.()?.renderState?.layers?.length) {
      const rt = gl.getRenderTarget();
      gl.resetState();
      if (rt) gl.setRenderTarget(rt);
    }
    gl.render(scene, camera);
    const r = renderer.current;
    if (!r || clock.elapsedTime - last.current < 1 / 24) return;
    last.current = clock.elapsedTime;
    const xrCamera = gl.xr.isPresenting ? gl.xr.getCamera() : null;
    const eye = xrCamera?.cameras?.[0] || camera;
    if (!copySpectatorCamera(view.current, eye, 16 / 9)) return;
    const background = scene.background;
    try {
      if (background === null) scene.background = new THREE.Color('#101d26');
      r.render(scene, view.current);
      r.domElement.dataset.source = gl.xr.isPresenting ? 'xr-eye' : 'web-camera';
      r.domElement.dataset.frames = String((Number(r.domElement.dataset.frames) || 0) + 1);
      r.domElement.dataset.cameraPose = JSON.stringify([...view.current.matrixWorld.elements]);
    } catch (err) {
      renderer.current = null;
      onError?.('미러링 렌더링 중 오류가 발생해 송출을 중단했습니다: ' + (err?.message || 'WebGL error'));
    } finally {
      scene.background = background;
    }
  }, 1);

  return null;
}

function CopyButton({ value, label = '복사' }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? '복사됨' : label}
    </button>
  );
}

function formatBaseOrigin(urls) {
  const current = location.origin + location.pathname;
  if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return current;
  if (urls?.length) return urls[0] + location.pathname;
  return current;
}

export function MirrorPanel({
  enabled,
  open = false,
  onClose,
  onToggle,
  ready,
  host,
  output,
  immersive,
  mode,
  isMR,
  onError,
  room,
  onRoomCode,
}) {
  const [network, setNetwork] = useState(false);
  const [offer, setOffer] = useState('');
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signaling, setSignaling] = useState({ checked: false, ok: false, urls: [] });
  const [autoRoom, setAutoRoom] = useState(null);
  const [autoNote, setAutoNote] = useState('');
  const [roomGeneration, setRoomGeneration] = useState(0);

  const panelRef = useRef(null);
  const peer = useRef(null);
  const localPeer = useRef(null);
  const localChannel = useRef(null);
  const autoRoomRef = useRef(null);
  const activeSessionRef = useRef(null);
  const pollBusyRef = useRef(false);

  const shareOrigin = formatBaseOrigin(signaling.urls);
  const viewerURL = shareOrigin + '?spectator=1';
  const directViewerURL = autoRoom?.code ? `${viewerURL}&code=${autoRoom.code}` : viewerURL;

  useEffect(() => {
    let alive = true;
    checkLocalSignaling().then((res) => {
      if (alive) setSignaling({ checked: true, ok: res.ok, urls: res.urls });
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    onRoomCode?.(autoRoom?.code || '');
  }, [autoRoom?.code, onRoomCode]);

  useEffect(() => {
    if (open) {
      panelRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }
  }, [open]);

  useEffect(() => {
    const bridge = { room, getStream: () => output.current?.stream || null };
    window.__voltMirror = bridge;
    let pending = false;
    if (globalThis.BroadcastChannel) {
      const channel = new BroadcastChannel('volt-mirror-' + room);
      localChannel.current = channel;
      channel.onmessage = async (event) => {
        const data = event.data;
        if (data?.kind === 'join') {
          const stream = output.current?.stream;
          if (!stream || pending || localPeer.current?.connectionState === 'connected') return;
          pending = true;
          try {
            localPeer.current?.close();
            const pc = createMirrorPeer(() => {});
            localPeer.current = pc;
            const code = await createMirrorOffer(pc, stream);
            channel.postMessage({ kind: 'offer', code });
          } catch (err) {
            channel.postMessage({ kind: 'error', message: err.message });
          } finally {
            pending = false;
          }
        } else if (data?.kind === 'answer') {
          try {
            await localPeer.current?.setRemoteDescription(decodeDescription(data.code, 'answer'));
          } catch {}
        } else if (data?.kind === 'leave') {
          localPeer.current?.close();
          localPeer.current = null;
        }
      };
    }
    return () => {
      if (window.__voltMirror === bridge) delete window.__voltMirror;
      peer.current?.close();
      localPeer.current?.close();
      localChannel.current?.close();
    };
  }, [room]);

  useEffect(() => {
    if (!enabled) {
      peer.current?.close();
      peer.current = null;
      localPeer.current?.close();
      localPeer.current = null;
      localChannel.current?.postMessage({ kind: 'stopped' });
      const prev = autoRoomRef.current;
      autoRoomRef.current = null;
      activeSessionRef.current = null;
      if (prev) closeSignalingRoom(prev.code, prev.hostToken);
      setAutoRoom(null);
      setAutoNote('');
      setOffer('');
      setAnswer('');
      setStatus('idle');
      setError('');
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !ready || !signaling.ok) return;
    let alive = true;
    let timer = null;

    const cleanupCurrentRoom = () => {
      const prev = autoRoomRef.current;
      autoRoomRef.current = null;
      activeSessionRef.current = null;
      if (prev) closeSignalingRoom(prev.code, prev.hostToken);
    };

    const startRoom = async () => {
      setError('');
      setAutoNote('4자리 연결 코드를 준비하는 중…');
      try {
        const created = await createSignalingRoom();
        if (!alive) {
          closeSignalingRoom(created.code, created.hostToken);
          return;
        }
        autoRoomRef.current = created;
        setAutoRoom(created);
        setAutoNote('다른 노트북에서 방 코드를 입력하면 자동으로 연결됩니다. VR 진입 후에도 유지됩니다.');

        timer = setInterval(async () => {
          if (!alive || pollBusyRef.current || !autoRoomRef.current) return;
          const currentRoom = autoRoomRef.current;
          pollBusyRef.current = true;
          try {
            const event = await pollHostRoom(currentRoom.code, currentRoom.hostToken);
            if (!alive || autoRoomRef.current?.code !== currentRoom.code) return;

            if (event.status === 'join-requested') {
              const stream = output.current?.stream;
              if (!stream) return;
              setError('');
              setAutoNote('관전자 노트북 연결 요청 감지 · 영상 연결 준비 중…');
              peer.current?.close();
              const pc = createMirrorPeer((state) => {
                if (!alive) return;
                setStatus(state);
                if (state === 'connected') {
                  setAutoNote('관전자 노트북에 실시간 영상 송출 중입니다.');
                } else if (state === 'disconnected' || state === 'failed') {
                  setAutoNote('관전자 연결이 끊어졌습니다. 노트북에서 같은 코드로 다시 연결할 수 있습니다.');
                }
              });
              peer.current = pc;
              activeSessionRef.current = event.sessionId;
              setStatus('new');
              const offerCode = await createMirrorOffer(pc, stream);
              if (!alive || peer.current !== pc) return;
              await uploadOffer(currentRoom.code, currentRoom.hostToken, event.sessionId, offerCode);
              setAutoNote('관전자 응답 대기 중…');
            } else if (
              event.status === 'answer-ready' &&
              event.sessionId === activeSessionRef.current &&
              peer.current
            ) {
              await peer.current.setRemoteDescription(decodeDescription(event.answer, 'answer'));
              setAutoNote('관전자 노트북과 영상 연결 중…');
            }
          } catch (err) {
            if (!alive) return;
            if (err.message?.includes('방 코드를 찾을 수 없습니다')) {
              setAutoNote('연결 코드가 만료되어 새 코드를 발급합니다…');
              setRoomGeneration((n) => n + 1);
            } else {
              setError(err.message);
            }
          } finally {
            pollBusyRef.current = false;
          }
        }, 800);
      } catch (err) {
        if (!alive) return;
        setAutoNote('');
        setError('자동 방 코드 생성 실패: ' + err.message);
      }
    };

    startRoom();

    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      cleanupCurrentRoom();
    };
  }, [enabled, ready, signaling.ok, roomGeneration]);

  const beginManual = async () => {
    setBusy(true);
    setError('');
    peer.current?.close();
    try {
      const stream = output.current?.stream;
      if (!stream) throw Error('먼저 미러링을 켜고 영상이 표시될 때까지 기다려주세요.');
      const pc = createMirrorPeer(setStatus);
      peer.current = pc;
      const code = await createMirrorOffer(pc, stream);
      if (peer.current !== pc) throw Error('연결이 취소되었습니다.');
      setOffer(code);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const connectManual = async () => {
    setError('');
    try {
      if (!peer.current) throw Error('먼저 송출 코드를 만드세요.');
      await peer.current.setRemoteDescription(decodeDescription(answer, 'answer'));
    } catch (e) {
      setError(e.message);
    }
  };

  const renewRoomCode = () => {
    peer.current?.close();
    peer.current = null;
    setStatus('idle');
    setRoomGeneration((n) => n + 1);
  };

  return (
    <section ref={panelRef} className={'mirror-panel' + (open ? ' mirror-open' : '')}>
      <div className="section-label">
        <h2>관전자 미러링</h2>
        <span className={enabled && ready ? 'mirror-live' : ''}>
          {enabled && ready
            ? '● LIVE · ' +
              (immersive ? '헤드셋 시점' : mode === '360' ? '360° 시점' : '현재 웹 시점')
            : '송출 꺼짐'}
        </span>
        {open && onClose && (
          <button type="button" className="mirror-close" onClick={onClose}>
            패널 접기
          </button>
        )}
      </div>
      <p>착용자가 보는 가상 실험 화면을 같은 Wi-Fi의 다른 노트북이나 옆 모니터로 공유하세요.</p>
      <div className="mirror-actions">
        <button
          type="button"
          className={enabled ? 'selected' : ''}
          onClick={() => onToggle(!enabled)}
        >
          {enabled ? '미러링 끄기' : '미러링 켜기'}
        </button>
        <a
          className="mirror-window"
          href={location.origin + location.pathname + '?spectator=1&room=' + encodeURIComponent(room)}
          target={'volt-spectator-' + room}
          rel="opener"
          onClick={() => onToggle(true)}
        >
          관전자 창 열기 ↗
        </a>
        <button
          type="button"
          className={network || (enabled && signaling.ok) ? 'selected' : ''}
          onClick={() => {
            setNetwork((v) => !v);
            if (!enabled) onToggle(true);
          }}
        >
          다른 노트북으로 연결
        </button>
      </div>

      {enabled && signaling.ok && (
        <div className="pairing auto-pairing">
          <div className="mirror-room-header">
            <div>
              <span className="mirror-room-label">다른 노트북 자동 연결 코드 (같은 Wi-Fi)</span>
              <strong className="mirror-room-code" aria-label="미러링 방 코드">
                {autoRoom?.code ? autoRoom.code.split('').join(' ') : '생성 중…'}
              </strong>
            </div>
            <div className="mirror-room-buttons">
              {autoRoom?.code && <CopyButton value={autoRoom.code} label="코드 복사" />}
              <button type="button" onClick={renewRoomCode} disabled={!ready}>
                새 코드
              </button>
            </div>
          </div>
          <ol>
            <li>
              다른 노트북 브라우저에서 아래 관전자 주소를 엽니다.
              <div className="copy-row">
                <code>{viewerURL}</code>
                <CopyButton value={viewerURL} label="주소 복사" />
                {autoRoom?.code && <CopyButton value={directViewerURL} label="코드 포함 주소 복사" />}
              </div>
            </li>
            <li>
              다른 노트북 화면에 위 <strong>4자리 코드</strong>를 입력하고 <strong>연결</strong>을 누르면 자동 연결됩니다. (이 기기에서 바로 <strong>헤드셋 VR 시작</strong>을 눌러도 연결이 유지됩니다.)
            </li>
          </ol>
          <p role="status">
            연결 상태: <strong>{CONNECTION_LABELS[status] || status}</strong>
            {autoNote ? ` · ${autoNote}` : ''}
          </p>
          {error && (
            <p className="xr-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}

      <div className={'mirror-preview ' + (!enabled ? 'off' : '')} ref={host}>
        {!enabled && <span>미러링을 켜면 현재 시점이 표시됩니다</span>}
      </div>
      {enabled && (
        <small>
          {isMR
            ? 'MR 미러링에는 가상 부품만 표시됩니다. 현실 패스스루 영상은 포함되지 않습니다.'
            : '실시간 영상 전용 · 소리는 실험 기기에서 재생됩니다'}
        </small>
      )}

      {(network || (!signaling.ok && enabled)) && (
        <details className="pairing manual-pairing" open={!signaling.ok && network}>
          <summary>
            {signaling.ok
              ? '수동 코드로 연결 (로컬 신호 서버 없이 연결할 때)'
              : '같은 Wi-Fi의 다른 화면에 연결 (수동 코드 교환)'}
          </summary>
          <ol>
            <li>
              관전자 기기에서{' '}
              <a href={viewerURL} target="_blank" rel="noopener">
                관전자 페이지
              </a>
              를 엽니다.
              <div className="copy-row">
                <code>{viewerURL}</code>
                <CopyButton value={viewerURL} />
              </div>
            </li>
            <li>
              <button type="button" onClick={beginManual} disabled={busy || !ready}>
                {busy ? '코드 만드는 중…' : '송출 코드 만들기'}
              </button>
              {offer && (
                <>
                  <textarea aria-label="송출 코드" readOnly value={offer} />
                  <CopyButton value={offer} label="송출 코드 복사" />
                </>
              )}
            </li>
            <li>
              송출 코드를 관전자 기기에 입력하고, 받은 응답 코드를 여기에 넣으세요.
              <textarea
                aria-label="관전자 응답 코드"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="관전자 응답 코드"
              />
              <button type="button" onClick={connectManual} disabled={!offer || !answer}>
                관전자 연결 완료
              </button>
            </li>
          </ol>
          <p role="status">연결 상태: {CONNECTION_LABELS[status] || status}</p>
          <small>
            신호 서버 없이 두 기기에서 코드를 교환합니다. 같은 Wi-Fi에서 사용하며, 방화벽·네트워크 격리 환경에서는 연결되지 않을 수 있습니다.
          </small>
          {error && (
            <p className="xr-error" role="alert">
              {error}
            </p>
          )}
        </details>
      )}
    </section>
  );
}

export function SpectatorPage() {
  const params = new URLSearchParams(location.search);
  const room = params.get('room');
  const initialCode = normalizeCode(params.get('code') || '');

  const video = useRef();
  const peer = useRef();
  const channelRef = useRef();
  const stopped = useRef(false);
  const pollTimerRef = useRef(null);
  const autoJoinedRef = useRef(false);

  const [offer, setOffer] = useState('');
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('영상 대기');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [manual, setManual] = useState(false);
  const [signaling, setSignaling] = useState({ checked: false, ok: false });
  const [roomCode, setRoomCode] = useState(initialCode);

  const clearPoll = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const attach = (stream) => {
    if (!video.current || !stream) return;
    video.current.srcObject = stream;
    video.current.play().catch(() => {});
    for (const track of stream.getTracks()) {
      track.addEventListener(
        'ended',
        () => {
          setStatus('송출 종료');
          setPlaying(false);
        },
        { once: true },
      );
    }
  };

  const connectByCode = async (targetCode = roomCode) => {
    const clean = normalizeCode(targetCode);
    if (clean.length < 4) {
      setError('VR 기기 화면에 표시된 4자리 방 코드를 입력하세요.');
      return;
    }
    stopped.current = false;
    clearPoll();
    peer.current?.close();
    peer.current = null;
    setBusy(true);
    setError('');
    setPlaying(false);
    setStatus(`방 ${clean} 연결 요청 중…`);

    try {
      const { sessionId } = await requestSpectatorJoin(clean);
      const startedAt = Date.now();
      let handledOffer = false;

      const checkOffer = async () => {
        if (stopped.current || handledOffer) return;
        if (Date.now() - startedAt > 25000) {
          clearPoll();
          setBusy(false);
          setStatus('응답 시간 초과');
          setError('VR 기기에서 영상 응답이 없습니다. VR 기기의 미러링이 켜져 있는지 확인 후 다시 연결하세요.');
          return;
        }
        try {
          const poll = await pollSpectatorRoom(clean, sessionId);
          if (stopped.current || handledOffer) return;
          if (poll.status !== 'offer-ready') {
            setStatus(`방 ${clean} · VR 기기 영상 대기 중…`);
            return;
          }
          handledOffer = true;
          clearPoll();
          setStatus('영상 연결 수립 중…');
          const pc = createMirrorPeer((state) => {
            if (state === 'disconnected' || state === 'failed') {
              setPlaying(false);
              setStatus('영상 연결 끊김 · 다시 연결을 눌러주세요');
            }
          });
          peer.current = pc;
          pc.addEventListener('track', (ev) =>
            attach(ev.streams[0] || new MediaStream([ev.track])),
          );
          const answerCode = await createMirrorAnswer(pc, poll.offer);
          if (stopped.current || peer.current !== pc) return;
          await uploadAnswer(clean, sessionId, answerCode);
          setStatus('영상 수신 대기 중…');
          setBusy(false);
        } catch (err) {
          clearPoll();
          setBusy(false);
          setStatus('연결 실패');
          setError(err.message);
        }
      };

      await checkOffer();
      if (!handledOffer && !stopped.current) {
        pollTimerRef.current = setInterval(checkOffer, 700);
      }
    } catch (err) {
      clearPoll();
      setBusy(false);
      setStatus('연결 실패');
      setError(err.message);
    }
  };

  useEffect(() => {
    let alive = true;
    checkLocalSignaling().then((res) => {
      if (!alive) return;
      setSignaling({ checked: true, ok: res.ok });
      if (!room && !res.ok) setManual(true);
      if (!room && res.ok && initialCode.length >= 4 && !autoJoinedRef.current) {
        autoJoinedRef.current = true;
        connectByCode(initialCode);
      }
    });
    return () => {
      alive = false;
      clearPoll();
    };
  }, []);

  useEffect(() => {
    let timer;
    let channel;
    let negotiating = false;
    let direct = false;

    if (room) {
      if (globalThis.BroadcastChannel) {
        channel = new BroadcastChannel('volt-mirror-' + room);
        channelRef.current = channel;
        channel.onmessage = async (event) => {
          if (event.data?.kind === 'stopped') {
            stopped.current = true;
            peer.current?.close();
            peer.current = null;
            if (video.current) {
              video.current.pause();
              video.current.srcObject = null;
            }
            setPlaying(false);
            setStatus('송출 종료');
            return;
          }
          if (stopped.current || direct) return;
          if (event.data?.kind === 'offer' && !negotiating) {
            negotiating = true;
            try {
              peer.current?.close();
              const pc = createMirrorPeer((state) => {
                if (state === 'failed') {
                  setStatus('같은 브라우저 연결 실패 · 코드 연결을 사용할 수 있습니다');
                }
              });
              peer.current = pc;
              pc.addEventListener('track', (ev) =>
                attach(ev.streams[0] || new MediaStream([ev.track])),
              );
              const code = await createMirrorAnswer(pc, event.data.code);
              channel.postMessage({ kind: 'answer', code });
              setStatus('같은 브라우저 영상 연결 중');
            } catch (err) {
              setError(err.message);
              setManual(true);
            } finally {
              negotiating = false;
            }
          }
        };
      }
      timer = setInterval(() => {
        if (stopped.current) return;
        try {
          const bridge = window.opener?.__voltMirror;
          if (bridge?.room === room) {
            const stream = bridge.getStream();
            if (stream) {
              direct = true;
              if (video.current?.srcObject !== stream) {
                attach(stream);
                setStatus('같은 브라우저 연결 · 영상 수신 중');
              }
              return;
            }
          }
        } catch {}
        if (!direct && !peer.current && !negotiating) channel?.postMessage({ kind: 'join' });
      }, 700);
    }

    return () => {
      clearInterval(timer);
      clearPoll();
      channel?.postMessage({ kind: 'leave' });
      channel?.close();
      peer.current?.close();
      video.current?.srcObject?.getTracks().forEach((t) => {
        if (!room) t.stop();
      });
    };
  }, []);

  const receiveManual = async () => {
    setBusy(true);
    setError('');
    peer.current?.close();
    try {
      const pc = createMirrorPeer((state) => {
        if (state === 'failed' || state === 'disconnected') setStatus('영상 연결 ' + state);
      });
      peer.current = pc;
      pc.addEventListener('track', (ev) => attach(ev.streams[0] || new MediaStream([ev.track])));
      const code = await createMirrorAnswer(pc, offer);
      if (peer.current !== pc) return;
      setAnswer(code);
      setStatus('응답 코드를 송출 기기에 입력하세요');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const stop = () => {
    stopped.current = true;
    clearPoll();
    channelRef.current?.postMessage({ kind: 'leave' });
    peer.current?.close();
    peer.current = null;
    if (video.current) {
      video.current.pause();
      video.current.srcObject = null;
    }
    setPlaying(false);
    setBusy(false);
    setStatus('관전 종료');
  };

  return (
    <main className="spectator-page">
      <header>
        <a className="brand">
          <b>
            VOLT<span>SPACE</span>
          </b>
        </a>
        <span>관전자 화면 · 조작은 VR 착용자가 합니다</span>
      </header>

      {!room && signaling.ok && (
        <form
          className="spectator-join-bar"
          onSubmit={(e) => {
            e.preventDefault();
            connectByCode(roomCode);
          }}
        >
          <label htmlFor="mirror-code-input">VR 기기 4자리 방 코드</label>
          <input
            id="mirror-code-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="예: 4821"
            maxLength={6}
            value={roomCode}
            onChange={(e) => setRoomCode(normalizeCode(e.target.value))}
          />
          <button type="submit" className="primary" disabled={busy || roomCode.length < 4}>
            {busy ? '연결 중…' : playing ? '다시 연결' : 'VR 화면 연결'}
          </button>
        </form>
      )}

      <div className="spectator-screen">
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          onLoadedData={() => {
            if (!video.current?.srcObject) return;
            setPlaying(true);
            setStatus('● LIVE · 착용자 화면 수신 중');
          }}
        />
        {!playing && <div>{status}</div>}
      </div>

      <div className="spectator-controls">
        <span role="status">{status}</span>
        <button
          type="button"
          onClick={() => {
            stopped.current = false;
            video.current?.play().catch(() => {});
          }}
        >
          영상 재생
        </button>
        <button
          type="button"
          onClick={() =>
            video.current
              ?.requestFullscreen?.()
              .catch(() => setError('전체 화면을 지원하지 않는 브라우저입니다.'))
          }
        >
          전체 화면
        </button>
        <button type="button" onClick={stop}>
          관전 종료
        </button>
        <button type="button" onClick={() => setManual((v) => !v)}>
          {manual ? '수동 코드 닫기' : '수동 코드 입력'}
        </button>
      </div>

      {error && (
        <p className="xr-error" role="alert">
          {error}
        </p>
      )}

      {manual && (
        <section className="pairing">
          <h2>다른 기기의 실험 화면 받기 (수동 코드)</h2>
          <p>같은 Wi-Fi에서 송출 기기의 ‘송출 코드’를 붙여 넣으세요.</p>
          <textarea
            aria-label="받은 송출 코드"
            value={offer}
            onChange={(e) => setOffer(e.target.value)}
            placeholder="송출 코드 붙여 넣기"
          />
          <button
            type="button"
            className="primary"
            disabled={busy || !offer}
            onClick={receiveManual}
          >
            {busy ? '응답 만드는 중…' : '응답 코드 만들기'}
          </button>
          {answer && (
            <>
              <textarea aria-label="응답 코드" value={answer} readOnly />
              <CopyButton value={answer} label="응답 코드 복사" />
              <p>이 응답 코드를 송출 기기에 입력하면 영상이 연결됩니다.</p>
            </>
          )}
        </section>
      )}

      <p className="spectator-note">
        가상 실험 영상만 수신합니다. 마이크·카메라·패스스루·실험 제어 권한은 공유하지 않습니다.
      </p>
    </main>
  );
}
