import { Container, Graphics, Text } from 'pixi.js';
import { EnemyType } from '../types';
import { distance } from '../math';

export interface EnemyConfig {
  type: EnemyType;
  name: string;
  hp: number;
  speed: number;
  goldValue: number;
  baseDamage: number;
  color: number;
  size: number;
  isBoss?: boolean;
  bossMechanic?: 'tank50' | 'summoner' | 'splitter' | 'portal';
  splitGeneration?: number;
}

export class Enemy {
  public id: string;
  public type: EnemyType;
  public x: number = 0;
  public y: number = 0;
  public angle: number = 0; // flight heading
  public hp: number;
  public maxHp: number;
  public shield: number = 0;
  public maxShield: number = 0;
  public speed: number;
  public goldValue: number;
  public baseDamage: number;
  public isBoss: boolean = false;
  public isDead: boolean = false;
  public reachedBase: boolean = false;
  public targetBaseIndex: number = 0;
  public bossMechanic?: 'tank50' | 'summoner' | 'splitter' | 'portal';
  public splitGeneration: number = 0;
  public bossTimer: number = 0;
  public nextPortalHpRatio: number = 0.9;
  public distanceToCenter: number = 0;

  public container: Container;
  private shipGfx: Graphics;
  private uiGfx: Graphics;
  private bossHpText?: Text;

  public spawnAngle: number;
  private spawnDist: number;
  public currentDist: number;
  private wobblePhase: number = Math.random() * Math.PI * 2;
  private wobbleSpeed: number = 2 + Math.random() * 2;
  private wobbleAmplitude: number = 8 + Math.random() * 12;
  private hitFlashTimer: number = 0;

  constructor(id: string, config: EnemyConfig, spawnAngle: number, spawnDist: number) {
    this.id = id;
    this.type = config.type;
    this.maxHp = config.hp;
    this.hp = config.hp;
    this.speed = config.speed;
    this.goldValue = config.goldValue;
    this.baseDamage = config.baseDamage;
    this.isBoss = !!config.isBoss;
    this.bossMechanic = config.bossMechanic;
    this.splitGeneration = config.splitGeneration || 0;

    if (this.type === EnemyType.SHIELDED) {
      this.maxShield = Math.round(config.hp * 0.6);
      this.shield = this.maxShield;
    }

    this.spawnAngle = spawnAngle;
    this.spawnDist = spawnDist;
    this.currentDist = spawnDist;

    this.container = new Container();
    this.shipGfx = new Graphics();
    this.uiGfx = new Graphics();
    this.container.addChild(this.shipGfx);
    this.container.addChild(this.uiGfx);

    if (this.isBoss) {
      this.bossHpText = new Text({
        text: `${Math.ceil(this.hp)} / ${this.maxHp}`,
        style: {
          fontFamily: 'monospace',
          fontSize: 11,
          fontWeight: 'bold',
          fill: 0xFFFFFF,
          stroke: { color: 0x000000, width: 3 },
        },
      });
      this.bossHpText.anchor.set(0.5, 0);
      this.bossHpText.y = 24;
      this.container.addChild(this.bossHpText);
    }
  }

  public update(dt: number, centerX: number, centerY: number, stationRadius: number) {
    if (this.isDead || this.reachedBase) return;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
    }

    // Radial progress towards center
    this.currentDist -= this.speed * dt;
    this.wobblePhase += this.wobbleSpeed * dt;

    // Subtle sinusoidal wobble perpendicular to approach vector
    const perpAngle = this.spawnAngle + Math.PI / 2;
    const wobbleOffset = Math.sin(this.wobblePhase) * this.wobbleAmplitude;

    this.x = centerX + Math.cos(this.spawnAngle) * this.currentDist + Math.cos(perpAngle) * wobbleOffset;
    this.y = centerY + Math.sin(this.spawnAngle) * this.currentDist + Math.sin(perpAngle) * wobbleOffset;

