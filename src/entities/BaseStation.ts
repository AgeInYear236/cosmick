import { Container, Graphics } from 'pixi.js';
import { sound } from '../audio';
import { ParticleSystem } from './ParticleSystem';

export interface StationUpgrade {
  id: string;
  name: string;
  description: string;
  level: number;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  statBonus: string;
}

export class BaseStation {
  public x: number = 0;
  public y: number = 0;
  public radius: number = 46;

  public maxHp: number = 1000;
  public hp: number = 1000;
  public maxShield: number = 150;
  public shield: number = 150;
  public shieldRegenRate: number = 4; // hp per sec
  public accentColor: number = 0x00F0FF;

  public upgrades: Record<string, StationUpgrade> = {
    orbitSpeed: {
      id: 'orbitSpeed',
      name: 'Ускоритель Орбит',
      description: 'Увеличивает скорость вращения всех орбитальных колец, повышая частоту прохождения башен.',
      level: 1,
      maxLevel: 5,
      baseCost: 180,
      costMultiplier: 1.7,
      statBonus: '+25% к скорости вращения'
    },
    commandCore: {
      id: 'commandCore',
      name: 'Командный Модуль',
      description: 'Усиливает огневую мощь и координацию всех башен на орбитах.',
      level: 1,
      maxLevel: 5,
      baseCost: 260,
      costMultiplier: 1.8,
      statBonus: '+15% к урону всех башен'
    },
    bountyScanner: {
      id: 'bountyScanner',
      name: 'Сканер Обломков',
      description: 'Сбор ценных минералов и утилизация сбитых вражеских кораблей.',
      level: 1,
      maxLevel: 5,
      baseCost: 220,
      costMultiplier: 1.7,
      statBonus: '+20% золота за врагов'
    },
    hullRepair: {
      id: 'hullRepair',
      name: 'Нано-Ремонтники',
      description: 'Автоматическое восстановление обшивки станции и укрепление брони.',
      level: 1,
      maxLevel: 5,
      baseCost: 240,
      costMultiplier: 1.8,
      statBonus: '+120 HP базы, +2.5 ремонт/сек'
    },
    towerEvolve: {
      id: 'towerEvolve',
      name: 'Протокол Эволюции',
      description: 'Открывает доступ к переключению стандартных башен в продвинутые модификации.',
      level: 0,
      maxLevel: 1,
      baseCost: 350,
      costMultiplier: 1,
      statBonus: 'Разблокирует смену типа башен'
    },
    towerRange: {
      id: 'towerRange',
      name: 'Радарная Сеть',
      description: 'Глобально увеличивает радиус атаки всех башен.',
      level: 1,
      maxLevel: 5,
      baseCost: 200,
      costMultiplier: 1.7,
      statBonus: '+10% к дальности всех башен'
    },
    towerTurnSpeed: {
      id: 'towerTurnSpeed',
      name: 'Сервоприводы',
      description: 'Глобально ускоряет поворот турелей всех башен.',
      level: 1,
      maxLevel: 5,
      baseCost: 190,
      costMultiplier: 1.65,
      statBonus: '+25% к скорости поворота башен'
    }
  };

  public container: Container;
  private stationGfx: Graphics;
  private shieldGfx: Graphics;
  private uiGfx: Graphics;

  private rotationAngle: number = 0;
  private hitFlashTimer: number = 0;

  constructor(accentColor: number = 0x00F0FF) {
    this.accentColor = accentColor;
    this.container = new Container();
    this.shieldGfx = new Graphics();
    this.stationGfx = new Graphics();
    this.uiGfx = new Graphics();

    this.container.addChild(this.shieldGfx);
    this.container.addChild(this.stationGfx);
    this.container.addChild(this.uiGfx);
  }

