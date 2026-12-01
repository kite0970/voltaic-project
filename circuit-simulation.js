const LAB_SIM_SOURCES = new Set(['battery', 'battery-1v5', 'battery-3v', 'battery-6v', 'battery-12v', 'battery-24v']);
const LAB_SIM_SWITCHES = new Set(['push-button', 'pushButton_NO', 'pushButton_NC', 'slide-switch', 'toggle-switch', 'selector-switch', 'selectorSwitch_2', 'selectorSwitch_3', 'limit-switch', 'emergency-stop', 'breaker', 'relay', 'timer-relay', 'timer', 'flickerRelay', 'contactor', 'mccb_3p', 'floatlessSwitch']);
const LAB_SIM_DIODE_IDS = new Set(['led', 'diode']);
const LAB_SIM_LOAD_IDS = new Set(['lamp', 'pilot-lamp', 'dc-motor', 'servo-motor', 'piezo-buzzer', 'buzzer-alarm']);
const LAB_SIM_DETAILED_MODEL_IDS = new Set([
  'battery', 'battery-1v5', 'battery-3v', 'battery-6v', 'battery-12v', 'battery-24v',
  'resistor', 'led', 'diode', 'push-button', 'pushButton_NO', 'pushButton_NC',
  'slide-switch', 'toggle-switch', 'selector-switch', 'selectorSwitch_2', 'selectorSwitch_3',
  'limit-switch', 'breaker', 'emergency-stop', 'lamp', 'pilot-lamp', 'dc-motor',
  'piezo-buzzer', 'buzzer-alarm', 'capacitor',
  'ammeter', 'voltmeter', 'cds-sensor', 'potentiometer'
]);
const LAB_SIM_QUALITATIVE_MODEL_IDS = new Set([
  'servo-motor', 'relay', 'timer-relay', 'timer', 'flickerRelay', 'contactor',
  'mccb_3p', 'floatlessSwitch', 'arduinoUno', 'breaker', 'fuse', 'fuse_2p', 'fuse_holder'
]);

function getLabSimulationSupport(componentId) {
  if (LAB_SIM_DETAILED_MODEL_IDS.has(componentId)) return { level: 'modeled', label: '기본 전기 모델 적용(이상화)' };
  if (LAB_SIM_QUALITATIVE_MODEL_IDS.has(componentId)) return { level: 'partial', label: '제한 모델 · 보호/제어 세부 동작 구현 중' };
  return { level: 'pending', label: '시뮬레이션 구현 필요 · 정상 작동 판정 안 함' };
}

function updateLabSimulationSupportBadge(component) {
  const badge = document.getElementById('labSimulationSupport');
  if (!badge || !component) return;
  const support = getLabSimulationSupport(component.id);
  badge.dataset.support = support.level === 'modeled' ? 'modeled' : support.level;
  badge.textContent = support.label;
}

function getLabVisualEffect(componentId) {
  if (componentId === 'led') return 'led';
  if (componentId === 'lamp' || componentId === 'pilot-lamp') return 'lamp';
  if (componentId === 'dc-motor') return 'motor';
  if (componentId === 'servo-motor') return 'servo';
  if (componentId === 'piezo-buzzer' || componentId === 'buzzer-alarm' || componentId === 'alarm') return 'buzzer';
  return 'active';
}

function isLabSwitchComponent(componentId) {
  return LAB_SIM_SWITCHES.has(componentId);
}

function getLabSimulationPins(instanceId) {
  return [...document.querySelectorAll('.lab-component-terminal')]
    .filter(pin => pin.dataset.pinInstance === instanceId)
    .map(pin => ({ id: pin.dataset.pinId, label: pin.dataset.pinLabel, nodeId: pin.dataset.nodeId }));
}

function updateLabComponentControls(item, component) {
  const resistorControl = document.getElementById('labResistorControl');
  const resistorSelect = document.getElementById('labResistorValue');
  const switchButton = document.getElementById('labSwitchToggle');
  if (!resistorControl || !resistorSelect || !switchButton) return;
  const isResistor = component.id === 'resistor';
  resistorControl.hidden = !isResistor;
  resistorSelect.value = item.resistanceOhms ? String(item.resistanceOhms) : '';
  switchButton.hidden = !isLabSwitchComponent(component.id);
  const isOn = getLabSwitchState(item);
  switchButton.textContent = `${isOn ? '스위치 끄기' : '스위치 켜기'} · 현재 ${isOn ? 'ON' : 'OFF'}`;
}