    // Heading points towards center station
    this.angle = Math.atan2(centerY - this.y, centerX - this.x);
    this.distanceToCenter = distance(this.x, this.y, centerX, centerY);

    this.container.position.set(this.x, this.y);

    // Collision with base station
    if (this.distanceToCenter <= stationRadius + 8) {
      this.reachedBase = true;
      this.isDead = true;
    }
  }

  public takeDamage(amount: number): boolean {
    if (this.isDead) return false;

    if (this.bossMechanic === 'tank50' || this.bossMechanic === 'splitter') {
      amount = Math.max(1, Math.round(amount * 0.5));
    }
    this.hitFlashTimer = 0.08;

    if (this.shield > 0) {
      this.shield -= amount;
      if (this.shield < 0) {
        this.hp += this.shield;
        this.shield = 0;
      }
    } else {
      this.hp -= amount;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
      return true; // Fatal blow
    }
    return false;
  }

  public render() {
    if (this.isDead) return;

    this.shipGfx.clear();
    this.shipGfx.rotation = this.angle;

    const flash = this.hitFlashTimer > 0;

    switch (this.type) {
      case EnemyType.SWARM: // Agile dart
        const sColor = flash ? 0xFFFFFF : 0x00FFCC;
        this.shipGfx.moveTo(8, 0)
          .lineTo(-6, -5)
          .lineTo(-3, 0)
          .lineTo(-6, 5)
          .closePath()
          .fill({ color: sColor, alpha: 0.9 })
          .stroke({ color: 0xFFFFFF, width: 1 });
        // Engine glow
        this.shipGfx.circle(-5, 0, 2)
          .fill({ color: 0x00FFFF, alpha: 0.8 });
        break;

      case EnemyType.SHIELDED: // Hexagonal Corvette with blue shield
        const shColor = flash ? 0xFFFFFF : 0x3388FF;
        this.shipGfx.moveTo(11, 0)
          .lineTo(3, -9)
          .lineTo(-9, -7)
          .lineTo(-5, 0)
          .lineTo(-9, 7)
          .lineTo(3, 9)
          .closePath()
          .fill({ color: 0x112244, alpha: 0.95 })
          .stroke({ color: shColor, width: 2 });
        // Shield bubble if active
        if (this.shield > 0) {
          const shieldAlpha = 0.3 + 0.3 * (this.shield / this.maxShield);
          this.shipGfx.circle(0, 0, 16)
            .stroke({ color: 0x55AAFF, width: 1.5, alpha: shieldAlpha })
            .fill({ color: 0x0088FF, alpha: 0.1 });
        }
        break;

      case EnemyType.ARMORED: {
        if (this.isBoss && this.bossMechanic === 'tank50') {
          const c = flash ? 0xFFFFFF : 0xFF3322;
          this.shipGfx.moveTo(28, 0).lineTo(10, -18).lineTo(-22, -16).lineTo(-16, 0).lineTo(-22, 16).lineTo(10, 18).closePath()
            .fill({ color: 0x2A0805, alpha: 0.96 }).stroke({ color: c, width: 3 });
          this.shipGfx.rect(-12, -10, 22, 20).fill({ color: c, alpha: 0.28 }).stroke({ color: 0xFFAA33, width: 1.5 });
          this.shipGfx.circle(4, 0, 5).fill({ color: 0xFFDD44, alpha: 0.95 });
        } else if (this.isBoss && this.bossMechanic === 'summoner') {
          const c = flash ? 0xFFFFFF : 0xFFAA00;
          this.shipGfx.moveTo(22, 0).lineTo(4, -24).lineTo(-20, -18).lineTo(-12, 0).lineTo(-20, 18).lineTo(4, 24).closePath()
            .fill({ color: 0x261A04, alpha: 0.96 }).stroke({ color: c, width: 2.5 });
          this.shipGfx.circle(0, 0, 11).stroke({ color: 0xFFEE66, width: 1.8, alpha: 0.85 });
          this.shipGfx.circle(0, 0, 5).fill({ color: c, alpha: 0.95 });
        } else if (this.isBoss && this.bossMechanic === 'splitter') {
          const c = flash ? 0xFFFFFF : 0x22FF88;
          this.shipGfx.moveTo(24, 0).lineTo(6, -20).lineTo(-18, -14).lineTo(-10, 0).lineTo(-18, 14).lineTo(6, 20).closePath()
            .fill({ color: 0x062414, alpha: 0.96 }).stroke({ color: c, width: 2.5 });
          this.shipGfx.circle(6, -7, 4).fill({ color: c, alpha: 0.9 });
          this.shipGfx.circle(6, 7, 4).fill({ color: c, alpha: 0.9 });
          this.shipGfx.circle(-6, 0, 4.5).fill({ color: 0xAAFFCC, alpha: 0.95 });
        } else if (this.isBoss && this.bossMechanic === 'portal') {
          const c = flash ? 0xFFFFFF : 0xCC33FF;
          this.shipGfx.circle(0, 0, 22).stroke({ color: 0x00F0FF, width: 2, alpha: 0.75 });
          this.shipGfx.moveTo(26, 0).lineTo(0, -18).lineTo(-22, 0).lineTo(0, 18).closePath()
            .fill({ color: 0x1A062E, alpha: 0.96 }).stroke({ color: c, width: 2.8 });
          this.shipGfx.circle(0, 0, 7).fill({ color: 0x00F0FF, alpha: 0.9 });
        } else {
          const arColor = flash ? 0xFFFFFF : 0xFF5522;
          const bScale = this.isBoss ? 1.5 : 1.0;
          this.shipGfx.rect(-12 * bScale, -8 * bScale, 24 * bScale, 16 * bScale)
            .fill({ color: 0x221105, alpha: 0.95 })
            .stroke({ color: arColor, width: 2.2 });
          this.shipGfx.moveTo(12 * bScale, 0)
            .lineTo(0, -9 * bScale)
            .lineTo(0, 9 * bScale)
            .closePath()
            .fill({ color: arColor, alpha: 0.7 });
        }
        break;
      }

      case EnemyType.STEALTH: // Phase-shift diamond
        const stColor = flash ? 0xFFFFFF : 0xCC33FF;
        this.shipGfx.moveTo(12, 0)
          .lineTo(0, -7)
          .lineTo(-10, 0)
          .lineTo(0, 7)
          .closePath()
          .fill({ color: 0x330044, alpha: 0.85 })
          .stroke({ color: stColor, width: 1.8, alpha: 0.9 });
        // Core phase pulse
        this.shipGfx.circle(0, 0, 3)
          .fill({ color: 0xFF66FF, alpha: 0.9 });
        break;
    }

    // Health Bar
    this.uiGfx.clear();
    const barW = this.isBoss ? 36 : 22;
    const barH = 3;
    const barY = -(this.isBoss ? 20 : 13);
    const hpRatio = Math.max(0, this.hp / this.maxHp);

    // Background
    this.uiGfx.rect(-barW / 2, barY, barW, barH)
      .fill({ color: 0x222222, alpha: 0.75 });

    // HP Fill
    const hpColor = hpRatio > 0.5 ? 0x00FF66 : (hpRatio > 0.25 ? 0xFFAA00 : 0xFF2233);
    this.uiGfx.rect(-barW / 2, barY, barW * hpRatio, barH)
      .fill({ color: hpColor, alpha: 0.9 });

    // Shield Bar if applicable
    if (this.maxShield > 0 && this.shield > 0) {
      const shRatio = Math.max(0, this.shield / this.maxShield);
      this.uiGfx.rect(-barW / 2, barY - 3, barW * shRatio, 2)
        .fill({ color: 0x00CCFF, alpha: 0.95 });
    }

    if (this.bossHpText) {
      this.bossHpText.text = `${Math.ceil(this.hp)} / ${this.maxHp}`;
    }
  }

  public destroy() {
    this.container.destroy({ children: true });
  }
}
