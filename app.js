/* ===================================================
   교실 자리 뽑기 — 배틀 로얄  (Vanilla JS)
   =================================================== */

// ─── State ───
const COLS = 6, ROWS = 6;
let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(true));
let students = [];          // 참여 학생 번호 배열 (문자열)
let excludedSet = new Set();
let colors = {};
let finishOrder = [];       // 확정 순서
let assignment = {};        // { "r-c": 번호 }
let lastMode = 'battle';

// ─── Battle State ───
let battleState = null;
let agents = [];
let cellPositions = {};

// ─── DOM refs ───
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const screens = {
  setup:  $('#screen-setup'),
  normal: $('#screen-normal'),
  battle: $('#screen-battle'),
  result: $('#screen-result'),
};

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

// ─── Helpers ───
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateColors(list) {
  const c = {};
  const step = 360 / list.length;
  list.forEach((n, i) => { c[n] = `hsl(${Math.round(i * step)}, 75%, 55%)`; });
  return c;
}

function activeSeats() {
  let count = 0;
  grid.forEach(row => row.forEach(v => { if (v) count++; }));
  return count;
}

function activeSeatKeys() {
  const keys = [];
  grid.forEach((row, r) => row.forEach((v, c) => { if (v) keys.push(`${r}-${c}`); }));
  return keys;
}

function assignSeats(ordered) {
  const a = {};
  let idx = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (grid[r][c] && idx < ordered.length)
        a[`${r}-${c}`] = ordered[idx++];
  return a;
}

// ─── Setup Screen ───
function updateStudents() {
  const last = parseInt($('#lastNumber').value) || 0;
  const exText = $('#excludeNumbers').value;
  excludedSet = new Set(
    exText.split(',').map(s => s.trim()).filter(s => /^\d+$/.test(s)).map(Number)
  );

  const preview = $('#studentPreview');
  preview.innerHTML = '';
  students = [];

  for (let i = 1; i <= last; i++) {
    const badge = document.createElement('span');
    badge.className = 'student-badge' + (excludedSet.has(i) ? ' excluded' : '');
    badge.textContent = i;
    preview.appendChild(badge);
    if (!excludedSet.has(i)) students.push(String(i));
  }

  $('#studentCount').textContent = students.length;
  checkMatch();
}

function renderSetupGrid() {
  const el = $('#setupGrid');
  el.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  el.innerHTML = '';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const seat = document.createElement('div');
      seat.className = 'seat ' + (grid[r][c] ? 'on' : 'off');
      seat.textContent = grid[r][c] ? (r * COLS + c + 1) : '✕';
      seat.addEventListener('click', () => {
        grid[r][c] = !grid[r][c];
        renderSetupGrid();
        checkMatch();
      });
      el.appendChild(seat);
    }
  }
  $('#seatCount').textContent = activeSeats();
}

function checkMatch() {
  const seats = activeSeats();
  const count = students.length;
  const match = count === seats && count > 0;
  const diff = count - seats;

  $('#btnNormal').disabled = !match;
  $('#btnBattle').disabled = !match;

  const warn = $('#warning');
  if (count > 0 && !match) {
    warn.classList.remove('hidden');
    warn.innerHTML = `<div class="warning-inner">자리 ${seats}개 / 학생 ${count}명 — ${
      diff > 0 ? `${diff}명 초과` : `${-diff}자리 초과`
    }</div>`;
  } else {
    warn.classList.add('hidden');
  }
}

// ─── Grid Rendering (display mode) ───
function renderDisplayGrid(containerId, assignMap) {
  const el = $(`#${containerId}`);
  el.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  el.innerHTML = '';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const key = `${r}-${c}`;
      const seat = document.createElement('div');
      seat.className = 'seat display';
      const name = assignMap[key];

      if (!grid[r][c]) {
        seat.classList.add('disabled');
      } else if (name) {
        seat.classList.add('filled');
        seat.style.backgroundColor = colors[name];
        seat.textContent = name;
      } else {
        seat.classList.add('empty');
      }
      el.appendChild(seat);
    }
  }
}

