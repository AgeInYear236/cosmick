import { TowerConfig, TowerType, EnemyType, AttackStyle } from '../types';
import balance from './balance.json';

type TowerBalanceKey = keyof typeof balance.towers;

function withBalance(
  key: TowerBalanceKey,
  meta: Omit<
    TowerConfig,
    'baseCost' | 'baseRange' | 'baseArcDegrees' | 'baseDamage' | 'baseFireRate' | 'projectileSpeed' | 'splashRadius' | 'maxTargets' | 'damageMultipliers'
  >
): TowerConfig {
  const b = balance.towers[key] as {
    baseCost: number;
    baseRange: number;
    baseArcDegrees: number;
    baseDamage: number;
    baseFireRate: number;
    projectileSpeed: number;
    splashRadius?: number;
    maxTargets?: number;
    damageMultipliers: Record<EnemyType, number>;
  };
  return {
    ...meta,
    baseCost: b.baseCost,
    baseRange: b.baseRange,
    baseArcDegrees: b.baseArcDegrees,
    baseDamage: b.baseDamage,
    baseFireRate: b.baseFireRate,
    projectileSpeed: b.projectileSpeed,
    ...(b.splashRadius !== undefined ? { splashRadius: b.splashRadius } : {}),
    ...(b.maxTargets !== undefined ? { maxTargets: b.maxTargets } : {}),
    damageMultipliers: b.damageMultipliers,
  };
}

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  [TowerType.PULSE_LASER]: withBalance('PULSE_LASER', {
    type: TowerType.PULSE_LASER,
    name: 'Импульсный Лазер',
    description: 'Скорострельное орудие. 150% по Дронам Роя.',
    counterType: EnemyType.SWARM,
    attackStyle: AttackStyle.SINGLE_TARGET,
    color: 0x00FFCC,
    secondaryColor: 0x008877,
    icon: '⚡'
  }),
  [TowerType.ION_CANNON]: withBalance('ION_CANNON', {
    type: TowerType.ION_CANNON,
    name: 'Ионная Пушка',
    description: 'Взрывные снаряды по площади (AOE). 150% по Щитовым Корветам.',
    counterType: EnemyType.SHIELDED,
    attackStyle: AttackStyle.AOE_SPLASH,
    color: 0x3388FF,
    secondaryColor: 0x113399,
    icon: '💥'
  }),
  [TowerType.RAILGUN]: withBalance('RAILGUN', {
    type: TowerType.RAILGUN,
    name: 'Тяжелый Рейлган',
    description: 'Сверхмощный кинетический снаряд. 150% по Броне-Крейсерам.',
    counterType: EnemyType.ARMORED,
    attackStyle: AttackStyle.PIERCING_HEAVY,
    color: 0xFF5522,
    secondaryColor: 0x882200,
    icon: '🎯'
  }),
  [TowerType.PLASMA_BATTERY]: withBalance('PLASMA_BATTERY', {
    type: TowerType.PLASMA_BATTERY,
    name: 'Плазменная Батарея',
    description: 'Залповый огонь самонаводящейся плазмой. 150% по Фантомам.',
    counterType: EnemyType.STEALTH,
    attackStyle: AttackStyle.MULTI_TARGET,
    color: 0xCC33FF,
    secondaryColor: 0x661199,
    icon: '🔮'
  }),
  [TowerType.GATLING_TURRET]: withBalance('GATLING_TURRET', {
    type: TowerType.GATLING_TURRET,
    name: 'Гатлинг-Турель',
    description: 'Сверхбыстрая кинетическая турель с широким сектором. 150% по Дронам Роя.',
    counterType: EnemyType.SWARM,
    attackStyle: AttackStyle.SINGLE_TARGET,
    color: 0xFFDD33,
    secondaryColor: 0x886600,
    icon: '🔫'
  }),
  [TowerType.GRAVITON_MORTAR]: withBalance('GRAVITON_MORTAR', {
    type: TowerType.GRAVITON_MORTAR,
    name: 'Грави-Мортира',
    description: 'Тяжёлые гравитационные заряды с большим радиусом взрыва. 150% по Щитовым.',
    counterType: EnemyType.SHIELDED,
    attackStyle: AttackStyle.AOE_SPLASH,
    color: 0x33CCFF,
    secondaryColor: 0x115588,
    icon: '🌀'
  }),
  [TowerType.TESLA_COIL]: withBalance('TESLA_COIL', {
    type: TowerType.TESLA_COIL,
    name: 'Катушка Теслы',
    description: 'Поражает до 4 целей одновременно, перегружая щиты и стелс. 150% по Фантомам.',
    counterType: EnemyType.STEALTH,
    attackStyle: AttackStyle.MULTI_TARGET,
    color: 0xAA66FF,
    secondaryColor: 0x441188,
    icon: '🌩️'
  }),
  [TowerType.ANTIMATTER_LANCE]: withBalance('ANTIMATTER_LANCE', {
    type: TowerType.ANTIMATTER_LANCE,
    name: 'Аннигилятор',
    description: 'Пробивной луч антиматерии против тяжёлых целей. 150% по Броне-Крейсерам.',
    counterType: EnemyType.ARMORED,
    attackStyle: AttackStyle.PIERCING_HEAVY,
    color: 0xFF3366,
    secondaryColor: 0x881133,
    icon: '☄️'
  })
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
