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

  document.querySelectorAll('[data-lab-mode]').forEach(button => {
    button.addEventListener('click', () => enterCircuitLabMode(button.dataset.labMode));
  });
  document.querySelectorAll('[data-lab-home]').forEach(button => {
    button.addEventListener('click', showCircuitLabModes);
  });

  initCircuitWorkbench();
  initStepLearn();
}

function openCircuitLab() {
  const labView = document.getElementById('voltaicLabView');
  if (!labView) return;
  labView.hidden = false;
  showCircuitLabModes();
  document.body.classList.add('lab-open');
  window.scrollTo({ top: 0, behavior: 'instant' });
  requestAnimationFrame(() => {
    renderPlacedComponents();
    renderCircuitWires();
    updateLabCounts();
  });
}

function showCircuitLabModes() {
  if (document.getElementById('freeCreateView')?.classList.contains('lab-fullscreen')) toggleLabFullscreen(true);
  document.getElementById('labModeSelect')?.removeAttribute('hidden');
  document.getElementById('stepLearnView')?.setAttribute('hidden', '');
  document.getElementById('freeCreateView')?.setAttribute('hidden', '');
  document.getElementById('freeCreateView')?.classList.remove('lab-step-workspace');
  const missionBack = document.getElementById('labMissionBackToList');
  if (missionBack) missionBack.hidden = true;
  const workspaceTitle = document.getElementById('labWorkspaceModeTitle');
  if (workspaceTitle) workspaceTitle.textContent = 'FREE CREATE / 자유 회로 제작';
  document.body.classList.remove('lab-step-active');
}

function enterCircuitLabMode(mode) {
  document.getElementById('labModeSelect')?.setAttribute('hidden', '');
  const stepView = document.getElementById('stepLearnView');
  const freeView = document.getElementById('freeCreateView');
  if (mode === 'step') {
    stepView?.removeAttribute('hidden');
    freeView?.setAttribute('hidden', '');
    document.body.classList.add('lab-step-active');
    renderStepLearnLevels();
    return;
  }
  stepView?.setAttribute('hidden', '');
  freeView?.removeAttribute('hidden');
  freeView?.classList.remove('lab-step-workspace');
  document.body.classList.remove('lab-step-active');
}

function closeCircuitLab() {
  const labView = document.getElementById('voltaicLabView');
  if (!labView) return;
  if (document.getElementById('freeCreateView')?.classList.contains('lab-fullscreen')) toggleLabFullscreen(true);
  labView.hidden = true;
  stopLabCircuitSimulation();
  document.body.classList.remove('lab-open');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

let labSelectedComponent = null;
let labPlacedComponents = [];
let labActivePlacedId = null;
let labWires = [];
let labWireStart = null;
let labSelectedWireId = null;
let labWireDragging = null;
let labHistory = [];
let labDragging = null;
let labLibraryDrag = null;
let labDragGhost = null;
let labSuppressClick = false;
let labSuppressClickTimer = null;
let labSimulationRunning = false;
let labSimulationResult = null;
let labPoweredComponentIds = new Set();
let labErrorComponentIds = new Set();
let labFlowWireIds = new Set();
let labWireFlowDirections = new Map();
let labBoardDimensions = { width: 970, height: 350 };

function suppressImmediateLabClick() {
  labSuppressClick = true;
  clearTimeout(labSuppressClickTimer);
  labSuppressClickTimer = setTimeout(() => {
    labSuppressClick = false;
    labSuppressClickTimer = null;
  }, 0);
}

function cloneLabWorkspace() {
  return {
    components: JSON.parse(JSON.stringify(labPlacedComponents)),
    wires: JSON.parse(JSON.stringify(labWires))
  };
}

function recordLabHistory() {
  labHistory.push({ type: 'snapshot', ...cloneLabWorkspace() });
  if (labHistory.length > 100) labHistory.shift();
}

function saveLabWorkspace() {
  localStorage.setItem('voltaic_lab_draft', JSON.stringify(labPlacedComponents));
  localStorage.setItem('voltaic_lab_wires', JSON.stringify(labWires));
}

function undoLabAction() {
  const last = labHistory.pop();
  if (!last) return;
  if (last.type === 'snapshot') {
    labPlacedComponents = last.components;
    labWires = last.wires;
  } else if (last.type === 'wire') {
    labWires = labWires.filter(wire => wire.id !== last.id);
  } else {
    labPlacedComponents = labPlacedComponents.filter(item => item.instanceId !== last.id);
    labWires = labWires.filter(wire => wire.from.instanceId !== last.id && wire.to.instanceId !== last.id);
  }
  labActivePlacedId = null;
  labSelectedWireId = null;
  document.getElementById('labSelectedInfo').hidden = true;
  renderPlacedComponents();
  renderCircuitWires();
  updateLabCounts();
  saveLabWorkspace();
  recheckLabCircuitIfRunning();
  setLabMessage('실행을 취소했습니다. 직전 작업 상태로 복구했습니다.');
}

function deleteSelectedLabItem() {
  if (labSelectedWireId) {
    const wire = labWires.find(item => item.id === labSelectedWireId);
    if (!wire) { labSelectedWireId = null; return; }
    recordLabHistory();
    labWires = labWires.filter(item => item.id !== labSelectedWireId);
    labSelectedWireId = null;
    renderCircuitWires();
    updateLabCounts();
    saveLabWorkspace();
    setLabMessage('선택한 전선을 삭제했습니다. Ctrl+Z 또는 Cmd+Z로 복구할 수 있습니다.');
    recheckLabCircuitIfRunning();
    return;
  }
  if (!labActivePlacedId) return;
  const removedPartId = labActivePlacedId;
  const removedWireIds = new Set(labWires.filter(wire => wire.from.instanceId === removedPartId || wire.to.instanceId === removedPartId).map(wire => wire.id));
  recordLabHistory();
  labWires = labWires.filter(wire => !removedWireIds.has(wire.id));
  labPlacedComponents = labPlacedComponents.filter(item => item.instanceId !== removedPartId);
  labActivePlacedId = null;
  document.getElementById('labSelectedInfo').hidden = true;
  renderPlacedComponents();
  renderCircuitWires();
  updateLabCounts();
  saveLabWorkspace();
  setLabMessage('선택한 부품과 연결 전선을 삭제했습니다. Ctrl+Z 또는 Cmd+Z로 복구할 수 있습니다.');
  recheckLabCircuitIfRunning();
}

function updateLabFullscreenButton() {
  const root = document.getElementById('freeCreateView');
  const button = document.getElementById('labFullscreenBtn');
  if (!root || !button) return;
  const active = root.classList.contains('lab-fullscreen');
  button.textContent = active ? '전체화면 종료' : '전체화면';
  button.setAttribute('aria-pressed', String(active));
}

async function toggleLabFullscreen(forceExit = false) {
  const root = document.getElementById('freeCreateView');
  if (!root) return;
  const active = root.classList.contains('lab-fullscreen');
  if (forceExit || active) {
    root.classList.remove('lab-fullscreen');
    root.dataset.browserFullscreen = '';
    if (document.fullscreenElement === root && document.exitFullscreen) {
      try { await document.exitFullscreen(); } catch (_) { /* CSS layout remains available */ }
    }
  } else {
    root.classList.add('lab-fullscreen');
    if (root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        root.dataset.browserFullscreen = 'true';
      } catch (_) {
        root.dataset.browserFullscreen = '';
      }
    }
  }
  updateLabFullscreenButton();
  requestAnimationFrame(() => { renderPlacedComponents(); renderCircuitWires(); });
}

