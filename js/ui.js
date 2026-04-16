/**
 * ui.js — HUD score/speed/lives, start/pause/gameover screens
 * Animated digit roll, speed gauge, mobile controls
 */

export class UI {
  constructor() {
    // HUD elements
    this._scoreEl    = document.getElementById('score-display');
    this._distEl     = document.getElementById('distance-display');
    this._speedBar   = document.getElementById('speed-bar');
    this._speedVal   = document.getElementById('speed-value');
    this._multHud    = document.getElementById('mult-hud');
    this._multBadge  = document.getElementById('multiplier-display');
    this._multVal    = document.getElementById('mult-value');
    this._shieldEl   = document.getElementById('shield-indicator');
    this._fpsEl      = document.getElementById('fps-counter');
    this._lives      = [
      document.getElementById('life-1'),
      document.getElementById('life-2'),
      document.getElementById('life-3'),
    ];

    // Screens
    this._hud        = document.getElementById('hud');
    this._startScr   = document.getElementById('start-screen');
    this._pauseScr   = document.getElementById('pause-screen');
    this._gameoverScr= document.getElementById('gameover-screen');
    this._bestEl     = document.getElementById('best-score');
    this._goBest     = document.getElementById('go-best');
    this._goScore    = document.getElementById('go-score');
    this._goDist     = document.getElementById('go-distance');
    this._goSpeed    = document.getElementById('go-speed');

    this._displayedScore = 0;
    this._targetScore    = 0;
    this._debugMode      = false;

    // Load best score
    this._bestScore = parseInt(localStorage.getItem('spacerunner_best') || '0', 10);
    this._bestEl.textContent = this._bestScore.toLocaleString();
  }

  showStart() {
    this._startScr.classList.remove('hidden');
    this._pauseScr.classList.add('hidden');
    this._gameoverScr.classList.add('hidden');
    this._hud.classList.add('hidden');
    this._bestEl.textContent = this._bestScore.toLocaleString();
  }

  showHUD() {
    this._startScr.classList.add('hidden');
    this._pauseScr.classList.add('hidden');
    this._gameoverScr.classList.add('hidden');
    this._hud.classList.remove('hidden');
  }

  showPause() {
    this._pauseScr.classList.remove('hidden');
  }

  hidePause() {
    this._pauseScr.classList.add('hidden');
  }

  /**
   * @param {number} score
   * @param {number} distance
   * @param {number} speed
   */
  showGameOver(score, distance, speed) {
    this._hud.classList.add('hidden');
    this._gameoverScr.classList.remove('hidden');

    // Update best
    if (score > this._bestScore) {
      this._bestScore = score;
      localStorage.setItem('spacerunner_best', score);
    }

    this._goScore.textContent  = score.toLocaleString();
    this._goDist.textContent   = distance.toFixed(3) + ' ly';
    this._goSpeed.textContent  = speed.toFixed(2);
    this._goBest.textContent   = this._bestScore.toLocaleString();
  }

  /** @param {number} score */
  setScore(score) {
    this._targetScore = Math.floor(score);
  }

  /** @param {number} distance - in light-years */
  setDistance(distance) {
    this._distEl.textContent = distance.toFixed(3) + ' ly';
  }

  /** @param {number} speed - 0.3 to ~2.0 */
  setSpeed(speed) {
    const pct = Math.min(100, ((speed - 0.3) / 1.7) * 100);
    this._speedBar.style.width = pct + '%';
    this._speedVal.textContent = speed.toFixed(2);

    // Color shift: blue → purple → red
    if (pct < 50) {
      this._speedBar.style.background = `linear-gradient(90deg, #00d4ff, #a855f7)`;
    } else {
      this._speedBar.style.background = `linear-gradient(90deg, #a855f7, #ff4444)`;
    }
  }

  /** @param {number} mult */
  setMultiplier(mult) {
    this._multHud.textContent = '×' + mult;
    if (mult > 1) {
      this._multBadge.classList.remove('hidden');
      this._multVal.textContent = mult;
    } else {
      this._multBadge.classList.add('hidden');
    }
  }

  /** @param {number} lives - 1, 2, or 3 */
  setLives(lives) {
    this._lives.forEach((el, i) => {
      el.classList.toggle('lost', i >= lives);
    });
  }

  /** @param {boolean} active */
  setShield(active) {
    this._shieldEl.classList.toggle('hidden', !active);
  }

  /** Animated score roll */
  update(dt) {
    if (this._displayedScore < this._targetScore) {
      const diff = this._targetScore - this._displayedScore;
      this._displayedScore += Math.ceil(diff * Math.min(1, dt * 8));
      if (this._displayedScore > this._targetScore) this._displayedScore = this._targetScore;
      this._scoreEl.textContent = this._displayedScore.toLocaleString();
    }
  }

  /** Flash score bump animation */
  bumpScore() {
    this._scoreEl.classList.add('bump');
    setTimeout(() => this._scoreEl.classList.remove('bump'), 150);
  }

  /** @param {number} fps */
  setFPS(fps) {
    if (this._debugMode) this._fpsEl.textContent = 'FPS: ' + fps;
  }

  toggleDebug() {
    this._debugMode = !this._debugMode;
    this._fpsEl.classList.toggle('hidden', !this._debugMode);
  }

  /** Trigger red flash on container */
  flashHit() {
    const c = document.getElementById('game-container');
    c.classList.remove('hit-flash');
    void c.offsetWidth; // reflow
    c.classList.add('hit-flash');
    setTimeout(() => c.classList.remove('hit-flash'), 400);
  }
}
