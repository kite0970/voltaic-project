/**
 * VOLTAIC - Main Application Controller
 * Handles Navigation, 2D Circuit Visuals, Interactive Modals, Free Create & My Work
 */
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initHeroCircuit();
  renderCircuitLearnCards();
  renderComponents();
  initFreeCreateSection();
  renderMyWorkSection();
  initModals();
  handleUrlDeepLink();

  // 2D CIRCUIT LAB 진입 기능
  initLabEntry();
});

function initLabEntry() {
  const labView = document.getElementById('voltaicLabView');
  if (!labView) return;

  document.querySelectorAll('[data-open-lab]').forEach(button => {
    button.addEventListener('click', event => {
      event.preventDefault();
      openCircuitLab();
    });
  });

  document.querySelectorAll('[data-lab-back]').forEach(button => {
    button.addEventListener('click', closeCircuitLab);
  });

  initCircuitWorkbench();
}

function openCircuitLab() {
  const labView = document.getElementById('voltaicLabView');
  if (!labView) return;
  labView.hidden = false;
  document.getElementById('labModeSelect')?.setAttribute('hidden', '');
  document.getElementById('stepLearnView')?.setAttribute('hidden', '');
  document.getElementById('freeCreateView')?.removeAttribute('hidden');
  document.body.classList.add('lab-open');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeCircuitLab() {
  const labView = document.getElementById('voltaicLabView');
  if (!labView) return;
  labView.hidden = true;
  document.body.classList.remove('lab-open');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

let labSelectedComponent = null;
let labPlacedComponents = [];
let labActivePlacedId = null;

function initCircuitWorkbench() {
  const library = document.getElementById('labPowerComponents');
  const board = document.getElementById('labCircuitBoard');
  const breadboard = document.getElementById('labBreadboard');
  if (!library || !board || !breadboard || !window.VOLTAIC_DATA?.components) return;

  const panel = library.closest('.lab-component-panel');
  const categorySections = panel?.querySelectorAll('.lab-component-category');
  categorySections?.forEach((section, index) => {
    if (index > 0) section.remove();
  });
  library.id = 'labComponentLibrary';
  const panelHeading = panel?.querySelector('.lab-panel-heading');
  if (panelHeading) {
    panelHeading.querySelector('h3').textContent = 'COMPONENTS';
    panelHeading.querySelector('span:last-child').id = 'labLibraryCount';
  }
  const search = document.createElement('input');
  search.type = 'search';
  search.id = 'labComponentSearch';
  search.className = 'lab-component-search';
  search.placeholder = '부품 이름 검색';
  search.setAttribute('aria-label', '부품 이름 검색');
  library.before(search);

  const renderLibrary = () => {
    const query = search.value.trim().toLocaleLowerCase('ko');
    const parts = VOLTAIC_DATA.components.filter(part =>
      `${part.nameKo} ${part.nameEn} ${part.category}`.toLocaleLowerCase('ko').includes(query)
    );
    document.getElementById('labLibraryCount').textContent = `${parts.length} PARTS`;
    library.innerHTML = parts.map(part => `
      <button type="button" class="lab-library-item${labSelectedComponent?.id === part.id ? ' selected' : ''}" data-lab-part="${part.id}">
        <span class="lab-library-icon">${part.svgIcon}</span>
        <span class="lab-library-copy"><strong>${part.nameKo}</strong><small>${part.nameEn}</small><em>${part.category}</em></span>
      </button>`).join('');
    library.querySelectorAll('[data-lab-part]').forEach(button => button.addEventListener('click', () => {
      labSelectedComponent = VOLTAIC_DATA.components.find(part => part.id === button.dataset.labPart);
      renderLibrary();
      document.getElementById('labSelectedInfo').hidden = false;
      document.getElementById('labSelectedName').textContent = labSelectedComponent.nameKo;
      document.getElementById('labSelectedDescription').textContent = `${labSelectedComponent.nameEn} · ${labSelectedComponent.category} · ${labSelectedComponent.summary}`;
      setLabMessage(`${labSelectedComponent.nameKo} 선택됨 · 작업판의 위치를 클릭해 배치하세요.`);
    }));
  };
  search.addEventListener('input', renderLibrary);
  renderLibrary();

  const makeHoles = (container, rows, columns) => {
    container.innerHTML = '';
    for (let row = 0; row < rows; row += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'lab-hole-row';
      for (let col = 0; col < columns; col += 1) {
        const hole = document.createElement('i');
        hole.className = 'lab-hole';
        rowEl.append(hole);
      }
      container.append(rowEl);
    }
  };
  makeHoles(document.getElementById('labBoardHolesTop'), 5, 30);
  makeHoles(document.getElementById('labBoardHolesBottom'), 5, 30);

  const saved = JSON.parse(localStorage.getItem('voltaic_lab_draft') || '[]');
  labPlacedComponents = Array.isArray(saved) ? saved : [];
  renderPlacedComponents();

  board.addEventListener('click', event => {
    if (!labSelectedComponent || !event.target.closest('#labBreadboard') || event.target.closest('.lab-component-token')) return;
    const rect = board.getBoundingClientRect();
    const layerRect = document.getElementById('labComponentsLayer').getBoundingClientRect();
    const x = Math.max(4, Math.min(rect.width - 116, event.clientX - layerRect.left - 42));
    const y = Math.max(4, Math.min(rect.height - 110, event.clientY - layerRect.top - 24));
    labPlacedComponents.push({
      instanceId: `${labSelectedComponent.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      componentId: labSelectedComponent.id, x, y, rotation: 0
    });
    labActivePlacedId = labPlacedComponents.at(-1).instanceId;
    renderPlacedComponents();
    updateLabCounts();
  });

  document.getElementById('labResetBtn')?.addEventListener('click', () => {
    labPlacedComponents = [];
    labSelectedComponent = null;
    labActivePlacedId = null;
    localStorage.removeItem('voltaic_lab_draft');
    document.getElementById('labSelectedInfo').hidden = true;
    renderPlacedComponents();
    renderLibrary();
    updateLabCounts();
    setLabMessage('작업판을 초기화했습니다.');
  });
  document.getElementById('labDeleteBtn')?.addEventListener('click', () => {
    labPlacedComponents = labPlacedComponents.filter(item => item.instanceId !== labActivePlacedId);
    labActivePlacedId = null;
    renderPlacedComponents();
    updateLabCounts();
  });
  document.getElementById('labRotateBtn')?.addEventListener('click', () => {
    const part = labPlacedComponents.find(item => item.instanceId === labActivePlacedId);
    if (part) { part.rotation = (part.rotation + 90) % 360; renderPlacedComponents(); }
  });
  document.getElementById('labUndoBtn')?.addEventListener('click', () => {
    labPlacedComponents.pop();
    labActivePlacedId = null;
    renderPlacedComponents();
    updateLabCounts();
  });
  document.getElementById('labRunBtn')?.addEventListener('click', () => {
    document.getElementById('labCircuitStatus').textContent = 'READY';
    setLabMessage('부품 배치 화면입니다. 회로 실행 및 시뮬레이션은 다음 단계에서 추가됩니다.');
  });
  document.getElementById('labStopBtn')?.addEventListener('click', () => setLabMessage('작업이 정지되었습니다.'));
  document.getElementById('labSaveBtn')?.addEventListener('click', () => {
    localStorage.setItem('voltaic_lab_draft', JSON.stringify(labPlacedComponents));
    setLabMessage('현재 작업을 이 브라우저에 저장했습니다.');
  });
  updateLabCounts();
}

function renderPlacedComponents() {
  const layer = document.getElementById('labComponentsLayer');
  if (!layer) return;
  layer.innerHTML = labPlacedComponents.map(item => {
    const part = VOLTAIC_DATA.components.find(component => component.id === item.componentId);
    if (!part) return '';
    return `<button type="button" class="lab-component-token${labActivePlacedId === item.instanceId ? ' selected' : ''}" data-instance="${item.instanceId}" style="left:${item.x}px;top:${item.y}px;transform:rotate(${item.rotation}deg)" title="${part.nameKo}">
      <span>${part.svgIcon}</span><small>${part.nameKo}</small></button>`;
  }).join('');
  layer.querySelectorAll('[data-instance]').forEach(token => token.addEventListener('click', event => {
    event.stopPropagation();
    labActivePlacedId = token.dataset.instance;
    renderPlacedComponents();
    const item = labPlacedComponents.find(part => part.instanceId === labActivePlacedId);
    const component = VOLTAIC_DATA.components.find(part => part.id === item.componentId);
    document.getElementById('labSelectedInfo').hidden = false;
    document.getElementById('labSelectedName').textContent = component.nameKo;
    document.getElementById('labSelectedDescription').textContent = component.summary;
  }));
  document.getElementById('labCanvasEmpty').hidden = labPlacedComponents.length > 0;
}

function updateLabCounts() {
  const count = document.getElementById('labPartCount');
  if (count) count.textContent = `부품 ${labPlacedComponents.length}개`;
}

function setLabMessage(message) {
  const target = document.getElementById('labSimulationMessage');
  if (target) target.textContent = message;
}

/* ========================================================================== 
   1. NAVIGATION & SCROLL CONTROLLER
   ========================================================================== */
function initNavigation() {
  const header = document.querySelector('.site-header');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');
  const mobileToggle = document.querySelector('.mobile-nav-toggle');
  const navMenu = document.querySelector('.nav-menu');

  // Sticky Header Effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // ScrollSpy Active Link Tracking
    let currentSectionId = '';
    const scrollPos = window.scrollY + 120;

    sections.forEach(sec => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentSectionId = sec.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
    });
  });

  // Mobile Menu Toggle
  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = navMenu.style.display === 'flex';
      navMenu.style.display = isOpen ? 'none' : 'flex';
      if (!isOpen) {
        navMenu.style.position = 'absolute';
        navMenu.style.top = '100%';
        navMenu.style.left = '0';
        navMenu.style.right = '0';
        navMenu.style.background = '#FFFFFF';
        navMenu.style.flexDirection = 'column';
        navMenu.style.padding = '20px';
        navMenu.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)';
        navMenu.style.borderBottom = '1px solid var(--border-subtle)';
      }
    });

    // Close mobile menu on link click
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
          navMenu.style.display = 'none';
        }
      });
    });
  }
}

/* ==========================================================================
   2. HERO INTERACTIVE 2D CIRCUIT
   ========================================================================== */
let isHeroCircuitClosed = true;

function initHeroCircuit() {
  const toggleBtn = document.getElementById('heroCircuitToggleBtn');
  const container = document.getElementById('heroCanvasContainer');

  renderHeroCircuitSvg();

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      isHeroCircuitClosed = !isHeroCircuitClosed;
      renderHeroCircuitSvg();
    });
  }
}

function renderHeroCircuitSvg() {
  const container = document.getElementById('heroCanvasContainer');
  const statusDot = document.getElementById('heroStatusDot');
  const statusText = document.getElementById('heroStatusText');
  const telemetry = document.getElementById('heroTelemetry');
  const toggleBtn = document.getElementById('heroCircuitToggleBtn');

  if (!container) return;

  const aquaColor = '#99D5C9';
  const grapeColor = '#645E9D';
  const darkAmethyst = '#392B58';
  const pacificBlue = '#6C969D';
  const wireStroke = isHeroCircuitClosed ? darkAmethyst : '#A5B5B8';
  const wireAquaFlow = isHeroCircuitClosed ? aquaColor : 'transparent';
  const ledGlowOpacity = isHeroCircuitClosed ? '1' : '0.1';
  const ledBodyFill = isHeroCircuitClosed ? aquaColor : '#E0E8E9';

  // Update Status Text & Badges
  if (statusDot) {
    statusDot.className = `status-dot ${isHeroCircuitClosed ? 'active' : ''}`;
  }
  if (statusText) {
    statusText.textContent = isHeroCircuitClosed ? 'CLOSED LOOP (통전 상태)' : 'OPEN LOOP (단선 상태)';
  }
  if (telemetry) {
    telemetry.textContent = isHeroCircuitClosed 
      ? 'V: 3.0V DC | I: 15.2mA | R: 220Ω (정상 점등)' 
      : 'V: 0.0V DC | I: 0.0mA | R: ∞ (차단됨)';
  }
  if (toggleBtn) {
    toggleBtn.innerHTML = isHeroCircuitClosed 
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg> 스위치 열기 (OFF)` 
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg> 스위치 닫기 (ON)`;
  }

  // Switch lever SVG coordinates
  const switchLeverX2 = isHeroCircuitClosed ? '228' : '224';
  const switchLeverY2 = isHeroCircuitClosed ? '80' : '62';

  const svgHtml = `
    <svg viewBox="0 0 520 280" width="100%" height="100%" class="hero-live-svg" style="cursor: pointer;" onclick="toggleHeroCircuitFromSvg()">
      <defs>
        <!-- Subtle Grid Pattern -->
        <pattern id="hero-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
        </pattern>
        <!-- Pulse Animation on Wire -->
        <style>
          @keyframes dashMove {
            to { stroke-dashoffset: -40; }
          }
          .current-pulse-wire {
            stroke-dasharray: 8 6;
            animation: dashMove 1.2s linear infinite;
          }
        </style>
      </defs>
      
      <rect width="520" height="280" fill="#FAFDFD" rx="10"/>
      <rect width="520" height="280" fill="url(#hero-grid)" rx="10"/>

      <!-- Breadboard / Loop Wire Traces -->
      <!-- Battery (+) to Switch -->
      <path d="M 115 80 L 190 80" fill="none" stroke="${wireStroke}" stroke-width="3" stroke-linecap="round"/>
      <!-- Switch to Resistor -->
      <path d="M 230 80 L 290 80" fill="none" stroke="${wireStroke}" stroke-width="3" stroke-linecap="round"/>
      <!-- Resistor to LED Anode (+) -->
      <path d="M 370 80 L 420 80 L 420 120" fill="none" stroke="${wireStroke}" stroke-width="3" stroke-linecap="round"/>
      <!-- LED Cathode (-) Return Trace to Battery (-) -->
      <path d="M 420 190 L 420 225 L 85 225 L 85 155" fill="none" stroke="${pacificBlue}" stroke-width="3" stroke-linecap="round"/>

      ${isHeroCircuitClosed ? `
        <!-- Flowing Current Pulse Highlight -->
        <path d="M 115 80 L 190 80 L 230 80 L 290 80 L 370 80 L 420 80 L 420 120" 
              fill="none" stroke="${aquaColor}" stroke-width="2.5" class="current-pulse-wire"/>
        <path d="M 420 190 L 420 225 L 85 225 L 85 155" 
              fill="none" stroke="${aquaColor}" stroke-width="2.5" class="current-pulse-wire"/>
      ` : ''}

      <!-- COMPONENT 1: 3V Coin Battery Cell -->
      <g transform="translate(60, 90)">
        <circle cx="25" cy="25" r="28" fill="#FFFFFF" stroke="${darkAmethyst}" stroke-width="2.5"/>
        <circle cx="25" cy="25" r="23" fill="#F8FAFA" stroke="${pacificBlue}" stroke-width="1.5"/>
        <text x="25" y="22" fill="${darkAmethyst}" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">CR2032</text>
        <text x="25" y="34" fill="${grapeColor}" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="bold" text-anchor="middle">3V DC</text>
        <circle cx="25" cy="-8" r="4" fill="${aquaColor}" stroke="${darkAmethyst}" stroke-width="1.5"/>
        <text x="25" y="-6" fill="${darkAmethyst}" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <text x="25" y="66" fill="${pacificBlue}" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="bold" text-anchor="middle">전원 (배터리)</text>
      </g>

      <!-- COMPONENT 2: Toggle / Knife Switch -->
      <g transform="translate(190, 65)">
        <circle cx="0" cy="15" r="4.5" fill="${darkAmethyst}"/>
        <circle cx="40" cy="15" r="4.5" fill="${darkAmethyst}"/>
        <!-- Moving Lever -->
        <line x1="0" y1="15" x2="${switchLeverX2 - 190}" y2="${switchLeverY2 - 65}" stroke="${grapeColor}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${switchLeverX2 - 190}" cy="${switchLeverY2 - 65}" r="3" fill="${aquaColor}"/>
        <text x="20" y="-8" fill="${darkAmethyst}" font-family="'Noto Sans KR', sans-serif" font-size="9" font-weight="700" text-anchor="middle">스위치 (클릭)</text>
        <text x="20" y="38" fill="${isHeroCircuitClosed ? aquaColor : pacificBlue}" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="bold" text-anchor="middle">
          ${isHeroCircuitClosed ? 'CLOSED' : 'OPEN'}
        </text>
      </g>

      <!-- COMPONENT 3: 220Ω Fixed Resistor -->
      <g transform="translate(290, 68)">
        <line x1="-10" y1="12" x2="0" y2="12" stroke="${darkAmethyst}" stroke-width="2.5"/>
        <line x1="80" y1="12" x2="90" y2="12" stroke="${darkAmethyst}" stroke-width="2.5"/>
        <rect x="0" y="0" width="80" height="24" rx="5" fill="#FFFFFF" stroke="${darkAmethyst}" stroke-width="2.2"/>
        <!-- Resistor Color Bands: Red-Red-Brown-Gold (220Ω) -->
        <line x1="16" y1="0" x2="16" y2="24" stroke="#D34B4B" stroke-width="4.5"/>
        <line x1="32" y1="0" x2="32" y2="24" stroke="#D34B4B" stroke-width="4.5"/>
        <line x1="48" y1="0" x2="48" y2="24" stroke="#8A5A36" stroke-width="4.5"/>
        <line x1="64" y1="0" x2="64" y2="24" stroke="#D4AF37" stroke-width="3.5"/>
        <text x="40" y="-10" fill="${darkAmethyst}" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">220Ω 저항</text>
        <text x="40" y="40" fill="${pacificBlue}" font-family="'Noto Sans KR', sans-serif" font-size="8" text-anchor="middle">전류 제한 보호</text>
      </g>

      <!-- COMPONENT 4: 5mm LED with Glow -->
      <g transform="translate(400, 115)">
        <!-- Radiant Glow Effect when ON -->
        <g style="opacity: ${ledGlowOpacity}; transition: opacity 0.3s ease;">
          <circle cx="20" cy="30" r="38" fill="rgba(153, 213, 201, 0.22)"/>
          <circle cx="20" cy="30" r="22" fill="rgba(153, 213, 201, 0.45)"/>
          <path d="M 42 16 L 54 8 M 54 8 L 48 8 M 54 8 L 54 14" stroke="${aquaColor}" stroke-width="2" stroke-linecap="round"/>
          <path d="M 38 0 L 50 -8 M 50 -8 L 44 -8 M 50 -8 L 50 -2" stroke="${aquaColor}" stroke-width="2" stroke-linecap="round"/>
        </g>
        
        <!-- LED Dome -->
        <path d="M 5 44 A 20 20 0 0 1 35 44 Z" fill="${ledBodyFill}" stroke="${darkAmethyst}" stroke-width="2.2"/>
        <rect x="3" y="44" width="34" height="6" rx="2" fill="${grapeColor}" stroke="${darkAmethyst}" stroke-width="1.8"/>
        <!-- Anode and Cathode Pins -->
        <line x1="12" y1="-35" x2="12" y2="44" stroke="${darkAmethyst}" stroke-width="2.5"/>
        <line x1="28" y1="50" x2="28" y2="75" stroke="${pacificBlue}" stroke-width="2.5"/>
        <text x="20" y="70" fill="${darkAmethyst}" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="800" text-anchor="middle">5mm LED</text>
        <text x="20" y="84" fill="${isHeroCircuitClosed ? aquaColor : pacificBlue}" font-family="'Noto Sans KR', sans-serif" font-size="8" font-weight="bold" text-anchor="middle">
          ${isHeroCircuitClosed ? '점등 (ON)' : '소등 (OFF)'}
        </text>
      </g>

      <!-- Technical Wire Flow Indicator Legend -->
      <g transform="translate(20, 248)">
        <text x="0" y="14" fill="${pacificBlue}" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="600">
          ● CLOSED LOOP PROOF: 배터리(+) → 스위치 → 220Ω 저항 → LED → 배터리(-)
        </text>
      </g>
    </svg>
  `;

  container.innerHTML = svgHtml;
}

// Global hook to toggle from SVG click
window.toggleHeroCircuitFromSvg = function() {
  isHeroCircuitClosed = !isHeroCircuitClosed;
  renderHeroCircuitSvg();
};

/* ==========================================================================
   3. SECTION 02: CIRCUIT LEARN CARDS RENDERING
   ========================================================================== */
function renderCircuitLearnCards() {
  const container = document.getElementById('circuitLearnGrid');
  if (!container || !VOLTAIC_DATA.learningLevels) return;

  container.innerHTML = VOLTAIC_DATA.learningLevels.map(level => {
    const isSpecial = level.isHighlight;
    const badgeClass = level.levelId;

    return `
      <div class="circuit-card ${isSpecial ? 'highlight-card' : ''}" id="card-${level.levelId}">
        <!-- 2D Circuit Visual Area -->
        <div class="card-circuit-visual">
          ${level.cardSvg}
        </div>

        <!-- Card Body Content -->
        <div class="card-body">
          <div class="card-header-row">
            <span class="level-badge ${badgeClass}">${level.badge}</span>
            <span style="font-family: var(--font-mono); font-size: 0.74rem; color: ${isSpecial ? '#99D5C9' : 'var(--text-muted)'};">
              ${level.circuitCount ? `${level.circuitCount}개 회로 학습` : '창의적 설계'}
            </span>
          </div>

          <h3 class="card-title">${level.titleKo}</h3>
          <p class="card-summary">${level.summary}</p>

          <!-- Core Concepts Pills -->
          <div class="concept-tag-row">
            ${level.coreConcepts.map(c => `<span class="concept-tag">${c}</span>`).join('')}
          </div>

          <!-- Representative Topics List -->
          <ul class="topics-list">
            ${level.topics.map(t => `
              <li class="topic-item">
                <span class="topic-bullet"></span>
                <span>${t}</span>
              </li>
            `).join('')}
          </ul>

          <!-- Action Button -->
          <button class="card-action-btn" onclick="handleCardAction('${level.levelId}', '${level.representativeCircuitId}')">
            <span>${isSpecial ? '자유 제작 캔버스 열기' : '이 난이도 회로 학습하기'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function handleCardAction(levelId, representativeCircuitId) {
  if (levelId === 'free-create') {
    openCircuitLab();
  } else {
    openCircuitLab();
  }
}

/* ==========================================================================
   4. SECTION 03: COMPONENTS ENCYCLOPEDIA (부품 도감)
   ========================================================================== */
let activeComponentFilter = 'all';

function renderComponents() {
  const container = document.getElementById('componentsGrid');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const allBtn = document.getElementById('filterBtnAll');

  if (!container || !VOLTAIC_DATA.components) return;

  // 전체 개수 동적 업데이트
  if (allBtn) {
    allBtn.textContent = `전체 부품 (${VOLTAIC_DATA.components.length})`;
  }

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeComponentFilter = btn.getAttribute('data-filter') || 'all';
      renderComponentsList();
    });
  });

  renderComponentsList();
}

function renderComponentsList() {
  const container = document.getElementById('componentsGrid');
  if (!container) return;

  const filtered = VOLTAIC_DATA.components.filter(c => {
    if (activeComponentFilter === 'all') return true;
    return c.category.includes(activeComponentFilter);
  });

  container.innerHTML = filtered.map(comp => `
    <div class="component-item-card" onclick="openComponentDetailModal('${comp.id}')">
      <div class="comp-icon-box">
        ${comp.svgIcon}
      </div>
      <span class="comp-category-tag">${comp.category}</span>
      <h4 class="comp-name-ko">${comp.nameKo}</h4>
      <span class="comp-name-en">${comp.nameEn}</span>
      <p class="comp-summary">${comp.summary}</p>
      <div class="comp-card-footer">
        <span>상세 도감 및 역할 보기</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    </div>
  `).join('');
}

/* ==========================================================================
   5. SECTION 04: FREE CREATE GOALS SELECTOR
   ========================================================================== */
let activeGoalIndex = 0;

function initFreeCreateSection() {
  const listContainer = document.getElementById('goalButtonsList');
  if (!listContainer || !VOLTAIC_DATA.freeCreateGoals) return;

  renderGoalButtons();
  updateBlueprintPreview();
}

function renderGoalButtons() {
  const listContainer = document.getElementById('goalButtonsList');
  if (!listContainer) return;

  listContainer.innerHTML = VOLTAIC_DATA.freeCreateGoals.map((goal, idx) => `
    <button class="goal-nav-btn ${idx === activeGoalIndex ? 'active' : ''}" onclick="selectGoal(${idx})">
      <div>
        <div class="goal-btn-text">${goal.title}</div>
        <div class="goal-btn-sub">${goal.category} · ${goal.difficulty}</div>
      </div>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </button>
  `).join('');
}

window.selectGoal = function(idx) {
  activeGoalIndex = idx;
  renderGoalButtons();
  updateBlueprintPreview();
};

function updateBlueprintPreview() {
  const goal = VOLTAIC_DATA.freeCreateGoals[activeGoalIndex];
  const previewContainer = document.getElementById('blueprintPreviewBox');
  if (!goal || !previewContainer) return;

  previewContainer.innerHTML = `
    <div class="blueprint-header">
      <div class="blueprint-header-top">
        <span class="eyebrow-tag" style="margin-bottom: 0;">추천 회로 블루프린트</span>
        <span style="font-family: var(--font-mono); font-size: 0.78rem; font-weight: 700; color: var(--c-dark-amethyst);">
          소요 시간: ${goal.estimatedTime}
        </span>
      </div>
      <h3 class="blueprint-title">${goal.title}</h3>
      <p class="blueprint-desc">${goal.summary}</p>
    </div>

    <div class="blueprint-visual-area">
      ${goal.svgBlueprint}
    </div>

    <div class="blueprint-details">
      <div class="blueprint-spec-grid">
        <div>
          <div class="spec-cell-label">작동 핵심 원리</div>
          <div class="spec-cell-value">${goal.corePrinciple}</div>
        </div>
        <div>
          <div class="spec-cell-label">필요 전자 부품 구성 (${goal.requiredComponents.length}종)</div>
          <div class="req-chips-list">
            ${goal.requiredComponents.map(r => `<span class="req-chip">${r}</span>`).join('')}
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 12px; margin-top: 14px;">
        <button class="btn btn-primary" style="flex: 1;" onclick="openCircuitDetailModal('cds-auto-light')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
          이 회로 제작 가이드 열기
        </button>
        <button class="btn btn-secondary" onclick="saveGoalToMyWork('${goal.title}', '${goal.requiredComponents.length}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          내 작업실에 보관
        </button>
      </div>
    </div>
  `;
}

window.saveGoalToMyWork = function(title, compCount) {
  const newProj = {
    id: 'proj-' + Date.now(),
    title: title,
    category: '자유 제작 FREE CREATE',
    updatedAt: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
    progress: 10,
    status: '기획 등록됨',
    componentsCount: compCount || 4,
    notes: '자유 제작 추천 목표에서 내 작업실로 가져온 프로젝트입니다.'
  };

  const stored = JSON.parse(localStorage.getItem('voltaic_my_work') || '[]');
  stored.unshift(newProj);
  localStorage.setItem('voltaic_my_work', JSON.stringify(stored));

  alert(`[${title}] 회로가 '내 작업실 (MY WORK)'에 성공적으로 등록되었습니다.`);
  renderMyWorkSection();
};

/* ==========================================================================
   6. SECTION 05: MY WORK (내 작업실)
   ========================================================================== */
function renderMyWorkSection() {
  const gridContainer = document.getElementById('myWorkGrid');
  const countBadge = document.getElementById('myWorkTotalCount');
  if (!gridContainer) return;

  let projects = [];
  try {
    const raw = localStorage.getItem('voltaic_my_work');
    if (raw) {
      projects = JSON.parse(raw);
    }
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }

  if (!projects || projects.length === 0) {
    projects = VOLTAIC_DATA.sampleProjects;
    localStorage.setItem('voltaic_my_work', JSON.stringify(projects));
  }

  if (countBadge) {
    countBadge.textContent = `${projects.length}개 보관 중`;
  }

  gridContainer.innerHTML = projects.map(proj => `
    <div class="mywork-card" id="card-${proj.id}">
      <div class="mywork-card-header">
        <span class="level-badge">${proj.category}</span>
        <span class="mywork-status-badge">${proj.status}</span>
      </div>

      <h4 class="mywork-title">${proj.title}</h4>
      <div class="mywork-meta">최근 수정: ${proj.updatedAt} · 부품 ${proj.componentsCount}개 구성</div>

      <div class="mywork-progress-box">
        <div class="progress-label-row">
          <span>진행 완성도</span>
          <span>${proj.progress}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${proj.progress}%;"></div>
        </div>
      </div>

      <p class="mywork-notes">${proj.notes}</p>

      <div class="mywork-actions">
        <button class="btn-mywork-resume" onclick="resumeProject('${proj.title}')">
          다시 작업하기
        </button>
        <button class="btn-mywork-icon" title="BOM 내보내기" onclick="exportBom('${proj.title}')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        </button>
        <button class="btn-mywork-icon" title="삭제" onclick="deleteMyWork('${proj.id}')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
    </div>
  `).join('');
}

window.resumeProject = function(title) {
  openCircuitLab();
};

window.exportBom = function(title) {
  alert(`[${title}] 부품 발주 목록(BOM) 및 회로 명세서가 정상 생성되었습니다.`);
};

window.deleteMyWork = function(id) {
  if (confirm('이 회로 프로젝트를 내 작업실에서 삭제하시겠습니까?')) {
    let projects = JSON.parse(localStorage.getItem('voltaic_my_work') || '[]');
    projects = projects.filter(p => p.id !== id);
    localStorage.setItem('voltaic_my_work', JSON.stringify(projects));
    renderMyWorkSection();
  }
};

/* ==========================================================================
   7. CIRCUIT DETAIL MODAL CONTROLLER (Requirement 6 Layout Spec)
   ========================================================================== */
function initModals() {
  const circuitModal = document.getElementById('circuitDetailModal');
  const compModal = document.getElementById('componentDetailModal');

  // Close when clicking overlay backdrop
  [circuitModal, compModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeModals();
        }
      });
    }
  });

  // Close on ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModals();
    }
  });
}

