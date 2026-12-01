(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const data = typeof VOLTAIC_DATA !== 'undefined' ? VOLTAIC_DATA : { components: [], stepLearnMissions: [] };
  const components = data.components || [];
  const missions = data.stepLearnMissions || [];
  const partList = $('#part-list');
  const libraryGrid = $('#library-grid');
  const missionGrid = $('#mission-grid');
  const picks = components.slice(0, 12);

  function art(component, className = '') {
    return `<span class="${className}" aria-hidden="true">${component.svgIcon || ''}</span>`;
  }
  function renderParts(query = '') {
    const filtered = picks.filter(item => `${item.nameKo} ${item.nameEn} ${item.category}`.toLowerCase().includes(query.toLowerCase()));
    $('#part-count').textContent = `${filtered.length}개`;
    let lastCategory = '';
    partList.innerHTML = filtered.map((part, index) => {
      const category = part.category || '부품';
      const heading = category !== lastCategory ? `<div class="part-group-label">${escapeHtml(category)}</div>` : '';
      lastCategory = category;
      return `${heading}<button class="part-row${index === 0 ? ' selected' : ''}" type="button" data-part-id="${escapeHtml(part.id)}">${art(part, 'part-art')}<span class="part-row-copy"><strong>${escapeHtml(part.nameKo)}</strong><small>${escapeHtml(part.summary || part.nameEn || '')}</small></span></button>`;
    }).join('') || '<p class="part-group-label">찾는 부품이 없어요.</p>';
  }
  function renderMissions() {
    missionGrid.innerHTML = missions.slice(0, 3).map((mission, index) => `<article class="mission-card"><div class="mission-top"><span class="mission-step mono">${String(mission.index || index + 1).padStart(2, '0')} / ${escapeHtml(mission.duration || '5분')}</span><span class="mission-difficulty">${escapeHtml(mission.difficulty || '기초')}</span></div><h3>${escapeHtml(mission.title)}</h3><p>${escapeHtml(mission.subtitle || mission.summary || '')}</p><div class="concept-tags">${(mission.concepts || []).slice(0, 3).map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</div><button class="mission-link" type="button" data-open-mission="${escapeHtml(mission.id)}">미션 회로 열기 <span aria-hidden="true">→</span></button></article>`).join('');
  }
  function renderLibrary() {
    libraryGrid.innerHTML = picks.slice(0, 8).map(part => `<article class="library-card">${art(part, 'library-art')}<div class="library-copy"><strong>${escapeHtml(part.nameKo)}</strong><span>${escapeHtml(part.category || part.nameEn || '')}</span></div></article>`).join('');
  }
  renderParts(); renderMissions(); renderLibrary();

  const homeView = $('#home');
  const missionView = $('#mission-view');
  const firstThreeMissions = missions.slice(0, 3);
  let activeMission = null;
  let missionRunning = true;
  let missionSwitchClosed = false;
  let missionWireClosed = true;

  function missionPartSymbol(part, x, index, switchClosed) {
    const type = part.type;
    const designator = type === 'battery' ? 'BT1' : type === 'resistor' ? `R${index}` : type === 'push-button' ? 'PB1' : `LED${index}`;
    const label = part.name || part.spec || type;
    const title = `<text class="guide-designator" x="${x}" y="40">${escapeHtml(designator)}</text><text class="guide-part-label" x="${x}" y="148">${escapeHtml(label)}</text>`;
    if (type === 'push-button') {
      return `<g class="guide-part guide-push${switchClosed ? ' closed' : ''}" data-guide-switch role="button" tabindex="0" aria-label="누름 버튼 ${switchClosed ? '놓기' : '누르기'}" aria-pressed="${switchClosed}"><rect x="${x-37}" y="59" width="74" height="48" rx="4" class="guide-part-body"/><circle cx="${x}" cy="68" r="10" class="guide-button-cap"/><circle cx="${x-14}" cy="92" r="4" class="guide-terminal"/><circle cx="${x+14}" cy="92" r="4" class="guide-terminal"/><line x1="${x-40}" y1="92" x2="${x-14}" y2="92" class="guide-lead"/><line x1="${x+14}" y1="92" x2="${x+40}" y2="92" class="guide-lead"/><line x1="${x-14}" y1="92" x2="${x+14}" y2="${switchClosed ? 92 : 82}" class="guide-contact"/>${title}</g>`;
    }
    if (type === 'resistor') {
      return `<g class="guide-part guide-resistor"><line x1="${x-42}" y1="92" x2="${x-18}" y2="92" class="guide-lead"/><rect x="${x-18}" y="80" width="36" height="24" rx="5" class="guide-resistor-body"/><path d="M${x-9} 81v22m9-22v22m9-22v22" class="guide-resistor-bands"/><line x1="${x+18}" y1="92" x2="${x+42}" y2="92" class="guide-lead"/>${title}</g>`;
    }
    if (type === 'led') {
      return `<g class="guide-part guide-led"><line x1="${x-42}" y1="92" x2="${x-15}" y2="92" class="guide-lead"/><circle cx="${x}" cy="92" r="15" class="guide-led-lens"/><line x1="${x+15}" y1="92" x2="${x+42}" y2="92" class="guide-lead"/><path d="M${x-6} 92h12m-6-6v12" class="guide-led-mark"/><path d="m${x+15} 71 10-9m-3 16 10-9" class="guide-rays"/><text class="guide-polarity" x="${x-38}" y="119">A +</text><text class="guide-polarity" x="${x+25}" y="119">K −</text>${title}</g>`;
    }
    return `<g class="guide-part"><rect x="${x-30}" y="78" width="60" height="28" rx="5" class="guide-part-body"/>${title}</g>`;
  }

  function renderMissionDiagram(mission) {
    const parts = mission.parts || [];
    const chain = parts.filter(part => part.type !== 'battery');
    const centers = chain.length === 3 ? [225, 415, 605] : [300, 520];
    const wires = [`M119 178V92H${centers[0]-42}`];
    const flow = [`M119 178V92H${centers[0]-42}`];
    const openMarkers = [];
    chain.forEach((part, index) => {
      const x = centers[index];
      const isButton = part.type === 'push-button';
      if (isButton) {
        wires.push(`M${x-42} 92H${x-14}`, `M${x+14} 92H${x+42}`);
        flow.push(`M${x-42} 92H${x-14}`, `M${x-14} 92H${x+14}`, `M${x+14} 92H${x+42}`);
        if (!missionSwitchClosed) openMarkers.push(`<circle class="guide-terminal open-terminal" cx="${x-14}" cy="92" r="6"/><circle class="guide-terminal open-terminal" cx="${x+14}" cy="92" r="6"/>`);
      } else {
        wires.push(`M${x-42} 92H${x+42}`);
        flow.push(`M${x-42} 92H${x+42}`);
      }
      if (index < chain.length - 1) {
        const nextX = centers[index+1];
        const gap = (x + nextX) / 2;
        if (mission.id === 'b3' && index === 1 && !missionWireClosed) {
          wires.push(`M${x+42} 92H${gap-12}`, `M${gap+12} 92H${nextX-42}`);
          openMarkers.push(`<circle class="guide-terminal open-terminal" cx="${gap-12}" cy="92" r="6"/><circle class="guide-terminal open-terminal" cx="${gap+12}" cy="92" r="6"/><text class="guide-open-label" x="${gap}" y="66" text-anchor="middle">연결이 열렸어요</text>`);
        } else {
          wires.push(`M${x+42} 92H${nextX-42}`);
        }
        flow.push(`M${x+42} 92H${nextX-42}`);
      }
    });
    const topWireCount = wires.length;
    const lastX = centers[centers.length - 1] + 42;
    if (mission.id === 'b1' && !missionWireClosed) {
      wires.push(`M${lastX} 92H690V258H390`, 'M340 258H119V208');
      openMarkers.push('<circle class="guide-terminal open-terminal" cx="390" cy="258" r="6"/><circle class="guide-terminal open-terminal" cx="340" cy="258" r="6"/><text class="guide-open-label" x="365" y="238" text-anchor="middle">전선이 분리됐어요</text>');
    } else {
      wires.push(`M${lastX} 92H690V258H119V208`);
      flow.push(`M${lastX} 92H690V258H119V208`);
    }
    const symbolMarkup = chain.map((part,index) => missionPartSymbol(part, centers[index], index+1, missionSwitchClosed)).join('');
    const connected = mission.id === 'b2' ? missionSwitchClosed : missionWireClosed;
    $('#mission-diagram').setAttribute('aria-label', `${mission.title} 회로 도면`);
    $('#mission-diagram').innerHTML = `<g class="guide-wire-layer">${wires.map((d,index)=>`<path class="guide-wire ${index<topWireCount?'dc-plus':'dc-minus'}" d="${d}"/>`).join('')}</g><g class="guide-flow-layer${missionRunning && connected ? ' flowing' : ''}">${flow.map(d=>`<path class="guide-flow-path" d="${d}"/>`).join('')}</g><g class="guide-battery"><text class="guide-designator" x="96" y="144">BT1</text><rect x="76" y="165" width="38" height="29" rx="4" class="guide-battery-body"/><rect x="114" y="174" width="5" height="11" class="guide-battery-terminal"/><text class="guide-polarity" x="118" y="158">+</text><text class="guide-polarity" x="118" y="220">−</text><text class="guide-part-label" x="96" y="235">${escapeHtml(parts.find(part=>part.type==='battery')?.name || '9V 배터리')}</text></g>${symbolMarkup}<g class="guide-endpoints">${openMarkers.join('')}</g>`;
    $('#mission-board').classList.toggle('is-open', !missionRunning || !connected);
    $('#mission-board').classList.toggle('is-flowing', missionRunning && connected);
    $('#mission-diagram').querySelector('[data-guide-switch]')?.addEventListener('click', toggleMissionSwitch);
    $('#mission-diagram').querySelector('[data-guide-switch]')?.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault(); toggleMissionSwitch();
    });
  }

  function updateMissionCircuit() {
    if (!activeMission) return;
    const parts = activeMission.parts || [];
    const voltage = Number.parseFloat(parts.find(part=>part.type==='battery')?.spec || '9') || 9;
    const resistance = Number.parseFloat(parts.find(part=>part.type==='resistor')?.spec || '330') || 330;
    const ledCount = parts.filter(part=>part.type==='led').length;
    const current = Math.max(0,(voltage - (ledCount * 2.2)) / resistance * 1000);
    const watts = ((current / 1000) ** 2) * resistance;
    const connected = activeMission.id === 'b2' ? missionSwitchClosed : missionWireClosed;
    const conducting = missionRunning && connected;
    $('#guide-voltage').textContent = conducting ? voltage.toFixed(2) : '0.00';
    $('#guide-current').textContent = conducting ? current.toFixed(1) : '0.0';
    $('#guide-power').textContent = conducting ? watts.toFixed(2) : '0.00';
    $('#guide-run-indicator').classList.toggle('off',!missionRunning);
    $('#guide-run-label').classList.toggle('off',!missionRunning);
    $('#guide-run-label').textContent = missionRunning ? '전원이 켜져 있어요' : '전원이 꺼져 있어요';
    const status = !missionRunning ? 'info' : !connected ? 'warning' : 'success';
    $('#guide-status').className = `status-strip status-${status}`;
    $('#guide-status-icon').textContent = status==='success' ? '✓' : status==='info' ? 'i' : '!';
    $('#guide-status-title').textContent = status==='info' ? '전원이 꺼져 있어요.' : !connected ? (activeMission.id==='b2' ? '버튼 접점이 열려 있어요.' : '회로가 한 군데 끊겼어요.') : '회로가 연결되어 전류가 흘러요.';
    $('#guide-status-copy').textContent = status==='info' ? 'PB1을 눌러 회로를 실행해 보세요.' : !connected ? (activeMission.id==='b2' ? '버튼을 눌러 접점을 닫으면 전류가 흘러요.' : '끊긴 전선을 연결하면 전류가 다시 흘러요.') : `전압 ${voltage.toFixed(1)} V, 전류 ${current.toFixed(1)} mA예요.`;
    $('#guide-status-action').hidden = connected || activeMission.id==='b2';
    $('#guide-status-action').textContent = '전선 다시 연결';
    $('#guide-path-toggle').textContent = activeMission.id==='b2' ? (missionSwitchClosed ? '버튼 놓기 · 접점 열기' : '버튼 누르기 · 접점 닫기') : (missionWireClosed ? '전선 연결 끊기' : '전선 다시 연결');
    $('#mission-control-hint').textContent = activeMission.id==='b2' ? '상시 개방 버튼을 누르면 접점이 닫혀요.' : activeMission.id==='b3' ? '직렬 회로에서 LED 사이를 끊어 전체 전류가 멈추는지 확인해요.' : '전선을 연결하고 끊으면서 폐회로와 개방 회로를 비교해요.';
    renderMissionDiagram(activeMission);
  }

  function openMission(id) {
    const mission = firstThreeMissions.find(item=>item.id===id);
    if (!mission) return;
    activeMission = mission;
    missionRunning = true;
    missionSwitchClosed = mission.id !== 'b2';
    missionWireClosed = true;
    const index = firstThreeMissions.indexOf(mission);
    $('#mission-count').textContent = `${String(index+1).padStart(2,'0')} / ${String(firstThreeMissions.length).padStart(2,'0')}`;
    $('#mission-eyebrow').textContent = `STEP LEARN / ${mission.levelName || 'BEGINNER'}`;
    $('#mission-title').textContent = mission.title;
    $('#mission-subtitle').textContent = mission.subtitle || mission.summary;
    $('#mission-principle').textContent = mission.principle || mission.summary;
    $('#mission-drawing-name').textContent = `미션 ${String(mission.index).padStart(2,'0')} · ${mission.title}`;
    $('#mission-step-count').textContent = `${(mission.guideSteps||[]).length}단계`;
    $('#mission-steps').innerHTML = (mission.guideSteps||[]).map((step,i)=>`<li><span class="mono">${String(i+1).padStart(2,'0')}</span><p>${escapeHtml(step.replace(/^\d+\.\s*/,''))}</p></li>`).join('');
    $('#mission-parts-needed').innerHTML = (mission.parts||[]).map(part=>`<span class="required-part"><strong>${escapeHtml(part.name)}</strong><small>${escapeHtml(part.spec || part.role || '')}</small></span>`).join('');
    $('#mission-prev').disabled = index===0;
    $('#mission-next').textContent = index===firstThreeMissions.length-1 ? 'STEP LEARN으로' : '다음 회로';
    $('#mission-prev').dataset.missionId = firstThreeMissions[index-1]?.id || '';
    $('#mission-next').dataset.missionId = firstThreeMissions[index+1]?.id || '';
    homeView.hidden = true;
    missionView.hidden = false;
    document.body.classList.add('mission-open');
    updateMissionCircuit();
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function closeMission() {
    activeMission = null;
    missionView.hidden = true;
    homeView.hidden = false;
    document.body.classList.remove('mission-open');
    window.scrollTo({top:document.getElementById('missions').offsetTop - 80,behavior:'smooth'});
  }
  function toggleMissionSwitch() {
    if (!activeMission || activeMission.id !== 'b2') return;
    missionSwitchClosed = !missionSwitchClosed;
    playTone(missionSwitchClosed ? 760 : 540,.06);
    updateMissionCircuit();
  }
  missionGrid.addEventListener('click', event=>{
    const button = event.target.closest('[data-open-mission]');
    if (button) openMission(button.dataset.openMission);
  });
  $('#mission-back').addEventListener('click',closeMission);
  $('#guide-run').addEventListener('click',()=>{missionRunning=true;playTone(640,.28);updateMissionCircuit();});
  $('#guide-stop').addEventListener('click',()=>{missionRunning=false;playTone(360,.12);updateMissionCircuit();});
  $('#guide-path-toggle').addEventListener('click',()=>{
    if (!activeMission) return;
    if (activeMission.id==='b2') toggleMissionSwitch();
    else { missionWireClosed=!missionWireClosed;missionRunning=false;playTone(missionWireClosed?760:540,.06);updateMissionCircuit(); }
  });
  $('#guide-status-action').addEventListener('click',()=>{missionWireClosed=true;missionRunning=false;updateMissionCircuit();});
  $('#mission-prev').addEventListener('click',event=>{if(event.currentTarget.dataset.missionId)openMission(event.currentTarget.dataset.missionId);});
  $('#mission-next').addEventListener('click',event=>{if(event.currentTarget.dataset.missionId)openMission(event.currentTarget.dataset.missionId);else closeMission();});

  let voltage = 9;
  let resistance = 470;
  let running = true;
  let switchClosed = true;
  let legacy = false;
  let soundEnabled = false;
  try { soundEnabled = localStorage.getItem('voltaicDraftSound') === 'true'; } catch {}
  const soundButton = $('#sound-toggle');
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.innerHTML = `<span class="sound-dot"></span> 소리 ${soundEnabled ? '켜짐' : '켜기'}`;
  function playTone(frequency, duration = .08) {
    if (!soundEnabled || !window.AudioContext) return;
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + duration);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + duration);
      oscillator.onended = () => context.close();
    } catch {}
  }
  function formatCurrent(mA) { return mA < 100 ? mA.toFixed(1) : Math.round(mA).toString(); }
  function updateCircuit() {
    const actualVoltage = Math.max(0, voltage - 0.03);
    const current = Math.max(0, (actualVoltage - 2) / resistance * 1000);
    const watts = (current / 1000) ** 2 * resistance;
    const brightness = Math.min(100, Math.max(0, Math.round(current / 20 * 100)));
    const conducting = running && switchClosed;
    const isHot = watts > .25;
    const isOverBright = current > 22;
    const isWeak = conducting && current < 5;
    $('#voltage-value').textContent = conducting ? actualVoltage.toFixed(2) : '0.00';
    $('#current-value').textContent = conducting ? formatCurrent(current) : '0.0';
    $('#brightness-value').textContent = conducting ? String(brightness) : '0';
    $('#power-value').textContent = conducting ? watts.toFixed(2) : '0.00';
    $('#power-toggle').setAttribute('aria-pressed', String(running));
    $('#run-indicator').classList.toggle('off', !running);
    $('#run-label').classList.toggle('off', !running);
    $('#run-label').textContent = running ? '전원이 켜져 있어요' : '전원이 꺼져 있어요';
    $('#switch-drawing').classList.toggle('off', !switchClosed);
    $('#switch-drawing').setAttribute('aria-pressed', String(switchClosed));
    $('#switch-drawing').setAttribute('aria-label', `SW1 스위치 ${switchClosed ? '열기' : '닫기'}`);
    $('#switch-toggle').setAttribute('aria-pressed', String(switchClosed));
    $('#switch-toggle').lastElementChild.textContent = `SW1 · ${switchClosed ? '닫힘' : '열림'}`;
    $('.drawing-board').classList.toggle('is-off', !conducting);
    $('.drawing-board').classList.toggle('legacy-wires', legacy);
    $('#current-flow').style.animationDuration = `${Math.max(.3, Math.min(2.8, 14 / Math.max(current, 1)))}s`;
    const strip = $('#status-strip');
    const status = !running ? 'info' : !switchClosed ? 'warning' : isHot ? 'danger' : isOverBright || isWeak ? 'warning' : 'success';
    strip.className = `status-strip status-${status}`;
    $('.status-icon').textContent = status === 'success' ? '✓' : status === 'danger' ? '×' : status === 'info' ? 'i' : '!';
    $('#status-title').textContent = status === 'info' ? '전원이 꺼져 있어요.' : status === 'danger' ? '저항이 뜨거워지고 있어요.' : status === 'warning' && !switchClosed ? '회로가 한 군데 끊겼어요.' : isOverBright ? 'LED에 전류가 너무 많이 흘러요.' : isWeak ? '전류가 조금 흐르고 있어요.' : '전구가 켜져 있어요.';
    $('#status-copy').textContent = status === 'info' ? 'PB1을 눌러 회로에 전원을 보내 보세요.' : status === 'danger' ? `저항은 0.25 W까지 견뎌요. 지금 ${watts.toFixed(2)} W가 흐르고 있어요.` : !switchClosed ? '스위치를 닫으면 전기가 흐르기 시작해요.' : isOverBright ? `지금 ${formatCurrent(current)} mA예요. LED는 약 20 mA가 알맞아요.` : isWeak ? '전압을 높이거나 저항을 낮춰 보세요.' : '전류가 한 바퀴를 돌고 있어요.';
    $('#board-hint').textContent = status === 'info' ? 'PB1을 누르면 전기가 흐르기 시작해요' : status === 'danger' || isOverBright ? '저항을 높이면 전류가 줄어요' : !switchClosed ? '스위치 SW1을 닫아 보세요' : '스위치가 연결되어 있어요';
    $('#status-fix').hidden = status !== 'danger' && !isOverBright && !isWeak;
    $$('.readout').forEach(item => item.classList.remove('is-warning','is-danger'));
    if (isOverBright) $('.readout:nth-child(2)').classList.add('is-warning');
    if (conducting && isHot) $('.readout:nth-child(4)').classList.add('is-danger');
    $('#led-drawing').classList.toggle('dim', !conducting);
  }
  $$('.segmented [data-voltage]').forEach(button => button.addEventListener('click', () => {
    voltage = Number(button.dataset.voltage);
    running = false;
    $$('[data-voltage]').forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); });
    updateCircuit();
  }));
  $$('.segmented [data-resistance]').forEach(button => button.addEventListener('click', () => {
    resistance = Number(button.dataset.resistance);
    running = false;
    $$('[data-resistance]').forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); });
    $('.resistor-part .part-label').textContent = `저항 ${resistance >= 1000 ? `${resistance / 1000}k` : resistance}Ω`;
    updateCircuit();
  }));
  $('#power-toggle').addEventListener('click', () => { running = true; playTone(640,.28); updateCircuit(); });
  $('#power-stop').addEventListener('click', () => { running = false; playTone(360,.12); updateCircuit(); });
  function toggleSwitch() { switchClosed = !switchClosed; playTone(760,.06); updateCircuit(); }
  $('#switch-toggle').addEventListener('click', toggleSwitch);
  $('#switch-drawing').addEventListener('click', toggleSwitch);
  $('#switch-drawing').addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault(); toggleSwitch();
  });
  $('#reset-lab').addEventListener('click', () => {
    voltage = 9; resistance = 470; running = true; switchClosed = true; legacy = false;
    $$('[data-voltage]').forEach(item => { item.classList.toggle('selected', item.dataset.voltage === '9'); item.setAttribute('aria-pressed', String(item.dataset.voltage === '9')); });
    $$('[data-resistance]').forEach(item => { item.classList.toggle('selected', item.dataset.resistance === '470'); item.setAttribute('aria-pressed', String(item.dataset.resistance === '470')); });
    $('#kec-color').classList.add('selected'); $('#legacy-color').classList.remove('selected');
    $('#kec-color').setAttribute('aria-pressed','true'); $('#legacy-color').setAttribute('aria-pressed','false');
    $('.resistor-part .part-label').textContent = '저항 470Ω';
    updateCircuit();
  });
  $('#kec-color').addEventListener('click', () => setWireMode(false));
  $('#legacy-color').addEventListener('click', () => setWireMode(true));
  $('#wire-mode').addEventListener('click', event => setWireMode(!legacy, event.currentTarget));
  function setWireMode(useLegacy, source) {
    legacy = useLegacy;
    $('#kec-color').classList.toggle('selected', !legacy); $('#legacy-color').classList.toggle('selected', legacy);
    $('#kec-color').setAttribute('aria-pressed', String(!legacy)); $('#legacy-color').setAttribute('aria-pressed', String(legacy));
    if (source) { source.textContent = legacy ? '전선 색 이전 방식' : '전선 색 KEC'; source.setAttribute('aria-pressed', String(legacy)); }
    updateCircuit();
  }
  $('#part-search').addEventListener('input', event => renderParts(event.currentTarget.value));
  partList.addEventListener('click', event => {
    const button = event.target.closest('[data-part-id]'); if (!button) return;
    $$('.part-row', partList).forEach(row => row.classList.toggle('selected', row === button));
    $('#board-hint').textContent = `${button.querySelector('strong').textContent} 부품을 선택했어요`;
  });
  $('#status-fix').addEventListener('click', () => {
    resistance = 1000;
    running = false;
    const button = $('[data-resistance="1000"]');
    $$('[data-resistance]').forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); });
    $('.resistor-part .part-label').textContent = '저항 1kΩ'; updateCircuit();
  });
  $('#sound-toggle').addEventListener('click', event => {
    const button = event.currentTarget;
    const isOn = button.getAttribute('aria-pressed') !== 'true';
    soundEnabled = isOn;
    try { localStorage.setItem('voltaicDraftSound', String(soundEnabled)); } catch {}
    button.setAttribute('aria-pressed', String(isOn)); button.innerHTML = `<span class="sound-dot"></span> 소리 ${isOn ? '켜짐' : '켜기'}`;
  });
  updateCircuit();
})();