function getLabSourceVoltage(componentId) {
  if (componentId === 'battery') return 9;
  if (componentId === 'battery-24v') return 24;
  const match = componentId.match(/^battery-(1v5|3v|6v|12v)$/);
  if (!match) return null;
  return ({ '1v5': 1.5, '3v': 3, '6v': 6, '12v': 12 })[match[1]];
}

function getLabSourceTerminals() {
  const sources = [];
  labPlacedComponents.forEach(item => {
    if (!LAB_SIM_SOURCES.has(item.componentId)) return;
    const pins = getLabSimulationPins(item.instanceId);
    const positive = pins.find(pin => pin.label === '+');
    const negative = pins.find(pin => pin.label === '−' || pin.label === '-');
    if (positive && negative) sources.push({ item, positive, negative, voltage: getLabSourceVoltage(item.componentId) });
  });
  return sources;
}

function labWireEndpoints(wire) {
  const from = resolveWireEndpoint(wire.from);
  const to = resolveWireEndpoint(wire.to);
  if (!from || !to || !from.nodeId || !to.nodeId) return null;
  return { from: from.nodeId, to: to.nodeId };
}

function flagDirectWireShorts(sources) {
  const parent = new Map();
  const find = node => {
    if (!parent.has(node)) parent.set(node, node);
    if (parent.get(node) !== node) parent.set(node, find(parent.get(node)));
    return parent.get(node);
  };
  const union = (a, b) => {
    const ra = find(a); const rb = find(b);
    if (ra === rb) return false;
    parent.set(ra, rb);
    return true;
  };
  const cleanSources = sources.filter(source => source.positive.nodeId && source.negative.nodeId);
  labWires.forEach(wire => {
    wire.invalid = false;
    wire.errorReason = '';
    const endpoints = labWireEndpoints(wire);
    if (!endpoints) {
      wire.invalid = true;
      wire.errorReason = '전선의 한쪽 끝이 더 이상 존재하지 않는 단자에 연결되어 있습니다.';
      return;
    }
    if (endpoints.from === endpoints.to) {
      wire.invalid = true;
      wire.errorReason = '두 끝이 같은 브레드보드 연결 그룹에 있어 전선을 연결해도 전기적 경로가 만들어지지 않습니다.';
      return;
    }
    union(endpoints.from, endpoints.to);
    const shorted = cleanSources.some(source => find(source.positive.nodeId) === find(source.negative.nodeId));
    if (shorted) {
      wire.invalid = true;
      wire.errorReason = '전원 양극과 음극이 부품을 거치지 않고 전선으로 직접 연결되어 단락되었습니다.';
      // Remove this wire from the conductor-only graph by rebuilding the sets
      // from the previously accepted wires.
      parent.clear();
      labWires.slice(0, labWires.indexOf(wire)).filter(previous => !previous.invalid).forEach(previous => {
        const accepted = labWireEndpoints(previous);
        if (accepted) union(accepted.from, accepted.to);
      });
    }
  });
}

function getLabSwitchState(item) {
  if (typeof item.switchOn === 'boolean') return item.switchOn;
  return ['pushButton_NC', 'emergency-stop', 'breaker', 'mccb_3p'].includes(item.componentId);
}