const LAB_TERMINAL_LABELS = {
  battery: ['+', '−'], 'battery-1v5': ['+', '−'], 'battery-3v': ['+', '−'], 'battery-6v': ['+', '−'],
  'battery-12v': ['+', '−'], 'battery-24v': ['L', 'N', '+', '−'], led: ['A', 'K'], diode: ['A', 'K'],
  'servo-motor': ['VCC', 'GND', 'SIG'],
  potentiometer: ['1', 'W', '3'], 'slide-switch': ['1', 'COM', '2'], 'toggle-switch': ['1', 'COM', '2'],
  'selector-switch': ['1', 'COM', '2'], selectorSwitch_2: ['1', 'COM', '2'], selectorSwitch_3: ['1', 'COM', '2'],
  'limit-switch': ['COM', 'NO', 'NC'], 'push-button': ['1A', '1B', '2A', '2B'], pushButton_NO: ['COM', 'NO'], pushButton_NC: ['COM', 'NC'],
  'relay': ['A1', 'A2', '11', '12', '14'], 'timer-relay': ['A1', 'A2', '15', '16', '18', '25', '26', '28'],
  frc522: ['3V3', 'RST', 'GND', 'IRQ', 'MISO', 'MOSI', 'SCK', 'SDA'], arduinoUno: ['D0','D1','D2','D3','D4','D5','D6','D7','D8','D9','D10','D11','D12','D13','A0','A1','A2','A3','5V','GND'],
  keypad4x4: ['R1','R2','R3','R4','C1','C2','C3','C4'], lcd1602_i2c: ['GND','VCC','SDA','SCL'],
  acMotor3p: ['L1','L2','L3'], eocr_12p: Array.from({length:12},(_,i)=>String(i+1)),
  flickerRelay: ['A1','A2','15','16','18','25','26','28'], floatlessSwitch: ['E1','E2','E3','11','12','14'],
  mccb_3p: ['L1','L2','L3','T1','T2','T3'], plcUnit: ['L+','M','I0','I1','I2','I3','I4','I5','Q0','Q1','Q2','Q3','Q4','Q5'],
  socket_8p: Array.from({length:8},(_,i)=>String(i+1)), socket_12p: Array.from({length:12},(_,i)=>String(i+1)),
  terminalBlock: Array.from({length:8},(_,i)=>String(i+1)), tempController: ['L','N','SENSOR+','SENSOR−','OUT1','OUT2'],
  timer: ['A1','A2','15','16','18','25','26','28'], contactor: ['L1','L2','L3','T1','T2','T3'],
  'thermal-relay': ['L1','L2','L3'], breaker: ['LINE','LOAD']
};

const LAB_PIN_POSITIONS = {
  battery: [[31,56],[49,56]],
  'push-button': [[16,34],[16,52],[64,34],[64,52]],
  'slide-switch': [[26,64],[40,64],[54,64]],
  'cds-sensor': [[33,58],[47,58]],
  resistor: [[12,40],[68,40]],
  potentiometer: [[28,56],[40,56],[52,56]],
  fuse: [[10,40],[70,40]],
  led: [[33,68],[47,62]],
  'dc-motor': [[30,60],[50,60]],
  pushButton_NO: [[34,66],[46,66]],
  pushButton_NC: [[34,66],[46,66]]
};

function getLabTerminalLabels(component) {
  if (component.id === 'breadboard' || component.id === 'rfidCard') return [];
  return LAB_TERMINAL_LABELS[component.id] || ['1', '2'];
}

function getLabPinLayout(component) {
  const labels = getLabTerminalLabels(component);
  const artworkPositions = LAB_PIN_POSITIONS[component.id];
  if (artworkPositions?.length === labels.length) {
    return { width: 80, height: 80, pins: labels.map((label, index) => ({ id: `p${index + 1}`, label, x: artworkPositions[index][0], y: artworkPositions[index][1] })) };
  }
  const perSide = Math.ceil(labels.length / 2);
  const width = Math.max(80, 30 + Math.max(0, perSide - 1) * 26);
  const height = 80;
  const pins = labels.map((label, index) => {
    let x;
    let y;
    if (labels.length <= 4) {
      x = labels.length === 1 ? width / 2 : 12 + index * ((width - 24) / (labels.length - 1));
      y = height - 2;
    } else {
      const topCount = Math.ceil(labels.length / 2);
      const isTop = index < topCount;
      const sideIndex = isTop ? index : index - topCount;
      const sideCount = isTop ? topCount : labels.length - topCount;
      x = sideCount === 1 ? width / 2 : 12 + sideIndex * ((width - 24) / (sideCount - 1));
      y = isTop ? 2 : height - 2;
    }
    return { id: `p${index + 1}`, label, x, y };
  });
  return { width, height, pins };
}

