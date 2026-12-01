let currentStepMissionId = null;
let currentStepLearnLevel = 'beginner';
let currentMissionStep = 0;
let currentMissionUnlockedStep = 0;
let currentMissionFeedback = '';
let completedStepMissionIds = new Set();
let savedStepMissionProgress = {};

function initStepLearn() {
  try {
    const saved = JSON.parse(localStorage.getItem('voltaic_step_learn_progress') || '{}');
    completedStepMissionIds = new Set(saved.completed || []);
    savedStepMissionProgress = saved.missions || {};
    currentStepLearnLevel = saved.level || 'beginner';
  } catch (_) {
    completedStepMissionIds = new Set();
    savedStepMissionProgress = {};
  }

  document.querySelectorAll('.lab-level-card[data-level]').forEach(card => card.addEventListener('click', () => {
    currentStepLearnLevel = card.dataset.level;
    document.querySelectorAll('.lab-level-card').forEach(item => item.classList.toggle('active', item === card));
    const level = VOLTAIC_DATA.learningLevels.find(item => item.levelId === currentStepLearnLevel);
    document.getElementById('labLevelDescription').textContent = level?.summary || '이 난이도의 회로를 직접 제작하며 학습합니다.';
    saveStepLearnProgress();
    renderStepLearnMissions(currentStepLearnLevel);
  }));
  document.getElementById('labStartLevelBtn')?.addEventListener('click', () => renderStepLearnMissions(currentStepLearnLevel));
  document.querySelector('[data-mission-close]')?.addEventListener('click', closeStepLearnMission);
  document.getElementById('labMissionBackToList')?.addEventListener('click', closeStepLearnMission);
  document.querySelectorAll('[data-learning-step]').forEach(button => button.addEventListener('click', () => {
    const requested = Number(button.dataset.learningStep);
    if (requested > currentMissionUnlockedStep) return;
    currentMissionStep = requested;
    currentMissionFeedback = '';
    saveCurrentMissionProgress();
    renderStepLearnMission();
  }));
  document.getElementById('labLearningPrevious')?.addEventListener('click', () => {
    currentMissionStep = Math.max(0, currentMissionStep - 1);
    currentMissionFeedback = '';
    saveCurrentMissionProgress();
    renderStepLearnMission();
  });
  document.getElementById('labLearningNext')?.addEventListener('click', advanceStepLearnMission);
  document.getElementById('labLearningHint')?.addEventListener('click', () => {
    const mission = getCurrentStepMission();
    if (!mission) return;
    const validation = validateStepLearnBuild(mission);
    currentMissionFeedback = validation.ok
      ? '배치와 단자 연결이 안내와 일치합니다. 실행 단계에서 회로를 검사하세요.'
      : `힌트: ${validation.message}`;
    renderStepLearnMission();
  });

  const initialLevel = document.querySelector(`.lab-level-card[data-level="${currentStepLearnLevel}"]`);
  if (initialLevel) initialLevel.click();
}

function openStepLearnLevel(levelId) {
  if (!VOLTAIC_DATA.learningLevels.some(level => level.levelId === levelId)) return;
  openCircuitLab();
  enterCircuitLabMode('step');
  currentStepLearnLevel = levelId;
  renderStepLearnLevels();
  renderStepLearnMissions(levelId);
}

function saveStepLearnProgress() {
  localStorage.setItem('voltaic_step_learn_progress', JSON.stringify({
    level: currentStepLearnLevel,
    completed: [...completedStepMissionIds],
    missions: savedStepMissionProgress
  }));
}

function escapeStepLearnHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function renderStepLearnLevels() {
  const selected = document.querySelector(`.lab-level-card[data-level="${currentStepLearnLevel}"]`);
  document.querySelectorAll('.lab-level-card').forEach(card => card.classList.toggle('active', card === selected));
  const level = VOLTAIC_DATA.learningLevels.find(item => item.levelId === currentStepLearnLevel);
  if (level) document.getElementById('labLevelDescription').textContent = level.summary;
  document.getElementById('labMissionList').hidden = true;
  document.getElementById('labMissionList').replaceChildren();
  document.getElementById('labMissionTitle').textContent = `${currentStepLearnLevel.toUpperCase()} MISSIONS`;
  document.getElementById('labMissionCount').textContent = `${VOLTAIC_DATA.stepLearnMissions.filter(item => item.level === currentStepLearnLevel).length} MISSIONS`;
  saveStepLearnProgress();
}