// ─── Ranking Rendering ───
function renderRanking(containerId, list) {
  const el = $(`#${containerId}`);
  el.innerHTML = '';
  list.forEach((name, i) => {
    const item = document.createElement('div');
    item.className = 'rank-item';

    const circle = document.createElement('span');
    circle.className = 'rank-circle';
    circle.style.backgroundColor = colors[name];
    circle.textContent = i + 1;

    const label = document.createElement('span');
    label.className = 'rank-name';
    label.textContent = `${name}번`;

    item.appendChild(circle);
    item.appendChild(label);

    if (i === 0) item.innerHTML += '<span class="rank-medal">🥇</span>';
    else if (i === 1) item.innerHTML += '<span class="rank-medal">🥈</span>';
    else if (i === 2) item.innerHTML += '<span class="rank-medal">🥉</span>';
    else if (i === list.length - 1) item.innerHTML += '<span class="rank-medal">🐢</span>';

    el.appendChild(item);
  });
}

// ───────────────────────────────────────────
//  2-A: Normal Mode
// ───────────────────────────────────────────
function startNormal() {
  lastMode = 'normal';
  colors = generateColors(students);
  showScreen('normal');

  const shuffled = shuffle(students);
  const container = $('#normalCards');
  container.innerHTML = '';

  const cards = shuffled.map(() => {
    const div = document.createElement('div');
    div.className = 'normal-card';
    div.textContent = '?';
    container.appendChild(div);
    return div;
  });

  // 슬롯 셔플 애니메이션
  let tick = 0;
  const shuffleInterval = setInterval(() => {
    tick++;
    cards.forEach(card => {
      if (!card.classList.contains('revealed'))
        card.textContent = students[Math.floor(Math.random() * students.length)];
    });
    if (tick > 20) {
      clearInterval(shuffleInterval);
      $('#normalTitle').textContent = '배정 결과 공개!';
      revealCards(shuffled, cards, 0);
    }
  }, 80);
}

function revealCards(shuffled, cards, idx) {
  if (idx >= shuffled.length) {
    finishOrder = shuffled;
    assignment = assignSeats(shuffled);
    setTimeout(() => {
      showScreen('result');
      renderResult();
    }, 600);
    return;
  }

  const card = cards[idx];
  const name = shuffled[idx];
  card.textContent = name;
  card.classList.add('revealed');
  card.style.backgroundColor = colors[name];
  card.innerHTML = `<span class="rank-badge">${idx + 1}</span>${name}`;

  setTimeout(() => revealCards(shuffled, cards, idx + 1), 120);
}

// ───────────────────────────────────────────
//  2-B: Battle Royale Mode
// ───────────────────────────────────────────
const SPEED_CONFIG = {
  normal:   { tick: 1000, transition: 900  },
  dramatic: { tick: 2000, transition: 1800 },
};

function startBattle() {
  if (battleState) clearInterval(battleState.tickInterval);

  lastMode = 'battle';
  colors = generateColors(students);

  battleState = {
    seatMap: {},
    pendingSeats: {},
    pendingRoundCount: {},
    round: 0,
    speed: 'normal',
    tickInterval: null,
    killLog: [],
    phase: 'playing',
    finishOrder: [],
    pauseTicksLeft: 0,
  };
  agents = [];
  cellPositions = {};

  showScreen('battle');

  // 속도 버튼 초기화
  $$('.speed-btn').forEach(b => b.classList.remove('active'));
  $('.speed-btn[data-speed="normal"]').classList.add('active');

  // UI 초기화
  $('#roundCounter').textContent = '0';
  $('#battlePhase').textContent = '진행 중...';
  $('#killLog').innerHTML = '<p class="placeholder">배틀이 곧 시작됩니다...</p>';
  $('#wandererCount').textContent = `남은 방랑자: ${students.length}명`;
  $('#battleStats').innerHTML = '';
  $('#battleOverlay').innerHTML = '';
  $('.battle-arena-wrap').classList.remove('shake');

  // 빈 격자 렌더
  updateBattleGrid();

  // 레이아웃 계산 후 초기화
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      computeCellPositions();
      initAgents();
      spawnAgents();
      updateBattleStats();

      const config = SPEED_CONFIG[battleState.speed];
      battleState.tickInterval = setInterval(battleTick, config.tick);
    });
  });
}

function computeCellPositions() {
  const arenaWrap = $('.battle-arena-wrap');
  const gridEl = $('#battleGrid');
  const arenaRect = arenaWrap.getBoundingClientRect();
  const cells = gridEl.children;

  cellPositions = {};

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const cell = cells[idx];
      const cellRect = cell.getBoundingClientRect();
      cellPositions[`${r}-${c}`] = {
        x: cellRect.left - arenaRect.left + cellRect.width / 2,
        y: cellRect.top - arenaRect.top + cellRect.height / 2,
      };
    }
  }

  // 격자 바운더리 (스폰 위치 계산용)
  const gridRect = gridEl.getBoundingClientRect();
  cellPositions._bounds = {
    left:   gridRect.left   - arenaRect.left,
    top:    gridRect.top    - arenaRect.top,
    right:  gridRect.right  - arenaRect.left,
    bottom: gridRect.bottom - arenaRect.top,
    width:  gridRect.width,
    height: gridRect.height,
  };
}

