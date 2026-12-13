(() => {
  const OPEN_RESISTANCE = 1e12;
  const LEAK_CONDUCTANCE = 1e-12;

  const keyFor = (a, b) => [a, b].sort().join('|');
  const componentTerminals = (part) => {
    if (part.type === 'led' || part.type === 'diode') return [`${part.id}_A`, `${part.id}_K`];
    if (part.type === 'servo') return [`${part.id}_V`, `${part.id}_G`];
    return [`${part.id}_L`, `${part.id}_R`];
  };
  const resistanceFromSpec = (spec, fallback) => {
    const kiloOhms = spec.match(/([\d.]+)\s*kΩ/i);
    if (kiloOhms) return Number(kiloOhms[1]) * 1000;
    const ohms = spec.match(/([\d,]+)\s*Ω/);
    return ohms ? Number(ohms[1].replaceAll(',', '')) : fallback;
  };

  function solveLinear(matrix, rhs) {
    const n = rhs.length;
    for (let column = 0; column < n; column++) {
      let pivot = column;
      for (let row = column + 1; row < n; row++) {
        if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
      }
      if (Math.abs(matrix[pivot][column]) < 1e-18) throw new Error('회로 행렬을 계산할 수 없어요.');
      [matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
      [rhs[column], rhs[pivot]] = [rhs[pivot], rhs[column]];
      const scale = matrix[column][column];
      for (let j = column; j < n; j++) matrix[column][j] /= scale;
      rhs[column] /= scale;
      for (let row = 0; row < n; row++) {
        if (row === column) continue;
        const factor = matrix[row][column];
        if (Math.abs(factor) < 1e-20) continue;
        for (let j = column; j < n; j++) matrix[row][j] -= factor * matrix[column][j];
        rhs[row] -= factor * rhs[column];
      }
    }
    return rhs;
  }

  function simulate(input) {
    const { mission, points, connections, voltage, resistance, sensorLight, capacitorCharge, powered, switchClosed, buttonPressed, stopClosed, relayEnergized } = input;
    const parent = new Map(Object.keys(points).map((id) => [id, id]));
    const find = (id) => {
      if (!parent.has(id)) parent.set(id, id);
      const p = parent.get(id);
      if (p !== id) parent.set(id, find(p));
      return parent.get(id);
    };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(rb, ra); };
    for (const wire of connections) {
      const [a, b] = wire.split('|');
      if (a && b) union(a, b);
    }

    const batteryMinus = find('BAT-');
    const netIds = new Map([[batteryMinus, 0]]);
    let nextNode = 1;
    for (const id of parent.keys()) {
      const root = find(id);
      if (!netIds.has(root)) netIds.set(root, nextNode++);
    }
    const nodeFor = (id) => netIds.get(find(id)) ?? 0;
    const batteryPlus = nodeFor('BAT+');
    const batteryGround = nodeFor('BAT-');
    const diodeParts = mission.parts.filter((part) => part.type === 'led' || part.type === 'diode');
    const conducting = new Set();
    let solved = null;

    for (let iteration = 0; iteration < 16; iteration++) {
      const internalNodes = new Map();
      let totalNodes = nextNode;
      const allocateNode = () => totalNodes++;
      const batteryInternal = allocateNode();
      for (const diode of diodeParts) if (conducting.has(diode.id)) internalNodes.set(diode.id, allocateNode());
      const sourceCount = 1 + internalNodes.size;
      const nodeUnknowns = totalNodes - 1;
      const size = nodeUnknowns + sourceCount;
      const matrix = Array.from({ length: size }, () => Array(size).fill(0));
      const rhs = Array(size).fill(0);
      const nodeIndex = (id) => id === 0 ? -1 : id - 1;
      const stampResistor = (a, b, ohms) => {
        const g = 1 / Math.max(ohms, 1e-9), ia = nodeIndex(a), ib = nodeIndex(b);
        if (ia >= 0) matrix[ia][ia] += g;
        if (ib >= 0) matrix[ib][ib] += g;
        if (ia >= 0 && ib >= 0) { matrix[ia][ib] -= g; matrix[ib][ia] -= g; }
      };
      let sourceIndex = 0;
      const stampVoltageSource = (positive, negative, volts) => {
        const k = nodeUnknowns + sourceIndex++, ip = nodeIndex(positive), inn = nodeIndex(negative);
        if (ip >= 0) { matrix[ip][k] += 1; matrix[k][ip] += 1; }
        if (inn >= 0) { matrix[inn][k] -= 1; matrix[k][inn] -= 1; }
        rhs[k] = volts;
        return k;
      };
      for (let node = 1; node < totalNodes; node++) matrix[nodeIndex(node)][nodeIndex(node)] += LEAK_CONDUCTANCE;

      const batteryInternalR = voltage >= 9 ? 1.5 : voltage >= 6 ? 0.6 : voltage >= 3 ? 0.3 : 0.15;
      stampResistor(batteryPlus, batteryInternal, batteryInternalR);
      const batterySourceIndex = stampVoltageSource(batteryInternal, batteryGround, voltage);
      const componentModels = new Map();

      for (const part of mission.parts) {
        const [terminalA, terminalB] = componentTerminals(part);
        const a = nodeFor(terminalA), b = nodeFor(terminalB);
        let ohms = null;
        if (part.type === 'resistor') {
          ohms = mission.compareResistance && part.id === 'R1' ? resistance : mission.resistor && !mission.fixedResistance && part.id === 'R1' ? resistance : resistanceFromSpec(part.spec, 330);
        } else if (part.type === 'potentiometer') ohms = Math.max(1, resistance || mission.resistor || 1000);
        else if (part.type === 'cds') ohms = 120 + (100 - sensorLight) * 8;
        else if (part.type === 'switch') ohms = switchClosed ? 0.05 : OPEN_RESISTANCE;
        else if (part.type === 'button') ohms = mission.controls === 'latch' ? OPEN_RESISTANCE : buttonPressed ? 0.05 : OPEN_RESISTANCE;
        else if (part.type === 'stopButton') ohms = stopClosed ? 0.05 : OPEN_RESISTANCE;
        else if (part.type === 'relayContact') ohms = relayEnergized ? 0.05 : OPEN_RESISTANCE;
        else if (part.type === 'fuse') ohms = 0.1;
        else if (part.type === 'ammeter') ohms = 0.01;
        else if (part.type === 'voltmeter') ohms = 1e7;
        else if (part.type === 'lamp' || part.type === 'motor' || part.type === 'buzzer' || part.type === 'relay' || part.type === 'servo') {
          const ratedV = part.type === 'motor' ? 3 : part.type === 'buzzer' ? 3 : part.type === 'relay' ? 5 : part.type === 'servo' ? 5 : voltage;
          const ratedA = mission.ratedCurrent ? mission.ratedCurrent / 1000 : part.type === 'lamp' ? 0.1 : part.type === 'motor' ? 0.15 : part.type === 'buzzer' ? 0.015 : part.type === 'relay' ? 0.035 : 0.18;
          ohms = ratedV / ratedA;
        } else if (part.type === 'capacitor') {
          const charge = Math.max(0, Math.min(0.95, capacitorCharge));
          const base = mission.resistor || 330;
          ohms = charge < 0.001 ? 0.05 : base * charge / (1 - charge);
        }

        if (part.type === 'led' || part.type === 'diode') {
          const forward = part.type === 'led' ? (mission.ledDrop || 2.2) : (mission.diodeDrop || 0.7);
          componentModels.set(part.id, { part, a, b, terminalA, terminalB, forward, internal: internalNodes.get(part.id), conducting: conducting.has(part.id) });
          if (conducting.has(part.id)) {
            const internal = internalNodes.get(part.id);
            stampResistor(a, internal, 0.1);
            const k = stampVoltageSource(internal, b, forward);
            const model = componentModels.get(part.id);
            model.sourceIndex = k;
          } else stampResistor(a, b, OPEN_RESISTANCE);
        } else if (ohms !== null) {
          stampResistor(a, b, ohms);
          componentModels.set(part.id, { part, a, b, terminalA, terminalB, ohms });
        }
      }

      const values = solveLinear(matrix, rhs);
      const nodeVoltage = (id) => id === 0 ? 0 : values[nodeIndex(id)];
      const batteryCurrent = -values[batterySourceIndex];
      solved = { values, nodeVoltage, nodeFor, batteryCurrent, batteryVoltage: nodeVoltage(batteryPlus) - nodeVoltage(batteryGround), componentModels, totalNodes, nodeIndex };
      let changed = false;
      for (const model of componentModels.values()) {
        if (!model.forward) continue;
        const volts = solved.nodeVoltage(model.a) - solved.nodeVoltage(model.b);
        const amps = model.conducting ? (solved.nodeVoltage(model.a) - solved.nodeVoltage(model.internal)) / 0.1 : 0;
        if (!model.conducting && volts > model.forward + 0.01) { conducting.add(model.part.id); changed = true; }
        else if (model.conducting && amps < -1e-6) { conducting.delete(model.part.id); changed = true; }
      }
      if (!changed) break;
    }

    const results = {};
    for (const model of solved.componentModels.values()) {
      const voltageAcross = solved.nodeVoltage(model.a) - solved.nodeVoltage(model.b);
      const current = model.forward
        ? model.conducting ? (solved.nodeVoltage(model.a) - solved.nodeVoltage(model.internal)) / 0.1 : 0
        : voltageAcross / model.ohms;
      results[model.part.id] = { voltage: voltageAcross, current, power: voltageAcross * current, conducting: model.conducting };
    }
    const totalCurrent = Math.max(0, solved.batteryCurrent);
    const result = {
      voltage: solved.batteryVoltage,
      current: totalCurrent,
      resistance: totalCurrent > 1e-9 ? solved.batteryVoltage / totalCurrent : Infinity,
      power: solved.batteryVoltage * totalCurrent,
      components: results,
      nodeVoltages: Object.fromEntries(Object.keys(points).map((id) => [id, solved.nodeVoltage(solved.nodeFor(id))])),
      diagnostics: []
    };

    if (powered && input.allConnected && switchClosed === false && mission.controls === 'switch') {
      result.diagnostics.push({ level: 'info', code: 'circuit-off', title: '스위치가 열려 있어요.', message: '스위치를 닫으면 전류가 다시 흐릅니다.' });
    }
    if (powered && input.allConnected && result.current < 0.00001) {
      result.diagnostics.push({ level: 'warning', code: 'open-circuit', title: '전류가 흐르지 않아요.', message: '스위치 접점과 배선이 모두 닫혔는지 확인해 주세요.' });
    }
    const batteryLimit = voltage >= 9 ? 0.5 : voltage >= 6 ? 1 : 1;
    if (result.current > batteryLimit) result.diagnostics.push({ level: 'error', code: 'short-circuit', title: '전원에 과전류가 흐르고 있어요.', message: `전류 ${(result.current * 1000).toFixed(1)}mA가 권장 범위를 넘습니다. 전원 양극과 음극 사이의 부하·저항 연결을 확인해 주세요.`, componentIds: ['BT1'] });
    for (const part of mission.parts) {
      const measured = results[part.id];
      if (!measured) continue;
      if (part.type === 'led' && measured.voltage < -0.1) result.diagnostics.push({ level: 'error', code: 'led-reversed', title: 'LED 극성이 반대로 연결됐어요.', message: `${part.id}의 애노드(A)를 양극 쪽, 캐소드(K)를 음극 쪽에 연결해 주세요.`, componentIds: [part.id] });
      else if (part.type === 'diode' && measured.voltage < -0.1 && !mission.reverseBiasedDiodes?.includes(part.id)) result.diagnostics.push({ level: 'warning', code: 'diode-reversed', title: '다이오드 방향을 확인해 주세요.', message: `${part.id}는 애노드(A)에서 캐소드(K) 방향으로 전류가 흐릅니다.`, componentIds: [part.id] });
      if (part.type === 'led' && measured.current > 0.03) result.diagnostics.push({ level: 'error', code: 'led-overcurrent', title: 'LED에 전류가 너무 많이 흘러요.', message: `현재 ${(measured.current * 1000).toFixed(1)}mA입니다. 직렬 보호 저항을 추가하거나 저항값을 높여 주세요.`, componentIds: [part.id] });
      if (part.type === 'resistor' && measured.power > 0.25) result.diagnostics.push({ level: 'warning', code: 'over-power', title: '저항 정격을 넘을 수 있어요.', message: `${part.id}가 약 ${measured.power.toFixed(2)}W를 소비합니다. 전류를 줄이거나 정격이 높은 저항을 사용하세요.`, componentIds: [part.id] });
      if (part.type === 'motor' && Math.abs(measured.voltage) > 6) result.diagnostics.push({ level: 'warning', code: 'motor-overvoltage', title: '모터 정격 전압을 넘었어요.', message: '교육용 DC 모터에는 3–6V 범위의 전원을 사용해 주세요.', componentIds: [part.id] });
      if (part.type === 'fuse' && Math.abs(measured.current) > 0.5) result.diagnostics.push({ level: 'warning', code: 'fuse-blown', title: '퓨즈 정격을 초과했어요.', message: '전류가 퓨즈 정격을 넘었습니다. 부하와 전원 전압을 확인해 주세요.', componentIds: [part.id] });
    }
    return result;
  }

  window.VoltaicCircuitSolver = { simulate };
})();