window.closeModals = function() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
  document.body.style.overflow = '';
  // Reset hash if needed
  if (window.location.hash.startsWith('#circuit/') || window.location.hash.startsWith('#component/')) {
    history.replaceState(null, null, ' ');
  }
};

window.openCircuitDetailModal = function(circuitId) {
  const circuit = VOLTAIC_DATA.circuits.find(c => c.id === circuitId) || VOLTAIC_DATA.circuits[0];
  const modal = document.getElementById('circuitDetailModal');
  if (!modal || !circuit) return;

  // Update URL Hash
  window.location.hash = `circuit/${circuit.id}`;

  // Populate Modal Header
  document.getElementById('modalCircuitBadge').textContent = circuit.levelLabel;
  document.getElementById('modalCircuitBadge').className = `level-badge ${circuit.level}`;
  document.getElementById('modalCircuitName').textContent = circuit.name;

  // 1. Circuit Name & Introduction
  document.getElementById('modalCircuitSummary').textContent = circuit.summary;
  document.getElementById('modalCircuitDuration').textContent = `소요 시간: ${circuit.duration}`;
  document.getElementById('modalCircuitDifficulty').textContent = `난이도: ${circuit.difficulty}`;

  // 2. Completed 2D Vector Schematic
  document.getElementById('modalDiagramContainer').innerHTML = circuit.circuitSvg;

  // 3 & 4. Required Components & Role of each component
  const bomTbody = document.getElementById('modalBomTbody');
  bomTbody.innerHTML = circuit.components.map((comp, idx) => `
    <tr>
      <td style="font-family: var(--font-mono); font-weight: 700; color: var(--c-dark-amethyst);">${idx + 1}</td>
      <td style="font-weight: 700; color: var(--c-dark-amethyst);">${comp.name}</td>
      <td style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--c-pacific-blue);">${comp.spec}</td>
      <td style="font-size: 0.84rem; color: var(--text-secondary);">${comp.role}</td>
      <td style="font-family: var(--font-mono); font-weight: 600;">${comp.qty}</td>
    </tr>
  `).join('');

  // 5. Operating Principle
  document.getElementById('modalOperatingPrinciple').textContent = circuit.operatingPrinciple;

  // 6. Step-by-Step Assembly Guide
  const stepsContainer = document.getElementById('modalAssemblyStepsList');
  stepsContainer.innerHTML = circuit.assemblySteps.map(step => `
    <div class="step-card-item">
      <div class="step-num-badge">${step.step}</div>
      <div>
        <h5 class="step-content-title">${step.title}</h5>
        <p class="step-content-desc">${step.desc}</p>
      </div>
    </div>
  `).join('');

  // 7. Precautions
  const precContainer = document.getElementById('modalPrecautionsList');
  precContainer.innerHTML = circuit.precautions.map(p => `<li>${p}</li>`).join('');

  // Open Modal
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
};

