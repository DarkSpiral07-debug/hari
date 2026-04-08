// ============================================================
//  8-PUZZLE SOLVER — puzzle.js
// ============================================================

// Default states (from the problem image)
const DEFAULT_INITIAL = [1, 2, 3, 8, 0, 4, 7, 6, 5];
const DEFAULT_GOAL    = [2, 8, 1, 0, 4, 3, 7, 6, 5];

let initialState = [...DEFAULT_INITIAL];
let goalState    = [...DEFAULT_GOAL];
let selectedAlgo = 'bfs';

let solutionSteps  = [];
let currentStep    = 0;
let playInterval   = null;
let isPlaying      = false;

// ============================================================
//  GRID RENDERING
// ============================================================
function renderGrid(containerId, state, clickable = true, label = '') {
  const grid = document.getElementById(containerId);
  grid.innerHTML = '';

  const blankIdx = state.indexOf(0);
  const movable  = getMovableIndices(blankIdx);

  state.forEach((val, idx) => {
    const tile = document.createElement('div');
    tile.classList.add('tile');

    if (val === 0) {
      tile.classList.add('empty');
    } else {
      tile.textContent = val;
      if (clickable && movable.includes(idx)) tile.classList.add('movable');
      if (clickable) {
        tile.addEventListener('click', () => handleTileClick(containerId, idx));
      } else {
        tile.classList.add('locked');
      }
    }
    grid.appendChild(tile);
  });
}

function handleTileClick(containerId, idx) {
  const state = containerId === 'initial-grid' ? initialState : goalState;
  const blankIdx = state.indexOf(0);

  if (!getMovableIndices(blankIdx).includes(idx)) return;

  // Swap tile with blank
  [state[blankIdx], state[idx]] = [state[idx], state[blankIdx]];

  renderGrid(containerId, state, true);

  // Animate the moved tile (it's now at blankIdx)
  const grid = document.getElementById(containerId);
  const tiles = grid.querySelectorAll('.tile');
  tiles[blankIdx].classList.add('moved');
  setTimeout(() => tiles[blankIdx].classList.remove('moved'), 300);
}

function getMovableIndices(blankIdx) {
  const row = Math.floor(blankIdx / 3);
  const col = blankIdx % 3;
  const moves = [];
  if (row > 0) moves.push(blankIdx - 3);
  if (row < 2) moves.push(blankIdx + 3);
  if (col > 0) moves.push(blankIdx - 1);
  if (col < 2) moves.push(blankIdx + 1);
  return moves;
}

// ============================================================
//  PUZZLE ALGORITHMS
// ============================================================

function stateKey(state) { return state.join(','); }

function getNeighbors(state) {
  const blankIdx = state.indexOf(0);
  const neighbors = [];
  for (const idx of getMovableIndices(blankIdx)) {
    const next = [...state];
    [next[blankIdx], next[idx]] = [next[idx], next[blankIdx]];
    neighbors.push({ state: next, moved: next[blankIdx] }); // moved tile is now at blankIdx
  }
  return neighbors;
}

function isSolvable(state) {
  const arr = state.filter(v => v !== 0);
  let inv = 0;
  for (let i = 0; i < arr.length; i++)
    for (let j = i + 1; j < arr.length; j++)
      if (arr[i] > arr[j]) inv++;
  return inv % 2 === 0;
}

// Manhattan Distance heuristic
function manhattan(state, goal) {
  let dist = 0;
  for (let i = 0; i < 9; i++) {
    if (state[i] === 0) continue;
    const goalIdx = goal.indexOf(state[i]);
    dist += Math.abs(Math.floor(i / 3) - Math.floor(goalIdx / 3))
          + Math.abs((i % 3) - (goalIdx % 3));
  }
  return dist;
}

// ---- BFS ----
function solveBFS(start, goal) {
  const visited = new Set();
  const queue = [{ state: start, path: [start] }];
  let nodes = 0;

  while (queue.length > 0) {
    const { state, path } = queue.shift();
    nodes++;
    const key = stateKey(state);
    if (visited.has(key)) continue;
    visited.add(key);

    if (stateKey(state) === stateKey(goal)) return { path, nodes };
    if (nodes > 200000) return null; // safety

    for (const { state: next } of getNeighbors(state)) {
      if (!visited.has(stateKey(next))) {
        queue.push({ state: next, path: [...path, next] });
      }
    }
  }
  return null;
}

