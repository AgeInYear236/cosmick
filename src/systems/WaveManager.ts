import { Enemy, EnemyConfig } from '../entities/Enemy';
import { EnemyType } from '../types';
import { ENEMY_NAMES } from '../config/towers';
import { sound } from '../audio';

export interface WaveGroup {
  type: EnemyType;
  count: number;
  interval: number;
  spawnTimer: number;
  spawned: number;
  targetBaseIndex?: number;
}

export interface WaveDefinition {
  waveNumber: number;
  groups: WaveGroup[];
  isBossWave: boolean;
  bountyReward: number;
}

export class WaveManager {
  public currentWave: number = 0;
  public waveInProgress: boolean = false;
  public waveBreakTimer: number = 0;
  public waveBreakDuration: number = 10;
  public activeEnemies: Enemy[] = [];

  private currentWaveDef: WaveDefinition | null = null;
  private pendingGroups: WaveGroup[] = [];
  private enemyIdCounter: number = 0;
  private bossSpawnedForWave: number = 0;

  constructor() {
    this.waveBreakTimer = 5; // Initial prep time
  }

  public get isBreak(): boolean {
    return !this.waveInProgress && this.waveBreakTimer > 0;
  }

  public get enemiesRemaining(): number {
    let pendingCount = 0;
    for (const g of this.pendingGroups) {
      pendingCount += (g.count - g.spawned);
    }
    return pendingCount + this.activeEnemies.length;
  }

  public startNextWave(onWaveStart?: (wave: number) => void, baseCount: number = 1) {
    this.currentWave++;
    this.waveInProgress = true;
    this.waveBreakTimer = 0;
    this.currentWaveDef = this.generateWave(this.currentWave);
    this.pendingGroups = [];
    for (let b = 0; b < Math.max(1, baseCount); b++) {
      const cloned: WaveGroup[] = JSON.parse(JSON.stringify(this.currentWaveDef.groups));
      for (const g of cloned) {
        g.targetBaseIndex = b;
      }
      this.pendingGroups.push(...cloned);
    }

    sound.playWaveAlert();
    if (onWaveStart) onWaveStart(this.currentWave);
  }

  public skipBreak(onWaveStart?: (wave: number) => void, baseCount: number = 1): number {
    if (this.waveInProgress) return 0;
    const bonusGold = Math.max(10, Math.round(this.waveBreakTimer * 4));
    this.startNextWave(onWaveStart, baseCount);
    return bonusGold;
  }

