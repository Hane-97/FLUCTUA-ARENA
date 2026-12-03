export type GamePhase = 'SETUP' | 'DRAFT' | 'BATTLE' | 'RESULT';

export type StatKey = 'HP' | 'ATK' | 'MAG' | 'DEF' | 'AVD' | 'SPD';

export type CatalogCategory = 'stat' | 'active' | 'passive';

export type SkillCategory = 'physical' | 'magic' | 'support' | 'chaos' | 'special';

export type ScalingStat =
  | 'ATK'
  | 'MAG'
  | 'DEF'
  | 'SPD'
  | 'AVD'
  | 'MAX_HP'
  | 'ATK_SPD'
  | 'ATK_DEF'
  | 'MAG_AVD';

export type TargetType =
  | 'single'
  | 'all_enemies'
  | 'all_allies'
  | 'random_enemies'
  | 'random_all'
  | 'self'
  | 'chaos';

export interface BaseStats {
  HP: number;
  ATK: number;
  MAG: number;
  DEF: number;
  AVD: number;
  SPD: number;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: CatalogCategory;
  cost: number;
  baseValue: number;
  valueDecimals?: number;
  unit: string;
  description: string;
  traitLabel?: string;
  // Stat specific
  statKey?: StatKey;
  // Active specific
  skillCategory?: SkillCategory;
  scalingStat?: ScalingStat;
  cooldown?: number;
  maxEnergy?: number;
  energyChargePct?: number;
  targetType?: TargetType;
  hitCount?: number;
  sureHit?: boolean;
  ignoreDef?: boolean;
  armorPiercePct?: number;
  statScale?: number;
  flatBonus?: number;
  varianceRange?: [number, number];
  executeScaling?: boolean;
  secondaryBaseValue?: number;
  secondaryUnit?: string;
  effectTag?:
    | 'armor_break'
    | 'poison'
    | 'drain'
    | 'heal'
    | 'iron_guard'
    | 'war_cry'
    | 'acceleration'
    | 'reflect_barrier'
    | 'blood_recoil'
    | 'reckless'
    | 'soul_cost'
    | 'weaken'
    | 'slow'
    | 'curse_vulnerable'
    | 'lucky_crit'
    | 'chaos_proc'
    | 'stun_shock'
    | 'echo_stance'
    | 'execution'
    | 'soul_harvest'
    | 'pandora_roulette'
    | 'overdrive'
    | 'eternal_nova'
    | 'chrono_reset'
    | 'chain_rush'
    | 'shield_bash'
    | 'vital_surge'
    | 'trick_spin'
    | 'iron_breaker'
    | 'mirage_flare'
    | 'chain_bounce'
    | 'catastrophe'
    | 'blood_siphon'
    | 'buff_steal'
    | 'heal_all'
    | 'team_buff'
    | 'heal_block'
    | 'meteor_splash'
    | 'guardian_cover';
  // Passive specific
  passiveId?:
    | 'desperation'
    | 'regeneration'
    | 'poison_heal'
    | 'thorns'
    | 'first_strike'
    | 'evade_counter'
    | 'mana_cycle'
    | 'vengeance'
    | 'retaliation_pulse'
    | 'reactive_armor'
    | 'phantom_echo'
    | 'kill_triumph'
    | 'blood_feast'
    | 'berserk_oath'
    | 'arcane_solitude'
    | 'heavy_fortress'
    | 'glass_gale'
    | 'bulwark_convert'
    | 'velocity_evade'
    | 'mirage_thorns'
    | 'titan_might'
    | 'martial_fortitude'
    | 'arcane_turbine';
}

export type MarketTrend = 'bull' | 'neutral' | 'bear';

export interface MarketItemState {
  itemId: string;
  currentValue: number;
  previousValue: number;
  minValue: number;
  maxValue: number;
  trend: MarketTrend;
  history: number[];
  secondaryCurrentValue?: number;
  secondaryPreviousValue?: number;
  secondaryMinValue?: number;
  secondaryMaxValue?: number;
  secondaryTrend?: MarketTrend;
  secondaryHistory?: number[];
}

