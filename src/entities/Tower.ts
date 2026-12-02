import { Container, Graphics } from 'pixi.js';
import { TowerConfig, TowerType, EnemyType, AttackStyle } from '../types';
import { isAngleWithinArc, distance, normalizeAngle } from '../math';
import { Enemy } from './Enemy';
import { ProjectileManager } from './Projectile';
import { ParticleSystem } from './ParticleSystem';
import { sound } from '../audio';

export class Tower {
  public id: string;
  public config: TowerConfig;
  public level: number = 1;
  public x: number = 0;
  public y: number = 0;
  public facingAngle: number = 0;
  public turretAngle: number = 0;
  public target: Enemy | null = null;
  public secondaryTargets: Enemy[] = [];

  public container: Container;
  private arcGfx: Graphics;
  private baseGfx: Graphics;
  private turretGfx: Graphics;

  private cooldownTimer: number = 0;
  private muzzleFlashTimer: number = 0;
  public kills: number = 0;
  public totalDamageDealt: number = 0;
  public totalCostInvested: number = 0;

  constructor(id: string, config: TowerConfig) {
    this.id = id;
    this.config = config;
    this.totalCostInvested = config.baseCost;

    this.container = new Container();
    this.arcGfx = new Graphics();
    this.baseGfx = new Graphics();
    this.turretGfx = new Graphics();

    this.container.addChild(this.arcGfx);
    this.container.addChild(this.baseGfx);
    this.container.addChild(this.turretGfx);
  }

  public get range(): number {
    return this.config.baseRange + (this.level - 1) * 20;
  }

  public get arcAngleRad(): number {
    const deg = this.config.baseArcDegrees + (this.level - 1) * 4;
    return (deg * Math.PI) / 180;
  }

  public get damage(): number {
    return Math.round(this.config.baseDamage * Math.pow(1.48, this.level - 1));
  }

  public get fireRate(): number {
    return this.config.baseFireRate * (1 + (this.level - 1) * 0.15);
  }

  public get upgradeCost(): number {
    return Math.round(this.config.baseCost * (0.65 + this.level * 0.35));
  }

  public get sellRefund(): number {
    return Math.round(this.config.baseCost * 0.5);
  }

  public shotsFired: number = 0;
  public saboteurHits: number = 0;
  public isBroken: boolean = false;
  public isRepairing: boolean = false;
  public repairTimer: number = 0;

  public get repairCost(): number {
    return Math.round(3 + this.shotsFired * 0.1);
  }

  public get repairDuration(): number {
    return Math.min(15, +(2 + this.shotsFired * 0.02).toFixed(1));
  }

  public startRepair() {
    if (!this.isBroken || this.isRepairing) return;
    this.isRepairing = true;
    this.repairTimer = this.repairDuration;
  }

  public hitBySaboteur() {
    if (this.isBroken) return;
    this.saboteurHits++;
    if (this.saboteurHits >= 5) {
      this.isBroken = true;
      this.saboteurHits = 0;
      this.target = null;
      this.secondaryTargets = [];
    }
  }

  public updatePosition(x: number, y: number, facingAngle: number) {
    this.x = x;
    this.y = y;
    this.facingAngle = facingAngle;
    this.container.position.set(x, y);
  }

  public upgrade(): boolean {
    if (this.level >= 5) return false;
    this.totalCostInvested += this.upgradeCost;
    this.level++;
    return true;
  }

  public changeType(newConfig: TowerConfig) {
    this.config = newConfig;
    this.target = null;
    this.secondaryTargets = [];
  }

