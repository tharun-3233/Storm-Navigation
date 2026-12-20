(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const context = canvas.getContext("2d");
  const headingValue = document.getElementById("headingValue");
  const windValue = document.getElementById("windValue");
  const visibilityValue = document.getElementById("visibilityValue");
  const statusText = document.getElementById("statusText");
  const timerLabel = document.getElementById("timerLabel"); const timerValue = document.getElementById("timerValue"); const timerCard = document.querySelector(".timer-card");
  const levelValue = document.getElementById("levelValue"); const playerStatus = document.getElementById("playerStatus"); const weatherValue = document.getElementById("weatherValue"); const navigationValue = document.getElementById("navigationValue"); const scoreValue = document.getElementById("scoreValue"); const pauseButton = document.getElementById("pauseButton");
  const muteButton = document.getElementById("muteButton"); const volumeControl = document.getElementById("volumeControl");
  const audio = { context: null, master: null, muted: false, volume: .35, interacted: false };
  const positionValue = document.getElementById("positionValue"); const shelterValue = document.getElementById("shelterValue"); const shelterArrow = document.getElementById("shelterArrow"); const routeList = document.getElementById("routeList"); const routeWeather = document.getElementById("routeWeather");
  const menuScreen = document.getElementById("menuScreen");
  const panel = document.getElementById("panel");
  const panelTitle = document.getElementById("panelTitle");
  const panelBody = document.getElementById("panelBody");
  const lessonHint = document.getElementById("lessonHint");

  const input = new Set();
  const state = { width: 0, height: 0, elapsed: 0, wind: 24, visibility: 72, gameState: "mainMenu", inGame: false, paused: false, outcome: "active", tutorialCompleted: false, tutorialStep: 0, tutorialMovement: new Set(), tutorialSafeRoute: false, level: 1, timeElapsed: 0, timeRemaining: 0, score: 0, geometryClock: 0, geometryPhase: 0, lightning: 0, soundClock: 0, rain: [],
    player: { x: 0, y: 0, width: 34, height: 48, movementSpeed: 150, currentAnimation: "idle", direction: "south", animationTime: 0, frame: 0, vx: 0, vy: 0, collision: { left: 8, right: 8, top: 7, bottom: 4 }, collisionState: "clear" }, environment: { roads: [], water: [], buildings: [], trees: [], rocks: [], safeZones: [], start: { x: .14, y: .82 } }, walls: [], obstacles: [], shelters: [], stormZones: [], selectedRoute: 0, routes: [{ name: "Beacon Ridge", bearing: 42, target: [0.82, 0.18] }, { name: "North Haven", bearing: 8, target: [0.18, 0.12] }, { name: "Cove Passage", bearing: 132, target: [0.74, 0.82] }], waves: [] };

  function initialize() {
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", event => { const key = event.key.toLowerCase(); if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", "p"].includes(key)) event.preventDefault(); if (key === "p" && state.inGame) togglePauseMenu(); if (!state.inGame && ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) state.tutorialMovement.add(key); input.add(key); });
    window.addEventListener("keyup", event => { input.delete(event.key.toLowerCase()); });
    document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => handleAction(button.dataset.action)));
    panelBody.addEventListener("click", event => { const action = event.target.closest("[data-action]")?.dataset.action; if (action) { playTone(330, .06, "sine"); handleAction(action); } });
    pauseButton.addEventListener("click", () => { if (state.inGame) togglePauseMenu(); });
    muteButton.addEventListener("click", () => { audio.muted = !audio.muted; muteButton.classList.toggle("muted", audio.muted); muteButton.textContent = audio.muted ? "×" : "♫"; playTone(220, .08, "sine"); });
    volumeControl.addEventListener("input", event => { audio.volume = Number(event.target.value); if (audio.master) audio.master.gain.value = audio.volume; });
    document.addEventListener("pointerdown", () => { audio.interacted = true; ensureAudio(); }, { once: true });
    routeList.addEventListener("click", event => { const route = event.target.closest(".route-item"); if (route && !route.disabled) state.selectedRoute = Number(route.dataset.route); });
    resizeCanvas();
    state.environment.roads = [{ x: .08, y: .46, width: .84, height: .10 }, { x: .48, y: .18, width: .08, height: .68 }, { x: .18, y: .76, width: .38, height: .08 }];
    state.environment.water = [{ x: .71, y: .67, width: .24, height: .25 }, { x: .01, y: .04, width: .18, height: .20 }];
    state.environment.buildings = [{ x: .09, y: .20, width: 78, height: 58 }, { x: .23, y: .20, width: 66, height: 52 }, { x: .72, y: .20, width: 78, height: 58 }];
    state.environment.trees = [{ x: .08, y: .68, r: 18 }, { x: .15, y: .62, r: 15 }, { x: .29, y: .70, r: 17 }, { x: .59, y: .72, r: 16 }, { x: .63, y: .79, r: 19 }, { x: .57, y: .26, r: 17 }];
    state.environment.rocks = [{ x: .36, y: .30, width: 34, height: 26 }, { x: .38, y: .68, width: 40, height: 24 }, { x: .84, y: .50, width: 36, height: 27 }];
    state.environment.safeZones = [{ x: .04, y: .72, width: .20, height: .20 }, { x: .76, y: .08, width: .18, height: .16 }];
    state.player.x = state.width * state.environment.start.x; state.player.y = state.height * state.environment.start.y;
    state.walls = [{ x: 0, y: 0, width: 1, height: 1, type: "wall" }];
    state.obstacles = [{ x: .18, y: .26, width: 100, height: 24 }, { x: .66, y: .62, width: 126, height: 26 }, { x: .42, y: .78, width: 76, height: 20 }];
    state.shelters = [{ x: .82, y: .12, width: 64, height: 48, type: "shelter" }];
    state.stormZones = [{ x: .32, y: .08, width: 150, height: 74, type: "storm" }, { x: .30, y: .66, width: 138, height: 92, type: "storm" }];
    for (let i = 0; i < 24; i += 1) state.waves.push({ x: Math.random(), y: Math.random(), length: 30 + Math.random() * 80, speed: .3 + Math.random() * .7, opacity: .08 + Math.random() * .18 });
    for (let i = 0; i < 90; i += 1) state.rain.push({ x: Math.random(), y: Math.random(), speed: .35 + Math.random() * .65, length: 8 + Math.random() * 12 });
    updateNavigation();
    requestAnimationFrame(gameLoop);
  }

  function ensureAudio() { if (!audio.interacted || audio.context) return; try { audio.context = new (window.AudioContext || window.webkitAudioContext)(); audio.master = audio.context.createGain(); audio.master.gain.value = audio.volume; audio.master.connect(audio.context.destination); } catch (error) { audio.context = null; } }
  function playTone(frequency, duration = .12, type = "sine") { ensureAudio(); if (!audio.context || audio.muted) return; const oscillator = audio.context.createOscillator(); const gain = audio.context.createGain(); oscillator.type = type; oscillator.frequency.value = frequency; gain.gain.setValueAtTime(.001, audio.context.currentTime); gain.gain.exponentialRampToValueAtTime(.12, audio.context.currentTime + .01); gain.gain.exponentialRampToValueAtTime(.001, audio.context.currentTime + duration); oscillator.connect(gain); gain.connect(audio.master); oscillator.start(); oscillator.stop(audio.context.currentTime + duration); }

  function handleAction(action) {
    if (action === "play" || action === "replay") { if (action === "play" && !state.tutorialCompleted) beginTutorial(); else { setGameState("playing"); startLevel(action === "replay" ? state.level : 1); } return; }
    if (action === "mainMenu") { state.inGame = false; state.paused = false; setGameState("mainMenu"); menuScreen.hidden = false; panel.hidden = true; statusText.textContent = "Systems nominal"; return; }
    if (action === "nextLevel") { startLevel(Math.min(2, state.level + 1)); return; }
    if (action === "tutorial" || action === "beginTutorial") { beginTutorial(); return; }
    if (action === "skipTutorial") { state.tutorialCompleted = true; menuScreen.hidden = false; panel.hidden = true; return; }
    if (action === "tutorialBack") { state.tutorialStep = Math.max(0, state.tutorialStep - 1); renderTutorialStep(); return; }
    if (action === "safeRoute") { state.tutorialSafeRoute = true; renderTutorialStep(); return; }
    if (action === "tutorialNext") { if (state.tutorialStep === 3 && !["w", "a", "s", "d"].some(key => state.tutorialMovement.has(key))) return; if (state.tutorialStep === 4 && !["arrowup", "arrowdown", "arrowleft", "arrowright"].some(key => state.tutorialMovement.has(key))) return; if (state.tutorialStep === 6 && !state.tutorialSafeRoute) return; state.tutorialStep += 1; if (state.tutorialStep >= 14) renderTutorialComplete(); else renderTutorialStep(); return; }
    if (action === "startAfterTutorial") { state.tutorialCompleted = true; startLevel(1); return; }
    if (action === "restart") { startLevel(state.level); return; }
    if (action === "resume") { togglePauseMenu(); return; }
    if (action === "exit" || action === "back") { state.inGame = false; state.paused = false; setGameState("mainMenu"); menuScreen.hidden = false; panel.hidden = true; statusText.textContent = "Systems nominal"; return; }
    if (action === "level2") { setGameState("playing"); startLevel(2); return; }
    const content = { rules: ["Rules & regulations", "<ol><li>Reach the designated shelter safely.</li><li>Use the helm controls to navigate.</li><li>Weather changes which routes are open.</li><li>Blocked routes and storm zones cannot be entered.</li><li>Follow the active level objective.</li><li>Level 1 teaches navigation; Level 2 adds shifting geometry and a countdown.</li><li>Safe shelter arrival is victory. Failing the objective is defeat.</li></ol>"], tutorial: ["Tutorial", "Use <strong>W A S D</strong> or the arrow keys to steer your vessel. Maintain momentum, read route states, and find a clear passage through the storm."], settings: ["Settings", "<p>Audio <strong>ON</strong></p><p>Screen shake <strong>STANDARD</strong></p><p>High contrast <strong>OFF</strong></p>"], levels: ["Level select", '<div class="level-grid"><button class="level-card active" data-action="play">01<br>FIRST LIGHT</button><button class="level-card" data-action="level2">02<br>SHIFTING TIDE</button><div class="level-card">03<br>EYE OF THE STORM</div></div>'] }[action];
    if (content) { if (action === "levels") setGameState("levelSelection"); panelTitle.textContent = content[0]; panelBody.innerHTML = `<p>${content[1]}</p>`; menuScreen.hidden = true; panel.hidden = false; }
  }

  const tutorialSteps = ["Welcome to Storm Navigation.", "Your objective is to reach the designated shelter safely.", "Your navigator has a precise collision boundary and directional animation.", "Practice W, A, S, D movement.", "Practice arrow-key movement.", "The HUD shows status, weather, routes, timer, score, and shelter bearing.", "Identify a safe route: OPEN routes are teal; blocked routes are red.", "Blocked routes cannot be entered and must never be used as shortcuts.", "Changing wind and visibility update accessible routes.", "Storm zones are dangerous and cannot be entered.", "Follow the shelter bearing to the illuminated shelter.", "Reach shelter safely to win and earn navigation points.", "Failing the countdown or objective means defeat.", "Level 2 adds shifting geometry and a 75-second countdown."];
  function setGameState(nextState) { const valid = ["mainMenu", "tutorial", "levelSelection", "playing", "paused", "levelCompleted", "gameWon", "gameLost"]; if (valid.includes(nextState)) state.gameState = nextState; }
  function beginTutorial() { state.inGame = false; setGameState("tutorial"); state.tutorialStep = 0; state.tutorialMovement.clear(); state.tutorialSafeRoute = false; menuScreen.hidden = true; panel.hidden = false; renderTutorialStep(); }
  function renderTutorialStep() { const step = state.tutorialStep; panelTitle.textContent = `Tutorial · ${step + 1}/14`; const practice = step === 3 ? '<div class="tutorial-demo"><b>W</b> <b>A</b> <b>S</b> <b>D</b></div>' : step === 4 ? '<div class="tutorial-demo">↑ ↓ ← →</div>' : step === 6 ? '<div class="tutorial-demo"><button class="menu-button primary" data-action="safeRoute">BEACON RIDGE · OPEN</button><button class="menu-button">DEEP WATER · BLOCKED</button></div>' : ""; panelBody.innerHTML = `<p>${tutorialSteps[step]}</p>${practice}<div class="tutorial-actions"><button class="menu-button" data-action="tutorialBack">Back</button><button class="menu-button primary" data-action="tutorialNext">${step === 13 ? "Finish" : "Next"} <span>→</span></button><button class="back-button" data-action="skipTutorial">Skip tutorial</button></div>`; }
  function renderTutorialComplete() { state.tutorialCompleted = true; panelTitle.textContent = "Tutorial complete"; panelBody.innerHTML = '<p class="completion-mark">✓</p><p><strong>You are ready for Level 1.</strong></p><button class="menu-button primary" data-action="startAfterTutorial">Start Level 1 <span>→</span></button>'; }

  function togglePauseMenu() { state.paused = !state.paused; pauseButton.classList.toggle("paused", state.paused); pauseButton.textContent = state.paused ? "▶" : "Ⅱ"; if (state.paused) { panelTitle.textContent = "Voyage paused"; panelBody.innerHTML = '<p><strong>Navigation is paused.</strong></p><p>Your timer, weather, geometry, and score are frozen.</p><button class="menu-button primary" data-action="resume">Resume voyage <span>▶</span></button><button class="menu-button" data-action="restart">Restart level <span>↻</span></button><button class="back-button" data-action="exit">Exit to title</button>'; menuScreen.hidden = true; panel.hidden = false; } else { panel.hidden = true; } statusText.textContent = state.paused ? "Game paused" : "Voyage in progress"; updateHud(); }

  function startLevel(level) { state.level = level; state.inGame = true; state.paused = false; state.outcome = "active"; state.timeElapsed = 0; state.timeRemaining = level === 2 ? 75 : 0; state.geometryClock = 0; state.geometryPhase = 0; state.player.x = state.width * state.environment.start.x; state.player.y = state.height * state.environment.start.y; timerLabel.textContent = level === 2 ? "COUNTDOWN" : "ELAPSED"; timerCard.classList.remove("warning"); updateTimerDisplay(); menuScreen.hidden = true; panel.hidden = true; lessonHint.classList.remove("warning"); lessonHint.textContent = level === 2 ? "LEVEL 2 · 01:15 · Geometry shift in 10 seconds" : "LEVEL 1 · Follow an OPEN route to the illuminated shelter"; statusText.textContent = level === 2 ? "Medium route active" : "Voyage in progress"; }
  function updateHud() { levelValue.textContent = String(state.level).padStart(2, "0"); playerStatus.textContent = state.paused ? "PAUSED" : state.inGame ? "NAVIGATING" : state.outcome === "won" ? "SHELTERED" : "READY"; weatherValue.textContent = state.wind >= 28 ? "STORM" : state.wind >= 24 ? "WINDY" : "CALM"; navigationValue.textContent = (state.routeStates[state.selectedRoute]?.state || "open").toUpperCase(); scoreValue.textContent = String(Math.max(0, Math.floor(state.score))).padStart(4, "0"); }
  function formatTime(seconds) { const safeSeconds = Math.max(0, Math.floor(seconds)); return `${String(Math.floor(safeSeconds / 60)).padStart(2, "0")}:${String(safeSeconds % 60).padStart(2, "0")}`; }
  function updateTimerDisplay() { const value = state.level === 2 ? state.timeRemaining : state.timeElapsed; timerValue.textContent = formatTime(value); timerCard.classList.toggle("warning", state.level === 2 && state.timeRemaining <= 15); }
  function loseLevel() { state.inGame = false; state.paused = false; state.outcome = "lost"; state.timeRemaining = 0; updateTimerDisplay(); panelTitle.textContent = "Storm front arrived"; panelBody.innerHTML = '<p class="completion-mark">!</p><p><strong>VOYAGE LOST</strong></p><p>The countdown ended before shelter was reached. Review the open routes and try again.</p><button class="menu-button primary" data-action="replay">Retry level <span>↻</span></button>'; menuScreen.hidden = true; panel.hidden = false; statusText.textContent = "Countdown ended"; lessonHint.textContent = "LEVEL 2 · Voyage lost"; }

  function completeLevel() { const levelName = state.level === 2 ? "LEVEL 2 COMPLETE" : "LEVEL 1 COMPLETE"; state.inGame = false; panelTitle.textContent = "Shelter reached"; panelBody.innerHTML = `<p class="completion-mark">✓</p><p><strong>${levelName}</strong></p><p>${state.level === 2 ? "You mastered shifting geometry, route warnings, and the shelter countdown." : "You learned the essentials: move with the helm, read route states, and adapt when the weather shifts."}</p><button class="menu-button primary" data-action="replay">Replay level <span>↻</span></button>`; menuScreen.hidden = true; panel.hidden = false; statusText.textContent = "Shelter secured"; lessonHint.textContent = `${levelName} · Shelter secured`; }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(bounds.width * ratio));
    canvas.height = Math.max(1, Math.floor(bounds.height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    state.width = bounds.width; state.height = bounds.height;
    if (!state.player.x) { state.player.x = state.width / 2; state.player.y = state.height / 2; }
  }

  function update(delta) {
    state.elapsed += delta; if (Math.floor(state.elapsed) % 12 === 0 && state.elapsed % 12 < delta) { state.lightning = .45; playTone(58, .3, "sawtooth"); }
    state.lightning = Math.max(0, state.lightning - delta); state.rain.forEach(drop => { drop.y = (drop.y + drop.speed * delta) % 1; });
    if (state.paused || !state.inGame) { updateTimerDisplay(); return; }
    state.timeElapsed += delta;
    state.soundClock += delta; if (state.soundClock > .3 && (state.player.vx || state.player.vy)) { playTone(95, .04, "triangle"); state.soundClock = 0; }
    if (state.inGame && state.level === 2) { state.timeRemaining = Math.max(0, state.timeRemaining - delta); state.geometryClock += delta; const untilShift = 10 - (state.geometryClock % 10); lessonHint.textContent = `LEVEL 2 · ${Math.ceil(state.timeRemaining).toString().padStart(2, "0")}s · ${untilShift <= 3 ? "GEOMETRY SHIFT IN " + Math.ceil(untilShift) + "s" : "Routes are changing with the tide"}`; lessonHint.classList.toggle("warning", untilShift <= 3); if (state.geometryClock >= 10) shiftGeometry(); if (state.timeRemaining <= 0) loseLevel(); }
    updateTimerDisplay();
    updateHud(); const left = input.has("a") || input.has("arrowleft"); const right = input.has("d") || input.has("arrowright");
    const forward = input.has("w") || input.has("arrowup"); const reverse = input.has("s") || input.has("arrowdown");
    if (!state.inGame) return;
    let directionX = right - left; let directionY = reverse - forward; const magnitude = Math.hypot(directionX, directionY) || 1;
    directionX /= magnitude; directionY /= magnitude;
    const moving = Boolean(right || left || forward || reverse); const running = input.has("shift");
    const movementScale = running ? 1.65 : 1; state.player.vx = directionX * state.player.movementSpeed * movementScale; state.player.vy = directionY * state.player.movementSpeed * movementScale;
    if (moving) { if (Math.abs(state.player.vx) > Math.abs(state.player.vy)) state.player.direction = state.player.vx > 0 ? "east" : "west"; else state.player.direction = state.player.vy > 0 ? "south" : "north"; }
    state.player.currentAnimation = moving ? (running ? "run" : "walk") : "idle";
    state.player.animationTime += delta * (running ? 12 : moving ? 8 : 3);
    state.player.frame = Math.floor(state.player.animationTime) % (state.player.currentAnimation === "idle" ? 2 : 4);
    moveWithCollision(state.player.vx * delta, state.player.vy * delta);
    state.wind = Math.round(24 + Math.sin(state.elapsed * .35) * 5); state.visibility = Math.round(72 + Math.sin(state.elapsed * .2) * 8);
    const headings = { north: 0, east: 90, south: 180, west: 270 }; headingValue.textContent = `${String(headings[state.player.direction]).padStart(3, "0")}°`;
    windValue.textContent = `${state.wind} kn`; visibilityValue.textContent = `${state.visibility}%`;
    statusText.textContent = state.player.collisionState === "storm" ? "Storm zone — visibility reduced" : state.player.currentAnimation === "run" ? "Full speed ahead" : "Systems nominal";
    updateNavigation();
  }

  function shiftGeometry() { state.geometryClock = 0; state.geometryPhase += 1; const shifts = [[{ x: .34, y: .36, width: 48, height: 26 }, { x: .56, y: .54, width: 54, height: 24 }], [{ x: .27, y: .58, width: 52, height: 24 }, { x: .62, y: .30, width: 48, height: 26 }]]; const next = shifts[state.geometryPhase % shifts.length]; const safe = next.every(item => !overlaps(playerBounds(), { left: item.x * state.width, right: item.x * state.width + item.width, top: item.y * state.height, bottom: item.y * state.height + item.height })); if (safe) { state.obstacles = next; } updateNavigation(); }

  function routeIsSafe(route) { const targetX = route.target[0] * state.width; const targetY = route.target[1] * state.height; const blockedByWeather = state.wind >= 28 && route.bearing > 25 || state.visibility < 68 && route.bearing < 20; const blockedByObstacle = state.obstacles.some(obstacle => { const bounds = obstacleBounds(obstacle); const t = Math.max(0, Math.min(1, ((bounds.left - state.player.x) * (targetX - state.player.x) + (bounds.top - state.player.y) * (targetY - state.player.y)) / ((targetX - state.player.x) ** 2 + (targetY - state.player.y) ** 2 || 1))); const closeX = state.player.x + t * (targetX - state.player.x); const closeY = state.player.y + t * (targetY - state.player.y); return closeX > bounds.left - 18 && closeX < bounds.right + 18 && closeY > bounds.top - 18 && closeY < bounds.bottom + 18; }); return !blockedByWeather && !blockedByObstacle; }
  function updateNavigation() { const x = (state.player.x / state.width * 100).toFixed(1); const y = (state.player.y / state.height * 100).toFixed(1); positionValue.textContent = `${y}% N · ${x}% E`; const route = state.routes[state.selectedRoute]; const safe = routeIsSafe(route); shelterValue.textContent = `${route.name.toUpperCase()} · ${String(route.bearing).padStart(3, "0")}°`; shelterArrow.textContent = route.bearing < 45 ? "↑" : route.bearing < 110 ? "↗" : "↘"; routeWeather.textContent = state.wind >= 28 ? "WIND ADVISORY" : "CLEARING"; routeList.innerHTML = state.routes.map((item, index) => { const itemSafe = routeIsSafe(item); return `<button class="route-item ${index === state.selectedRoute ? "selected" : ""} ${itemSafe ? "" : "blocked"}" data-route="${index}" ${itemSafe ? "" : "disabled"}><i class="route-light"></i><span class="route-name">${item.name}</span><span class="route-status">${itemSafe ? "OPEN" : "BLOCKED"}</span></button>`; }).join(""); if (!safe) { const firstSafe = state.routes.findIndex(routeItem => routeIsSafe(routeItem)); if (firstSafe >= 0 && firstSafe !== state.selectedRoute) state.selectedRoute = firstSafe; } }

  function playerBounds(x = state.player.x, y = state.player.y) { const p = state.player; return { left: x - p.width / 2 + p.collision.left, right: x + p.width / 2 - p.collision.right, top: y - p.height / 2 + p.collision.top, bottom: y + p.height / 2 - p.collision.bottom }; }

  // Central route-state manager: one emergency route always remains available.
  function routeIsSafe(route) { const tx = route.target[0] * state.width; const ty = route.target[1] * state.height; const weatherBlocked = (state.wind >= 28 && route.bearing > 25) || (state.visibility < 68 && route.bearing < 20); const blocked = solidColliders().some(collider => { const t = Math.max(0, Math.min(1, ((collider.left - state.player.x) * (tx - state.player.x) + (collider.top - state.player.y) * (ty - state.player.y)) / ((tx - state.player.x) ** 2 + (ty - state.player.y) ** 2 || 1))); const x = state.player.x + t * (tx - state.player.x); const y = state.player.y + t * (ty - state.player.y); return x > collider.left - 18 && x < collider.right + 18 && y > collider.top - 18 && y < collider.bottom + 18; }); return !weatherBlocked && !blocked; }
  function updateNavigation() { const states = state.routes.map(route => ({ ...route, state: routeIsSafe(route) ? "open" : "blocked" })); if (!states.some(route => route.state === "open")) states[states.reduce((best, route, index) => route.bearing < best.bearing ? { bearing: route.bearing, index } : best, { bearing: Infinity, index: 0 }).index].state = "open"; state.routeStates = states; if (states[state.selectedRoute].state === "blocked") state.selectedRoute = states.findIndex(route => route.state === "open"); const x = (state.player.x / state.width * 100).toFixed(1); const y = (state.player.y / state.height * 100).toFixed(1); positionValue.textContent = `${y}% N · ${x}% E`; const route = states[state.selectedRoute]; shelterValue.textContent = `${route.name.toUpperCase()} · ${String(route.bearing).padStart(3, "0")}°`; shelterArrow.textContent = route.bearing < 45 ? "↑" : route.bearing < 110 ? "↗" : "↘"; routeWeather.textContent = state.wind >= 28 ? "WIND ADVISORY" : "CLEARING"; routeList.innerHTML = states.map((item, index) => { const open = item.state === "open"; return `<button class="route-item ${index === state.selectedRoute ? "selected" : ""} ${open ? "" : "blocked"}" data-route="${index}" ${open ? "" : "disabled"}><i class="route-light"></i><span class="route-name">${item.name}</span><span class="route-status">${open ? "OPEN" : "BLOCKED"}</span></button>`; }).join(""); }
  function obstacleBounds(obstacle) { return { left: obstacle.x * state.width, right: obstacle.x * state.width + obstacle.width, top: obstacle.y * state.height, bottom: obstacle.y * state.height + obstacle.height }; }
  function overlaps(first, second) { return first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top; }
  function environmentColliders() { return [...state.environment.buildings, ...state.environment.rocks].map(item => ({ left: item.x * state.width, right: item.x * state.width + item.width, top: item.y * state.height, bottom: item.y * state.height + item.height })); }
  function solidColliders() { const weatherBarriers = state.stormZones.filter(zone => !overlaps(playerBounds(), obstacleBounds(zone))); return [...state.walls, ...state.obstacles, ...weatherBarriers].map(obstacleBounds).concat(environmentColliders()); }
  function moveWithCollision(dx, dy) {
    const p = state.player; const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)); const stepX = dx / steps; const stepY = dy / steps; let hit = false;
    for (let step = 0; step < steps; step += 1) {
      const nextX = Math.max(p.width / 2 - p.collision.left, Math.min(state.width - p.width / 2 + p.collision.right, p.x + stepX));
      if (!solidColliders().some(collider => overlaps(playerBounds(nextX, p.y), collider))) p.x = nextX; else hit = true;
      const nextY = Math.max(p.height / 2 - p.collision.top, Math.min(state.height - p.height / 2 + p.collision.bottom, p.y + stepY));
      if (!solidColliders().some(collider => overlaps(playerBounds(p.x, nextY), collider))) p.y = nextY; else hit = true;
    }
    const inStorm = state.stormZones.some(zone => overlaps(playerBounds(), obstacleBounds(zone))); p.collisionState = inStorm ? "storm" : hit ? "solid" : "clear";
    if (state.inGame && state.shelters.some(shelter => overlaps(playerBounds(), obstacleBounds(shelter)))) { state.score = state.level === 2 ? 500 + Math.floor(state.timeRemaining) * 10 : 300 + Math.max(0, 180 - Math.floor(state.timeElapsed)) * 2; completeLevel(); }
  }

  function render() {
    const { width, height } = state; context.clearRect(0, 0, width, height);
    const gradient = context.createLinearGradient(0, 0, 0, height); gradient.addColorStop(0, "#193d4a"); gradient.addColorStop(1, "#081b27"); context.fillStyle = gradient; context.fillRect(0, 0, width, height); drawEnvironment(); drawAtmosphere();
    context.strokeStyle = "#a7e8e51f"; context.lineWidth = 1;
    state.waves.forEach(wave => { const x = (wave.x * width + state.elapsed * wave.speed * 18) % (width + wave.length) - wave.length; const y = wave.y * height; context.globalAlpha = wave.opacity; context.beginPath(); context.moveTo(x, y); context.quadraticCurveTo(x + wave.length / 2, y - 4, x + wave.length, y); context.stroke(); }); context.globalAlpha = 1;
    state.stormZones.forEach(zone => { const bounds = obstacleBounds(zone); context.fillStyle = "#7b536033"; context.strokeStyle = "#d8909d55"; context.setLineDash([6, 5]); context.beginPath(); context.roundRect(bounds.left, bounds.top, zone.width, zone.height, 12); context.fill(); context.stroke(); context.setLineDash([]); });
    state.obstacles.forEach(obstacle => { const bounds = obstacleBounds(obstacle); context.fillStyle = "#07161ccc"; context.strokeStyle = "#75c8c044"; context.beginPath(); context.roundRect(bounds.left, bounds.top, obstacle.width, obstacle.height, 8); context.fill(); context.stroke(); context.fillStyle = "#b9eee31c"; context.fillRect(bounds.left + 12, bounds.top + 5, obstacle.width - 24, 2); });
    state.shelters.forEach(shelter => { const bounds = obstacleBounds(shelter); context.fillStyle = "#c9a96b"; context.strokeStyle = "#ffe8a9"; context.beginPath(); context.roundRect(bounds.left, bounds.top, shelter.width, shelter.height, 5); context.fill(); context.stroke(); context.fillStyle = "#15323b"; context.fillRect(bounds.left + 13, bounds.top + 18, shelter.width - 26, 30); });
    drawCharacter();
  }

  function drawAtmosphere() { const { width, height } = state; context.strokeStyle = "#bfe9f044"; context.lineWidth = 1; state.rain.forEach(drop => { const x = drop.x * width; const y = drop.y * height; context.beginPath(); context.moveTo(x, y); context.lineTo(x - 5, y + drop.length); context.stroke(); }); if (state.lightning > 0) { context.fillStyle = `rgba(220, 248, 255, ${state.lightning * .16})`; context.fillRect(0, 0, width, height); } }

  function drawEnvironment() {
    const { width, height } = state; const rect = item => ({ x: item.x * width, y: item.y * height, width: item.width < 1 ? item.width * width : item.width, height: item.height < 1 ? item.height * height : item.height });
    state.environment.water.forEach(area => { const box = rect(area); context.fillStyle = "#0b4054"; context.strokeStyle = "#65c9d044"; context.beginPath(); context.roundRect(box.x, box.y, box.width, box.height, 18); context.fill(); context.stroke(); for (let y = box.y + 14; y < box.y + box.height; y += 20) { context.strokeStyle = "#73d5df35"; context.beginPath(); context.moveTo(box.x + 12, y); context.quadraticCurveTo(box.x + 34, y - 4, box.x + 56, y); context.stroke(); } });
    state.environment.safeZones.forEach(area => { const box = rect(area); context.fillStyle = "#6ad4a415"; context.strokeStyle = "#6ce0d166"; context.setLineDash([5, 5]); context.strokeRect(box.x, box.y, box.width, box.height); context.setLineDash([]); });
    state.environment.roads.forEach(road => { const box = rect(road); context.fillStyle = "#8d8068"; context.fillRect(box.x, box.y, box.width, box.height); context.strokeStyle = "#cfc09a44"; context.setLineDash([12, 9]); context.beginPath(); context.moveTo(box.x, box.y + box.height / 2); context.lineTo(box.x + box.width, box.y + box.height / 2); context.stroke(); context.setLineDash([]); });
    state.environment.buildings.forEach(building => { const box = rect(building); context.fillStyle = "#493d45"; context.strokeStyle = "#dbb7a366"; context.beginPath(); context.roundRect(box.x, box.y, box.width, box.height, 5); context.fill(); context.stroke(); context.fillStyle = "#75615d"; context.beginPath(); context.moveTo(box.x - 5, box.y + 5); context.lineTo(box.x + box.width / 2, box.y - 13); context.lineTo(box.x + box.width + 5, box.y + 5); context.closePath(); context.fill(); context.fillStyle = "#eac979"; context.fillRect(box.x + box.width / 2 - 7, box.y + box.height - 19, 14, 19); });
    state.environment.trees.forEach(tree => { const x = tree.x * width; const y = tree.y * height; context.fillStyle = "#4b3429"; context.fillRect(x - 4, y + 6, 8, 16); context.fillStyle = "#183e3c"; context.strokeStyle = "#70c4a055"; context.beginPath(); context.arc(x, y, tree.r, 0, Math.PI * 2); context.fill(); context.stroke(); context.fillStyle = "#2d7061"; context.beginPath(); context.arc(x - 6, y - 7, tree.r * .55, 0, Math.PI * 2); context.fill(); });
    state.environment.rocks.forEach(rock => { const box = rect(rock); context.fillStyle = "#455860"; context.strokeStyle = "#a6c2bd66"; context.beginPath(); context.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, box.height / 2, -.2, 0, Math.PI * 2); context.fill(); context.stroke(); });
    context.fillStyle = "#6ce0d1"; context.strokeStyle = "#dffef7"; context.lineWidth = 2; context.beginPath(); context.arc(state.player.x, state.player.y + 30, 5 + Math.sin(state.elapsed * 3) * 2, 0, Math.PI * 2); context.stroke(); context.lineWidth = 1;
  }

  function drawCharacter() {
    const player = state.player; const bob = player.currentAnimation === "idle" ? Math.sin(state.elapsed * 3) * 1.5 : Math.sin(player.animationTime * 1.5) * 2; const stride = player.currentAnimation === "idle" ? 0 : Math.sin(player.animationTime) * (player.currentAnimation === "run" ? 5 : 3);
    context.save(); context.translate(player.x, player.y + bob); context.fillStyle = "#04101899"; context.beginPath(); context.ellipse(0, player.height / 2 - 1, 19, 7, 0, 0, Math.PI * 2); context.fill();
    context.translate(0, -4); if (player.direction === "west") context.scale(-1, 1);
    context.fillStyle = "#152c38"; context.beginPath(); context.roundRect(-11, 4 + stride / 2, 9, 19, 4); context.roundRect(2, 4 - stride / 2, 9, 19, 4); context.fill();
    context.fillStyle = "#f0a477"; context.beginPath(); context.arc(0, -13, 10, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#e6c56b"; context.beginPath(); context.arc(0, -17, 11, Math.PI, Math.PI * 2); context.lineTo(11, -13); context.lineTo(-11, -13); context.closePath(); context.fill();
    context.fillStyle = "#2d7180"; context.beginPath(); context.roundRect(-14, -3, 28, 22, 8); context.fill();
    context.fillStyle = "#f0a477"; context.beginPath(); context.arc(-15, 5 + stride, 4, 0, Math.PI * 2); context.arc(15, 5 - stride, 4, 0, Math.PI * 2); context.fill();
    context.strokeStyle = "#d5fff2"; context.lineWidth = 2; context.beginPath(); context.moveTo(-8, 2); context.lineTo(8, 2); context.stroke(); context.restore();
  }

  function gameLoop(timestamp) { const delta = Math.min((timestamp - state.lastTime) / 1000 || 0, .05); state.lastTime = timestamp; update(delta); render(); requestAnimationFrame(gameLoop); }
  initialize();
})();