function renderStepLearnMissions(levelId) {
  currentStepLearnLevel = levelId;
  const missions = VOLTAIC_DATA.stepLearnMissions.filter(item => item.level === levelId);
  const list = document.getElementById('labMissionList');
  list.innerHTML = missions.map(mission => {
    const complete = completedStepMissionIds.has(mission.id);
    return `<button type="button" class="lab-mission-card${complete ? ' complete' : ''}" data-step-mission="${escapeStepLearnHtml(mission.id)}">
      <span class="lab-mission-card-top"><small>${String(mission.index).padStart(2, '0')} / ${escapeStepLearnHtml(mission.duration)}</small><b>${complete ? '완료' : escapeStepLearnHtml(mission.difficulty)}</b></span>
      <strong>${escapeStepLearnHtml(mission.title)}</strong>
      <span>${escapeStepLearnHtml(mission.subtitle || mission.summary)}</span>
      <em>${escapeStepLearnHtml((mission.concepts || []).slice(0, 3).join(' · '))}</em>
      <span class="lab-mission-card-link">${complete ? '다시 학습하기' : '회로 만들기'} →</span>
    </button>`;
  }).join('');
  list.querySelectorAll('[data-step-mission]').forEach(card => {
    card.addEventListener('click', () => openStepLearnMission(card.dataset.stepMission));
  });
  document.getElementById('labMissionList').hidden = false;
  document.getElementById('labMissionArea').hidden = false;
  document.getElementById('labMissionDetail').hidden = true;
  document.getElementById('labMissionTitle').textContent = `${levelId.toUpperCase()} MISSIONS`;
  document.getElementById('labMissionCount').textContent = `${missions.length} MISSIONS`;
  document.getElementById('freeCreateView').hidden = true;
  document.getElementById('freeCreateView').classList.remove('lab-step-workspace');
}

function getCurrentStepMission() {
  return VOLTAIC_DATA.stepLearnMissions.find(mission => mission.id === currentStepMissionId) || null;
}

