export enum EnemyType {
  SWARM = 'SWARM',         // Fast, low HP, high quantity (Countered by Pulse Laser)
  SHIELDED = 'SHIELDED',   // Energy shields, medium speed (Countered by Ion Cannon)
  ARMORED = 'ARMORED',     // Heavy hull, slow, high HP (Countered by Heavy Railgun)
  STEALTH = 'STEALTH',     // Phase-shifted / agile destroyers (Countered by Plasma Battery)
  SABOTEUR = 'SABOTEUR'    // Small gray drones that attack towers directly (100% dmg from all towers)
}

export enum TowerType {
  PULSE_LASER = 'PULSE_LASER',           // Single target rapid fire vs SWARM
  ION_CANNON = 'ION_CANNON',             // AOE splash blast vs SHIELDED
  RAILGUN = 'RAILGUN',                   // Heavy penetrating slug vs ARMORED
  PLASMA_BATTERY = 'PLASMA_BATTERY',     // Multi-target lock-on vs STEALTH
  GATLING_TURRET = 'GATLING_TURRET',     // Rapid kinetic fire vs SWARM
  GRAVITON_MORTAR = 'GRAVITON_MORTAR',   // Heavy AOE vs SHIELDED / SWARM
  TESLA_COIL = 'TESLA_COIL',             // Multi-target arc vs STEALTH / SHIELDED
  ANTIMATTER_LANCE = 'ANTIMATTER_LANCE'  // Ultra-heavy piercing vs ARMORED
}

export enum AttackStyle {
  SINGLE_TARGET = 'SINGLE_TARGET',
  AOE_SPLASH = 'AOE_SPLASH',
  PIERCING_HEAVY = 'PIERCING_HEAVY',
  MULTI_TARGET = 'MULTI_TARGET'
}

export interface TowerConfig {
  type: TowerType;
  name: string;
  description: string;
  counterType: EnemyType;
  damageMultipliers: Record<EnemyType, number>;
  attackStyle: AttackStyle;
  baseCost: number;
  baseRange: number;
  baseArcDegrees: number; // Attack arc in degrees
  baseDamage: number;
  baseFireRate: number;   // Attacks per second
  projectileSpeed: number;
  splashRadius?: number;
  maxTargets?: number;    // For multi-target
  color: number;          // Primary neon color
  secondaryColor: number;
  icon: string;
}

export interface TowerUpgradeInfo {
  level: number;
  cost: number;
  damageBonus: number;
  rangeBonus: number;
  arcBonusDegrees: number;
  fireRateBonus: number;
}

export interface OrbitConfig {
  index: number;
  radius: number;
  slotCount: number;
  baseAngularSpeed: number; // Radians per second (can be positive or negative)
  color: number;
}

export interface StationUpgradeConfig {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
}

export interface GameStats {
  gold: number;
  score: number;
  wave: number;
  enemiesKilled: number;
  damageDealt: number;
}
