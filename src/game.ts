import { Application, Container } from 'pixi.js';
import { BaseStation } from './entities/BaseStation';
import { Orbit, OrbitSlot } from './entities/Orbit';
import { Tower } from './entities/Tower';
import { Enemy } from './entities/Enemy';
import { ProjectileManager } from './entities/Projectile';
import { ParticleSystem } from './entities/ParticleSystem';
import { WaveManager } from './systems/WaveManager';
import { GameUI } from './ui/GameUI';
import { TowerType, EnemyType } from './types';
import { TOWER_CONFIGS } from './config/towers';
import { sound } from './audio';
import { distance } from './math';

export class Game {
  public app!: Application;
  private rootElement: HTMLElement;
  private uiRootElement: HTMLElement;
  private ui!: GameUI;

  // Scene containers
  private worldContainer!: Container;
  private bgLayer!: Container;
  private orbitLayer!: Container;
  private arcLayer!: Container;
  private enemyLayer!: Container;
  private towerLayer!: Container;
  private projectileLayer!: Container;
  private particleLayer!: Container;

  // Game Systems & Entities
  public baseStation!: BaseStation;
  public orbits: Orbit[] = [];
  public waveManager!: WaveManager;
  public projectiles!: ProjectileManager;
  public particles!: ParticleSystem;

  // Game State
  public gold: number = 320;
  public score: number = 0;
  public enemiesKilled: number = 0;
  public totalDamageDealt: number = 0;
  public gameSpeed: number = 1;
  public isGameOver: boolean = false;
  public isStarted: boolean = false;
  private cameraZoom: number = 1.0;

  public selectedSlot: OrbitSlot | null = null;
  public hoveredSlot: OrbitSlot | null = null;

  constructor(rootElement: HTMLElement, uiRootElement: HTMLElement) {
    this.rootElement = rootElement;
    this.uiRootElement = uiRootElement;
  }

  public async init() {
    this.app = new Application();
    await this.app.init({
      resizeTo: window,
      antialias: true,
      backgroundColor: 0x050813,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true
    });

    this.rootElement.appendChild(this.app.canvas);

    // Setup containers
    this.worldContainer = new Container();
    this.bgLayer = new Container();
    this.orbitLayer = new Container();
    this.arcLayer = new Container();
    this.enemyLayer = new Container();
    this.towerLayer = new Container();
    this.projectileLayer = new Container();
    this.particleLayer = new Container();

    this.app.stage.addChild(this.bgLayer);
    this.app.stage.addChild(this.worldContainer);

    this.worldContainer.addChild(this.orbitLayer);
    this.worldContainer.addChild(this.arcLayer);
    this.worldContainer.addChild(this.enemyLayer);
    this.worldContainer.addChild(this.towerLayer);
    this.worldContainer.addChild(this.projectileLayer);
    this.worldContainer.addChild(this.particleLayer);

    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const cx = w / 2;
    const cy = h / 2;

    // Initialize systems
    this.particles = new ParticleSystem(w, h);
    this.bgLayer.addChild(this.particles.bgContainer);
    this.particleLayer.addChild(this.particles.container);

    this.projectiles = new ProjectileManager();
    this.projectileLayer.addChild(this.projectiles.container);

    this.baseStation = new BaseStation();
    this.baseStation.setPosition(cx, cy);
    this.towerLayer.addChild(this.baseStation.container);

    // Setup 3 Concentric Orbits
    this.initOrbits();

    // Wave Manager
    this.waveManager = new WaveManager();

    // UI
    this.ui = new GameUI(this.uiRootElement, {
      onStartGame: () => { this.isStarted = true; },
      onReturnToMenu: () => { this.restartGame(); this.isStarted = false; },
      onBuildTower: (slot, type) => this.buildTower(slot, type),
      onUpgradeTower: (tower) => this.upgradeTower(tower),
      onChangeTowerType: (tower, newType) => this.changeTowerType(tower, newType),
      onRepairTower: (tower) => this.repairTower(tower),
      onSellTower: (tower) => this.sellTower(tower),
      onUpgradeStation: (upId) => this.upgradeStation(upId),
      onStartWave: () => this.handleStartWave(),
      onSetGameSpeed: (speed) => { this.gameSpeed = speed; },
      onRestart: () => this.restartGame()
    });

    // Event listeners
    this.setupInteractions();
    window.addEventListener('resize', () => this.handleResize());

    // Main Game Loop Ticker
    this.app.ticker.add((ticker) => {
      const dt = (ticker.deltaTime / 60) * this.gameSpeed;
      if (dt > 0 && !this.isGameOver && this.isStarted) {
        this.update(dt);
      }
      this.render();
    });
  }