function addLabInternalEdges(edges) {
  labPlacedComponents.forEach(item => {
    const component = VOLTAIC_DATA.components.find(part => part.id === item.componentId);
    const pins = getLabSimulationPins(item.instanceId);
    const connect = (a, b, properties = {}) => {
      if (!a?.nodeId || !b?.nodeId) return;
      edges.push({ from: a.nodeId, to: b.nodeId, kind: 'component', componentId: item.componentId, instanceId: item.instanceId, isLoad: true, ...properties });
    };
    if (!component || pins.length < 2 || LAB_SIM_SOURCES.has(item.componentId) || item.componentId.startsWith('battery-')) return;

    if (LAB_SIM_SWITCHES.has(item.componentId)) {
      const on = getLabSwitchState(item);
      if (item.componentId === 'push-button' && pins.length >= 4) {
        connect(pins[0], pins[1], { isLoad: false, model: 'switch-contact' });
        connect(pins[2], pins[3], { isLoad: false, model: 'switch-contact' });
        if (on) connect(pins[1], pins[2], { isLoad: false, model: 'switch-contact' });
      } else if (item.componentId === 'pushButton_NO' || item.componentId === 'pushButton_NC') {
        if (on) connect(pins[0], pins[1], { isLoad: false, model: 'switch-contact' });
      } else if (item.componentId === 'limit-switch' && pins.length >= 3) {
        connect(pins[0], pins[on ? 1 : 2], { isLoad: false, model: 'switch-contact' });
      } else if (['relay', 'timer-relay', 'timer', 'flickerRelay'].includes(item.componentId) && pins.length >= 5) {
        connect(pins[0], pins[1], { model: 'coil' });
        connect(pins[2], pins[on ? 4 : 3], { isLoad: false, model: 'relay-contact' });
      } else if (item.componentId === 'contactor' && pins.length >= 6) {
        if (on) { connect(pins[0], pins[3], { isLoad: false, model: 'contactor-contact' }); connect(pins[1], pins[4], { isLoad: false, model: 'contactor-contact' }); connect(pins[2], pins[5], { isLoad: false, model: 'contactor-contact' }); }
      } else if (item.componentId === 'mccb_3p' && pins.length >= 6) {
        if (on) { connect(pins[0], pins[3], { isLoad: false, model: 'breaker-contact' }); connect(pins[1], pins[4], { isLoad: false, model: 'breaker-contact' }); connect(pins[2], pins[5], { isLoad: false, model: 'breaker-contact' }); }
      } else if (item.componentId === 'floatlessSwitch' && pins.length >= 6) {
        connect(pins[3], pins[on ? 5 : 4], { isLoad: false, model: 'level-contact' });
      } else if (item.componentId === 'breaker' || item.componentId === 'emergency-stop') {
        if (on) connect(pins[0], pins[1], { isLoad: false, model: 'switch-contact' });
      } else if (on && pins.length >= 3) {
        // SPDT switches connect COM to the selected throw when switched ON.
        connect(pins[1], pins[2], { isLoad: false, model: 'switch-contact' });
      }
      return;
    }

    if (item.componentId === 'capacitor') return; // Open circuit after the DC charging transient.
    if (item.componentId === 'voltmeter') return; // A voltmeter is not a series current path.
    if (item.componentId === 'ammeter') {
      connect(pins[0], pins.at(-1), { isLoad: false, model: 'ammeter-shunt' });
      return;
    }
    if (['fuse', 'fuse_2p', 'fuse_holder'].includes(item.componentId)) {
      connect(pins[0], pins.at(-1), { isLoad: false, model: 'fuse-continuity' });
      return;
    }

    if (LAB_SIM_DIODE_IDS.has(item.componentId)) {
      const anode = pins.find(pin => pin.label === 'A') || pins[0];
      const cathode = pins.find(pin => pin.label === 'K') || pins[1];
      const led = item.componentId === 'led';
      connect(anode, cathode, { model: led ? 'led' : 'diode', forwardNode: anode.nodeId, reverseNode: cathode.nodeId, voltageDrop: led ? null : 0.7 });
      return;
    }

    if (item.componentId === 'resistor') {
      connect(pins[0], pins.at(-1), { model: 'resistor', resistance: Number(item.resistanceOhms) || null });
      return;
    }
    if (item.componentId === 'potentiometer' && pins.length >= 3) {
      connect(pins[0], pins[1], { model: 'potentiometer', resistance: null });
      connect(pins[1], pins[2], { model: 'potentiometer', resistance: null });
      return;
    }
    if (item.componentId === 'cds-sensor') {
      connect(pins[0], pins[1], { model: 'sensor-resistance', resistance: null });
      return;
    }
    if (item.componentId === 'servo-motor') {
      const power = pins.find(pin => pin.label === 'VCC') || pins[0];
      const ground = pins.find(pin => pin.label === 'GND') || pins[1];
      connect(power, ground, { model: 'servo' });
      return;
    }
    if (item.componentId === 'arduinoUno') {
      const power = pins.find(pin => pin.label === '5V');
      const ground = pins.find(pin => pin.label === 'GND');
      connect(power, ground, { model: 'controller-power' });
      return;
    }

    const isKnownLoad = LAB_SIM_LOAD_IDS.has(item.componentId) || /수동 소자|보호 소자|액추에이터|출력 소자/.test(component.category || '');
    // Unknown multi-pin parts get a qualitative terminal path so users can
    // inspect continuity, while their unknown electrical values stay blank.
    connect(pins[0], pins.length === 2 ? pins[1] : pins.at(-1), { model: isKnownLoad ? 'load' : 'generic', resistance: null });
  });
}

