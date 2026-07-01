const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hpEl = document.getElementById("hp");
const stressEl = document.getElementById("stress");
const scoreEl = document.getElementById("score");
const stageEl = document.getElementById("stage");
const modeEl = document.getElementById("mode");
const weaponEl = document.getElementById("weapon");
const bgmStateEl = document.getElementById("bgmState");
const dialogueEl = document.getElementById("dialogue");
const overlayEl = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");

const W = canvas.width;
const H = canvas.height;
const GRAVITY = 0.74;
const GROUND_Y = 610;
const keys = new Set();

const stageTemplates = [
  {
    name: "폐허가 된 민원실",
    length: 2400,
    musicRoot: 43.65,
    theme: { skyTop: "#171820", skyBottom: "#4a2f2c", haze: "rgba(255,122,89,0.08)", ground: "#26211f", ruins: "#4a3b37" },
    enemies: [
      { type: "walker", x: 520, hp: 2, dialogueGroup: "frontline" },
      { type: "shouter", x: 1020, hp: 3, dialogueGroup: "frontline" },
      { type: "charger", x: 1680, hp: 4, dialogueGroup: "frontline" },
    ],
  },
  {
    name: "폐허 방송가",
    length: 3200,
    musicRoot: 38.89,
    theme: { skyTop: "#0f1220", skyBottom: "#6a1d22", haze: "rgba(248,113,113,0.08)", ground: "#1b1b24", ruins: "#65505a" },
    enemies: [
      { type: "walker", x: 560, hp: 3, dialogueGroup: "broadcast" },
      { type: "shouter", x: 1320, hp: 3, dialogueGroup: "broadcast" },
      { type: "shouter", x: 2060, hp: 4, dialogueGroup: "broadcast" },
      { type: "charger", x: 2660, hp: 5, dialogueGroup: "broadcast" },
    ],
  },
  {
    name: "기록 보관소 도로",
    length: 3800,
    musicRoot: 46.25,
    theme: { skyTop: "#0a0d14", skyBottom: "#293241", haze: "rgba(148,163,184,0.08)", ground: "#171b21", ruins: "#55606e" },
    enemies: [
      { type: "walker", x: 700, hp: 3, dialogueGroup: "archive" },
      { type: "walker", x: 1180, hp: 3, dialogueGroup: "archive" },
      { type: "shouter", x: 1840, hp: 4, dialogueGroup: "archive" },
      { type: "charger", x: 2500, hp: 5, dialogueGroup: "archive" },
      { type: "boss", x: 3200, hp: 8, dialogueGroup: "archiveBoss" },
    ],
  },
  {
    name: "도청의 계단",
    length: 4400,
    musicRoot: 35.0,
    theme: { skyTop: "#0b0b10", skyBottom: "#28111a", haze: "rgba(251,113,133,0.08)", ground: "#161014", ruins: "#4f4149" },
    enemies: [
      { type: "walker", x: 640, hp: 4, dialogueGroup: "citadel" },
      { type: "shouter", x: 1380, hp: 4, dialogueGroup: "citadel" },
      { type: "charger", x: 2140, hp: 5, dialogueGroup: "citadel" },
      { type: "boss", x: 3060, hp: 10, dialogueGroup: "citadelBoss" },
    ],
  },
];

const dialogues = {
  frontline: ["시장 나오라 그래!", "담당자 당장 바꿔!", "왜 아직도 안 됐어?", "이 문제 오늘 안에 끝내!"],
  broadcast: ["지금 바로 답해!", "내가 몇 번이나 말했는지 알아?", "상위기관에 다 넣을 거야!", "누가 책임질 건데?"],
  archive: ["서류가 왜 이 모양이야!", "기록 다시 확인해!", "이건 행정이 아니야!", "전부 원점으로 돌려!"],
  archiveBoss: ["결재 라인 전부 불러와!", "오늘 여기서 끝장을 보자!", "이 민원은 절대 못 넘겨!"],
  citadel: ["도청에 직접 올 거야!", "책임자 전원 호출!", "지금 안 움직이면 난리 난다!", "민원 처리 속도가 이게 뭐야!"],
  citadelBoss: ["이 건물 전체를 뒤집어 놓겠어!", "최종 결재권자 나와!", "끝까지 밀어붙인다!"],
};

const weaponProgression = [
  { minKills: 0, label: "LV1", shots: 1, spread: [0], speed: 11.0, damage: 1, cooldown: 24, scoreBonus: 0 },
  { minKills: 5, label: "LV2", shots: 2, spread: [-0.14, 0.14], speed: 11.3, damage: 1, cooldown: 22, scoreBonus: 20 },
  { minKills: 12, label: "LV3", shots: 3, spread: [-0.22, 0, 0.22], speed: 11.7, damage: 1, cooldown: 20, scoreBonus: 30 },
  { minKills: 24, label: "LV4", shots: 3, spread: [-0.28, 0, 0.28], speed: 12.3, damage: 2, cooldown: 18, scoreBonus: 40 },
  { minKills: 40, label: "LV5", shots: 4, spread: [-0.35, -0.12, 0.12, 0.35], speed: 12.9, damage: 2, cooldown: 16, scoreBonus: 60 },
];