// ---- DFS (depth limited) ----
function solveDFS(start, goal, maxDepth = 40) {
  const goalKey = stateKey(goal);
  let nodes = 0;

  function dfs(state, path, visited, depth) {
    nodes++;
    if (stateKey(state) === goalKey) return path;
    if (depth === 0 || nodes > 200000) return null;

    for (const { state: next } of getNeighbors(state)) {
      const key = stateKey(next);
      if (!visited.has(key)) {
        visited.add(key);
        const result = dfs(next, [...path, next], visited, depth - 1);
        if (result) return result;
        visited.delete(key);
      }
    }
    return null;
  }

  const visited = new Set([stateKey(start)]);
  const path = dfs(start, [start], visited, maxDepth);
  return path ? { path, nodes } : null;
}

// ---- A* ----
function solveAStar(start, goal) {
  const goalKey = stateKey(goal);
  let nodes = 0;

  // Min-heap priority queue (simple array-based)
  const open = [];
  const gScore = new Map();
  const cameFrom = new Map();

  const startKey = stateKey(start);
  gScore.set(startKey, 0);
  open.push({ state: start, f: manhattan(start, goal), g: 0 });

  while (open.length > 0) {
    // Pop lowest f
    open.sort((a, b) => a.f - b.f);
    const { state, g } = open.shift();
    nodes++;
    const key = stateKey(state);

    if (key === goalKey) {
      // Reconstruct path
      const path = [state];
      let cur = key;
      while (cameFrom.has(cur)) {
        cur = cameFrom.get(cur);
        path.unshift(JSON.parse('[' + cur + ']'));
      }
      return { path, nodes };
    }

    if (nodes > 200000) return null;

    for (const { state: next } of getNeighbors(state)) {
      const nextKey = stateKey(next);
      const tentativeG = g + 1;
      if (!gScore.has(nextKey) || tentativeG < gScore.get(nextKey)) {
        gScore.set(nextKey, tentativeG);
        cameFrom.set(nextKey, key);
        open.push({ state: next, f: tentativeG + manhattan(next, goal), g: tentativeG });
      }
    }
  }
  return null;
}

// ---- GREEDY BEST-FIRST ----
function solveGreedy(start, goal) {
  const goalKey = stateKey(goal);
  let nodes = 0;
  const visited = new Set();
  const cameFrom = new Map();
  const open = [{ state: start, h: manhattan(start, goal) }];

  while (open.length > 0) {
    open.sort((a, b) => a.h - b.h);
    const { state } = open.shift();
    nodes++;
    const key = stateKey(state);
    if (visited.has(key)) continue;
    visited.add(key);

    if (key === goalKey) {
      const path = [state];
      let cur = key;
      while (cameFrom.has(cur)) {
        cur = cameFrom.get(cur);
        path.unshift(JSON.parse('[' + cur + ']'));
      }
      return { path, nodes };
    }

    if (nodes > 200000) return null;

    for (const { state: next } of getNeighbors(state)) {
      const nextKey = stateKey(next);
      if (!visited.has(nextKey)) {
        cameFrom.set(nextKey, key);
        open.push({ state: next, h: manhattan(next, goal) });
      }
    }
  }
  return null;
}

