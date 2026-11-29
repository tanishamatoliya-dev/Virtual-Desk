/* =========================================================
   1. LIVE CLOCK & THEME SWITCHER
========================================================= */
const liveClock = document.getElementById('liveClock');
function updateClock() {
  const now = new Date();
  liveClock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 1000);

const themeQuotes = {
  midnight: '“Soft stars outside, warm lamp inside — one step at a time.”',
  rainy: '“Raindrops tapping on the café window while your ideas flow.”',
  sunset: '“Golden hour calm — breathe deep and finish strong.”'
};

let currentTheme = localStorage.getItem('desk_theme') || 'midnight';
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('desk_theme', theme);
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeSet === theme);
  });
  document.getElementById('deskQuote').textContent = themeQuotes[theme];
  initParticles();
}

document.querySelectorAll('.theme-btn').forEach(btn => {
  btn.addEventListener('click', () => applyTheme(btn.dataset.themeSet));
});

/* =========================================================
   2. AMBIENT PARTICLE CANVAS (Stars / Rain / Golden Motes)
========================================================= */
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', () => {
  resizeCanvas();
  initParticles();
});
resizeCanvas();

function initParticles() {
  particles = [];
  const count = currentTheme === 'rainy' ? 95 : 55;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: currentTheme === 'rainy' ? Math.random() * 1.2 + 0.6 : Math.random() * 2.2 + 0.6,
      vx: currentTheme === 'rainy' ? -0.6 : (Math.random() - 0.5) * 0.25,
      vy: currentTheme === 'rainy' ? Math.random() * 5 + 4 : (currentTheme === 'sunset' ? -0.35 : (Math.random() - 0.5) * 0.15),
      alpha: Math.random() * 0.65 + 0.2,
      pulse: Math.random() * Math.PI * 2
    });
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.pulse += 0.03;

    if (p.y > canvas.height + 10) { p.y = -10; p.x = Math.random() * canvas.width; }
    if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
    if (p.x > canvas.width + 10) p.x = -10;
    if (p.x < -10) p.x = canvas.width + 10;

    if (currentTheme === 'rainy') {
      ctx.strokeStyle = `rgba(167, 243, 208, ${p.alpha * 0.45})`;
      ctx.lineWidth = p.r;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 2, p.y + 14);
      ctx.stroke();
    } else {
      const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.pulse));
      ctx.fillStyle = currentTheme === 'sunset'
        ? `rgba(253, 186, 116, ${twinkle})`
        : `rgba(248, 250, 252, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  requestAnimationFrame(animateParticles);
}
applyTheme(currentTheme);
animateParticles();

/* =========================================================
   3. WEB AUDIO API AMBIENT SOUND ENGINE (Zero External Files)
========================================================= */
let audioCtx = null;
const soundNodes = {};

function ensureAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function createNoiseBuffer(type) {
  const bufferSize = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    if (type === 'brown') {
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.2;
    } else {
      output[i] = white * 0.45;
    }
  }
  return buffer;
}

function startSound(key, volume) {
  ensureAudioContext();
  if (soundNodes[key]) return;

  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.45), audioCtx.currentTime + 0.6);
  masterGain.connect(audioCtx.destination);

  if (key === 'rain') {
    const src = audioCtx.createBufferSource();
    src.buffer = createNoiseBuffer('pink');
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.6;
    src.connect(filter);
    filter.connect(masterGain);
    src.start();
    soundNodes[key] = { gain: masterGain, stop: () => src.stop() };
  }
  else if (key === 'brown') {
    const src = audioCtx.createBufferSource();
    src.buffer = createNoiseBuffer('brown');
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    src.connect(filter);
    filter.connect(masterGain);
    src.start();
    soundNodes[key] = { gain: masterGain, stop: () => src.stop() };
  }
  else if (key === 'fire') {
    const src = audioCtx.createBufferSource();
    src.buffer = createNoiseBuffer('brown');
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    src.connect(filter);
    filter.connect(masterGain);
    src.start();

    // Gentle crackle pops
    const crackleInterval = setInterval(() => {
      if (!soundNodes.fire) return;
      const osc = audioCtx.createOscillator();
      const popGain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.random() * 380, audioCtx.currentTime);
      popGain.gain.setValueAtTime(0.08 * volume, audioCtx.currentTime);
      popGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.045);
      osc.connect(popGain);
      popGain.connect(masterGain);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    }, 320);

    soundNodes[key] = {
      gain: masterGain,
      stop: () => { src.stop(); clearInterval(crackleInterval); }
    };
  }
  else if (key === 'chords') {
    // Warm Lo-Fi Major 7th / 9th progression
    const progression = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [164.81, 196.00, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.00, 261.63], // Dm7
      [130.81, 196.00, 246.94, 293.66]  // Cmaj9
    ];
    let step = 0;
    const playChord = () => {
      if (!soundNodes.chords) return;
      const freqs = progression[step % progression.length];
      step++;
      freqs.forEach(f => {
        const osc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        const lp = audioCtx.createBiquadFilter();
        osc.type = 'sine';
        osc.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 650;

        const now = audioCtx.currentTime;
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(0.065, now + 0.8);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(lp);
        lp.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 3.9);
      });
    };
    playChord();
    const chordTimer = setInterval(playChord, 4000);
    soundNodes[key] = {
      gain: masterGain,
      stop: () => clearInterval(chordTimer)
    };
  }
}

function stopSound(key) {
  if (!soundNodes[key]) return;
  try { soundNodes[key].stop(); } catch (e) {}
  delete soundNodes[key];
}

const playIconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
const pauseIconSVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;

document.querySelectorAll('.sound-item').forEach(item => {
  const key = item.dataset.sound;
  const btn = item.querySelector('.sound-toggle');
  const slider = item.querySelector('.volume-slider');

  btn.addEventListener('click', () => {
    const isPlaying = item.classList.toggle('playing');
    if (isPlaying) {
      btn.innerHTML = pauseIconSVG;
      startSound(key, parseFloat(slider.value));
    } else {
      btn.innerHTML = playIconSVG;
      stopSound(key);
    }
  });

  slider.addEventListener('input', () => {
    const vol = parseFloat(slider.value);
    if (soundNodes[key] && audioCtx) {
      soundNodes[key].gain.gain.setTargetAtTime(Math.max(0.001, vol * 0.45), audioCtx.currentTime, 0.08);
    }
  });
});

// One-click Cozy Mix preset
document.getElementById('cozyMixBtn').addEventListener('click', () => {
  const activeCount = document.querySelectorAll('.sound-item.playing').length;
  const turnOn = activeCount === 0;
  document.querySelectorAll('.sound-item').forEach(item => {
    const key = item.dataset.sound;
    const btn = item.querySelector('.sound-toggle');
    const slider = item.querySelector('.volume-slider');
    const shouldPlay = turnOn && (key === 'rain' || key === 'chords' || key === 'fire');
    if (shouldPlay) {
      item.classList.add('playing');
      btn.innerHTML = pauseIconSVG;
      startSound(key, parseFloat(slider.value));
    } else {
      item.classList.remove('playing');
      btn.innerHTML = playIconSVG;
      stopSound(key);
    }
  });
  showToast(turnOn ? '✨ Cozy Rain & Lo-Fi Mix activated' : '🔇 Ambient sounds muted');
});

function playCompletionChime() {
  ensureAudioContext();
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = audioCtx.currentTime + idx * 0.16;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 1.25);
  });
}

/* =========================================================
   4. POMODORO TIMER LOGIC
========================================================= */
const RING_CIRCUMFERENCE = 2 * Math.PI * 114; // 716.28
const ringProgress = document.getElementById('ringProgress');
const timerDisplay = document.getElementById('timerDisplay');
const timerStatus = document.getElementById('timerStatus');
const startPauseBtn = document.getElementById('startPauseBtn');
const startPauseText = document.getElementById('startPauseText');
const playPauseIcon = document.getElementById('playPauseIcon');

let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let isRunning = false;
let currentMode = 'focus';
let completedSessions = parseInt(localStorage.getItem('desk_sessions') || '0', 10);
document.getElementById('sessionCount').textContent = completedSessions;

function renderTimer() {
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  timerDisplay.textContent = formatted;
  document.title = isRunning ? `(${formatted}) Loom & Lamp` : 'Cozy Virtual Desk — Focus & Ambient Space';

  const fraction = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
  const offset = RING_CIRCUMFERENCE * (1 - fraction);
  ringProgress.style.strokeDashoffset = offset;
}

function setMode(mode, mins) {
  pauseTimer();
  currentMode = mode;
  totalSeconds = mins * 60;
  remainingSeconds = totalSeconds;
  timerStatus.textContent = mode === 'focus' ? 'Ready to Focus' : 'Take a Breather';
  startPauseText.textContent = mode === 'focus' ? 'Start Focus' : 'Start Break';
  renderTimer();
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;
  timerStatus.textContent = currentMode === 'focus' ? 'Deep Focus Active' : 'Resting & Recharging';
  startPauseText.textContent = 'Pause';
  playPauseIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;

  timerInterval = setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds--;
      renderTimer();
    } else {
      pauseTimer();
      playCompletionChime();
      if (currentMode === 'focus') {
        completedSessions++;
        localStorage.setItem('desk_sessions', completedSessions);
        document.getElementById('sessionCount').textContent = completedSessions;
        showToast('🎉 Focus session complete! Time for a well-earned break.');
      } else {
        showToast('☕ Break finished! Ready for the next round?');
      }
      remainingSeconds = totalSeconds;
      renderTimer();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  startPauseText.textContent = currentMode === 'focus' ? 'Start Focus' : 'Start Break';
  playPauseIcon.innerHTML = `<polygon points="6 4 20 12 6 20 6 4"/>`;
  if (remainingSeconds === totalSeconds) {
    timerStatus.textContent = currentMode === 'focus' ? 'Ready to Focus' : 'Take a Breather';
  } else {
    timerStatus.textContent = 'Paused';
  }
  renderTimer();
}

startPauseBtn.addEventListener('click', () => {
  isRunning ? pauseTimer() : startTimer();
});

document.getElementById('resetTimerBtn').addEventListener('click', () => {
  pauseTimer();
  remainingSeconds = totalSeconds;
  renderTimer();
});

document.getElementById('minusTimeBtn').addEventListener('click', () => {
  if (remainingSeconds > 300) {
    remainingSeconds -= 300;
    if (!isRunning) totalSeconds = remainingSeconds;
    renderTimer();
  }
});

document.getElementById('plusTimeBtn').addEventListener('click', () => {
  if (remainingSeconds < 7200) {
    remainingSeconds += 300;
    if (!isRunning) totalSeconds = remainingSeconds;
    renderTimer();
  }
});

document.querySelectorAll('.mode-tab[data-mode]').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    setMode(tab.dataset.mode, parseInt(tab.dataset.mins, 10));
  });
});

// Custom Duration Modal
const customModal = document.getElementById('customModal');
document.getElementById('customModeBtn').addEventListener('click', () => {
  customModal.classList.add('open');
});
document.getElementById('cancelModalBtn').addEventListener('click', () => {
  customModal.classList.remove('open');
});
document.getElementById('saveCustomBtn').addEventListener('click', () => {
  const val = Math.min(120, Math.max(1, parseInt(document.getElementById('customMinsInput').value || '30', 10)));
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('customModeBtn').classList.add('active');
  setMode('focus', val);
  customModal.classList.remove('open');
  showToast(`⏱️ Custom timer set to ${val} mins`);
});

renderTimer();

/* =========================================================
   5. SESSION GOALS (TASKS) & STICKY NOTES (LocalStorage)
========================================================= */
let tasks = JSON.parse(localStorage.getItem('desk_tasks') || 'null') || [
  { id: 1, text: 'Finish UI layout & micro-interactions', done: true },
  { id: 2, text: 'Deep work sprint: 25 mins zero distractions', done: false }
];

const taskListEl = document.getElementById('taskList');
const taskCounterEl = document.getElementById('taskCounter');

function saveAndRenderTasks() {
  localStorage.setItem('desk_tasks', JSON.stringify(tasks));
  taskListEl.innerHTML = '';
  tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.done ? 'done' : ''}`;
    li.innerHTML = `
      <div class="task-left">
        <span class="task-check">${task.done ? '✓' : ''}</span>
        <span class="task-text">${escapeHTML(task.text)}</span>
      </div>
      <button class="task-del" aria-label="Delete task">×</button>
    `;
    li.querySelector('.task-left').addEventListener('click', () => {
      task.done = !task.done;
      saveAndRenderTasks();
    });
    li.querySelector('.task-del').addEventListener('click', () => {
      tasks = tasks.filter(t => t.id !== task.id);
      saveAndRenderTasks();
    });
    taskListEl.appendChild(li);
  });
  const doneCount = tasks.filter(t => t.done).length;
  taskCounterEl.textContent = `${doneCount}/${tasks.length} done`;
}

