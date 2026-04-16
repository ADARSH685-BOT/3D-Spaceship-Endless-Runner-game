/**
 * main.js — Three.js scene, renderer, game loop
 * Entry point — wires all modules together
 */

import { Spaceship }       from './spaceship.js';
import { Starfield, WarpTunnel, Nebula } from './world.js';
import { ObstacleManager } from './obstacles.js';
import { EngineTrail, Explosion, CollectibleSparkle } from './particles.js';
import { AudioManager }    from './audio.js';
import { UI }              from './ui.js';

const THREE = window.THREE;

// ─── Renderer ────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
document.getElementById('game-container').prepend(renderer.domElement);

// ─── Scene & Camera ──────────────────────────────────────────────────────────
const scene  = new THREE.Scene();
scene.fog    = new THREE.FogExp2(0x000008, 0.008);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 1.5, 12);
camera.lookAt(0, 0, 0);

// ─── Lighting ────────────────────────────────────────────────────────────────
const ambientLight = new THREE.AmbientLight(0x111133, 1.2);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0x4488ff, 1.5);
dirLight.position.set(5, 10, 5);
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x8833ff, 0.8);
rimLight.position.set(-5, -3, -10);
scene.add(rimLight);

// ─── Modules ─────────────────────────────────────────────────────────────────
const audio     = new AudioManager();
const ui        = new UI();
let starfield, tunnel, nebula, ship, trail, obstacles;
let explosions  = [];
let sparkles    = [];

// ─── Game State ──────────────────────────────────────────────────────────────
const STATE = { START: 0, PLAYING: 1, PAUSED: 2, GAMEOVER: 3 };
let state       = STATE.START;
let speed       = 0.3;
let score       = 0;
let distance    = 0;
let lives       = 3;
let multiplier  = 1;
let speedTimer  = 0;
let maxSpeed    = 0.3;
let shieldTimer = 0;
let boostTimer  = 0;
let multTimer   = 0;
let slowMo      = false;
let slowMoTimer = 0;
let prevNearestZ = Infinity;

// Camera shake
let shakeIntensity = 0;
const cameraBase = new THREE.Vector3(0, 1.5, 12);

// FPS tracking
let fpsFrames = 0, fpsAccum = 0, fps = 60;
let lastTime  = performance.now();
let debugMode = false;

// ─── Init world objects ───────────────────────────────────────────────────────
function initWorld() {
  starfield = new Starfield(scene);
  tunnel    = new WarpTunnel(scene);
  nebula    = new Nebula(scene);
  ship      = new Spaceship(scene);
  trail     = new EngineTrail(scene, 200);
  obstacles = new ObstacleManager(scene, 80);
}

function destroyWorld() {
  if (starfield)  { starfield.dispose();  starfield = null; }
  if (tunnel)     { tunnel.dispose();     tunnel = null; }
  if (nebula)     { nebula.dispose();     nebula = null; }
  if (ship)       { ship.dispose();       ship = null; }
  if (trail)      { trail.dispose();      trail = null; }
  if (obstacles)  { obstacles.dispose();  obstacles = null; }
  explosions.forEach(e => e.update(999));
  explosions = [];
  sparkles.forEach(s => s.update(999));
  sparkles = [];
}

// ─── Game flow ────────────────────────────────────────────────────────────────
function startGame() {
  destroyWorld();
  initWorld();

  speed       = 0.3;
  score       = 0;
  distance    = 0;
  lives       = 3;
  multiplier  = 1;
  speedTimer  = 0;
  maxSpeed    = 0.3;
  shieldTimer = 0;
  boostTimer  = 0;
  multTimer   = 0;
  slowMo      = false;
  slowMoTimer = 0;
  shakeIntensity = 0;

  ui.showHUD();
  ui.setLives(3);
  ui.setScore(0);
  ui.setSpeed(speed);
  ui.setMultiplier(1);
  ui.setShield(false);

  audio.resume();
  audio.startEngine();

  state = STATE.PLAYING;
}

function gameOver() {
  state = STATE.GAMEOVER;
  slowMo = true;
  slowMoTimer = 1.5;

  // Big explosion
  if (ship) {
    explosions.push(new Explosion(scene, ship.position.clone(), 200, 0xff4400));
    explosions.push(new Explosion(scene, ship.position.clone(), 80,  0xffaa00));
    ship.mesh.visible = false;
  }

  audio.playCollision();
  audio.stopEngine();

  setTimeout(() => {
    ui.showGameOver(Math.floor(score), distance, maxSpeed);
  }, 1800);
}