function initAgents() {
  agents = students.map(id => ({
    id,
    color: colors[id],
    stats: {
      atk: Math.ceil(Math.random() * 5),
      def: Math.ceil(Math.random() * 5),
      spd: Math.ceil(Math.random() * 5),
    },
    state: 'wandering',
    pos: { x: 0, y: 0 },
    target: null,
    consecutiveWins: 0,
    totalDefeats: 0,
    totalCaptures: 0,
    stunRoundsLeft: 0,
    invincibleRoundsLeft: 0,
    achievedInvincible: false,
    battling: false,
    domEl: null,
  }));
}

function spawnAgents() {
  const overlay = $('#battleOverlay');
  const b = cellPositions._bounds;
  const count = agents.length;
  const perimeter = 2 * (b.width + b.height);
  const margin = 25;
  const config = SPEED_CONFIG[battleState.speed];

  const shuffled = shuffle([...Array(count).keys()]);

  shuffled.forEach((si) => {
    const agent = agents[si];
    const t = (si / count) * perimeter;
    let x, y;

    if (t < b.width) {
      x = b.left + t; y = b.top - margin;
    } else if (t < b.width + b.height) {
      x = b.right + margin; y = b.top + (t - b.width);
    } else if (t < 2 * b.width + b.height) {
      x = b.right - (t - b.width - b.height); y = b.bottom + margin;
    } else {
      x = b.left - margin; y = b.bottom - (t - 2 * b.width - b.height);
    }

    agent.pos = { x, y };

    const el = document.createElement('div');
    el.className = 'student-circle';
    el.style.backgroundColor = agent.color;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.transitionDuration = config.transition + 'ms';
    el.dataset.student = agent.id;

    el.innerHTML = `
      <span class="circle-number">${agent.id}</span>
      <div class="stun-stars hidden">⭐</div>
      <div class="invincible-glow hidden"></div>
      <div class="crown-icon hidden">👑</div>
      <div class="student-tooltip">
        <div class="tooltip-title">${agent.id}번</div>
        <div>⚔${agent.stats.atk} 🛡${agent.stats.def} 💨${agent.stats.spd}</div>
        <div class="tooltip-record">0승 0패</div>
      </div>
    `;

    overlay.appendChild(el);
    agent.domEl = el;
  });
}

function getAgent(id) {
  return agents.find(a => a.id === id);
}

// ─── Battle Tick (매 라운드 자동 실행) ───
function battleTick() {
  if (!battleState || battleState.phase === 'done') return;

  // 배틀 연출 대기 중이면 스킵
  if (battleState.pauseTicksLeft > 0) {
    battleState.pauseTicksLeft--;
    return;
  }

  battleState.round++;

  // 1. 기절 회복
  agents.filter(a => a.state === 'stunned').forEach(a => {
    a.stunRoundsLeft--;
    if (a.stunRoundsLeft <= 0) {
      a.state = 'wandering';
      a.target = null;
      a.domEl.querySelector('.stun-stars').classList.add('hidden');
      a.domEl.classList.remove('stunned');
    }
  });

  // 2. 무적 해제
  agents.filter(a => a.invincibleRoundsLeft > 0).forEach(a => {
    a.invincibleRoundsLeft--;
    if (a.invincibleRoundsLeft <= 0) {
      a.domEl.querySelector('.invincible-glow').classList.add('hidden');
      a.domEl.classList.remove('invincible');
    }
  });

  // 3. 방랑자 타겟 배정
  agents.filter(a => a.state === 'wandering').forEach(a => {
    const target = pickTarget(a);
    if (target) {
      a.target = target;
      a.state = 'moving';
    }
  });

  // 4. 이동
  agents.filter(a => a.state === 'moving').forEach(a => {
    moveTowardTarget(a);
  });

  // 5. 도착 체크 (빠른 순 우선)
  const arrivals = agents
    .filter(a => a.state === 'moving' && hasArrived(a))
    .sort((a, b) => b.stats.spd - a.stats.spd);
  arrivals.forEach(a => handleArrival(a));

  // 6. 대기 자리 확정 승격
  promotePendingSeats();

  // 7. UI 업데이트
  updateBattleUI();

  // 9. 완료 체크
  if (agents.every(a => a.state === 'locked')) {
    endBattle();
    return;
  }

  // 10. 안전장치: 너무 오래 걸리면 강제 배정
  if (battleState.round > students.length * 10) {
    forceAssignAll();
    updateBattleUI();
    if (agents.every(a => a.state === 'locked')) {
      endBattle();
    }
  }
}

