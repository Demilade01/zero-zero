import * as THREE from 'three';

export interface FireworkTarget {
  lat: number;
  lng: number;
}

export type FireworkPaletteMode = 'mono' | 'satellite';

type CoordsFn = (lat: number, lng: number, alt?: number) => { x: number; y: number; z: number };

export interface FireworkCallbacks {
  onLaunch?: () => void;
  onBurst?: () => void;
}

interface ActiveBurst {
  phase: 'launch' | 'burst';
  elapsed: number;
  launchDuration: number;
  burstDuration: number;
  startPos: THREE.Vector3;
  apexPos: THREE.Vector3;
  upNormal: THREE.Vector3;
  points: THREE.Points;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  velocities: Float32Array;
  baseSizes: Float32Array;
  particleCount: number;
  palette: THREE.Color[];
}

function createSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function getPaletteColors(mode: FireworkPaletteMode): THREE.Color[] {
  if (mode === 'mono') {
    return [
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#e4e4e7'),
      new THREE.Color('#d4d4d8'),
      new THREE.Color('#ff2e00'), // subtle 1-bit chronometer signal spark
    ];
  }
  return [
    new THREE.Color('#ffffff'),
    new THREE.Color('#fde68a'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#ffffff'),
  ];
}

/**
 * Lightweight Three.js spherical 3D firework particle system anchored to a react-globe.gl scene.
 * Runs a requestAnimationFrame loop only while bursts are active and disposes all GPU buffers cleanly.
 */
export class GlobeFireworksManager {
  private readonly scene: THREE.Scene;
  private readonly getCoords: CoordsFn;
  private readonly callbacks: FireworkCallbacks;
  private readonly group = new THREE.Group();
  private readonly texture: THREE.CanvasTexture;
  private bursts: ActiveBurst[] = [];
  private timers: number[] = [];
  private rafId: number | null = null;
  private lastTime: number | null = null;
  private disposed = false;

  constructor(scene: THREE.Scene, getCoords: CoordsFn, callbacks: FireworkCallbacks = {}) {
    this.scene = scene;
    this.getCoords = getCoords;
    this.callbacks = callbacks;
    this.texture = createSparkTexture();
    this.group.name = 'zz-globe-fireworks';
    this.scene.add(this.group);
  }

  /** Schedule a multi-salvo 3D firework celebration over one or more globe coordinates. */
  public launchSalvo(
    targets: FireworkTarget[],
    paletteMode: FireworkPaletteMode,
    salvosPerTarget: number = 3
  ): void {
    if (this.disposed || targets.length === 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    targets.forEach((target, tIdx) => {
      for (let s = 0; s < salvosPerTarget; s += 1) {
        const delayMs = tIdx * 240 + s * 680 + Math.round(Math.random() * 180);
        const timerId = window.setTimeout(() => {
          this.timers = this.timers.filter((id) => id !== timerId);
          if (!this.disposed) {
            // Slight lat/lng spread for subsequent salvos so bursts fan across the sky
            const jitterLat = s === 0 ? 0 : (Math.random() - 0.5) * 4.2;
            const jitterLng = s === 0 ? 0 : (Math.random() - 0.5) * 4.2;
            this.spawnRocket(target.lat + jitterLat, target.lng + jitterLng, paletteMode);
          }
        }, delayMs);
        this.timers.push(timerId);
      }
    });
  }

  private spawnRocket(lat: number, lng: number, paletteMode: FireworkPaletteMode): void {
    const startRaw = this.getCoords(lat, lng, 0.012);
    const apexAlt = 0.14 + Math.random() * 0.09;
    const apexRaw = this.getCoords(lat, lng, apexAlt);

    const startPos = new THREE.Vector3(startRaw.x, startRaw.y, startRaw.z);
    const apexPos = new THREE.Vector3(apexRaw.x, apexRaw.y, apexRaw.z);
    const upNormal = apexPos.clone().normalize();

    const particleCount = 56;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const baseSizes = new Float32Array(particleCount);
    const palette = getPaletteColors(paletteMode);

    // Initialize all vertices at launch origin (first 6 act as ascending comet tail)
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = startPos.x;
      positions[i * 3 + 1] = startPos.y;
      positions[i * 3 + 2] = startPos.z;

      const c = i < 6 ? palette[0] : palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      baseSizes[i] = 1;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 3.4,
      map: this.texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    this.group.add(points);
    this.callbacks.onLaunch?.();

    this.bursts.push({
      phase: 'launch',
      elapsed: 0,
      launchDuration: 0.42 + Math.random() * 0.14,
      burstDuration: 1.95 + Math.random() * 0.45,
      startPos,
      apexPos,
      upNormal,
      points,
      geometry,
      material,
      velocities,
      baseSizes,
      particleCount,
      palette,
    });

    this.ensureLoop();
  }

  private detonate(burst: ActiveBurst): void {
    burst.phase = 'burst';
    burst.elapsed = 0;
    const posAttr = burst.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const colorAttr = burst.geometry.getAttribute('color') as THREE.BufferAttribute;
    const colArr = colorAttr.array as Float32Array;

    const baseSpeed = 16 + Math.random() * 7;

    for (let i = 0; i < burst.particleCount; i += 1) {
      arr[i * 3] = burst.apexPos.x;
      arr[i * 3 + 1] = burst.apexPos.y;
      arr[i * 3 + 2] = burst.apexPos.z;

      // Uniform spherical shell distribution (Fibonacci-like jittered sphere)
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speedScale = i < 16 ? 0.55 + Math.random() * 0.25 : 0.85 + Math.random() * 0.35;
      const spd = baseSpeed * speedScale;

      burst.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      burst.velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * spd;
      burst.velocities[i * 3 + 2] = Math.cos(phi) * spd;

      const pick =
        Math.random() < 0.12
          ? burst.palette[burst.palette.length - 1]
          : burst.palette[i % (burst.palette.length - 1)];
      colArr[i * 3] = pick.r;
      colArr[i * 3 + 1] = pick.g;
      colArr[i * 3 + 2] = pick.b;
    }

    posAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    burst.material.size = 4.2;
    this.callbacks.onBurst?.();
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    this.lastTime = performance.now();
    const step = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, (now - (this.lastTime ?? now)) / 1000);
      this.lastTime = now;

      this.update(dt);

      if (this.bursts.length > 0) {
        this.rafId = window.requestAnimationFrame(step);
      } else {
        this.rafId = null;
        this.lastTime = null;
      }
    };
    this.rafId = window.requestAnimationFrame(step);
  }

  private update(dt: number): void {
    const remaining: ActiveBurst[] = [];

    for (const burst of this.bursts) {
      burst.elapsed += dt;
      const posAttr = burst.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      if (burst.phase === 'launch') {
        const t = Math.min(1, burst.elapsed / burst.launchDuration);
        const eased = 1 - (1 - t) * (1 - t); // ease-out ascent

        for (let i = 0; i < burst.particleCount; i += 1) {
          const tailOffset = i < 6 ? i * 0.045 : 0;
          const pt = Math.max(0, eased - tailOffset);
          arr[i * 3] = THREE.MathUtils.lerp(burst.startPos.x, burst.apexPos.x, pt);
          arr[i * 3 + 1] = THREE.MathUtils.lerp(burst.startPos.y, burst.apexPos.y, pt);
          arr[i * 3 + 2] = THREE.MathUtils.lerp(burst.startPos.z, burst.apexPos.z, pt);
        }
        posAttr.needsUpdate = true;

        if (t >= 1) {
          this.detonate(burst);
        }
        remaining.push(burst);
        continue;
      }

      // Burst phase: drag + radial gravity pulling sparks gently toward Earth's center
      const progress = burst.elapsed / burst.burstDuration;
      if (progress >= 1) {
        this.destroyBurst(burst);
        continue;
      }

      const drag = Math.pow(0.22, dt);
      const gravity = 8.5 * dt;

      for (let i = 0; i < burst.particleCount; i += 1) {
        const idx = i * 3;
        burst.velocities[idx] = burst.velocities[idx] * drag - burst.upNormal.x * gravity;
        burst.velocities[idx + 1] = burst.velocities[idx + 1] * drag - burst.upNormal.y * gravity;
        burst.velocities[idx + 2] = burst.velocities[idx + 2] * drag - burst.upNormal.z * gravity;

        arr[idx] += burst.velocities[idx] * dt;
        arr[idx + 1] += burst.velocities[idx + 1] * dt;
        arr[idx + 2] += burst.velocities[idx + 2] * dt;
      }
      posAttr.needsUpdate = true;

      // Smooth fade + subtle twinkle tail
      const fade = Math.pow(Math.max(0, 1 - progress), 1.45);
      burst.material.opacity = fade * (0.85 + 0.15 * Math.sin(burst.elapsed * 26));
      burst.material.size = 4.4 * (0.65 + 0.35 * fade);

      remaining.push(burst);
    }

    this.bursts = remaining;
  }

  private destroyBurst(burst: ActiveBurst): void {
    this.group.remove(burst.points);
    burst.geometry.dispose();
    burst.material.dispose();
  }

  public dispose(): void {
    this.disposed = true;
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const burst of this.bursts) {
      this.destroyBurst(burst);
    }
    this.bursts = [];
    this.scene.remove(this.group);
    this.texture.dispose();
  }
}