function initCircuitWorkbench() {
  const library = document.getElementById('labPowerComponents');
  const board = document.getElementById('labCircuitBoard');
  const boardSurface = document.getElementById('labBoardSurface');
  const breadboard = document.getElementById('labBreadboard');
  if (!library || !board || !boardSurface || !breadboard || typeof VOLTAIC_DATA === 'undefined' || !VOLTAIC_DATA.components) return;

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
  panel?.querySelector('.lab-component-category h4')?.replaceChildren('ALL COMPONENTS');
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
        <span class="lab-library-copy"><strong>${part.nameKo}</strong><small>${part.nameEn} · ${part.category}</small><em>${getLabSimulationSupport(part.id).label}</em></span>
      </button>`).join('');
    library.querySelectorAll('[data-lab-part]').forEach(button => button.addEventListener('pointerdown', event => {
      labLibraryDrag = { componentId: button.dataset.labPart, startX: event.clientX, startY: event.clientY, moved: false };
    }));
    library.querySelectorAll('[data-lab-part]').forEach(button => button.addEventListener('click', () => {
      if (labSuppressClick) { labSuppressClick = false; return; }
      labSelectedComponent = VOLTAIC_DATA.components.find(part => part.id === button.dataset.labPart);
      labActivePlacedId = null;
      labSelectedWireId = null;
      renderLibrary();
      renderPlacedComponents();
      renderCircuitWires();
      document.getElementById('labSelectedInfo').hidden = false;
      document.getElementById('labSelectedName').textContent = labSelectedComponent.nameKo;
      document.getElementById('labSelectedDescription').textContent = `${labSelectedComponent.nameEn} · ${labSelectedComponent.category} · ${labSelectedComponent.summary}`;
      updateLabSimulationSupportBadge(labSelectedComponent);
      setLabMessage(`${labSelectedComponent.nameKo} 선택됨 · 작업판의 위치를 클릭해 배치하세요.`);
    }));
  };
  search.addEventListener('input', renderLibrary);
  renderLibrary();

  const makeHoles = (container, rows, columns, bank) => {
    container.innerHTML = '';
    for (let row = 0; row < rows; row += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'lab-hole-row';
      for (let col = 0; col < columns; col += 1) {
        const hole = document.createElement('button');
        hole.type = 'button';
        hole.className = 'lab-hole';
        hole.dataset.labNode = 'hole';
        hole.dataset.holeId = `${bank}-${row}-${col + 1}`;
        hole.dataset.nodeId = `strip:${bank}:${col + 1}`;
        hole.title = `${bank === 'upper' ? '상단' : '하단'} 단자 그룹 ${col + 1}`;
        rowEl.append(hole);
      }
      container.append(rowEl);
    }
  };
  makeHoles(document.getElementById('labBoardHolesTop'), 5, 30, 'upper');
  makeHoles(document.getElementById('labBoardHolesBottom'), 5, 30, 'lower');
  ['positive', 'negative'].forEach(polarity => {
    const rail = breadboard.querySelector(`.lab-board-rail.${polarity}`);
    if (!rail) return;
    rail.innerHTML = '';
    rail.dataset.labNode = 'rail';
    rail.dataset.nodeId = `rail:${polarity}`;
    for (let col = 0; col < 30; col += 1) {
      const contact = document.createElement('button');
      contact.type = 'button';
      contact.className = 'lab-rail-hole';
      contact.dataset.labNode = 'rail';
      contact.dataset.nodeId = `rail:${polarity}`;
      contact.dataset.railPolarity = polarity;
      contact.dataset.railId = `${polarity}-${col + 1}`;
      contact.title = `${polarity === 'positive' ? '양극' : '음극'} 전원 레일`;
      rail.append(contact);
    }
  });

  const saved = JSON.parse(localStorage.getItem('voltaic_lab_draft') || '[]');
  labPlacedComponents = Array.isArray(saved) ? saved : [];
  const savedWires = JSON.parse(localStorage.getItem('voltaic_lab_wires') || '[]');
  labWires = Array.isArray(savedWires) ? savedWires : [];
  renderPlacedComponents();
  renderCircuitWires();

  board.addEventListener('click', event => {
    const pin = event.target.closest('.lab-component-terminal');
    if (pin) {
      event.preventDefault();
      event.stopPropagation();
      handleWireEndpointClick(pin);
      return;
    }
    const boardNode = event.target.closest('.lab-hole, .lab-rail-hole');
    if (boardNode && labSelectedComponent) {
      const layerRect = document.getElementById('labComponentsLayer').getBoundingClientRect();
      const layout = getLabPinLayout(labSelectedComponent);
      placeSelectedComponent(event.clientX - layerRect.left - layout.width / 2, event.clientY - layerRect.top - layout.height / 2);
      return;
    }
    if (boardNode) {
      handleWireEndpointClick(boardNode);
      return;
    }
    if (!labSelectedComponent || !event.target.closest('#labBreadboard') || event.target.closest('.lab-component-token')) return;
    const layerRect = document.getElementById('labComponentsLayer').getBoundingClientRect();
    const layout = getLabPinLayout(labSelectedComponent);
    const rect = boardSurface.getBoundingClientRect();
    const x = Math.max(4, Math.min(rect.width - layout.width, event.clientX - layerRect.left - layout.width / 2));
    const y = Math.max(4, Math.min(rect.height - layout.height, event.clientY - layerRect.top - layout.height / 2));
    placeSelectedComponent(x, y);
  });

  document.addEventListener('pointermove', event => {
    if (labDragging) {
      if (labDragging.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - labDragging.startX;
      const deltaY = event.clientY - labDragging.startY;
      if (!labDragging.moved && Math.hypot(deltaX, deltaY) < 5) return;
      if (!labDragging.moved) recordLabHistory();
      labDragging.moved = true;
      const item = labPlacedComponents.find(part => part.instanceId === labDragging.instanceId);
      if (!item) return;
      const layer = document.getElementById('labComponentsLayer');
      item.x = Math.max(0, Math.min(layer.clientWidth - (item.terminalWidth || 80), labDragging.x + deltaX));
      item.y = Math.max(0, Math.min(layer.clientHeight - 80, labDragging.y + deltaY));
      renderPlacedComponents();
      renderCircuitWires();
      recheckLabCircuitIfRunning();
      return;
    }
    if (labLibraryDrag) {
      const deltaX = event.clientX - labLibraryDrag.startX;
      const deltaY = event.clientY - labLibraryDrag.startY;
      if (!labLibraryDrag.moved && Math.hypot(deltaX, deltaY) < 5) return;
      labLibraryDrag.moved = true;
      const component = VOLTAIC_DATA.components.find(part => part.id === labLibraryDrag.componentId);
      if (!component) return;
      if (!labDragGhost) {
        labDragGhost = document.createElement('div');
        labDragGhost.className = 'lab-drag-ghost';
        labDragGhost.innerHTML = component.svgIcon;
        document.body.append(labDragGhost);
      }
      labDragGhost.style.left = `${event.clientX - 40}px`;
      labDragGhost.style.top = `${event.clientY - 40}px`;
      return;
    }
    if (labWireStart) {
      const rect = boardSurface.getBoundingClientRect();
      renderCircuitWires({ x: event.clientX - rect.left, y: event.clientY - rect.top });
    }
  });
  document.addEventListener('pointerup', event => {
    if (labDragging) {
      if (labDragging.pointerId !== event.pointerId) return;
      const completedDrag = labDragging;
      labDragging = null;
      if (completedDrag.moved) {
        suppressImmediateLabClick();
        // Rebuild the component and terminal hit targets once the drag ends.
        renderPlacedComponents();
        renderCircuitWires();
        saveLabWorkspace();
        recheckLabCircuitIfRunning();
      }
    }
    if (!labLibraryDrag) return;
    const drag = labLibraryDrag;
    labLibraryDrag = null;
    labDragGhost?.remove();
    labDragGhost = null;
    if (!drag.moved) return;
    suppressImmediateLabClick();
    const dropTarget = document.elementFromPoint(event.clientX, event.clientY)?.closest('#labCircuitBoard');
    if (!dropTarget) {
      setLabMessage('부품은 회로 작업판 위에 놓아 배치할 수 있습니다.');
      return;
    }
    const component = VOLTAIC_DATA.components.find(part => part.id === drag.componentId);
    if (!component) return;
    const layerRect = document.getElementById('labComponentsLayer').getBoundingClientRect();
    const layout = getLabPinLayout(component);
    labSelectedComponent = component;
    placeSelectedComponent(event.clientX - layerRect.left - layout.width / 2, event.clientY - layerRect.top - layout.height / 2);
  });
  document.addEventListener('pointercancel', event => {
    if (!labDragging || labDragging.pointerId !== event.pointerId) return;
    labDragging = null;
    renderPlacedComponents();
    renderCircuitWires();
  });
  document.addEventListener('click', event => {
    if (!labSuppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    labSuppressClick = false;
    clearTimeout(labSuppressClickTimer);
    labSuppressClickTimer = null;
  }, true);
  document.addEventListener('keydown', event => {
    const editorVisible = !document.getElementById('freeCreateView')?.hidden;
    const isTyping = event.target?.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.shiftKey && editorVisible && !isTyping) {
      event.preventDefault();
      undoLabAction();
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && editorVisible && !isTyping) {
      if (labActivePlacedId || labSelectedWireId) {
        event.preventDefault();
        deleteSelectedLabItem();
        return;
      }
    }
    if (event.key === 'Escape') {
      const root = document.getElementById('freeCreateView');
      if (root?.classList.contains('lab-fullscreen') && document.fullscreenElement !== root) {
        toggleLabFullscreen(true);
        return;
      }
      if (labWireStart) cancelWireConnection();
    }
  });

  document.getElementById('labResetBtn')?.addEventListener('click', () => {
    if (labPlacedComponents.length || labWires.length) recordLabHistory();
    stopLabCircuitSimulation({ resetStatus: true });
    labPlacedComponents = [];
    labWires = [];
    labSelectedComponent = null;
    labActivePlacedId = null;
    labSelectedWireId = null;
    cancelWireConnection();
    document.getElementById('labSelectedInfo').hidden = true;
    renderPlacedComponents();
    renderLibrary();
    updateLabCounts();
    saveLabWorkspace();
    setLabMessage('작업판을 초기화했습니다.');
  });
  document.getElementById('labDeleteBtn')?.addEventListener('click', deleteSelectedLabItem);
  document.getElementById('labDeleteSelectedBtn')?.addEventListener('click', deleteSelectedLabItem);
  document.getElementById('labRotateBtn')?.addEventListener('click', () => {
    const part = labPlacedComponents.find(item => item.instanceId === labActivePlacedId);
    if (part) { recordLabHistory(); part.rotation = (part.rotation + 90) % 360; renderPlacedComponents(); renderCircuitWires(); saveLabWorkspace(); recheckLabCircuitIfRunning(); }
  });
  document.getElementById('labUndoBtn')?.addEventListener('click', undoLabAction);
  document.getElementById('labRunBtn')?.addEventListener('click', () => {
    runLabCircuitSimulation();
  });
  document.getElementById('labStopBtn')?.addEventListener('click', () => {
    stopLabCircuitSimulation();
  });
  document.getElementById('labSaveBtn')?.addEventListener('click', () => {
    saveLabWorkspace();
    setLabMessage('현재 작업을 이 브라우저에 저장했습니다.');
  });
  document.getElementById('labGuideToggle')?.addEventListener('click', () => {
    const guide = document.getElementById('labGuideContent');
    guide.hidden = !guide.hidden;
    document.getElementById('labGuideToggle').textContent = guide.hidden ? 'ⓘ 사용 방법 보기' : 'ⓘ 사용 방법 닫기';
  });
  document.getElementById('labFullscreenBtn')?.addEventListener('click', () => toggleLabFullscreen());
  document.addEventListener('fullscreenchange', () => {
    const root = document.getElementById('freeCreateView');
    if (!root) return;
    if (document.fullscreenElement === root) {
      root.classList.add('lab-fullscreen');
      root.dataset.browserFullscreen = 'true';
    } else if (root.dataset.browserFullscreen === 'true') {
      root.classList.remove('lab-fullscreen');
      root.dataset.browserFullscreen = '';
    }
    updateLabFullscreenButton();
    requestAnimationFrame(() => { renderPlacedComponents(); renderCircuitWires(); });
  });
  initLabBoardSizeControls();
  updateLabCounts();
}

function placeSelectedComponent(x, y) {
  if (!labSelectedComponent) return;
  const layout = getLabPinLayout(labSelectedComponent);
  const layer = document.getElementById('labComponentsLayer');
  recordLabHistory();
  labPlacedComponents.push({
    instanceId: `${labSelectedComponent.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    componentId: labSelectedComponent.id,
    x: Math.max(0, Math.min(layer.clientWidth - layout.width, x)),
    y: Math.max(0, Math.min(layer.clientHeight - layout.height, y)), rotation: 0,
    terminalWidth: layout.width
  });
  labActivePlacedId = labPlacedComponents.at(-1).instanceId;
  labSelectedComponent = null;
  document.getElementById('labSelectedInfo').hidden = true;
  renderPlacedComponents();
  renderCircuitWires();
  updateLabCounts();
  saveLabWorkspace();
  recheckLabCircuitIfRunning();
  document.querySelectorAll('.lab-library-item.selected').forEach(item => item.classList.remove('selected'));
  setLabMessage('부품을 배치했습니다. 단자를 클릭해 전선을 연결하세요.');
}