  private initOrbits() {
    this.orbits = [
      // Orbit 0 (Inner): 3 slots, clockwise
      new Orbit({
        index: 0,
        radius: 210,
        slotCount: 3,
        baseAngularSpeed: 0.32,
        color: 0x00E5FF
      }),
      // Orbit 1 (Mid): 5 slots, counter-clockwise
      new Orbit({
        index: 1,
        radius: 390,
        slotCount: 5,
        baseAngularSpeed: -0.20,
        color: 0x38BDF8
      }),
      // Orbit 2 (Outer): 7 slots, clockwise
      new Orbit({
        index: 2,
        radius: 580,
        slotCount: 7,
        baseAngularSpeed: 0.12,
        color: 0x818CF8
      })
    ];

    for (const orbit of this.orbits) {
      this.orbitLayer.addChild(orbit.container);
    }
  }

  private setupInteractions() {
    const canvas = this.app.canvas;

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let foundSlot: OrbitSlot | null = null;
      for (const orbit of this.orbits) {
        const slot = orbit.getSlotAt(mouseX, mouseY, 20);
        if (slot) {
          foundSlot = slot;
          break;
        }
      }

      // Check hover on base station
      const distToBase = distance(mouseX, mouseY, this.baseStation.x, this.baseStation.y);
      const isBaseHovered = distToBase <= this.baseStation.radius + 6;

      for (const orbit of this.orbits) {
        for (const s of orbit.slots) {
          s.hovered = (foundSlot?.id === s.id);
        }
      }

      this.hoveredSlot = foundSlot;
      canvas.style.cursor = (foundSlot || isBaseHovered) ? 'pointer' : 'default';
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.cameraZoom = Math.max(0.25, Math.min(1.5, this.cameraZoom - e.deltaY * 0.001));
    }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const mouseX = (screenX - this.baseStation.x) / this.cameraZoom + this.baseStation.x;
      const mouseY = (screenY - this.baseStation.y) / this.cameraZoom + this.baseStation.y;

      // 1. Check if clicked Base Station
      const distToBase = distance(mouseX, mouseY, this.baseStation.x, this.baseStation.y);
      if (distToBase <= this.baseStation.radius + 8) {
        this.selectedSlot = null;
        this.ui.closeAllModals();
        this.ui.openStationModal(this.baseStation, this.gold);
        return;
      }

      // 2. Check if clicked any orbit slot
      let clickedSlot: OrbitSlot | null = null;
      for (const orbit of this.orbits) {
        const s = orbit.getSlotAt(mouseX, mouseY, 22);
        if (s) {
          clickedSlot = s;
          break;
        }
      }