function findLabPath(start, goal, edges) {
  if (!start || !goal || start === goal) return null;
  const adjacency = new Map();
  edges.forEach(edge => {
    if (!adjacency.has(edge.from)) adjacency.set(edge.from, []);
    if (!adjacency.has(edge.to)) adjacency.set(edge.to, []);
    adjacency.get(edge.from).push({ edge, next: edge.to });
    adjacency.get(edge.to).push({ edge, next: edge.from });
  });
  const queue = [start];
  const previous = new Map([[start, null]]);
  for (let index = 0; index < queue.length && !previous.has(goal); index += 1) {
    const node = queue[index];
    (adjacency.get(node) || []).forEach(link => {
      if (previous.has(link.next)) return;
      previous.set(link.next, { node, edge: link.edge });
      queue.push(link.next);
    });
  }
  if (!previous.has(goal)) return null;
  const path = [];
  for (let node = goal; node !== start;) {
    const step = previous.get(node);
    path.unshift({ edge: step.edge, from: step.node, to: node });
    node = step.node;
  }
  return path;
}

function countLabPaths(start, goal, edges, limit = 2) {
  const adjacency = new Map();
  edges.forEach(edge => {
    if (!adjacency.has(edge.from)) adjacency.set(edge.from, []);
    if (!adjacency.has(edge.to)) adjacency.set(edge.to, []);
    adjacency.get(edge.from).push(edge.to);
    adjacency.get(edge.to).push(edge.from);
  });
  const visit = (node, seen) => {
    if (node === goal) return 1;
    let count = 0;
    for (const next of adjacency.get(node) || []) {
      if (seen.has(next)) continue;
      seen.add(next);
      count += visit(next, seen);
      seen.delete(next);
      if (count >= limit) return limit;
    }
    return count;
  };
  return visit(start, new Set([start]));
}

function findAllLabPaths(start, goal, edges, limit = 32) {
  const adjacency = new Map();
  edges.forEach(edge => {
    if (!adjacency.has(edge.from)) adjacency.set(edge.from, []);
    if (!adjacency.has(edge.to)) adjacency.set(edge.to, []);
    adjacency.get(edge.from).push({ node: edge.to, edge });
    adjacency.get(edge.to).push({ node: edge.from, edge });
  });
  const paths = [];
  const visit = (node, seen, path) => {
    if (paths.length >= limit) return;
    if (node === goal) { paths.push([...path]); return; }
    for (const next of adjacency.get(node) || []) {
      if (seen.has(next.node)) continue;
      seen.add(next.node);
      path.push({ edge: next.edge, from: node, to: next.node });
      visit(next.node, seen, path);
      path.pop();
      seen.delete(next.node);
      if (paths.length >= limit) return;
    }
  };
  visit(start, new Set([start]), []);
  return paths;
}

function hasLabServoCommandSignal(servoItem, wireEdges, circuitEdges, source) {
  const servoSignal = getLabSimulationPins(servoItem.instanceId).find(pin => pin.label === 'SIG');
  if (!servoSignal) return false;
  return labPlacedComponents.filter(item => item.componentId === 'arduinoUno').some(controller => {
    const pins = getLabSimulationPins(controller.instanceId);
    const power = pins.find(pin => pin.label === '5V');
    const ground = pins.find(pin => pin.label === 'GND');
    const connected = (a, b, graph) => a && b && (a === b || !!findLabPath(a, b, graph));
    const powered = connected(source.positive.nodeId, power?.nodeId, circuitEdges) && connected(ground?.nodeId, source.negative.nodeId, circuitEdges);
    const driven = pins.filter(pin => /^D\d+$/.test(pin.label)).some(output => connected(servoSignal.nodeId, output.nodeId, wireEdges));
    return Boolean(powered && driven);
  });
}

