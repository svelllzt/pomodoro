const SETTINGS_KEY = "pomodoro-settings";
const BASE_TITLE = "Pomodoro Focus";

const DEFAULT_SETTINGS = {
  focus_minutes: 25,
  short_break_minutes: 5,
  long_break_minutes: 15,
  long_break_interval: 4,
  auto_start_breaks: false,
  auto_start_pomodoros: false,
};

const QUOTES = [
  "Маленькие шаги каждый день меняют год.",
  "Фокус — это сказать «нет» хорошему ради великого.",
  "Сначала глубина, потом скорость.",
  "Один помидор лучше, чем идеальный план без действия.",
  "Тишина в голове — лучший союзник продуктивности.",
  "Делай меньше, но с полным вниманием.",
  "Сегодняшняя дисциплина — завтрашняя свобода.",
  "Начни с двух минут — инерция сделает остальное.",
  "Прогресс важнее перфекционизма.",
  "Каждый завершённый помидор — победа над отвлечением.",
  "Концентрация — мышца. Тренируй её ежедневно.",
  "Убери лишнее — останется главное.",
  "Работай в ритме, а не в спешке.",
  "Ясная цель делает время бесценным.",
  "Сфокусированный час стоит рассеянного дня.",
];

const RING_RADIUS = 88;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const state = {
  mode: "work",
  secondsLeft: DEFAULT_SETTINGS.focus_minutes * 60,
  totalSeconds: DEFAULT_SETTINGS.focus_minutes * 60,
  isRunning: false,
  workSessionsDone: 0,
  tasks: [],
  stats: null,
  settings: { ...DEFAULT_SETTINGS },
  selectedEmoji: "🧠",
  ambient: false,
  tickId: null,
  quoteIndex: Math.floor(Math.random() * QUOTES.length),
  themeNeonUntil: 0,
  musicGenre: "none",
  breakShieldReady: false,
};