// ============================================================
//  SOLVE HANDLER
// ============================================================
function solve() {
  clearSolution();

  if (!isSolvable(initialState) || !isSolvable(goalState)) {
    showToast('This puzzle configuration is not solvable!', 'error');
    return;
  }

  if (stateKey(initialState) === stateKey(goalState)) {
    showToast('Already at goal state!', '');
    return;
  }

  const btn = document.getElementById('btn-solve');
  btn.classList.add('solving');
  btn.textContent = '⟳ SOLVING...';

  setTimeout(() => {
    const t0 = performance.now();
    let result;

    try {
      if (selectedAlgo === 'bfs')    result = solveBFS(initialState, goalState);
      else if (selectedAlgo === 'dfs') result = solveDFS(initialState, goalState);
      else if (selectedAlgo === 'astar') result = solveAStar(initialState, goalState);
      else if (selectedAlgo === 'greedy') result = solveGreedy(initialState, goalState);
    } catch(e) {
      result = null;
    }

    const t1 = performance.now();

    btn.classList.remove('solving');
    btn.innerHTML = '<span class="btn-icon">▶</span> SOLVE';

    if (!result) {
      showToast('No solution found (limit reached). Try A★!', 'error');
      return;
    }

    solutionSteps = result.path;
    currentStep   = 0;

    // Show stats
    const statsRow = document.getElementById('stats-row');
    statsRow.style.display = 'grid';
    document.getElementById('stat-moves').textContent  = result.path.length - 1;
    document.getElementById('stat-nodes').textContent  = result.nodes.toLocaleString();
    document.getElementById('stat-time').textContent   = (t1 - t0).toFixed(1);
    document.getElementById('stat-algo').textContent   = selectedAlgo.toUpperCase();

    renderSolutionSection();
    showToast(`Solved in ${result.path.length - 1} moves!`);
  }, 50);
}

// ============================================================
//  SOLUTION PLAYBACK
// ============================================================
function renderSolutionSection() {
  const section = document.getElementById('solution-section');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  renderSolutionStep(0);
  buildStepsStrip();
  updateStepCounter();
}

function renderSolutionStep(step) {
  const state = solutionSteps[step];
  const prev  = step > 0 ? solutionSteps[step - 1] : null;

  // Find which tile moved
  let movedTile = null;
  if (prev) {
    for (let i = 0; i < 9; i++) {
      if (prev[i] !== state[i] && state[i] !== 0) {
        movedTile = state[i];
      }
    }
  }

  const grid = document.getElementById('solution-grid');
  grid.innerHTML = '';

  const prevBlank = prev ? prev.indexOf(0) : -1;

  state.forEach((val, idx) => {
    const tile = document.createElement('div');
    tile.classList.add('tile', 'locked');
    if (val === 0) {
      tile.classList.add('empty');
    } else {
      tile.textContent = val;
      if (prev && idx === prevBlank) {
        tile.classList.add('highlight', 'moved');
      }
    }
    grid.appendChild(tile);
  });

  // Move indicator
  const mi = document.getElementById('move-indicator');
  if (step === 0) {
    mi.innerHTML = `<span class="mi-label">INITIAL STATE</span>Starting position`;
  } else {
    const dir = getMoveDirection(prev, state);
    mi.innerHTML = `
      <span class="mi-label">MOVE ${step}</span>
      Tile <strong style="color:var(--accent)">${movedTile}</strong> → ${dir}
      <br><br>
      <small style="color:var(--text-muted)">
        Step ${step} of ${solutionSteps.length - 1}
      </small>
    `;
  }

  // Highlight active step in strip
  document.querySelectorAll('.step-mini').forEach((el, i) => {
    el.classList.toggle('active', i === step);
    if (i === step) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  });

  updateStepCounter();
}

function getMoveDirection(prev, cur) {
  const pb = prev.indexOf(0);
  const cb = cur.indexOf(0);
  const d = cb - pb;
  if (d === -3) return '↑ UP';
  if (d === 3)  return '↓ DOWN';
  if (d === -1) return '← LEFT';
  if (d === 1)  return '→ RIGHT';
  return '?';
}

function buildStepsStrip() {
  const strip = document.getElementById('steps-strip');
  strip.innerHTML = '';

  solutionSteps.forEach((state, i) => {
    const mini = document.createElement('div');
    mini.classList.add('step-mini');
    if (i === 0) mini.classList.add('active');

    const prev = i > 0 ? solutionSteps[i-1] : null;
    const movedIdx = prev ? prev.indexOf(0) : -1;

    state.forEach((val, idx) => {
      const cell = document.createElement('div');
      cell.classList.add('step-mini-cell');
      if (val === 0) cell.classList.add('empty');
      else {
        cell.textContent = val;
        if (prev && idx === movedIdx) cell.classList.add('moved');
      }
      mini.appendChild(cell);
    });

    mini.addEventListener('click', () => {
      stopPlay();
      currentStep = i;
      renderSolutionStep(i);
    });

    strip.appendChild(mini);
  });
}

