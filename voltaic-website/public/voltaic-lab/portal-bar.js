(() => {
  const LOGO_FULL = `<svg class="v1-brand-full" width="166" height="32" viewBox="0 0 166 32" fill="none" role="img" aria-label="Volume. 1"><rect x="1" y="1" width="164" height="30" rx="3" fill="#FFFFFF" stroke="#111315" stroke-width="1.5"/><path d="M12 9L17.5 23L23 9" stroke="#111315" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/><text x="27" y="21.5" fill="#111315" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" letter-spacing="-0.4">olume</text><circle cx="94" cy="18.5" r="5" fill="#F7F249" stroke="#111315" stroke-width="1.8"/><line x1="99" y1="18.5" x2="114" y2="18.5" stroke="#111315" stroke-width="1.5"/><rect x="114" y="6" width="42" height="20" rx="2" fill="#111315"/><text x="135" y="20.5" text-anchor="middle" fill="#F7F249" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">01</text></svg>`;
  const LOGO_COMPACT = `<svg class="v1-brand-compact" width="92" height="32" viewBox="0 0 92 32" fill="none" role="img" aria-label="vol.1"><rect x="1" y="1" width="90" height="30" rx="3" fill="#111315" stroke="#111315" stroke-width="1.5"/><text x="13" y="21" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700">vol</text><circle cx="55" cy="18.5" r="4.5" fill="#F7F249"/><text x="65" y="21" fill="#F7F249" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700">1</text></svg>`;

  function mountPortalBar() {
    if (document.querySelector(".v-portal-bar")) return;
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const isComplete = file === "voltaic-complete.html" || file === "mission.html";
    const isIndex = file === "index.html" || file === "";

    const nav = document.createElement("nav");
    nav.className = "v-portal-bar";
    nav.setAttribute("aria-label", "Volume. 1 통합 사이트 이동");
    nav.innerHTML = `
      <div class="v-portal-inner">
        <span class="v-portal-brand"><span class="v-portal-dot" aria-hidden="true"></span>Volume. 1</span>
        <span class="v-portal-sep" aria-hidden="true"></span>
        <div class="v-portal-links">
          <a class="v-portal-link" href="../" title="Volume. 1 학습·실전 5단계 메인 사이트로 돌아가기"><span class="v-portal-idx">01</span>학습·실전</a>
          <a class="v-portal-link ${isComplete ? "is-active" : ""}" href="./voltaic-complete.html" ${isComplete ? 'aria-current="page"' : ""} title="2D Circuit Lab, 난이도별 21개 미션, 55종 부품 라이브러리"><span class="v-portal-idx">02</span>2D 랩 · 21개 미션</a>
          <a class="v-portal-link ${isIndex ? "is-active" : "is-sub"}" href="./index.html" ${isIndex ? 'aria-current="page"' : ""} title="55종 전자부품 3D 모델 뷰어">3D 부품 뷰어</a>
          <a class="v-portal-link" href="../vr/" title="WebXR 3D/VR 전자회로 실험실"><span class="v-portal-idx">VR</span>VR 실험실</a>
        </div>
      </div>
    `;
    document.body.prepend(nav);
  }

  function unifyBrandLogo() {
    document.querySelectorAll(".topbar a.brand, .mission-header a.brand").forEach((anchor) => {
      anchor.innerHTML = LOGO_FULL + LOGO_COMPACT;
      const aria = anchor.getAttribute("aria-label");
      if (aria && aria.includes("VOLTAIC")) {
        anchor.setAttribute("aria-label", aria.replace(/VOLTAIC/g, "Volume. 1"));
      } else if (!aria) {
        anchor.setAttribute("aria-label", "Volume. 1");
      }
    });
    document.querySelectorAll(".drawing-titleblock b").forEach((el) => {
      if (el.textContent && el.textContent.trim() === "VOLTAIC") {
        el.textContent = "Volume. 1";
      }
    });
  }

  function init() {
    mountPortalBar();
    unifyBrandLogo();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