// ─── 타겟 선택 ───
function pickTarget(agent) {
  const seatKeys = activeSeatKeys();
  const totalAgents = agents.length;

  // 초반 라운드에는 자리 수를 제한해서 경쟁을 유도
  // 라운드가 진행될수록 개방되는 자리가 늘어남
  const availableSeats = seatKeys.filter(k => !battleState.seatMap[k]);
  const openRatio = Math.min(1, (battleState.round + 1) / (totalAgents * 0.8));
  const openCount = Math.max(Math.ceil(totalAgents * 0.4), Math.ceil(availableSeats.length * openRatio));

  // 시드 기반으로 매 라운드 같은 자리 세트 유지 (셔플용)
  const shuffled = [...availableSeats].sort((a, b) => {
    const ha = hashKey(a, battleState.round);
    const hb = hashKey(b, battleState.round);
    return ha - hb;
  });
  const openSeats = new Set(shuffled.slice(0, openCount));

  // 우선순위 1: 빈 자리 (pending 아닌 곳) — 가까운 3개 중 랜덤 선택
  const emptySeats = seatKeys.filter(k =>
    !battleState.seatMap[k] && !battleState.pendingSeats[k] && openSeats.has(k)
  );
  if (emptySeats.length > 0) {
    const scored = emptySeats.map(k => {
      const pos = cellPositions[k];
      if (!pos) return null;
      return { key: k, dist: Math.hypot(pos.x - agent.pos.x, pos.y - agent.pos.y) };
    }).filter(Boolean).sort((a, b) => a.dist - b.dist);
    const pick = scored[Math.floor(Math.random() * Math.min(3, scored.length))];
    if (pick) {
      const [r, c] = pick.key.split('-').map(Number);
      return { r, c };
    }
  }

  // 우선순위 2: 다른 사람이 점령 중인 자리 빼앗기
  const stealable = Object.keys(battleState.pendingSeats)
    .filter(k => battleState.pendingSeats[k] !== agent.id);
  if (stealable.length > 0) {
    const key = stealable[Math.floor(Math.random() * stealable.length)];
    const [r, c] = key.split('-').map(Number);
    return { r, c };
  }

  // 우선순위 3: 열리지 않은 빈 자리라도 선택 (후반 안전장치)
  const anyEmpty = seatKeys.filter(k =>
    !battleState.seatMap[k] && !battleState.pendingSeats[k]
  );
  if (anyEmpty.length > 0) {
    const pick = anyEmpty[Math.floor(Math.random() * anyEmpty.length)];
    const [r, c] = pick.split('-').map(Number);
    return { r, c };
  }

  return null;
}

// 간단한 해시 함수 (라운드별 자리 셔플용)
function hashKey(key, round) {
  let h = round * 2654435761;
  for (let i = 0; i < key.length; i++) {
    h = ((h << 5) - h + key.charCodeAt(i)) | 0;
  }
  return h;
}

// ─── 이동 ───
function moveTowardTarget(agent) {
  if (!agent.target) return;
  const key = `${agent.target.r}-${agent.target.c}`;
  const targetPos = cellPositions[key];
  if (!targetPos) return;

  const dx = targetPos.x - agent.pos.x;
  const dy = targetPos.y - agent.pos.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 5) return;

  const moveSpeed = 25 + agent.stats.spd * 15; // spd 1~5 → 40~100 px/tick

  if (dist <= moveSpeed) {
    agent.pos.x = targetPos.x;
    agent.pos.y = targetPos.y;
  } else {
    const ratio = moveSpeed / dist;
    agent.pos.x += dx * ratio;
    agent.pos.y += dy * ratio;
  }

  agent.domEl.style.left = agent.pos.x + 'px';
  agent.domEl.style.top = agent.pos.y + 'px';
}

function hasArrived(agent) {
  if (!agent.target) return false;
  const key = `${agent.target.r}-${agent.target.c}`;
  const targetPos = cellPositions[key];
  if (!targetPos) return false;
  return Math.hypot(targetPos.x - agent.pos.x, targetPos.y - agent.pos.y) < 8;
}