function openStepLearnMission(missionId) {
  const mission = VOLTAIC_DATA.stepLearnMissions.find(item => item.id === missionId);
  if (!mission) return;
  currentStepMissionId = missionId;
  currentStepLearnLevel = mission.level;
  const saved = savedStepMissionProgress[missionId] || {};
  currentMissionStep = Math.min(4, Number(saved.step) || 0);
  currentMissionUnlockedStep = Math.min(4, Number(saved.unlocked) || (completedStepMissionIds.has(missionId) ? 4 : 0));
  currentMissionFeedback = '';
  document.querySelectorAll('.lab-level-card').forEach(card => card.classList.toggle('active', card.dataset.level === mission.level));
  document.getElementById('labMissionArea').hidden = true;
  document.getElementById('labMissionDetail').hidden = false;
  document.getElementById('labCurrentMissionTitle').textContent = mission.title;
  document.getElementById('freeCreateView').hidden = false;
  document.getElementById('freeCreateView').classList.add('lab-step-workspace');
  document.getElementById('labMissionBackToList').hidden = false;
  document.getElementById('labWorkspaceModeTitle').textContent = `STEP LEARN / ${mission.title}`;
  document.body.classList.add('lab-step-active');
  renderStepLearnMission();
  requestAnimationFrame(() => {
    renderPlacedComponents();
    renderCircuitWires();
    renderStepLearnMission();
    document.getElementById('freeCreateView').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function closeStepLearnMission() {
  document.getElementById('labMissionDetail').hidden = true;
  document.getElementById('labMissionArea').hidden = false;
  document.getElementById('freeCreateView').hidden = true;
  document.getElementById('freeCreateView').classList.remove('lab-step-workspace');
  document.getElementById('labMissionBackToList').hidden = true;
  document.getElementById('labWorkspaceModeTitle').textContent = 'FREE CREATE / 자유 회로 제작';
  document.body.classList.remove('lab-step-active');
  renderStepLearnMissions(currentStepLearnLevel);
}

function missionPartRows(mission) {
  const grouped = new Map();
  (mission.parts || []).forEach(part => {
    const row = grouped.get(part.type) || {
      type: part.type,
      count: 0,
      names: [],
      specs: [],
      roles: [],
      terminals: LAB_TERMINAL_LABELS[part.type] || ['1', '2']
    };
    row.count += 1;
    row.names.push(part.name);
    if (part.spec) row.specs.push(part.spec);
    if (part.role) row.roles.push(part.role);
    grouped.set(part.type, row);
  });
  return [...grouped.values()];
}

function missionPlacementRows(mission) {
  const components = mission.defaultSetup?.components || [];
  if (!components.length) return '';
  const xValues = [...new Set(components.map(part => part.x))].sort((a, b) => a - b);
  const middleY = (Math.min(...components.map(part => part.y)) + Math.max(...components.map(part => part.y))) / 2;
  const placedByType = new Map();
  return components.map((part, index) => {
    const component = VOLTAIC_DATA.components.find(item => item.id === part.type);
    const occurrence = placedByType.get(part.type) || 0;
    placedByType.set(part.type, occurrence + 1);
    const displayPart = (mission.parts || []).filter(item => item.type === part.type)[occurrence];
    const xIndex = xValues.indexOf(part.x);
    const column = xValues.length === 1 ? '가운데' : xIndex === 0 ? '왼쪽' : xIndex === xValues.length - 1 ? '오른쪽' : '가운데';
    const row = components.length > 2 && part.y !== middleY ? (part.y < middleY ? '위쪽' : '아래쪽') : '';
    const name = displayPart?.name || component?.nameKo || part.type;
    return `<li><strong>${escapeStepLearnHtml(name)}</strong><span>${column}${row ? ` · ${row}` : ''}에 배치</span></li>`;
  }).join('');
}

function missionComponentMap(mission) {
  const mapping = new Map();
  const used = new Map();
  for (const setupPart of mission.defaultSetup?.components || []) {
    const candidates = labPlacedComponents.filter(item => item.componentId === setupPart.type);
    const occurrence = used.get(setupPart.type) || 0;
    if (!candidates[occurrence]) return { ok: false, message: `${VOLTAIC_DATA.components.find(part => part.id === setupPart.type)?.nameKo || setupPart.type} 부품이 ${occurrence + 1}개 필요하지만 ${candidates.length}개만 작업판에 있습니다.` };
    mapping.set(setupPart.id, candidates[occurrence]);
    used.set(setupPart.type, occurrence + 1);
  }

  for (const setupPart of mission.defaultSetup?.components || []) {
    if (setupPart.type !== 'resistor') continue;
    const item = mapping.get(setupPart.id);
    const occurrence = (mission.defaultSetup.components.filter(part => part.type === 'resistor').indexOf(setupPart));
    const detail = (mission.parts || []).filter(part => part.type === 'resistor')[occurrence];
    const expected = parseStepLearnResistance(detail?.spec || setupPart.val);
    if (expected && Number(item.resistanceOhms) !== expected) {
      return { ok: false, message: `${detail?.name || '저항'}값을 ${expected}Ω으로 설정하세요. 부품을 선택한 뒤 저항값 메뉴에서 값을 지정할 수 있습니다.` };
    }
  }
  return { ok: true, mapping };
}

function parseStepLearnResistance(text) {
  const match = String(text || '').match(/(\d+(?:\.\d+)?)\s*(k|m)?\s*Ω/i);
  if (!match) return null;
  return Number(match[1]) * (match[2]?.toLowerCase() === 'k' ? 1000 : match[2]?.toLowerCase() === 'm' ? 1000000 : 1);
}

function labWireReachable(startNode, goalNode) {
  if (!startNode || !goalNode) return false;
  if (startNode === goalNode) return true;
  const graph = new Map();
  labWires.filter(wire => !wire.invalid).forEach(wire => {
    const from = resolveWireEndpoint(wire.from);
    const to = resolveWireEndpoint(wire.to);
    if (!from?.nodeId || !to?.nodeId) return;
    if (!graph.has(from.nodeId)) graph.set(from.nodeId, []);
    if (!graph.has(to.nodeId)) graph.set(to.nodeId, []);
    graph.get(from.nodeId).push(to.nodeId);
    graph.get(to.nodeId).push(from.nodeId);
  });
  const queue = [startNode];
  const seen = new Set(queue);
  for (let index = 0; index < queue.length; index += 1) {
    for (const next of graph.get(queue[index]) || []) {
      if (next === goalNode) return true;
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return false;
}

function validateStepLearnBuild(mission) {
  if (!mission.defaultSetup?.components || !mission.defaultSetup?.targetWires) {
    return { ok: false, message: '이 미션의 제작 연결 데이터가 준비되지 않았습니다.' };
  }
  const mapping = missionComponentMap(mission);
  if (!mapping.ok) return mapping;
  const pinNode = (item, pinIndex) => {
    const pinId = `p${Number(pinIndex) + 1}`;
    return document.querySelector(`.lab-component-terminal[data-pin-instance="${item.instanceId}"][data-pin-id="${pinId}"]`)?.dataset.nodeId;
  };
  for (const target of mission.defaultSetup.targetWires) {
    const fromItem = mapping.mapping.get(target.fromComp);
    const toItem = mapping.mapping.get(target.toComp);
    const fromNode = pinNode(fromItem, target.fromPin);
    const toNode = pinNode(toItem, target.toPin);
    if (!labWireReachable(fromNode, toNode)) {
      const fromComponent = VOLTAIC_DATA.components.find(part => part.id === fromItem.componentId);
      const toComponent = VOLTAIC_DATA.components.find(part => part.id === toItem.componentId);
      const fromPin = getLabPinLayout(fromComponent).pins[target.fromPin]?.label || `핀 ${target.fromPin + 1}`;
      const toPin = getLabPinLayout(toComponent).pins[target.toPin]?.label || `핀 ${target.toPin + 1}`;
      return { ok: false, message: `${fromComponent.nameKo} ${fromPin} 단자에서 ${toComponent.nameKo} ${toPin} 단자로 전선을 연결하세요.` };
    }
  }
  const invalidWire = labWires.find(wire => wire.invalid);
  if (invalidWire) return { ok: false, message: invalidWire.errorReason || '보라색으로 표시된 잘못된 전선을 수정하세요.' };
  return { ok: true, mapping: mapping.mapping };
}

function renderMissionCircuitPreview(mission) {
  const setup = mission.defaultSetup;
  const components = setup.components || [];
  const layout = new Map(components.map((item, index) => [item.id, {
    x: 24 + (item.x - 80) * .72,
    y: 30 + (item.y - 110) * .38,
    label: VOLTAIC_DATA.components.find(part => part.id === item.type)?.nameKo || item.type,
    index
  }]));
  const wires = (setup.targetWires || []).map(wire => {
    const from = layout.get(wire.fromComp); const to = layout.get(wire.toComp);
    if (!from || !to) return '';
    const startX = from.x + 38; const startY = from.y + 19;
    const endX = to.x + 38; const endY = to.y + 19;
    const middleX = (startX + endX) / 2;
    return `<path d="M${startX} ${startY} H${middleX} V${endY} H${endX}" fill="none" stroke="#645E9D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  const nodes = components.map(item => {
    const point = layout.get(item.id);
    return `<g transform="translate(${point.x},${point.y})"><rect width="76" height="38" rx="6" fill="#fff" stroke="#DDE7E8"/><text x="38" y="16" text-anchor="middle" fill="#392B58" font-size="8" font-weight="700">${escapeStepLearnHtml(point.label)}</text><text x="38" y="29" text-anchor="middle" fill="#6C969D" font-size="7">${escapeStepLearnHtml(item.val || '')}</text></g>`;
  }).join('');
  return `<svg class="lab-mission-preview" viewBox="0 0 560 150" role="img" aria-label="${escapeStepLearnHtml(mission.title)} 참고 회로">${wires}${nodes}</svg>`;
}

function renderStepLearnMission() {
  const mission = getCurrentStepMission();
  if (!mission) return;
  document.getElementById('labCurrentMissionTitle').textContent = mission.title;
  document.querySelectorAll('[data-learning-step]').forEach(button => {
    const index = Number(button.dataset.learningStep);
    button.classList.toggle('active', index === currentMissionStep);
    button.disabled = index > currentMissionUnlockedStep;
  });
  const content = document.getElementById('labLearningContent');
  const partRows = missionPartRows(mission);
  const partsMarkup = partRows.map(row => {
    const names = [...new Set(row.names)].join(' / ');
    const specs = [...new Set(row.specs)].join(' · ');
    return `<li><div><strong>${escapeStepLearnHtml(names)} × ${row.count}</strong><small>${escapeStepLearnHtml(specs)}${specs ? ' · ' : ''}단자: ${escapeStepLearnHtml(row.terminals.join(' / '))}</small></div><p>${escapeStepLearnHtml([...new Set(row.roles)].join(' / '))}</p></li>`;
  }).join('');
  const guideMarkup = (mission.guideSteps || []).map((step, index) => `<li><span>${String(index + 1).padStart(2, '0')}</span><p>${escapeStepLearnHtml(step.replace(/^\d+\.\s*/, ''))}</p></li>`).join('');
  const buildValidation = validateStepLearnBuild(mission);
  const feedback = currentMissionFeedback ? `<div class="lab-learning-feedback${buildValidation.ok ? ' success' : ''}" role="status">${escapeStepLearnHtml(currentMissionFeedback)}</div>` : '';
  let markup = '';
  if (currentMissionStep === 0) {
    markup = `<div class="lab-learning-columns">
      <section><span class="lab-eyebrow">COMPONENTS NEEDED</span><h4>필요한 부품과 역할</h4><ul class="lab-required-parts">${partsMarkup}</ul><span class="lab-eyebrow lab-placement-eyebrow">PLACEMENT GUIDE</span><h4>배치 참고</h4><p class="lab-placement-note">아래 위치는 참고용입니다. 부품은 작업판에 직접 놓아 주세요.</p><ol class="lab-placement-list">${missionPlacementRows(mission)}</ol></section>
      <section><span class="lab-eyebrow">REFERENCE ONLY</span><h4>완성 회로 예시</h4><p>아래 그림은 참고용입니다. 작업판에는 자동 배치하거나 연결하지 않습니다.</p>${renderMissionCircuitPreview(mission)}</section>
    </div><p class="lab-mission-summary">${escapeStepLearnHtml(mission.summary)}</p>`;
  } else if (currentMissionStep === 1) {
    markup = `<div class="lab-learning-principle"><span class="lab-eyebrow">HOW IT WORKS</span><h4>작동 원리</h4><p>${escapeStepLearnHtml(mission.principle)}</p><div class="lab-concept-tags">${(mission.concepts || []).map(concept => `<span>${escapeStepLearnHtml(concept)}</span>`).join('')}</div></div>`;
  } else if (currentMissionStep === 2) {
    markup = `<div class="lab-learning-build"><span class="lab-eyebrow">BUILD IT YOURSELF</span><h4>부품을 직접 배치하고 안내된 순서로 연결하세요.</h4><section class="lab-placement-build"><strong>배치 참고 · 자동 배치되지 않습니다.</strong><ol class="lab-placement-list">${missionPlacementRows(mission)}</ol></section><ol class="lab-wire-instructions">${guideMarkup}</ol><p>부품 목록에서 필요한 개수만큼 직접 배치하고, 각 단자의 작은 점을 눌러 전선을 연결하세요. 기존 작업판 부품은 유지됩니다. 저항값이 필요한 미션은 저항을 선택한 뒤 값 메뉴에서 지정하세요.</p><div class="lab-build-check">${buildValidation.ok ? '✓ 부품과 연결이 미션 회로와 일치합니다.' : `아직 완료되지 않았어요. ${escapeStepLearnHtml(buildValidation.message)}`}</div>${feedback}</div>`;
  } else if (currentMissionStep === 3) {
    const status = labSimulationResult?.state || '실행 대기';
    markup = `<div class="lab-learning-run"><span class="lab-eyebrow">RUN & CHECK</span><h4>작업판의 실행 버튼을 누르세요.</h4><p>회로는 자동으로 완성되지 않습니다. 배치와 연결을 확인한 뒤 작업판 위쪽의 <strong>실행</strong>을 눌러 검사하세요.</p><div class="lab-run-check"><span>회로 검사 상태</span><strong>${escapeStepLearnHtml(status)}</strong></div>${feedback}</div>`;
  } else {
    const result = labSimulationResult;
    markup = `<div class="lab-learning-success"><span class="lab-success-mark">✓</span><span class="lab-eyebrow">MISSION COMPLETE</span><h4>회로를 직접 완성했습니다.</h4><p>${escapeStepLearnHtml(result?.message || mission.successTakeaways || mission.summary)}</p><div class="lab-result-grid"><span>상태 <strong>${escapeStepLearnHtml(result?.state || 'CLOSED LOOP')}</strong></span><span>전압 <strong>${escapeStepLearnHtml(document.getElementById('labMetricVoltage').textContent || '—')}</strong></span><span>전류 <strong>${escapeStepLearnHtml(document.getElementById('labMetricCurrent').textContent || '계산 불가')}</strong></span></div><p class="lab-result-note">회로의 내부 값이 지정되지 않은 항목은 임의 수치 대신 계산 불가로 표시합니다.</p></div>`;
  }
  content.innerHTML = markup;
  const percent = Math.round(((currentMissionStep + 1) / 5) * 100);
  document.getElementById('labLearningProgressLabel').textContent = `${currentMissionStep + 1} / 5 단계`;
  document.getElementById('labLearningProgressPercent').textContent = `${percent}%`;
  document.getElementById('labLearningProgressBar').style.width = `${percent}%`;
  document.getElementById('labLearningPrevious').disabled = currentMissionStep === 0;
  document.getElementById('labLearningHint').hidden = currentMissionStep !== 2;
  const next = document.getElementById('labLearningNext');
  next.hidden = currentMissionStep === 4;
  next.textContent = currentMissionStep === 2 ? '연결 확인 후 계속 →' : '다음 단계 →';
}

function advanceStepLearnMission() {
  const mission = getCurrentStepMission();
  if (!mission) return;
  if (currentMissionStep === 2) {
    const validation = validateStepLearnBuild(mission);
    if (!validation.ok) {
      currentMissionFeedback = validation.message;
      setLabMessage(`STEP LEARN: ${validation.message}`);
      renderStepLearnMission();
      return;
    }
  }
  if (currentMissionStep === 3) {
    const condition = validateMissionOperatingConditions(mission);
    if (!condition.ok) {
      currentMissionFeedback = condition.message;
      renderStepLearnMission();
      return;
    }
    if (!labSimulationRunning || labSimulationResult?.state !== 'CLOSED LOOP') {
      currentMissionFeedback = '올바른 폐회로를 만든 다음 실행 버튼을 눌러 회로를 검증하세요.';
      renderStepLearnMission();
      return;
    }
  }
  currentMissionStep = Math.min(4, currentMissionStep + 1);
  currentMissionUnlockedStep = Math.max(currentMissionUnlockedStep, currentMissionStep);
  currentMissionFeedback = '';
  saveCurrentMissionProgress();
  renderStepLearnMission();
}

function validateMissionOperatingConditions(mission) {
  const required = mission.requiredSwitchOn || [];
  if (!required.length) return { ok: true };
  const mapped = missionComponentMap(mission);
  if (!mapped.ok) return mapped;
  for (const componentId of required) {
    const item = mapped.mapping.get(componentId);
    if (!item || !getLabSwitchState(item)) {
      const setupPart = mission.defaultSetup.components.find(part => part.id === componentId);
      const component = VOLTAIC_DATA.components.find(part => part.id === setupPart?.type);
      return { ok: false, message: `${component?.nameKo || '스위치'}를 ON으로 바꾼 뒤 회로를 실행하세요.` };
    }
  }
  return { ok: true };
}

function saveCurrentMissionProgress() {
  if (!currentStepMissionId) return;
  savedStepMissionProgress[currentStepMissionId] = { step: currentMissionStep, unlocked: currentMissionUnlockedStep };
  saveStepLearnProgress();
}

function afterLabCircuitSimulation(result) {
  const mission = getCurrentStepMission();
  if (!mission || currentMissionStep !== 3) return;
  const condition = validateMissionOperatingConditions(mission);
  if (!condition.ok) {
    currentMissionFeedback = condition.message;
    renderStepLearnMission();
    setLabMessage(condition.message);
    return;
  }
  const validation = validateStepLearnBuild(mission);
  if (!validation.ok) {
    currentMissionFeedback = validation.message;
    renderStepLearnMission();
    setLabMessage(`미션 연결을 확인하세요. ${validation.message}`);
    return;
  }
  if (!labSimulationRunning || result.state !== 'CLOSED LOOP') {
    currentMissionFeedback = result.message || '회로를 수정한 뒤 다시 실행하세요.';
    renderStepLearnMission();
    return;
  }
  currentMissionStep = 4;
  currentMissionUnlockedStep = 4;
  completedStepMissionIds.add(mission.id);
  currentMissionFeedback = '';
  saveCurrentMissionProgress();
  renderStepLearnMissions(currentStepLearnLevel);
  document.getElementById('labMissionArea').hidden = true;
  document.getElementById('labMissionDetail').hidden = false;
  document.getElementById('freeCreateView').hidden = false;
  document.getElementById('freeCreateView').classList.add('lab-step-workspace');
  document.body.classList.add('lab-step-active');
  renderStepLearnMission();
  setLabMessage(`${mission.title} 미션을 완료했습니다. ${result.message}`);
}