      if (clickedSlot) {
        this.selectedSlot = clickedSlot;
        if (!clickedSlot.tower) {
          this.ui.openBuildPanel(clickedSlot, this.gold);
        } else {
          this.ui.openTowerPanel(clickedSlot.tower, this.gold, this.baseStation.canEvolveTowers);
        }
      } else {
        // Clicked outside: close active panels
        this.selectedSlot = null;
        this.ui.closeAllModals();
      }
    });
  }

  public buildTower(slot: OrbitSlot, type: TowerType) {
    const config = TOWER_CONFIGS[type];
    if (this.gold < config.baseCost || slot.tower !== null) return;

    this.gold -= config.baseCost;
    const tower = new Tower(`tower_${slot.id}_${Date.now()}`, config);
    slot.tower = tower;
    this.towerLayer.addChild(tower.container);

    sound.playUpgrade();
    this.particles.createExplosion(slot.x, slot.y, config.color, 14);
    this.particles.showFloatingText(slot.x, slot.y - 15, `-${config.baseCost} ◈`, '#FF9900');
  }

  public upgradeTower(tower: Tower) {
    const cost = tower.upgradeCost;
    if (this.gold < cost) return;

    if (tower.upgrade()) {
      this.gold -= cost;
      sound.playUpgrade();
      this.particles.createExplosion(tower.x, tower.y, tower.config.color, 18);
      this.particles.showFloatingText(tower.x, tower.y - 20, `УР. ${tower.level}!`, '#00FFCC', 16);
    }
  }

  public changeTowerType(tower: Tower, newType: TowerType) {
    if (!this.baseStation.canEvolveTowers) return;
    const switchCost = 50;
    if (this.gold < switchCost) return;

    this.gold -= switchCost;
    tower.changeType(TOWER_CONFIGS[newType]);
    sound.playUpgrade();
    this.particles.createExplosion(tower.x, tower.y, tower.config.color, 18);
    this.particles.showFloatingText(tower.x, tower.y - 20, `${tower.config.name}`, '#00F0FF', 14);
  }

  public repairTower(tower: Tower) {
    if (!tower.isBroken || tower.isRepairing) return;
    const cost = tower.repairCost;
    if (this.gold < cost) return;
    this.gold -= cost;
    tower.startRepair();
    sound.playUpgrade();
  }

  public sellTower(tower: Tower) {
    // Find slot
    for (const orbit of this.orbits) {
      for (const slot of orbit.slots) {
        if (slot.tower === tower) {
          const refund = tower.sellRefund;
          this.gold += refund;
          sound.playCoin();
          this.particles.createExplosion(slot.x, slot.y, 0xFFCC00, 15);
          this.particles.showFloatingText(slot.x, slot.y - 15, `+${refund} ◈`, '#FFD700');

          this.towerLayer.removeChild(tower.container);
          tower.destroy();
          slot.tower = null;
          this.selectedSlot = null;
          return;
        }
      }
    }
  }

  public upgradeStation(upgradeId: string) {
    const cost = this.baseStation.getUpgradeCost(upgradeId);
    if (this.gold < cost) return;

    if (this.baseStation.applyUpgrade(upgradeId)) {
      this.gold -= cost;
      this.particles.createExplosion(this.baseStation.x, this.baseStation.y, 0x00E5FF, 25);
      this.particles.showFloatingText(
        this.baseStation.x,
        this.baseStation.y - 30,
        `МОДЕРНИЗАЦИЯ!`,
        '#00E5FF',
        18
      );
    }
  }

  public handleStartWave() {
    const bonus = this.waveManager.skipBreak();
    if (bonus > 0) {
      this.gold += bonus;
      sound.playCoin();
      this.particles.showFloatingText(
        this.baseStation.x,
        this.baseStation.y - 50,
        `БОНУС: +${bonus} ◈`,
        '#FFD700',
        16
      );
    }
  }

  private handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.app.renderer.resize(w, h);
    const cx = w / 2;
    const cy = h / 2;

    this.baseStation.setPosition(cx, cy);
    this.worldContainer.pivot.set(cx, cy);
    this.worldContainer.position.set(cx, cy);
    this.worldContainer.scale.set(this.cameraZoom);
    for (const orbit of this.orbits) {
      orbit.update(0, 1, cx, cy);
    }
    this.particles.resize(w, h);
  }

  private update(dt: number) {
    const cx = this.baseStation.x;
    const cy = this.baseStation.y;

    // Gentle camera zoom-out over time & apply world zoom
    if (this.waveManager.waveInProgress) {
      this.cameraZoom = Math.max(0.3, this.cameraZoom - dt * 0.0025);
    }
    this.worldContainer.pivot.set(cx, cy);
    this.worldContainer.position.set(cx, cy);
    this.worldContainer.scale.set(this.cameraZoom);

    // 1. Update Base Station
    this.baseStation.update(dt);
    if (this.baseStation.hp <= 0 && !this.isGameOver) {
      this.isGameOver = true;
      sound.playEnemyDeath(true);
      this.particles.createExplosion(cx, cy, 0xFF3300, 50);
      const finalScore = this.waveManager.currentWave * 250 + this.enemiesKilled * 15 + Math.round(this.totalDamageDealt * 0.1);
      this.score = finalScore;
      this.ui.showGameOver(this.waveManager.currentWave, this.enemiesKilled, this.totalDamageDealt, finalScore);
      return;
    }

    // 2. Update Orbits & Towers
    const orbitSpeedMult = this.baseStation.orbitSpeedMultiplier;
    const dmgMult = this.baseStation.globalDamageMultiplier;

    for (const orbit of this.orbits) {
      orbit.update(dt, orbitSpeedMult, cx, cy);

      for (const slot of orbit.slots) {
        if (slot.tower) {
          slot.tower.update(
            dt,
            this.waveManager.activeEnemies,
            dmgMult,
            this.projectiles,
            this.particles,
            this.baseStation.rangeMultiplier,
            this.baseStation.turnSpeedMultiplier
          );
        }
      }
    }

    // 3. Update Wave Manager & Spawning
    const spawnDist = Math.max(cx, cy) + 120;
    this.waveManager.update(
      dt,
      cx,
      cy,
      spawnDist,
      (enemy) => {
        this.enemyLayer.addChild(enemy.container);
      },
      (waveReward) => {
        // Wave cleared bounty
        const totalReward = Math.round(waveReward * this.baseStation.goldMultiplier);
        this.gold += totalReward;
        sound.playCoin();
        this.particles.showFloatingText(cx, cy - 60, `ВОЛНА ЗАЧИЩЕНА! +${totalReward} ◈`, '#00FF66', 18);
      }
    );

    // 4. Update Enemies
    const enemies = this.waveManager.activeEnemies;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.type === EnemyType.SABOTEUR) {
        let nearestTower: any = null;
        let minDist = Infinity;
        for (const orbit of this.orbits) {
          for (const slot of orbit.slots) {
            if (slot.tower && !slot.tower.isBroken) {
              const d = distance(e.x, e.y, slot.tower.x, slot.tower.y);
              if (d < minDist) {
                minDist = d;
                nearestTower = slot.tower;
              }
            }
          }
        }
        if (nearestTower) {
          const ang = Math.atan2(nearestTower.y - e.y, nearestTower.x - e.x);
          e.x += Math.cos(ang) * e.speed * dt;
          e.y += Math.sin(ang) * e.speed * dt;
          e.angle = ang;
          e.container.position.set(e.x, e.y);
          e.container.rotation = ang;
          if (minDist <= 18) {
            nearestTower.hitBySaboteur();
            e.reachedBase = true;
            this.particles.createExplosion(e.x, e.y, 0x94A3B8, 6);
          }
        } else {
          e.update(dt, cx, cy, this.baseStation.radius);
        }
      } else {
        e.update(dt, cx, cy, this.baseStation.radius);
      }

      // Boss mechanics
      if (!e.isDead && e.bossMechanic === 'summoner') {
        e.bossTimer += dt;
        if (e.bossTimer >= 3.5) {
          e.bossTimer = 0;
          const summonType = Math.random() < 0.65 ? EnemyType.SWARM : EnemyType.SHIELDED;
          this.waveManager.spawnMinionAt(
            summonType,
            e.spawnAngle + (Math.random() - 0.5) * 0.3,
            e.currentDist,
            (minion) => this.enemyLayer.addChild(minion.container)
          );
        }
      } else if (!e.isDead && e.bossMechanic === 'portal') {
        while (e.hp / e.maxHp <= e.nextPortalHpRatio && e.nextPortalHpRatio > 0) {
          e.nextPortalHpRatio -= 0.1;
          const pool = [EnemyType.SWARM, EnemyType.SHIELDED, EnemyType.STEALTH];
          for (let k = 0; k < 2; k++) {
            const randType = pool[Math.floor(Math.random() * pool.length)];
            this.waveManager.spawnMinionAt(
              randType,
              e.spawnAngle + (k === 0 ? -0.15 : 0.15),
              e.currentDist,
              (minion) => this.enemyLayer.addChild(minion.container)
            );
          }
          this.particles.showFloatingText(e.x, e.y - 25, 'ПОРТАЛ!', '#CC33FF', 14);
          e.spawnAngle = Math.random() * Math.PI * 2;
        }
      }

      if (e.reachedBase) {
        // Enemy breached base station!
        this.baseStation.takeDamage(e.baseDamage, this.particles, e.isBoss);
        this.enemyLayer.removeChild(e.container);
        e.destroy();
        this.waveManager.removeEnemy(e);
      } else if (e.isDead) {
        if (e.bossMechanic === 'splitter' && e.splitGeneration < 2) {
          const nextGen = e.splitGeneration + 1;
          for (const offset of [-0.25, 0, 0.25]) {
            this.waveManager.spawnMinionAt(
              EnemyType.ARMORED,
              e.spawnAngle + offset,
              e.currentDist,
              (minion) => this.enemyLayer.addChild(minion.container),
              {
                name: `Осколок Гидры (${nextGen})`,
                hp: Math.max(40, Math.round(e.maxHp * 0.35)),
                speed: e.speed + 8,
                size: nextGen === 1 ? 18 : 12,
                goldValue: 15,
                isBoss: false,
                bossMechanic: 'splitter',
                splitGeneration: nextGen
              }
            );
          }
        }
        // Enemy killed by towers!
        this.enemiesKilled++;
        const bounty = Math.round(e.goldValue * this.baseStation.goldMultiplier);
        this.gold += bounty;
        sound.playCoin();
        sound.playEnemyDeath(e.isBoss);

        this.particles.createExplosion(e.x, e.y, e.isBoss ? 0xFF9900 : 0x00FFCC, e.isBoss ? 35 : 16);
        this.particles.showFloatingText(e.x, e.y - 10, `+${bounty} ◈`, '#FFD700', e.isBoss ? 16 : 13);

        this.enemyLayer.removeChild(e.container);
        e.destroy();
        this.waveManager.removeEnemy(e);
      }
    }

    // 5. Update Projectiles
    this.projectiles.update(dt, enemies, this.particles);

    // 6. Update Particles & Stars
    this.particles.update(dt, this.app.screen.width, this.app.screen.height);

    // 7. Update UI HUD
    this.score = this.waveManager.currentWave * 250 + this.enemiesKilled * 15 + Math.round(this.totalDamageDealt * 0.1);
    this.ui.updateHud(
      this.baseStation,
      this.gold,
      this.waveManager.currentWave,
      this.waveManager.enemiesRemaining,
      this.waveManager.isBreak,
      this.waveManager.waveBreakTimer,
      this.waveManager.getNextWavePreview(),
      this.score
    );
  }

  private render() {
    const cx = this.baseStation.x;
    const cy = this.baseStation.y;

    // Render Stars & Particles
    this.particles.render();

    // Render Orbits
    for (const orbit of this.orbits) {
      orbit.render(cx, cy, this.selectedSlot?.id || null);

      // Render Towers on orbit
      for (const slot of orbit.slots) {
        if (slot.tower) {
          const isSlotActive = this.selectedSlot?.id === slot.id || this.hoveredSlot?.id === slot.id;
          slot.tower.render(isSlotActive);
        }
      }
    }

    // Render Enemies
    for (const enemy of this.waveManager.activeEnemies) {
      enemy.render();
    }

    // Render Projectiles
    this.projectiles.render();

    // Render Base Station
    this.baseStation.render();
  }

  public restartGame() {
    this.isGameOver = false;
    this.gold = 320;
    this.score = 0;
    this.enemiesKilled = 0;
    this.totalDamageDealt = 0;
    this.gameSpeed = 1;

    // Clear enemies & projectiles & particles
    this.waveManager.clear();
    this.projectiles.clear();
    this.particles.clear();

    // Clear towers from slots
    for (const orbit of this.orbits) {
      for (const slot of orbit.slots) {
        if (slot.tower) {
          this.towerLayer.removeChild(slot.tower.container);
          slot.tower.destroy();
          slot.tower = null;
        }
      }
    }

    this.baseStation.reset();
    this.cameraZoom = 1.0;
    this.selectedSlot = null;
    this.ui.closeAllModals();
    this.ui.hideGameOver();
  }
}