// ─── 도착 처리 ───
function handleArrival(agent) {
  const key = `${agent.target.r}-${agent.target.c}`;

  // 확정된 자리 → 못 뺏음
  if (battleState.seatMap[key]) {
    agent.state = 'wandering';
    agent.target = null;
    return;
  }

  // 누가 점령 중 → 배틀!
  if (battleState.pendingSeats[key]) {
    const defenderId = battleState.pendingSeats[key];
    const defender = getAgent(defenderId);
    if (defender && !defender.battling && defender.state !== 'locked') {
      resolveBattle(agent, defender, key);
    } else {
      // 상대가 이미 싸우는 중 → 다른 자리 찾기
      agent.state = 'wandering';
      agent.target = null;
    }
    return;
  }

  // 빈 자리 → 점령
  claimSeat(agent, key);
}

// ─── 자리 점령 ───
function claimSeat(agent, key) {
  battleState.pendingSeats[key] = agent.id;
  battleState.pendingRoundCount[key] = 0;
  agent.state = 'seated';
  agent.totalCaptures++;

  // 자리로 이동
  const pos = cellPositions[key];
  agent.pos.x = pos.x;
  agent.pos.y = pos.y;
  agent.domEl.style.left = pos.x + 'px';
  agent.domEl.style.top = pos.y + 'px';
}

// ─── 배틀 해결 ───
function resolveBattle(attacker, defender, key) {
  // 충돌(2초) + 주사위(2.5초) + 여유 → 6틱 대기
  battleState.pauseTicksLeft = 6;

  const pos = cellPositions[key];
  const offset = 24;

  // 배틀 중 플래그
  attacker.battling = true;
  defender.battling = true;

  // 공격자·방어자를 좌우로 벌려서 충돌 준비
  attacker.domEl.style.left = (pos.x - offset) + 'px';
  attacker.domEl.style.top = pos.y + 'px';
  defender.domEl.style.left = (pos.x + offset) + 'px';
  defender.domEl.style.top = pos.y + 'px';

  // 실제로 공이 왔다갔다 부딪히는 애니메이션 (2초)
  attacker.domEl.classList.add('battling-left');
  defender.domEl.classList.add('battling-right');

  showScreenShake();

  // 부딪힐 때마다 먼지 이펙트 (0.5초 주기 × 4회, 35% 지점이 충돌)
  for (let i = 0; i < 4; i++) {
    setTimeout(() => spawnDust(pos.x, pos.y), i * 500 + 175);
  }

  // 결과 미리 계산 (적용은 나중에)
  const isInvincible = defender.invincibleRoundsLeft > 0;
  let attackerWins = false;
  if (!isInvincible) {
    const atkRoll = Math.ceil(Math.random() * 6) + attacker.stats.atk;
    const defRoll = Math.ceil(Math.random() * 6) + defender.stats.def;
    attackerWins = atkRoll > defRoll;
  }

  // ── 2초 후: 충돌 종료 → 결과 표시 ──
  setTimeout(() => {
    if (!battleState) return;
    attacker.domEl.classList.remove('battling-left');
    defender.domEl.classList.remove('battling-right');

    showBattleResult(attacker, defender, key, attackerWins);
  }, 2000);

  // ── 4.5초 후: 결과 적용 (승자 자리 확보, 패자 밀려남) ──
  setTimeout(() => {
    if (!battleState) return;

    attacker.battling = false;
    defender.battling = false;

    if (isInvincible) {
      // 방어자 원위치
      defender.pos = { x: pos.x, y: pos.y };
      defender.domEl.style.left = pos.x + 'px';
      defender.domEl.style.top = pos.y + 'px';
      addKillLog(`🛡 ${defender.id}번이 무적으로 ${attacker.id}번을 막았다!`);
      stunAgent(attacker);
    } else if (attackerWins) {
      // 공격자 승리 → 자리 차지
      battleState.pendingSeats[key] = attacker.id;
      battleState.pendingRoundCount[key] = 0;
      attacker.state = 'seated';
      attacker.totalCaptures++;
      attacker.consecutiveWins++;
      attacker.pos = { x: pos.x, y: pos.y };
      attacker.domEl.style.left = pos.x + 'px';
      attacker.domEl.style.top = pos.y + 'px';

      checkInvincible(attacker);
      stunAgent(defender);
      addKillLog(`⚔ ${attacker.id}번이 ${defender.id}번을 밀어냈다!`);
      if (defender.totalDefeats >= 3) forceAssign(defender);
    } else {
      // 방어자 승리 → 공격자 밀려남
      defender.consecutiveWins++;
      defender.pos = { x: pos.x, y: pos.y };
      defender.domEl.style.left = pos.x + 'px';
      defender.domEl.style.top = pos.y + 'px';

      checkInvincible(defender);
      stunAgent(attacker);
      addKillLog(`🛡 ${defender.id}번이 ${attacker.id}번의 공격을 막았다!`);
      if (attacker.totalDefeats >= 3) forceAssign(attacker);
    }

    updateBattleUI();
  }, 4500);
}

