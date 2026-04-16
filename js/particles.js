/**
 * particles.js — Engine trail, explosion burst, collectible sparkle
 * Uses THREE.Points with additive blending for bloom-like glow
 */

const THREE = window.THREE;

/** Engine exhaust trail — streams backward from ship */
export class EngineTrail {
  /**
   * @param {THREE.Scene} scene
   * @param {number} count - particle count
   */
  constructor(scene, count = 180) {
    this._scene = scene;
    this._count = count;
    this._positions = new Float32Array(count * 3);
    this._velocities = new Float32Array(count * 3);
    this._ages = new Float32Array(count);
    this._maxAge = new Float32Array(count);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x44aaff,
      size: 0.18,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this._points = new THREE.Points(geo, mat);
    scene.add(this._points);

    // Init all particles as "dead"
    for (let i = 0; i < count; i++) this._ages[i] = 999;
  }

  /** Emit particles from ship position each frame */
  emit(shipPos, speed) {
    const spawnCount = Math.floor(speed * 4) + 2;
    let spawned = 0;
    for (let i = 0; i < this._count && spawned < spawnCount; i++) {
      if (this._ages[i] >= this._maxAge[i]) {
        const idx = i * 3;
        this._positions[idx]     = shipPos.x + (Math.random() - 0.5) * 0.3;
        this._positions[idx + 1] = shipPos.y + (Math.random() - 0.5) * 0.3;
        this._positions[idx + 2] = shipPos.z + 1.2;
        this._velocities[idx]     = (Math.random() - 0.5) * 0.04;
        this._velocities[idx + 1] = (Math.random() - 0.5) * 0.04;
        this._velocities[idx + 2] = speed * 0.6 + Math.random() * 0.3;
        this._ages[i] = 0;
        this._maxAge[i] = 0.4 + Math.random() * 0.4;
        spawned++;
      }
    }
  }

  /** @param {number} dt - delta time in seconds */
  update(dt) {
    for (let i = 0; i < this._count; i++) {
      if (this._ages[i] >= this._maxAge[i]) continue;
      this._ages[i] += dt;
      const idx = i * 3;
      this._positions[idx]     += this._velocities[idx];
      this._positions[idx + 1] += this._velocities[idx + 1];
      this._positions[idx + 2] += this._velocities[idx + 2];
    }
    this._points.geometry.attributes.position.needsUpdate = true;
  }

  /** Change color based on speed boost */
  setBoostMode(active) {
    this._points.material.color.set(active ? 0xff8800 : 0x44aaff);
    this._points.material.size = active ? 0.28 : 0.18;
  }

  dispose() {
    this._scene.remove(this._points);
    this._points.geometry.dispose();
    this._points.material.dispose();
  }
}

/** One-shot explosion burst at a world position */
export class Explosion {
  /**
   * @param {THREE.Scene} scene
   * @param {THREE.Vector3} position
   * @param {number} [count=120]
   * @param {number} [color=0xff4400]
   */
  constructor(scene, position, count = 120, color = 0xff4400) {
    this._scene = scene;
    this._count = count;
    this._positions = new Float32Array(count * 3);
    this._velocities = [];
    this._age = 0;
    this._duration = 1.2;
    this._done = false;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      this._positions[idx]     = position.x;
      this._positions[idx + 1] = position.y;
      this._positions[idx + 2] = position.z;
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const spd   = 1.5 + Math.random() * 3;
      this._velocities.push(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.sin(phi) * Math.sin(theta) * spd,
        Math.cos(phi) * spd
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._positions, 3));

    const mat = new THREE.PointsMaterial({
      color,
      size: 0.25,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this._points = new THREE.Points(geo, mat);
    scene.add(this._points);
  }

  update(dt) {
    if (this._done) return;
    this._age += dt;
    const t = this._age / this._duration;
    this._points.material.opacity = Math.max(0, 1 - t);

    for (let i = 0; i < this._count; i++) {
      const idx = i * 3;
      this._positions[idx]     += this._velocities[idx]     * dt;
      this._positions[idx + 1] += this._velocities[idx + 1] * dt;
      this._positions[idx + 2] += this._velocities[idx + 2] * dt;
      // Drag
      this._velocities[idx]     *= 0.97;
      this._velocities[idx + 1] *= 0.97;
      this._velocities[idx + 2] *= 0.97;
    }
    this._points.geometry.attributes.position.needsUpdate = true;

    if (this._age >= this._duration) {
      this._done = true;
      this._scene.remove(this._points);
      this._points.geometry.dispose();
      this._points.material.dispose();
    }
  }

  get isDone() { return this._done; }
}

/** Sparkle ring for power-up collectibles */
export class CollectibleSparkle {
  /**
   * @param {THREE.Scene} scene
   * @param {THREE.Vector3} position
   */
  constructor(scene, position) {
    this._scene = scene;
    this._age = 0;
    this._duration = 0.6;
    this._done = false;
    const count = 40;
    const positions = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      positions[i * 3]     = position.x;
      positions[i * 3 + 1] = position.y;
      positions[i * 3 + 2] = position.z;
      velocities.push(Math.cos(angle) * 3, Math.sin(angle) * 3, (Math.random() - 0.5) * 2);
    }

    this._vel = velocities;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this._pos = positions;

    const mat = new THREE.PointsMaterial({
      color: 0x00ffaa,
      size: 0.2,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this._points = new THREE.Points(geo, mat);
    scene.add(this._points);
  }

  update(dt) {
    if (this._done) return;
    this._age += dt;
    const t = this._age / this._duration;
    this._points.material.opacity = Math.max(0, 1 - t);
    const count = this._pos.length / 3;
    for (let i = 0; i < count; i++) {
      this._pos[i * 3]     += this._vel[i * 3]     * dt;
      this._pos[i * 3 + 1] += this._vel[i * 3 + 1] * dt;
      this._pos[i * 3 + 2] += this._vel[i * 3 + 2] * dt;
    }
    this._points.geometry.attributes.position.needsUpdate = true;
    if (this._age >= this._duration) {
      this._done = true;
      this._scene.remove(this._points);
      this._points.geometry.dispose();
      this._points.material.dispose();
    }
  }

  get isDone() { return this._done; }
}
