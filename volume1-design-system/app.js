/* ==========================================================================
 * Volume. 1 (vol.1) Interactive Design System Showcase Script
 * ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
   * 1. Web Audio Synthesizer (zero external audio files, muteable)
   * ------------------------------------------------------------------------ */
  let soundEnabled = true;
  let audioCtx = null;

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "click") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1100, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === "press") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.05);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === "on") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (type === "off") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "danger") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(170, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.24);
      }
    } catch {
      // Ignore audio errors when autoplay policy blocks before interaction
    }
  }

  /* ------------------------------------------------------------------------
   * 2. Toast Helper & Copy-to-Clipboard
   * ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("toast-bar");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`복사 완료: ${text}`),
        () => showToast(`토큰 선택됨: ${text}`)
      );
    } else {
      showToast(`토큰 선택됨: ${text}`);
    }
  }

  /* ------------------------------------------------------------------------
   * 3. Header Controls: Grayscale Toggle, Sound Toggle, Compact Logo on Scroll
   * ------------------------------------------------------------------------ */
  const btnGrayscale = document.getElementById("btn-grayscale");
  const dotGrayscale = document.getElementById("dot-grayscale");
  if (btnGrayscale) {
    btnGrayscale.addEventListener("click", () => {
      const next = btnGrayscale.getAttribute("aria-pressed") !== "true";
      btnGrayscale.setAttribute("aria-pressed", String(next));
      document.documentElement.classList.toggle("grayscale-mode", next);
      dotGrayscale.classList.toggle("is-energized", next);
      playTone("click");
      showToast(next ? "흑백(Grayscale) 접근성 검증 모드 활성화" : "기본 컬러 모드 복원");
    });
  }

  const btnSound = document.getElementById("btn-sound");
  const dotSound = document.getElementById("dot-sound");
  if (btnSound) {
    btnSound.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      btnSound.setAttribute("aria-pressed", String(soundEnabled));
      btnSound.lastChild.textContent = soundEnabled ? " 사운드 ON" : " 사운드 OFF";
      dotSound.classList.toggle("is-energized", soundEnabled);
      if (soundEnabled) playTone("click");
    });
  }

  // Responsive mobile navigation drawer toggle
  const btnMobileMenu = document.getElementById("btn-mobile-menu");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");
  if (btnMobileMenu && mobileDrawer) {
    const closeDrawer = () => {
      btnMobileMenu.setAttribute("aria-expanded", "false");
      mobileDrawer.hidden = true;
    };
    btnMobileMenu.addEventListener("click", () => {
      const open = btnMobileMenu.getAttribute("aria-expanded") !== "true";
      btnMobileMenu.setAttribute("aria-expanded", String(open));
      mobileDrawer.hidden = !open;
      playTone("click");
    });
    mobileDrawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !mobileDrawer.hidden) {
        closeDrawer();
        btnMobileMenu.focus();
      }
    });
  }

  // Compact vol.1 logo switch on scroll + active nav link highlight
  const siteHeader = document.getElementById("site-header");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(document.querySelectorAll(".spec-section"));

  function updateHeaderOnScroll() {
    if (!siteHeader) return;
    siteHeader.classList.toggle("is-compact", window.scrollY > 140);
  }
  window.addEventListener("scroll", updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  /* ------------------------------------------------------------------------
   * 3b. Ambient Low-Opacity Background Electrical Wires (Non-Dividing Layer)
   * ------------------------------------------------------------------------ */
  const WIRE_SYMBOLS = {
    switch: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="0" y1="20" x2="14" y2="20" stroke="currentColor" stroke-width="2"/>
      <circle cx="16" cy="20" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <line x1="19" y1="17" x2="45" y2="8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="48" cy="20" r="3.5" fill="#F7F249" stroke="currentColor" stroke-width="1.8"/>
      <line x1="52" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    resistor: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M 0 20 L 10 20 L 15 11 L 23 29 L 31 11 L 39 29 L 47 11 L 52 20 L 64 20" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/>
    </svg>`,
    capacitor: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="0" y1="20" x2="26" y2="20" stroke="currentColor" stroke-width="2"/>
      <line x1="26" y1="8" x2="26" y2="32" stroke="currentColor" stroke-width="2.2"/>
      <line x1="38" y1="8" x2="38" y2="32" stroke="currentColor" stroke-width="2.2"/>
      <line x1="38" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    bridge: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="32" y1="4" x2="32" y2="36" stroke="currentColor" stroke-width="1.4" opacity="0.5"/>
      <line x1="0" y1="20" x2="20" y2="20" stroke="currentColor" stroke-width="2"/>
      <path d="M 20 20 A 12 12 0 0 1 44 20" stroke="currentColor" stroke-width="2"/>
      <line x1="44" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    diode: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="0" y1="20" x2="20" y2="20" stroke="currentColor" stroke-width="2"/>
      <polygon points="20,11 41,20 20,29" fill="#F7F249" stroke="currentColor" stroke-width="1.8"/>
      <line x1="43" y1="10" x2="43" y2="30" stroke="currentColor" stroke-width="2.2"/>
      <line x1="43" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    fuse: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="0" y1="20" x2="14" y2="20" stroke="currentColor" stroke-width="2"/>
      <rect x="14" y="13" width="36" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <line x1="14" y1="20" x2="50" y2="20" stroke="currentColor" stroke-width="1.4"/>
      <line x1="50" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    ground: `<svg width="52" height="30" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="0" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="2"/>
      <circle cx="32" cy="20" r="3" fill="#F7F249" stroke="currentColor" stroke-width="1.6"/>
      <line x1="32" y1="23" x2="32" y2="29" stroke="currentColor" stroke-width="1.8"/>
      <line x1="21" y1="29" x2="43" y2="29" stroke="currentColor" stroke-width="1.8"/>
      <line x1="25" y1="33" x2="39" y2="33" stroke="currentColor" stroke-width="1.6"/>
      <line x1="29" y1="37" x2="35" y2="37" stroke="currentColor" stroke-width="1.4"/>
    </svg>`,
  };

  // Distinct 90-degree orthogonal schematic background wire paths (strictly confined inside dedicated air band)
  const AMBIENT_ROUTES = [
    {
      main: "M 0 28 L 340 28 L 368 54 L 1060 54 L 1088 28 L 1440 28",
      ret: "M 0 36 L 332 36 L 360 62 L 1068 62 L 1096 36 L 1440 36",
      nodes: [[368, 54], [1060, 54]],
    },
    {
      main: "M 0 54 L 220 54 L 248 22 L 920 22 L 948 54 L 1440 54",
      ret: "M 0 62 L 228 62 L 256 30 L 912 30 L 940 62 L 1440 62",
      nodes: [[248, 22], [920, 22]],
    },
    {
      main: "M 0 24 L 520 24 L 548 56 L 1180 56 L 1208 24 L 1440 24",
      ret: "M 0 32 L 512 32 L 540 64 L 1188 64 L 1216 32 L 1440 32",
      nodes: [[548, 56], [1180, 56]],
    },
    {
      main: "M 0 56 L 180 56 L 208 24 L 780 24 L 808 56 L 1440 56",
      ret: "M 0 64 L 188 64 L 216 32 L 772 32 L 800 64 L 1440 64",
      nodes: [[208, 24], [808, 56]],
    },
  ];

  document.querySelectorAll(".wire-ambient").forEach((el) => {
    const busId = el.dataset.wireBus || "BUS-00";
    const symKey = el.dataset.wireSym || "switch";
    const routeIdx = Number(el.dataset.wireRoute || 0) % AMBIENT_ROUTES.length;
    const route = AMBIENT_ROUTES[routeIdx];
    const symMarkup = WIRE_SYMBOLS[symKey] || WIRE_SYMBOLS.switch;
    const nodesMarkup = route.nodes
      .map(
        ([cx, cy]) =>
          `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#F7F249" stroke="currentColor" stroke-width="1.4" opacity="0.45"/>`
      )
      .join("");

    el.innerHTML = `
      <svg class="wire-ambient-svg" viewBox="0 0 1440 80" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <path class="wire-ambient-return" d="${route.ret}"/>
        <path class="wire-ambient-main" d="${route.main}"/>
        <path class="wire-ambient-pulse" d="${route.main}"/>
        ${nodesMarkup}
      </svg>
      <div class="wire-ambient-badge">
        ${symMarkup}
        <span class="wire-ambient-tag">${busId}</span>
      </div>
    `;
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.dataset.section === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-18% 0px -55% 0px" }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  // Global click sound hooks
  document.querySelectorAll("[data-sound]").forEach((el) => {
    el.addEventListener("click", () => playTone(el.dataset.sound));
  });

  /* ------------------------------------------------------------------------
   * 4. Hero Interactive Circuit Workbench (Real Ohm's Law Simulation)
   * ------------------------------------------------------------------------ */
  const STATUS_ICONS = {
    ok: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.5" stroke="#66CC66" stroke-width="2"/><path d="M6.2 10.3L8.8 12.9L14 7.5" stroke="#66CC66" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2.5L18 16.8H2L10 2.5Z" stroke="#FF9933" stroke-width="2" stroke-linejoin="round"/><path d="M10 7.6V11.6" stroke="#FF9933" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.3" r="1.1" fill="#FF9933"/></svg>',
    danger: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><polygon points="6.4,2 13.6,2 18,6.4 18,13.6 13.6,18 6.4,18 2,13.6 2,6.4" stroke="#FF3333" stroke-width="2" stroke-linejoin="round"/><path d="M7.2 7.2L12.8 12.8M12.8 7.2L7.2 12.8" stroke="#FF3333" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.5" stroke="#111315" stroke-width="2"/><circle cx="10" cy="6.6" r="1.1" fill="#111315"/><path d="M10 9.4V14" stroke="#111315" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  const circuit = {
    powered: true,
    voltage: 9,
    resistor: 470,
    sw: "on",
    short: "no",
  };

  const wbEls = {
    pill: document.getElementById("wb-state-pill"),
    rl: document.getElementById("wb-rl"),
    gl: document.getElementById("wb-gl"),
    strip: document.getElementById("wb-status-strip"),
    icon: document.getElementById("wb-status-icon"),
    title: document.getElementById("wb-status-title"),
    reason: document.getElementById("wb-status-reason"),
    fixBtn: document.getElementById("wb-fix-btn"),
    rdV: document.getElementById("rd-v"),
    rdI: document.getElementById("rd-i"),
    rdIUnit: document.getElementById("rd-i-unit"),
    rdB: document.getElementById("rd-b"),
    rdP: document.getElementById("rd-p"),
    batLabel: document.getElementById("svg-bat-label"),
    swArm: document.getElementById("svg-sw-arm"),
    resGroup: document.getElementById("svg-resistor-group"),
    resLabel: document.getElementById("svg-res-label"),
    ledGlow: document.getElementById("svg-led-glow"),
    ledBody: document.getElementById("svg-led-body"),
    flowPath: document.getElementById("wire-current-flow"),
    faultWire: document.getElementById("wire-fault"),
  };

  function syncSegmented(cond, val) {
    document.querySelectorAll(`[data-cond="${cond}"]`).forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.val === String(val)));
    });
  }

  function renderCircuit() {
    const vDropLed = 2.0;
    let state = "info";
    let pillText = "정지";
    let title = "전원이 차단된 상태입니다.";
    let reason = "우측 상단 제어반의 PB1(초록 버튼)을 눌러 전원을 투입하십시오.";
    let fixLabel = "";
    let fixAction = null;

    let displayV = circuit.powered ? circuit.voltage - 0.03 : 0;
    let currentMa = 0;
    let powerW = 0;
    let brightness = 0;

    wbEls.batLabel.textContent = `${circuit.voltage.toFixed(1)}V`;
    wbEls.swArm.setAttribute("y2", circuit.sw === "on" ? "20" : "8");
    wbEls.resGroup.setAttribute("opacity", circuit.resistor === 0 ? "0.25" : "1");
    wbEls.resLabel.textContent = circuit.resistor === 0 ? "R1 없음 (직결)" : circuit.resistor === 1000 ? "R1 1kΩ" : `R1 ${circuit.resistor}Ω`;

    wbEls.rl.classList.toggle("is-lit", circuit.powered);
    wbEls.gl.classList.toggle("is-lit", !circuit.powered);
    wbEls.faultWire.setAttribute("opacity", circuit.short === "yes" ? "1" : "0");

    if (!circuit.powered) {
      state = "info";
      pillText = "전원 차단";
      fixLabel = "PB1 전원 투입";
      fixAction = () => {
        circuit.powered = true;
        playTone("on");
        renderCircuit();
      };
    } else if (circuit.short === "yes") {
      state = "danger";
      pillText = "합선 위험";
      currentMa = 4920;
      displayV = 1.4;
      powerW = 6.89;
      brightness = 0;
      title = "합선이 발생했습니다. 전원부 과열 위험이 있습니다.";
      reason = "+극과 -극이 부하 없이 직접 연결되어 4.92 A의 과전류가 한꺼번에 흐르고 있습니다.";
      fixLabel = "합선 전선 제거";
      fixAction = () => {
        circuit.short = "no";
        syncSegmented("short", "no");
        playTone("click");
        renderCircuit();
      };
    } else if (circuit.sw === "off") {
      state = "warn";
      pillText = "개방 회로";
      title = "회로가 개방되어 전류가 흐르지 않습니다.";
      reason = "스위치 SW1이 열려 있어 전류 경로가 차단되었습니다. 스위치를 닫으십시오.";
      fixLabel = "스위치 닫기";
      fixAction = () => {
        circuit.sw = "on";
        syncSegmented("sw", "on");
        playTone("click");
        renderCircuit();
      };
    } else if (circuit.resistor === 0) {
      state = "danger";
      pillText = "과전류 손상";
      currentMa = Math.round(((circuit.voltage - vDropLed) / 12.5) * 1000);
      powerW = (circuit.voltage * currentMa) / 1000;
      brightness = 0;
      title = "과전류로 인해 LED가 손상되었습니다.";
      reason = `LED 권장 전류는 약 20 mA이나, 보호 저항이 없어 ${currentMa} mA가 흐르고 있습니다.`;
      fixLabel = "보호 저항 470Ω 추가";
      fixAction = () => {
        circuit.resistor = 470;
        syncSegmented("resistor", 470);
        playTone("on");
        renderCircuit();
      };
    } else {
      const iA = Math.max(0, (circuit.voltage - vDropLed) / circuit.resistor);
      currentMa = iA * 1000;
      powerW = iA * iA * circuit.resistor;
      brightness = Math.min(100, Math.round((currentMa / 20) * 100));
      state = "ok";
      pillText = "운전 중";
      title = "회로가 정상 동작합니다.";
      reason = `현재 ${currentMa.toFixed(1)} mA가 안정적으로 흐르며, LED가 적정 밝기(${brightness}%)로 점등되었습니다.`;
    }

    // Update Pill & Status Strip
    wbEls.pill.dataset.state = state;
    wbEls.pill.textContent = pillText;
    wbEls.strip.dataset.state = state;
    wbEls.icon.innerHTML = STATUS_ICONS[state];
    wbEls.title.textContent = title;
    wbEls.reason.textContent = reason;

    if (fixLabel && fixAction) {
      wbEls.fixBtn.hidden = false;
      wbEls.fixBtn.textContent = fixLabel;
      wbEls.fixBtn.className = state === "danger" ? "btn btn-danger btn-sm" : "btn btn-primary btn-sm";
      wbEls.fixBtn.onclick = fixAction;
    } else {
      wbEls.fixBtn.hidden = true;
      wbEls.fixBtn.onclick = null;
    }

    // Update Readouts
    wbEls.rdV.textContent = displayV.toFixed(2);
    if (currentMa >= 1000) {
      wbEls.rdI.textContent = (currentMa / 1000).toFixed(2);
      wbEls.rdIUnit.textContent = "A";
    } else if (currentMa >= 100) {
      wbEls.rdI.textContent = Math.round(currentMa).toString();
      wbEls.rdIUnit.textContent = "mA";
    } else {
      wbEls.rdI.textContent = currentMa.toFixed(1);
      wbEls.rdIUnit.textContent = "mA";
    }
    wbEls.rdI.dataset.state = state === "danger" ? "danger" : state === "warn" ? "warn" : "";
    wbEls.rdB.textContent = String(brightness);
    wbEls.rdP.textContent = powerW.toFixed(2);
    wbEls.rdP.dataset.state = powerW > 0.25 ? "danger" : "";

    // Update LED & Current Flow Animation
    const isFlowing = circuit.powered && circuit.sw === "on" && circuit.short === "no" && currentMa > 0;
    wbEls.flowPath.setAttribute("opacity", isFlowing ? "1" : "0");
    if (isFlowing) {
      const speedSec = Math.max(0.45, Math.min(3.5, 22 / Math.max(currentMa, 1)));
      wbEls.flowPath.style.setProperty("--flow-speed", `${speedSec.toFixed(2)}s`);
    }

    if (state === "danger" && circuit.resistor === 0) {
      wbEls.ledBody.setAttribute("fill", "#5E6672");
      wbEls.ledGlow.setAttribute("opacity", "0");
    } else {
      wbEls.ledBody.setAttribute("fill", "#EF4444");
      wbEls.ledGlow.setAttribute("opacity", isFlowing ? String(Math.max(0.12, (brightness / 100) * 0.48)) : "0");
    }
  }

  document.getElementById("wb-pb1").addEventListener("click", () => {
    circuit.powered = true;
    playTone(circuit.short === "yes" || circuit.resistor === 0 ? "danger" : "on");
    renderCircuit();
  });

  document.getElementById("wb-pb2").addEventListener("click", () => {
    circuit.powered = false;
    playTone("off");
    renderCircuit();
  });

  document.getElementById("wb-reset").addEventListener("click", () => {
    circuit.powered = true;
    circuit.voltage = 9;
    circuit.resistor = 470;
    circuit.sw = "on";
    circuit.short = "no";
    syncSegmented("voltage", 9);
    syncSegmented("resistor", 470);
    syncSegmented("sw", "on");
    syncSegmented("short", "no");
    playTone("click");
    renderCircuit();
  });

  document.querySelectorAll("[data-cond]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cond = btn.dataset.cond;
      const val = btn.dataset.val;
      if (cond === "voltage" || cond === "resistor") {
        circuit[cond] = Number(val);
      } else {
        circuit[cond] = val;
      }
      syncSegmented(cond, val);
      playTone(cond === "short" && val === "yes" ? "danger" : "click");
      renderCircuit();
    });
  });

  renderCircuit();

  /* ------------------------------------------------------------------------
   * 5. Section 01: Responsive Logo Preview Switcher
   * ------------------------------------------------------------------------ */
  const LOGO_VIEWS = {
    full: {
      desc: "Full Lockup (Volume. 1), 데스크톱 헤더, 표지, 문서 상단 기본 적용",
      svg: `<svg width="360" height="72" viewBox="0 0 360 72" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Volume. 1 풀 로고">
        <rect x="2" y="2" width="356" height="68" rx="6" fill="#FFFFFF" stroke="#111315" stroke-width="2.5"/>
        <path d="M26 20L39 52L52 20" stroke="#111315" stroke-width="4.5" stroke-linecap="square"/>
        <text x="60" y="48" fill="#111315" font-family="JetBrains Mono, monospace" font-size="36" font-weight="700" letter-spacing="-1">olume</text>
        <circle cx="206" cy="42" r="11" fill="#F7F249" stroke="#111315" stroke-width="3"/>
        <line x1="217" y1="42" x2="250" y2="42" stroke="#111315" stroke-width="2.5"/>
        <rect x="250" y="14" width="90" height="44" rx="4" fill="#111315"/>
        <text x="295" y="46" text-anchor="middle" fill="#F7F249" font-family="JetBrains Mono, monospace" font-size="30" font-weight="700">01</text>
      </svg>`,
    },
    compact: {
      desc: "Compact Mark (vol.1), 모바일 헤더, 스크롤 축소, 도면 타이틀 블록 적용",
      svg: `<svg width="208" height="72" viewBox="0 0 208 72" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="vol.1 축약 로고">
        <rect x="2" y="2" width="204" height="68" rx="6" fill="#111315" stroke="#111315" stroke-width="2.5"/>
        <text x="28" y="49" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="36" font-weight="700">vol</text>
        <circle cx="122" cy="42" r="10" fill="#F7F249"/>
        <text x="144" y="49" fill="#F7F249" font-family="JetBrains Mono, monospace" font-size="36" font-weight="700">1</text>
      </svg>`,
    },
    micro: {
      desc: "Micro / Favicon (v.1), 브라우저 파비콘(16~32px), 회로도 스탬프 적용",
      svg: `<svg width="88" height="88" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="v.1 파비콘 로고">
        <rect x="3" y="3" width="82" height="82" rx="8" fill="#111315" stroke="#111315" stroke-width="2"/>
        <path d="M22 24V64H64" stroke="#5E6672" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="22" cy="64" r="7" fill="#F7F249"/>
        <text x="51" y="54" text-anchor="middle" fill="#F7F249" font-family="JetBrains Mono, monospace" font-size="34" font-weight="700">1</text>
      </svg>`,
    },
  };

  const logoStage = document.getElementById("logo-preview-stage");
  const logoDesc = document.getElementById("logo-mode-desc");

  function setLogoMode(mode) {
    const view = LOGO_VIEWS[mode];
    if (!view || !logoStage) return;
    logoStage.innerHTML = view.svg;
    logoDesc.textContent = view.desc;
    document.querySelectorAll("[data-logo-mode]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.logoMode === mode));
    });
  }

  document.querySelectorAll("[data-logo-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTone("click");
      setLogoMode(btn.dataset.logoMode);
    });
  });
  setLogoMode("full");

  /* ------------------------------------------------------------------------
   * 6. Section 02: Dynamic Interactive Swatches & KEC Wires
   * ------------------------------------------------------------------------ */
  function makeSwatch(item) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-btn";
    btn.innerHTML = `
      <span class="swatch-chip" style="background-color: ${item.hex}; color: ${item.fg};">${item.hex}</span>
      <span class="swatch-info">
        <span class="swatch-name">${item.name}</span>
        <span class="swatch-token">${item.token}</span>
        <span class="swatch-role">${item.role}</span>
      </span>
    `;
    btn.addEventListener("click", () => {
      playTone("click");
      copyText(`${item.token}: ${item.hex};`);
    });
    return btn;
  }

  const lemonSwatches = [
    { name: "Hover", token: "--color-accent-hover", hex: "#EBE52D", fg: "#111214", role: "CTA 호버 (13.99:1)" },
    { name: "Strong", token: "--color-accent-strong", hex: "#DBD416", fg: "#111214", role: "CTA 눌림 (11.92:1)" },
    { name: "Soft Wash", token: "--color-accent-soft", hex: "#FCF9C4", fg: "#111214", role: "선택 셀 (17.28:1)" },
    { name: "Border", token: "--color-accent-border", hex: "#C9C10D", fg: "#111214", role: "배지 외곽선" },
    { name: "Lemon Ink", token: "--color-accent-ink", hex: "#5C5600", fg: "#FFFFFF", role: "흰면 글자 (7.54:1)" },
  ];
  const lemonContainer = document.getElementById("lemon-swatches");
  lemonSwatches.forEach((s) => lemonContainer.appendChild(makeSwatch(s)));

  const neutralSwatches = [
    { name: "Ground White", token: "--color-ground", hex: "#FFFFFF", fg: "#111110", role: "섹션 순백 바탕 + 래스터 톤" },
    { name: "Mono Light", token: "--color-light", hex: "#F4F4F2", fg: "#111110", role: "보조 함몰 면, 도면 바탕" },
    { name: "Hairline 15%", token: "--color-hairline", hex: "#11111026", fg: "#111110", role: "단일 잉크 15% 선" },
    { name: "Border 35%", token: "--color-border", hex: "#11111059", fg: "#111110", role: "단일 잉크 35% 보더" },
    { name: "Soft Ink 55%", token: "--color-ink-soft", hex: "#1111108C", fg: "#FFFFFF", role: "단일 잉크 55% 보조" },
    { name: "Raster 10%", token: "--raster-tone", hex: "#1111101A", fg: "#111110", role: "4x4px 1px 미세 배경 톤" },
    { name: "Carbon Ink", token: "--color-ink", hex: "#111110", fg: "#FFFFFF", role: "마스터 잉크 18.89:1" },
    { name: "Body Ink", token: "--color-ink-2", hex: "#3A3A38", fg: "#FFFFFF", role: "본문 그라파이트 11.35:1" },
    { name: "Quiet Ink", token: "--color-ink-3", hex: "#656561", fg: "#FFFFFF", role: "메타 라벨 5.81:1" },
    { name: "Disabled", token: "--color-ink-disabled", hex: "#9C9C96", fg: "#FFFFFF", role: "비활성 텍스트" },
    { name: "Closer Dark", token: ".dark-closer", hex: "#111110", fg: "#F7F249", role: "하단 반전 클로저" },
  ];
  const neutralContainer = document.getElementById("neutral-swatches");
  neutralSwatches.forEach((s) => neutralContainer.appendChild(makeSwatch(s)));

  const statusSwatches = [
    { name: "Success", token: "--color-ok", hex: "#66CC66", fg: "#111214", role: "회로 완성 (9.28:1)" },
    { name: "Warning", token: "--color-warn", hex: "#FF9933", fg: "#111214", role: "개방 및 주의 (8.80:1)" },
    { name: "Danger", token: "--color-danger", hex: "#FF3333", fg: "#111214", role: "합선 및 소손 (5.15:1)" },
    { name: "Info", token: "--color-info", hex: "#111214", fg: "#FFFFFF", role: "전원 차단 (17.05:1)" },
    { name: "Current Flow", token: "--color-flow", hex: "#FFCC33", fg: "#111214", role: "전류 입자 (H 45°)" },
    { name: "Fault Wire", token: "--color-wire-fault", hex: "#FF33CC", fg: "#111214", role: "합선 형광 점멸 (5.89:1)" },
  ];
  const statusContainer = document.getElementById("status-swatches");
  statusSwatches.forEach((s) => statusContainer.appendChild(makeSwatch(s)));

  // Copy button on Warm Lemon hero card
  document.querySelectorAll("[data-copy]").forEach((el) => {
    el.addEventListener("click", () => {
      playTone("click");
      copyText(el.dataset.copy);
    });
  });

  // KEC 121.2 10-wire standard
  const kecWires = [
    { label: "AC L1", token: "kec-l1", hex: "#8B4513", h: 6, desc: "갈색, 주회로 4.2px" },
    { label: "AC L2", token: "kec-l2", hex: "#1E293B", h: 6, desc: "흑색, 주회로 4.2px" },
    { label: "AC L3", token: "kec-l3", hex: "#94A3B8", h: 6, desc: "회색, 주회로 4.2px" },
    { label: "Neutral N", token: "kec-n", hex: "#2563EB", h: 6, desc: "청색, 중성선 4.2px" },
    { label: "DC +", token: "kec-dc-plus", hex: "#EF4444", h: 3, desc: "적색, 직류 + 2.2px" },
    { label: "DC -", token: "kec-dc-minus", hex: "#1E293B", h: 3, desc: "흑색, 직류 - 2.2px" },
    { label: "PE (접지)", token: "kec-pe", hex: "#16A34A", h: 6, desc: "녹+황 줄무늬 3.0px", pe: true },
    { label: "FE (기능)", token: "kec-fe", hex: "#EC4899", h: 3, desc: "분홍, 기능접지 2.2px" },
    { label: "Control", token: "kec-control", hex: "#EAB308", h: 3, desc: "황색, 제어선 2.2px" },
    { label: "Signal", token: "kec-signal", hex: "#10B981", h: 3, desc: "녹색, 보조신호 2.2px" },
  ];
  const kecContainer = document.getElementById("kec-wires-grid");
  kecWires.forEach((w) => {
    const card = document.createElement("div");
    card.className = "kec-item";
    const lineHtml = w.pe
      ? `<div class="kec-wire-line kec-pe-stripe"></div>`
      : `<div class="kec-wire-line" style="height: ${w.h}px; background-color: ${w.hex};"></div>`;
    card.innerHTML = `
      <div class="kec-wire-bar">
        <span class="terminal-dot"></span>
        ${lineHtml}
        <span class="terminal-dot"></span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 2px;">
        <strong>${w.label}</strong>
        <span style="font-family: var(--font-mono); font-size: 12px; font-weight: 700;">${w.hex}</span>
      </div>
      <div style="font-size: 11px; color: var(--color-ink-3);">${w.desc}</div>
    `;
    kecContainer.appendChild(card);
  });

  /* ------------------------------------------------------------------------
   * 7. Section 03: Live Tabular-Nums Slider
   * ------------------------------------------------------------------------ */
  const vSlider = document.getElementById("type-voltage-slider");
  const simV = document.getElementById("type-sim-v");
  const simI = document.getElementById("type-sim-i");
  const simP = document.getElementById("type-sim-p");
  if (vSlider) {
    vSlider.addEventListener("input", () => {
      const v = Number(vSlider.value) / 10;
      const iA = Math.max(0, (v - 2.0) / 470);
      simV.textContent = v.toFixed(2);
      simI.textContent = (iA * 1000).toFixed(1);
      simP.textContent = (iA * iA * 470).toFixed(2);
    });
  }

  /* ------------------------------------------------------------------------
   * 8. Section 04: Interactive Wired Stepper
   * ------------------------------------------------------------------------ */
  const STEP_DATA = [
    {
      code: "STAGE 01 / ENERGIZED",
      title: "전기 기초 원리를 학습합니다.",
      desc: "전압(미는 힘), 전류(흐르는 양), 저항(막는 정도)의 기본 관계를 명확한 정의와 실제 계산 수치로 익힙니다.",
    },
    {
      code: "STAGE 02 / ENERGIZED",
      title: "2D 회로 실습을 진행합니다.",
      desc: "직각 배선과 KEC 규격 색상을 사용해 손전등 회로를 직접 연결하고, 합선이나 과전류 상황을 안전하게 실험할 수 있습니다.",
    },
    {
      code: "STAGE 03 / ENERGIZED",
      title: "3D 출력 트레이에 실물 부품을 배치합니다.",
      desc: "2D에서 검증한 회로를 실제 3D 트레이 슬롯에 배치하고, 필요 시 3D 프린터용 STL 도면으로 내려받을 수 있습니다.",
    },
    {
      code: "STAGE 04 / ENERGIZED",
      title: "VR 실험실 및 기능사 실기로 확장합니다.",
      desc: "2D와 동일한 3D 부품 모델, 조명, 규격으로 VR 환경에서 전기기능사 실기 01~18번 과제를 연속 훈련할 수 있습니다.",
    },
  ];

  let activeStep = 1;
  const stepBtns = Array.from(document.querySelectorAll(".step-node-btn"));
  const stepperCode = document.getElementById("stepper-code");
  const stepperTitle = document.getElementById("stepper-title");
  const stepperDesc = document.getElementById("stepper-desc");

  function renderStepper(idx) {
    activeStep = idx;
    stepBtns.forEach((btn, i) => {
      const st = i < idx ? "done" : i === idx ? "active" : "open";
      btn.dataset.stepState = st;
      btn.setAttribute("aria-selected", String(i === idx));
    });
    const d = STEP_DATA[idx];
    stepperCode.textContent = d.code;
    stepperTitle.textContent = d.title;
    stepperDesc.textContent = d.desc;
  }

  stepBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      playTone("click");
      renderStepper(Number(btn.dataset.step));
    });
  });

  document.getElementById("stepper-next-btn").addEventListener("click", () => {
    playTone("press");
    renderStepper((activeStep + 1) % STEP_DATA.length);
  });

  /* ------------------------------------------------------------------------
   * 9. Section 05: Demo Toggle & Zoom Segmented
   * ------------------------------------------------------------------------ */
  const demoToggle = document.getElementById("demo-toggle");
  const demoToggleLabel = document.getElementById("demo-toggle-label");
  if (demoToggle) {
    demoToggle.addEventListener("click", () => {
      const next = demoToggle.getAttribute("aria-checked") !== "true";
      demoToggle.setAttribute("aria-checked", String(next));
      demoToggleLabel.textContent = next ? "KEC 규격 전선 활성" : "단색 레거시 전선 모드";
      playTone("click");
    });
  }

  document.querySelectorAll("[data-zoom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-zoom]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      playTone("click");
      showToast(`도면 확대 배율: ${btn.dataset.zoom}%`);
    });
  });

  /* ------------------------------------------------------------------------
   * 10. Section 07: 3-Layer CSS Token Inspector
   * ------------------------------------------------------------------------ */
  const TOKEN_SNIPPETS = {
    primitive: `:root {
  /* Layer 1: Koval Single-Ink Monotone Primitives */
  --raw-ground-white: #ffffff;
  --raw-ground-light: #f4f4f2;
  --raw-ground-sunken: #ecece8;
  --raw-ink-primary: #111110;
  --raw-ink-body: #3a3a38;
  --raw-ink-quiet: #656561;

  /* Single-Ink Alpha Hierarchy (15% / 35% / 55%) */
  --raw-ink-alpha-15: #11111026;
  --raw-ink-alpha-35: #11111059;
  --raw-ink-alpha-55: #1111108c;

  /* Warm Lemon Point Color (#F7F249FF) */
  --raw-lemon-100: #fcf9c4;
  --raw-lemon-400: #f7f249;
  --raw-lemon-900: #5c5600;
}`,
    semantic: `@theme static {
  /* Layer 2: Semantic Tokens (Koval White Ground + Micro Raster Tone) */
  --color-ground: var(--raw-ground-white);   /* #FFFFFF 섹션 기본 바탕 */
  --color-light: var(--raw-ground-light);    /* #F4F4F2 보조 함몰 면 */
  --color-hairline: var(--raw-ink-alpha-15); /* #111110 15% */
  --color-border: var(--raw-ink-alpha-35);   /* #111110 35% */
  --color-ink: var(--raw-ink-primary);       /* 18.89:1 AAA */
  --color-accent: var(--raw-lemon-400);      /* #F7F249 */
  --color-on-accent: var(--raw-ink-primary); /* 15.97:1 AAA */
  --raster-tone: url("data:image/svg+xml,..."); /* 4x4px 1px #111110 10% */
}

.dark-closer {
  --color-ground: #111110;
  --color-ink: #ffffff;
  --color-hairline: #f4f4f233;
  --color-border: #ffffff59;
}`,
    component: `:root {
  /* Layer 3: 5-Level Gestalt Grouping (L0 < L1 < L2 < L3 < L4) */
  --group-atom: 8px;       /* L0 내부 결합 */
  --group-sibling: 12px;   /* L1 형제 묶음 */
  --group-sibling-lg: 16px;/* L1 그룹 내 결합 */
  --group-pair-tight: 20px;/* L2 연관 시리즈 */
  --group-pair: 24px;      /* L2 바디+CTA, 대조 시트 */
  --group-block: 48px;     /* L3 이질 그룹 분리 */
  --group-block-lg: 56px;  /* L3 설명->콘텐츠 분리 */

  --gap-head-body: clamp(56px, 5.5vw, 84px);        /* L4 섹션 타이틀 */
  --gap-head-body-hero: clamp(64px, 7.5vw, 112px);  /* L4 히어로 타이틀 */
  --wire-zone-h: clamp(84px, 8.5vw, 128px);
}`,
  };

  let currentTokenTab = "primitive";
  const tokenCodeView = document.getElementById("token-code-view");

  function setTokenTab(tab) {
    currentTokenTab = tab;
    tokenCodeView.textContent = TOKEN_SNIPPETS[tab];
    document.querySelectorAll("[data-token-tab]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.tokenTab === tab));
    });
  }

  document.querySelectorAll("[data-token-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTone("click");
      setTokenTab(btn.dataset.tokenTab);
    });
  });

  document.getElementById("btn-copy-tokens").addEventListener("click", () => {
    playTone("click");
    copyText(TOKEN_SNIPPETS[currentTokenTab]);
  });

  const btnCopyAll = document.getElementById("btn-copy-all-tokens");
  if (btnCopyAll) {
    btnCopyAll.addEventListener("click", () => {
      playTone("click");
      copyText(`${TOKEN_SNIPPETS.primitive}\n\n${TOKEN_SNIPPETS.semantic}\n\n${TOKEN_SNIPPETS.component}`);
    });
  }

  setTokenTab("primitive");
})();