function updateStepCounter() {
  document.getElementById('step-counter').textContent =
    `Step ${currentStep} / ${solutionSteps.length - 1}`;
}

function stepPrev() {
  if (currentStep > 0) {
    currentStep--;
    renderSolutionStep(currentStep);
  }
}

function stepNext() {
  if (currentStep < solutionSteps.length - 1) {
    currentStep++;
    renderSolutionStep(currentStep);
  }
}

function togglePlay() {
  if (isPlaying) {
    stopPlay();
  } else {
    startPlay();
  }
}

function startPlay() {
  if (currentStep >= solutionSteps.length - 1) currentStep = 0;
  isPlaying = true;
  document.getElementById('btn-play').textContent = '⏸ PAUSE';

  playInterval = setInterval(() => {
    if (currentStep >= solutionSteps.length - 1) {
      stopPlay();
      return;
    }
    currentStep++;
    renderSolutionStep(currentStep);
  }, 600);
}

function stopPlay() {
  isPlaying = false;
  clearInterval(playInterval);
  document.getElementById('btn-play').textContent = '⏵ PLAY';
}

function clearSolution() {
  stopPlay();
  solutionSteps = [];
  currentStep = 0;
  document.getElementById('solution-section').style.display = 'none';
  document.getElementById('stats-row').style.display = 'none';
}

// ============================================================
//  SHUFFLE & RESET
// ============================================================
function shuffle(state) {
  let s = [...state];
  for (let i = 0; i < 200; i++) {
    const blank = s.indexOf(0);
    const moves = getMovableIndices(blank);
    const pick  = moves[Math.floor(Math.random() * moves.length)];
    [s[blank], s[pick]] = [s[pick], s[blank]];
  }
  return s;
}

// ============================================================
//  TOAST
// ============================================================
let toastTimeout;
function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast show' + (type === 'error' ? ' error' : '');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.className = 'toast'; }, 3500);
}

// ============================================================
//  EXPORT SOLUTION
// ============================================================
function exportSolution() {
  if (!solutionSteps.length) {
    showToast('Solve the puzzle first!', 'error');
    return;
  }

  let txt = '8-PUZZLE SOLUTION EXPORT\n';
  txt += '========================\n';
  txt += `Algorithm : ${selectedAlgo.toUpperCase()}\n`;
  txt += `Total Moves: ${solutionSteps.length - 1}\n\n`;

  solutionSteps.forEach((state, i) => {
    txt += `Step ${i}:\n`;
    for (let r = 0; r < 3; r++) {
      const row = state.slice(r*3, r*3+3).map(v => v === 0 ? '_' : v).join(' | ');
      txt += `  ${row}\n`;
    }
    txt += '\n';
  });

  const blob = new Blob([txt], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = '8puzzle-solution.txt';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Solution exported!');
}

// ============================================================
//  INIT
// ============================================================
function init() {
  renderGrid('initial-grid', initialState);
  renderGrid('goal-grid', goalState);

  // Algo tabs
  document.querySelectorAll('.algo-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.algo-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedAlgo = tab.dataset.algo;
    });
  });

  document.getElementById('btn-solve').addEventListener('click', solve);

  document.getElementById('btn-shuffle').addEventListener('click', () => {
    clearSolution();
    initialState = shuffle(initialState);
    renderGrid('initial-grid', initialState);
    showToast('Shuffled!');
  });

  document.getElementById('btn-reset-initial').addEventListener('click', () => {
    clearSolution();
    initialState = [...DEFAULT_INITIAL];
    renderGrid('initial-grid', initialState);
  });

  document.getElementById('btn-reset-goal').addEventListener('click', () => {
    clearSolution();
    goalState = [...DEFAULT_GOAL];
    renderGrid('goal-grid', goalState);
  });

  document.getElementById('btn-prev').addEventListener('click', stepPrev);
  document.getElementById('btn-next').addEventListener('click', stepNext);
  document.getElementById('btn-play').addEventListener('click', togglePlay);

  document.getElementById('export-btn').addEventListener('click', (e) => {
    e.preventDefault();
    exportSolution();
  });
}

document.addEventListener('DOMContentLoaded', init);
