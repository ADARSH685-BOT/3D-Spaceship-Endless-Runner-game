/**
 * obstacles.js — Asteroid spawner, enemy drones, power-ups
 * Object pooling: recycle instead of create/destroy
 */

const THREE = window.THREE;

const SPAWN_Z = -280;
const RECYCLE_Z = 25;

/** Single pooled obstacle entry */
class ObstacleObject {
  constructor() {
    this.mesh = null;
    this.active = false;
    this.type = 'asteroid'; // 'asteroid' | 'debris' | 'drone' | 'powerup'
    this.powerupKind = null; // 'shield' | 'boost' | 'multiplier'
    this.rotSpeed = new THREE.Vector3();
    this.lateralSpeed = 0;
    this.radius = 1;
  }
}

export class ObstacleManager {
  /**
   * @param {THREE.Scene} scene
   * @param {number} poolSize
   */
  constructor(scene, poolSize = 60) {
    this._scene = scene;
    this._pool = [];
    this._active = [];
    this._spawnTimer = 0;
    this._spawnInterval = 1.4;
    this._time = 0;

    // Shared geometries
    this._geos = {
      asteroid_sm: new THREE.IcosahedronGeometry(0.8, 1),
      asteroid_md: new THREE.IcosahedronGeometry(1.4, 1),
      asteroid_lg: new THREE.IcosahedronGeometry(2.0, 1),
      debris:      new THREE.BoxGeometry(0.6, 0.4, 1.2),
      drone:       this._buildDroneGeo(),
      powerup:     new THREE.OctahedronGeometry(0.55, 0),
    };

    this._mats = {
      asteroid: new THREE.MeshStandardMaterial({
        color: 0x556677, metalness: 0.7, roughness: 0.6,
        emissive: 0x112233, emissiveIntensity: 0.1,
      }),
      debris: new THREE.MeshStandardMaterial({
        color: 0x445566, metalness: 0.9, roughness: 0.3,
      }),
      drone: new THREE.MeshStandardMaterial({
        color: 0xff2200, emissive: 0xff0000, emissiveIntensity: 0.5,
        metalness: 0.8, roughness: 0.2,
      }),
      shield:     new THREE.MeshStandardMaterial({ color: 0x00aaff, emissive: 0x0055ff, emissiveIntensity: 1, transparent: true, opacity: 0.9 }),
      boost:      new THREE.MeshStandardMaterial({ color: 0xff8800, emissive: 0xff4400, emissiveIntensity: 1, transparent: true, opacity: 0.9 }),
      multiplier: new THREE.MeshStandardMaterial({ color: 0xffdd00, emissive: 0xffaa00, emissiveIntensity: 1, transparent: true, opacity: 0.9 }),
    };

    // Pre-fill pool
    for (let i = 0; i < poolSize; i++) this._pool.push(new ObstacleObject());
  }