function setLabCircuitMetrics({ voltage = null, resistance = null, current = null } = {}) {
  const panel = document.getElementById('labCircuitMetrics');
  if (!panel) return;
  panel.hidden = false;
  document.getElementById('labMetricVoltage').textContent = voltage == null ? '—' : `${Number(voltage.toFixed(3))} V`;
  document.getElementById('labMetricResistance').textContent = resistance == null ? '미확인' : `${Number(resistance.toFixed(3))} Ω`;
  document.getElementById('labMetricCurrent').textContent = current == null ? '계산 불가' : `${Number((current * 1000).toFixed(3))} mA`;
}

function evaluateLabCircuit() {
  const sources = getLabSourceTerminals();
  flagDirectWireShorts(sources);
  const invalidWire = labWires.find(wire => wire.invalid);
  if (invalidWire) {
    return { state: 'ERROR', message: invalidWire.errorReason, badWireIds: new Set([invalidWire.id]), path: [], voltage: null };
  }
  if (!sources.length) {
    return { state: 'ERROR', message: '배터리(직류 전원)를 배치하고 연결해야 회로를 검사할 수 있습니다.', path: [], voltage: null };
  }
  if (sources.length > 1) {
    return { state: 'ERROR', message: '현재 시뮬레이터는 전원 하나의 회로 모델만 계산합니다. 전원을 하나만 남겨 주세요.', path: [], voltage: null };
  }
  const pendingPart = labPlacedComponents.find(item => {
    if (getLabSimulationSupport(item.componentId).level !== 'pending') return false;
    return labWires.some(wire => wire.from?.instanceId === item.instanceId || wire.to?.instanceId === item.instanceId);
  });
  if (pendingPart) {
    const component = VOLTAIC_DATA.components.find(part => part.id === pendingPart.componentId);
    return {
      state: 'ERROR',
      message: `${component?.nameKo || pendingPart.componentId} 부품은 아직 시뮬레이션 모델이 없습니다. 정상 작동으로 판정하지 않았습니다. 해당 부품 연결을 분리하고 구현된 부품으로 회로를 확인하세요.`,
      badComponentIds: new Set([pendingPart.instanceId]),
      path: [],
      voltage: null
    };
  }
  const source = sources[0];
  if (source.positive.nodeId === source.negative.nodeId) {
    return { state: 'ERROR', message: '배터리 양극과 음극 단자가 같은 브레드보드 연결 그룹에 놓여 단락되었습니다. 부품 위치를 옮기세요.', badComponentIds: new Set([source.item.instanceId]), path: [], voltage: source.voltage };
  }
  if (!source.voltage) {
    return { state: 'ERROR', message: '전원의 출력 전압을 데이터에서 확인할 수 없어 수치 시뮬레이션을 중단했습니다.', path: [], voltage: null };
  }
  const edges = [];
  labWires.filter(wire => !wire.invalid).forEach(wire => {
    const endpoints = labWireEndpoints(wire);
    if (endpoints) edges.push({ from: endpoints.from, to: endpoints.to, kind: 'wire', wireId: wire.id, isLoad: false });
  });
  addLabInternalEdges(edges);
  const path = findLabPath(source.positive.nodeId, source.negative.nodeId, edges);
  if (!path) return { state: 'OPEN LOOP', message: '회로가 끊겨 있습니다. 배터리 양극에서 부하를 거쳐 음극까지 이어지는 경로를 확인하세요.', path: [], voltage: source.voltage };
  const paths = findAllLabPaths(source.positive.nodeId, source.negative.nodeId, edges);
  const threePhaseMotor = labPlacedComponents.find(item => item.componentId === 'acMotor3p' && labWires.some(wire => wire.from.instanceId === item.instanceId || wire.to.instanceId === item.instanceId));
  if (threePhaseMotor) {
    return { state: 'ERROR', message: '3상 AC 모터는 3상 교류 전원이 필요합니다. 현재 작업판의 배터리 DC 모델로는 안전하게 구동할 수 없습니다.', badComponentIds: new Set([threePhaseMotor.instanceId]), path: [], voltage: source.voltage };
  }
  const loads = paths.flat().filter(step => step.edge.isLoad);
  if (!loads.length) {
    const wireIds = path.map(step => step.edge.wireId).filter(Boolean);
    if (wireIds.length) {
      const culprit = wireIds.at(-1);
      const wire = labWires.find(item => item.id === culprit);
      if (wire) {
        wire.invalid = true;
        wire.errorReason = '부하 소자 없이 전원 양극과 음극이 직접 이어져 단락되었습니다.';
      }
    }
    return { state: 'ERROR', message: '부하(저항, LED, 모터 등) 없이 전원 양극과 음극이 연결되어 단락되었습니다. 전류 흐름을 중지했습니다.', badWireIds: new Set(wireIds), path: [], voltage: source.voltage };
  }
  const reverseDiode = paths.flat().find(step => ['led', 'diode'].includes(step.edge.model) && step.from !== step.edge.forwardNode);
  if (reverseDiode) {
    const badPath = paths.find(candidate => candidate.includes(reverseDiode)) || path;
    const wireIds = new Set(badPath.map(step => step.edge.wireId).filter(Boolean));
    return { state: 'ERROR', message: `${reverseDiode.edge.model === 'led' ? 'LED' : '다이오드'} 극성이 반대입니다. 전원 양극이 A(애노드), 음극이 K(캐소드) 쪽에 오도록 연결하세요.`, badWireIds: wireIds, badComponentIds: new Set([reverseDiode.edge.instanceId]), path: badPath, voltage: source.voltage };
  }
  const servo = paths.flat().find(step => step.edge.model === 'servo');
  if (servo && !hasLabServoCommandSignal(labPlacedComponents.find(item => item.instanceId === servo.edge.instanceId), edges.filter(edge => edge.kind === 'wire'), edges, source)) {
    return { state: 'ERROR', message: '서보 모터의 전원 경로는 닫혔지만 제어 신호가 없습니다. Arduino 출력 핀을 서보의 SIG 단자에 연결하세요.', badComponentIds: new Set([servo.edge.instanceId]), path, voltage: source.voltage };
  }
  const unknownResistor = loads.find(step => step.edge.model === 'resistor' && !step.edge.resistance);
  const resistorEdges = loads.filter(step => step.edge.model === 'resistor' && step.edge.resistance);
  const hasSinglePath = countLabPaths(source.positive.nodeId, source.negative.nodeId, edges) === 1;
  const resistance = hasSinglePath && resistorEdges.length === loads.length && !unknownResistor
    ? resistorEdges.reduce((total, step) => total + step.edge.resistance, 0)
    : null;
  const current = hasSinglePath && resistance && loads.every(step => step.edge.model === 'resistor') ? source.voltage / resistance : null;
  return {
    state: 'CLOSED LOOP',
    message: current == null
      ? '폐회로가 확인되어 전류 흐름을 표시합니다. 부품의 저항 또는 동작 특성이 지정되지 않은 항목은 전류 수치를 표시하지 않습니다.'
      : '폐회로가 확인되었습니다. 표시된 전류는 배터리 전압과 선택한 저항값으로 계산한 이상적인 회로값입니다.',
    path,
    paths,
    voltage: source.voltage,
    resistance,
    current,
    unknownResistor
  };
}