function initLabBoardSizeControls() {
  const preset = document.getElementById('labBoardPreset');
  const widthInput = document.getElementById('labBoardWidth');
  const heightInput = document.getElementById('labBoardHeight');
  const setSize = (requestedWidth, requestedHeight, selectedPreset = 'custom') => {
    const surface = document.getElementById('labBoardSurface');
    const breadboard = document.getElementById('labBreadboard');
    if (!surface || !breadboard) return;
    const presetSize = {
      small: { width: 760, height: 320 },
      medium: { width: 970, height: 350 },
      large: { width: 1400, height: 650 }
    }[selectedPreset];
    const width = Math.max(660, Math.min(2400, Number(requestedWidth) || 970));
    const height = Math.max(300, Math.min(1600, Number(requestedHeight) || 350));
    const requiredWidth = Math.max(0, ...labPlacedComponents.map(item => item.x + (item.terminalWidth || 80) + 44), ...labWires.flatMap(wire => (wire.points || []).map(point => point.x + 8)));
    const requiredHeight = Math.max(0, ...labPlacedComponents.map(item => item.y + 80 + 70), ...labWires.flatMap(wire => (wire.points || []).map(point => point.y + 8)));
    const finalWidth = Math.ceil(Math.max(width, requiredWidth));
    const finalHeight = Math.ceil(Math.max(height, requiredHeight));
    labBoardDimensions = { width: finalWidth, height: finalHeight };
    breadboard.style.width = `${finalWidth}px`;
    breadboard.style.height = `${finalHeight}px`;
    surface.style.width = `${finalWidth + 44}px`;
    surface.style.height = `${finalHeight + 70}px`;
    if (widthInput) widthInput.value = String(finalWidth);
    if (heightInput) heightInput.value = String(finalHeight);
    if (preset) preset.value = presetSize && presetSize.width === finalWidth && presetSize.height === finalHeight ? selectedPreset : 'custom';
    localStorage.setItem('voltaic_lab_board_size', JSON.stringify(labBoardDimensions));
    requestAnimationFrame(() => { renderPlacedComponents(); renderCircuitWires(); });
  };
  const savedSize = JSON.parse(localStorage.getItem('voltaic_lab_board_size') || 'null');
  setSize(savedSize?.width || 970, savedSize?.height || 350, savedSize ? 'custom' : 'medium');
  preset?.addEventListener('change', () => {
    const dimensions = { small: [760, 320], medium: [970, 350], large: [1400, 650] }[preset.value];
    if (dimensions) setSize(...dimensions, preset.value);
  });
  const updateCustomSize = () => setSize(widthInput.value, heightInput.value, 'custom');
  widthInput?.addEventListener('change', updateCustomSize);
  heightInput?.addEventListener('change', updateCustomSize);
}