const state = {
  running: false,
  gameOver: false,
  score: 0,
  stress: 0,
  hp: 100,
  time: 0,
  kills: 0,
  weaponLevel: 1,
  cameraX: 0,
  shake: 0,
  stageIndex: 0,
  waveIndex: 0,
  infiniteMode: false,
  stageMessage: "",
  stageMessageUntil: 0,
  message: "",
  messageUntil: 0,
  stage: null,
  player: { x: 110, y: GROUND_Y - 72, w: 42, h: 72, vx: 0, vy: 0, facing: 1, onGround: true, cooldown: 0, invuln: 0 },
  enemies: [],
  projectiles: [],
  enemyShots: [],
  particles: [],
};

const audio = {
  ctx: null,
  master: null,
  timer: null,
  nextStepTime: 0,
  step: 0,
  enabled: false,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function currentStage() {
  return state.stage;
}

function getWeaponProfile() {
  let profile = weaponProgression[0];
  for (const entry of weaponProgression) {
    if (state.kills >= entry.minKills) profile = entry;
  }
  return profile;
}

function updateWeaponUI() {
  const profile = getWeaponProfile();
  const level = weaponProgression.indexOf(profile) + 1;
  const leveledUp = level !== state.weaponLevel;
  state.weaponLevel = level;
  weaponEl.textContent = profile.label;
  if (leveledUp && state.running) {
    showDialogue(`무기 업그레이드 ${profile.label}`);
    state.score += profile.scoreBonus;
    spawnParticles(state.player.x + 20, state.player.y + 20, "#fde68a", 14, 7, 20);
    screenShake(3);
  }
}

function showDialogue(text) {
  state.message = text;
  state.messageUntil = performance.now() + 1400;
  dialogueEl.textContent = text;
  dialogueEl.classList.remove("hidden");
}

function showStageMessage(text) {
  state.stageMessage = text;
  state.stageMessageUntil = performance.now() + 1500;
}

function spawnParticles(x, y, color, count, power, lifeBase = 24) {
  for (let i = 0; i < count; i += 1) {
    const angle = randRange(0, Math.PI * 2);
    const speed = randRange(power * 0.35, power);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - randRange(0, power * 0.35),
      life: lifeBase + Math.floor(randRange(0, lifeBase * 0.7)),
      color,
      size: randRange(2, 6),
    });
  }
}

function screenShake(amount) {
  state.shake = Math.max(state.shake, amount);
}

function initAudio() {
  if (audio.ctx) return;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) {
    bgmStateEl.textContent = "UNAVAILABLE";
    return;
  }
  audio.ctx = new Ctor();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.28;
  audio.master.connect(audio.ctx.destination);
  audio.enabled = true;
  bgmStateEl.textContent = "ON";
  audio.nextStepTime = audio.ctx.currentTime + 0.1;
  audio.step = 0;
  audio.timer = window.setInterval(scheduleMusic, 90);
}

function stopAudio() {
  if (audio.timer) {
    clearInterval(audio.timer);
    audio.timer = null;
  }
  if (audio.ctx) {
    audio.ctx.close().catch(() => {});
    audio.ctx = null;
  }
  audio.master = null;
  audio.enabled = false;
  bgmStateEl.textContent = "OFF";
}

