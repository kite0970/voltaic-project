(() => {
  'use strict';

  const missions = [
    {
      id: 'b1', title: 'LED 조명 만들기', subtitle: '저항과 LED로 폐회로를 완성해요', time: '10분',
      principle: '전류는 배터리 양극에서 출발해 저항과 LED를 지나 음극으로 돌아와요. 이어진 경로가 닫히면 LED가 켜져요.',
      parts: [{ id: 'R1', name: '저항', spec: '330Ω 1/4W', type: 'resistor' }, { id: 'LED1', name: 'LED', spec: '5mm 초록 LED', type: 'led' }, { id: 'SW1', name: '스위치', spec: '열고 닫는 접점', type: 'switch' }],
      edges: [['BAT+', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'SW1_L'], ['SW1_R', 'BAT-']],
      steps: ['9V 배터리의 양극(+)을 330Ω 저항에 연결해요.', '저항의 반대쪽을 LED 긴 다리(애노드, +)에 연결해요.', 'LED 짧은 다리(캐소드, −)를 스위치에 연결해요.', '스위치의 반대쪽을 배터리 음극(−)에 연결하고 실행해요.'],
      resistor: 330, leds: 1, controls: 'switch'
    },
    {
      id: 'b2', title: '버튼으로 LED 켜기', subtitle: '누르는 동안만 닫히는 버튼 회로', time: '15분',
      principle: '푸시 버튼은 평소에 열려 있어요. 회로를 실행한 뒤 버튼을 누르면 접점이 닫혀 전류가 흐르고, 놓으면 다시 멈춰요.',
      parts: [{ id: 'PB1', name: '푸시 버튼', spec: '상시 개방 · PB1', type: 'button' }, { id: 'R1', name: '저항', spec: '330Ω 1/4W', type: 'resistor' }, { id: 'LED1', name: 'LED', spec: '5mm 초록 LED', type: 'led' }],
      edges: [['BAT+', 'PB1_L'], ['PB1_R', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'BAT-']],
      steps: ['배터리 양극(+)을 푸시 버튼의 한쪽 단자에 연결해요.', '버튼의 반대쪽 단자를 저항에 연결해요.', '저항의 반대쪽을 LED 긴 다리(애노드, +)에 연결해요.', 'LED 짧은 다리(캐소드, −)를 배터리 음극(−)에 연결해 실행해요.'],
      resistor: 330, leds: 1, controls: 'button'
    },
    {
      id: 'b3', title: '직렬 회로 이해하기', subtitle: '두 LED가 하나의 전류 경로를 나눠 써요', time: '15분',
      principle: '직렬 회로에는 전류가 흐르는 길이 하나뿐이에요. LED 사이 전선이나 스위치가 열리면 회로 전체의 전류가 멈춰 두 LED가 모두 꺼져요.',
      parts: [{ id: 'R1', name: '저항', spec: '220Ω 1/4W', type: 'resistor' }, { id: 'LED1', name: 'LED 1', spec: '5mm 초록 LED', type: 'led' }, { id: 'LED2', name: 'LED 2', spec: '5mm 아쿠아 LED', type: 'led' }, { id: 'SW1', name: '스위치', spec: '열고 닫는 접점', type: 'switch' }],
      edges: [['BAT+', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'LED2_A'], ['LED2_K', 'SW1_L'], ['SW1_R', 'BAT-']],
      steps: ['배터리 양극(+)을 220Ω 저항에 연결해요.', '저항을 첫 번째 LED의 긴 다리(애노드, +)에 연결해요.', '첫 LED의 짧은 다리를 두 번째 LED의 긴 다리에 연결해요.', '두 번째 LED의 짧은 다리를 스위치 입력에 연결해요.', '스위치 출력을 배터리 음극(−)에 연결해요.'],
      resistor: 220, leds: 2, controls: 'switch'
    },
    {
      id: 'b4', title: '저항과 전류 비교하기', subtitle: '전류계를 넣고 저항값에 따른 전류를 비교해요', time: '10분',
      principle: '전류계는 회로에 직렬로 연결해요. 전압을 그대로 두고 저항을 바꾸면 전류계 값이 달라지는 것을 확인할 수 있어요.',
      parts: [{ id: 'R1', name: '저항', spec: '220Ω · 330Ω · 1kΩ 선택', type: 'resistor' }, { id: 'LED1', name: 'LED', spec: '5mm 초록 LED', type: 'led' }, { id: 'AM1', name: '전류계', spec: 'DC 0–10A · 직렬 연결', type: 'ammeter' }, { id: 'SW1', name: '스위치', spec: '열고 닫는 접점', type: 'switch' }],
      edges: [['BAT+', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'AM1_L'], ['AM1_R', 'SW1_L'], ['SW1_R', 'BAT-']],
      steps: ['배터리 양극(+)을 저항 입력에 연결해요.', '저항 출력을 LED 긴 다리(애노드, +)에 연결해요.', 'LED 짧은 다리(캐소드, −)를 전류계 입력에 연결해요.', '전류계 출력을 스위치 입력에 연결해요.', '스위치 출력을 배터리 음극(−)에 연결해요.', 'PB1을 눌러 기본 전류를 기록하고, PB2로 멈춘 뒤 저항을 1kΩ으로 바꾸어 다시 실행해 비교해요.'],
      resistor: 330, leds: 1, controls: 'switch', compareResistance: true,
      stepKinds: ['wire', 'wire', 'wire', 'wire', 'wire', 'compare']
    },
    {
      id: 'b5', title: '끊어진 전선 찾기', subtitle: '전류계로 끊긴 구간을 찾아 복구해요', time: '10분',
      principle: '직렬 회로가 끊기면 전류계는 0을 가리켜요. 이번 회로에서는 전류계와 퓨즈 사이 연결을 열어 보고, 강조된 단자를 확인해 복구해요.',
      parts: [{ id: 'R1', name: '저항', spec: '330Ω 1/4W', type: 'resistor' }, { id: 'LED1', name: 'LED', spec: '5mm 초록 LED', type: 'led' }, { id: 'AM1', name: '전류계', spec: 'DC 0–10A', type: 'ammeter' }, { id: 'F1', name: '퓨즈', spec: '회로 보호용 · 직렬 연결', type: 'fuse' }, { id: 'SW1', name: '스위치', spec: '열고 닫는 접점', type: 'switch' }],
      edges: [['BAT+', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'AM1_L'], ['AM1_R', 'F1_L'], ['F1_R', 'SW1_L'], ['SW1_R', 'BAT-']],
      steps: ['배터리 양극(+), 저항, LED, 전류계, 퓨즈, 스위치, 배터리 음극(−)을 순서대로 연결해요.', 'PB1을 눌러 LED가 켜지고 전류계가 움직이는지 확인해요.', '전류계와 퓨즈 사이 전선을 눌러 제거해요.', 'PB1을 눌러 열린 회로와 0mA 표시를 확인하고 강조된 두 단자를 찾아요.', '전류계 출력과 퓨즈 입력을 다시 연결해요.', 'PB1을 눌러 LED와 전류계가 돌아왔는지 확인해요.'],
      resistor: 330, leds: 1, controls: 'switch', diagnoseOpenCircuit: true,
      stepKinds: ['build', 'initial-run', 'break', 'diagnose', 'repair', 'final-run']
    },
    {
      id: 'b6', title: '미니 램프 켜기', subtitle: '3V 전원과 슬라이드 스위치로 램프를 제어해요', time: '10분',
      principle: '미니 램프는 LED와 달리 극성이 없는 부하예요. 정격 범위의 3V 전원으로 연결하고 스위치를 열고 닫으며 빛이 바뀌는지 확인해요.',
      parts: [{ id: 'SW1', name: '슬라이드 스위치', spec: 'SPDT · 회로 ON/OFF', type: 'switch' }, { id: 'L1', name: '미니어처 램프', spec: 'E10 · 2.5–6V', type: 'lamp' }],
      edges: [['BAT+', 'SW1_L'], ['SW1_R', 'L1_L'], ['L1_R', 'BAT-']],
      steps: ['3V 배터리 양극(+)을 슬라이드 스위치 입력에 연결해요.', '스위치 출력을 램프 한쪽 단자에 연결해요.', '램프의 반대쪽을 배터리 음극(−)에 연결해요.', 'PB1을 눌러 램프가 켜지는지 확인하고 스위치를 열어 꺼지는지 살펴봐요.'],
      resistor: null, leds: 0, loadKind: 'lamp', defaultVoltage: 3, voltageOptions: [3, 6], ratedCurrent: 100, controls: 'switch',
      stepKinds: ['wire', 'wire', 'wire', 'run']
    },
    {
      id: 'b7', title: 'DC 모터 돌리기', subtitle: '모터 회로를 연결하고 스위치로 멈춰요', time: '10분',
      principle: 'DC 모터는 전기 에너지를 회전 운동으로 바꿔요. 정격 범위의 3V에서 회로를 실행하고 스위치를 열 때 회전과 전류가 멈추는지 확인해요.',
      parts: [{ id: 'SW1', name: '슬라이드 스위치', spec: 'SPDT · 회로 ON/OFF', type: 'switch' }, { id: 'M1', name: 'DC 모터', spec: '130 타입 · 3–6V', type: 'motor' }],
      edges: [['BAT+', 'SW1_L'], ['SW1_R', 'M1_L'], ['M1_R', 'BAT-']],
      steps: ['3V 배터리 양극(+)을 스위치 입력에 연결해요.', '스위치 출력을 모터 한쪽 단자에 연결해요.', '모터의 반대쪽을 배터리 음극(−)에 연결해요.', 'PB1을 눌러 모터가 도는지 확인하고 스위치를 열어 멈춰요.'],
      resistor: null, leds: 0, loadKind: 'motor', defaultVoltage: 3, voltageOptions: [3, 6], ratedCurrent: 150, controls: 'switch',
      stepKinds: ['wire', 'wire', 'wire', 'run']
    },
    {
      id: 'b8', title: '다이오드 방향 확인하기', subtitle: '다이오드와 LED의 극성을 도면에서 구분해요', time: '10분',
      principle: '다이오드는 애노드에서 캐소드 방향으로 전류가 흐르는 부품이에요. 저항과 LED를 포함한 직렬 회로에서 다이오드의 방향 표시를 확인해요.',
      parts: [{ id: 'D1', name: '정류 다이오드', spec: '1N4007 · A에서 K 방향', type: 'diode' }, { id: 'R1', name: '저항', spec: '330Ω 1/4W', type: 'resistor' }, { id: 'LED1', name: 'LED', spec: '5mm 초록 LED', type: 'led' }, { id: 'SW1', name: '스위치', spec: '열고 닫는 접점', type: 'switch' }],
      edges: [['BAT+', 'D1_A'], ['D1_K', 'R1_L'], ['R1_R', 'LED1_A'], ['LED1_K', 'SW1_L'], ['SW1_R', 'BAT-']],
      steps: ['배터리 양극(+)을 다이오드 애노드(A)에 연결해요.', '다이오드 캐소드(K)를 저항 입력에 연결해요.', '저항 출력을 LED 애노드(A)에 연결해요.', 'LED 캐소드(K)를 스위치 입력에, 스위치 출력을 배터리 음극(−)에 연결해요.', 'PB1을 눌러 다이오드의 A→K 방향으로 전류가 흐르는지 확인해요.'],
      resistor: 330, leds: 1, diodeDrop: 0.7, voltageOptions: [6, 9], controls: 'switch',
      stepKinds: ['wire', 'wire', 'wire', 'wire', 'run']
    }
  ];

  const $ = (selector) => document.querySelector(selector);
  const svg = $('#circuitBoard');
  const boardFrame = document.querySelector('.drawing-frame');
  let activeIndex = Math.max(0, missions.findIndex((m) => m.id === new URLSearchParams(location.search).get('mission')));
  let connections = new Set();
  let selectedTerminal = null;
  let powered = false;
  let switchClosed = true;
  let buttonPressed = false;
  let voltage = 9;
  let resistance = missions[activeIndex].resistor;
  let causeFocus = false;
  let points = {};
  let lessonProgress = {};

  const edgeKey = (a, b) => [a, b].sort().join('|');
  const hasEdge = (edge) => connections.has(edgeKey(edge[0], edge[1]));
  const allConnected = () => missions[activeIndex].edges.every(hasEdge);
  const expectedEdge = (a, b) => missions[activeIndex].edges.find((edge) => edgeKey(edge[0], edge[1]) === edgeKey(a, b));
  const escapeText = (value) => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

  function setStatus(kind, title, message, count = '') {
    const strip = $('#statusStrip');
    strip.className = `status-strip ${kind}`;
    $('#statusTitle').textContent = title;
    $('#statusMessage').textContent = message;
    $('#statusCount').textContent = count;
    $('#statusStrip .status-shape').textContent = kind === 'success' ? '✓' : kind === 'warning' ? '!' : 'i';
  }

  function partCenter(index, count) {
    const layouts = { 2: [360, 720], 3: [250, 520, 790], 4: [185, 400, 615, 830], 5: [230, 400, 570, 740, 910] };
    const xs = layouts[count] || [250, 520, 790];
    return xs[index];
  }

  function terminalGroup(id, x, y, label) {
    points[id] = { x, y, label };
    return `<g class="terminal-hit" data-terminal="${id}" role="button" tabindex="0" aria-label="${escapeText(label)} 단자 선택"><circle class="terminal-hit-target" cx="${x}" cy="${y}" r="16"/><circle class="terminal unconnected" cx="${x}" cy="${y}" r="7"/><text class="pin-label" x="${x}" y="${y + 23}">${escapeText(label)}</text></g>`;
  }

  function legacyComponentMarkup(part, x) {
    const leftId = `${part.id}_L`, rightId = `${part.id}_R`, y = 170;
    const designator = `<text class="component-designator" x="${x}" y="94">${escapeText(part.id)}</text>`;
    if (part.type === 'resistor') return `<g class="component-group" data-component="${part.id}">${designator}<line class="component-mark" x1="${x - 58}" y1="${y}" x2="${x - 34}" y2="${y}"/><rect class="component-body component-fill" x="${x - 34}" y="${y - 14}" width="68" height="28" rx="8"/><path class="resistor-band" d="M${x - 18} ${y - 13}v26m12-26v26m12-26v26"/><line class="component-mark" x1="${x + 34}" y1="${y}" x2="${x + 58}" y2="${y}"/><text class="component-text" x="${x}" y="${y + 42}">저항 · ${resistance}Ω</text>${terminalGroup(leftId, x - 58, y, '입력')}${terminalGroup(rightId, x + 58, y, '출력')}</g>`;
    if (part.type === 'led') return `<g class="component-group" data-component="${part.id}">${designator}<line class="component-mark" x1="${x - 58}" y1="${y}" x2="${x - 22}" y2="${y}"/><circle class="component-body component-fill led-lens" cx="${x}" cy="${y}" r="22"/><path class="component-mark" d="M${x - 8} ${y - 10}v20m0-10h18m0-12v24"/><path class="component-mark" d="M${x + 2} ${y - 30}l10-10m-3 1h4v4M${x + 14} ${y - 23}l10-10m-3 1h4v4"/><line class="component-mark" x1="${x + 22}" y1="${y}" x2="${x + 58}" y2="${y}"/><text class="component-text" x="${x}" y="${y + 48}">${escapeText(part.name)}</text>${terminalGroup(`${part.id}_A`, x - 58, y, 'A · +')}${terminalGroup(`${part.id}_K`, x + 58, y, 'K · −')}</g>`;
    if (part.type === 'diode') return `<g class="component-group" data-component="${part.id}">${designator}<line class="component-mark" x1="${x - 58}" y1="${y}" x2="${x - 18}" y2="${y}"/><path class="component-body component-fill" d="M${x - 18} ${y - 18}L${x + 12} ${y}L${x - 18} ${y + 18}Z"/><line class="component-mark" x1="${x + 15}" y1="${y - 20}" x2="${x + 15}" y2="${y + 20}"/><line class="component-mark" x1="${x + 15}" y1="${y}" x2="${x + 58}" y2="${y}"/><text class="component-text" x="${x}" y="${y + 44}">다이오드 · 1N4007</text>${terminalGroup(`${part.id}_A`, x - 58, y, 'A · +')}${terminalGroup(`${part.id}_K`, x + 58, y, 'K · −')}</g>`;
    if (['ammeter', 'fuse', 'lamp', 'motor'].includes(part.type)) {
      const face = part.type === 'ammeter'
        ? `<circle class="component-body component-fill" cx="${x}" cy="${y}" r="24"/><text class="component-mark" x="${x}" y="${y + 6}" text-anchor="middle" style="font-size:18px">A</text><text class="meter-reading" data-meter-face="${part.id}" x="${x}" y="${y + 43}">0.0 mA</text>`
        : part.type === 'fuse'
          ? `<rect class="component-body component-fill" x="${x - 32}" y="${y - 15}" width="64" height="30" rx="14"/><path class="component-mark" d="M${x - 18} ${y}h10l8-9 10 18 8-9h8"/>`
          : part.type === 'lamp'
            ? `<circle class="component-body component-fill lamp-glass" cx="${x}" cy="${y}" r="25"/><path class="component-mark lamp-filament" d="M${x - 10} ${y - 10}v7l20 6v7m-20-13 20 13"/><path class="component-mark" d="M${x - 12} ${y + 29}h24m-9 5h-6"/>`
            : `<rect class="component-body component-fill" x="${x - 29}" y="${y - 23}" width="58" height="46" rx="8"/><circle class="motor-rotor" cx="${x}" cy="${y}" r="13"/><path class="component-mark" d="M${x + 29} ${y}h20"/>`;
      return `<g class="component-group load-part ${part.type}" data-component="${part.id}" data-load-kind="${part.type}">${designator}<line class="component-mark" x1="${x - 58}" y1="${y}" x2="${x - 30}" y2="${y}"/>${face}<line class="component-mark" x1="${x + (part.type === 'ammeter' ? 24 : part.type === 'lamp' ? 25 : 29)}" y1="${y}" x2="${x + 58}" y2="${y}"/><text class="component-text" x="${x}" y="${y + 58}">${escapeText(part.name)}</text>${terminalGroup(leftId, x - 58, y, '입력')}${terminalGroup(rightId, x + 58, y, '출력')}</g>`;
    }
    const isButton = part.type === 'button', closed = isButton ? buttonPressed : switchClosed;
    const switchId = part.id;
    const bladeY = closed ? y : y - 18;
    return `<g class="component-group switch-part" data-component="${part.id}" data-switch-toggle="${switchId}" role="button" tabindex="0" aria-label="${isButton ? '푸시 버튼' : '스위치'} ${closed ? '열기' : '닫기'}">${designator}<rect class="component-body component-fill" x="${x - 44}" y="${y - 28}" width="88" height="56" rx="4"/><circle cx="${x - 13}" cy="${y}" r="5" fill="var(--primary)"/><circle cx="${x + 13}" cy="${y}" r="5" fill="var(--primary)"/><line class="component-mark switch-blade" x1="${x - 13}" y1="${y}" x2="${x + 13}" y2="${bladeY}"/><line class="component-mark" x1="${x - 58}" y1="${y}" x2="${x - 13}" y2="${y}"/><line class="component-mark" x1="${x + 13}" y1="${y}" x2="${x + 58}" y2="${y}"/><text class="component-text" x="${x}" y="${y + 49}">${isButton ? '푸시 버튼 · PB1' : '스위치 · SW1'}</text>${terminalGroup(`${part.id}_L`, x - 58, y, '입력')}${terminalGroup(`${part.id}_R`, x + 58, y, '출력')}</g>`;
  }

  function catalogIllustration(part, x, y, size = 68) {
    const aliases = { button: 'push-button', switch: 'slide-switch', motor: 'dc-motor' };
    const iconId = aliases[part.type] || part.type;
    const source = window.VOLTAIC_PART_ICONS?.[iconId];
    if (!source) return '';
    const innerMatch = source.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    if (!innerMatch) return '';
    let inner = innerMatch[1];
    if (iconId === 'battery') inner = inner.replace('9V DC', `${voltage}V DC`);
    if (iconId === 'ammeter') inner = inner.replace('>0.00 mA<', ` data-meter-face="${part.id}">0.00 mA<`);
    if (iconId === 'lamp') inner = inner.replace('<circle cx="40" cy="34" r="8"', '<circle class="catalog-lamp-core" cx="40" cy="34" r="8"');
    if (iconId === 'dc-motor') inner = inner.replace('<circle cx="40" cy="43" r="10"', '<circle class="catalog-motor-rotor" cx="40" cy="43" r="10"');
    const contactClosed = part.type === 'button' ? buttonPressed : part.type === 'switch' ? switchClosed : null;
    if (iconId === 'push-button') inner = inner.replace('<circle cx="40" cy="43" r="6"', '<circle class="catalog-button-cap" cx="40" cy="43" r="6"');
    if (iconId === 'slide-switch') inner = inner.replace('<rect x="23" y="24"', '<rect class="catalog-switch-thumb" x="23" y="24"');
    const kind = part.type === 'led' ? 'led' : part.type;
    const contactState = contactClosed === null ? '' : contactClosed ? 'contact-closed' : 'contact-open';
    return `<svg class="part-illustration ${contactState}" data-kind="${kind}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="0 0 80 80" aria-hidden="true">${inner}</svg>`;
  }

  function componentMarkup(part, x) {
    const y = 170;
    let markup = legacyComponentMarkup(part, x);
    const icon = catalogIllustration(part, x, y);
    const name = `<text class="catalog-part-name" x="${x}" y="${y + 60}">${escapeText(part.name)}</text>`;
    const state = ['button', 'switch'].includes(part.type)
      ? `<text class="catalog-contact-state" x="${x}" y="${y + 74}">${(part.type === 'button' ? buttonPressed : switchClosed) ? '접점 닫힘' : '접점 열림'}</text>`
      : '';
    const additions = `<rect class="catalog-icon-backplate" x="${x - 38}" y="${y - 38}" width="76" height="76" rx="7"/><line class="catalog-terminal-lead" x1="${x - 58}" y1="${y}" x2="${x - 38}" y2="${y}"/><line class="catalog-terminal-lead" x1="${x + 38}" y1="${y}" x2="${x + 58}" y2="${y}"/>${icon}${name}${state}`;
    return markup.replace(/<\/g>$/, `${additions}</g>`);
  }

  function wirePath(edge) {
    const [a, b] = edge, p1 = points[a], p2 = points[b];
    if (a === 'BAT+' || b === 'BAT+') {
      const source = a === 'BAT+' ? p1 : p2, target = a === 'BAT+' ? p2 : p1, railY = 76;
      return `M${source.x} ${source.y}V${railY}H${target.x}V${target.y}`;
    }
    if (a === 'BAT-' || b === 'BAT-') {
      const source = a === 'BAT-' ? p1 : p2, target = a === 'BAT-' ? p2 : p1, railY = 322;
      return `M${source.x} ${source.y}V${railY}H${target.x}V${target.y}`;
    }
    return `M${p1.x} ${p1.y}H${p2.x}`;
  }

  function renderBoard() {
    const mission = missions[activeIndex], count = mission.parts.length;
    points = { 'BAT+': { x: 100, y: 170, label: 'BT1 양극 +' }, 'BAT-': { x: 100, y: 270, label: 'BT1 음극 −' } };
    const partMarkup = mission.parts.map((part, i) => componentMarkup(part, partCenter(i, count))).join('');
    const battery = `<g class="component-group" data-component="BT1"><text class="component-designator" x="100" y="120">BT1</text><rect class="component-body component-fill" x="66" y="190" width="68" height="66" rx="5"/><line x1="78" y1="206" x2="122" y2="206" stroke="var(--primary)" stroke-width="4"/><line x1="88" y1="218" x2="112" y2="218" stroke="var(--primary)" stroke-width="2"/><text class="component-text" x="100" y="242">${voltage}V</text><text class="component-text" x="100" y="288">배터리</text>${terminalGroup('BAT+', 100, 170, '양극 +')}${terminalGroup('BAT-', 100, 270, '음극 −')}</g>`;
    const wires = mission.edges.map((edge) => {
      const key = edgeKey(edge[0], edge[1]);
      if (!connections.has(key)) return '';
      const d = wirePath(edge), isReturn = edge.includes('BAT-');
      return `<g class="wire-group" data-wire-key="${key}"><path class="wire-path ${isReturn ? 'minus' : 'plus'}" d="${d}"/><path class="flow-path" d="${d}"/></g>`;
    }).join('');
    const illustratedBattery = battery.replace(/<\/g>$/, `<line class="catalog-terminal-lead" x1="100" y1="170" x2="100" y2="183"/><line class="catalog-terminal-lead" x1="100" y1="257" x2="100" y2="270"/>${catalogIllustration({ type: 'battery', id: 'BT1' }, 100, 220, 74)}</g>`);
    svg.innerHTML = `<g aria-hidden="true">${wires}</g>${illustratedBattery}${partMarkup}`;
    svg.querySelectorAll('[data-terminal]').forEach((node) => {
      node.addEventListener('click', (event) => { event.stopPropagation(); selectTerminal(node.dataset.terminal); });
      node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); selectTerminal(node.dataset.terminal); } });
    });
    svg.querySelectorAll('[data-switch-toggle]').forEach((node) => {
      node.addEventListener('click', () => toggleContact(node.dataset.switchToggle));
      node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleContact(node.dataset.switchToggle); } });
    });
    svg.querySelectorAll('[data-wire-key]').forEach((wire) => wire.addEventListener('click', () => removeWire(wire.dataset.wireKey)));
    updateConnectionMarks();
    updateCurrentVisuals();
  }

  function updateConnectionMarks() {
    const connected = new Set();
    missions[activeIndex].edges.forEach((edge) => { if (hasEdge(edge)) { connected.add(edge[0]); connected.add(edge[1]); } });
    const firstMissing = missions[activeIndex].edges.find((edge) => !hasEdge(edge));
    const problemTerminals = new Set(firstMissing || []);
    svg.querySelectorAll('[data-terminal]').forEach((node) => {
      const circle = node.querySelector('.terminal');
      circle.classList.toggle('connected', connected.has(node.dataset.terminal));
      circle.classList.toggle('selected', node.dataset.terminal === selectedTerminal);
      circle.classList.toggle('unconnected', !connected.has(node.dataset.terminal));
      node.classList.toggle('problem', problemTerminals.has(node.dataset.terminal));
      node.closest('.component-group')?.classList.toggle('problem', [...node.closest('.component-group').querySelectorAll('[data-terminal]')].some((terminal) => problemTerminals.has(terminal.dataset.terminal)));
    });
    const missing = missions[activeIndex].edges.length - connections.size;
    $('#statusCount').textContent = missing ? `${missing}개 연결 남음` : '배선 완료';
    $('#stepProgress').textContent = `${connections.size} / ${missions[activeIndex].edges.length}`;
    const mission = missions[activeIndex];
    const lessonItems = [...$('#lessonSteps').querySelectorAll('.lesson-step')];
    lessonItems.forEach((item) => {
      const stepIndex = Number(item.dataset.stepIndex), kind = item.dataset.stepKind;
      const edge = mission.edges[stepIndex];
      const done = kind === 'wire' ? Boolean(edge && hasEdge(edge))
        : kind === 'build' ? allConnected()
          : kind === 'initial-run' ? Boolean(lessonProgress.initialRun)
            : kind === 'break' ? Boolean(lessonProgress.wireBroken)
              : kind === 'diagnose' ? Boolean(lessonProgress.faultObserved)
                : kind === 'repair' ? Boolean(lessonProgress.repaired)
                  : kind === 'final-run' ? Boolean(lessonProgress.finalRun)
                    : kind === 'run' ? Boolean(lessonProgress.run)
                      : kind === 'compare' ? Boolean(lessonProgress.comparisonComplete) : false;
      item.dataset.state = done ? 'done' : 'pending';
      item.querySelector('.step-num').textContent = done ? '✓' : String(stepIndex + 1).padStart(2, '0');
    });
    const completedSteps = lessonItems.filter((item) => item.dataset.state === 'done').length;
    $('#stepProgress').textContent = `${completedSteps} / ${lessonItems.length}`;
    if (!allConnected() && powered) powered = false;
  }

  function updateCurrentVisuals() {
    const mission = missions[activeIndex];
    const closedPath = mission.controls === 'button' ? buttonPressed : switchClosed;
    const current = powered && allConnected() && closedPath
      ? mission.ratedCurrent ? mission.ratedCurrent
        : Math.max(0, (voltage - (mission.leds || 0) * 2.2 - (mission.diodeDrop || 0)) / resistance * 1000)
      : 0;
    const live = current > 0;
    boardFrame.classList.toggle('is-running', live);
    $('#runLamp').classList.toggle('running', powered);
    $('#runLamp').classList.toggle('stopped', !powered);
    $('#runLamp').setAttribute('aria-label', powered ? '전원이 켜져 있어요' : '전원이 꺼져 있어요');
    svg.querySelectorAll('.flow-path').forEach((path) => path.classList.toggle('visible', live));
    svg.querySelectorAll('.load-part').forEach((part) => part.classList.toggle('is-active', live));
    svg.querySelectorAll('.part-illustration').forEach((part) => part.classList.toggle('is-active', live && ['led', 'lamp', 'motor'].includes(part.dataset.kind)));
    svg.querySelectorAll('[data-meter-face]').forEach((meter) => { meter.textContent = live ? `${current.toFixed(1)} mA` : '0.0 mA'; });
    svg.querySelectorAll('[data-switch-toggle]').forEach((node) => node.classList.toggle('problem', powered && !closedPath && node.dataset.switchToggle === (mission.controls === 'button' ? 'PB1' : 'SW1')));
    svg.querySelectorAll('[data-component]').forEach((node) => {
      if (node.matches('[data-switch-toggle]')) return;
      node.classList.toggle('problem', powered && allConnected() && closedPath && current > 0 && current < 5 && (node.dataset.component === 'R1' || node.dataset.component.startsWith('LED')));
    });
    $('#readVoltage').textContent = live ? (voltage - .03).toFixed(2) : '0.00';
    $('#readCurrent').textContent = live ? current.toFixed(1) : '0.0';
    $('#readPower').textContent = live ? (mission.resistor ? ((current / 1000) ** 2 * resistance) : (voltage * current / 1000)).toFixed(2) : '0.00';
    if (powered && allConnected() && !closedPath) {
      setStatus('warning', mission.controls === 'button' ? '버튼 접점이 열려 있어요.' : '스위치가 열려 있어요.', mission.controls === 'button' ? 'PB1을 누르고 있는 동안 접점이 닫혀요.' : '스위치를 닫으면 전류가 다시 흘러요.');
    } else if (live && mission.leds && current < 5) {
      setStatus('warning', 'LED에 흐르는 전류가 적어요.', `${voltage}V와 ${resistance}Ω 조건에서 전류가 ${current.toFixed(1)}mA예요.`);
    } else if (live) {
      const output = mission.loadKind === 'lamp' ? '미니 램프가 켜졌어요.' : mission.loadKind === 'motor' ? 'DC 모터가 회전하고 있어요.' : '회로가 연결되어 LED가 켜졌어요.';
      setStatus('success', output, `전압 ${voltage.toFixed(2)}V, 전류 ${current.toFixed(1)}mA가 흐르고 있어요.`);
    }
  }

  function selectTerminal(id) {
    if (!selectedTerminal) {
      selectedTerminal = id;
      $('#wireHint').textContent = `${points[id].label} 단자를 선택했어요. 이어질 단자를 선택해요.`;
      updateConnectionMarks();
      return;
    }
    if (id === selectedTerminal) {
      selectedTerminal = null;
      $('#wireHint').textContent = '단자 선택을 취소했어요.';
      updateConnectionMarks();
      return;
    }
    const edge = expectedEdge(selectedTerminal, id), key = edge && edgeKey(edge[0], edge[1]);
    if (!edge) {
      setStatus('warning', '이 단자끼리는 연결되지 않아요.', '도면의 단계 설명에 나온 두 단자를 이어 주세요.');
      $('#wireHint').textContent = '회로의 순서에 맞는 단자를 선택해 주세요.';
      selectedTerminal = null;
      updateConnectionMarks();
      return;
    }
    if (connections.has(key)) {
      setStatus('info', '이미 연결된 전선이에요.', '다른 단자를 선택하거나 기존 전선을 눌러 제거해요.');
      selectedTerminal = null;
      updateConnectionMarks();
      return;
    }
    connections.add(key);
    if (missions[activeIndex].id === 'b5' && lessonProgress.faultObserved && allConnected()) {
      lessonProgress.repaired = true;
      causeFocus = false;
      boardFrame.classList.remove('focus-cause');
    }
    powered = false;
    selectedTerminal = null;
    renderBoard();
    $('#wireHint').textContent = '전선을 연결했어요. 이어서 다음 연결을 완성해요.';
    if (allConnected() && missions[activeIndex].id === 'b5' && lessonProgress.repaired) setStatus('success', '끊긴 전선을 복구했어요.', 'PB1을 눌러 전류계와 LED가 다시 작동하는지 확인해요.');
    else if (allConnected()) setStatus('success', '배선이 모두 연결됐어요.', 'PB1을 눌러 회로를 실행하고 스위치 동작을 확인해요.');
    else setStatus('info', '전선이 연결됐어요.', '남은 단자 연결을 완성한 뒤 PB1을 눌러 실행해요.');
  }

  function removeWire(key) {
    if (!connections.has(key)) return;
    if (missions[activeIndex].diagnoseOpenCircuit && !lessonProgress.initialRun) {
      setStatus('warning', '먼저 회로를 완성해요.', '모든 전선을 연결하고 PB1으로 정상 상태를 확인한 뒤, 지정된 전선을 제거해요.');
      return;
    }
    if (missions[activeIndex].diagnoseOpenCircuit && key !== edgeKey('AM1_R', 'F1_L')) {
      setStatus('warning', '지정된 전선을 선택해요.', '이번 미션에서는 전류계 AM1과 퓨즈 F1 사이 전선을 끊어 원인을 찾아요.');
      return;
    }
    connections.delete(key);
    if (missions[activeIndex].diagnoseOpenCircuit) lessonProgress.wireBroken = true;
    powered = false;
    selectedTerminal = null;
    renderBoard();
    setStatus('info', '전선을 제거했어요.', missions[activeIndex].diagnoseOpenCircuit ? 'PB1을 눌러 전류계가 0을 가리키는지 확인하고 끊긴 위치를 찾아요.' : '전원은 꺼졌어요. 다시 연결한 뒤 PB1을 눌러 주세요.');
  }

  function toggleContact(id) {
    if (!allConnected()) {
      setStatus('warning', '먼저 회로를 연결해요.', '모든 전선을 연결해야 스위치를 확인할 수 있어요.');
      return;
    }
    if (id === 'PB1') buttonPressed = !buttonPressed;
    else switchClosed = !switchClosed;
    renderExperimentControls();
    renderBoard();
    updateCurrentVisuals();
  }

  function wireSteps() {
    const steps = $('#lessonSteps');
    const mission = missions[activeIndex];
    const defaultKind = mission.steps.length === mission.edges.length ? 'wire' : 'pending';
    steps.innerHTML = mission.steps.map((step, i) => `<li class="lesson-step" data-step-index="${i}" data-step-kind="${mission.stepKinds?.[i] || (i < mission.edges.length ? defaultKind : 'pending')}"><span class="step-num">${String(i + 1).padStart(2, '0')}</span><p>${escapeText(step)}</p></li>`).join('');
  }

  function renderTabs() {
    $('#missionTabs').innerHTML = missions.map((mission, i) => `<button class="mission-tab" type="button" data-mission-id="${mission.id}" aria-current="${i === activeIndex ? 'step' : 'false'}"><span class="tab-number mono">${String(i + 1).padStart(2, '0')}</span><span><strong>${escapeText(mission.title)}</strong><small>${escapeText(mission.time)} · ${escapeText(mission.subtitle)}</small></span></button>`).join('');
    $('#missionTabs').querySelectorAll('[data-mission-id]').forEach((button) => button.addEventListener('click', () => loadMission(missions.findIndex((m) => m.id === button.dataset.missionId))));
  }

  function renderExperimentControls() {
    const mission = missions[activeIndex];
    const contact = mission.controls === 'button'
      ? `<button class="secondary-button" id="contactButton" type="button" aria-pressed="${buttonPressed}">${buttonPressed ? 'PB1 놓기 · 접점 열기' : 'PB1 누르기 · 접점 닫기'}</button><span class="control-note">버튼은 누르고 있을 때만 닫혀요.</span>`
      : `<button class="secondary-button" id="contactButton" type="button" aria-pressed="${switchClosed}">SW1 · ${switchClosed ? '닫힘' : '열림'}</button><span class="control-note">스위치를 조작해 회로를 열고 닫아요.</span>`;
    const voltages = mission.voltageOptions || [3, 6, 9, 12];
    const voltageControl = `<label>전압 <select id="voltageSelect" aria-label="전원 전압">${voltages.map((value) => `<option value="${value}" ${value === voltage ? 'selected' : ''}>${value}V</option>`).join('')}</select></label>`;
    const resistanceControl = mission.resistor ? `<label>저항 <select id="resistanceSelect" aria-label="저항값"><option value="220">220Ω</option><option value="330">330Ω</option><option value="1000">1kΩ</option></select></label>` : '';
    $('#experimentControls').innerHTML = `${contact}${voltageControl}${resistanceControl}`;
    const resistanceSelect = $('#resistanceSelect');
    if (resistanceSelect) resistanceSelect.value = String(resistance);
    $('#contactButton').addEventListener('click', () => toggleContact(mission.controls === 'button' ? 'PB1' : 'SW1'));
    $('#voltageSelect').addEventListener('change', (event) => { voltage = Number(event.target.value); powered = false; renderBoard(); updateCurrentVisuals(); $('#partsList .part-chip:last-child small').textContent = `${voltage}V DC`; setStatus('info', '전압 조건이 바뀌어 전원이 꺼졌어요.', '새 조건을 확인하려면 PB1을 눌러 회로를 다시 실행해요.'); });
    if (resistanceSelect) resistanceSelect.addEventListener('change', (event) => { resistance = Number(event.target.value); powered = false; renderBoard(); updateCurrentVisuals(); setStatus('info', '저항값이 바뀌어 전원이 꺼졌어요.', '새 조건을 확인하려면 PB1을 눌러 회로를 다시 실행해요.'); });
  }

  function loadMission(index) {
    activeIndex = Math.max(0, Math.min(missions.length - 1, index));
    connections = new Set(); selectedTerminal = null; powered = false; switchClosed = true; buttonPressed = false; lessonProgress = {}; causeFocus = false; boardFrame.classList.remove('focus-cause');
    const mission = missions[activeIndex]; resistance = mission.resistor || 330; voltage = mission.defaultVoltage || 9;
    history.replaceState(null, '', `?mission=${mission.id}`);
    $('#missionNumber').textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(missions.length).padStart(2, '0')}`;
    $('#boardMissionTitle').textContent = mission.title;
    $('#lessonTitle').textContent = mission.title;
    $('#lessonSubtitle').textContent = `${mission.time} · ${mission.subtitle}`;
    $('#lessonPrinciple').textContent = mission.principle;
    $('#drawingTitle').textContent = `${mission.title} · NTS`;
    $('#partsList').innerHTML = mission.parts.map((part) => `<div class="part-chip"><b>${escapeText(part.name)} · ${escapeText(part.id)}</b><small>${escapeText(part.spec)}</small></div>`).join('') + `<div class="part-chip"><b>전원 · BT1</b><small>${voltage}V DC</small></div>`;
    wireSteps(); renderTabs(); renderExperimentControls(); renderBoard(); updateConnectionMarks(); updateCurrentVisuals();
    $('#previousMission').disabled = activeIndex === 0;
    $('#previousMission').textContent = activeIndex === 0 ? '첫 미션' : '이전 미션';
    $('#nextMission').textContent = activeIndex === missions.length - 1 ? '미션 목록으로' : '다음 미션';
    $('#readVoltage').textContent = '0.00'; $('#readCurrent').textContent = '0.0'; $('#readPower').textContent = '0.00';
    $('#wireHint').textContent = '전선을 연결하려면 첫 번째 단자와 이어질 단자를 차례로 선택해요.';
    setStatus('info', '회로를 준비하고 있어요.', '전선을 모두 연결한 뒤 PB1을 눌러 회로를 실행해요.', `${mission.edges.length}개 연결 필요`);
  }

  $('#runButton').addEventListener('click', () => {
    if (!allConnected()) {
      const missing = missions[activeIndex].edges.length - connections.size;
      const mission = missions[activeIndex];
      if (mission.diagnoseOpenCircuit && lessonProgress.initialRun && lessonProgress.wireBroken) {
        const edge = mission.edges.find((candidate) => !hasEdge(candidate));
        lessonProgress.faultObserved = true;
        causeFocus = true;
        boardFrame.classList.add('focus-cause');
        updateConnectionMarks();
        setStatus('warning', '열린 회로를 찾았어요.', `${points[edge[0]].label}과 ${points[edge[1]].label} 사이가 끊겨 전류가 0mA예요. 두 단자를 다시 연결해요.`, '단자 2개 강조');
        return;
      }
      setStatus('warning', '아직 회로가 열려 있어요.', `전선 ${missing}개를 더 연결해야 전류가 흘러요.`, `${missing}개 연결 남음`);
      return;
    }
    powered = true;
    const mission = missions[activeIndex], closedPath = mission.controls === 'button' ? buttonPressed : switchClosed;
    if (mission.diagnoseOpenCircuit) {
      if (!lessonProgress.initialRun) lessonProgress.initialRun = true;
      else if (lessonProgress.repaired) lessonProgress.finalRun = true;
    }
    lessonProgress.run = true;
    if (mission.compareResistance && resistance !== mission.resistor) lessonProgress.comparisonComplete = true;
    updateConnectionMarks();
    updateCurrentVisuals();
    if (!closedPath) setStatus('warning', mission.controls === 'button' ? '버튼 접점이 열려 있어요.' : '스위치가 열려 있어요.', mission.controls === 'button' ? 'PB1을 눌러 접점을 닫아 보세요.' : 'SW1을 닫으면 전류가 흐르기 시작해요.');
    else if (mission.leds && (voltage - mission.leds * 2.2 - (mission.diodeDrop || 0)) / resistance * 1000 < 5) setStatus('warning', 'LED에 흐르는 전류가 적어요.', '전압과 저항 조건을 바꾸고 PB1으로 다시 실행해 보세요.');
    else if (mission.diagnoseOpenCircuit && lessonProgress.finalRun) setStatus('success', '전선을 복구해 전류가 돌아왔어요.', `전류계가 ${($('#readCurrent').textContent)}mA를 표시해요.`);
    else if (mission.compareResistance && lessonProgress.comparisonComplete) setStatus('success', '저항값 비교가 끝났어요.', `저항 ${resistance}Ω에서 전류는 ${$('#readCurrent').textContent}mA예요.`);
    else if (mission.loadKind === 'lamp') setStatus('success', '미니 램프가 켜졌어요.', `전류 ${$('#readCurrent').textContent}mA가 흐르고 있어요. 스위치를 열어 꺼지는지 확인해요.`);
    else if (mission.loadKind === 'motor') setStatus('success', 'DC 모터가 회전하고 있어요.', `전류 ${$('#readCurrent').textContent}mA가 흐르고 있어요. 스위치를 열어 멈춰요.`);
    else setStatus('success', '회로가 연결되어 LED가 켜졌어요.', `전류 ${$('#readCurrent').textContent}mA가 흐르고 있어요. 스위치를 열어 차이를 확인해요.`);
  });
  $('#stopButton').addEventListener('click', () => { powered = false; updateCurrentVisuals(); setStatus('info', 'PB2로 시뮬레이션을 정지했어요.', '다시 확인하려면 PB1을 눌러 주세요.'); });
  $('#undoWire').addEventListener('click', () => { const last = [...connections].at(-1); if (last) removeWire(last); else setStatus('info', '되돌릴 전선이 없어요.', '회로 단자를 연결하면 이 버튼으로 마지막 전선을 제거할 수 있어요.'); });
  $('#tidyButton').addEventListener('click', () => { renderBoard(); setStatus('info', '도면을 정돈했어요.', '전선 경로는 단자 사이를 90도로 연결해요.'); });
  $('#resetButton').addEventListener('click', () => loadMission(activeIndex));
  $('#previousMission').addEventListener('click', () => { if (activeIndex > 0) loadMission(activeIndex - 1); });
  $('#nextMission').addEventListener('click', () => { if (activeIndex < missions.length - 1) loadMission(activeIndex + 1); else location.href = 'index.html#step-learn'; });
  const toggleCauseFocus = () => { if (allConnected() && !$('#statusStrip').classList.contains('warning')) return; causeFocus = !causeFocus; boardFrame.classList.toggle('focus-cause', causeFocus); };
  $('#statusStrip').addEventListener('click', toggleCauseFocus);
  $('#statusStrip').addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleCauseFocus(); } });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && selectedTerminal) { selectedTerminal = null; updateConnectionMarks(); $('#wireHint').textContent = '단자 선택을 취소했어요.'; } });

  loadMission(activeIndex);
})();