export interface AcquiredActiveSkill {
  itemId: string;
  name: string;
  skillCategory: SkillCategory;
  scalingStat?: ScalingStat;
  acquiredValue: number;
  acquiredSecondaryValue?: number;
  cooldown: number;
  remainingCooldown: number;
  maxEnergy?: number;
  currentEnergy?: number;
  energyChargePct?: number;
  targetType: TargetType;
  hitCount: number;
  sureHit?: boolean;
  ignoreDef?: boolean;
  armorPiercePct?: number;
  statScale?: number;
  flatBonus?: number;
  varianceRange?: [number, number];
  executeScaling?: boolean;
  effectTag?: CatalogItem['effectTag'];
  traitLabel?: string;
  description: string;
}

export interface AcquiredPassiveSkill {
  itemId: string;
  passiveId: NonNullable<CatalogItem['passiveId']>;
  name: string;
  acquiredValue: number;
  valueDecimals?: number;
  traitLabel?: string;
  description: string;
}

export interface PlayerColorTheme {
  id: string;
  shortLabel: string;
  name: string;
  hex: string;
  bgClass: string;
  bgSoftClass: string;
  borderClass: string;
  textClass: string;
  ringClass: string;
}

export type CpuArchetype =
  | 'fortress_def'
  | 'arcane_nova'
  | 'titan_hybrid'
  | 'berserk_physical'
  | 'gale_evasion'
  | 'poison_attrition'
  | 'romance_glass_sonic'
  | 'romance_echo_barrage'
  | 'romance_chaos_gambler'
  | 'romance_ultimate_loop';

export type TeamId = 'A' | 'B';

export interface PlayerState {
  id: number;
  name: string;
  isCpu: boolean;
  team?: TeamId;
  cpuArchetype?: CpuArchetype;
  color: PlayerColorTheme;
  points: number;
  maxHp: number;
  hp: number;
  stats: Omit<BaseStats, 'HP'>;
  statPurchases: Record<StatKey, number>;
  activeSkills: AcquiredActiveSkill[];
  passiveSkills: AcquiredPassiveSkill[];
  // Battle state
  alive: boolean;
  poisonTurns: number;
  poisonDamage: number;
  defReduction: number;
  ironGuardTurns: number;
  ironGuardDef: number;
  warCryTurns: number;
  warCryPct: number;
  accelTurns: number;
  accelSpd: number;
  accelAvd: number;
  reflectBarrierTurns: number;
  reflectBarrierPct: number;
  echoStanceTurns: number;
  echoStancePct: number;
  rallyTurns: number;
  rallyPct: number;
  rallyDef: number;
  guardianCoverTurns: number;
  guardianCoverPct: number;
  healPenaltyTurns: number;
  healBlock: number;
  recklessTurns: number;
  weakenTurns: number;
  slowTurns: number;
  slowSpd: number;
  vulnerableTurns: number;
  vulnerablePct: number;
  reactiveArmorTurns: number;
  reactiveArmorDef: number;
  retaliationSpdTurns: number;
  retaliationSpdVal: number;
  battleAtkBonus: number;
  battleMagBonus: number;
  evadeBoostReady: boolean;
  manaCycleUsedThisTurn: boolean;
  totalDamageDealt: number;
  kills: number;
}

export type DraftSelection =
  | { type: 'item'; itemId: string }
  | { type: 'pass' }
  | null;

export interface BattleLogEntry {
  id: string;
  round: number;
  actorId?: number;
  actorName?: string;
  actorColorHex?: string;
  message: string;
  tone: 'neutral' | 'damage' | 'heal' | 'miss' | 'buff' | 'ko' | 'system';
}

export interface FloatingFeedback {
  id: string;
  playerId: number;
  text: string;
  tone: 'damage' | 'miss' | 'heal' | 'buff' | 'ko';
}