  private generateWave(wave: number): WaveDefinition {
    const isBoss = wave % 5 === 0;
    const groups: WaveGroup[] = [];
    const scale = Math.pow(1.15, wave - 1);

    if (wave === 1) {
      // Intro to Swarm (Countered by Pulse Laser)
      groups.push({
        type: EnemyType.SWARM,
        count: 10,
        interval: 1.2,
        spawnTimer: 0,
        spawned: 0
      });
    } else if (wave === 2) {
      // More Swarm before introducing Shielded
      groups.push({
        type: EnemyType.SWARM,
        count: 14,
        interval: 1.0,
        spawnTimer: 0,
        spawned: 0
      });
    } else if (wave === 3) {
      // Intro to Shielded (Countered by Ion Cannon)
      groups.push({
        type: EnemyType.SWARM,
        count: 10,
        interval: 1.0,
        spawnTimer: 0,
        spawned: 0
      });
      groups.push({
        type: EnemyType.SHIELDED,
        count: 4,
        interval: 1.8,
        spawnTimer: 1.5,
        spawned: 0
      });
    } else if (wave === 4) {
      // Swarm + Shielded
      groups.push({
        type: EnemyType.SWARM,
        count: 12,
        interval: 0.9,
        spawnTimer: 0,
        spawned: 0
      });
      groups.push({
        type: EnemyType.SHIELDED,
        count: 6,
        interval: 1.5,
        spawnTimer: 1.5,
        spawned: 0
      });
    } else if (isBoss) {
      // Boss Flagship wave
      groups.push({
        type: EnemyType.ARMORED,
        count: 1, // Boss unit
        interval: 1,
        spawnTimer: 0,
        spawned: 0
      });
      groups.push({
        type: EnemyType.SHIELDED,
        count: 8 + wave,
        interval: 1.0,
        spawnTimer: 1.0,
        spawned: 0
      });
      groups.push({
        type: EnemyType.SWARM,
        count: 16 + wave * 2,
        interval: 0.6,
        spawnTimer: 2.0,
        spawned: 0
      });
    } else {
      // Multi-composition tactical mixed waves
      const swarmCount = Math.floor(10 + wave * 2.2);
      const shieldCount = Math.floor(6 + wave * 1.5);
      const armorCount = Math.floor(4 + wave * 1.1);
      const stealthCount = Math.floor(5 + wave * 1.3);

      groups.push({
        type: EnemyType.SWARM,
        count: swarmCount,
        interval: Math.max(0.4, 0.9 - wave * 0.03),
        spawnTimer: 0,
        spawned: 0
      });
      groups.push({
        type: EnemyType.SHIELDED,
        count: shieldCount,
        interval: Math.max(0.6, 1.3 - wave * 0.03),
        spawnTimer: 1.2,
        spawned: 0
      });
      groups.push({
        type: EnemyType.ARMORED,
        count: armorCount,
        interval: Math.max(0.8, 1.8 - wave * 0.03),
        spawnTimer: 2.5,
        spawned: 0
      });
      groups.push({
        type: EnemyType.STEALTH,
        count: stealthCount,
        interval: Math.max(0.6, 1.4 - wave * 0.03),
        spawnTimer: 3.5,
        spawned: 0
      });
    }

    if (wave >= 5) {
      groups.push({
        type: EnemyType.SABOTEUR,
        count: Math.floor(6 + wave * 1.5),
        interval: Math.max(0.45, 1.0 - wave * 0.02),
        spawnTimer: 1.0,
        spawned: 0
      });
    }

    return {
      waveNumber: wave,
      groups,
      isBossWave: isBoss,
      bountyReward: Math.round(35 + wave * 18)
    };
  }

  public update(
    dt: number,
    centerX: number,
    centerY: number,
    spawnDistance: number,
    onEnemySpawned: (enemy: Enemy) => void,
    onWaveCleared: (waveReward: number) => void
  ) {
    if (!this.waveInProgress) {
      if (this.waveBreakTimer > 0) {
        this.waveBreakTimer -= dt;
        if (this.waveBreakTimer <= 0) {
          this.startNextWave();
        }
      }
      return;
    }

    // Process spawning groups
    let allGroupsFinished = true;
    for (const g of this.pendingGroups) {
      if (g.spawned < g.count) {
        allGroupsFinished = false;
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0) {
          // Spawn one enemy
          this.spawnEnemy(g.type, centerX, centerY, spawnDistance, onEnemySpawned, g.targetBaseIndex ?? 0);
          g.spawned++;
          g.spawnTimer = g.interval;
        }
      }
    }