  _buildDroneGeo() {
    const g = new THREE.Group();
    // Body
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.3, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff0000, emissiveIntensity: 0.5 })
    );
    // Wings
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.08, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xcc1100 })
    );
    g.add(body); g.add(wing);
    return g; // Note: for pool we use IcosahedronGeometry as stand-in, drone uses group
  }

  /** Get a free object from pool */
  _acquire() {
    for (const obj of this._pool) {
      if (!obj.active) return obj;
    }
    return null; // pool exhausted
  }

  /** Spawn a new obstacle */
  _spawn(speed) {
    const obj = this._acquire();
    if (!obj) return;

    // Decide type
    const roll = Math.random();
    let type, geo, mat, radius;

    if (roll < 0.08) {
      type = 'powerup';
      const kinds = ['shield', 'boost', 'multiplier'];
      obj.powerupKind = kinds[Math.floor(Math.random() * kinds.length)];
      geo = this._geos.powerup;
      mat = this._mats[obj.powerupKind];
      radius = 0.7;
    } else if (roll < 0.18) {
      type = 'drone';
      geo = this._geos.asteroid_sm; // simplified mesh for drone
      mat = this._mats.drone;
      radius = 0.9;
    } else if (roll < 0.32) {
      type = 'debris';
      geo = this._geos.debris;
      mat = this._mats.debris;
      radius = 0.7;
    } else {
      type = 'asteroid';
      const sizes = ['asteroid_sm', 'asteroid_md', 'asteroid_lg'];
      const sizeKey = sizes[Math.floor(Math.random() * sizes.length)];
      geo = this._geos[sizeKey];
      mat = this._mats.asteroid;
      radius = sizeKey === 'asteroid_sm' ? 0.9 : sizeKey === 'asteroid_md' ? 1.5 : 2.1;
    }

    if (!obj.mesh) {
      obj.mesh = new THREE.Mesh(geo, mat);
      this._scene.add(obj.mesh);
    } else {
      obj.mesh.geometry = geo;
      obj.mesh.material = mat;
      obj.mesh.visible = true;
    }

    // Random position in tunnel cross-section
    const angle = Math.random() * Math.PI * 2;
    const dist  = Math.random() * 5.5;
    obj.mesh.position.set(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist * 0.65,
      SPAWN_Z
    );

    obj.mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    obj.rotSpeed.set(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2
    );

    // Drones drift laterally
    obj.lateralSpeed = type === 'drone' ? (Math.random() - 0.5) * 3 : 0;
    obj.type = type;
    obj.radius = radius;
    obj.active = true;
    this._active.push(obj);
  }

  /**
   * @param {number} dt
   * @param {number} speed
   * @param {THREE.Vector3} shipPos
   * @param {number} shipRadius
   * @returns {{ hit: boolean, powerup: string|null }}
   */
  update(dt, speed, shipPos, shipRadius) {
    this._time += dt;
    this._spawnTimer += dt;

    // Spawn interval decreases with speed
    this._spawnInterval = Math.max(0.45, 1.4 - (speed - 0.3) * 0.5);

    if (this._spawnTimer >= this._spawnInterval) {
      this._spawnTimer = 0;
      this._spawn(speed);
      // Extra spawn at high speed
      if (speed > 1.0 && Math.random() < 0.4) this._spawn(speed);
    }

    let hit = false;
    let powerup = null;

    for (let i = this._active.length - 1; i >= 0; i--) {
      const obj = this._active[i];
      if (!obj.active) { this._active.splice(i, 1); continue; }

      const m = obj.mesh;
      // Move toward camera
      m.position.z += speed * 60 * dt;

      // Drone lateral drift
      if (obj.lateralSpeed !== 0) {
        m.position.x += obj.lateralSpeed * dt;
        // Bounce off tunnel walls
        if (Math.abs(m.position.x) > 7) obj.lateralSpeed *= -1;
      }

      // Rotate
      m.rotation.x += obj.rotSpeed.x * dt;
      m.rotation.y += obj.rotSpeed.y * dt;
      m.rotation.z += obj.rotSpeed.z * dt;

      // Power-up bob
      if (obj.type === 'powerup') {
        m.position.y += Math.sin(this._time * 3 + i) * 0.02;
        m.rotation.y += dt * 2;
      }

      // Recycle past camera
      if (m.position.z > RECYCLE_Z) {
        this._recycle(obj, i);
        continue;
      }

      // Collision detection (sphere-sphere)
      const dx = m.position.x - shipPos.x;
      const dy = m.position.y - shipPos.y;
      const dz = m.position.z - shipPos.z;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

      if (dist < obj.radius + shipRadius) {
        if (obj.type === 'powerup') {
          powerup = obj.powerupKind;
        } else {
          hit = true;
        }
        this._recycle(obj, i);
      }
    }

    return { hit, powerup };
  }

  _recycle(obj, idx) {
    obj.active = false;
    if (obj.mesh) obj.mesh.visible = false;
    this._active.splice(idx, 1);
    this._pool.push(obj);
  }

  /** Get position of nearest obstacle for dodge sound */
  getNearestZ(shipPos) {
    let nearest = Infinity;
    for (const obj of this._active) {
      if (!obj.active) continue;
      const dz = Math.abs(obj.mesh.position.z - shipPos.z);
      if (dz < nearest) nearest = dz;
    }
    return nearest;
  }

  reset() {
    for (const obj of this._active) {
      obj.active = false;
      if (obj.mesh) obj.mesh.visible = false;
    }
    this._active.length = 0;
    this._spawnTimer = 0;
  }

  dispose() {
    this.reset();
    Object.values(this._geos).forEach(g => { if (g.dispose) g.dispose(); });
    Object.values(this._mats).forEach(m => { if (m.dispose) m.dispose(); });
  }
}