function getPinSourcePolarity(componentId, label) {
  const sourceIds = new Set(['battery', 'battery-1v5', 'battery-3v', 'battery-6v', 'battery-12v', 'battery-24v']);
  if (!sourceIds.has(componentId)) return '';
  return label === '+' ? 'positive' : label === '−' ? 'negative' : '';
}

function renderPlacedComponents() {
  const layer = document.getElementById('labComponentsLayer');
  const board = document.getElementById('labBoardSurface');
  if (!layer || !board) return;
  const tokenMarkup = [];
  const pinMarkup = [];
  labPlacedComponents.forEach(item => {
    const component = VOLTAIC_DATA.components.find(part => part.id === item.componentId);
    if (!component) return;
    const layout = getLabPinLayout(component);
    item.terminalWidth = layout.width;
    tokenMarkup.push(`<div class="lab-component-token${labActivePlacedId === item.instanceId ? ' selected' : ''}${labDragging?.instanceId === item.instanceId ? ' dragging' : ''}${labErrorComponentIds.has(item.instanceId) ? ' sim-error' : ''}${isLabSwitchComponent(component.id) && getLabSwitchState(item) ? ' switch-on' : ''}${labPoweredComponentIds.has(item.instanceId) ? ` powered powered-${getLabVisualEffect(component.id)}` : ''}" data-instance="${item.instanceId}" tabindex="0" role="button" aria-label="${component.nameKo}" style="left:${item.x}px;top:${item.y}px;width:${layout.width}px;height:${layout.height}px;transform:rotate(${item.rotation || 0}deg)">
      <span class="lab-component-token-icon">${component.svgIcon}</span></div>`);
    layout.pins.forEach(pin => {
      pinMarkup.push(`<button type="button" class="lab-component-terminal" data-pin-instance="${item.instanceId}" data-pin-id="${pin.id}" data-pin-label="${pin.label}" title="${component.nameKo} · ${pin.label}" aria-label="${component.nameKo} 단자 ${pin.label}"></button>`);
    });
  });
  layer.innerHTML = tokenMarkup.join('') + pinMarkup.join('');

  const layerRect = layer.getBoundingClientRect();
  const holeTargets = [...board.querySelectorAll('.lab-hole, .lab-rail-hole')].map(element => {
    const rect = element.getBoundingClientRect();
    return { element, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  const claimedPinNodes = new Map();
  layer.querySelectorAll('.lab-component-terminal').forEach(pinElement => {
    const item = labPlacedComponents.find(part => part.instanceId === pinElement.dataset.pinInstance);
    const component = VOLTAIC_DATA.components.find(part => part.id === item?.componentId);
    if (!item || !component) return;
    const layout = getLabPinLayout(component);
    const pin = layout.pins.find(candidate => candidate.id === pinElement.dataset.pinId);
    if (!pin) return;
    const radians = (item.rotation || 0) * Math.PI / 180;
    const cx = layout.width / 2;
    const cy = layout.height / 2;
    const dx = pin.x - cx;
    const dy = pin.y - cy;
    const targetX = layerRect.left + item.x + cx + dx * Math.cos(radians) - dy * Math.sin(radians);
    const targetY = layerRect.top + item.y + cy + dx * Math.sin(radians) + dy * Math.cos(radians);
    const candidates = holeTargets.map(target => ({
      ...target,
      distance: (target.x - targetX) ** 2 + (target.y - targetY) ** 2
    })).sort((a, b) => a.distance - b.distance);
    if (!claimedPinNodes.has(item.instanceId)) claimedPinNodes.set(item.instanceId, new Set());
    const claimed = claimedPinNodes.get(item.instanceId);
    // Artwork terminals can be closer than a real breadboard's hole pitch.
    // Give each distinct component pin its own nearest available node so a
    // battery or LED is not accidentally shorted by two pins snapping together.
    const nearest = candidates.find(target => !claimed.has(target.element.dataset.nodeId)) || candidates[0];
    if (!nearest) return;
    claimed.add(nearest.element.dataset.nodeId);
    pinElement.style.left = `${targetX - layerRect.left - 7}px`;
    pinElement.style.top = `${targetY - layerRect.top - 7}px`;
    pinElement.dataset.nodeId = nearest.element.dataset.nodeId;
    const polarity = getPinSourcePolarity(component.id, pin.label);
    if (polarity) {
      pinElement.dataset.sourceId = item.instanceId;
      pinElement.dataset.sourcePolarity = polarity;
    }
  });

  layer.querySelectorAll('.lab-component-token').forEach(token => {
    token.addEventListener('pointerdown', event => {
      if (event.target.closest('.lab-component-terminal')) return;
      const item = labPlacedComponents.find(part => part.instanceId === token.dataset.instance);
      if (!item) return;
      const component = VOLTAIC_DATA.components.find(part => part.id === item.componentId);
      if (!component) return;
      event.stopPropagation();
      labActivePlacedId = item.instanceId;
      labSelectedWireId = null;
      layer.querySelectorAll('.lab-component-token.selected').forEach(selected => selected.classList.remove('selected'));
      token.classList.add('selected');
      document.getElementById('labSelectedInfo').hidden = false;
      document.getElementById('labSelectedName').textContent = component.nameKo;
      document.getElementById('labSelectedDescription').textContent = `${component.nameEn} · ${component.category} · ${component.summary}`;
      updateLabSimulationSupportBadge(component);
      updateLabComponentControls(item, component);
      labDragging = { instanceId: item.instanceId, startX: event.clientX, startY: event.clientY, x: item.x, y: item.y, moved: false, pointerId: event.pointerId };
      // Capture on a persistent element: the component nodes are re-rendered
      // while moving so their terminal positions and connected wires stay in sync.
      try { layer.setPointerCapture(event.pointerId); } catch (_) { /* capture may be unavailable in older browsers */ }
      renderCircuitWires();
    });
    token.addEventListener('click', event => {
      event.stopPropagation();
      const item = labPlacedComponents.find(part => part.instanceId === token.dataset.instance);
      const component = VOLTAIC_DATA.components.find(part => part.id === item?.componentId);
      if (!component) return;
      labActivePlacedId = item.instanceId;
      labSelectedWireId = null;
      document.getElementById('labSelectedInfo').hidden = false;
      document.getElementById('labSelectedName').textContent = component.nameKo;
      document.getElementById('labSelectedDescription').textContent = `${component.nameEn} · ${component.category} · ${component.summary}`;
      updateLabSimulationSupportBadge(component);
      updateLabComponentControls(item, component);
    });
  });
  layer.querySelectorAll('.lab-component-terminal').forEach(pin => {
    pin.dataset.labNode = 'pin';
    pin.addEventListener('click', event => {
      event.stopPropagation();
      labActivePlacedId = pin.dataset.pinInstance;
      handleWireEndpointClick(pin);
    });
  });
  document.getElementById('labCanvasEmpty').hidden = labPlacedComponents.length > 0;
  updateLabCounts();
}

function getWireEndpoint(element) {
  if (element.classList.contains('lab-component-terminal')) {
    return { kind: 'pin', instanceId: element.dataset.pinInstance, pinId: element.dataset.pinId };
  }
  if (element.classList.contains('lab-hole')) {
    return { kind: 'hole', holeId: element.dataset.holeId, nodeId: element.dataset.nodeId };
  }
  if (element.classList.contains('lab-rail-hole')) {
    return { kind: 'rail', railId: element.dataset.railId, nodeId: element.dataset.nodeId };
  }
  return null;
}

function resolveWireEndpoint(endpoint) {
  if (!endpoint) return null;
  const board = document.getElementById('labBoardSurface');
  const boardRect = board.getBoundingClientRect();
  let element = null;
  if (endpoint.kind === 'pin') {
    element = [...board.querySelectorAll('.lab-component-terminal')].find(pin =>
      pin.dataset.pinInstance === endpoint.instanceId && pin.dataset.pinId === endpoint.pinId
    );
  } else if (endpoint.kind === 'hole') {
    element = [...board.querySelectorAll('.lab-hole')].find(hole => hole.dataset.holeId === endpoint.holeId);
  } else if (endpoint.kind === 'rail') {
    element = [...board.querySelectorAll('.lab-rail-hole')].find(hole => hole.dataset.railId === endpoint.railId);
  }
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return {
    element,
    x: rect.left + rect.width / 2 - boardRect.left,
    y: rect.top + rect.height / 2 - boardRect.top,
    nodeId: element.dataset.nodeId,
    sourceId: element.dataset.sourceId || (element.dataset.railPolarity ? 'rail' : ''),
    sourcePolarity: element.dataset.sourcePolarity || element.dataset.railPolarity || ''
  };
}

function handleWireEndpointClick(element) {
  const endpoint = getWireEndpoint(element);
  if (!endpoint) return;
  if (!labWireStart) {
    labWireStart = endpoint;
    labSelectedWireId = null;
    document.getElementById('labCircuitBoard').classList.add('wire-connecting');
    document.getElementById('labCircuitStatus').textContent = 'WIRING';
    document.getElementById('labCircuitStatus').dataset.state = 'wiring';
    document.querySelectorAll('.lab-component-terminal, .lab-hole, .lab-rail-hole').forEach(target => target.classList.add('wire-target'));
    setLabMessage('전선 시작점을 선택했습니다. 연결할 다른 단자나 브레드보드 구멍을 클릭하세요. 취소하려면 Esc를 누르세요.');
    renderCircuitWires();
    return;
  }

  const from = resolveWireEndpoint(labWireStart);
  const to = resolveWireEndpoint(endpoint);
  if (!from || !to) { cancelWireConnection(); return; }
  const invalid = isInvalidWireCandidate(from, to);
  const wire = { id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, from: labWireStart, to: endpoint, invalid };
  recordLabHistory();
  labWires.push(wire);
  labSelectedWireId = wire.id;
  cancelWireConnection(false);
  renderCircuitWires();
  updateLabCounts();
  saveLabWorkspace();
  setLabMessage(invalid
    ? '잘못된 연결입니다. 같은 단자 그룹을 다시 연결했거나 전원 양극과 음극을 직접 단락했습니다. 전선이 보라색으로 표시됩니다.'
    : '전선을 연결했습니다. 전선을 클릭해 선택하고 삭제 버튼으로 제거할 수 있습니다.');
  recheckLabCircuitIfRunning();
}

function isInvalidWireCandidate(from, to) {
  if (from.nodeId === to.nodeId) return true;
  const parent = new Map();
  const add = node => { if (node && !parent.has(node)) parent.set(node, node); };
  const find = node => {
    add(node);
    let root = node;
    while (parent.get(root) !== root) root = parent.get(root);
    while (node !== root) { const next = parent.get(node); parent.set(node, root); node = next; }
    return root;
  };
  const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  document.querySelectorAll('.lab-hole, .lab-rail-hole, .lab-component-terminal').forEach(element => add(element.dataset.nodeId));
  labWires.filter(wire => !wire.invalid).forEach(wire => {
    const a = resolveWireEndpoint(wire.from);
    const b = resolveWireEndpoint(wire.to);
    if (a && b) union(a.nodeId, b.nodeId);
  });
  const fromRoot = find(from.nodeId);
  const toRoot = find(to.nodeId);
  if (fromRoot === toRoot) return true;

  const sourceSets = new Map();
  document.querySelectorAll('.lab-hole, .lab-rail-hole, .lab-component-terminal').forEach(element => {
    const sourceId = element.dataset.sourceId || (element.dataset.railPolarity ? 'rail' : '');
    const polarity = element.dataset.sourcePolarity || element.dataset.railPolarity || '';
    if (!sourceId || !polarity) return;
    const root = find(element.dataset.nodeId);
    if (!sourceSets.has(root)) sourceSets.set(root, new Set());
    sourceSets.get(root).add(`${sourceId}:${polarity}`);
  });
  const combined = new Set([...(sourceSets.get(fromRoot) || []), ...(sourceSets.get(toRoot) || [])]);
  if (combined.has('rail:positive') && combined.has('rail:negative')) return true;
  for (const sourceId of new Set([...combined].map(entry => entry.split(':')[0]))) {
    if (combined.has(`${sourceId}:positive`) && combined.has(`${sourceId}:negative`)) return true;
  }
  return false;
}

function cancelWireConnection(redraw = true) {
  labWireStart = null;
  document.getElementById('labCircuitBoard')?.classList.remove('wire-connecting');
  const status = document.getElementById('labCircuitStatus');
  if (status) { status.textContent = 'READY'; status.dataset.state = 'ready'; }
  document.querySelectorAll('.wire-target').forEach(target => target.classList.remove('wire-target'));
  if (redraw) renderCircuitWires();
}

function renderCircuitWires(cursor = null) {
  const svg = document.getElementById('labWireLayer');
  const board = document.getElementById('labBoardSurface');
  if (!svg || !board) return;
  if (!svg.dataset.wireDragEventsReady) {
    svg.dataset.wireDragEventsReady = 'true';
    svg.addEventListener('pointermove', event => {
      if (!labWireDragging || labWireDragging.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - labWireDragging.startX;
      const deltaY = event.clientY - labWireDragging.startY;
      if (!labWireDragging.moved && Math.hypot(deltaX, deltaY) < 4) return;
      if (!labWireDragging.moved) recordLabHistory();
      labWireDragging.moved = true;
      const wire = labWires.find(item => item.id === labWireDragging.wireId);
      if (!wire) return;
      const boardRect = board.getBoundingClientRect();
      const scaleX = board.clientWidth / (boardRect.width || board.clientWidth || 1);
      const scaleY = board.clientHeight / (boardRect.height || board.clientHeight || 1);
      const dx = deltaX * scaleX;
      const dy = deltaY * scaleY;
      const clampX = value => Math.max(8, Math.min(board.clientWidth - 8, value));
      const clampY = value => Math.max(8, Math.min(board.clientHeight - 8, value));
      wire.points = labWireDragging.startPoints.map((point, index) => ({
        x: clampX(point.x + (labWireDragging.pointIndex === null || labWireDragging.pointIndex === index ? dx : 0)),
        y: clampY(point.y + (labWireDragging.pointIndex === null || labWireDragging.pointIndex === index ? dy : 0))
      }));
      renderCircuitWires();
    });
    const finishWireDrag = event => {
      if (!labWireDragging || labWireDragging.pointerId !== event.pointerId) return;
      const completedWireDrag = labWireDragging;
      labWireDragging = null;
      if (!completedWireDrag.moved) return;
      suppressImmediateLabClick();
      localStorage.setItem('voltaic_lab_wires', JSON.stringify(labWires));
      renderCircuitWires();
      setLabMessage('전선 경로를 옮겼습니다. 양쪽 단자의 연결은 그대로 유지됩니다.');
    };
    svg.addEventListener('pointerup', finishWireDrag);
    svg.addEventListener('pointercancel', finishWireDrag);
  }
  const width = board.clientWidth;
  const height = board.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  const getWirePoints = (wire, from, to) => {
    if (Array.isArray(wire.points) && wire.points.length) return wire.points;
    const legacyX = Number.isFinite(wire.bendX) ? wire.bendX : (from.x + to.x) / 2;
    if (wire.route) {
      const route = wire.route;
      return [
        { x: route.x1 ?? route.bendX ?? legacyX, y: from.y },
        { x: route.x1 ?? route.bendX ?? legacyX, y: route.y ?? (from.y + to.y) / 2 },
        { x: route.x2 ?? route.bendX ?? legacyX, y: route.y ?? (from.y + to.y) / 2 },
        { x: route.x2 ?? route.bendX ?? legacyX, y: to.y }
      ];
    }
    return [0.25, 0.5, 0.75].map(t => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }));
  };
  const pathData = (a, b, points = []) => {
    const vertices = [a, ...points, b];
    return vertices.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  };
  // Keep the selected wire above overlapping routes so it remains easy to grab.
  const paths = [...labWires].sort((a, b) => Number(a.id === labSelectedWireId) - Number(b.id === labSelectedWireId)).map(wire => {
    const from = resolveWireEndpoint(wire.from);
    const to = resolveWireEndpoint(wire.to);
    if (!from || !to) return '';
    const classes = ['lab-wire'];
    if (wire.invalid) classes.push('invalid');
    if (labWireDragging?.wireId === wire.id) classes.push('dragging');
    const flowing = labSimulationRunning && labFlowWireIds.has(wire.id) && !wire.invalid;
    if (flowing) classes.push('flowing');
    if (wire.id === labSelectedWireId) classes.push('selected');
    const reason = wire.errorReason ? `<title>${wire.errorReason}</title>` : '';
    const marker = flowing ? (labWireFlowDirections.get(wire.id) === -1 ? ' marker-start="url(#labCurrentArrow)"' : ' marker-end="url(#labCurrentArrow)"') : '';
    const points = getWirePoints(wire, from, to);
    const selected = wire.id === labSelectedWireId;
    const endpointName = endpoint => {
      if (endpoint.kind === 'pin') {
        const placed = labPlacedComponents.find(item => item.instanceId === endpoint.instanceId);
        const component = VOLTAIC_DATA.components.find(item => item.id === placed?.componentId);
        const pin = component && getLabPinLayout(component).pins.find(item => item.id === endpoint.pinId);
        return `${component?.nameKo || endpoint.instanceId} 단자 ${pin?.label || endpoint.pinId}`;
      }
      if (endpoint.kind === 'rail') return `전원 레일 ${endpoint.railId}`;
      return `브레드보드 구멍 ${endpoint.holeId}`;
    };
    const handles = selected ? points.map((point, index) => `<circle class="lab-wire-handle" data-wire-id="${wire.id}" data-wire-point-index="${index}" cx="${point.x}" cy="${point.y}" r="6" tabindex="0" role="button" aria-label="전선 조절점 ${index + 1} 이동"><title>전선 조절점 ${index + 1}</title></circle>`).join('') : '';
    const ends = `<circle class="lab-wire-endpoint" cx="${from.x}" cy="${from.y}" r="4"/><circle class="lab-wire-endpoint" cx="${to.x}" cy="${to.y}" r="4"/>`;
    return `<g class="lab-wire-group" data-wire-group="${wire.id}"><path class="${classes.join(' ')}" data-wire-id="${wire.id}" d="${pathData(from,to,points)}" tabindex="0" role="button" aria-label="${endpointName(wire.from)}에서 ${endpointName(wire.to)}까지 전선. 경로를 드래그해 이동하고 조절점을 끌어 모양을 바꾸세요."${marker}>${reason}<title>${endpointName(wire.from)} → ${endpointName(wire.to)}</title></path>${ends}${handles}</g>`;
  });
  if (labWireStart && cursor) {
    const from = resolveWireEndpoint(labWireStart);
    if (from) paths.push(`<path class="lab-wire-preview" d="${pathData(from,cursor)}"/>`);
  }
  svg.innerHTML = `<defs><marker id="labCurrentArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#99D5C9"/></marker></defs>${paths.join('')}`;
  const beginWireDrag = (target, event, pointIndex = null) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const wireId = target.dataset.wireId;
      labSelectedWireId = wireId;
      labActivePlacedId = null;
      const wire = labWires.find(item => item.id === wireId);
      const from = wire && resolveWireEndpoint(wire.from);
      const to = wire && resolveWireEndpoint(wire.to);
      if (!wire || !from || !to) return;
      const startPoints = getWirePoints(wire, from, to).map(point => ({ ...point }));
      labWireDragging = {
        wireId,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        pointIndex,
        startPoints
      };
      try { svg.setPointerCapture(event.pointerId); } catch (_) { /* pointer capture may be unavailable */ }
      renderCircuitWires();
      setLabMessage(pointIndex === null
        ? '전선 중간을 끌어 경로 전체를 자유롭게 옮기거나, 조절점을 끌어 모양을 바꾸세요. 양 끝 연결은 유지됩니다.'
        : '조절점을 원하는 위치로 옮기세요. 양 끝 단자와 전기적 연결은 유지됩니다.');
  };
  svg.querySelectorAll('.lab-wire').forEach(path => {
    path.addEventListener('pointerdown', event => beginWireDrag(path, event));
    path.addEventListener('click', event => {
      event.stopPropagation();
      labSelectedWireId = path.dataset.wireId;
      labActivePlacedId = null;
      renderCircuitWires();
      const wire = labWires.find(item => item.id === path.dataset.wireId);
      setLabMessage(wire?.errorReason || (path.classList.contains('invalid') ? '잘못 연결된 전선이 선택되었습니다. 삭제 버튼으로 제거하세요.' : '전선을 선택했습니다. 경로를 드래그하거나 표시된 조절점을 이동해 모양을 바꿀 수 있습니다.'));
    });
    path.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      labSelectedWireId = path.dataset.wireId;
      labActivePlacedId = null;
      renderCircuitWires();
    });
  });
  svg.querySelectorAll('.lab-wire-handle').forEach(handle => {
    handle.addEventListener('pointerdown', event => beginWireDrag(handle, event, Number(handle.dataset.wirePointIndex)));
  });
}

function updateLabCounts() {
  const count = document.getElementById('labPartCount');
  const wireCount = document.getElementById('labWireCount');
  if (count) count.textContent = `부품 ${labPlacedComponents.length}개`;
  if (wireCount) wireCount.textContent = `전선 ${labWires.length}개`;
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
    enterCircuitLabMode('free');
  } else {
    openStepLearnLevel(levelId);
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