function pauseGame() {
  if (state !== STATE.PLAYING) return;
  state = STATE.PAUSED;
  ui.showPause();
}

function resumeGame() {
  if (state !== STATE.PAUSED) return;
  state = STATE.PLAYING;
  ui.hidePause();
  lastTime = performance.now();
}

// ─── Input ────────────────────────────────────────────────────────────────────
const keys = {};

window.addEventListener('keydown', e => {
  keys[e.code] = true;

  if (e.code === 'Space') {
    if (state === STATE.START)    startGame();
    else if (state === STATE.PLAYING) pauseGame();
    else if (state === STATE.PAUSED)  resumeGame();
  }
  if (e.code === 'Escape') {
    if (state === STATE.PLAYING) pauseGame();
    else if (state === STATE.PAUSED) resumeGame();
  }
  if (e.code === 'F3') {
    debugMode = !debugMode;
    ui.toggleDebug();
    e.preventDefault();
  }

  if (ship && state === STATE.PLAYING) {
    if (e.code === 'ArrowLeft'  || e.code === 'KeyA') ship.setInput('left',  true);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') ship.setInput('right', true);
    if (e.code === 'ArrowUp'    || e.code === 'KeyW') ship.setInput('up',    true);
    if (e.code === 'ArrowDown'  || e.code === 'KeyS') ship.setInput('down',  true);
  }
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (ship) {
    if (e.code === 'ArrowLeft'  || e.code === 'KeyA') ship.setInput('left',  false);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') ship.setInput('right', false);
    if (e.code === 'ArrowUp'    || e.code === 'KeyW') ship.setInput('up',    false);
    if (e.code === 'ArrowDown'  || e.code === 'KeyS') ship.setInput('down',  false);
  }
});

// Mobile D-Pad
['up','down','left','right'].forEach(dir => {
  const btn = document.getElementById('dpad-' + dir);
  if (!btn) return;
  const start = () => { if (ship) ship.setInput(dir, true); };
  const end   = () => { if (ship) ship.setInput(dir, false); };
  btn.addEventListener('touchstart', start, { passive: true });
  btn.addEventListener('touchend',   end,   { passive: true });
  btn.addEventListener('mousedown',  start);
  btn.addEventListener('mouseup',    end);
});

// Touch swipe on canvas
let touchStart = null;
renderer.domElement.addEventListener('touchstart', e => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  if (state === STATE.START) startGame();
}, { passive: true });

renderer.domElement.addEventListener('touchmove', e => {
  if (!touchStart || !ship || state !== STATE.PLAYING) return;
  const dx = e.touches[0].clientX - touchStart.x;
  const dy = e.touches[0].clientY - touchStart.y;
  ship.setInput('left',  dx < -15);
  ship.setInput('right', dx >  15);
  ship.setInput('up',    dy < -15);
  ship.setInput('down',  dy >  15);
}, { passive: true });

renderer.domElement.addEventListener('touchend', () => {
  if (ship) { ship.setInput('left',false); ship.setInput('right',false); ship.setInput('up',false); ship.setInput('down',false); }
  touchStart = null;
}, { passive: true });

// Buttons
document.getElementById('resume-btn').addEventListener('click', resumeGame);
document.getElementById('restart-btn-pause').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);
document.getElementById('share-btn').addEventListener('click', () => {
  const text = `I scored ${Math.floor(score).toLocaleString()} in Spaceship Runner! 🚀`;
  if (navigator.share) {
    navigator.share({ title: 'Spaceship Runner', text });
  } else {
    navigator.clipboard?.writeText(text).then(() => alert('Score copied to clipboard!'));
  }
});

document.getElementById('mute-btn').addEventListener('click', () => {
  const muted = audio.toggleMute();
  document.getElementById('mute-btn').textContent = muted ? '🔇' : '🔊';
});

// Start screen click
document.getElementById('start-screen').addEventListener('click', () => {
  if (state === STATE.START) startGame();
});

