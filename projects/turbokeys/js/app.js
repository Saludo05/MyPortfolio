(function () {
  const { getRandomParagraph } = window.TypingRacerParagraphs;
  const AudioFX = window.TypingRacerAudio;
  const Network = window.TypingRacerNetwork;

  const BEST_WPM_PREFIX = "bestWPM_";
  const PLAYER_NAME_KEY = "typingRacerName";
  const HISTORY_KEY = "turboKeysHistory";
  const GARAGE_KEY = "turboKeysGarageStats";

  const GARAGE_CARS = [
    { id: "classic", avatar: "🚗", label: "Classic", req: "Unlocked", check: () => true },
    { id: "formula", avatar: "🏎️", label: "Formula", req: "1 Race", check: (s) => s.racesCompleted >= 1 },
    { id: "interceptor", avatar: "🚓", label: "Interceptor", req: "95%+ Acc", check: (s) => s.racesCompleted >= 1 && s.bestAccuracy >= 95 },
    { id: "rocket", avatar: "🚀", label: "Rocket", req: "45+ WPM", check: (s) => s.bestWpmOverall >= 45 },
    { id: "ufo", avatar: "🛸", label: "HyperUFO", req: "65+ WPM", check: (s) => s.bestWpmOverall >= 65 }
  ];

  // Header & Garage
  const connectionPill = document.getElementById("connectionPill");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const garageListEl = document.getElementById("garageList");

  // Mode Tabs & Panels
  const soloTabBtn = document.getElementById("soloTabBtn");
  const multiTabBtn = document.getElementById("multiTabBtn");
  const leaderTabBtn = document.getElementById("leaderTabBtn");
  const soloPanel = document.getElementById("soloPanel");
  const multiPanel = document.getElementById("multiPanel");
  const leaderboardPanel = document.getElementById("leaderboardPanel");
  const arenaSection = document.getElementById("arenaSection");

  // Solo Controls
  const soloDifficulty = document.getElementById("soloDifficulty");
  const botToggle = document.getElementById("botToggle");
  const keyHintToggle = document.getElementById("keyHintToggle");
  const soloStartBtn = document.getElementById("soloStartBtn");
  const soloCustomWrap = document.getElementById("soloCustomWrap");
  const soloCustomInput = document.getElementById("soloCustomInput");

  // Multiplayer Controls
  const multiStatusBanner = document.getElementById("multiStatusBanner");
  const multiConnectView = document.getElementById("multiConnectView");
  const multiLobbyView = document.getElementById("multiLobbyView");
  const playerNameInput = document.getElementById("playerNameInput");
  const multiDifficulty = document.getElementById("multiDifficulty");
  const multiPublicToggle = document.getElementById("multiPublicToggle");
  const multiBo3Toggle = document.getElementById("multiBo3Toggle");
  const multiCreateCustomWrap = document.getElementById("multiCreateCustomWrap");
  const multiCreateCustomInput = document.getElementById("multiCreateCustomInput");
  const createRoomBtn = document.getElementById("createRoomBtn");
  const roomCodeInput = document.getElementById("roomCodeInput");
  const joinRoomBtn = document.getElementById("joinRoomBtn");
  const refreshRoomsBtn = document.getElementById("refreshRoomsBtn");
  const openRoomsList = document.getElementById("openRoomsList");

  // Active Lobby Controls
  const lobbyRoomCode = document.getElementById("lobbyRoomCode");
  const lobbyRoundBadge = document.getElementById("lobbyRoundBadge");
  const copyInviteBtn = document.getElementById("copyInviteBtn");
  const lobbyDifficultySelect = document.getElementById("lobbyDifficultySelect");
  const lobbyPrivacyBtn = document.getElementById("lobbyPrivacyBtn");
  const lobbySeriesBtn = document.getElementById("lobbySeriesBtn");
  const readyToggleBtn = document.getElementById("readyToggleBtn");
  const addBotBtn = document.getElementById("addBotBtn");
  const multiStartBtn = document.getElementById("multiStartBtn");
  const leaveRoomBtn = document.getElementById("leaveRoomBtn");
  const lobbyCustomWrap = document.getElementById("lobbyCustomWrap");
  const lobbyCustomInput = document.getElementById("lobbyCustomInput");
  const applyLobbyCustomBtn = document.getElementById("applyLobbyCustomBtn");
  const lobbyPlayersList = document.getElementById("lobbyPlayersList");
  const lobbyChatLog = document.getElementById("lobbyChatLog");
  const lobbyChatInput = document.getElementById("lobbyChatInput");
  const sendChatBtn = document.getElementById("sendChatBtn");

  // Leaderboard Controls
  const refreshLbBtn = document.getElementById("refreshLbBtn");
  const leaderboardStatus = document.getElementById("leaderboardStatus");
  const leaderboardList = document.getElementById("leaderboardList");

  // Arena & HUD Elements
  const timeElapsedEl = document.getElementById("timeElapsed");
  const currentWpmEl = document.getElementById("currentWpm");
  const accuracyEl = document.getElementById("accuracy");
  const wordStreakEl = document.getElementById("wordStreak");
  const bestWpmEl = document.getElementById("bestWpm");
  const countdownOverlay = document.getElementById("countdownOverlay");
  const raceTrackEl = document.getElementById("raceTrack");
  const paragraphStageEl = document.getElementById("paragraphStage");
  const progressTextEl = document.getElementById("progressText");
  const wordCounterEl = document.getElementById("wordCounter");
  const paragraphDisplayEl = document.getElementById("paragraphDisplay");
  const nextKeyHintBar = document.getElementById("nextKeyHintBar");
  const nextKeyCap = document.getElementById("nextKeyCap");
  const raceInputEl = document.getElementById("raceInput");
  const messageAreaEl = document.getElementById("messageArea");

  // Bottom Cards
  const resultsPanel = document.getElementById("resultsPanel");
  const resultsTitle = document.getElementById("resultsTitle");
  const resultsList = document.getElementById("resultsList");
  const backToLobbyBtn = document.getElementById("backToLobbyBtn");
  const analyticsCard = document.getElementById("analyticsCard");
  const speedChartCanvas = document.getElementById("speedChart");
  const mistypedKeysSummary = document.getElementById("mistypedKeysSummary");
  const coachingTipEl = document.getElementById("coachingTip");
  const historyListEl = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const confettiContainer = document.getElementById("confettiContainer");

  // App State
  let mode = "solo"; // "solo" | "multi" | "leaderboard"
  let myPlayerId = null;
  let currentRoom = null;
  let openRooms = [];
  let activeLeaderboardDiff = "easy";

  // Active Race State
  let paragraph = "";
  let words = [];
  let wordRanges = [];
  let currentWordIndex = 0;
  let completedChars = 0;
  let prevInputValue = "";
  let correctKeystrokes = 0;
  let totalKeystrokes = 0;
  let currentStreak = 0;
  let hadMistakeInCurrentWord = false;
  let mistypedKeys = {};
  let wpmTimeline = [];
  let lastChartSampleSec = -1;
  let isRacing = false;
  let raceStartedAt = 0;
  let soloCountdownTimer = null;
  let raceTickTimer = null;
  let botTickTimer = null;
  let lastProgressSentAt = 0;
  let wasWordMismatch = false;
  let soloRacers = [];

  // ===============================
  // Storage, Garage & History
  // ===============================
  function loadGarageStats() {
    try {
      const parsed = JSON.parse(localStorage.getItem(GARAGE_KEY) || "{}");
      return {
        racesCompleted: Number(parsed.racesCompleted) || 0,
        bestWpmOverall: Number(parsed.bestWpmOverall) || 0,
        bestAccuracy: Number(parsed.bestAccuracy) || 0,
        selectedCar: parsed.selectedCar || "classic"
      };
    } catch {
      return { racesCompleted: 0, bestWpmOverall: 0, bestAccuracy: 0, selectedCar: "classic" };
    }
  }

  function saveGarageStats(stats) {
    try {
      localStorage.setItem(GARAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage errors
    }
  }

  function getSelectedAvatar() {
    const stats = loadGarageStats();
    const found = GARAGE_CARS.find((c) => c.id === stats.selectedCar && c.check(stats));
    return found ? found.avatar : "🚗";
  }

  function renderGarage() {
    const stats = loadGarageStats();
    garageListEl.innerHTML = "";

    GARAGE_CARS.forEach((car) => {
      const unlocked = car.check(stats);
      const isSelected = stats.selectedCar === car.id && unlocked;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `garage-car-btn${isSelected ? " selected" : ""}${unlocked ? "" : " locked"}`;
      btn.disabled = !unlocked;
      btn.title = unlocked ? `Select ${car.label}` : `Unlock requirement: ${car.req}`;
      btn.textContent = unlocked
        ? `${car.avatar} ${car.label}`
        : `🔒 ${car.avatar} ${car.req}`;

      btn.addEventListener("click", () => {
        if (!unlocked) return;
        const latest = loadGarageStats();
        latest.selectedCar = car.id;
        saveGarageStats(latest);
        renderGarage();
        if (mode === "solo" && !isRacing) {
          resetSoloPreviewTrack();
        } else if (currentRoom) {
          Network.send({ type: "update_avatar", avatar: car.avatar });
        }
      });

      garageListEl.appendChild(btn);
    });
  }

  function loadBestWpm(difficulty) {
    if (difficulty === "custom") return 0;
    try {
      const saved = Number(localStorage.getItem(`${BEST_WPM_PREFIX}${difficulty}`));
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveBestWpm(difficulty, wpm) {
    if (difficulty === "custom") return;
    try {
      localStorage.setItem(`${BEST_WPM_PREFIX}${difficulty}`, String(wpm));
    } catch {
      // Ignore storage errors
    }
  }

  function loadSavedName() {
    try {
      return localStorage.getItem(PLAYER_NAME_KEY) || "Player";
    } catch {
      return "Player";
    }
  }

  function savePlayerName(name) {
    try {
      localStorage.setItem(PLAYER_NAME_KEY, name);
    } catch {
      // Ignore storage errors
    }
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRaceToHistory(entry) {
    try {
      const history = loadHistory();
      history.unshift(entry);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 5)));
    } catch {
      // Ignore storage errors
    }
    renderHistory();
  }

  function renderHistory() {
    const history = loadHistory();
    historyListEl.innerHTML = "";
    if (history.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted-text";
      empty.textContent = "Finish a race to record your WPM history.";
      historyListEl.appendChild(empty);
      return;
    }

    history.forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-row";
      const left = document.createElement("span");
      left.textContent = `${item.mode === "multi" ? "👥" : "🏁"} ${item.difficulty.toUpperCase()}`;
      const right = document.createElement("span");
      right.textContent = `${item.wpm} WPM • ${item.accuracy}% • ${item.timeSec}s`;
      row.appendChild(left);
      row.appendChild(right);
      historyListEl.appendChild(row);
    });
  }

  function updateCoachingTip(wpm, acc) {
    if (acc < 90) {
      coachingTipEl.textContent =
        "Slow down slightly and aim for 95%+ accuracy—fewer backspaces will jump your WPM right away!";
    } else if (wpm < 35) {
      coachingTipEl.textContent =
        "Great control! Keep your wrists relaxed and try Next Key Hint if you want smoother rhythm.";
    } else if (wpm < 60) {
      coachingTipEl.textContent =
        "Solid speed! Challenge yourself with Hard or 💻 Code Snippets mode to unlock more Garage cars.";
    } else {
      coachingTipEl.textContent =
        "Blazing fast fingers! Submit your score on the Global Leaderboard or host a Best-of-3 PIN lobby.";
    }
  }

  // ===============================
  // Analytics: Speed Chart & Keys
  // ===============================
  function renderSpeedAnalytics() {
    analyticsCard.classList.remove("hidden");

    const entries = Object.entries(mistypedKeys).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (entries.length === 0) {
      mistypedKeysSummary.textContent = "🎯 Zero mistyped keys — spotless run!";
    } else {
      const formatted = entries
        .map(([ch, count]) => `${ch === " " ? "Space" : `"${ch}"`} (${count})`)
        .join(", ");
      mistypedKeysSummary.textContent = `Top tricky keys: ${formatted}`;
    }

    const ctx = speedChartCanvas.getContext("2d");
    if (!ctx) return;

    const w = speedChartCanvas.width;
    const h = speedChartCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const points = wpmTimeline.length >= 2 ? wpmTimeline : [wpmTimeline[0] || 0, wpmTimeline[0] || 0];
    const maxWpm = Math.max(40, ...points) + 10;
    const padX = 24;
    const padY = 16;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;

    // Horizontal grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((ratio) => {
      const y = padY + plotH * ratio;
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(w - padX, y);
      ctx.stroke();
    });

    // Line & Gradient Fill
    const coords = points.map((val, idx) => ({
      x: padX + (idx / Math.max(1, points.length - 1)) * plotW,
      y: padY + plotH - (val / maxWpm) * plotH
    }));

    const grad = ctx.createLinearGradient(0, padY, 0, h - padY);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.45)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.02)");

    ctx.beginPath();
    ctx.moveTo(coords[0].x, h - padY);
    coords.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(coords[coords.length - 1].x, h - padY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    coords.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    ctx.fillText(`${Math.round(maxWpm)} WPM`, 6, 14);
    ctx.fillText("0s", padX, h - 4);
    ctx.fillText(`${Math.max(1, points.length - 1)}s`, w - 28, h - 4);
  }

  // ===============================
  // Paragraph Rendering & Key Hint
  // ===============================
  function loadParagraph(text) {
    paragraph = text;
    words = text.split(" ");
    wordRanges = [];

    let cursor = 0;
    words.forEach((word, index) => {
      const start = cursor;
      const end = start + word.length;
      wordRanges.push({ start, end });
      cursor = end + (index < words.length - 1 ? 1 : 0);
    });

    currentWordIndex = 0;
    completedChars = 0;
    prevInputValue = "";
    correctKeystrokes = 0;
    totalKeystrokes = 0;
    currentStreak = 0;
    hadMistakeInCurrentWord = false;
    mistypedKeys = {};
    wpmTimeline = [];
    lastChartSampleSec = -1;
    wasWordMismatch = false;
    wordStreakEl.textContent = "0";

    renderParagraph();
    updateStageMeta(0);
    updateNextKeyHint();
  }

  function updateNextKeyHint() {
    if (!keyHintToggle.checked || !isRacing) {
      nextKeyHintBar.classList.add("hidden");
      return;
    }

    nextKeyHintBar.classList.remove("hidden");
    const targetWord = words[currentWordIndex] || "";
    const typed = raceInputEl.value;
    const isLastWord = currentWordIndex === words.length - 1;

    if (!targetWord.startsWith(typed) || typed.length > targetWord.length) {
      nextKeyCap.textContent = "Backspace";
    } else if (typed.length === targetWord.length) {
      nextKeyCap.textContent = isLastWord ? "Done!" : "Space";
    } else {
      const ch = targetWord[typed.length];
      nextKeyCap.textContent = ch === " " ? "Space" : ch;
    }
  }

  function renderParagraph() {
    if (!paragraph) {
      paragraphDisplayEl.textContent =
        'Press "Start Race" in Solo Arena or open a Multiplayer PIN Lobby to race!';
      return;
    }

    const activeRange = wordRanges[currentWordIndex] || { start: paragraph.length, end: paragraph.length };
    const typed = raceInputEl.value;
    const targetWord = words[currentWordIndex] || "";
    const fragment = document.createDocumentFragment();
    let currentEl = null;

    for (let i = 0; i < paragraph.length; i++) {
      const span = document.createElement("span");
      span.textContent = paragraph[i];

      if (i < activeRange.start) {
        span.className = "char-correct";
      } else if (i >= activeRange.start && i < activeRange.end) {
        const offset = i - activeRange.start;
        if (offset < typed.length) {
          span.className = typed[offset] === targetWord[offset] ? "char-correct" : "char-incorrect";
        } else if (offset === typed.length) {
          span.className = "char-current";
          currentEl = span;
        } else {
          span.className = "char-pending";
        }
      } else if (i === activeRange.end && typed.length > targetWord.length) {
        span.className = "char-incorrect";
      } else {
        span.className = "char-pending";
      }

      fragment.appendChild(span);
    }

    paragraphDisplayEl.innerHTML = "";
    paragraphDisplayEl.appendChild(fragment);

    if (currentEl && typeof currentEl.scrollIntoView === "function") {
      currentEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function updateStageMeta(progressPct) {
    progressTextEl.textContent = `Progress: ${progressPct}%`;
    wordCounterEl.textContent = `Words: ${currentWordIndex} / ${words.length}`;
  }

  // ===============================
  // Track & Results Rendering
  // ===============================
  function renderTrack(racers) {
    raceTrackEl.innerHTML = "";

    racers.forEach((racer) => {
      const lane = document.createElement("div");
      lane.className = "track-lane";

      const pct = Math.max(0, Math.min(100, racer.progress || 0));

      const fill = document.createElement("div");
      fill.className = "lane-progress-fill";
      fill.style.width = `${pct}%`;

      const label = document.createElement("span");
      label.className = `lane-label${racer.isYou ? " is-you" : ""}`;
      const ptsBadge = racer.points ? ` (${racer.points} pts)` : "";
      label.textContent = racer.rank
        ? `#${racer.rank} ${racer.name}${ptsBadge}`
        : `${racer.name}${ptsBadge}`;

      const car = document.createElement("div");
      const hasNitro = Boolean(racer.nitro) && !racer.finished;
      car.className = `lane-car${isRacing && !racer.finished ? " driving" : ""}${hasNitro ? " nitro" : ""}`;
      car.textContent = racer.avatar || "🚗";
      car.style.left = `calc(${(pct * 0.88).toFixed(2)}% + 8px)`;

      const wpmBadge = document.createElement("span");
      wpmBadge.className = "lane-wpm";
      wpmBadge.textContent = `${racer.wpm || 0} WPM`;

      const finish = document.createElement("div");
      finish.className = "lane-finish";
      finish.textContent = "🏁";

      lane.appendChild(fill);
      lane.appendChild(label);
      lane.appendChild(car);
      lane.appendChild(wpmBadge);
      lane.appendChild(finish);
      raceTrackEl.appendChild(lane);
    });
  }

  function renderResults(racers) {
    const isBo3 = mode === "multi" && currentRoom && currentRoom.seriesMode === "bo3";
    const isSeriesEnd = isBo3 && currentRoom.round >= 3 && currentRoom.status === "finished";

    const sorted = [...racers].sort((a, b) => {
      if (isSeriesEnd) {
        return (b.points || 0) - (a.points || 0) || (a.rank || 99) - (b.rank || 99);
      }
      if (a.rank && b.rank) return a.rank - b.rank;
      if (a.rank) return -1;
      if (b.rank) return 1;
      return (b.progress || 0) - (a.progress || 0);
    });

    resultsTitle.textContent = isSeriesEnd
      ? `👑 Tournament Champion: ${sorted[0]?.name || "Winner"}!`
      : isBo3
        ? `🏁 Round ${currentRoom.round}/3 Standings`
        : "🏁 Race Standings";

    resultsList.innerHTML = "";
    const medals = ["🥇", "🥈", "🥉"];

    sorted.forEach((racer, idx) => {
      const row = document.createElement("div");
      row.className = `result-row${idx === 0 && (racer.finished || isSeriesEnd) ? " winner" : ""}`;

      const place = racer.rank ? medals[racer.rank - 1] || `#${racer.rank}` : "DNF";
      const timeStr =
        racer.finishTimeMs != null
          ? `${(racer.finishTimeMs / 1000).toFixed(1)}s`
          : `${Math.round(racer.progress || 0)}%`;

      const left = document.createElement("span");
      left.textContent = `${place} ${racer.avatar || "🚗"} ${racer.name}${racer.isYou ? " (You)" : ""}`;

      const right = document.createElement("span");
      const ptsText = isBo3 ? ` • ${racer.points || 0} pts` : "";
      right.textContent = `${racer.wpm || 0} WPM • ${racer.accuracy ?? 100}% • ${timeStr}${ptsText}`;

      row.appendChild(left);
      row.appendChild(right);
      resultsList.appendChild(row);
    });

    if (mode === "multi" && currentRoom && currentRoom.hostId === myPlayerId && currentRoom.status === "finished") {
      backToLobbyBtn.classList.remove("hidden");
    } else {
      backToLobbyBtn.classList.add("hidden");
    }

    resultsPanel.classList.remove("hidden");
  }

  // ===============================
  // Metrics & UI Helpers
  // ===============================
  function setMessage(text, variant = "") {
    messageAreaEl.textContent = text;
    messageAreaEl.className = "message-area";
    if (variant) messageAreaEl.classList.add(variant);
  }

  function showCountdown(value) {
    countdownOverlay.textContent = value;
    countdownOverlay.classList.remove("hidden");
  }

  function hideCountdown() {
    countdownOverlay.classList.add("hidden");
  }

  function launchConfetti() {
    confettiContainer.innerHTML = "";
    const colors = ["#22c55e", "#3b82f6", "#facc15", "#f472b6", "#38bdf8", "#fb923c"];
    for (let i = 0; i < 65; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDuration = `${2 + Math.random() * 1.8}s`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      confettiContainer.appendChild(piece);
    }
    setTimeout(() => {
      confettiContainer.innerHTML = "";
    }, 4200);
  }

  function getActiveDifficulty() {
    if (mode === "multi" && currentRoom) {
      return currentRoom.difficulty;
    }
    return mode === "solo" ? soloDifficulty.value : multiDifficulty.value;
  }

  function calculateMetrics() {
    const elapsedMs = isRacing ? Math.max(500, Date.now() - raceStartedAt) : 1000;
    const elapsedSeconds = Math.floor((Date.now() - raceStartedAt) / 1000);
    const elapsedMinutes = Math.max(1, elapsedMs / 1000) / 60;

    const currentTyped = raceInputEl.value;
    const targetWord = words[currentWordIndex] || "";
    let matchedPrefix = 0;
    while (
      matchedPrefix < currentTyped.length &&
      matchedPrefix < targetWord.length &&
      currentTyped[matchedPrefix] === targetWord[matchedPrefix]
    ) {
      matchedPrefix += 1;
    }

    const effectiveCorrectChars = completedChars + matchedPrefix;
    const wpm = Math.round((effectiveCorrectChars / 5) / elapsedMinutes);
    const accuracy =
      totalKeystrokes === 0
        ? 100
        : Math.max(0, Math.min(100, Math.round((correctKeystrokes / totalKeystrokes) * 100)));
    const progress =
      paragraph.length === 0
        ? 0
        : Math.min(100, Math.round((effectiveCorrectChars / paragraph.length) * 100));

    return { elapsedSeconds, wpm, accuracy, progress, nitro: currentStreak >= 5 };
  }

  function updateHudMetrics() {
    const metrics = calculateMetrics();
    timeElapsedEl.textContent = `${metrics.elapsedSeconds}s`;
    currentWpmEl.textContent = String(metrics.wpm);
    accuracyEl.textContent = `${metrics.accuracy}%`;
    wordStreakEl.textContent = String(currentStreak);
    updateStageMeta(metrics.progress);

    if (isRacing && metrics.elapsedSeconds > lastChartSampleSec) {
      lastChartSampleSec = metrics.elapsedSeconds;
      wpmTimeline.push(metrics.wpm);
    }
    return metrics;
  }

  function stopRaceTimers() {
    if (soloCountdownTimer) {
      clearInterval(soloCountdownTimer);
      soloCountdownTimer = null;
    }
    if (raceTickTimer) {
      clearInterval(raceTickTimer);
      raceTickTimer = null;
    }
    if (botTickTimer) {
      clearInterval(botTickTimer);
      botTickTimer = null;
    }
  }

  function resetSoloPreviewTrack() {
    const preview = [
      { name: "You", avatar: getSelectedAvatar(), progress: 0, wpm: 0, nitro: false, isYou: true }
    ];
    if (botToggle.checked) {
      preview.push({ name: "TurboBot", avatar: "🤖", progress: 0, wpm: 0 });
      preview.push({ name: "SparkBot", avatar: "⚡", progress: 0, wpm: 0 });
    }
    renderTrack(preview);
  }

  // ===============================
  // Solo Mode Flow
  // ===============================
  function startSoloRace() {
    const diff = soloDifficulty.value;
    let selectedParagraph = "";

    if (diff === "custom") {
      selectedParagraph = soloCustomInput.value.replace(/\s+/g, " ").trim();
      if (selectedParagraph.length < 10) {
        setMessage("Paste at least 10 characters in Custom Text first.", "error");
        soloCustomInput.focus();
        return;
      }
    } else {
      selectedParagraph = getRandomParagraph(diff, paragraph);
    }

    stopRaceTimers();
    isRacing = false;
    resultsPanel.classList.add("hidden");
    analyticsCard.classList.add("hidden");
    confettiContainer.innerHTML = "";

    bestWpmEl.textContent = String(loadBestWpm(diff));
    loadParagraph(selectedParagraph);

    raceInputEl.value = "";
    raceInputEl.disabled = true;
    raceInputEl.classList.remove("input-error", "input-success");

    soloStartBtn.disabled = true;
    soloStartBtn.textContent = "Starting...";

    const botSpeeds = {
      easy: [28, 40],
      medium: [38, 54],
      hard: [48, 66],
      code: [36, 52],
      custom: [38, 54]
    }[diff] || [38, 54];

    soloRacers = [
      {
        id: "you",
        name: "You",
        avatar: getSelectedAvatar(),
        nitro: false,
        progress: 0,
        wpm: 0,
        accuracy: 100,
        finished: false,
        finishTimeMs: null,
        rank: null,
        isYou: true
      }
    ];

    if (botToggle.checked) {
      soloRacers.push(
        {
          id: "bot1",
          name: "TurboBot",
          avatar: "🤖",
          targetWpm: botSpeeds[0],
          charsTyped: 0,
          progress: 0,
          wpm: 0,
          accuracy: 97,
          finished: false,
          finishTimeMs: null,
          rank: null
        },
        {
          id: "bot2",
          name: "SparkBot",
          avatar: "⚡",
          targetWpm: botSpeeds[1],
          charsTyped: 0,
          progress: 0,
          wpm: 0,
          accuracy: 99,
          finished: false,
          finishTimeMs: null,
          rank: null
        }
      );
    }

    renderTrack(soloRacers);
    timeElapsedEl.textContent = "0s";
    currentWpmEl.textContent = "0";
    accuracyEl.textContent = "100%";
    wordStreakEl.textContent = "0";
    setMessage("Get ready...");

    let count = 3;
    showCountdown(String(count));
    AudioFX.playCountdownTick(false);

    soloCountdownTimer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        showCountdown(String(count));
        AudioFX.playCountdownTick(false);
        return;
      }

      clearInterval(soloCountdownTimer);
      soloCountdownTimer = null;
      showCountdown("GO!");
      AudioFX.playCountdownTick(true);
      setTimeout(hideCountdown, 420);

      beginActiveTyping(true);
    }, 780);
  }

  function beginActiveTyping(isSoloMode) {
    if (isRacing) return; // Guard against double-start
    isRacing = true;
    raceStartedAt = Date.now();
    wpmTimeline = [0];
    lastChartSampleSec = 0;
    raceInputEl.disabled = false;
    raceInputEl.value = "";
    raceInputEl.focus();
    updateNextKeyHint();

    if (isSoloMode) {
      soloStartBtn.textContent = "Racing...";
      setMessage("Type the highlighted word and press Space!");

      raceTickTimer = setInterval(() => {
        const metrics = updateHudMetrics();
        const you = soloRacers[0];
        if (you && !you.finished) {
          you.progress = metrics.progress;
          you.wpm = metrics.wpm;
          you.accuracy = metrics.accuracy;
          you.nitro = metrics.nitro;
          renderTrack(soloRacers);
        }
      }, 220);

      if (soloRacers.length > 1) {
        botTickTimer = setInterval(() => {
          const elapsedMs = Date.now() - raceStartedAt;
          let anyBotActive = false;

          soloRacers.forEach((racer) => {
            if (racer.isYou || racer.finished) return;
            anyBotActive = true;
            const jitter = 0.85 + Math.random() * 0.3;
            const charsPerSec = (racer.targetWpm * 5) / 60;
            racer.charsTyped = Math.min(
              paragraph.length,
              racer.charsTyped + charsPerSec * 0.25 * jitter
            );
            racer.progress = Math.round((racer.charsTyped / paragraph.length) * 100);
            racer.wpm = Math.round((racer.charsTyped / 5) / Math.max(0.02, elapsedMs / 60000));

            if (racer.charsTyped >= paragraph.length) {
              racer.finished = true;
              racer.progress = 100;
              racer.finishTimeMs = elapsedMs;
              racer.rank = soloRacers.filter((r) => r.finished).length;
            }
          });

          renderTrack(soloRacers);

          if (!anyBotActive && soloRacers[0].finished) {
            clearInterval(botTickTimer);
            botTickTimer = null;
            renderResults(soloRacers);
          }
        }, 250);
      }
    } else {
      setMessage("🏁 GO! Type the paragraph as fast as you can!");
      raceTickTimer = setInterval(() => {
        const metrics = updateHudMetrics();
        sendMultiplayerProgress(metrics, false);
      }, 260);
    }
  }

  function finishLocalRace() {
    isRacing = false;
    raceInputEl.disabled = true;
    raceInputEl.classList.remove("input-error", "input-success");
    updateNextKeyHint();

    const elapsedMs = Date.now() - raceStartedAt;
    const elapsedMinutes = Math.max(1, elapsedMs / 1000) / 60;
    const finalWpm = Math.round((paragraph.length / 5) / elapsedMinutes);
    const finalAccuracy =
      totalKeystrokes === 0
        ? 100
        : Math.max(0, Math.min(100, Math.round((correctKeystrokes / totalKeystrokes) * 100)));
    const timeSec = (elapsedMs / 1000).toFixed(1);

    wpmTimeline.push(finalWpm);
    timeElapsedEl.textContent = `${timeSec}s`;
    currentWpmEl.textContent = String(finalWpm);
    accuracyEl.textContent = `${finalAccuracy}%`;
    updateStageMeta(100);

    const diff = getActiveDifficulty();
    const prevBest = loadBestWpm(diff);
    let bestNote = "";
    if (diff !== "custom" && finalWpm > prevBest) {
      saveBestWpm(diff, finalWpm);
      bestWpmEl.textContent = String(finalWpm);
      bestNote = " 🏆 New Personal Best!";
    }

    // Update Garage Unlocks
    const stats = loadGarageStats();
    stats.racesCompleted += 1;
    stats.bestWpmOverall = Math.max(stats.bestWpmOverall, finalWpm);
    stats.bestAccuracy = Math.max(stats.bestAccuracy, finalAccuracy);
    saveGarageStats(stats);
    renderGarage();

    updateCoachingTip(finalWpm, finalAccuracy);
    renderSpeedAnalytics();
    saveRaceToHistory({
      mode,
      difficulty: diff,
      wpm: finalWpm,
      accuracy: finalAccuracy,
      timeSec
    });

    // Submit to Firebase Global Leaderboard (non-custom)
    if (diff !== "custom" && Network.isConnected()) {
      Network.send({
        type: "submit_leaderboard",
        difficulty: diff,
        name: loadSavedName(),
        avatar: getSelectedAvatar(),
        wpm: finalWpm,
        accuracy: finalAccuracy
      });
    }

    AudioFX.playVictory();
    launchConfetti();

    if (mode === "solo") {
      clearInterval(raceTickTimer);
      raceTickTimer = null;
      soloStartBtn.disabled = false;
      soloStartBtn.textContent = "🔄 Race Again";

      const you = soloRacers[0];
      you.finished = true;
      you.nitro = false;
      you.progress = 100;
      you.wpm = finalWpm;
      you.accuracy = finalAccuracy;
      you.finishTimeMs = elapsedMs;
      you.rank = soloRacers.filter((r) => r.finished).length;

      renderTrack(soloRacers);
      renderResults(soloRacers);
      setMessage(
        `🏁 Finished in ${timeSec}s • ${finalWpm} WPM (${finalAccuracy}%)${bestNote}`,
        bestNote ? "highlight" : "success"
      );
    } else {
      clearInterval(raceTickTimer);
      raceTickTimer = null;
      sendMultiplayerProgress(
        { progress: 100, wpm: finalWpm, accuracy: finalAccuracy, nitro: false },
        true
      );
      setMessage(
        `🏁 You finished! ${finalWpm} WPM (${finalAccuracy}%)${bestNote}`,
        bestNote ? "highlight" : "success"
      );
    }
  }

  // ===============================
  // Typing Input Handler
  // ===============================
  function handleTyping() {
    if (!isRacing) return;

    const rawVal = raceInputEl.value;
    const targetWord = words[currentWordIndex] || "";
    const isLastWord = currentWordIndex === words.length - 1;

    if (rawVal.length > prevInputValue.length) {
      for (let i = prevInputValue.length; i < rawVal.length; i++) {
        totalKeystrokes += 1;
        if (i < targetWord.length && rawVal[i] === targetWord[i]) {
          correctKeystrokes += 1;
        } else if (
          !isLastWord &&
          i === targetWord.length &&
          rawVal[i] === " " &&
          rawVal.slice(0, -1) === targetWord
        ) {
          correctKeystrokes += 1;
        } else {
          hadMistakeInCurrentWord = true;
          const expectedChar = i < targetWord.length ? targetWord[i] : " ";
          mistypedKeys[expectedChar] = (mistypedKeys[expectedChar] || 0) + 1;
        }
      }
    }
    prevInputValue = rawVal;

    // Complete final word immediately on exact match
    if (isLastWord && rawVal.trim() === targetWord) {
      completedChars = paragraph.length;
      currentWordIndex = words.length;
      currentStreak = hadMistakeInCurrentWord ? 0 : currentStreak + 1;
      wordStreakEl.textContent = String(currentStreak);
      raceInputEl.value = "";
      renderParagraph();
      finishLocalRace();
      return;
    }

    // Complete regular word on trailing space
    if (!isLastWord && rawVal.endsWith(" ") && rawVal.slice(0, -1) === targetWord) {
      completedChars += targetWord.length + 1;
      currentWordIndex += 1;
      currentStreak = hadMistakeInCurrentWord ? 0 : currentStreak + 1;
      hadMistakeInCurrentWord = false;
      prevInputValue = "";
      wasWordMismatch = false;
      raceInputEl.value = "";
      raceInputEl.classList.remove("input-error");
      raceInputEl.classList.add("input-success");
      setTimeout(() => raceInputEl.classList.remove("input-success"), 140);

      AudioFX.playWordComplete();
      renderParagraph();
      updateNextKeyHint();

      const metrics = updateHudMetrics();
      if (mode === "solo" && soloRacers[0]) {
        soloRacers[0].progress = metrics.progress;
        soloRacers[0].wpm = metrics.wpm;
        soloRacers[0].accuracy = metrics.accuracy;
        soloRacers[0].nitro = metrics.nitro;
        renderTrack(soloRacers);
      } else if (mode === "multi") {
        sendMultiplayerProgress(metrics, false);
      }
      return;
    }

    // Live character feedback
    const hasTypo = rawVal.length > targetWord.length || !targetWord.startsWith(rawVal);

    if (rawVal.length > 0 && hasTypo) {
      hadMistakeInCurrentWord = true;
      currentStreak = 0;
      raceInputEl.classList.add("input-error");
      if (!wasWordMismatch) {
        AudioFX.playError();
        wasWordMismatch = true;
      }
      setMessage("⚠️ Fix the highlighted letter before pressing Space.", "error");
    } else {
      wasWordMismatch = false;
      raceInputEl.classList.remove("input-error");
      setMessage(currentStreak >= 5 ? "🔥 NITRO BOOST ACTIVE! Keep going!" : "Keep typing! Press Space after each word.");
    }

    renderParagraph();
    updateNextKeyHint();
    updateHudMetrics();
  }

  // ===============================
  // Multiplayer & Leaderboard Sync
  // ===============================
  function setConnectionStatus(online, bannerMsg = "") {
    connectionPill.classList.remove("hidden", "online", "offline");
    if (online) {
      connectionPill.classList.add("online");
      connectionPill.textContent = "🟢 Firebase Online";
      multiStatusBanner.classList.add("hidden");
    } else {
      connectionPill.classList.add("offline");
      connectionPill.textContent = "🔴 Offline";
      if (bannerMsg) {
        multiStatusBanner.textContent = bannerMsg;
        multiStatusBanner.classList.remove("hidden");
      }
    }
  }

  function ensureNetworkConnected() {
    return Network.connect({
      onOpen() {
        setConnectionStatus(true);
      },
      onUnavailable(msg) {
        setConnectionStatus(false, msg);
      },
      onError(msg) {
        setConnectionStatus(false, msg);
      },
      onClose() {
        setConnectionStatus(false);
      },
      onMessage: handleServerMessage
    });
  }

  function renderOpenRooms(rooms) {
    openRooms = rooms || [];
    openRoomsList.innerHTML = "";

    if (openRooms.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted-text";
      empty.textContent = "No open public PIN lobbies yet — create one to start racing!";
      openRoomsList.appendChild(empty);
      return;
    }

    openRooms.forEach((room) => {
      const card = document.createElement("div");
      card.className = "open-room-card";

      const seriesTag = room.seriesMode === "bo3" ? " • 🏆 Bo3" : "";
      const info = document.createElement("span");
      info.textContent = `PIN ${room.code} • ${room.hostName} • ${room.difficulty.toUpperCase()}${seriesTag} (${room.playerCount}/${room.maxPlayers})`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "secondary-btn compact";
      btn.textContent = "Join";
      btn.addEventListener("click", () => joinRoomByCode(room.code));

      card.appendChild(info);
      card.appendChild(btn);
      openRoomsList.appendChild(card);
    });
  }

  function renderLeaderboard(entries, difficulty) {
    leaderboardStatus.classList.add("hidden");
    leaderboardList.innerHTML = "";

    if (!entries || entries.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted-text";
      empty.textContent = `No ${difficulty.toUpperCase()} scores recorded yet. Finish a race to claim #1!`;
      leaderboardList.appendChild(empty);
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    entries.forEach((entry, idx) => {
      const row = document.createElement("div");
      row.className = `lb-row${idx === 0 ? " top1" : ""}`;
      const place = medals[idx] || `#${idx + 1}`;
      const left = document.createElement("span");
      left.textContent = `${place} ${entry.avatar || "🚗"} ${entry.name || "Racer"}`;
      const right = document.createElement("span");
      right.textContent = `${entry.wpm} WPM • ${entry.accuracy ?? 100}%`;
      row.appendChild(left);
      row.appendChild(right);
      leaderboardList.appendChild(row);
    });
  }

  function sendMultiplayerProgress(metrics, finished) {
    const now = Date.now();
    if (!finished && now - lastProgressSentAt < 220) return;
    lastProgressSentAt = now;

    Network.send({
      type: "progress",
      progress: metrics.progress,
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      nitro: metrics.nitro,
      finished
    });
  }

  function handleServerMessage(msg) {
    switch (msg.type) {
      case "connected":
        myPlayerId = msg.playerId;
        setConnectionStatus(true);
        if (msg.rooms) renderOpenRooms(msg.rooms);
        if (mode === "leaderboard") {
          Network.send({ type: "fetch_leaderboard", difficulty: activeLeaderboardDiff });
        }
        break;

      case "rooms_list":
        renderOpenRooms(msg.rooms);
        break;

      case "leaderboard_data":
        if (msg.difficulty === activeLeaderboardDiff) {
          renderLeaderboard(msg.entries, msg.difficulty);
        }
        break;

      case "leaderboard_error":
        leaderboardStatus.textContent = msg.message;
        leaderboardStatus.classList.remove("hidden");
        break;

      case "error":
        setMessage(msg.message || "Multiplayer error.", "error");
        break;

      case "left_room":
        currentRoom = null;
        stopRaceTimers();
        isRacing = false;
        raceInputEl.disabled = true;
        multiConnectView.classList.remove("hidden");
        multiLobbyView.classList.add("hidden");
        resultsPanel.classList.add("hidden");
        renderTrack([{ name: "You", avatar: getSelectedAvatar(), progress: 0, wpm: 0, isYou: true }]);
        setMessage("Left PIN lobby.");
        break;

      case "room_joined":
        if (msg.room) {
          syncRoomUi(msg.room);
          // If joining/rejoining during countdown, set up paragraph but keep input locked
          if (msg.room.status === "countdown") {
            resultsPanel.classList.add("hidden");
            analyticsCard.classList.add("hidden");
            timeElapsedEl.textContent = "0s";
            currentWpmEl.textContent = "0";
            accuracyEl.textContent = "100%";
            wordStreakEl.textContent = "0";
            loadParagraph(msg.room.paragraph);
            raceInputEl.value = "";
            raceInputEl.disabled = true;
            showCountdown(String(msg.room.countdownStep || "..."));
            setMessage("Multiplayer race starting soon!");
          }
        }
        break;

      case "room_state":
        if (msg.room) syncRoomUi(msg.room);
        break;

      case "countdown":
        if (msg.room) syncRoomUi(msg.room);
        resultsPanel.classList.add("hidden");
        analyticsCard.classList.add("hidden");
        timeElapsedEl.textContent = "0s";
        currentWpmEl.textContent = "0";
        accuracyEl.textContent = "100%";
        wordStreakEl.textContent = "0";
        if (!isRacing) loadParagraph(msg.room.paragraph);
        raceInputEl.value = "";
        raceInputEl.disabled = true;
        showCountdown(String(msg.remaining));
        AudioFX.playCountdownTick(false);
        setMessage("Multiplayer race starting soon!");
        break;

      case "race_started":
        if (msg.room) syncRoomUi(msg.room);
        if (!isRacing) {
          // Load paragraph if not already loaded (e.g. late joiner)
          if (!paragraph || paragraph !== msg.room.paragraph) {
            loadParagraph(msg.room.paragraph);
          }
          showCountdown("GO!");
          AudioFX.playCountdownTick(true);
          setTimeout(hideCountdown, 420);
          beginActiveTyping(false);
        }
        break;
    }
  }

  function syncRoomUi(room) {
    currentRoom = room;
    multiConnectView.classList.add("hidden");
    multiLobbyView.classList.remove("hidden");
    lobbyRoomCode.textContent = room.code;
    bestWpmEl.textContent = String(loadBestWpm(room.difficulty));

    const amHost = room.hostId === myPlayerId;
    const locked = room.status === "racing" || room.status === "countdown";

    if (room.seriesMode === "bo3") {
      lobbyRoundBadge.textContent = `Round ${room.round}/3`;
      lobbyRoundBadge.classList.remove("hidden");
    } else {
      lobbyRoundBadge.classList.add("hidden");
    }

    lobbyDifficultySelect.value = room.difficulty;
    lobbyDifficultySelect.disabled = !amHost || locked;
    lobbyPrivacyBtn.disabled = !amHost || locked;
    lobbyPrivacyBtn.textContent = room.isPublic ? "🌐 Public" : "🔒 Private";
    lobbySeriesBtn.disabled = !amHost || locked;
    lobbySeriesBtn.textContent = room.seriesMode === "bo3" ? "🏆 Best of 3" : "🏁 Single Race";

    if (amHost && room.difficulty === "custom" && !locked) {
      lobbyCustomWrap.classList.remove("hidden");
      if (!lobbyCustomInput.value && room.customText) {
        lobbyCustomInput.value = room.customText;
      }
    } else {
      lobbyCustomWrap.classList.add("hidden");
    }

    addBotBtn.disabled = !amHost || locked || room.players.length >= 6;
    readyToggleBtn.disabled = locked;

    const me = room.players.find((p) => p.id === myPlayerId);
    if (me) {
      readyToggleBtn.textContent = me.ready ? "✅ Ready" : "⏳ Not Ready";
    }

    multiStartBtn.disabled = !amHost || locked;
    if (!amHost) {
      multiStartBtn.textContent = "Waiting for Host...";
    } else if (room.status === "finished") {
      if (room.seriesMode === "bo3" && room.round < 3) {
        multiStartBtn.textContent = `🚀 Start Round ${room.round + 1}/3`;
      } else {
        multiStartBtn.textContent = "🔄 Race Again";
      }
    } else if (locked) {
      multiStartBtn.textContent = "Racing...";
    } else {
      multiStartBtn.textContent = "🚀 Start Race";
    }

    // Lobby Player Chips
    lobbyPlayersList.innerHTML = "";
    const racers = room.players.map((p) => {
      const isYou = p.id === myPlayerId;
      const chip = document.createElement("span");
      chip.className = `lobby-player-chip${isYou ? " is-you" : ""}`;

      const readyIcon = p.ready ? "✅" : "⏳";
      const ptsTag = room.seriesMode === "bo3" ? ` • ${p.points || 0}pts` : "";
      const text = document.createElement("span");
      text.textContent = `${p.avatar} ${p.name}${p.isHost ? " 👑" : ""}${isYou ? " (You)" : ""}${ptsTag} ${readyIcon}`;
      chip.appendChild(text);

      if (amHost && p.isBot && !locked) {
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "remove-bot-btn";
        removeBtn.title = `Remove ${p.name}`;
        removeBtn.textContent = "✕";
        removeBtn.addEventListener("click", () => {
          Network.send({ type: "remove_bot", botId: p.id });
        });
        chip.appendChild(removeBtn);
      }

      lobbyPlayersList.appendChild(chip);
      return { ...p, isYou };
    });

    // Lobby Chat Log
    lobbyChatLog.innerHTML = "";
    (room.messages || []).forEach((m) => {
      const line = document.createElement("div");
      line.className = `chat-line${m.system ? " system" : ""}`;
      line.textContent = m.system ? `${m.avatar} ${m.text}` : `${m.avatar} ${m.sender}: ${m.text}`;
      lobbyChatLog.appendChild(line);
    });
    lobbyChatLog.scrollTop = lobbyChatLog.scrollHeight;

    if (mode === "multi") {
      renderTrack(racers);
      // Only load paragraph when in lobby (not mid-race, to avoid resetting typing state)
      if (room.status === "lobby" && !isRacing) {
        loadParagraph(room.paragraph);
      }
      if (room.status === "finished" || racers.some((r) => r.finished)) {
        renderResults(racers);
      } else if (room.status !== "racing" && room.status !== "countdown") {
        resultsPanel.classList.add("hidden");
      }
    }
  }

  function joinRoomByCode(code) {
    const cleanPin = String(code || "").replace(/\D/g, "").slice(0, 6);
    if (cleanPin.length !== 6) {
      setMessage("Enter a 6-digit lobby PIN first.", "error");
      return;
    }
    const playerName = playerNameInput.value.trim() || "Racer";
    savePlayerName(playerName);
    if (!ensureNetworkConnected()) return;
    Network.send({
      type: "join_room",
      code: cleanPin,
      playerName,
      avatar: getSelectedAvatar()
    });
  }

  // ===============================
  // Mode Switching & Init
  // ===============================
  function switchMode(nextMode) {
    if (mode === nextMode) return;
    stopRaceTimers();
    hideCountdown();
    isRacing = false;
    raceInputEl.disabled = true;
    raceInputEl.value = "";
    updateNextKeyHint();
    resultsPanel.classList.add("hidden");
    analyticsCard.classList.add("hidden");

    mode = nextMode;
    soloTabBtn.classList.toggle("active", mode === "solo");
    multiTabBtn.classList.toggle("active", mode === "multi");
    leaderTabBtn.classList.toggle("active", mode === "leaderboard");

    soloPanel.classList.toggle("hidden", mode !== "solo");
    multiPanel.classList.toggle("hidden", mode !== "multi");
    leaderboardPanel.classList.toggle("hidden", mode !== "leaderboard");
    arenaSection.classList.toggle("hidden", mode === "leaderboard");

    if (mode === "solo") {
      soloStartBtn.disabled = false;
      soloStartBtn.textContent = "🚀 Start Race";
      bestWpmEl.textContent = String(loadBestWpm(soloDifficulty.value));
      resetSoloPreviewTrack();
      setMessage('Click "Start Race" to begin your solo paragraph race!');
    } else if (mode === "multi") {
      ensureNetworkConnected();
      if (currentRoom) {
        syncRoomUi(currentRoom);
      } else {
        bestWpmEl.textContent = String(loadBestWpm(multiDifficulty.value));
        renderTrack([{ name: "You", avatar: getSelectedAvatar(), progress: 0, wpm: 0, isYou: true }]);
        setMessage("Create a PIN lobby, join an open lobby, or enter a 6-digit PIN!");
      }
    } else {
      ensureNetworkConnected();
      Network.send({ type: "fetch_leaderboard", difficulty: activeLeaderboardDiff });
    }
  }

  function init() {
    playerNameInput.value = loadSavedName();
    bestWpmEl.textContent = String(loadBestWpm(soloDifficulty.value));
    renderGarage();
    resetSoloPreviewTrack();
    renderHistory();

    if (window.location.protocol !== "file:") {
      ensureNetworkConnected();
    }

    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get("pin") || params.get("room");
    if (inviteCode) {
      roomCodeInput.value = inviteCode.replace(/\D/g, "").slice(0, 6);
      switchMode("multi");
    }

    soundToggleBtn.addEventListener("click", () => {
      const isOn = AudioFX.toggle();
      soundToggleBtn.textContent = isOn ? "🔊 Sound: On" : "🔇 Sound: Off";
    });

    soloTabBtn.addEventListener("click", () => switchMode("solo"));
    multiTabBtn.addEventListener("click", () => switchMode("multi"));
    leaderTabBtn.addEventListener("click", () => switchMode("leaderboard"));

    soloDifficulty.addEventListener("change", () => {
      soloCustomWrap.classList.toggle("hidden", soloDifficulty.value !== "custom");
      if (!isRacing && mode === "solo") {
        bestWpmEl.textContent = String(loadBestWpm(soloDifficulty.value));
      }
    });

    multiDifficulty.addEventListener("change", () => {
      multiCreateCustomWrap.classList.toggle("hidden", multiDifficulty.value !== "custom");
    });

    botToggle.addEventListener("change", () => {
      if (!isRacing && mode === "solo") {
        resetSoloPreviewTrack();
      }
    });

    keyHintToggle.addEventListener("change", updateNextKeyHint);
    soloStartBtn.addEventListener("click", startSoloRace);

    createRoomBtn.addEventListener("click", () => {
      const diff = multiDifficulty.value;
      const customText = multiCreateCustomInput.value.replace(/\s+/g, " ").trim();
      if (diff === "custom" && customText.length < 10) {
        setMessage("Enter at least 10 characters in Custom Paragraph first.", "error");
        multiCreateCustomInput.focus();
        return;
      }

      const playerName = playerNameInput.value.trim() || "Racer";
      savePlayerName(playerName);
      if (!ensureNetworkConnected()) return;
      Network.send({
        type: "create_room",
        playerName,
        avatar: getSelectedAvatar(),
        difficulty: diff,
        customText,
        isPublic: multiPublicToggle.checked,
        seriesMode: multiBo3Toggle.checked ? "bo3" : "single"
      });
    });

    joinRoomBtn.addEventListener("click", () => joinRoomByCode(roomCodeInput.value));
    roomCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") joinRoomByCode(roomCodeInput.value);
    });

    refreshRoomsBtn.addEventListener("click", () => {
      if (ensureNetworkConnected()) {
        Network.send({ type: "list_rooms" });
      }
    });

    lobbyDifficultySelect.addEventListener("change", () => {
      Network.send({
        type: "set_difficulty",
        difficulty: lobbyDifficultySelect.value,
        customText: lobbyCustomInput.value
      });
    });

    applyLobbyCustomBtn.addEventListener("click", () => {
      Network.send({ type: "set_custom_text", customText: lobbyCustomInput.value });
    });

    lobbyPrivacyBtn.addEventListener("click", () => {
      if (!currentRoom) return;
      Network.send({ type: "set_privacy", isPublic: !currentRoom.isPublic });
    });

    lobbySeriesBtn.addEventListener("click", () => {
      if (!currentRoom) return;
      Network.send({
        type: "set_series_mode",
        seriesMode: currentRoom.seriesMode === "bo3" ? "single" : "bo3"
      });
    });

    readyToggleBtn.addEventListener("click", () => {
      Network.send({ type: "toggle_ready" });
    });

    addBotBtn.addEventListener("click", () => {
      Network.send({ type: "add_bot" });
    });

    multiStartBtn.addEventListener("click", () => {
      Network.send({ type: "start_race" });
    });

    leaveRoomBtn.addEventListener("click", () => {
      Network.send({ type: "leave_room" });
    });

    backToLobbyBtn.addEventListener("click", () => {
      Network.send({ type: "return_to_lobby" });
    });

    document.querySelectorAll(".emote-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Network.send({ type: "lobby_chat", text: btn.dataset.emote });
      });
    });

    function sendChat() {
      const text = lobbyChatInput.value.trim();
      if (!text) return;
      Network.send({ type: "lobby_chat", text });
      lobbyChatInput.value = "";
    }

    sendChatBtn.addEventListener("click", sendChat);
    lobbyChatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") sendChat();
    });

    copyInviteBtn.addEventListener("click", () => {
      if (!currentRoom) return;
      const inviteUrl = `${window.location.origin}${window.location.pathname}?pin=${currentRoom.code}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(inviteUrl)
          .then(() => setMessage(`📋 Copied invite link for PIN ${currentRoom.code}!`, "success"))
          .catch(() => setMessage(`Share lobby PIN: ${currentRoom.code}`, "highlight"));
      } else {
        setMessage(`Share lobby PIN: ${currentRoom.code}`, "highlight");
      }
    });

    // Leaderboard Tabs
    document.querySelectorAll(".lb-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeLeaderboardDiff = tab.dataset.diff;
        document.querySelectorAll(".lb-tab").forEach((t) => {
          t.classList.toggle("active", t === tab);
        });
        Network.send({ type: "fetch_leaderboard", difficulty: activeLeaderboardDiff });
      });
    });

    refreshLbBtn.addEventListener("click", () => {
      Network.send({ type: "fetch_leaderboard", difficulty: activeLeaderboardDiff });
    });

    clearHistoryBtn.addEventListener("click", () => {
      try {
        localStorage.removeItem(HISTORY_KEY);
      } catch {
        // Ignore
      }
      renderHistory();
    });

    paragraphStageEl.addEventListener("click", () => {
      if (isRacing && !raceInputEl.disabled) {
        raceInputEl.focus();
      }
    });

    raceInputEl.addEventListener("input", handleTyping);
    raceInputEl.addEventListener("paste", (e) => {
      e.preventDefault();
      setMessage("🚫 Pasting is disabled during races!", "error");
    });
  }

  init();
})();