function applyLabCircuitResult(result, { animate = false } = {}) {
  labSimulationResult = result;
  labPoweredComponentIds = new Set();
  labErrorComponentIds = new Set(result.badComponentIds || []);
  labFlowWireIds = new Set();
  labWireFlowDirections = new Map();
  const status = document.getElementById('labCircuitStatus');
  if (status) {
    status.textContent = result.state;
    status.dataset.state = result.state.toLowerCase().replaceAll(' ', '-');
  }
  const hasMetrics = result.voltage != null || result.resistance != null || result.current != null;
  document.getElementById('labCircuitMetrics').hidden = !hasMetrics;
  if (hasMetrics) setLabCircuitMetrics(result);
  if (result.state === 'CLOSED LOOP' && animate) {
    labPoweredComponentIds.add(getLabSourceTerminals()[0]?.item.instanceId);
    (result.paths || [result.path || []]).flat().forEach(step => {
      if (step.edge.instanceId) labPoweredComponentIds.add(step.edge.instanceId);
      if (!step.edge.wireId) return;
      labFlowWireIds.add(step.edge.wireId);
      const endpoints = labWireEndpoints(labWires.find(wire => wire.id === step.edge.wireId));
      labWireFlowDirections.set(step.edge.wireId, endpoints && step.from === endpoints.from ? 1 : -1);
    });
  }
  if (result.badWireIds) {
    labWires.forEach(wire => {
      if (result.badWireIds.has(wire.id)) {
        wire.invalid = true;
        wire.errorReason = result.message;
      }
    });
  }
  renderPlacedComponents();
  renderCircuitWires();
  setLabMessage(result.message);
}