    // Check if wave is completed
    if (allGroupsFinished && this.activeEnemies.length === 0) {
      this.waveInProgress = false;
      this.waveBreakTimer = this.waveBreakDuration;
      const reward = this.currentWaveDef ? this.currentWaveDef.bountyReward : 100;
      onWaveCleared(reward);
    }
  }

  private spawnEnemy(
    type: EnemyType,
    centerX: number,
    centerY: number,
    spawnDistance: number,
    onEnemySpawned: (enemy: Enemy) => void,
    targetBaseIndex: number = 0
  ) {
    this.enemyIdCounter++;
    const isBoss =
      this.currentWave % 5 === 0 &&
      type === EnemyType.ARMORED &&
      this.bossSpawnedForWave !== this.currentWave;
    if (isBoss) {
      this.bossSpawnedForWave = this.currentWave;
    }
    const waveScale =
      this.currentWave <= 10
        ? Math.pow(1.16, this.currentWave - 1)
        : Math.pow(1.16, 9) * Math.pow(1.22, this.currentWave - 10);

    const config: EnemyConfig = this.getBaseEnemyConfig(type, waveScale, isBoss);
    const spawnAngle = Math.random() * Math.PI * 2;
    const enemy = new Enemy(`enemy_${this.enemyIdCounter}`, config, spawnAngle, spawnDistance);
    enemy.targetBaseIndex = targetBaseIndex;

    this.activeEnemies.push(enemy);
    onEnemySpawned(enemy);
  }

  private getBaseEnemyConfig(type: EnemyType, waveScale: number, isBoss: boolean): EnemyConfig {
    switch (type) {
      case EnemyType.SWARM:
        return {
          type,
          name: 'Дрон Роя',
          hp: Math.round(50 * waveScale),
          speed: 80,
          goldValue: 9,
          baseDamage: 15,
          color: 0x00FFCC,
          size: 10
        };

      case EnemyType.SHIELDED:
        return {
          type,
          name: 'Щитовой Корвет',
          hp: Math.round(110 * waveScale),
          speed: 55,
          goldValue: 18,
          baseDamage: 75,
          color: 0x3388FF,
          size: 15
        };

      case EnemyType.ARMORED: {
        let bossMechanic: EnemyConfig['bossMechanic'];
        let bossName = 'Броне-Крейсер';
        let bossSpeed = 42;
        if (isBoss) {
          const mod = this.currentWave % 20;
          if (mod === 5) {
            bossMechanic = 'tank50';
            bossName = 'Дредноут-Танк [БОСС]';
            bossSpeed = 20;
          } else if (mod === 10) {
            bossMechanic = 'summoner';
            bossName = 'Авианосец Роя [БОСС]';
            bossSpeed = 26;
          } else if (mod === 15) {
            bossMechanic = 'splitter';
            bossName = 'Гидра-Делитель [БОСС]';
            bossSpeed = 28;
          } else {
            bossMechanic = 'portal';
            bossName = 'Портал-Флагман [БОСС]';
            bossSpeed = 26;
          }
        }
        return {
          type,
          name: bossName,
          hp: isBoss ? Math.round(1200 * waveScale) : Math.round(340 * waveScale),
          speed: bossSpeed,
          goldValue: isBoss ? 150 : 34,
          baseDamage: isBoss ? 300 : 120,
          color: 0xFF5522,
          size: isBoss ? 28 : 20,
          isBoss,
          bossMechanic,
          splitGeneration: 0
        };
      }

      case EnemyType.STEALTH:
        return {
          type,
          name: 'Фантом-Фрегат',
          hp: Math.round(110 * waveScale),
          speed: 68,
          goldValue: 22,
          baseDamage: 60,
          color: 0xCC33FF,
          size: 14
        };

      case EnemyType.SABOTEUR:
        return {
          type,
          name: 'Дрон-Диверсант',
          hp: Math.round(28 * waveScale),
          speed: 95,
          goldValue: 6,
          baseDamage: 0,
          color: 0x94A3B8,
          size: 7
        };
    }
  }

  public getNextWavePreview(): string {
    const nextWave = this.currentWave + 1;
    const def = this.generateWave(nextWave);
    const parts = def.groups.map((g) => {
      const label = ENEMY_NAMES[g.type]?.name || g.type;
      const bossTag = def.isBossWave && g.type === EnemyType.ARMORED ? ' [БОСС]' : '';
      return `${label}${bossTag} ×${g.count}`;
    });
    return parts.join(', ');
  }

  public spawnMinionAt(
    type: EnemyType,
    angle: number,
    dist: number,
    onEnemySpawned: (enemy: Enemy) => void,
    overrides?: Partial<EnemyConfig>
  ) {
    this.enemyIdCounter++;
    const waveScale = Math.pow(1.12, Math.max(0, this.currentWave - 1));
    const config: EnemyConfig = {
      ...this.getBaseEnemyConfig(type, waveScale, false),
      ...overrides
    };
    const enemy = new Enemy(`enemy_${this.enemyIdCounter}`, config, angle, dist);
    this.activeEnemies.push(enemy);
    onEnemySpawned(enemy);
  }

  public removeEnemy(enemy: Enemy) {
    const idx = this.activeEnemies.indexOf(enemy);
    if (idx !== -1) {
      this.activeEnemies.splice(idx, 1);
    }
  }

  public clear() {
    for (const e of this.activeEnemies) {
      e.destroy();
    }
    this.activeEnemies = [];
    this.pendingGroups = [];
    this.waveInProgress = false;
    this.currentWave = 0;
    this.bossSpawnedForWave = 0;
    this.waveBreakTimer = 5;
  }
}
