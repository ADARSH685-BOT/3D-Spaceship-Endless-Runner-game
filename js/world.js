/**
 * world.js — Procedural star tunnel, chunk-based infinite generation
 * Starfield, warp tunnel, nebula planes
 */

const THREE = window.THREE;

/** 3000-star parallax starfield */
export class Starfield {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this._scene = scene;
    const count = 3000;
    const positions = new Float32Array(count * 3);
    const spread = 120;

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400 - 50;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this._points = new THREE.Points(geo, mat);
    scene.add(this._points);
    this._positions = positions;
    this._count = count;
    this._spread = spread;
  }

  /** @param {number} dt @param {number} speed */
  update(dt, speed) {
    const move = speed * 60 * dt;
    for (let i = 0; i < this._count; i++) {
      this._positions[i * 3 + 2] += move;
      if (this._positions[i * 3 + 2] > 30) {
        this._positions[i * 3 + 2] -= 430;
        this._positions[i * 3]     = (Math.random() - 0.5) * this._spread;
        this._positions[i * 3 + 1] = (Math.random() - 0.5) * this._spread * 0.6;
      }
    }
    this._points.geometry.attributes.position.needsUpdate = true;
    // Parallax: slight scale with speed
    const s = 1 + (speed - 0.3) * 0.08;
    this._points.scale.set(s, s, 1);
  }

  dispose() {
    this._scene.remove(this._points);
    this._points.geometry.dispose();
    this._points.material.dispose();
  }
}

/** Cylindrical warp tunnel that pulses with speed */
export class WarpTunnel {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this._scene = scene;
    this._time = 0;

    const geo = new THREE.CylinderGeometry(12, 12, 300, 32, 20, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0a0030,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.6,
      wireframe: false,
    });

    this._mesh = new THREE.Mesh(geo, mat);
    this._mesh.rotation.x = Math.PI / 2;
    this._mesh.position.z = -140;
    scene.add(this._mesh);

    // Wireframe overlay for warp lines
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x220055,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.25,
      wireframe: true,
    });
    this._wire = new THREE.Mesh(geo, wireMat);
    this._wire.rotation.x = Math.PI / 2;
    this._wire.position.z = -140;
    scene.add(this._wire);
  }

  /** @param {number} dt @param {number} speed */
  update(dt, speed) {
    this._time += dt;
    // Pulse radius with speed
    const pulse = 1 + Math.sin(this._time * speed * 3) * 0.03 * speed;
    this._mesh.scale.set(pulse, 1, pulse);
    this._wire.scale.set(pulse, 1, pulse);

    // Rotate tunnel slowly
    this._mesh.rotation.z += dt * 0.05 * speed;
    this._wire.rotation.z += dt * 0.08 * speed;

    // Color shift with speed
    const r = Math.min(0.15, speed * 0.05);
    const b = Math.min(0.4, 0.1 + speed * 0.1);
    this._mesh.material.color.setRGB(r * 0.3, 0, b);
    this._wire.material.color.setRGB(r, 0, b * 2);
  }

  dispose() {
    this._scene.remove(this._mesh);
    this._scene.remove(this._wire);
    this._mesh.geometry.dispose();
    this._mesh.material.dispose();
    this._wire.material.dispose();
  }
}

/** Nebula — large semi-transparent planes with purple/teal color */
export class Nebula {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this._scene = scene;
    this._planes = [];
    this._speed = 0;

    const configs = [
      { color: 0x330066, x: -20, y: 8,  z: -80,  w: 60, h: 30, rot: 0.3 },
      { color: 0x003344, x:  18, y: -6, z: -150, w: 50, h: 25, rot: -0.2 },
      { color: 0x220044, x: -5,  y: 12, z: -220, w: 70, h: 35, rot: 0.1 },
      { color: 0x004433, x:  10, y: -10,z: -300, w: 55, h: 28, rot: -0.4 },
    ];

    configs.forEach(cfg => {
      const geo = new THREE.PlaneGeometry(cfg.w, cfg.h);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.rotation.z = cfg.rot;
      mesh.userData.baseZ = cfg.z;
      scene.add(mesh);
      this._planes.push(mesh);
    });
  }

  /** @param {number} dt @param {number} speed */
  update(dt, speed) {
    const move = speed * 60 * dt;
    this._planes.forEach(p => {
      p.position.z += move;
      if (p.position.z > 20) {
        p.position.z -= 340;
        p.position.x = (Math.random() - 0.5) * 40;
        p.position.y = (Math.random() - 0.5) * 20;
      }
    });
  }

  dispose() {
    this._planes.forEach(p => {
      this._scene.remove(p);
      p.geometry.dispose();
      p.material.dispose();
    });
  }
}