function runLabCircuitSimulation() {
  labSimulationRunning = false;
  const result = evaluateLabCircuit();
  if (result.state === 'CLOSED LOOP') labSimulationRunning = true;
  applyLabCircuitResult(result, { animate: labSimulationRunning });
  if (typeof afterLabCircuitSimulation === 'function') afterLabCircuitSimulation(result);
}

function stopLabCircuitSimulation({ resetStatus = false } = {}) {
  labSimulationRunning = false;
  labPoweredComponentIds = new Set();
  labFlowWireIds = new Set();
  labWireFlowDirections = new Map();
  if (labWireStart) cancelWireConnection();
  renderPlacedComponents();
  renderCircuitWires();
  if (resetStatus) {
    labSimulationResult = null;
    labErrorComponentIds = new Set();
    document.getElementById('labCircuitStatus').textContent = 'READY';
    document.getElementById('labCircuitStatus').dataset.state = 'ready';
    document.getElementById('labCircuitMetrics').hidden = true;
  } else {
    setLabMessage('시뮬레이션을 정지했습니다.');
  }
}

function recheckLabCircuitIfRunning() {
  if (!labSimulationRunning && !labSimulationResult && !labWires.some(wire => wire.invalid)) return;
  const result = evaluateLabCircuit();
  if (labSimulationRunning && result.state !== 'CLOSED LOOP') {
    labSimulationRunning = false;
    labPoweredComponentIds = new Set();
    labFlowWireIds = new Set();
    labWireFlowDirections = new Map();
  }
  applyLabCircuitResult(result, { animate: labSimulationRunning });
  if (typeof afterLabCircuitSimulation === 'function') afterLabCircuitSimulation(result);
}

document.addEventListener('DOMContentLoaded', () => {
  const resistorSelect = document.getElementById('labResistorValue');
  resistorSelect?.addEventListener('change', () => {
    const item = labPlacedComponents.find(part => part.instanceId === labActivePlacedId);
    if (!item || item.componentId !== 'resistor') return;
    const nextValue = Number(resistorSelect.value) || null;
    if (item.resistanceOhms !== nextValue) recordLabHistory();
    item.resistanceOhms = nextValue;
    saveLabWorkspace();
    recheckLabCircuitIfRunning();
  });
  document.getElementById('labSwitchToggle')?.addEventListener('click', () => {
    const item = labPlacedComponents.find(part => part.instanceId === labActivePlacedId);
    if (!item || !isLabSwitchComponent(item.componentId)) return;
    const hadAnalysis = !!labSimulationResult;
    recordLabHistory();
    item.switchOn = !getLabSwitchState(item);
    saveLabWorkspace();
    const component = VOLTAIC_DATA.components.find(part => part.id === item.componentId);
    if (component) updateLabComponentControls(item, component);
    renderPlacedComponents();
    renderCircuitWires();
    recheckLabCircuitIfRunning();
    if (!hadAnalysis && !labSimulationRunning) setLabMessage(`스위치를 ${item.switchOn ? 'ON' : 'OFF'}으로 바꿨습니다. 실행 버튼을 눌러 회로를 검사하세요.`);
  });
});
