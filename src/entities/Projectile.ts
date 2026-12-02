import { Container, Graphics } from 'pixi.js';
import { Enemy } from './Enemy';
import { EnemyType } from '../types';
import { distance, lerp } from '../math';
import { ParticleSystem } from './ParticleSystem';

export interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  lifetime: number;
  maxLifetime: number;
}

export interface IonOrb {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  target: Enemy;
  damage: number;
  splashRadius: number;
  color: number;
  speed: number;
  damageMultipliers: Record<EnemyType, number>;
  onHit: (dmg: number, killed: number) => void;
}

export interface RailgunSlug {
  x: number;
  y: number;
  vx: number;
  vy: number;
  distanceTraveled: number;
  maxRange: number;
  damage: number;
  color: number;
  damageMultipliers: Record<EnemyType, number>;
  hitEnemies: Set<string>;
  onHit: (dmg: number, killed: number) => void;
}

export interface PlasmaMissile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  target: Enemy;
  damage: number;
  color: number;
  speed: number;
  lifetime: number;
  onHit: (dmg: number, killed: number) => void;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  lifetime: number;
  maxLifetime: number;
}

export class ProjectileManager {
  public container: Container;
  private gfx: Graphics;

  private lasers: LaserBeam[] = [];
  private ionOrbs: IonOrb[] = [];
  private railgunSlugs: RailgunSlug[] = [];
  private plasmaMissiles: PlasmaMissile[] = [];
  private shockwaves: Shockwave[] = [];

  constructor() {
    this.container = new Container();
    this.gfx = new Graphics();
    this.container.addChild(this.gfx);
  }

  public createLaserBeam(x1: number, y1: number, x2: number, y2: number, color: number, duration: number = 0.1) {
    this.lasers.push({
      x1,
      y1,
      x2,
      y2,
      color,
      lifetime: duration,
      maxLifetime: duration
    });
  }

  public createIonOrb(
    x: number,
    y: number,
    targetX: number,
    targetY: number,
    target: Enemy,
    damage: number,
    splashRadius: number,
    color: number,
    damageMultipliers: Record<EnemyType, number>,
    onHit: (dmg: number, killed: number) => void
  ) {
    this.ionOrbs.push({
      x,
      y,
      targetX,
      targetY,
      target,
      damage,
      splashRadius,
      color,
      speed: 400,
      damageMultipliers,
      onHit
    });
  }