// ─── 기절 처리 ───
function stunAgent(agent) {
  if (agent.state === 'locked') return;

  agent.state = 'stunned';
  agent.stunRoundsLeft = 1;
  agent.consecutiveWins = 0;
  agent.totalDefeats++;
  agent.target = null;

  // 격자 바깥으로 밀려남
  const b = cellPositions._bounds;
  const side = Math.floor(Math.random() * 4);
  switch (side) {
    case 0: agent.pos = { x: b.left + Math.random() * b.width, y: b.top - 20 }; break;
    case 1: agent.pos = { x: b.right + 20, y: b.top + Math.random() * b.height }; break;
    case 2: agent.pos = { x: b.left + Math.random() * b.width, y: b.bottom + 20 }; break;
    case 3: agent.pos = { x: b.left - 20, y: b.top + Math.random() * b.height }; break;
  }

  agent.domEl.style.left = agent.pos.x + 'px';
  agent.domEl.style.top = agent.pos.y + 'px';
  agent.domEl.classList.add('stunned');
  agent.domEl.querySelector('.stun-stars').classList.remove('hidden');
}

// ─── 무적 체크 ───
function checkInvincible(agent) {
  if (agent.consecutiveWins >= 3) {
    agent.invincibleRoundsLeft = 1;
    agent.consecutiveWins = 0;
    agent.achievedInvincible = true;
    agent.domEl.classList.add('invincible');
    agent.domEl.querySelector('.invincible-glow').classList.remove('hidden');
    addKillLog(`🌟 ${agent.id}번이 무적 상태 돌입!`);
  }
}

// ─── 대기 자리 → 확정 승격 ───
function promotePendingSeats() {
  const threshold = 3;

  Object.keys(battleState.pendingSeats).forEach(key => {
    battleState.pendingRoundCount[key] = (battleState.pendingRoundCount[key] || 0) + 1;

    if (battleState.pendingRoundCount[key] >= threshold) {
      const studentId = battleState.pendingSeats[key];
      battleState.seatMap[key] = studentId;
      delete battleState.pendingSeats[key];
      delete battleState.pendingRoundCount[key];

      const agent = getAgent(studentId);
      if (agent) {
        agent.state = 'locked';
        battleState.finishOrder.push(studentId);
        agent.domEl.classList.add('locked');
        agent.domEl.querySelector('.crown-icon').classList.remove('hidden');
        addKillLog(`👑 ${agent.id}번 자리 확정!`);
      }
    }
  });
}

// ─── 강제 배정 (3패) ───
function forceAssign(agent) {
  if (agent.state === 'locked') return;

  const emptySeats = activeSeatKeys().filter(k =>
    !battleState.seatMap[k] && !battleState.pendingSeats[k]
  );

  if (emptySeats.length === 0) {
    agent.state = 'wandering';
    return;
  }

  const key = emptySeats[Math.floor(Math.random() * emptySeats.length)];
  battleState.seatMap[key] = agent.id;
  agent.state = 'locked';
  battleState.finishOrder.push(agent.id);

  const pos = cellPositions[key];
  agent.pos.x = pos.x;
  agent.pos.y = pos.y;
  agent.domEl.style.left = pos.x + 'px';
  agent.domEl.style.top = pos.y + 'px';

  agent.domEl.classList.remove('stunned');
  agent.domEl.querySelector('.stun-stars').classList.add('hidden');
  agent.domEl.classList.add('locked');
  agent.domEl.querySelector('.crown-icon').classList.remove('hidden');

  addKillLog(`❌ ${agent.id}번 3패 → 강제 배정!`);
}

function forceAssignAll() {
  agents.filter(a => a.state !== 'locked').forEach(a => forceAssign(a));
}