document.getElementById('taskForm').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('taskInput');
  const val = input.value.trim();
  if (!val) return;
  tasks.unshift({ id: Date.now(), text: val, done: false });
  input.value = '';
  saveAndRenderTasks();
});

saveAndRenderTasks();

// Sticky Notes
const noteColors = ['note-amber', 'note-mint', 'note-rose', 'note-sky'];
let notes = JSON.parse(localStorage.getItem('desk_notes') || 'null') || [
  { id: 101, text: 'Drink water & stretch your shoulders during short breaks 🌿', color: 'note-mint' },
  { id: 102, text: 'Idea: Add keyboard shortcuts & custom playlists next!', color: 'note-amber' }
];

const notesGridEl = document.getElementById('notesGrid');

function saveAndRenderNotes() {
  localStorage.setItem('desk_notes', JSON.stringify(notes));
  notesGridEl.innerHTML = '';
  notes.forEach(note => {
    const card = document.createElement('div');
    card.className = `sticky-note ${note.color}`;
    card.innerHTML = `
      <textarea class="note-textarea" placeholder="Jot a quick thought...">${escapeHTML(note.text)}</textarea>
      <div class="note-footer">
        <span>Pinned</span>
        <button class="note-del" title="Delete note">×</button>
      </div>
    `;
    const textarea = card.querySelector('.note-textarea');
    textarea.addEventListener('input', () => {
      note.text = textarea.value;
      localStorage.setItem('desk_notes', JSON.stringify(notes));
    });
    card.querySelector('.note-del').addEventListener('click', () => {
      notes = notes.filter(n => n.id !== note.id);
      saveAndRenderNotes();
    });
    notesGridEl.appendChild(card);
  });
}

document.getElementById('addNoteBtn').addEventListener('click', () => {
  const color = noteColors[notes.length % noteColors.length];
  notes.unshift({ id: Date.now(), text: '', color });
  saveAndRenderNotes();
  const firstTextarea = notesGridEl.querySelector('textarea');
  if (firstTextarea) firstTextarea.focus();
});

saveAndRenderNotes();

/* =========================================================
   6. UTILITIES
========================================================= */
function escapeHTML(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3200);
}