  public createRailgunSlug(
    x: number,
    y: number,
    angle: number,
    range: number,
    damage: number,
    color: number,
    damageMultipliers: Record<EnemyType, number>,
    onHit: (dmg: number, killed: number) => void
  ) {
    const speed = 750;
    this.railgunSlugs.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      distanceTraveled: 0,
      maxRange: range,
      damage,
      color,
      damageMultipliers,
      hitEnemies: new Set<string>(),
      onHit
    });
  }

  public createPlasmaMissile(
    x: number,
    y: number,
    launchAngle: number,
    target: Enemy,
    damage: number,
    color: number,
    onHit: (dmg: number, killed: number) => void
  ) {
    const speed = 360;
    this.plasmaMissiles.push({
      x,
      y,
      vx: Math.cos(launchAngle) * speed,
      vy: Math.sin(launchAngle) * speed,
      target,
      damage,
      color,
      speed,
      lifetime: 2.5,
      onHit
    });
  }

  public createShockwave(x: number, y: number, maxRadius: number, color: number, duration: number = 0.3) {
    this.shockwaves.push({
      x,
      y,
      radius: 5,
      maxRadius,
      color,
      lifetime: duration,
      maxLifetime: duration
    });
  }

  public update(dt: number, enemies: Enemy[], particles: ParticleSystem) {
    // 1. Update Laser Beams
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].lifetime -= dt;
      if (this.lasers[i].lifetime <= 0) {
        this.lasers.splice(i, 1);
      }
    }

    // 2. Update Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.lifetime -= dt;
      const progress = 1 - sw.lifetime / sw.maxLifetime;
      sw.radius = lerp(5, sw.maxRadius, progress);
      if (sw.lifetime <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }

    // 3. Update Ion Orbs (AOE Splash)
    for (let i = this.ionOrbs.length - 1; i >= 0; i--) {
      const orb = this.ionOrbs[i];
      // Target position can update if target lives, or fly to last known pos
      const destX = !orb.target.isDead ? orb.target.x : orb.targetX;
      const destY = !orb.target.isDead ? orb.target.y : orb.targetY;

      const d = distance(orb.x, orb.y, destX, destY);
      const step = orb.speed * dt;

      particles.createTrail(orb.x, orb.y, orb.color, 2);

      if (d <= step) {
        // Detonate AOE Splash
        this.createShockwave(destX, destY, orb.splashRadius, orb.color, 0.35);
        particles.createExplosion(destX, destY, orb.color, 18);

        let totalDmg = 0;
        let killed = 0;

        // Apply AOE damage using tower's damageMultipliers
        for (const e of enemies) {
          if (!e.isDead) {
            const counterMult = orb.damageMultipliers[e.type] ?? 0;
            if (counterMult <= 0) continue;
            const distToExplosion = distance(destX, destY, e.x, e.y);
            if (distToExplosion <= orb.splashRadius) {
              const falloff = 1 - (distToExplosion / orb.splashRadius) * 0.4;
              const dmg = Math.max(1, Math.round(orb.damage * falloff * counterMult));
              const wasKilled = e.takeDamage(dmg);
              totalDmg += dmg;
              if (wasKilled) killed++;
            }
          }
        }

        orb.onHit(totalDmg, killed);
        this.ionOrbs.splice(i, 1);
      } else {
        const angle = Math.atan2(destY - orb.y, destX - orb.x);
        orb.x += Math.cos(angle) * step;
        orb.y += Math.sin(angle) * step;
      }
    }

    // 4. Update Railgun Slugs (Piercing heavy kinetic shot)
    for (let i = this.railgunSlugs.length - 1; i >= 0; i--) {
      const slug = this.railgunSlugs[i];
      const stepX = slug.vx * dt;
      const stepY = slug.vy * dt;
      const stepDist = Math.hypot(stepX, stepY);

      slug.x += stepX;
      slug.y += stepY;
      slug.distanceTraveled += stepDist;

      particles.createTrail(slug.x, slug.y, slug.color, 3);

      // Check collision with enemies using tower's damageMultipliers
      for (const e of enemies) {
        if (!e.isDead && !slug.hitEnemies.has(e.id)) {
          const counterMult = slug.damageMultipliers[e.type] ?? 0;
          if (counterMult <= 0) continue;
          const d = distance(slug.x, slug.y, e.x, e.y);
          if (d <= 20) {
            slug.hitEnemies.add(e.id);
            const dmg = Math.max(1, Math.round(slug.damage * counterMult));
            const wasKilled = e.takeDamage(dmg);
            particles.createExplosion(slug.x, slug.y, slug.color, 12);
            slug.onHit(dmg, wasKilled ? 1 : 0);
          }
        }
      }

      if (slug.distanceTraveled >= slug.maxRange) {
        this.railgunSlugs.splice(i, 1);
      }
    }

    // 5. Update Plasma Missiles (Homing vs Stealth)
    for (let i = this.plasmaMissiles.length - 1; i >= 0; i--) {
      const p = this.plasmaMissiles[i];
      p.lifetime -= dt;

      particles.createTrail(p.x, p.y, p.color, 2);

      if (p.lifetime <= 0) {
        this.plasmaMissiles.splice(i, 1);
        continue;
      }

      let tx = p.target.x;
      let ty = p.target.y;

      if (p.target.isDead) {
        // If target died, acquire nearest living target of same type
        const altTarget = enemies.find(e => !e.isDead && e.type === EnemyType.STEALTH);
        if (altTarget) {
          p.target = altTarget;
          tx = altTarget.x;
          ty = altTarget.y;
        }
      }

      // Homing steer
      const targetAngle = Math.atan2(ty - p.y, tx - p.x);
      const currentAngle = Math.atan2(p.vy, p.vx);
      let diff = targetAngle - currentAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;

      const newAngle = currentAngle + diff * Math.min(1, dt * 8);
      p.vx = Math.cos(newAngle) * p.speed;
      p.vy = Math.sin(newAngle) * p.speed;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Hit check
      const d = distance(p.x, p.y, tx, ty);
      if (d <= 15) {
        const wasKilled = p.target.takeDamage(p.damage);
        particles.createExplosion(p.x, p.y, p.color, 14);
        p.onHit(p.damage, wasKilled ? 1 : 0);
        this.plasmaMissiles.splice(i, 1);
      }
    }
  }

  public render() {
    this.gfx.clear();

    // Render Laser Beams
    for (const laser of this.lasers) {
      const alpha = laser.lifetime / laser.maxLifetime;
      // Core intense beam
      this.gfx.moveTo(laser.x1, laser.y1).lineTo(laser.x2, laser.y2)
        .stroke({ color: 0xFFFFFF, width: 2, alpha });
      // Outer neon glow
      this.gfx.moveTo(laser.x1, laser.y1).lineTo(laser.x2, laser.y2)
        .stroke({ color: laser.color, width: 6, alpha: alpha * 0.7 });
    }

    // Render Shockwaves
    for (const sw of this.shockwaves) {
      const alpha = (sw.lifetime / sw.maxLifetime) * 0.7;
      this.gfx.circle(sw.x, sw.y, sw.radius)
        .stroke({ color: sw.color, width: 2.5, alpha })
        .fill({ color: sw.color, alpha: alpha * 0.15 });
    }

    // Render Ion Orbs
    for (const orb of this.ionOrbs) {
      this.gfx.circle(orb.x, orb.y, 8)
        .fill({ color: 0xFFFFFF, alpha: 0.9 });
      this.gfx.circle(orb.x, orb.y, 14)
        .fill({ color: orb.color, alpha: 0.4 })
        .stroke({ color: orb.color, width: 1.5, alpha: 0.8 });
    }

    // Render Railgun Slugs
    for (const slug of this.railgunSlugs) {
      const angle = Math.atan2(slug.vy, slug.vx);
      const tailX = slug.x - Math.cos(angle) * 18;
      const tailY = slug.y - Math.sin(angle) * 18;

      this.gfx.moveTo(tailX, tailY).lineTo(slug.x, slug.y)
        .stroke({ color: 0xFFFFFF, width: 2.5 });
      this.gfx.moveTo(tailX, tailY).lineTo(slug.x, slug.y)
        .stroke({ color: slug.color, width: 5, alpha: 0.7 });
      this.gfx.circle(slug.x, slug.y, 3)
        .fill({ color: 0xFFFFFF, alpha: 0.95 });
    }

    // Render Plasma Missiles
    for (const p of this.plasmaMissiles) {
      this.gfx.circle(p.x, p.y, 4)
        .fill({ color: 0xFFFFFF, alpha: 0.95 });
      this.gfx.circle(p.x, p.y, 7)
        .fill({ color: p.color, alpha: 0.5 });
    }
  }

  public clear() {
    this.lasers = [];
    this.ionOrbs = [];
    this.railgunSlugs = [];
    this.plasmaMissiles = [];
    this.shockwaves = [];
    this.gfx.clear();
  }
}
