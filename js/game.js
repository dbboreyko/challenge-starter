const $ = (id) => document.getElementById(id);
const state = {
  status: 'idle',
  level: 1,
  mistakes: 0,
  timer: null,
  pending: new Set(),
  pendingGeneration: 0,
  deadline: 0,
  phase: 'idle',
  expected: [],
  actual: [],
  answer: 0,
  signalTime: 0
};

function cancelPending() {
  state.pendingGeneration += 1;
  state.pending.forEach((id) => clearTimeout(id));
  state.pending.clear();
}

function later(callback, delay) {
  const generation = state.pendingGeneration;
  const id = setTimeout(() => {
    state.pending.delete(id);
    if (generation === state.pendingGeneration && isPlaying()) callback();
  }, delay);
  state.pending.add(id);
}

function stopTimers() {
  if (state.timer !== null) clearInterval(state.timer);
  state.timer = null;
  cancelPending();
}

function isPlaying() {
  if (state.status !== 'playing') return false;
  if (performance.now() >= state.deadline) {
    $('clock').textContent = '0';
    finish('lost');
    return false;
  }
  return true;
}

function finish(status) {
  if (state.status !== 'playing') return;
  state.status = status;
  stopTimers();
  state.phase = 'idle';
  $('status').textContent = status === 'won' ? 'ACCESS GRANTED' : 'GAME OVER';
  if (performance.now() >= state.deadline) $('clock').textContent = '0';
  render();
}

function render() {
  const playing = state.status === 'playing';
  const idle = state.status === 'idle';
  $('start').disabled = !idle;
  $('duration').disabled = !idle;
  $('next').disabled = true;
  $('memory').hidden = !playing || state.level !== 1;
  $('logic').hidden = !playing || state.level !== 2;
  $('reaction-panel').hidden = !playing || state.level !== 3;
  document.querySelectorAll('[data-signal]').forEach((button) => {
    button.disabled = !playing || state.level !== 1 || state.phase !== 'input';
  });
  document.querySelectorAll('#answers button').forEach((button) => {
    button.disabled = !playing || state.level !== 2 || state.phase !== 'logic';
  });
  $('reaction').disabled = !playing || state.level !== 3;
  $('mistakes').textContent = state.mistakes;
}

function tick() {
  if (!isPlaying()) return;
  $('clock').textContent = Math.max(0, Math.ceil((state.deadline - performance.now()) / 1000));
}

function reset() {
  stopTimers();
  Object.assign(state, { status: 'idle', level: 1, mistakes: 0, phase: 'idle', expected: [], actual: [] });
  $('clock').textContent = $('duration').value;
  $('status').textContent = 'Очікування';
  $('reaction-result').textContent = '';
  render();
}

function start() {
  if (state.status !== 'idle') return;
  reset();
  state.status = 'playing';
  state.deadline = performance.now() + Number($('duration').value) * 1000;
  state.timer = setInterval(tick, 100);
  $('status').textContent = 'Гра триває';
  enterLevel();
}

function advance(successful) {
  if (!successful || !isPlaying()) return;
  const expectedPhase = { 1: 'input', 2: 'logic', 3: 'active' }[state.level];
  if (state.phase !== expectedPhase) return;
  cancelPending();
  if (state.level === 3) {
    finish('won');
    return;
  }
  state.level += 1;
  enterLevel();
}

function mistake() {
  if (!isPlaying()) return;
  state.mistakes += 1;
  if (state.mistakes >= 3) {
    finish('lost');
    return;
  }
  $('status').textContent = 'Помилка. Повтори протокол.';
  enterLevel();
}

function enterLevel() {
  cancelPending();
  render();
  if (state.level === 1) startMemory();
  if (state.level === 2) startLogic();
  if (state.level === 3) startReaction();
}