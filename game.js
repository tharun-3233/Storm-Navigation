(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const context = canvas.getContext("2d");
  const headingValue = document.getElementById("headingValue");
  const windValue = document.getElementById("windValue");
  const visibilityValue = document.getElementById("visibilityValue");
  const statusText = document.getElementById("statusText");
  const menuScreen = document.getElementById("menuScreen");
  const panel = document.getElementById("panel");
  const panelTitle = document.getElementById("panelTitle");
  const panelBody = document.getElementById("panelBody");

  const input = new Set();
  const state = { width: 0, height: 0, lastTime: 0, elapsed: 0, wind: 24, visibility: 72, inGame: false,
    player: { x: 0, y: 0, angle: 0, speed: 0 }, waves: [] };

  function initialize() {
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", event => { input.add(event.key.toLowerCase()); });
    window.addEventListener("keyup", event => { input.delete(event.key.toLowerCase()); });
    document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => handleAction(button.dataset.action)));
    resizeCanvas();
    for (let i = 0; i < 24; i += 1) state.waves.push({ x: Math.random(), y: Math.random(), length: 30 + Math.random() * 80, speed: .3 + Math.random() * .7, opacity: .08 + Math.random() * .18 });
    requestAnimationFrame(gameLoop);
  }

  function handleAction(action) {
    if (action === "play") { state.inGame = true; menuScreen.hidden = true; panel.hidden = true; statusText.textContent = "Voyage in progress"; return; }
    if (action === "exit" || action === "back") { state.inGame = false; menuScreen.hidden = false; panel.hidden = true; statusText.textContent = "Systems nominal"; return; }
    const content = { tutorial: ["Tutorial", "Use <strong>W A S D</strong> or the arrow keys to steer your vessel. Maintain momentum, read the wind, and find a clear passage through the storm."], settings: ["Settings", "<p>Audio <strong>ON</strong></p><p>Screen shake <strong>STANDARD</strong></p><p>High contrast <strong>OFF</strong></p>"], levels: ["Level select", '<div class="level-grid"><div class="level-card active">01<br>FIRST LIGHT</div><div class="level-card">02<br>DEEP WATER</div><div class="level-card">03<br>EYE OF THE STORM</div></div>'] }[action];
    if (content) { panelTitle.textContent = content[0]; panelBody.innerHTML = `<p>${content[1]}</p>`; menuScreen.hidden = true; panel.hidden = false; }
  }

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
    state.elapsed += delta;
    const left = input.has("a") || input.has("arrowleft"); const right = input.has("d") || input.has("arrowright");
    const forward = input.has("w") || input.has("arrowup"); const reverse = input.has("s") || input.has("arrowdown");
    if (!state.inGame) return;
    state.player.angle += (right - left) * 2.5 * delta;
    state.player.speed += (forward - reverse) * 95 * delta;
    state.player.speed *= Math.pow(.08, delta); state.player.speed = Math.max(-45, Math.min(120, state.player.speed));
    state.player.x = (state.player.x + Math.cos(state.player.angle) * state.player.speed * delta + state.width) % state.width;
    state.player.y = (state.player.y + Math.sin(state.player.angle) * state.player.speed * delta + state.height) % state.height;
    state.wind = Math.round(24 + Math.sin(state.elapsed * .35) * 5); state.visibility = Math.round(72 + Math.sin(state.elapsed * .2) * 8);
    headingValue.textContent = `${String(Math.round((state.player.angle * 180 / Math.PI + 360) % 360)).padStart(3, "0")}°`;
    windValue.textContent = `${state.wind} kn`; visibilityValue.textContent = `${state.visibility}%`;
    statusText.textContent = Math.abs(state.player.speed) > 80 ? "High wake detected" : "Systems nominal";
  }

  function render() {
    const { width, height } = state; context.clearRect(0, 0, width, height);
    const gradient = context.createLinearGradient(0, 0, 0, height); gradient.addColorStop(0, "#193d4a"); gradient.addColorStop(1, "#081b27"); context.fillStyle = gradient; context.fillRect(0, 0, width, height);
    context.strokeStyle = "#a7e8e51f"; context.lineWidth = 1;
    state.waves.forEach(wave => { const x = (wave.x * width + state.elapsed * wave.speed * 18) % (width + wave.length) - wave.length; const y = wave.y * height; context.globalAlpha = wave.opacity; context.beginPath(); context.moveTo(x, y); context.quadraticCurveTo(x + wave.length / 2, y - 4, x + wave.length, y); context.stroke(); }); context.globalAlpha = 1;
    context.save(); context.translate(state.player.x, state.player.y); context.rotate(state.player.angle); context.shadowColor = "#7cf4df"; context.shadowBlur = 18; context.fillStyle = "#d9fff3"; context.beginPath(); context.moveTo(20, 0); context.lineTo(-14, -9); context.lineTo(-10, 0); context.lineTo(-14, 9); context.closePath(); context.fill(); context.shadowBlur = 0; context.strokeStyle = "#317f82"; context.stroke(); context.restore();
  }

  function gameLoop(timestamp) { const delta = Math.min((timestamp - state.lastTime) / 1000 || 0, .05); state.lastTime = timestamp; update(delta); render(); requestAnimationFrame(gameLoop); }
  initialize();
})();