  public update(
    dt: number,
    enemies: Enemy[],
    damageMultiplier: number,
    projectiles: ProjectileManager,
    particles: ParticleSystem,
    rangeMultiplier: number = 1,
    turnSpeedMultiplier: number = 1
  ) {
    if (this.isRepairing) {
      this.repairTimer -= dt;
      if (this.repairTimer <= 0) {
        this.repairTimer = 0;
        this.isRepairing = false;
        this.isBroken = false;
      }
      return;
    }
    if (this.isBroken) {
      return;
    }

    if (this.cooldownTimer > 0) {
      this.cooldownTimer -= dt;
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
    }

    const effectiveRange = this.range * rangeMultiplier;

    // 1. Filter enemies in range (360° coverage) with >0% damage multiplier
    const validEnemies = enemies.filter((e) => {
      if (e.isDead) return false;
      if ((this.config.damageMultipliers[e.type] ?? 0) <= 0) return false;
      const d = distance(this.x, this.y, e.x, e.y);
      return d <= effectiveRange;
    });

    // 2. Prioritize highest damage multiplier first, then closest to central station
    validEnemies.sort((a, b) => {
      const aMult = this.config.damageMultipliers[a.type] ?? 0;
      const bMult = this.config.damageMultipliers[b.type] ?? 0;
      if (aMult !== bMult) return bMult - aMult;
      return a.distanceToCenter - b.distanceToCenter;
    });
    this.target = validEnemies[0] || null;

    if (this.config.attackStyle === AttackStyle.MULTI_TARGET) {
      const maxT = (this.config.maxTargets || 3) + Math.floor((this.level - 1) / 2);
      this.secondaryTargets = validEnemies.slice(0, maxT);
    } else {
      this.secondaryTargets = [];
    }

    // 3. Turret aiming: track target in range; stay at current angle when idle
    if (this.target) {
      const targetAngle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
      const angleDiff = normalizeAngle(targetAngle - this.turretAngle);
      this.turretAngle += angleDiff * Math.min(1, dt * 4 * turnSpeedMultiplier);
    }

    // 4. Attack if cooldown ready, target available, and within firing arc
    if (this.cooldownTimer <= 0 && this.target) {
      const targetAngle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
      const inArc = Math.abs(normalizeAngle(targetAngle - this.turretAngle)) <= this.arcAngleRad / 2;
      if (inArc) {
        if (this.config.attackStyle === AttackStyle.MULTI_TARGET && this.secondaryTargets.length > 0) {
          this.fireMultiTarget(this.secondaryTargets, damageMultiplier, projectiles, particles);
          this.cooldownTimer = 1 / this.fireRate;
          this.onShotFired();
        } else {
          this.fireSingle(this.target, damageMultiplier, projectiles, particles);
          this.cooldownTimer = 1 / this.fireRate;
          this.onShotFired();
        }
      }
    }
  }

  private onShotFired() {
    this.shotsFired++;
    const breakChance = Math.min(0.03, 0.002 + this.shotsFired * 0.00003);
    if (Math.random() < breakChance) {
      this.isBroken = true;
      this.target = null;
      this.secondaryTargets = [];
    }
  }

  private fireSingle(
    target: Enemy,
    damageMultiplier: number,
    projectiles: ProjectileManager,
    particles: ParticleSystem
  ) {
    const finalDamage = Math.round(this.damage * damageMultiplier);
    this.muzzleFlashTimer = 0.08;

    switch (this.config.attackStyle) {
      case AttackStyle.SINGLE_TARGET: // Pulse Laser / Gatling (Hitscan)
        sound.playLaser();
        projectiles.createLaserBeam(this.x, this.y, target.x, target.y, this.config.color, 0.1);
        particles.createMuzzleSpark(this.x, this.y, this.turretAngle, this.config.color);
        {
          const counterMult = this.config.damageMultipliers[target.type] ?? 0;
          const hitDmg = Math.round(finalDamage * counterMult);
          if (hitDmg > 0) {
            target.takeDamage(hitDmg);
            this.totalDamageDealt += hitDmg;
          }
        }
        if (target.isDead) this.kills++;
        break;

      case AttackStyle.AOE_SPLASH: // Ion Cannon
        sound.playIonExplosion();
        particles.createMuzzleSpark(this.x, this.y, this.turretAngle, this.config.color);
        projectiles.createIonOrb(
          this.x,
          this.y,
          target.x,
          target.y,
          target,
          finalDamage,
          this.config.splashRadius || 80,
          this.config.color,
          this.config.damageMultipliers,
          (dmg, killed) => {
            this.totalDamageDealt += dmg;
            this.kills += killed;
          }
        );
        break;

      case AttackStyle.PIERCING_HEAVY: // Heavy Railgun
        sound.playRailgun();
        particles.createMuzzleSpark(this.x, this.y, this.turretAngle, this.config.color);
        projectiles.createRailgunSlug(
          this.x,
          this.y,
          this.turretAngle,
          this.range,
          finalDamage,
          this.config.color,
          this.config.damageMultipliers,
          (dmg, killed) => {
            this.totalDamageDealt += dmg;
            this.kills += killed;
          }
        );
        break;
    }
  }