function playTone({ freq, start, duration, type = "sawtooth", gain = 0.08, detune = 0 }) {
  if (!audio.ctx || !audio.master) return;
  const osc = audio.ctx.createOscillator();
  const amp = audio.ctx.createGain();
  const filter = audio.ctx.createBiquadFilter();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  osc.detune.setValueAtTime(detune, start);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(freq * 4, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(filter);
  filter.connect(amp);
  amp.connect(audio.master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function playBlip({ freq, start, duration = 0.14, type = "square", gain = 0.12, cutoff = 1800 }) {
  if (!audio.ctx || !audio.master) return;
  const osc = audio.ctx.createOscillator();
  const amp = audio.ctx.createGain();
  const filter = audio.ctx.createBiquadFilter();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(cutoff, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(filter);
  filter.connect(amp);
  amp.connect(audio.master);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function playNoiseBurst({ start, duration = 0.12, gain = 0.18, highpass = 220, lowpass = 5000 }) {
  if (!audio.ctx || !audio.master) return;
  const size = Math.max(1, Math.floor(audio.ctx.sampleRate * duration));
  const buffer = audio.ctx.createBuffer(1, size, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) {
    const env = 1 - i / size;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  const source = audio.ctx.createBufferSource();
  const high = audio.ctx.createBiquadFilter();
  const low = audio.ctx.createBiquadFilter();
  const amp = audio.ctx.createGain();
  source.buffer = buffer;
  high.type = "highpass";
  low.type = "lowpass";
  high.frequency.setValueAtTime(highpass, start);
  low.frequency.setValueAtTime(lowpass, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(high);
  high.connect(low);
  low.connect(amp);
  amp.connect(audio.master);
  source.start(start);
}

function playPaperThrowSound() {
  if (!audio.ctx) return;
  const now = audio.ctx.currentTime + 0.01;
  playBlip({ freq: 980, start: now, duration: 0.08, type: "square", gain: 0.08, cutoff: 2600 });
  playBlip({ freq: 1440, start: now + 0.025, duration: 0.07, type: "triangle", gain: 0.05, cutoff: 3400 });
}

function playImpactSound() {
  if (!audio.ctx) return;
  const now = audio.ctx.currentTime + 0.01;
  playNoiseBurst({ start: now, duration: 0.13, gain: 0.16, highpass: 600, lowpass: 4200 });
  playBlip({ freq: 180, start: now, duration: 0.11, type: "sawtooth", gain: 0.09, cutoff: 700 });
}

function playExplosionSound() {
  if (!audio.ctx) return;
  const now = audio.ctx.currentTime + 0.01;
  playNoiseBurst({ start: now, duration: 0.22, gain: 0.24, highpass: 80, lowpass: 3200 });
  playBlip({ freq: 66, start: now, duration: 0.18, type: "sine", gain: 0.18, cutoff: 180 });
  playBlip({ freq: 138, start: now + 0.03, duration: 0.14, type: "triangle", gain: 0.08, cutoff: 400 });
}

function playKick(start) {
  if (!audio.ctx || !audio.master) return;
  const osc = audio.ctx.createOscillator();
  const amp = audio.ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(120, start);
  osc.frequency.exponentialRampToValueAtTime(38, start + 0.13);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(0.55, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
  osc.connect(amp);
  amp.connect(audio.master);
  osc.start(start);
  osc.stop(start + 0.2);
}

function playSnare(start) {
  if (!audio.ctx || !audio.master) return;
  const bufferSize = Math.floor(audio.ctx.sampleRate * 0.18);
  const buffer = audio.ctx.createBuffer(1, bufferSize, audio.ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    channel[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = audio.ctx.createBufferSource();
  const filter = audio.ctx.createBiquadFilter();
  const amp = audio.ctx.createGain();
  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.setValueAtTime(900, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(0.18, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(audio.master);
  source.start(start);
}

function scheduleMusic() {
  if (!audio.ctx || !audio.master || !state.stage) return;
  const now = audio.ctx.currentTime;
  const stage = currentStage();
  const root = stage.musicRoot;
  const beat = 0.25;
  const intensity = state.infiniteMode ? Math.min(24, 6 + state.waveIndex * 2) : state.stageIndex * 8;
  while (audio.nextStepTime < now + 0.35) {
    const step = audio.step % 16;
    const bassNotes = [0, 3, 5, 7, 0, 3, 8, 10];
    const bass = root * Math.pow(2, bassNotes[Math.floor(step / 2) % bassNotes.length] / 12);

    if (step % 4 === 0) playKick(audio.nextStepTime);
    if (step % 8 === 4) playSnare(audio.nextStepTime);
    if (step % 2 === 0) {
      playTone({ freq: bass, start: audio.nextStepTime, duration: beat * 1.9, type: "sawtooth", gain: 0.08, detune: intensity });
    }
    if (step === 2 || step === 10) {
      playTone({ freq: bass * 2, start: audio.nextStepTime, duration: beat, type: "triangle", gain: 0.05 });
    }
    if (step === 6 || step === 14) {
      playTone({ freq: bass * 1.5, start: audio.nextStepTime, duration: beat * 0.95, type: "square", gain: 0.04 });
    }
    audio.step = (audio.step + 1) % 16;
    audio.nextStepTime += beat;
  }
}

function cloneEnemy(enemy) {
  return {
    ...enemy,
    y: GROUND_Y - (enemy.type === "boss" ? 86 : 72),
    w: enemy.type === "boss" ? 66 : 42,
    h: enemy.type === "boss" ? 86 : 72,
    vx: 0,
    vy: 0,
    hp: enemy.hp,
    maxHp: enemy.hp,
    alive: true,
    attackCooldown: 60,
    phase: 0,
    flash: 0,
  };
}

function createInfiniteStage(waveIndex) {
  const base = stageTemplates[(waveIndex - 1) % stageTemplates.length];
  const stage = {
    name: `무한 전선 ${waveIndex}`,
    length: Math.min(5600, base.length + waveIndex * 220),
    musicRoot: base.musicRoot * (1 + Math.min(0.3, waveIndex * 0.02)),
    theme: { ...base.theme },
    enemies: [],
  };
  const hpBonus = Math.floor(waveIndex / 2);
  const extraCount = Math.min(3, Math.floor(waveIndex / 3));
  base.enemies.forEach((enemy, index) => {
    stage.enemies.push({ ...enemy, x: enemy.x + waveIndex * 45, hp: enemy.hp + hpBonus });
    if (index === base.enemies.length - 1 && waveIndex % 3 === 0) {
      stage.enemies.push({ type: "boss", x: Math.min(stage.length - 320, 3000 + waveIndex * 35), hp: 8 + waveIndex, dialogueGroup: enemy.dialogueGroup });
    }
  });
  for (let i = 0; i < extraCount; i += 1) {
    const type = i % 2 === 0 ? "shouter" : "charger";
    stage.enemies.push({
      type,
      x: Math.min(stage.length - 240, 700 + i * 720 + waveIndex * 34),
      hp: 3 + hpBonus,
      dialogueGroup: base.enemies[i % base.enemies.length].dialogueGroup,
    });
  }
  return stage;
}

function resetStageState() {
  const stage = currentStage();
  state.enemies = stage.enemies.map(cloneEnemy);
  state.projectiles = [];
  state.enemyShots = [];
  state.cameraX = 0;
  state.player.x = 110;
  state.player.y = GROUND_Y - state.player.h;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.onGround = true;
  state.player.cooldown = 0;
  state.player.invuln = 0;
  stageEl.textContent = state.infiniteMode ? `∞-${state.waveIndex}` : String(state.stageIndex + 1);
  modeEl.textContent = state.infiniteMode ? "INFINITE" : "STORY";
  showStageMessage(`${stage.name} 진입`);
  showDialogue(`${stage.name} 진입`);
}

function loadStage(index) {
  state.infiniteMode = false;
  state.stageIndex = index;
  state.stage = stageTemplates[index];
  resetStageState();
}

function enterInfiniteMode() {
  state.infiniteMode = true;
  state.waveIndex = 1;
  state.stage = createInfiniteStage(state.waveIndex);
  resetStageState();
  showStageMessage("무한 모드 진입");
  showDialogue("무한 모드 진입");
}

function loadInfiniteWave() {
  state.waveIndex += 1;
  state.stage = createInfiniteStage(state.waveIndex);
  resetStageState();
  showStageMessage(`무한 전선 ${state.waveIndex}`);
  showDialogue(`무한 전선 ${state.waveIndex}`);
}

function resetGame() {
  state.running = true;
  state.gameOver = false;
  state.score = 0;
  state.stress = 0;
  state.hp = 100;
  state.time = 0;
  state.kills = 0;
  state.weaponLevel = 1;
  state.cameraX = 0;
  state.shake = 0;
  state.stageIndex = 0;
  state.waveIndex = 0;
  state.infiniteMode = false;
  state.message = "";
  state.messageUntil = 0;
  state.stageMessage = "";
  state.stageMessageUntil = 0;
  state.particles = [];
  overlayEl.classList.add("hidden");
  startBtn.textContent = "전투 시작";
  stopAudio();
  loadStage(0);
  initAudio();
  if (audio.ctx && audio.ctx.state === "suspended") {
    audio.ctx.resume().catch(() => {});
  }
  if (audio.enabled) scheduleMusic();
  updateWeaponUI();
}

function spawnPaperShot() {
  const profile = getWeaponProfile();
  const p = state.player;
  const startX = p.x + p.w / 2 + p.facing * 8;
  for (let i = 0; i < profile.shots; i += 1) {
    state.projectiles.push({
      x: startX,
      y: p.y + 24,
      w: 14 + Math.floor(profile.damage * 2),
      h: 10 + profile.damage,
      vx: profile.speed * p.facing,
      vy: profile.spread[i] * 14 + randRange(-0.6, 0.6),
      alive: true,
      damage: profile.damage,
      trail: [],
    });
  }
  playPaperThrowSound();
  screenShake(1.2);
}

function damageEnemy(enemy, damage, source) {
  if (!enemy.alive) return;
  enemy.hp -= damage;
  enemy.flash = 8;
  state.score += source === "stomp" ? 140 : 100;
  state.stress = Math.max(0, state.stress - 4);
  showDialogue(dialogues[enemy.dialogueGroup][Math.floor(Math.random() * dialogues[enemy.dialogueGroup].length)]);
  spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#f87171", 10, 5.8, 18);
  screenShake(source === "stomp" ? 4 : 6);
  if (source === "paper") playImpactSound();
  if (enemy.hp <= 0) {
    enemy.alive = false;
    state.kills += 1;
    state.score += 160;
    spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#fde68a", 22, 10, 28);
    playExplosionSound();
    screenShake(11);
    updateWeaponUI();
  }
}

function fireEnemyShot(enemy, targetX) {
  const dir = targetX < enemy.x ? -1 : 1;
  state.enemyShots.push({
    x: enemy.x + enemy.w / 2,
    y: enemy.y + 22,
    w: 14,
    h: 10,
    vx: 5.3 * dir,
    vy: randRange(-0.5, 0.9),
    alive: true,
  });
}

function updatePlayer() {
  const p = state.player;
  const speed = 4.35;
  p.vx = 0;
  if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) {
    p.vx = -speed;
    p.facing = -1;
  }
  if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) {
    p.vx = speed;
    p.facing = 1;
  }
  if ((keys.has(" ") || keys.has("ArrowUp") || keys.has("w") || keys.has("W")) && p.onGround) {
    p.vy = -13.2;
    p.onGround = false;
  }
  if (keys.has("j") || keys.has("J")) {
    if (p.cooldown <= 0) {
      spawnPaperShot();
      p.cooldown = getWeaponProfile().cooldown;
    }
  }

  p.x += p.vx;
  p.vy += GRAVITY;
  p.y += p.vy;
  if (p.y >= GROUND_Y - p.h) {
    p.y = GROUND_Y - p.h;
    p.vy = 0;
    p.onGround = true;
  }
  p.x = clamp(p.x, 0, currentStage().length - p.w);
  p.cooldown = Math.max(0, p.cooldown - 1);
  p.invuln = Math.max(0, p.invuln - 1);
  state.cameraX = clamp(p.x - 280, 0, Math.max(0, currentStage().length - W));
}

function updateWalker(enemy) {
  const p = state.player;
  const distance = Math.abs(p.x - enemy.x);
  enemy.vx = distance < 440 ? clamp((p.x - enemy.x) * 0.02, -2.1, 2.1) : 0.5 * (Math.random() > 0.5 ? 1 : -1);
  enemy.attackCooldown -= 1;
  if (distance < 300 && enemy.attackCooldown <= 0) {
    state.stress = Math.min(100, state.stress + 6);
    showDialogue(dialogues[enemy.dialogueGroup][Math.floor(Math.random() * dialogues[enemy.dialogueGroup].length)]);
    enemy.attackCooldown = 80;
  }
}

function updateShouter(enemy) {
  const p = state.player;
  const distance = Math.abs(p.x - enemy.x);
  enemy.vx = distance < 520 ? 0.12 * Math.sign(enemy.x - p.x) : 0;
  enemy.attackCooldown -= 1;
  if (distance < 640 && enemy.attackCooldown <= 0) {
    fireEnemyShot(enemy, p.x);
    state.stress = Math.min(100, state.stress + 8);
    showDialogue(dialogues[enemy.dialogueGroup][Math.floor(Math.random() * dialogues[enemy.dialogueGroup].length)]);
    enemy.attackCooldown = 95;
  }
}

function updateCharger(enemy) {
  const p = state.player;
  const distance = Math.abs(p.x - enemy.x);
  enemy.phase = (enemy.phase + 1) % 180;
  if (distance < 520 && enemy.phase < 24) {
    enemy.vx = 0;
  } else if (distance < 620) {
    enemy.vx = 4.2 * Math.sign(p.x - enemy.x);
  } else {
    enemy.vx = 1.2 * Math.sign(p.x - enemy.x);
  }
  enemy.attackCooldown -= 1;
  if (distance < 260 && enemy.attackCooldown <= 0) {
    state.stress = Math.min(100, state.stress + 10);
    showDialogue(dialogues[enemy.dialogueGroup][Math.floor(Math.random() * dialogues[enemy.dialogueGroup].length)]);
    enemy.attackCooldown = 110;
  }
}

function updateBoss(enemy) {
  const p = state.player;
  const distance = Math.abs(p.x - enemy.x);
  enemy.phase = (enemy.phase + 1) % 300;
  enemy.attackCooldown -= 1;
  enemy.vx = distance > 180 ? clamp((p.x - enemy.x) * 0.01, -1.6, 1.6) : 0;
  if (enemy.attackCooldown <= 0) {
    const burstCount = enemy.phase < 150 ? 1 : 2;
    for (let i = 0; i < burstCount; i += 1) {
      fireEnemyShot(enemy, p.x + randRange(-40, 40));
    }
    state.stress = Math.min(100, state.stress + 10);
    showDialogue(dialogues[enemy.dialogueGroup][Math.floor(Math.random() * dialogues[enemy.dialogueGroup].length)]);
    enemy.attackCooldown = enemy.phase < 150 ? 80 : 56;
  }
}

function updateEnemies() {
  const p = state.player;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    if (enemy.flash > 0) enemy.flash -= 1;
    if (enemy.type === "walker") updateWalker(enemy);
    if (enemy.type === "shouter") updateShouter(enemy);
    if (enemy.type === "charger") updateCharger(enemy);
    if (enemy.type === "boss") updateBoss(enemy);
    enemy.x += enemy.vx || 0;
    enemy.x = clamp(enemy.x, 0, currentStage().length - enemy.w);

    if (rectsOverlap(p, enemy)) {
      const stomp = p.vy > 0 && p.y + p.h - enemy.y < 24;
      if (stomp) {
        p.vy = -11.6;
        damageEnemy(enemy, 1, "stomp");
      } else if (p.invuln <= 0) {
        state.hp -= enemy.type === "boss" ? 16 : 10;
        state.stress = Math.min(100, state.stress + (enemy.type === "boss" ? 14 : 10));
        p.vx = -6 * Math.sign(enemy.x - p.x || 1);
        p.invuln = 32;
        screenShake(8);
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, "#fca5a5", 10, 7, 20);
        playImpactSound();
      }
    }
  }
}

function updateProjectiles() {
  for (const projectile of state.projectiles) {
    if (!projectile.alive) continue;
    projectile.trail.push({ x: projectile.x, y: projectile.y, life: 8 });
    if (projectile.trail.length > 8) projectile.trail.shift();

    projectile.x += projectile.vx;
    projectile.y += projectile.vy;
    projectile.vy += 0.3;

    if (projectile.y >= GROUND_Y - projectile.h) {
      projectile.y = GROUND_Y - projectile.h;
      projectile.vy *= -0.28;
      projectile.vx *= 0.96;
      spawnParticles(projectile.x, projectile.y + projectile.h, "#f9a8d4", 8, 5, 14);
      screenShake(2);
    }

    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      if (rectsOverlap(projectile, enemy)) {
        projectile.alive = false;
        damageEnemy(enemy, projectile.damage, "paper");
        spawnParticles(projectile.x, projectile.y, "#f59e0b", 16, 8, 20);
        break;
      }
    }

    if (projectile.x < -100 || projectile.x > currentStage().length + 100) {
      projectile.alive = false;
    }
  }
  state.projectiles = state.projectiles.filter((item) => item.alive);
}

function updateEnemyShots() {
  for (const shot of state.enemyShots) {
    if (!shot.alive) continue;
    shot.x += shot.vx;
    shot.y += shot.vy;
    shot.vy += 0.12;
    if (rectsOverlap(state.player, shot) && state.player.invuln <= 0) {
      shot.alive = false;
      state.hp -= 7;
      state.stress = Math.min(100, state.stress + 8);
      state.player.invuln = 24;
      screenShake(5);
      spawnParticles(shot.x, shot.y, "#fb7185", 10, 6, 18);
      playImpactSound();
    }
    if (shot.x < -100 || shot.x > currentStage().length + 100) {
      shot.alive = false;
    }
  }
  state.enemyShots = state.enemyShots.filter((shot) => shot.alive);
}

function advanceProgression() {
  state.score += 300;
  if (!state.infiniteMode) {
    if (state.stageIndex < stageTemplates.length - 1) {
      loadStage(state.stageIndex + 1);
      return;
    }
    enterInfiniteMode();
    return;
  }
  loadInfiniteWave();
}

function updateGame() {
  if (!state.running) return;
  state.time += 1;
  updatePlayer();
  updateEnemies();
  updateProjectiles();
  updateEnemyShots();

  for (const particle of state.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.16;
    particle.life -= 1;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);

  if (performance.now() > state.messageUntil) {
    dialogueEl.classList.add("hidden");
  }
  if (performance.now() > state.stageMessageUntil) {
    state.stageMessage = "";
  }

  if (state.hp <= 0 || state.stress >= 100) {
    state.gameOver = true;
    state.running = false;
    showDialogue("업무 과부하로 실패했습니다. R로 재시작.");
    overlayEl.classList.remove("hidden");
    startBtn.textContent = "다시 시작";
  }

  if (state.enemies.length > 0 && state.enemies.every((enemy) => !enemy.alive)) {
    advanceProgression();
  }

  state.shake = Math.max(0, state.shake - 0.45);
  hpEl.textContent = String(Math.max(0, Math.round(state.hp)));
  stressEl.textContent = String(Math.max(0, Math.round(state.stress)));
  scoreEl.textContent = String(Math.max(0, Math.round(state.score)));
  stageEl.textContent = state.infiniteMode ? `∞-${state.waveIndex}` : String(state.stageIndex + 1);
  modeEl.textContent = state.infiniteMode ? "INFINITE" : "STORY";
  weaponEl.textContent = getWeaponProfile().label;
}

function drawBackground(stage) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, stage.theme.skyTop);
  gradient.addColorStop(0.62, stage.theme.skyBottom);
  gradient.addColorStop(1, "#0a0b0f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = stage.theme.haze;
  ctx.fillRect(0, 0, W, H);

  const horizonY = 390;
  const shiftFar = -(state.cameraX * 0.18) % 360;
  const shiftMid = -(state.cameraX * 0.36) % 260;

  ctx.fillStyle = stage.theme.ruins;
  for (let i = -2; i < 12; i += 1) {
    const x = i * 360 + shiftFar;
    const height = 110 + (i % 3) * 34;
    ctx.fillRect(x, horizonY - height, 120, height);
    ctx.fillRect(x + 132, horizonY - height - 28, 64, height + 28);
  }

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let i = -2; i < 15; i += 1) {
    const x = i * 240 + shiftMid;
    ctx.beginPath();
    ctx.moveTo(x, horizonY);
    ctx.lineTo(x + 28, horizonY - 64);
    ctx.lineTo(x + 60, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = 80; y < 350; y += 32) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  ctx.fillStyle = stage.theme.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
}

function drawPlayer() {
  const p = state.player;
  const x = p.x;
  const y = p.y;
  ctx.save();
  if (p.invuln > 0) ctx.globalAlpha = p.invuln % 6 < 3 ? 0.45 : 1;
  ctx.strokeStyle = "#050505";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.fillStyle = "#d9a78a";
  ctx.beginPath();
  ctx.arc(x + 21, y + 14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(x + 18, y + 13, 2.3, 0, Math.PI * 2);
  ctx.arc(x + 26, y + 13, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 26);
  ctx.lineTo(x + 34, y + 26);
  ctx.lineTo(x + 40, y + 52);
  ctx.lineTo(x + 2, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#334155";
  ctx.fillRect(x + 6, y + 50, 30, 22);
  ctx.strokeRect(x + 6, y + 50, 30, 22);
  ctx.fillStyle = "#7f1d1d";
  ctx.fillRect(x + (p.facing === 1 ? 26 : 5), y + 30, 8, 12);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(x + 9, y + 70, 9, 18);
  ctx.fillRect(x + 25, y + 70, 9, 18);
  ctx.strokeRect(x + 9, y + 70, 9, 18);
  ctx.strokeRect(x + 25, y + 70, 9, 18);
  ctx.fillStyle = "#111827";
  ctx.fillRect(x + (p.facing === 1 ? 36 : -16), y + 40, 20, 6);
  ctx.strokeRect(x + (p.facing === 1 ? 36 : -16), y + 40, 20, 6);
  ctx.restore();
}

function drawEnemy(enemy) {
  const x = enemy.x;
  const y = enemy.y;
  const angry = enemy.flash > 0;
  const bodyColor = enemy.type === "boss" ? "#7c2d12" : enemy.type === "charger" ? "#92400e" : enemy.type === "shouter" ? "#b91c1c" : "#4b5563";
  const accent = enemy.type === "boss" ? "#fca5a5" : "#fde68a";
  ctx.save();
  ctx.strokeStyle = "#050505";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.globalAlpha = angry ? 0.8 : 1;

  ctx.fillStyle = "#d6a18a";
  ctx.beginPath();
  ctx.arc(x + enemy.w / 2, y + 16, enemy.type === "boss" ? 15 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#200b0b";
  ctx.beginPath();
  ctx.arc(x + enemy.w / 2 - 4, y + 15, 2.5, 0, Math.PI * 2);
  ctx.arc(x + enemy.w / 2 + 4, y + 15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 26);
  ctx.lineTo(x + enemy.w - 6, y + 26);
  ctx.lineTo(x + enemy.w, y + enemy.h - 4);
  ctx.lineTo(x, y + enemy.h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(x + 10, y + 36, enemy.w - 20, 6);
  ctx.strokeRect(x + 10, y + 36, enemy.w - 20, 6);
  ctx.fillStyle = "#0b0f14";
  ctx.fillRect(x + 8, y + enemy.h - 18, 10, 18);
  ctx.fillRect(x + enemy.w - 18, y + enemy.h - 18, 10, 18);
  ctx.strokeRect(x + 8, y + enemy.h - 18, 10, 18);
  ctx.strokeRect(x + enemy.w - 18, y + enemy.h - 18, 10, 18);
  if (enemy.type === "boss") {
    ctx.fillStyle = "#f97316";
    ctx.fillRect(x + 4, y + 44, enemy.w - 8, 8);
    ctx.strokeRect(x + 4, y + 44, enemy.w - 8, 8);
  }
  ctx.restore();
}

function drawProjectile(projectile) {
  ctx.save();
  const trail = projectile.trail || [];
  for (let i = 0; i < trail.length; i += 1) {
    const point = trail[i];
    ctx.globalAlpha = ((i + 1) / trail.length) * 0.22;
    ctx.fillStyle = "#fca5a5";
    ctx.fillRect(point.x, point.y, projectile.w, projectile.h);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 3;
  ctx.fillRect(projectile.x, projectile.y, projectile.w, projectile.h);
  ctx.strokeRect(projectile.x, projectile.y, projectile.w, projectile.h);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(projectile.x + 3, projectile.y + 2, projectile.w - 6, projectile.h - 4);
  ctx.restore();
}

function drawShot(shot) {
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = "#fb7185";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(shot.x, shot.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawParticles() {
  ctx.save();
  ctx.translate(-state.cameraX, 0);
  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(particle.life / 28, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.translate(particle.x, particle.y);
    ctx.rotate((particle.life / 8) * Math.PI);
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.7);
    ctx.restore();
  }
  ctx.restore();
}

function drawStageOverlay() {
  if (!state.stageMessage) return;
  ctx.save();
  ctx.fillStyle = "rgba(3,7,18,0.86)";
  ctx.fillRect(24, 24, 360, 58);
  ctx.fillStyle = "#fff7ed";
  ctx.font = "800 18px Segoe UI, Malgun Gothic, sans-serif";
  ctx.fillText(state.stageMessage, 42, 58);
  ctx.restore();
}

function drawHUDOverlays() {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let y = 0; y < H; y += 7) {
    ctx.fillRect(0, y, W, 1);
  }
  ctx.restore();
}

function draw() {
  if (!state.stage) return;
  const shakeX = state.shake ? randRange(-state.shake, state.shake) : 0;
  const shakeY = state.shake ? randRange(-state.shake * 0.55, state.shake * 0.55) : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(state.stage);
  ctx.save();
  ctx.translate(-state.cameraX, 0);
  for (const enemy of state.enemies) {
    if (enemy.alive) drawEnemy(enemy);
  }
  for (const projectile of state.projectiles) drawProjectile(projectile);
  for (const shot of state.enemyShots) drawShot(shot);
  drawPlayer();
  ctx.restore();
  drawParticles();
  drawHUDOverlays();
  drawStageOverlay();
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, W, 10);
  ctx.fillRect(0, H - 14, W, 14);
  ctx.restore();
}

function loop() {
  updateGame();
  draw();
  requestAnimationFrame(loop);
}

function loadNextStageOrWave() {
  state.score += 300;
  if (!state.infiniteMode) {
    if (state.stageIndex < stageTemplates.length - 1) {
      loadStage(state.stageIndex + 1);
      return;
    }
    enterInfiniteMode();
    return;
  }
  loadInfiniteWave();
}

function loadInfiniteWave() {
  state.waveIndex += 1;
  state.stage = createInfiniteStage(state.waveIndex);
  resetStageState();
  showStageMessage(`무한 전선 ${state.waveIndex}`);
  showDialogue(`무한 전선 ${state.waveIndex}`);
}

function resetGame() {
  state.running = true;
  state.gameOver = false;
  state.score = 0;
  state.stress = 0;
  state.hp = 100;
  state.time = 0;
  state.kills = 0;
  state.weaponLevel = 1;
  state.cameraX = 0;
  state.shake = 0;
  state.stageIndex = 0;
  state.waveIndex = 0;
  state.infiniteMode = false;
  state.message = "";
  state.messageUntil = 0;
  state.stageMessage = "";
  state.stageMessageUntil = 0;
  state.particles = [];
  overlayEl.classList.add("hidden");
  startBtn.textContent = "전투 시작";
  stopAudio();
  loadStage(0);
  initAudio();
  if (audio.ctx && audio.ctx.state === "suspended") {
    audio.ctx.resume().catch(() => {});
  }
  if (audio.enabled) scheduleMusic();
  updateWeaponUI();
}

function enterInfiniteMode() {
  state.infiniteMode = true;
  state.waveIndex = 1;
  state.stage = createInfiniteStage(state.waveIndex);
  resetStageState();
  showStageMessage("무한 모드 진입");
  showDialogue("무한 모드 진입");
}

function updateGame() {
  if (!state.running) return;
  state.time += 1;
  updatePlayer();
  updateEnemies();
  updateProjectiles();
  updateEnemyShots();

  for (const particle of state.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.16;
    particle.life -= 1;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);

  if (performance.now() > state.messageUntil) dialogueEl.classList.add("hidden");
  if (performance.now() > state.stageMessageUntil) state.stageMessage = "";

  if (state.hp <= 0 || state.stress >= 100) {
    state.gameOver = true;
    state.running = false;
    showDialogue("업무 과부하로 실패했습니다. R로 재시작.");
    overlayEl.classList.remove("hidden");
    startBtn.textContent = "다시 시작";
  }

  if (state.enemies.length > 0 && state.enemies.every((enemy) => !enemy.alive)) {
    loadNextStageOrWave();
  }

  state.shake = Math.max(0, state.shake - 0.45);
  hpEl.textContent = String(Math.max(0, Math.round(state.hp)));
  stressEl.textContent = String(Math.max(0, Math.round(state.stress)));
  scoreEl.textContent = String(Math.max(0, Math.round(state.score)));
  stageEl.textContent = state.infiniteMode ? `∞-${state.waveIndex}` : String(state.stageIndex + 1);
  modeEl.textContent = state.infiniteMode ? "INFINITE" : "STORY";
  weaponEl.textContent = getWeaponProfile().label;
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key);
  if (event.key === "r" || event.key === "R") resetGame();
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

startBtn.addEventListener("click", resetGame);

draw();
requestAnimationFrame(loop);