// ─── 배틀 종료 ───
function endBattle() {
  clearInterval(battleState.tickInterval);
  battleState.phase = 'done';

  finishOrder = [...battleState.finishOrder];
  assignment = { ...battleState.seatMap };

  $('#battlePhase').textContent = '배틀 종료!';

  setTimeout(() => {
    showScreen('result');
    renderResult();
    renderBattleAwards();
  }, 1500);
}

// ─── 배틀 UI 업데이트 ───
function updateBattleGrid() {
  const el = $('#battleGrid');
  el.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  el.innerHTML = '';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const key = `${r}-${c}`;
      const seat = document.createElement('div');
      seat.className = 'seat display';

      if (!grid[r][c]) {
        seat.classList.add('disabled');
      } else if (battleState?.seatMap[key]) {
        const name = battleState.seatMap[key];
        seat.classList.add('filled', 'locked-seat');
        seat.style.backgroundColor = colors[name];
        seat.innerHTML = `<span class="seat-icon">👑</span>${name}`;
      } else if (battleState?.pendingSeats[key]) {
        const name = battleState.pendingSeats[key];
        seat.classList.add('filled', 'pending-seat');
        seat.style.backgroundColor = colors[name];
        seat.innerHTML = `<span class="seat-icon">🚩</span>${name}`;
      } else {
        seat.classList.add('empty');
      }

      el.appendChild(seat);
    }
  }
}

function updateBattleUI() {
  updateBattleGrid();

  $('#roundCounter').textContent = battleState.round;

  const notLocked = agents.filter(a => a.state !== 'locked').length;
  $('#wandererCount').textContent = `남은 방랑자: ${notLocked}명`;

  updateBattleStats();

  // 툴팁 전적 갱신
  agents.forEach(a => {
    const record = a.domEl?.querySelector('.tooltip-record');
    if (record) record.textContent = `${a.totalCaptures}승 ${a.totalDefeats}패`;
  });
}

function updateBattleStats() {
  const el = $('#battleStats');
  el.innerHTML = '';

  agents.forEach(agent => {
    const item = document.createElement('div');
    item.className = 'battle-stat-item';
    if (agent.state === 'locked') item.classList.add('stat-locked');
    if (agent.state === 'stunned') item.classList.add('stat-stunned');

    let stateIcon = '';
    if (agent.state === 'locked') stateIcon = '👑';
    else if (agent.state === 'stunned') stateIcon = '💫';
    else if (agent.invincibleRoundsLeft > 0) stateIcon = '🛡';

    item.innerHTML = `
      <span class="stat-color" style="background:${agent.color}"></span>
      <span class="stat-id">${agent.id}번</span>
      <span class="stat-detail">⚔${agent.stats.atk} 🛡${agent.stats.def} 💨${agent.stats.spd}</span>
      <span class="stat-record">${agent.totalCaptures}승 ${agent.totalDefeats}패</span>
      <span class="stat-state">${stateIcon}</span>
    `;
    el.appendChild(item);
  });
}

function addKillLog(text) {
  battleState.killLog.push(text);
  const el = $('#killLog');
  const last5 = battleState.killLog.slice(-5);
  el.innerHTML = last5.map((log, i) =>
    `<div class="kill-entry${i === last5.length - 1 ? ' flash' : ''}">${log}</div>`
  ).join('');
}

// ─── 연출 이펙트 ───
function showScreenShake() {
  const arena = $('.battle-arena-wrap');
  arena.classList.remove('shake');
  void arena.offsetWidth; // 리플로우 강제 → 애니메이션 재시작
  arena.classList.add('shake');
  setTimeout(() => arena.classList.remove('shake'), 400);
}

function showBattleResult(attacker, defender, seatKey, attackerWins) {
  const pos = cellPositions[seatKey];
  if (!pos) return;

  const banner = document.createElement('div');
  banner.className = 'battle-result-banner';
  banner.style.left = pos.x + 'px';
  banner.style.top = (pos.y - 35) + 'px';

  const winner = attackerWins ? attacker : defender;
  const winClass = attackerWins ? 'atk-win' : 'def-win';

  banner.innerHTML = `
    <div class="result-matchup">
      <span style="color:${attacker.color}">${attacker.id}번</span>
      <span class="vs-text">VS</span>
      <span style="color:${defender.color}">${defender.id}번</span>
    </div>
    <div class="result-winner ${winClass}">${winner.id}번 승리!</div>
  `;

  $('#battleOverlay').appendChild(banner);
  requestAnimationFrame(() => banner.classList.add('show'));

  setTimeout(() => banner.classList.add('fade-out'), 2200);
  setTimeout(() => banner.remove(), 2800);
}