const dom = {
  body: document.body,
  ringProgress: document.getElementById("ringProgress"),
  modeLabel: document.getElementById("modeLabel"),
  timeDisplay: document.getElementById("timeDisplay"),
  activeTaskEmoji: document.getElementById("activeTaskEmoji"),
  activeTaskText: document.getElementById("activeTaskText"),
  startPauseBtn: document.getElementById("startPauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  modeTabs: document.getElementById("modeTabs"),
  focusQuote: document.getElementById("focusQuote"),
  taskForm: document.getElementById("taskForm"),
  taskInput: document.getElementById("taskInput"),
  estimatedPomos: document.getElementById("estimatedPomos"),
  emojiPicker: document.getElementById("emojiPicker"),
  taskList: document.getElementById("taskList"),
  particleLayer: document.getElementById("particleLayer"),
  dailyFlame: document.getElementById("dailyFlame"),
  flameTooltip: document.getElementById("flameTooltip"),
  streakLabel: document.getElementById("streakLabel"),
  ambientBtn: document.getElementById("ambientBtn"),
  statsBtn: document.getElementById("statsBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  statsPanel: document.getElementById("statsPanel"),
  settingsPanel: document.getElementById("settingsPanel"),
  panelOverlay: document.getElementById("panelOverlay"),
  closeStatsBtn: document.getElementById("closeStatsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  settingsForm: document.getElementById("settingsForm"),
  statToday: document.getElementById("statToday"),
  statMinutes: document.getElementById("statMinutes"),
  statTopTask: document.getElementById("statTopTask"),
  miniChart: document.getElementById("miniChart"),
  musicBtn: document.getElementById("musicBtn"),
  musicPanel: document.getElementById("musicPanel"),
  musicPlayBtn: document.getElementById("musicPlayBtn"),
  genreList: document.getElementById("genreList"),
  musicVolume: document.getElementById("musicVolume"),
  inventoryBtn: document.getElementById("inventoryBtn"),
  inventoryBadge: document.getElementById("inventoryBadge"),
  inventoryDropdown: document.getElementById("inventoryDropdown"),
};

function buildModes(settings) {
  return {
    work: {
      label: "Pomodoro",
      seconds: settings.focus_minutes * 60,
      bodyClass: "mode-work",
      tabLabel: "Pomodoro",
    },
    short: {
      label: "Short Break",
      seconds: settings.short_break_minutes * 60,
      bodyClass: "mode-short",
      tabLabel: "Short Break",
    },
    long: {
      label: "Long Break",
      seconds: settings.long_break_minutes * 60,
      bodyClass: "mode-long",
      tabLabel: "Long Break",
    },
  };
}

let MODES = buildModes(state.settings);

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function loadSettingsFromStorage() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function saveSettingsToStorage() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

function applySettings(settings) {
  state.settings = { ...DEFAULT_SETTINGS, ...settings };
  MODES = buildModes(state.settings);
  saveSettingsToStorage();
  fillSettingsForm();

  if (!state.isRunning) {
    setMode(state.mode, true);
  } else {
    updateTimerUI();
  }
}

async function loadSettings() {
  const local = loadSettingsFromStorage();
  try {
    const remote = await api("/api/settings");
    applySettings({ ...remote, ...(local || {}) });
    await api("/api/settings", {
      method: "PATCH",
      body: JSON.stringify(state.settings),
    });
  } catch (err) {
    console.warn("Settings API unavailable, using local", err);
    applySettings(local || DEFAULT_SETTINGS);
  }
}

async function patchSettings(partial) {
  applySettings({ ...state.settings, ...partial });
  try {
    await api("/api/settings", {
      method: "PATCH",
      body: JSON.stringify(partial),
    });
  } catch (err) {
    console.warn("Failed to sync settings", err);
  }
}

function fillSettingsForm() {
  const form = dom.settingsForm;
  form.focus_minutes.value = state.settings.focus_minutes;
  form.short_break_minutes.value = state.settings.short_break_minutes;
  form.long_break_minutes.value = state.settings.long_break_minutes;
  form.long_break_interval.value = state.settings.long_break_interval;
  form.auto_start_breaks.checked = state.settings.auto_start_breaks;
  form.auto_start_pomodoros.checked = state.settings.auto_start_pomodoros;
}

function readSettingsForm() {
  const form = dom.settingsForm;
  return {
    focus_minutes: Number(form.focus_minutes.value),
    short_break_minutes: Number(form.short_break_minutes.value),
    long_break_minutes: Number(form.long_break_minutes.value),
    long_break_interval: Number(form.long_break_interval.value),
    auto_start_breaks: form.auto_start_breaks.checked,
    auto_start_pomodoros: form.auto_start_pomodoros.checked,
  };
}

async function loadTasks() {
  state.tasks = await api("/api/tasks");
  renderTasks();
  syncActiveTaskDisplay();
}

async function loadStats() {
  state.stats = await api("/api/stats");
  updateFlame();
  renderStatsPanel();
}

async function createTaskOnServer(text, emoji, estimated) {
  const task = await api("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ text, emoji, estimated_pomos: estimated }),
  });
  state.tasks.push(task);
  renderTasks();
  syncActiveTaskDisplay();
}

async function activateTask(taskId) {
  const task = await api(`/api/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "active" }),
  });
  state.tasks = state.tasks.map((t) => {
    if (t.id === task.id) return task;
    if (t.status === "active") return { ...t, status: "pending" };
    return t;
  });
  renderTasks();
  syncActiveTaskDisplay();
}

async function deleteTaskOnServer(taskId) {
  await api(`/api/tasks/${taskId}`, { method: "DELETE" });
  state.tasks = state.tasks.filter((t) => t.id !== taskId);
  renderTasks();
  syncActiveTaskDisplay();
}

async function completePomodoroOnServer(taskId) {
  const result = await api("/api/pomodoro/complete", {
    method: "POST",
    body: JSON.stringify({ task_id: taskId }),
  });
  const updated = result.task;
  state.tasks = state.tasks.map((t) => (t.id === updated.id ? updated : t));
  await loadStats();
  renderTasks();
  syncActiveTaskDisplay();

  if (result.generated_powerup) {
    PowerUps.showRewardCard(result.generated_powerup);
    await loadPowerups();
  }
}

async function loadPowerups() {
  await PowerUps.fetchInventory(api);
}

async function usePowerupOnServer(id) {
  const result = await api(`/api/powerups/${id}/use`, { method: "POST" });
  if (result.theme_unlock_until) {
    activateNeonTheme(new Date(result.theme_unlock_until).getTime());
  }
  if (result.break_shield_active) {
    state.breakShieldReady = true;
  }
  await loadPowerups();
}

function getActiveTask() {
  return state.tasks.find((t) => t.status === "active");
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function applyModeClass() {
  dom.body.classList.remove("mode-work", "mode-short", "mode-long");
  dom.body.classList.add(MODES[state.mode].bodyClass);
  syncMusicEngine();
}

function syncMusicEngine() {
  if (typeof FocusMusicEngine === "undefined") return;
  FocusMusicEngine.syncWithTimer({
    isRunning: state.isRunning,
    mode: state.mode,
  });
}

function activateNeonTheme(untilMs) {
  state.themeNeonUntil = untilMs || Date.now() + 10 * 60 * 1000;
  dom.body.classList.add("theme-neon");
  setTimeout(() => {
    if (Date.now() >= state.themeNeonUntil) {
      dom.body.classList.remove("theme-neon");
    }
  }, Math.max(0, state.themeNeonUntil - Date.now()) + 500);
}

window.onThemeUnlock = () => activateNeonTheme();
window.onPowerUpUse = (id) => usePowerupOnServer(id);

function updateTabs() {
  dom.modeTabs.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.mode === state.mode);
  });
}

function setMode(mode, resetTime = true) {
  pauseTimer();
  state.mode = mode;
  const cfg = MODES[mode];
  dom.modeLabel.textContent = cfg.label;
  applyModeClass();
  updateTabs();

  if (resetTime) {
    state.totalSeconds = cfg.seconds;
    state.secondsLeft = cfg.seconds;
    pickQuote();
  }

  updateTimerUI();
}

function switchTab(mode) {
  const wasBreak = state.mode !== "work";
  if (wasBreak && mode === "work" && state.breakShieldReady) {
    state.breakShieldReady = false;
  }
  setMode(mode, true);
}

function updateRing() {
  const progress = state.totalSeconds
    ? 1 - state.secondsLeft / state.totalSeconds
    : 0;
  dom.ringProgress.style.strokeDasharray = String(RING_LENGTH);
  dom.ringProgress.style.strokeDashoffset = String(RING_LENGTH * (1 - progress));
}

function updatePageTitle() {
  const time = formatTime(state.secondsLeft);
  if (!state.isRunning) {
    document.title = BASE_TITLE;
    return;
  }

  if (state.mode === "work") {
    document.title = `${time} — Pomodoro`;
  } else {
    document.title = `${time} — Break ☕`;
  }
}

function updateQuoteVisibility() {
  if (state.isRunning) {
    dom.focusQuote.classList.remove("visible");
    dom.focusQuote.textContent = "";
    return;
  }

  dom.focusQuote.textContent = QUOTES[state.quoteIndex];
  dom.focusQuote.classList.add("visible");
}

function pickQuote() {
  state.quoteIndex = Math.floor(Math.random() * QUOTES.length);
  updateQuoteVisibility();
}

function updateTimerUI() {
  dom.timeDisplay.textContent = formatTime(state.secondsLeft);
  dom.startPauseBtn.textContent = state.isRunning ? "Пауза" : "Старт";
  updateRing();
  updatePageTitle();
  updateQuoteVisibility();
}

function syncActiveTaskDisplay() {
  const active = getActiveTask();
  if (active) {
    dom.activeTaskEmoji.textContent = active.emoji;
    dom.activeTaskText.textContent = active.text;
  } else {
    dom.activeTaskEmoji.textContent = "🧠";
    dom.activeTaskText.textContent = "Выбери задачу";
  }
}

function startTimer() {
  if (state.isRunning) return;
  state.isRunning = true;
  state.tickId = setInterval(tick, 1000);
  updateTimerUI();
  syncMusicEngine();
}

function pauseTimer() {
  state.isRunning = false;
  clearInterval(state.tickId);
  state.tickId = null;
  updateTimerUI();
  syncMusicEngine();
}

function toggleTimer() {
  if (state.isRunning) pauseTimer();
  else startTimer();
}

function resetTimer() {
  pauseTimer();
  setMode(state.mode, true);
}

function tick() {
  if (state.secondsLeft <= 0) {
    onTimerComplete();
    return;
  }
  state.secondsLeft -= 1;
  updateTimerUI();
}

function nextModeAfterComplete() {
  if (state.mode === "work") {
    state.workSessionsDone += 1;
    if (state.workSessionsDone >= state.settings.long_break_interval) {
      state.workSessionsDone = 0;
      return "long";
    }
    return "short";
  }
  return "work";
}

function shouldAutoStart(nextMode) {
  if (nextMode === "work") return state.settings.auto_start_pomodoros;
  return state.settings.auto_start_breaks;
}

function burstForMode(finishedMode) {
  if (finishedMode === "work") {
    PomodoroParticles.spawn(dom.particleLayer, "work", "large");
  } else if (finishedMode === "short") {
    PomodoroParticles.spawn(dom.particleLayer, "short", "small");
  } else {
    PomodoroParticles.spawn(dom.particleLayer, "long", "medium");
  }
}

async function onTimerComplete() {
  const finishedMode = state.mode;
  pauseTimer();

  showNotification(finishedMode === "work");
  burstForMode(finishedMode);

  if (finishedMode === "work") {
    const active = getActiveTask();
    if (active) {
      try {
        await completePomodoroOnServer(active.id);
      } catch (err) {
        console.error("Не удалось сохранить помидор:", err);
      }
    } else {
      await loadStats();
    }
  }

  const next = nextModeAfterComplete();
  setMode(next, true);

  if (shouldAutoStart(next)) {
    startTimer();
  }
}

function showNotification(wasWork) {
  if (!("Notification" in window)) return;

  const title = wasWork ? "Помидор завершён!" : "Перерыв окончен";
  const body = wasWork ? "Отличная работа. Время перерыва." : "Снова в фокус.";

  if (Notification.permission === "granted") {
    new Notification(title, { body });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") new Notification(title, { body });
    });
  }
}

function updateFlame() {
  const pomos = state.stats?.today_pomos ?? 0;
  const streak = state.stats?.streak ?? 0;
  const atRisk = state.stats?.streak_at_risk ?? false;

  dom.dailyFlame.dataset.pomos = String(pomos);
  dom.flameTooltip.textContent = `Сегодня: ${pomos} помидоров`;

  let tier = "dim";
  if (atRisk) {
    dom.streakLabel.textContent = "Streak at risk ⚡";
    dom.streakLabel.className = "streak-label at-risk";
  } else {
    if (pomos >= 6) tier = "hot";
    else if (pomos >= 3) tier = "warm";
    dom.streakLabel.textContent = streak > 0 ? `🔥 ${streak} day streak` : "";
    dom.streakLabel.className = "streak-label";
  }

  dom.dailyFlame.dataset.tier = tier;
}

function renderStatsPanel() {
  if (!state.stats) return;

  dom.statToday.textContent = state.stats.today_pomos;
  dom.statMinutes.textContent = state.stats.total_focus_minutes;
  dom.statTopTask.textContent = state.stats.top_task || "—";

  const history = (state.stats.daily_history || []).slice(-5);
  const max = Math.max(1, ...history.map((d) => d.pomos));

  dom.miniChart.innerHTML = history
    .map((day) => {
      const height = Math.round((day.pomos / max) * 100);
      const label = day.date.slice(5);
      return `
        <div class="chart-bar-wrap">
          <div class="chart-bar" style="height: ${height}%"></div>
          <span class="chart-bar-label">${label}</span>
        </div>
      `;
    })
    .join("");
}

function renderTasks() {
  dom.taskList.innerHTML = state.tasks
    .map((task) => {
      const pct = Math.min(
        100,
        Math.round((task.completed_pomos / task.estimated_pomos) * 100)
      );
      const isActive = task.status === "active";
      const isDone = task.status === "done";

      return `
        <li class="task-item ${isActive ? "active" : ""} ${isDone ? "done" : ""}" data-id="${task.id}">
          <span class="task-item-emoji">${task.emoji}</span>
          <div class="task-item-body">
            <p class="task-item-title">${escapeHtml(task.text)}</p>
            <div class="task-progress">
              <div class="task-progress-fill" style="width: ${pct}%"></div>
            </div>
          </div>
          <div class="task-actions">
            ${
              !isDone
                ? `<button type="button" class="btn btn-ghost btn-activate" data-id="${task.id}">Активировать</button>`
                : ""
            }
            <button type="button" class="btn btn-delete" data-id="${task.id}">✕</button>
          </div>
        </li>
      `;
    })
    .join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function toggleAmbient() {
  state.ambient = !state.ambient;
  dom.body.classList.toggle("ambient-on", state.ambient);
}

function openPanel(panel) {
  dom.panelOverlay.hidden = false;
  requestAnimationFrame(() => dom.panelOverlay.classList.add("visible"));
  panel.classList.add("open");
  panel.setAttribute("aria-hidden", "false");
}

function closePanel(panel) {
  panel.classList.remove("open");
  panel.setAttribute("aria-hidden", "true");
  dom.panelOverlay.classList.remove("visible");

  const anyOpen =
    dom.statsPanel.classList.contains("open") ||
    dom.settingsPanel.classList.contains("open");

  if (!anyOpen) {
    dom.panelOverlay.hidden = true;
  }
}

function openStats() {
  openPanel(dom.statsPanel);
  loadStats().catch(console.error);
}

function closeStats() {
  closePanel(dom.statsPanel);
}

function openSettings() {
  fillSettingsForm();
  openPanel(dom.settingsPanel);
}

function closeSettings() {
  closePanel(dom.settingsPanel);
}

function updateGenreButtons() {
  const current = FocusMusicEngine?.getGenre() || "none";
  dom.genreList?.querySelectorAll(".genre-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.genre === current);
  });
  if (dom.musicPlayBtn) {
    dom.musicPlayBtn.textContent = FocusMusicEngine?.isPlaying ? "Pause" : "Play";
  }
}

function bindMusicPanel() {
  dom.musicBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.musicPanel?.classList.toggle("open");
    dom.inventoryDropdown?.classList.remove("open");
  });

  document.addEventListener("click", () => {
    dom.musicPanel?.classList.remove("open");
  });

  dom.musicPanel?.addEventListener("click", (e) => e.stopPropagation());

  dom.musicPlayBtn?.addEventListener("click", () => {
    const mc = FocusMusicEngine;
    if (mc.isPlaying) {
      mc.pause();
    } else {
      mc.play();
    }
    updateGenreButtons();
  });

  dom.genreList?.addEventListener("click", (e) => {
    const btn = e.target.closest(".genre-btn");
    if (!btn) return;
    const genre = btn.dataset.genre;
    state.musicGenre = genre;
    FocusMusicEngine.setGenre(genre);
    updateGenreButtons();
    syncMusicEngine();
  });

  dom.musicVolume?.addEventListener("input", () => {
    const vol = Number(dom.musicVolume.value) / 100;
    FocusMusicEngine.setVolume(vol);
    FocusMusicEngine.applyVolumeForMode(state.mode);
  });

  FocusMusicEngine.setVolume(0.3);
  updateGenreButtons();
}

function bindEvents() {
  dom.startPauseBtn.addEventListener("click", toggleTimer);
  dom.resetBtn.addEventListener("click", resetTimer);
  dom.ambientBtn.addEventListener("click", toggleAmbient);
  dom.statsBtn.addEventListener("click", openStats);
  dom.settingsBtn.addEventListener("click", openSettings);
  bindMusicPanel();
  dom.closeStatsBtn.addEventListener("click", closeStats);
  dom.closeSettingsBtn.addEventListener("click", closeSettings);
  dom.panelOverlay.addEventListener("click", () => {
    closeStats();
    closeSettings();
  });

  dom.modeTabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".mode-tab");
    if (!tab) return;
    switchTab(tab.dataset.mode);
  });

  dom.settingsForm.addEventListener("input", () => {
    patchSettings(readSettingsForm());
  });

  dom.taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = dom.taskInput.value.trim();
    const estimated = Number(dom.estimatedPomos.value) || 4;
    if (!text) return;

    try {
      await createTaskOnServer(text, state.selectedEmoji, estimated);
      dom.taskInput.value = "";
    } catch (err) {
      console.error("Ошибка создания задачи:", err);
    }
  });

  dom.emojiPicker.addEventListener("click", (e) => {
    const btn = e.target.closest(".emoji-opt");
    if (!btn) return;
    state.selectedEmoji = btn.dataset.emoji;
    dom.emojiPicker.querySelectorAll(".emoji-opt").forEach((el) => {
      el.classList.toggle("selected", el === btn);
    });
  });

  dom.taskList.addEventListener("click", async (e) => {
    const activate = e.target.closest(".btn-activate");
    const del = e.target.closest(".btn-delete");
    if (activate) {
      try {
        await activateTask(activate.dataset.id);
      } catch (err) {
        console.error(err);
      }
    }
    if (del) {
      try {
        await deleteTaskOnServer(del.dataset.id);
        await loadStats();
      } catch (err) {
        console.error(err);
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select")) {
      if (e.key === "Escape") e.target.blur();
      return;
    }

    if (e.code === "Space") {
      e.preventDefault();
      toggleTimer();
    }
    if (e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") {
      resetTimer();
    }
    if (e.key === "n" || e.key === "N" || e.key === "т" || e.key === "Т") {
      dom.taskInput.focus();
    }
  });
}

async function init() {
  dom.ringProgress.style.strokeDasharray = String(RING_LENGTH);
  applyModeClass();
  updateTabs();
  pickQuote();
  bindEvents();

  PowerUps.init({
    inventoryBtn: dom.inventoryBtn,
    inventoryBadge: dom.inventoryBadge,
    inventoryDropdown: dom.inventoryDropdown,
  });

  try {
    await loadSettings();
    await Promise.all([loadTasks(), loadStats(), loadPowerups()]);
    setMode("work", true);
  } catch (err) {
    console.error("Ошибка загрузки данных:", err);
    applySettings(DEFAULT_SETTINGS);
    setMode("work", true);
  }

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

init();