  public setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.container.position.set(x, y);
  }

  public get orbitSpeedMultiplier(): number {
    return 1 + (this.upgrades.orbitSpeed.level - 1) * 0.25;
  }

  public get globalDamageMultiplier(): number {
    return 1 + (this.upgrades.commandCore.level - 1) * 0.15;
  }

  public get goldMultiplier(): number {
    return 1 + (this.upgrades.bountyScanner.level - 1) * 0.20;
  }

  public get rangeMultiplier(): number {
    return 1 + (this.upgrades.towerRange.level - 1) * 0.1;
  }

  public get turnSpeedMultiplier(): number {
    return 1 + (this.upgrades.towerTurnSpeed.level - 1) * 0.25;
  }

  public get canEvolveTowers(): boolean {
    return this.upgrades.towerEvolve.level >= 1;
  }

  public getUpgradeCost(id: string): number {
    const up = this.upgrades[id];
    if (!up || up.level >= up.maxLevel) return 0;
    return Math.round(up.baseCost * Math.pow(up.costMultiplier, up.level - 1));
  }

  public applyUpgrade(id: string): boolean {
    const up = this.upgrades[id];
    if (!up || up.level >= up.maxLevel) return false;
    up.level++;

    if (id === 'shieldGen') {
      this.maxShield += 200;
      this.shield = Math.min(this.maxShield, this.shield + 200);
      this.shieldRegenRate += 10;
    } else if (id === 'hullRepair') {
      this.maxHp += 120;
      this.hp = Math.min(this.maxHp, this.hp + 120);
    }

    sound.playUpgrade();
    return true;
  }

  public takeDamage(amount: number, particles?: ParticleSystem, bypassShield: boolean = false) {
    sound.playStationHit();
    this.hitFlashTimer = 0.2;

    if (!bypassShield && this.shield > 0) {
      this.shield -= amount;
      if (this.shield < 0) {
        this.hp += this.shield;
        this.shield = 0;
      }
    } else {
      this.hp -= amount;
    }

    if (this.hp < 0) this.hp = 0;

    if (particles) {
      particles.createExplosion(this.x, this.y, 0xFF3300, 20);
    }
  }

  public update(dt: number) {
    this.rotationAngle += 0.2 * dt;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
    }

    // Shield Regen
    if (this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + this.shieldRegenRate * dt);
    }

    // Hull Auto Repair (if hullRepair upgraded)
    if (this.upgrades.hullRepair.level > 1 && this.hp < this.maxHp) {
      const repairRate = (this.upgrades.hullRepair.level - 1) * 2.5;
      this.hp = Math.min(this.maxHp, this.hp + repairRate * dt);
    }
  }

  public render() {
    this.stationGfx.clear();
    this.shieldGfx.clear();
    this.uiGfx.clear();

    const isHit = this.hitFlashTimer > 0;
    const coreColor = isHit ? 0xFF0033 : 0x00E5FF;

    // 1. Solar Spoke Arrays (4 cross arms)
    const armCount = 4;
    for (let i = 0; i < armCount; i++) {
      const a = this.rotationAngle + (i * Math.PI) / 2;
      const ax = Math.cos(a) * (this.radius + 6);
      const ay = Math.sin(a) * (this.radius + 6);

      this.stationGfx.moveTo(0, 0).lineTo(ax, ay)
        .stroke({ color: 0x446688, width: 4 });

      // Solar panel paddle
      const px = Math.cos(a) * (this.radius + 12);
      const py = Math.sin(a) * (this.radius + 12);
      this.stationGfx.circle(px, py, 5)
        .fill({ color: 0x003366, alpha: 0.9 })
        .stroke({ color: 0x00A8FF, width: 1.5 });
    }

    // 2. Outer Modular Ring
    this.stationGfx.circle(0, 0, this.radius - 8)
      .fill({ color: 0x0D1B2A, alpha: 0.95 })
      .stroke({ color: 0x2A4B7C, width: 3 });

    // Module pods on ring
    for (let i = 0; i < 8; i++) {
      const ma = -this.rotationAngle * 1.5 + (i * Math.PI) / 4;
      const mx = Math.cos(ma) * (this.radius - 8);
      const my = Math.sin(ma) * (this.radius - 8);
      this.stationGfx.circle(mx, my, 4)
        .fill({ color: 0x1E3A5F, alpha: 1 })
        .stroke({ color: 0x00FFFF, width: 1 });
    }

    // 3. Central Reactor Dome
    this.stationGfx.circle(0, 0, 18)
      .fill({ color: 0x07111E, alpha: 1 })
      .stroke({ color: coreColor, width: 2.5 });

    // Reactor Core Glow
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() * 0.005);
    this.stationGfx.circle(0, 0, 10)
      .fill({ color: coreColor, alpha: pulse });

    // 4. Energy Shield Bubble
    if (this.shield > 0) {
      const shieldRatio = this.shield / this.maxShield;
      const bubbleRadius = this.radius + 18;
      this.shieldGfx.circle(0, 0, bubbleRadius)
        .stroke({ color: 0x00C8FF, width: 2, alpha: 0.4 + 0.4 * shieldRatio })
        .fill({ color: 0x0099FF, alpha: 0.08 * shieldRatio });
    }

    // 5. HP & Shield Bars (Above station)
    const barW = 70;
    const barH = 5;
    const barY = -this.radius - 28;

    // HP background
    this.uiGfx.rect(-barW / 2, barY, barW, barH)
      .fill({ color: 0x111111, alpha: 0.85 });

    const hpRatio = Math.max(0, this.hp / this.maxHp);
    const hpColor = hpRatio > 0.5 ? 0x00FF88 : (hpRatio > 0.25 ? 0xFFAA00 : 0xFF2233);
    this.uiGfx.rect(-barW / 2, barY, barW * hpRatio, barH)
      .fill({ color: hpColor, alpha: 0.95 });

    // Shield Bar
    if (this.maxShield > 0) {
      const shRatio = Math.max(0, this.shield / this.maxShield);
      this.uiGfx.rect(-barW / 2, barY - 6, barW, 3)
        .fill({ color: 0x111111, alpha: 0.75 });
      this.uiGfx.rect(-barW / 2, barY - 6, barW * shRatio, 3)
        .fill({ color: 0x00D9FF, alpha: 0.95 });
    }
  }

  public reset() {
    this.hp = this.maxHp;
    this.shield = this.maxShield;
  }
}