// 충돌 시 먼지 파티클
function spawnDust(x, y) {
  const overlay = $('#battleOverlay');
  const colors = ['#d4c5a9', '#b8a88a', '#c9b896', '#a89878'];

  for (let i = 0; i < 8; i++) {
    const p = document.createElement('div');
    p.className = 'dust-particle';
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.width = (3 + Math.random() * 5) + 'px';
    p.style.height = p.style.width;
    p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];

    const angle = Math.random() * Math.PI * 2;
    const dist = 20 + Math.random() * 30;
    p.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    p.style.setProperty('--dust-dur', (0.4 + Math.random() * 0.4) + 's');

    overlay.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

// ─── 배틀 시상식 (결과 화면) ───
function renderBattleAwards() {
  const existing = $('#battleAwards');
  if (existing) existing.remove();

  if (lastMode !== 'battle' || agents.length === 0) return;

  const mvp = agents.reduce((a, b) => a.totalCaptures > b.totalCaptures ? a : b);
  const mostDefeated = agents.reduce((a, b) => a.totalDefeats > b.totalDefeats ? a : b);
  const invincibles = agents.filter(a => a.achievedInvincible);

  const awardsEl = document.createElement('div');
  awardsEl.className = 'card battle-awards';
  awardsEl.id = 'battleAwards';

  awardsEl.innerHTML = `
    <h2>배틀 로얄 시상식</h2>
    <div class="award-item">
      <span class="award-icon">🏆</span>
      <span class="award-label">MVP (최다 점령)</span>
      <span class="award-name" style="color:${mvp.color}">${mvp.id}번 (${mvp.totalCaptures}회)</span>
    </div>
    <div class="award-item">
      <span class="award-icon">💀</span>
      <span class="award-label">최다 패배</span>
      <span class="award-name" style="color:${mostDefeated.color}">${mostDefeated.id}번 (${mostDefeated.totalDefeats}회)</span>
    </div>
    ${invincibles.length > 0 ? `
    <div class="award-item">
      <span class="award-icon">🛡</span>
      <span class="award-label">무적 달성</span>
      <span class="award-name">${invincibles.map(a => `<span style="color:${a.color}">${a.id}번</span>`).join(', ')}</span>
    </div>` : ''}
  `;

  $('.result-layout').appendChild(awardsEl);
}

// ─── Result Screen ───
function renderResult() {
  if (lastMode !== 'battle') {
    assignment = assignSeats(finishOrder);
  }
  renderDisplayGrid('resultGrid', assignment);
  renderRanking('resultRanking', finishOrder);

  // 모드별 랭킹 제목 변경
  $('#resultRankTitle').textContent = lastMode === 'battle' ? '배정 순서' : '도착 순위';
}

// ─── Screenshots ───
async function takeScreenshot() {
  try {
    const canvas = await html2canvas($('#captureArea'), { backgroundColor: '#ffffff', scale: 2 });
    const link = document.createElement('a');
    link.download = `자리배치_${new Date().toLocaleDateString('ko-KR')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (e) {
    console.error('스크린샷 실패:', e);
  }
}

// ───────────────────────────────────────────
//  Event Listeners
// ───────────────────────────────────────────
$('#lastNumber').addEventListener('input', updateStudents);
$('#excludeNumbers').addEventListener('input', updateStudents);

$('#btnNormal').addEventListener('click', startNormal);
$('#btnBattle').addEventListener('click', startBattle);

// 속도 조절
$$('.speed-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!battleState || battleState.phase === 'done') return;

    $$('.speed-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const speed = btn.dataset.speed;
    battleState.speed = speed;

    // 결승전 중에는 속도 변경 무시
    if (battleState.phase === 'finals') return;

    clearInterval(battleState.tickInterval);
    const config = SPEED_CONFIG[speed];
    battleState.tickInterval = setInterval(battleTick, config.tick);

    document.querySelectorAll('.student-circle').forEach(el => {
      el.style.transitionDuration = config.transition + 'ms';
    });
  });
});

$('#btnScreenshot').addEventListener('click', takeScreenshot);

$('#btnRetry').addEventListener('click', () => {
  if (lastMode === 'battle') startBattle();
  else startNormal();
});

$('#btnReset').addEventListener('click', () => {
  if (battleState) {
    clearInterval(battleState.tickInterval);
    battleState = null;
  }
  showScreen('setup');
});

// ─── Init ───
renderSetupGrid();
updateStudents();
