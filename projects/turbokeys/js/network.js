(function () {
  const FIREBASE_SDK_BASE = "https://www.gstatic.com/firebasejs/11.0.2";
  const CAR_AVATARS = ["🚗", "🚙", "🏎️", "🚕", "🚐", "🚓"];
  const BOT_PROFILES = [
    { name: "TurboBot", avatar: "🤖", baseWpm: 34 },
    { name: "SparkBot", avatar: "⚡", baseWpm: 48 },
    { name: "NitroBot", avatar: "🔥", baseWpm: 62 }
  ];
  const VALID_MODES = ["easy", "medium", "hard", "code", "custom"];

  let handlers = {};
  let sdk = null;
  let app = null;
  let auth = null;
  let db = null;
  let uid = null;
  let connectingPromise = null;

  let activePin = null;
  let unsubRoom = null;
  let unsubRoomsList = null;
  let lastRoomStatus = null;
  let lastCountdownStep = null;
  let countdownTimer = null;
  let botTimer = null;
  let raceStartedAtClient = 0;
  let roundPointsAwarded = false;

  function emit(msg) {
    if (handlers.onMessage) handlers.onMessage(msg);
  }

  function sanitizeName(name) {
    const cleaned = String(name || "").trim().slice(0, 18);
    return cleaned || "Racer";
  }

  function sanitizeCustomText(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 600);
  }

  function formatFirebaseError(err) {
    const code = err?.code || "";
    const msg = err?.message || String(err);

    if (code === "auth/operation-not-allowed" || code === "auth/admin-restricted-operation") {
      return "Enable Anonymous Sign-In in Firebase Console → Authentication → Sign-in method.";
    }
    if (code === "PERMISSION_DENIED" || msg.includes("PERMISSION_DENIED")) {
      return "Database permission denied. Publish database.rules.json in Firebase Console → Realtime Database → Rules.";
    }
    if (msg.toLowerCase().includes("databaseurl") || msg.toLowerCase().includes("firebaseio")) {
      return "Check databaseURL in public/js/firebase-config.js and make sure Realtime Database is created.";
    }
    return `Firebase error: ${msg}`;
  }

  async function ensureInitialized() {
    if (uid && db) return true;
    if (connectingPromise) return connectingPromise;

    connectingPromise = (async () => {
      if (window.location.protocol === "file:") {
        throw new Error(
          "Open via Firebase Hosting or http://localhost:3000 to use Firebase PIN Lobbies & Leaderboard."
        );
      }

      if (!window.FIREBASE_CONFIG) {
        throw new Error("Missing FIREBASE_CONFIG in public/js/firebase-config.js.");
      }

      const [appMod, analyticsMod, authMod, dbMod] = await Promise.all([
        import(`${FIREBASE_SDK_BASE}/firebase-app.js`),
        import(`${FIREBASE_SDK_BASE}/firebase-analytics.js`),
        import(`${FIREBASE_SDK_BASE}/firebase-auth.js`),
        import(`${FIREBASE_SDK_BASE}/firebase-database.js`)
      ]);

      sdk = { ...appMod, ...analyticsMod, ...authMod, ...dbMod };
      app = sdk.getApps().length ? sdk.getApps()[0] : sdk.initializeApp(window.FIREBASE_CONFIG);

      try {
        sdk.getAnalytics(app);
      } catch {
        // Ignore if analytics is blocked
      }

      auth = sdk.getAuth(app);
      db = sdk.getDatabase(app);

      const userCred = await sdk.signInAnonymously(auth);
      uid = userCred.user.uid;

      subscribeOpenRooms();
      if (handlers.onOpen) handlers.onOpen();
      emit({ type: "connected", playerId: uid, rooms: [] });
      return true;
    })();

    try {
      return await connectingPromise;
    } catch (err) {
      connectingPromise = null;
      const friendly = formatFirebaseError(err);
      if (handlers.onError) handlers.onError(friendly);
      return false;
    }
  }

  function subscribeOpenRooms() {
    if (unsubRoomsList) {
      unsubRoomsList();
      unsubRoomsList = null;
    }

    const lobbiesRef = sdk.ref(db, "lobbies");
    const staleCutoff = Date.now() - 3 * 60 * 60 * 1000;

    unsubRoomsList = sdk.onValue(
      lobbiesRef,
      (snapshot) => {
        const val = snapshot.val() || {};
        const open = [];

        Object.values(val).forEach((room) => {
          if (!room || !room.players) return;
          if (room.isPublic === false) return;
          if (room.createdAt && room.createdAt < staleCutoff) return;

          const playersList = Object.values(room.players);
          const humanCount = playersList.filter((p) => !p.isBot).length;
          if (humanCount === 0) return;

          if (room.status === "lobby" || room.status === "finished") {
            const host = room.players[room.hostId];
            open.push({
              code: room.pin,
              hostName: host ? host.name : "Host",
              difficulty: room.difficulty || "medium",
              seriesMode: room.seriesMode || "single",
              status: room.status,
              playerCount: playersList.length,
              maxPlayers: 6
            });
          }
        });

        emit({ type: "rooms_list", rooms: open });
      },
      (err) => {
        if (handlers.onError) handlers.onError(formatFirebaseError(err));
      }
    );
  }

  function serializeRoom(raw) {
    const playersObj = raw.players || {};
    const players = Object.entries(playersObj)
      .map(([id, p]) => ({
        id,
        name: p.name || "Racer",
        avatar: p.avatar || "🚗",
        isBot: Boolean(p.isBot),
        targetWpm: p.targetWpm || 0,
        charsTyped: p.charsTyped || 0,
        ready: Boolean(p.ready),
        nitro: Boolean(p.nitro),
        progress: Number(p.progress) || 0,
        wpm: Number(p.wpm) || 0,
        accuracy: p.accuracy ?? 100,
        finished: Boolean(p.finished),
        finishTimeMs: p.finishTimeMs ?? null,
        rank: p.rank ?? null,
        points: Number(p.points) || 0,
        isHost: id === raw.hostId,
        joinedAt: p.joinedAt || 0
      }))
      .sort((a, b) => a.joinedAt - b.joinedAt);

    const messagesObj = raw.messages || {};
    const messages = Object.entries(messagesObj)
      .map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .slice(-25);

    return {
      code: raw.pin,
      hostId: raw.hostId,
      difficulty: raw.difficulty || "medium",
      customText: raw.customText || "",
      isPublic: raw.isPublic !== false,
      seriesMode: raw.seriesMode || "single",
      round: Number(raw.round) || 1,
      status: raw.status || "lobby",
      paragraph: raw.paragraph || "",
      countdownStep: raw.countdownStep || 0,
      messages,
      players
    };
  }

  function clearHostTimers() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (botTimer) {
      clearInterval(botTimer);
      botTimer = null;
    }
  }

  function subscribeToRoom(pin, isInitialJoin) {
    if (unsubRoom) {
      unsubRoom();
      unsubRoom = null;
    }

    activePin = pin;
    lastRoomStatus = null;
    lastCountdownStep = null;
    roundPointsAwarded = false;
    let firstSnapshot = true;

    const roomRef = sdk.ref(db, `lobbies/${pin}`);
    unsubRoom = sdk.onValue(
      roomRef,
      (snapshot) => {
        const raw = snapshot.val();
        if (!raw) {
          clearHostTimers();
          activePin = null;
          if (unsubRoom) {
            unsubRoom();
            unsubRoom = null;
          }
          emit({ type: "left_room" });
          return;
        }

        const room = serializeRoom(raw);

        // Host finalizes the race when every player has finished
        if (
          room.hostId === uid &&
          room.status === "racing" &&
          room.players.length > 0 &&
          room.players.every((p) => p.finished) &&
          !roundPointsAwarded
        ) {
          roundPointsAwarded = true;
          clearHostTimers();

          // Update status first (host-only field), then points (if Bo3)
          sdk.update(roomRef, { status: "finished" }).then(() => {
            if (room.seriesMode === "bo3") {
              const pointMap = { 1: 3, 2: 2, 3: 1 };
              const pointUpdates = {};
              room.players.forEach((p) => {
                const gained = pointMap[p.rank] || 0;
                pointUpdates[`players/${p.id}/points`] = (p.points || 0) + gained;
              });
              if (Object.keys(pointUpdates).length > 0) {
                sdk.update(roomRef, pointUpdates).catch(() => {});
              }
            }
          }).catch(() => {});
        }

        if (firstSnapshot) {
          firstSnapshot = false;
          // If rejoining into an active race, still emit room_joined so UI renders
          // app.js handleServerMessage handles the racing state from room.status
          emit({ type: "room_joined", room });
          // Also emit race_started if we're rejoining mid-race
          if (room.status === "racing") {
            raceStartedAtClient = raw.startedAt || Date.now();
            emit({ type: "race_started", room });
          } else if (room.status === "countdown") {
            emit({ type: "countdown", remaining: room.countdownStep || 0, room });
          }
          lastRoomStatus = room.status;
          lastCountdownStep = room.countdownStep;
          return;
        }

        if (
          room.status === "countdown" &&
          (lastRoomStatus !== "countdown" || lastCountdownStep !== room.countdownStep)
        ) {
          roundPointsAwarded = false;
          emit({ type: "countdown", remaining: room.countdownStep, room });
        } else if (room.status === "racing" && lastRoomStatus !== "racing") {
          roundPointsAwarded = false;
          raceStartedAtClient = raw.startedAt || Date.now();
          emit({ type: "race_started", room });
        } else {
          emit({ type: "room_state", room });
        }

        lastRoomStatus = room.status;
        lastCountdownStep = room.countdownStep;
      },
      (err) => {
        emit({ type: "error", message: formatFirebaseError(err) });
      }
    );
  }

  async function generateUniquePin() {
    for (let attempt = 0; attempt < 8; attempt++) {
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const snap = await sdk.get(sdk.ref(db, `lobbies/${pin}`));
      if (!snap.exists()) return pin;
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async function pushSystemChat(pin, text) {
    const msgRef = sdk.push(sdk.ref(db, `lobbies/${pin}/messages`));
    await sdk.set(msgRef, {
      sender: "Race Control",
      avatar: "🏁",
      text,
      system: true,
      createdAt: Date.now()
    });
  }

  function pickParagraphForRoom(difficulty, customText, previousText = "") {
    if (difficulty === "custom") {
      const cleaned = sanitizeCustomText(customText);
      if (cleaned.length >= 10) return cleaned;
    }
    return window.TypingRacerParagraphs.getRandomParagraph(
      difficulty === "custom" ? "medium" : difficulty,
      previousText
    );
  }

  async function createRoom(msg) {
    if (activePin) await leaveRoom(false);

    const pin = await generateUniquePin();
    const difficulty = VALID_MODES.includes(msg.difficulty) ? msg.difficulty : "medium";
    const playerName = sanitizeName(msg.playerName);
    const customText = sanitizeCustomText(msg.customText);
    const paragraph = pickParagraphForRoom(difficulty, customText);
    const isPublic = msg.isPublic !== false;
    const seriesMode = msg.seriesMode === "bo3" ? "bo3" : "single";
    const avatar = msg.avatar || CAR_AVATARS[0];

    const roomData = {
      pin,
      hostId: uid,
      difficulty,
      customText,
      isPublic,
      seriesMode,
      round: 1,
      status: "lobby",
      paragraph,
      countdownStep: 0,
      createdAt: Date.now(),
      players: {
        [uid]: {
          name: playerName,
          avatar,
          isBot: false,
          ready: true,
          nitro: false,
          progress: 0,
          wpm: 0,
          accuracy: 100,
          points: 0,
          finished: false,
          joinedAt: Date.now()
        }
      }
    };

    await sdk.set(sdk.ref(db, `lobbies/${pin}`), roomData);
    await sdk.onDisconnect(sdk.ref(db, `lobbies/${pin}/players/${uid}`)).remove();
    await pushSystemChat(
      pin,
      `${playerName} created ${isPublic ? "Public" : "Private"} PIN lobby ${pin}.`
    );
    subscribeToRoom(pin, true);
  }

  async function joinRoom(msg) {
    const pin = String(msg.code || "").replace(/\D/g, "").slice(0, 6);
    if (pin.length !== 6) {
      emit({ type: "error", message: "Enter a valid 6-digit lobby PIN." });
      return;
    }

    if (activePin) await leaveRoom(false);

    const roomSnap = await sdk.get(sdk.ref(db, `lobbies/${pin}`));
    if (!roomSnap.exists()) {
      emit({ type: "error", message: `PIN lobby "${pin}" not found.` });
      return;
    }

    const raw = roomSnap.val();
    if (raw.status === "racing" || raw.status === "countdown") {
      emit({ type: "error", message: "Race is already in progress. Wait for the next round!" });
      return;
    }

    const existingPlayers = Object.values(raw.players || {});
    if (existingPlayers.length >= 6) {
      emit({ type: "error", message: "Lobby is full (maximum 6 racers)." });
      return;
    }

    const playerName = sanitizeName(msg.playerName);
    const avatar = msg.avatar || CAR_AVATARS[existingPlayers.length % CAR_AVATARS.length];
    const playerRef = sdk.ref(db, `lobbies/${pin}/players/${uid}`);

    await sdk.set(playerRef, {
      name: playerName,
      avatar,
      isBot: false,
      ready: true,
      nitro: false,
      progress: 0,
      wpm: 0,
      accuracy: 100,
      points: 0,
      finished: false,
      joinedAt: Date.now()
    });
    await sdk.onDisconnect(playerRef).remove();
    await pushSystemChat(pin, `${playerName} joined the lobby.`);
    subscribeToRoom(pin, true);
  }

  async function leaveRoom(notifyUi = true) {
    clearHostTimers();
    const pin = activePin;
    activePin = null;

    if (unsubRoom) {
      unsubRoom();
      unsubRoom = null;
    }

    if (pin && db && uid) {
      try {
        const roomRef = sdk.ref(db, `lobbies/${pin}`);
        const snap = await sdk.get(roomRef);
        if (snap.exists()) {
          const raw = snap.val();
          const players = raw.players || {};
          const me = players[uid];
          const remainingHumans = Object.entries(players).filter(
            ([id, p]) => id !== uid && !p.isBot
          );

          if (remainingHumans.length === 0) {
            await sdk.remove(roomRef);
          } else {
            if (raw.hostId === uid) {
              await sdk.update(roomRef, { hostId: remainingHumans[0][0] });
              await pushSystemChat(pin, `${remainingHumans[0][1].name} is now the Host 👑.`);
            }
            if (me) {
              await pushSystemChat(pin, `${me.name} left the lobby.`);
            }
            const myRef = sdk.ref(db, `lobbies/${pin}/players/${uid}`);
            await sdk.onDisconnect(myRef).cancel();
            await sdk.remove(myRef);
          }
        }
      } catch {
        // Ignore cleanup errors
      }
    }

    if (notifyUi) {
      emit({ type: "left_room" });
    }
  }

  async function startRace() {
    if (!activePin) return;
    const roomRef = sdk.ref(db, `lobbies/${activePin}`);
    const snap = await sdk.get(roomRef);
    if (!snap.exists()) return;

    const raw = snap.val();
    if (raw.hostId !== uid) {
      emit({ type: "error", message: "Only the host can start the race." });
      return;
    }
    if (raw.status === "countdown" || raw.status === "racing") return;

    clearHostTimers();
    const difficulty = raw.difficulty || "medium";
    const newParagraph = pickParagraphForRoom(difficulty, raw.customText, raw.paragraph);
    const isBo3 = raw.seriesMode === "bo3";
    const currentRound = Number(raw.round) || 1;
    let nextRound = 1;
    let resetSeriesPoints = true;

    if (isBo3) {
      if (raw.status === "finished" && currentRound < 3) {
        nextRound = currentRound + 1;
        resetSeriesPoints = false;
      } else if (raw.status === "lobby") {
        nextRound = currentRound;
        resetSeriesPoints = currentRound === 1;
      } else {
        nextRound = 1;
        resetSeriesPoints = true;
      }
    }

    // Step 1: Reset all player stats first (each player can write own, host can write bots)
    const playerResetUpdates = {};
    Object.keys(raw.players || {}).forEach((pId) => {
      playerResetUpdates[`players/${pId}/progress`] = 0;
      playerResetUpdates[`players/${pId}/wpm`] = 0;
      playerResetUpdates[`players/${pId}/accuracy`] = 100;
      playerResetUpdates[`players/${pId}/nitro`] = false;
      playerResetUpdates[`players/${pId}/charsTyped`] = 0;
      playerResetUpdates[`players/${pId}/finished`] = false;
      playerResetUpdates[`players/${pId}/finishTimeMs`] = null;
      playerResetUpdates[`players/${pId}/rank`] = null;
      if (resetSeriesPoints) {
        playerResetUpdates[`players/${pId}/points`] = 0;
      }
    });
    if (Object.keys(playerResetUpdates).length > 0) {
      await sdk.update(roomRef, playerResetUpdates).catch(() => {});
    }

    // Step 2: Update room-level fields (host-only fields)
    await sdk.update(roomRef, {
      status: "countdown",
      countdownStep: 3,
      paragraph: newParagraph,
      round: nextRound
    });

    let step = 3;
    const pinForRace = activePin;
    countdownTimer = setInterval(async () => {
      if (activePin !== pinForRace) {
        clearHostTimers();
        return;
      }
      step -= 1;
      if (step > 0) {
        await sdk.update(sdk.ref(db, `lobbies/${pinForRace}`), { countdownStep: step }).catch(() => {});
        return;
      }

      clearInterval(countdownTimer);
      countdownTimer = null;
      raceStartedAtClient = Date.now();
      await sdk.update(sdk.ref(db, `lobbies/${pinForRace}`), {
        status: "racing",
        countdownStep: 0,
        startedAt: Date.now()
      }).catch(() => {});

      startHostBotLoop(pinForRace, newParagraph.length);
    }, 850);
  }

  function startHostBotLoop(pin, paragraphLength) {
    if (botTimer) clearInterval(botTimer);
    botTimer = setInterval(async () => {
      if (activePin !== pin) {
        clearHostTimers();
        return;
      }
      try {
        const roomRef = sdk.ref(db, `lobbies/${pin}`);
        const snap = await sdk.get(roomRef);
        if (!snap.exists()) {
          clearHostTimers();
          return;
        }
        const raw = snap.val();
        if (raw.status !== "racing") {
          clearHostTimers();
          return;
        }

        const players = raw.players || {};
        const botEntries = Object.entries(players).filter(([, p]) => p.isBot && !p.finished);
        if (botEntries.length === 0) {
          clearInterval(botTimer);
          botTimer = null;
          return;
        }

        const elapsedMs = Math.max(300, Date.now() - (raw.startedAt || raceStartedAtClient));
        let finishedCount = Object.values(players).filter((p) => p.finished).length;
        const updates = {};

        botEntries.forEach(([botId, bot]) => {
          const jitter = 0.85 + Math.random() * 0.3;
          const charsPerSec = ((bot.targetWpm || 40) * 5) / 60;
          const nextChars = Math.min(paragraphLength, (bot.charsTyped || 0) + charsPerSec * 0.3 * jitter);
          const progress = Math.round((nextChars / paragraphLength) * 100);
          const wpm = Math.round((nextChars / 5) / Math.max(0.02, elapsedMs / 60000));

          updates[`players/${botId}/charsTyped`] = nextChars;
          updates[`players/${botId}/progress`] = progress;
          updates[`players/${botId}/wpm`] = wpm;
          updates[`players/${botId}/accuracy`] = 97;

          if (nextChars >= paragraphLength) {
            finishedCount += 1;
            updates[`players/${botId}/finished`] = true;
            updates[`players/${botId}/progress`] = 100;
            updates[`players/${botId}/finishTimeMs`] = elapsedMs;
            updates[`players/${botId}/rank`] = finishedCount;
          }
        });

        await sdk.update(roomRef, updates);
      } catch {
        // Ignore transient errors
      }
    }, 300);
  }

  async function submitLeaderboardScore({ difficulty, name, avatar, wpm, accuracy }) {
    if (difficulty === "custom") return;
    const ok = await ensureInitialized();
    if (!ok) return;

    const validDiff = ["easy", "medium", "hard", "code"].includes(difficulty) ? difficulty : "medium";
    const safeWpm = Math.max(0, Math.min(300, Math.round(Number(wpm) || 0)));
    const safeAcc = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
    if (safeWpm <= 0) return;

    try {
      const entryRef = sdk.push(sdk.ref(db, `leaderboard/${validDiff}`));
      await sdk.set(entryRef, {
        uid,
        name: sanitizeName(name),
        avatar: avatar || "🚗",
        wpm: safeWpm,
        accuracy: safeAcc,
        createdAt: Date.now()
      });
    } catch (err) {
      emit({
        type: "leaderboard_error",
        message: formatFirebaseError(err)
      });
    }
  }

  async function fetchLeaderboard(difficulty = "medium") {
    const ok = await ensureInitialized();
    if (!ok) return;

    const validDiff = ["easy", "medium", "hard", "code"].includes(difficulty) ? difficulty : "medium";
    try {
      const boardQuery = sdk.query(
        sdk.ref(db, `leaderboard/${validDiff}`),
        sdk.orderByChild("wpm"),
        sdk.limitToLast(10)
      );
      const snap = await sdk.get(boardQuery);
      const raw = snap.val() || {};
      const entries = Object.values(raw).sort((a, b) => (b.wpm || 0) - (a.wpm || 0));
      emit({ type: "leaderboard_data", difficulty: validDiff, entries });
    } catch (err) {
      emit({
        type: "leaderboard_error",
        message: formatFirebaseError(err)
      });
    }
  }

  async function handleAction(msg) {
    const ok = await ensureInitialized();
    if (!ok) return;

    try {
      switch (msg.type) {
        case "list_rooms":
          subscribeOpenRooms();
          break;

        case "create_room":
          await createRoom(msg);
          break;

        case "join_room":
          await joinRoom(msg);
          break;

        case "leave_room":
          await leaveRoom(true);
          break;

        case "set_difficulty": {
          if (!activePin) return;
          const roomRef = sdk.ref(db, `lobbies/${activePin}`);
          const snap = await sdk.get(roomRef);
          if (!snap.exists()) return;
          const raw = snap.val();
          if (raw.hostId !== uid) return;

          const paragraph = pickParagraphForRoom(msg.difficulty, msg.customText ?? raw.customText, raw.paragraph);
          const updates = { difficulty: msg.difficulty, paragraph };
          if (msg.customText !== undefined) {
            updates.customText = sanitizeCustomText(msg.customText);
          }
          await sdk.update(roomRef, updates);
          await pushSystemChat(activePin, `Track mode set to ${msg.difficulty.toUpperCase()}.`);
          break;
        }

        case "set_custom_text": {
          if (!activePin) return;
          const cleaned = sanitizeCustomText(msg.customText);
          if (cleaned.length < 10) {
            emit({ type: "error", message: "Custom paragraph must be at least 10 characters." });
            return;
          }
          await sdk.update(sdk.ref(db, `lobbies/${activePin}`), {
            difficulty: "custom",
            customText: cleaned,
            paragraph: cleaned
          });
          await pushSystemChat(activePin, "Host updated the custom race paragraph.");
          break;
        }

        case "set_privacy": {
          if (!activePin) return;
          const isPublic = Boolean(msg.isPublic);
          await sdk.update(sdk.ref(db, `lobbies/${activePin}`), { isPublic });
          await pushSystemChat(
            activePin,
            isPublic ? "Lobby is now Public 🌐." : "Lobby is now Private 🔒 (PIN only)."
          );
          break;
        }

        case "set_series_mode": {
          if (!activePin) return;
          const seriesMode = msg.seriesMode === "bo3" ? "bo3" : "single";
          await sdk.update(sdk.ref(db, `lobbies/${activePin}`), { seriesMode, round: 1 });
          await pushSystemChat(
            activePin,
            seriesMode === "bo3" ? "Switched to Best-of-3 Tournament 🏆." : "Switched to Single Race mode."
          );
          break;
        }

        case "toggle_ready": {
          if (!activePin) return;
          const playerRef = sdk.ref(db, `lobbies/${activePin}/players/${uid}`);
          const snap = await sdk.get(playerRef);
          if (snap.exists()) {
            await sdk.update(playerRef, { ready: !snap.val().ready });
          }
          break;
        }

        case "update_avatar": {
          if (!activePin || !msg.avatar) return;
          await sdk.update(sdk.ref(db, `lobbies/${activePin}/players/${uid}`), {
            avatar: msg.avatar
          });
          break;
        }

        case "add_bot": {
          if (!activePin) return;
          const roomRef = sdk.ref(db, `lobbies/${activePin}`);
          const snap = await sdk.get(roomRef);
          if (!snap.exists()) return;
          const raw = snap.val();
          if (raw.hostId !== uid) return;

          const playersList = Object.values(raw.players || {});
          if (playersList.length >= 6) {
            emit({ type: "error", message: "Lobby is full (maximum 6 racers)." });
            return;
          }

          const botCount = playersList.filter((p) => p.isBot).length;
          const profile = BOT_PROFILES[botCount % BOT_PROFILES.length];
          const botId = `bot_${Date.now()}_${botCount}`;
          const diffBoost = { easy: -6, medium: 0, hard: 8, code: 4, custom: 0 }[raw.difficulty] || 0;

          await sdk.set(sdk.ref(db, `lobbies/${activePin}/players/${botId}`), {
            name: profile.name,
            avatar: profile.avatar,
            isBot: true,
            targetWpm: Math.max(20, profile.baseWpm + diffBoost),
            charsTyped: 0,
            ready: true,
            nitro: false,
            progress: 0,
            wpm: 0,
            accuracy: 97,
            points: 0,
            finished: false,
            joinedAt: Date.now()
          });
          await pushSystemChat(activePin, `${profile.avatar} ${profile.name} entered the grid.`);
          break;
        }

        case "remove_bot": {
          if (!activePin || !msg.botId) return;
          await sdk.remove(sdk.ref(db, `lobbies/${activePin}/players/${msg.botId}`));
          break;
        }

        case "lobby_chat": {
          if (!activePin) return;
          const text = String(msg.text || "").trim().slice(0, 120);
          if (!text) return;
          const meSnap = await sdk.get(sdk.ref(db, `lobbies/${activePin}/players/${uid}`));
          const me = meSnap.val() || { name: "Racer", avatar: "🚗" };
          const msgRef = sdk.push(sdk.ref(db, `lobbies/${activePin}/messages`));
          await sdk.set(msgRef, {
            sender: me.name,
            avatar: me.avatar,
            text,
            system: false,
            createdAt: Date.now()
          });
          break;
        }

        case "return_to_lobby": {
          if (!activePin) return;
          const roomRef = sdk.ref(db, `lobbies/${activePin}`);
          const snap = await sdk.get(roomRef);
          if (!snap.exists()) return;
          const raw = snap.val();
          if (raw.hostId !== uid) return;

          clearHostTimers();
          const isBo3 = raw.seriesMode === "bo3";
          const currentRound = Number(raw.round) || 1;
          const shouldAdvanceRound = isBo3 && raw.status === "finished" && currentRound < 3;
          const nextRound = shouldAdvanceRound ? currentRound + 1 : 1;
          const resetPoints = !isBo3 || (raw.status === "finished" && currentRound >= 3);

          // Step 1: Reset player stats (all players can be written by host via rules)
          const playerResets = {};
          Object.keys(raw.players || {}).forEach((pId) => {
            playerResets[`players/${pId}/progress`] = 0;
            playerResets[`players/${pId}/wpm`] = 0;
            playerResets[`players/${pId}/accuracy`] = 100;
            playerResets[`players/${pId}/nitro`] = false;
            playerResets[`players/${pId}/charsTyped`] = 0;
            playerResets[`players/${pId}/finished`] = false;
            playerResets[`players/${pId}/finishTimeMs`] = null;
            playerResets[`players/${pId}/rank`] = null;
            if (resetPoints) {
              playerResets[`players/${pId}/points`] = 0;
            }
          });
          if (Object.keys(playerResets).length > 0) {
            await sdk.update(roomRef, playerResets).catch(() => {});
          }

          // Step 2: Update room-level host-only fields
          await sdk.update(roomRef, {
            status: "lobby",
            countdownStep: 0,
            round: nextRound,
            paragraph: pickParagraphForRoom(raw.difficulty, raw.customText, raw.paragraph)
          });
          break;
        }

        case "start_race":
          await startRace();
          break;

        case "progress": {
          if (!activePin) return;
          const roomRef = sdk.ref(db, `lobbies/${activePin}`);
          const playerRef = sdk.ref(db, `lobbies/${activePin}/players/${uid}`);
          const updateData = {
            progress: Math.max(0, Math.min(100, Number(msg.progress) || 0)),
            wpm: Math.max(0, Math.round(Number(msg.wpm) || 0)),
            accuracy: Math.max(0, Math.min(100, Math.round(Number(msg.accuracy) || 0))),
            nitro: Boolean(msg.nitro)
          };

          if (msg.finished) {
            const snap = await sdk.get(roomRef);
            const raw = snap.val();
            const players = raw?.players || {};
            const me = players[uid];
            if (me && !me.finished) {
              const finishedCount = Object.values(players).filter((p) => p.finished).length;
              updateData.finished = true;
              updateData.progress = 100;
              updateData.nitro = false;
              updateData.finishTimeMs = Date.now() - (raw.startedAt || raceStartedAtClient);
              updateData.rank = finishedCount + 1;
            }
          }

          await sdk.update(playerRef, updateData);
          break;
        }

        case "fetch_leaderboard":
          await fetchLeaderboard(msg.difficulty);
          break;

        case "submit_leaderboard":
          await submitLeaderboardScore(msg);
          break;
      }
    } catch (err) {
      emit({ type: "error", message: formatFirebaseError(err) });
    }
  }

  function pinOrActive(pin) {
    return pin || activePin;
  }

  function connect(callbacks = {}) {
    handlers = { ...handlers, ...callbacks };
    if (window.location.protocol === "file:") {
      if (handlers.onUnavailable) {
        handlers.onUnavailable(
          "Open via Firebase Hosting or http://localhost:3000 to connect to Firebase."
        );
      }
      return false;
    }
    ensureInitialized();
    return true;
  }

  function send(payload) {
    handleAction(payload);
    return true;
  }

  function isConnected() {
    return Boolean(uid && db);
  }

  window.TypingRacerNetwork = {
    connect,
    send,
    isConnected
  };
})();