/* ==========================================================================
   8. COMPONENT DETAIL MODAL CONTROLLER
   ========================================================================== */
window.openComponentDetailModal = function(compId) {
  const comp = VOLTAIC_DATA.components.find(c => c.id === compId);
  const modal = document.getElementById('componentDetailModal');
  if (!modal || !comp) return;

  window.location.hash = `component/${comp.id}`;

  document.getElementById('compModalCategory').textContent = comp.category;
  document.getElementById('compModalNameKo').textContent = comp.nameKo;
  document.getElementById('compModalNameEn').textContent = comp.nameEn;
  document.getElementById('compModalIcon').innerHTML = comp.svgIcon;

  document.getElementById('compModalFunction').textContent = comp.function;
  document.getElementById('compModalPurpose').textContent = comp.purpose;
  document.getElementById('compModalRole').textContent = comp.circuitRole;
  document.getElementById('compModalSpecs').textContent = comp.specs;
  document.getElementById('compModalCaution').textContent = comp.caution;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
};

/* ==========================================================================
   9. DEEP LINKING SUPPORT
   ========================================================================== */
function handleUrlDeepLink() {
  const hash = window.location.hash;
  if (!hash) return;

  if (hash.startsWith('#circuit/')) {
    const circuitId = hash.replace('#circuit/', '');
    openCircuitDetailModal(circuitId);
  } else if (hash.startsWith('#component/')) {
    const compId = hash.replace('#component/', '');
    openComponentDetailModal(compId);
  }
}