// ─── Resize ───────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ─── Main Loop ────────────────────────────────────────────────────────────────
function animate(now) {
  requestAnimationFrame(animate);

  const rawDt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // FPS
  fpsAccum += rawDt; fpsFrames++;
  if (fpsAccum >= 0.5) {
    fps = Math.round(fpsFrames / fpsAccum);
    ui.setFPS(fps);
    fpsAccum = 0; fpsFrames = 0;
  }

  // Slow-mo effect on game over
  let dt = rawDt;
  if (slowMo) {
    slowMoTimer -= rawDt;
    dt = rawDt * 0.15;
    if (slowMoTimer <= 0) slowMo = false;
  }

  // Always update explosions/sparkles
  explosions = explosions.filter(e => { e.update(dt); return !e.isDone; });
  sparkles   = sparkles.filter(s => { s.update(dt); return !s.isDone; });

  if (state === STATE.PLAYING) {
    updateGame(dt);
  }

  // Camera shake
  if (shakeIntensity > 0) {
    camera.position.x = cameraBase.x + (Math.random() - 0.5) * shakeIntensity;
    camera.position.y = cameraBase.y + (Math.random() - 0.5) * shakeIntensity;
    shakeIntensity = Math.max(0, shakeIntensity - rawDt * 4);
  } else {
    camera.position.copy(cameraBase);
  }

  renderer.render(scene, camera);
}

function updateGame(dt) {
  // ── Speed ramp ──
  speedTimer += dt;
  if (speedTimer >= 10) {
    speedTimer = 0;
    speed = Math.min(2.5, speed + 0.05);
    audio.playScoreChime();
  }

  // ── Power-up timers ──
  if (boostTimer > 0) {
    boostTimer -= dt;
    if (boostTimer <= 0) {
      speed = Math.max(0.3, speed - 0.4);
      trail.setBoostMode(false);
    }
  }
  if (multTimer > 0) {
    multTimer -= dt;
    if (multTimer <= 0) {
      multiplier = 1;
      ui.setMultiplier(1);
    }
  }
  if (shieldTimer > 0) {
    shieldTimer -= dt;
    ui.setShield(true);
    if (shieldTimer <= 0) ui.setShield(false);
  }

  const effectiveSpeed = boostTimer > 0 ? speed * 1.6 : speed;
  if (effectiveSpeed > maxSpeed) maxSpeed = effectiveSpeed;

  // ── Score & distance ──
  distance += effectiveSpeed * dt * 0.01;
  score    += effectiveSpeed * multiplier * dt * 100;
  ui.setScore(score);
  ui.setDistance(distance);
  ui.setSpeed(effectiveSpeed);
  ui.update(dt);

  // ── World ──
  starfield.update(dt, effectiveSpeed);
  tunnel.update(dt, effectiveSpeed);
  nebula.update(dt, effectiveSpeed);

  // ── Ship ──
  ship.update(dt, effectiveSpeed);
  trail.emit(ship.position, effectiveSpeed);
  trail.update(dt);

  // ── Obstacles ──
  const { hit, powerup } = obstacles.update(dt, effectiveSpeed, ship.position, ship.collisionRadius);

  // Dodge whoosh when obstacle passes close
  const nearZ = obstacles.getNearestZ(ship.position);
  if (nearZ < 3 && prevNearestZ >= 3) audio.playDodge();
  prevNearestZ = nearZ;

  // ── Power-up collected ──
  if (powerup) {
    sparkles.push(new CollectibleSparkle(scene, ship.position.clone()));
    audio.playPowerUp();
    if (powerup === 'shield') {
      shieldTimer = 5;
      ship.activateShield(5);
      ui.setShield(true);
    } else if (powerup === 'boost') {
      boostTimer = 4;
      trail.setBoostMode(true);
    } else if (powerup === 'multiplier') {
      multiplier = 2;
      multTimer  = 8;
      ui.setMultiplier(2);
    }
    ui.bumpScore();
  }

  // ── Collision ──
  if (hit && !ship.invincible) {
    lives--;
    ui.setLives(lives);
    ui.flashHit();
    audio.playCollision();
    shakeIntensity = 0.6;
    explosions.push(new Explosion(scene, ship.position.clone(), 60, 0xff6600));
    ship.triggerInvincibility(2.5);

    if (lives <= 0) {
      gameOver();
      return;
    }
  }

  // ── Engine audio ──
  audio.updateEngineSpeed(effectiveSpeed);
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
ui.showStart();
requestAnimationFrame(animate);
