import { TowerConfig, TowerType, EnemyType, AttackStyle } from '../types';

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  [TowerType.PULSE_LASER]: {
    type: TowerType.PULSE_LASER,
    name: 'Импульсный Лазер',
    description: 'Скорострельное орудие. 150% по Дронам Роя.',
    counterType: EnemyType.SWARM,
    damageMultipliers: {
      [EnemyType.SWARM]: 1.5,
      [EnemyType.SHIELDED]: 0.25,
      [EnemyType.ARMORED]: 0.1,
      [EnemyType.STEALTH]: 0.3,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.SINGLE_TARGET,
    baseCost: 100,
    baseRange: 175,
    baseArcDegrees: 45,
    baseDamage: 19,
    baseFireRate: 4.2, // attacks per second
    projectileSpeed: 0, // Hitscan beam
    color: 0x00FFCC,
    secondaryColor: 0x008877,
    icon: '⚡'
  },
  [TowerType.ION_CANNON]: {
    type: TowerType.ION_CANNON,
    name: 'Ионная Пушка',
    description: 'Взрывные снаряды по площади (AOE). 150% по Щитовым Корветам.',
    counterType: EnemyType.SHIELDED,
    damageMultipliers: {
      [EnemyType.SWARM]: 0.3,
      [EnemyType.SHIELDED]: 1.5,
      [EnemyType.ARMORED]: 0.1,
      [EnemyType.STEALTH]: 0.25,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.AOE_SPLASH,
    baseCost: 150,
    baseRange: 190,
    baseArcDegrees: 45,
    baseDamage: 55,
    baseFireRate: 1.2,
    projectileSpeed: 380,
    splashRadius: 80,
    color: 0x3388FF,
    secondaryColor: 0x113399,
    icon: '💥'
  },
  [TowerType.RAILGUN]: {
    type: TowerType.RAILGUN,
    name: 'Тяжелый Рейлган',
    description: 'Сверхмощный кинетический снаряд. 150% по Броне-Крейсерам.',
    counterType: EnemyType.ARMORED,
    damageMultipliers: {
      [EnemyType.SWARM]: 0.1,
      [EnemyType.SHIELDED]: 0.3,
      [EnemyType.ARMORED]: 1.5,
      [EnemyType.STEALTH]: 0,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.PIERCING_HEAVY,
    baseCost: 200,
    baseRange: 235,
    baseArcDegrees: 25,
    baseDamage: 138,
    baseFireRate: 0.65,
    projectileSpeed: 700,
    color: 0xFF5522,
    secondaryColor: 0x882200,
    icon: '🎯'
  },
  [TowerType.PLASMA_BATTERY]: {
    type: TowerType.PLASMA_BATTERY,
    name: 'Плазменная Батарея',
    description: 'Залповый огонь самонаводящейся плазмой. 150% по Фантомам.',
    counterType: EnemyType.STEALTH,
    damageMultipliers: {
      [EnemyType.SWARM]: 0.35,
      [EnemyType.SHIELDED]: 0.25,
      [EnemyType.ARMORED]: 0.1,
      [EnemyType.STEALTH]: 1.5,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.MULTI_TARGET,
    baseCost: 175,
    baseRange: 180,
    baseArcDegrees: 55,
    baseDamage: 33,
    baseFireRate: 1.5,
    projectileSpeed: 340,
    maxTargets: 3,
    color: 0xCC33FF,
    secondaryColor: 0x661199,
    icon: '🔮'
  },
  [TowerType.GATLING_TURRET]: {
    type: TowerType.GATLING_TURRET,
    name: 'Гатлинг-Турель',
    description: 'Сверхбыстрая кинетическая турель с широким сектором. 150% по Дронам Роя.',
    counterType: EnemyType.SWARM,
    damageMultipliers: {
      [EnemyType.SWARM]: 1.5,
      [EnemyType.SHIELDED]: 0.25,
      [EnemyType.ARMORED]: 0.25,
      [EnemyType.STEALTH]: 0.5,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.SINGLE_TARGET,
    baseCost: 120,
    baseRange: 165,
    baseArcDegrees: 60,
    baseDamage: 12,
    baseFireRate: 7.0,
    projectileSpeed: 0,
    color: 0xFFDD33,
    secondaryColor: 0x886600,
    icon: '🔫'
  },
  [TowerType.GRAVITON_MORTAR]: {
    type: TowerType.GRAVITON_MORTAR,
    name: 'Грави-Мортира',
    description: 'Тяжёлые гравитационные заряды с большим радиусом взрыва. 150% по Щитовым.',
    counterType: EnemyType.SHIELDED,
    damageMultipliers: {
      [EnemyType.SWARM]: 1.0,
      [EnemyType.SHIELDED]: 1.5,
      [EnemyType.ARMORED]: 0.75,
      [EnemyType.STEALTH]: 0,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.AOE_SPLASH,
    baseCost: 185,
    baseRange: 195,
    baseArcDegrees: 35,
    baseDamage: 72,
    baseFireRate: 0.9,
    projectileSpeed: 320,
    splashRadius: 110,
    color: 0x33CCFF,
    secondaryColor: 0x115588,
    icon: '🌀'
  },
  [TowerType.TESLA_COIL]: {
    type: TowerType.TESLA_COIL,
    name: 'Катушка Теслы',
    description: 'Поражает до 4 целей одновременно, перегружая щиты и стелс. 150% по Фантомам.',
    counterType: EnemyType.STEALTH,
    damageMultipliers: {
      [EnemyType.SWARM]: 0.75,
      [EnemyType.SHIELDED]: 1.0,
      [EnemyType.ARMORED]: 0,
      [EnemyType.STEALTH]: 1.5,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.MULTI_TARGET,
    baseCost: 190,
    baseRange: 175,
    baseArcDegrees: 55,
    baseDamage: 29,
    baseFireRate: 1.7,
    projectileSpeed: 380,
    maxTargets: 4,
    color: 0xAA66FF,
    secondaryColor: 0x441188,
    icon: '🌩️'
  },
  [TowerType.ANTIMATTER_LANCE]: {
    type: TowerType.ANTIMATTER_LANCE,
    name: 'Аннигилятор',
    description: 'Пробивной луч антиматерии против тяжёлых целей. 150% по Броне-Крейсерам.',
    counterType: EnemyType.ARMORED,
    damageMultipliers: {
      [EnemyType.SWARM]: 0,
      [EnemyType.SHIELDED]: 0.5,
      [EnemyType.ARMORED]: 1.5,
      [EnemyType.STEALTH]: 0.75,
      [EnemyType.SABOTEUR]: 1.0
    },
    attackStyle: AttackStyle.PIERCING_HEAVY,
    baseCost: 240,
    baseRange: 250,
    baseArcDegrees: 22,
    baseDamage: 187,
    baseFireRate: 0.55,
    projectileSpeed: 760,
    color: 0xFF3366,
    secondaryColor: 0x881133,
    icon: '☄️'
  }
};

export const ENEMY_NAMES: Record<EnemyType, { name: string; color: number; counterTowerName: string }> = {
  [EnemyType.SWARM]: {
    name: 'Дрон Роя',
    color: 0x00FFCC,
    counterTowerName: 'Импульсный Лазер'
  },
  [EnemyType.SHIELDED]: {
    name: 'Щитовой Корвет',
    color: 0x3388FF,
    counterTowerName: 'Ионная Пушка'
  },
  [EnemyType.ARMORED]: {
    name: 'Броне-Крейсер',
    color: 0xFF5522,
    counterTowerName: 'Тяжелый Рейлган'
  },
  [EnemyType.STEALTH]: {
    name: 'Фантом-Фрегат',
    color: 0xCC33FF,
    counterTowerName: 'Плазменная Батарея'
  },
  [EnemyType.SABOTEUR]: {
    name: 'Дрон-Диверсант',
    color: 0x94A3B8,
    counterTowerName: 'Любая башня (100%)'
  }
};
