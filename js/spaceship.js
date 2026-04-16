/**
 * spaceship.js — Player ship geometry, controls, tilt animation
 * Custom BufferGeometry with emissive engine glow
 */

const THREE = window.THREE;

export class Spaceship {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this._scene = scene;
    this.mesh = this._buildMesh();
    scene.add(this.mesh);

    // Engine point light
    this._engineLight = new THREE.PointLight(0x4488ff, 2.5, 8);
    this._engineLight.position.set(0, 0, 1.5);
    this.mesh.add(this._engineLight);

    // Movement bounds
    this.bounds = { x: 7, y: 4.5 };

    // Input state
    this._input = { left: false, right: false, up: false, down: false };

    // Velocity for smooth movement
    this._vel = new THREE.Vector2(0, 0);

    // Invincibility
    this.invincible = false;
    this._invTimer = 0;
    this._flickerTimer = 0;

    // Shield visual
    this._shieldMesh = this._buildShield();
    this._shieldMesh.visible = false;
    this.mesh.add(this._shieldMesh);
    this.shieldActive = false;
  }

  /** Build futuristic ship from BufferGeometry */
  _buildMesh() {
    const group = new THREE.Group();

    // --- Main hull (elongated octahedron-ish) ---
    const hullGeo = new THREE.BufferGeometry();
    const v = [
      // nose
       0,    0,   -2.2,
      // mid ring
       0,    0.5, -0.3,
       0.9,  0,   -0.3,
       0,   -0.5, -0.3,
      -0.9,  0,   -0.3,
      // rear ring
       0,    0.35,  0.9,
       0.65, 0,     0.9,
       0,   -0.35,  0.9,
      -0.65, 0,     0.9,
      // tail
       0,    0,    1.4,
    ];
    const verts = new Float32Array(v);
    const idx = [
      // nose to mid
      0,1,2, 0,2,3, 0,3,4, 0,4,1,
      // mid to rear
      1,5,2, 2,5,6, 2,6,3, 3,6,7, 3,7,4, 4,7,8, 4,8,1, 1,8,5,
      // rear to tail
      5,9,6, 6,9,7, 7,9,8, 8,9,5,
    ];
    hullGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    hullGeo.setIndex(idx);
    hullGeo.computeVertexNormals();

    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x1a2a4a,
      emissive: 0x0033aa,
      emissiveIntensity: 0.3,
      metalness: 0.9,
      roughness: 0.2,
    });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    group.add(hull);

    // --- Wings ---
    const wingGeo = new THREE.BufferGeometry();
    const wv = new Float32Array([
      // right wing
       0.9,  0,   -0.3,
       3.2, -0.1,  0.5,
       0.65, 0,    0.9,
      // left wing
      -0.9,  0,   -0.3,
      -3.2, -0.1,  0.5,
      -0.65, 0,    0.9,
    ]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(wv, 3));
    wingGeo.setIndex([0,1,2, 3,5,4]);
    wingGeo.computeVertexNormals();

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0d1a33,
      emissive: 0x001166,
      emissiveIntensity: 0.2,
      metalness: 0.95,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    group.add(wings);

    // --- Engine nozzles ---
    const nozzleGeo = new THREE.CylinderGeometry(0.18, 0.25, 0.4, 8);
    const nozzleMat = new THREE.MeshStandardMaterial({
      color: 0x002244,
      emissive: 0x0066ff,
      emissiveIntensity: 1.2,
      metalness: 1,
      roughness: 0.1,
    });
    [-0.35, 0.35].forEach(x => {
      const n = new THREE.Mesh(nozzleGeo, nozzleMat);
      n.rotation.x = Math.PI / 2;
      n.position.set(x, 0, 1.3);
      group.add(n);
    });

    // --- Cockpit glass ---
    const cockpitGeo = new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const cockpitMat = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      emissive: 0x224488,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.7,
      metalness: 0.1,
      roughness: 0,
    });
    const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
    cockpit.position.set(0, 0.3, -1.0);
    cockpit.rotation.x = -0.3;
    group.add(cockpit);

    return group;
  }

  _buildShield() {
    const geo = new THREE.SphereGeometry(2.2, 16, 12);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00aaff,
      emissive: 0x0055ff,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.25,
      wireframe: true,
    });
    return new THREE.Mesh(geo, mat);
  }

  /** Set input state from keyboard/touch */
  setInput(key, active) {
    this._input[key] = active;
  }

  /** Activate shield for duration seconds */
  activateShield(duration) {
    this.shieldActive = true;
    this._shieldMesh.visible = true;
    this._shieldTimer = duration;
  }

  /** Trigger invincibility flash after hit */
  triggerInvincibility(duration = 2.5) {
    this.invincible = true;
    this._invTimer = duration;
  }

  /**
   * @param {number} dt
   * @param {number} speed - current game speed
   */
  update(dt, speed) {
    const accel = 18;
    const friction = 0.82;
    const maxVel = 9;

    if (this._input.left)  this._vel.x -= accel * dt;
    if (this._input.right) this._vel.x += accel * dt;
    if (this._input.up)    this._vel.y += accel * dt;
    if (this._input.down)  this._vel.y -= accel * dt;

    this._vel.x *= friction;
    this._vel.y *= friction;
    this._vel.clampLength(0, maxVel);

    this.mesh.position.x += this._vel.x * dt;
    this.mesh.position.y += this._vel.y * dt;

    // Clamp to bounds
    this.mesh.position.x = Math.max(-this.bounds.x, Math.min(this.bounds.x, this.mesh.position.x));
    this.mesh.position.y = Math.max(-this.bounds.y, Math.min(this.bounds.y, this.mesh.position.y));

    // Tilt based on velocity
    this.mesh.rotation.z = -this._vel.x * 0.06;
    this.mesh.rotation.x =  this._vel.y * 0.04;

    // Engine light pulse
    this._engineLight.intensity = 2.0 + Math.sin(Date.now() * 0.01) * 0.5 + speed * 0.5;

    // Shield
    if (this.shieldActive) {
      this._shieldTimer -= dt;
      this._shieldMesh.rotation.y += dt * 1.5;
      this._shieldMesh.rotation.x += dt * 0.8;
      if (this._shieldTimer <= 0) {
        this.shieldActive = false;
        this._shieldMesh.visible = false;
      }
    }

    // Invincibility flicker
    if (this.invincible) {
      this._invTimer -= dt;
      this._flickerTimer += dt;
      this.mesh.visible = Math.sin(this._flickerTimer * 20) > 0;
      if (this._invTimer <= 0) {
        this.invincible = false;
        this.mesh.visible = true;
      }
    }
  }

  get position() { return this.mesh.position; }

  /** Bounding sphere radius for collision */
  get collisionRadius() { return this.shieldActive ? 2.2 : 1.1; }

  dispose() {
    this._scene.remove(this.mesh);
  }
}