  private fireMultiTarget(
    targets: Enemy[],
    damageMultiplier: number,
    projectiles: ProjectileManager,
    particles: ParticleSystem
  ) {
    sound.playPlasmaLaunch();
    this.muzzleFlashTimer = 0.1;
    particles.createMuzzleSpark(this.x, this.y, this.turretAngle, this.config.color);

    const dmgPerMissile = Math.round(this.damage * damageMultiplier);

    targets.forEach((tgt, idx) => {
      // Stagger slightly or launch in spread
      const launchAngle = this.turretAngle + (idx - (targets.length - 1) / 2) * 0.25;
      const counterMult = this.config.damageMultipliers[tgt.type] ?? 0;
      const missileDmg = Math.round(dmgPerMissile * counterMult);
      projectiles.createPlasmaMissile(
        this.x,
        this.y,
        launchAngle,
        tgt,
        missileDmg,
        this.config.color,
        (dmg, killed) => {
          this.totalDamageDealt += dmg;
          this.kills += killed;
        }
      );
    });
  }

  public render(isActive: boolean) {
    // 1. Draw attack arc overlay (always visible: faint when idle, vivid when active/selected)
    this.arcGfx.clear();
    const halfArc = this.arcAngleRad / 2;
    const startAngle = this.turretAngle - halfArc;
    const endAngle = this.turretAngle + halfArc;
    const r = this.range;

    const fillAlpha = isActive ? 0.14 : 0.035;
    const strokeAlpha = isActive ? 0.85 : 0.22;
    const strokeWidth = isActive ? 2 : 1;

    // Arc cone wedge
    this.arcGfx.moveTo(0, 0)
      .lineTo(Math.cos(startAngle) * r, Math.sin(startAngle) * r)
      .arc(0, 0, r, startAngle, endAngle)
      .lineTo(0, 0)
      .fill({ color: this.config.color, alpha: fillAlpha })
      .stroke({ color: this.config.color, width: strokeWidth, alpha: strokeAlpha });

    // Arc edge guidelines
    this.arcGfx.moveTo(0, 0).lineTo(Math.cos(startAngle) * r, Math.sin(startAngle) * r)
      .stroke({ color: this.config.color, width: strokeWidth, alpha: strokeAlpha * 0.7 });
    this.arcGfx.moveTo(0, 0).lineTo(Math.cos(endAngle) * r, Math.sin(endAngle) * r)
      .stroke({ color: this.config.color, width: strokeWidth, alpha: strokeAlpha * 0.7 });

    // 2. Base mounting platform
    this.baseGfx.clear();
    const baseColor = this.config.color;

    // Platform hexagon/circle
    this.baseGfx.circle(0, 0, 11)
      .fill({ color: 0x101525, alpha: 0.95 })
      .stroke({ color: baseColor, width: 1.8, alpha: 0.8 });

    // Level indicator dots
    for (let i = 0; i < this.level; i++) {
      const dotAngle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const dx = Math.cos(dotAngle) * 8;
      const dy = Math.sin(dotAngle) * 8;
      this.baseGfx.circle(dx, dy, 1.3)
        .fill({ color: 0xFFFF55, alpha: 0.9 });
    }

    // 3. Turret Head & Barrel
    this.turretGfx.clear();
    const relTurretAngle = this.turretAngle;

    // Barrel
    const barrelLen = 14;
    const barrelW = 4;
    const bx = Math.cos(relTurretAngle) * barrelLen;
    const by = Math.sin(relTurretAngle) * barrelLen;

    this.turretGfx.moveTo(0, 0).lineTo(bx, by)
      .stroke({ color: baseColor, width: barrelW, alpha: 0.95 });

    // Center pod
    this.turretGfx.circle(0, 0, 6)
      .fill({ color: 0x1A2535, alpha: 1 })
      .stroke({ color: baseColor, width: 1.5 });

    // Core glow
    this.turretGfx.circle(0, 0, 3)
      .fill({ color: baseColor, alpha: 0.9 });

    // Broken indicator: red exclamation mark (!)
    if (this.isBroken && !this.isRepairing) {
      this.turretGfx.circle(0, -20, 8)
        .fill({ color: 0xFF2233, alpha: 0.95 })
        .stroke({ color: 0xFFFFFF, width: 1.2 });
      this.turretGfx.moveTo(0, -25).lineTo(0, -19)
        .stroke({ color: 0xFFFFFF, width: 2.2 });
      this.turretGfx.circle(0, -16, 1.3)
        .fill({ color: 0xFFFFFF, alpha: 1 });
    }

    // Muzzle flash effect
    if (this.muzzleFlashTimer > 0) {
      this.turretGfx.circle(bx, by, 7)
        .fill({ color: 0xFFFFFF, alpha: 0.9 });
      this.turretGfx.circle(bx, by, 11)
        .fill({ color: baseColor, alpha: 0.5 });
    }
  }

  public destroy() {
    this.container.destroy({ children: true });
  }
}
