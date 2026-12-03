import { CATALOG } from '../data/catalog';
import {
  AcquiredActiveSkill,
  CatalogItem,
  CpuArchetype,
  DraftSelection,
  MarketItemState,
  PlayerState,
  TeamId,
} from '../types/game';
import {
  areAllies,
  getEffectiveAtk,
  getEffectiveAvd,
  getEffectiveDef,
  getEffectiveMag,
  getEffectiveSpd,
  hasNoBuffPassive,
  hasNoHealPassive,
  isEnemy,
} from './battleEngine';

const STANDARD_ARCHETYPES: CpuArchetype[] = [
  'fortress_def',
  'arcane_nova',
  'titan_hybrid',
  'berserk_physical',
  'gale_evasion',
  'poison_attrition',
];

const ROMANCE_ARCHETYPES: CpuArchetype[] = [
  'romance_glass_sonic',
  'romance_echo_barrage',
  'romance_chaos_gambler',
  'romance_ultimate_loop',
];

interface ArchetypeWeights {
  isRomance?: boolean;
  stats: Record<string, number>;
  passives: Record<string, number>;
  actives: Record<string, number>;
}

const ARCHETYPE_PROFILES: Record<CpuArchetype, ArchetypeWeights> = {
  fortress_def: {
    stats: {
      stat_def: 2.1,
      stat_hp: 1.5,
      stat_atk: 0.45,
      stat_spd: 0.15,
      stat_mag: 0.1,
      stat_avd: 0.05,
    },
    passives: {
      pas_heavy_fortress: 2.6,
      pas_bulwark_convert: 2.4,
      pas_martial_fortitude: 1.85,
      pas_thorns: 1.55,
      pas_reactive_armor: 1.45,
      pas_titan_might: 1.3,
      pas_poison_heal: 1.05,
    },
    actives: {
      act_shield_bash: 2.5,
      act_fortress_crush: 2.35,
      act_vital_surge: 2.25,
      act_iron_guard: 1.85,
      act_iron_breaker: 1.65,
      act_buff_steal: 1.5,
      act_reflect_barrier: 1.5,
      act_blood_siphon: 1.45,
      act_titan_press: 1.35,
      act_rally_aura: 0.9,
      act_guardian_cover: 1.45,
      act_healing_wave: 0.75,
    },
  },
  arcane_nova: {
    stats: {
      stat_mag: 2.15,
      stat_hp: 1.3,
      stat_def: 0.85,
      stat_spd: 0.65,
      stat_atk: 0.05,
      stat_avd: 0.15,
    },
    passives: {
      pas_arcane_solitude: 2.6,
      pas_mana_cycle: 2.2,
      pas_arcane_turbine: 1.9,
      pas_titan_might: 1.45,
      pas_vengeance: 1.3,
    },
    actives: {
      act_piercing_ray: 2.4,
      act_eternal_nova: 2.35,
      act_drain_bite: 2.0,
      act_chain_lightning: 1.9,
      act_chaos_bolt: 1.85,
      act_soul_burst: 1.75,
      act_catastrophe: 1.65,
      act_heal_block: 1.6,
      act_mana_conduit: 1.5,
      act_firebolt: 1.45,
      act_healing_light: 1.55,
      act_poison_mist: 1.45,
      act_healing_wave: 0.85,
    },
  },
  titan_hybrid: {
    stats: {
      stat_hp: 2.25,
      stat_def: 1.4,
      stat_atk: 0.75,
      stat_mag: 0.75,
      stat_spd: 0.5,
      stat_avd: 0.1,
    },
    passives: {
      pas_titan_might: 2.65,
      pas_martial_fortitude: 2.1,
      pas_bulwark_convert: 1.7,
      pas_vengeance: 1.6,
      pas_regeneration: 1.3,
      pas_poison_heal: 1.25,
    },
    actives: {
      act_titan_press: 2.5,
      act_vital_surge: 2.25,
      act_blood_siphon: 2.15,
      act_iron_breaker: 2.0,
      act_shield_bash: 1.8,
      act_drain_bite: 1.6,
      act_buff_steal: 1.55,
      act_gale_slash: 1.45,
      act_fortress_crush: 1.4,
      act_healing_wave: 0.85,
      act_rally_aura: 0.85,
      act_guardian_cover: 1.15,
    },
  },
  berserk_physical: {
    stats: {
      stat_atk: 2.25,
      stat_spd: 1.35,
      stat_hp: 1.1,
      stat_def: 0.65,
      stat_mag: 0.05,
      stat_avd: 0.1,
    },
    passives: {
      pas_berserk_oath: 2.55,
      pas_first_strike: 1.85,
      pas_desperation: 1.75,
      pas_kill_triumph: 1.65,
      pas_blood_feast: 1.65,
      pas_martial_fortitude: 1.4,
    },
    actives: {
      act_blood_edge: 2.35,
      act_heavy_crush: 2.0,
      act_snipe_shot: 1.9,
      act_overdrive: 2.2,
      act_gale_slash: 1.9,
      act_execution: 1.8,
      act_armor_break: 1.65,
      act_buff_steal: 1.55,
      act_quick_slash: 1.45,
      act_spark_tap: 1.35,
    },
  },
  gale_evasion: {
    stats: {
      stat_spd: 2.3,
      stat_hp: 1.1,
      stat_mag: 0.85,
      stat_atk: 0.8,
      stat_def: 0.4,
      stat_avd: 0.7,
    },
    passives: {
      pas_velocity_evade: 2.55,
      pas_mirage_thorns: 2.25,
      pas_evade_counter: 1.95,
      pas_arcane_turbine: 1.85,
      pas_first_strike: 1.75,
    },
    actives: {
      act_sonic_boom: 2.5,
      act_trick_spin: 2.15,
      act_mirage_flare: 2.15,
      act_gale_slash: 2.0,
      act_acceleration: 1.95,
      act_buff_steal: 1.75,
      act_blood_siphon: 1.55,
      act_slow_chain: 1.5,
      act_vital_surge: 1.35,
    },
  },
  poison_attrition: {
    stats: {
      stat_hp: 1.85,
      stat_def: 1.6,
      stat_mag: 1.15,
      stat_spd: 0.55,
      stat_atk: 0.35,
      stat_avd: 0.25,
    },
    passives: {
      pas_bulwark_convert: 2.25,
      pas_regeneration: 1.95,
      pas_retaliation_pulse: 1.75,
      pas_reactive_armor: 1.65,
      pas_mana_cycle: 1.65,
      pas_thorns: 1.55,
      pas_poison_heal: 1.35,
    },
    actives: {
      act_poison_mist: 2.6,
      act_catastrophe: 2.55,
      act_weaken_blow: 2.2,
      act_curse_pulse: 2.1,
      act_heal_block: 1.95,
      act_slow_chain: 1.95,
      act_drain_bite: 1.9,
      act_vital_surge: 1.9,
      act_blood_siphon: 1.75,
      act_buff_steal: 1.6,
      act_iron_guard: 1.6,
      act_chaos_bolt: 1.65,
      act_chain_lightning: 1.5,
      act_healing_wave: 0.95,
      act_rally_aura: 0.9,
    },
  },

  // ===== ロマンビルド（確率で選ばれる尖った構成） =====
  romance_glass_sonic: {
    isRomance: true,
    stats: {
      stat_spd: 2.6,
      stat_atk: 1.1,
      stat_mag: 0.9,
      stat_avd: 0.85,
      stat_hp: 0.65,
      stat_def: 0.05,
    },
    passives: {
      pas_glass_gale: 2.85,
      pas_velocity_evade: 2.45,
      pas_first_strike: 2.15,
      pas_mirage_thorns: 1.9,
      pas_evade_counter: 1.75,
    },
    actives: {
      act_sonic_boom: 2.75,
      act_gale_slash: 2.3,
      act_acceleration: 2.15,
      act_trick_spin: 1.95,
      act_mirage_flare: 1.9,
      act_snipe_shot: 1.45,
    },
  },
  romance_echo_barrage: {
    isRomance: true,
    stats: {
      stat_atk: 1.75,
      stat_mag: 1.3,
      stat_spd: 1.1,
      stat_hp: 1.0,
      stat_def: 0.55,
      stat_avd: 0.15,
    },
    passives: {
      pas_phantom_echo: 2.95,
      pas_arcane_solitude: 0.1,
      pas_first_strike: 1.5,
      pas_titan_might: 1.45,
      pas_desperation: 1.4,
    },
    actives: {
      act_chain_rush: 2.7,
      act_echo_stance: 2.55,
      act_chain_lightning: 2.35,
      act_rapid_barrage: 2.25,
      act_arcane_barrage: 2.1,
      act_chaos_bolt: 2.05,
      act_lucky_strike: 1.9,
      act_stun_shock: 1.75,
      act_buff_steal: 1.65,
      act_catastrophe: 1.55,
      act_blood_siphon: 1.5,
      act_quick_slash: 1.45,
    },
  },
  romance_chaos_gambler: {
    isRomance: true,
    stats: {
      stat_hp: 1.4,
      stat_atk: 1.4,
      stat_mag: 1.4,
      stat_spd: 0.85,
      stat_def: 0.65,
      stat_avd: 0.35,
    },
    passives: {
      pas_desperation: 2.2,
      pas_titan_might: 2.0,
      pas_phantom_echo: 1.95,
      pas_vengeance: 1.75,
      pas_blood_feast: 1.65,
    },
    actives: {
      act_pandora_roulette: 2.85,
      act_wild_flail: 2.4,
      act_misfire_blast: 2.4,
      act_thunder_squall: 2.15,
      act_reckless_dive: 2.1,
      act_lucky_strike: 2.05,
      act_chain_lightning: 1.95,
      act_blood_edge: 1.85,
      act_blood_siphon: 1.7,
      act_chaos_bolt: 1.9,
    },
  },
  romance_ultimate_loop: {
    isRomance: true,
    stats: {
      stat_mag: 1.65,
      stat_hp: 1.5,
      stat_def: 1.25,
      stat_spd: 1.15,
      stat_atk: 0.9,
      stat_avd: 0.25,
    },
    passives: {
      pas_mana_cycle: 2.65,
      pas_retaliation_pulse: 2.05,
      pas_titan_might: 1.75,
      pas_arcane_turbine: 1.7,
      pas_vengeance: 1.55,
    },
    actives: {
      act_eternal_nova: 2.7,
      act_chrono_reset: 2.65,
      act_overdrive: 2.45,
      act_mana_conduit: 2.25,
      act_spark_tap: 2.15,
      act_poison_mist: 1.85,
      act_acceleration: 1.8,
      act_chain_lightning: 1.75,
      act_iron_guard: 1.75,
      act_heal_block: 1.45,
    },
  },
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 試合開始時に各CPUへ異なる大まかなビルド方針を割り当てる（約35%の確率でロマンビルドが混ざる）
 */
export function pickCpuArchetypes(
  count: number,
  teams?: Array<TeamId | undefined>
): CpuArchetype[] {
  const stdPool = shuffle(STANDARD_ARCHETYPES);
  const romPool = shuffle(ROMANCE_ARCHETYPES);
  const chosen: CpuArchetype[] = [];

  for (let i = 0; i < count; i++) {
    const myTeam = teams?.[i];
    const allyArchs = new Set<CpuArchetype>();
    if (myTeam) {
      for (let j = 0; j < i; j++) {
        if (teams?.[j] === myTeam && chosen[j]) {
          allyArchs.add(chosen[j]);
        }
      }
    }

    const pickRomance = romPool.length > 0 && Math.random() < 0.36;
    if (pickRomance) {
      const idx = romPool.findIndex((a) => !allyArchs.has(a));
      if (idx !== -1) {
        chosen.push(romPool.splice(idx, 1)[0]);
        continue;
      }
    }

    const stdIdx = stdPool.findIndex((a) => !allyArchs.has(a));
    if (stdIdx !== -1) {
      chosen.push(stdPool.splice(stdIdx, 1)[0]);
    } else if (romPool.length > 0) {
      chosen.push(romPool.shift()!);
    } else {
      chosen.push(STANDARD_ARCHETYPES[i % STANDARD_ARCHETYPES.length]);
    }
  }
  return chosen;
}

function getItemMarketRatio(
  item: CatalogItem,
  m: MarketItemState | undefined
): number {
  if (!m || item.baseValue <= 0) return 1;
  const primaryRatio = m.currentValue / item.baseValue;
  if (
    item.secondaryBaseValue !== undefined &&
    item.secondaryBaseValue > 0 &&
    m.secondaryCurrentValue !== undefined
  ) {
    const secRatio = m.secondaryCurrentValue / item.secondaryBaseValue;
    return primaryRatio * 0.45 + secRatio * 0.55;
  }
  return primaryRatio;
}

function hasUsableNormalActive(player: PlayerState): boolean {
  return player.activeSkills.some((s) => !s.maxEnergy);
}

function hasFastCycleActive(player: PlayerState): boolean {
  return (
    player.activeSkills.some((s) => !s.maxEnergy && s.cooldown === 0) ||
    player.activeSkills.filter((s) => !s.maxEnergy && s.cooldown <= 1).length >= 2
  );
}

/**
 * まだ何も買っていない序盤(1〜2T)のみ、誰も使っていない別ビルドの象徴パッシブが
 * 大暴騰(+65%以上)していたら低確率(35%)でそちらへ路線変更する
 */
function maybePivotArchetype(
  player: PlayerState,
  allPlayers: PlayerState[],
  market: Record<string, MarketItemState>,
  turn: number
): CpuArchetype {
  const current = player.cpuArchetype ?? 'titan_hybrid';
  if (
    turn > 2 ||
    player.passiveSkills.length > 0 ||
    player.activeSkills.length > 0 ||
    Object.values(player.statPurchases).some((n) => n > 0)
  ) {
    return current;
  }

  // ロマンビルドを引いている時はブレずに貫きやすくする
  if (ARCHETYPE_PROFILES[current].isRomance && Math.random() < 0.75) {
    return current;
  }

  if (Math.random() > 0.35) {
    return current;
  }

  const takenArchetypes = new Set(
    allPlayers
      .filter((p) => p.id !== player.id && p.cpuArchetype)
      .map((p) => p.cpuArchetype!)
  );

  const pivotTriggers: Array<{ id: string; arch: CpuArchetype; minRatio: number }> = [
    { id: 'pas_arcane_solitude', arch: 'arcane_nova', minRatio: 1.65 },
    { id: 'pas_heavy_fortress', arch: 'fortress_def', minRatio: 1.65 },
    { id: 'pas_titan_might', arch: 'titan_hybrid', minRatio: 1.65 },
    { id: 'pas_berserk_oath', arch: 'berserk_physical', minRatio: 1.65 },
    { id: 'pas_phantom_echo', arch: 'romance_echo_barrage', minRatio: 1.65 },
    { id: 'pas_glass_gale', arch: 'romance_glass_sonic', minRatio: 1.7 },
  ];

  for (const t of shuffle(pivotTriggers)) {
    if (takenArchetypes.has(t.arch)) continue;
    const item = CATALOG.find((c) => c.id === t.id);
    if (!item || player.points < item.cost) continue;
    const ratio = getItemMarketRatio(item, market[t.id]);
    if (ratio >= t.minRatio) {
      return t.arch;
    }
  }
  return current;
}

function isAntiSynergy(
  player: PlayerState,
  item: CatalogItem,
  archetype: CpuArchetype
): boolean {
  const noHeal = hasNoHealPassive(player);
  const noBuff = hasNoBuffPassive(player);
  const hasHeavy = player.passiveSkills.some((p) => p.passiveId === 'heavy_fortress');
  const hasGlass = player.passiveSkills.some((p) => p.passiveId === 'glass_gale');
  const hasHealOrRegen =
    player.activeSkills.some(
      (s) =>
        s.effectTag === 'heal' ||
        s.effectTag === 'heal_all' ||
        s.effectTag === 'vital_surge' ||
        s.effectTag === 'drain' ||
        s.effectTag === 'blood_siphon' ||
        s.effectTag === 'chrono_reset'
    ) ||
    player.passiveSkills.some(
      (p) => p.passiveId === 'regeneration' || p.passiveId === 'poison_heal'
    );
  const hasBuffActive = player.activeSkills.some((s) =>
    [
      'iron_guard',
      'war_cry',
      'acceleration',
      'reflect_barrier',
      'echo_stance',
      'team_buff',
      'guardian_cover',
    ].includes(s.effectTag ?? '')
  );

  if (
    noHeal &&
    [
      'act_healing_light',
      'act_healing_wave',
      'act_vital_surge',
      'pas_regeneration',
      'pas_poison_heal',
      'act_chrono_reset',
      'act_drain_bite',
      'act_blood_siphon',
    ].includes(item.id)
  ) {
    return true;
  }
  if (item.id === 'pas_berserk_oath' && hasHealOrRegen) return true;

  if (
    noBuff &&
    ([
      'act_iron_guard',
      'act_war_cry',
      'act_acceleration',
      'act_reflect_barrier',
      'act_echo_stance',
      'act_rally_aura',
      'act_guardian_cover',
    ].includes(item.id) ||
      ['pas_evade_counter', 'pas_reactive_armor', 'pas_blood_feast'].includes(
        item.id
      ))
  ) {
    return true;
  }
  if (!player.team && item.id === 'act_guardian_cover') return true;
  if (item.id === 'pas_arcane_solitude' && hasBuffActive) return true;

  if (
    hasHeavy &&
    [
      'stat_avd',
      'pas_velocity_evade',
      'pas_mirage_thorns',
      'pas_glass_gale',
      'act_trick_spin',
    ].includes(item.id)
  ) {
    return true;
  }
  if (
    item.id === 'pas_heavy_fortress' &&
    (player.statPurchases.AVD > 0 ||
      hasGlass ||
      player.passiveSkills.some((p) => p.passiveId === 'velocity_evade'))
  ) {
    return true;
  }

  if (
    hasGlass &&
    [
      'stat_def',
      'pas_bulwark_convert',
      'pas_heavy_fortress',
      'act_shield_bash',
      'act_fortress_crush',
      'act_iron_guard',
    ].includes(item.id)
  ) {
    return true;
  }
  if (
    item.id === 'pas_glass_gale' &&
    (player.statPurchases.DEF > 0 ||
      archetype === 'fortress_def' ||
      archetype === 'titan_hybrid' ||
      archetype === 'poison_attrition')
  ) {
    return true;
  }

  if (
    archetype === 'arcane_nova' &&
    item.category === 'active' &&
    item.skillCategory === 'physical'
  ) {
    return true;
  }
  if (
    archetype === 'berserk_physical' &&
    item.category === 'active' &&
    item.skillCategory === 'magic' &&
    item.id !== 'act_poison_mist'
  ) {
    return true;
  }

  return false;
}

export interface CpuDraftDecision {
  selection: DraftSelection;
  nextArchetype: CpuArchetype;
}

/**
 * 自分のビルド方針を軸に、狙いの品が安い時はしっかりパスを挟みつつ動く人間らしいドラフト判断
 */
export function decideCpuDraftSelection(
  player: PlayerState,
  allPlayers: PlayerState[],
  market: Record<string, MarketItemState>,
  turn: number,
  maxTurns: number,
  pickedThisTurn: Set<string> = new Set()
): CpuDraftDecision {
  const archetype = maybePivotArchetype(player, allPlayers, market, turn);
  const profile = ARCHETYPE_PROFILES[archetype];
  const turnsLeft = maxTurns - turn + 1;
  const isTeamMode = Boolean(player.team);
  const allies = isTeamMode
    ? allPlayers.filter((p) => p.id !== player.id && areAllies(player, p))
    : [];
  const opponents = isTeamMode
    ? allPlayers.filter((p) => isEnemy(player, p))
    : allPlayers.filter((p) => p.id !== player.id);

  // 相手ビルド傾向（チーム戦では相手チームのみを観察）
  const enemyHasHighDef = opponents.some(
    (o) =>
      o.statPurchases.DEF >= 2 ||
      o.passiveSkills.some(
        (p) => p.passiveId === 'heavy_fortress' || p.passiveId === 'bulwark_convert'
      )
  );
  const enemyHasHighAvd = opponents.some(
    (o) =>
      o.statPurchases.AVD >= 2 ||
      o.passiveSkills.some(
        (p) => p.passiveId === 'velocity_evade' || p.passiveId === 'mirage_thorns'
      )
  );
  const enemyHasBuffs = opponents.some((o) =>
    o.activeSkills.some((s) =>
      [
        'iron_guard',
        'war_cry',
        'acceleration',
        'reflect_barrier',
        'echo_stance',
        'team_buff',
        'guardian_cover',
      ].includes(s.effectTag ?? '')
    )
  );
  const enemyHasHeal = opponents.some(
    (o) =>
      !hasNoHealPassive(o) &&
      (o.activeSkills.some((s) =>
        [
          'heal',
          'heal_all',
          'vital_surge',
          'drain',
          'blood_siphon',
          'chrono_reset',
          'eternal_nova',
        ].includes(s.effectTag ?? '')
      ) ||
        o.passiveSkills.some((p) => p.passiveId === 'regeneration'))
  );
  const enemyHasPoison = opponents.some((o) =>
    o.activeSkills.some(
      (s) => s.effectTag === 'poison' || s.effectTag === 'chaos_proc'
    )
  );

  const ally = allies[0];
  const allyPhysicalCount = ally
    ? ally.activeSkills.filter((s) => s.skillCategory === 'physical').length
    : 0;
  const allyMagicCount = ally
    ? ally.activeSkills.filter((s) => s.skillCategory === 'magic').length
    : 0;
  const allyCanReceiveHeal = ally ? !hasNoHealPassive(ally) : false;
  const allyCanReceiveBuff = ally ? !hasNoBuffPassive(ally) : false;
  const allyIsOffensive = ally
    ? ally.cpuArchetype === 'berserk_physical' ||
      ally.cpuArchetype === 'arcane_nova' ||
      ally.cpuArchetype === 'romance_echo_barrage' ||
      ally.cpuArchetype === 'romance_glass_sonic' ||
      ally.activeSkills.some((s) => s.skillCategory !== 'support')
    : false;

  const ownedActives = player.activeSkills.length;
  const ownedPassives = player.passiveSkills.length;
  const hasNormal = hasUsableNormalActive(player);
  const hasFast = hasFastCycleActive(player);
  const hasUltimate = player.activeSkills.some((s) => Boolean(s.maxEnergy));
  const hasNonSelfHitAttack = player.activeSkills.some(
    (s) =>
      s.skillCategory !== 'support' &&
      s.targetType !== 'random_all' &&
      !s.maxEnergy
  );

  const candidates = CATALOG.filter((item) => {
    if (player.points < item.cost) return false;
    if (
      item.category === 'active' &&
      player.activeSkills.some((s) => s.itemId === item.id)
    ) {
      return false;
    }
    if (
      item.category === 'passive' &&
      player.passiveSkills.some((p) => p.itemId === item.id)
    ) {
      return false;
    }
    const m = market[item.id];
    if (!m || m.currentValue <= 0) return false;

    // 代償付き最終乗算パッシブは1.1倍未満ならNG
    if (
      [
        'pas_berserk_oath',
        'pas_arcane_solitude',
        'pas_heavy_fortress',
        'pas_glass_gale',
      ].includes(item.id) &&
      m.currentValue < 1.1
    ) {
      return false;
    }

    if (isAntiSynergy(player, item, archetype)) return false;
    if (item.maxEnergy && turnsLeft <= 2 && !hasNormal) return false;
    if (item.category === 'passive' && turnsLeft <= 2 && !hasNormal) return false;
    return true;
  });

  if (candidates.length === 0) {
    return { selection: { type: 'pass' }, nextArchetype: archetype };
  }

  const desperateForActive =
    (!hasNormal && turnsLeft <= 3) ||
    (!hasFast && turnsLeft <= 2 && ownedActives <= 1);

  // このCPUが「狙っている本命リスト」に入っているか判定
  const isCoreWanted = (item: CatalogItem): boolean => {
    if (item.category === 'stat') return (profile.stats[item.id] ?? 0) >= 1.2;
    if (item.category === 'passive') return (profile.passives[item.id] ?? 0) >= 1.3;
    return (profile.actives[item.id] ?? 0) >= 1.3;
  };

  let bestItem: CatalogItem | null = null;
  let bestScore = -Infinity;
  let bestRatio = 1;
  let bestIsWanted = false;

  for (const item of candidates) {
    const m = market[item.id];
    const ratio = getItemMarketRatio(item, m);

    if (!desperateForActive && ratio < 0.72) continue;

    // ビルド方針に強く沿わせる（方針外のカードは大きく評価を落とす）
    let baseFit = 0.2;
    if (item.category === 'stat') {
      baseFit = profile.stats[item.id] ?? 0.25;
    } else if (item.category === 'passive') {
      baseFit = profile.passives[item.id] ?? 0.22;
    } else {
      baseFit = profile.actives[item.id] ?? 0.25;
    }

    const wanted = isCoreWanted(item);

    // 相場補正：本命カードほど高騰時に飛びつき、安ければ控えめに
    let marketMult = Math.pow(Math.max(0.25, ratio), 1.25);
    if (ratio >= 1.45 && wanted) marketMult *= 1.25;
    if (ratio < 0.95 && m.trend === 'bull' && turnsLeft >= 4) {
      marketMult *= 0.8;
    }

    if (
      (item.id === 'act_chain_rush' || item.id === 'act_chain_lightning') &&
      m.secondaryCurrentValue !== undefined
    ) {
      if (m.secondaryCurrentValue < 40) marketMult *= 0.45;
      else if (m.secondaryCurrentValue >= 58) marketMult *= 1.5;
    }
    if (item.id === 'act_pandora_roulette' && m.currentValue < 110) {
      marketMult *= 0.6;
    }

    // 構成バランス補正
    let buildNeedMult = 1.0;
    if (item.category === 'active') {
      if (desperateForActive && !item.maxEnergy) {
        buildNeedMult *= item.cooldown === 0 ? 3.5 : item.cooldown === 1 ? 2.5 : 1.3;
      } else if (!hasNormal && !item.maxEnergy && wanted) {
        buildNeedMult *= 1.45;
      } else if (!hasFast && !item.maxEnergy && (item.cooldown ?? 0) <= 1 && wanted) {
        buildNeedMult *= 1.3;
      } else if (ownedActives >= 4) {
        buildNeedMult *= 0.45;
      }

      if (
        !hasNonSelfHitAttack &&
        item.targetType !== 'random_all' &&
        item.skillCategory !== 'support' &&
        !item.maxEnergy &&
        player.activeSkills.some((s) => s.targetType === 'random_all')
      ) {
        buildNeedMult *= 1.45;
      }

      if (hasUltimate && !item.maxEnergy && (item.energyChargePct ?? 0) >= 22) {
        buildNeedMult *= 1.35;
      }
      if (item.maxEnergy && hasNormal && ownedActives >= 1 && wanted) {
        buildNeedMult *= 1.3;
      } else if (item.maxEnergy && !hasNormal) {
        buildNeedMult *= 0.55;
      }

      if (item.id === 'act_catastrophe') {
        const debuffSkillCount = player.activeSkills.filter((s) =>
          [
            'poison',
            'weaken',
            'slow',
            'curse_vulnerable',
            'armor_break',
            'mirage_flare',
            'chaos_proc',
            'iron_breaker',
            'stun_shock',
            'heal_block',
          ].includes(s.effectTag ?? '')
        ).length;
        if (debuffSkillCount >= 2) buildNeedMult *= 1.45;
        else if (debuffSkillCount === 1) buildNeedMult *= 1.2;
      }

      if (item.id === 'act_war_cry') buildNeedMult *= 0.65;
    } else if (item.category === 'passive') {
      if (ownedPassives >= 3) buildNeedMult *= 0.55;
      else if (turn <= 4 && ownedPassives === 0 && wanted) buildNeedMult *= 1.3;
    } else {
      // ステータス強化は序盤に連続買いしすぎず、スキル確保の合間に上振れを拾う
      const statTotal = Object.values(player.statPurchases).reduce((a, b) => a + b, 0);
      if (turn <= 3 && statTotal >= 1 && ownedActives + ownedPassives === 0) {
        buildNeedMult *= 0.65;
      }
      if (turnsLeft <= 2 && ownedActives < 2) {
        buildNeedMult *= 0.3;
      }
      if (
        item.id === 'stat_spd' &&
        archetype !== 'fortress_def' &&
        player.statPurchases.SPD === 0 &&
        ratio >= 1.3
      ) {
        buildNeedMult *= 1.25;
      }
    }

    // 相手への最低限のメタ意識
    let counterMult = 1.0;
    if (enemyHasHighDef && !profile.isRomance) {
      if (
        ['act_poison_mist', 'act_piercing_ray', 'act_armor_break', 'act_eternal_nova'].includes(
          item.id
        )
      ) {
        counterMult *= 1.35;
      }
    }
    if (enemyHasHighAvd && item.sureHit) {
      counterMult *= 1.3;
    }
    if (isTeamMode && enemyHasBuffs && item.id === 'act_buff_steal') {
      counterMult *= 1.22;
    }
    if (enemyHasHeal && item.id === 'act_heal_block') {
      counterMult *= 1.4;
    }
    if (enemyHasPoison && item.id === 'pas_poison_heal' && !hasNoHealPassive(player)) {
      counterMult *= 1.9;
    }

    // チーム戦時の味方連携・役割補完補正（10種の型の軸は保ちつつ微調整）
    let teamSynergyMult = 1.0;
    if (isTeamMode && ally) {
      const allyHasSameSkill =
        (item.category === 'active' &&
          ally.activeSkills.some((s) => s.itemId === item.id)) ||
        (item.category === 'passive' &&
          ally.passiveSkills.some((p) => p.itemId === item.id));
      if (allyHasSameSkill) {
        teamSynergyMult *= 0.65;
      }

      if (item.category === 'active' && item.skillCategory !== 'support') {
        if (
          allyPhysicalCount > allyMagicCount &&
          (item.skillCategory === 'magic' || item.skillCategory === 'special')
        ) {
          teamSynergyMult *= 1.12;
        } else if (
          allyMagicCount > allyPhysicalCount &&
          (item.skillCategory === 'physical' || item.skillCategory === 'special')
        ) {
          teamSynergyMult *= 1.12;
        }
      }

      if (
        allyCanReceiveHeal &&
        (item.id === 'act_healing_light' || item.id === 'act_vital_surge')
      ) {
        teamSynergyMult *= 1.22;
      }
      if (allyCanReceiveHeal && item.id === 'act_healing_wave') {
        teamSynergyMult *= 1.85;
      }

      if (allyCanReceiveBuff && allyIsOffensive) {
        if (item.id === 'act_echo_stance' || item.id === 'act_war_cry') {
          teamSynergyMult *= 1.2;
        } else if (item.id === 'act_iron_guard' || item.id === 'act_reflect_barrier') {
          teamSynergyMult *= 1.12;
        }
      }
      if (allyCanReceiveBuff && item.id === 'act_rally_aura') {
        teamSynergyMult *= 1.9;
      }
      if (item.id === 'act_guardian_cover') {
        teamSynergyMult *= allyIsOffensive ? 1.55 : 1.25;
      }

      if (
        [
          'act_curse_pulse',
          'act_armor_break',
          'act_weaken_blow',
          'act_slow_chain',
          'act_heal_block',
        ].includes(item.id)
      ) {
        teamSynergyMult *= 1.15;
      }

      if (item.targetType === 'random_all' && !profile.isRomance) {
        teamSynergyMult *= 0.72;
      }
    }

    // 他CPUが同じターンに既に選んだカードは少し避けて多様性を出す
    const diversityMult = pickedThisTurn.has(item.id) ? 0.58 : 1.0;

    // 終盤ポイント消化圧
    const avgBudgetPerTurn = player.points / Math.max(1, turnsLeft);
    const budgetFit =
      turnsLeft <= 3 && item.cost >= avgBudgetPerTurn * 0.85 ? 1.15 : 1.0;

    // 人間らしい微妙なゆらぎ（±8%）
    const jitter = 0.92 + Math.random() * 0.16;

    const score =
      baseFit *
      marketMult *
      buildNeedMult *
      counterMult *
      teamSynergyMult *
      diversityMult *
      budgetFit *
      jitter;

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
      bestRatio = ratio;
      bestIsWanted = wanted;
    }
  }

  if (!bestItem) {
    return { selection: { type: 'pass' }, nextArchetype: archetype };
  }

  // ===== 人間らしい「狙い物が安い時のパス判断」 =====
  // 残りターンに対してポイントを使い切る見込みに余裕があるか
  const estimatedTurnsToSpend = Math.ceil(player.points / 13);
  const spareTurns = turnsLeft - estimatedTurnsToSpend;

  if (!desperateForActive && spareTurns >= 1) {
    // 狙いのコア候補のうち、今そこそこ以上の相場で買えるものが1つでもあるか
    const hasGoodWantedInMarket = candidates.some((c) => {
      if (!isCoreWanted(c)) return false;
      const r = getItemMarketRatio(c, market[c.id]);
      return r >= (turn <= 3 ? 1.15 : 1.02);
    });

    // 本命以外しか高くない、あるいは本命も1.05〜1.15未満で安い場合はパスして待つ
    if (!bestIsWanted && bestRatio < 1.55) {
      return { selection: { type: 'pass' }, nextArchetype: archetype };
    }
    const passThreshold = turn <= 2 ? 1.18 : turn <= 5 ? 1.06 : 0.92;
    if (!hasGoodWantedInMarket && bestRatio < passThreshold) {
      return { selection: { type: 'pass' }, nextArchetype: archetype };
    }
  }

  return {
    selection: { type: 'item', itemId: bestItem.id },
    nextArchetype: archetype,
  };
}

function estimateSkillFactor(
  actor: PlayerState,
  skill: AcquiredActiveSkill
): number {
  const atk = getEffectiveAtk(actor);
  const mag = getEffectiveMag(actor);
  const def = getEffectiveDef(actor);
  const spd = getEffectiveSpd(actor);
  const avd = getEffectiveAvd(actor);

  let baseFactor = 1;
  switch (skill.scalingStat) {
    case 'DEF':
      baseFactor = 1 + def / 24;
      break;
    case 'SPD':
      baseFactor = 1 + spd / 26;
      break;
    case 'AVD':
      baseFactor = 1 + avd / 18;
      break;
    case 'MAX_HP':
      baseFactor = Math.max(0.5, 1 + (actor.maxHp - 500) / 850);
      break;
    case 'ATK_SPD':
      baseFactor = Math.max(0.4, 1 + (atk - 10 + spd * 0.45) / 18);
      break;
    case 'ATK_DEF':
      baseFactor = Math.max(0.4, 1 + (atk - 10 + def * 0.65) / 18);
      break;
    case 'MAG_AVD':
      baseFactor = Math.max(0.4, 1 + (mag - 10 + avd * 0.55) / 18);
      break;
    case 'ATK':
      baseFactor = atk >= 10 ? 1 + (atk - 10) / 18 : atk / 10;
      break;
    case 'MAG':
      baseFactor = mag >= 10 ? 1 + (mag - 10) / 18 : mag / 10;
      break;
    default: {
      const primary = skill.skillCategory === 'physical' ? atk : mag;
      baseFactor = primary >= 10 ? 1 + (primary - 10) / 18 : primary / 10;
      break;
    }
  }
  const scale = skill.statScale ?? 1;
  return Math.max(0.4, 1 + (baseFactor - 1) * scale);
}

function estimateExpectedDamageOnEnemy(
  actor: PlayerState,
  enemy: PlayerState,
  skill: AcquiredActiveSkill,
  round: number
): number {
  const statFactor = estimateSkillFactor(actor, skill);
  let dmgMult = 1;
  const desperation = actor.passiveSkills.find((p) => p.passiveId === 'desperation');
  if (desperation && actor.hp <= actor.maxHp * 0.5) {
    dmgMult += desperation.acquiredValue / 100;
  }
  const firstStrike = actor.passiveSkills.find((p) => p.passiveId === 'first_strike');
  if (firstStrike && round === 1) dmgMult += 0.2;
  const evadeCounter = actor.passiveSkills.find((p) => p.passiveId === 'evade_counter');
  if (actor.evadeBoostReady && evadeCounter) {
    dmgMult += evadeCounter.acquiredValue / 100;
  }

  const phantomEcho = actor.passiveSkills.find((p) => p.passiveId === 'phantom_echo');
  const echoActive = actor.echoStanceTurns > 0;
  const extraHits = (phantomEcho ? 2 : 0) + (echoActive ? 1 : 0);
  let splitRatio = 1;
  if (phantomEcho) splitRatio *= phantomEcho.acquiredValue / 100;
  if (echoActive) splitRatio *= actor.echoStancePct / 100;

  let expectedHits = Math.max(1, skill.hitCount || 1) + extraHits;
  if (skill.effectTag === 'chain_rush') {
    const p = Math.min(0.9, (skill.acquiredSecondaryValue ?? 45) / 100);
    expectedHits = 2 + extraHits + p / (1 - p);
  }
  if (skill.targetType === 'all_enemies') {
    expectedHits = 1 + extraHits;
  }

  const critMult = skill.effectTag === 'lucky_crit' ? 1.35 : 1.0;
  const varianceAvg = skill.varianceRange
    ? (skill.varianceRange[0] + skill.varianceRange[1]) / 2
    : 1.0;
  let executeMult = 1.0;
  if (skill.executeScaling) {
    if (skill.effectTag === 'execution') {
      executeMult = 1 + 0.45 * (1 - enemy.hp / Math.max(1, enemy.maxHp));
    } else if (skill.effectTag === 'soul_harvest') {
      executeMult = enemy.hp <= enemy.maxHp * 0.5 ? 1.3 : 1.0;
    }
  }

  let enemyDebuffs = 0;
  if (skill.effectTag === 'catastrophe') {
    if (enemy.poisonTurns > 0) enemyDebuffs += 1;
    if (enemy.weakenTurns > 0) enemyDebuffs += 1;
    if (enemy.slowTurns > 0) enemyDebuffs += 1;
    if (enemy.vulnerableTurns > 0) enemyDebuffs += 1;
    if (enemy.defReduction > 0) enemyDebuffs += 1;
    if (enemy.recklessTurns > 0) enemyDebuffs += 1;
    if (enemy.healBlock > 0) enemyDebuffs += 1;
    if (enemy.healPenaltyTurns > 0) enemyDebuffs += 1;
  }
  const debuffSynergyMult = 1 + enemyDebuffs * 0.35;

  const basePower = skill.effectTag === 'heal_block' ? 18 : skill.acquiredValue;
  let perHitRaw =
    (basePower *
      statFactor *
      dmgMult *
      varianceAvg *
      critMult *
      executeMult *
      debuffSynergyMult +
      (skill.flatBonus ?? 0)) *
    splitRatio;
  if (enemy.recklessTurns > 0) perHitRaw *= 1.25;
  if (enemy.vulnerableTurns > 0 && enemy.vulnerablePct > 0) {
    perHitRaw *= 1 + enemy.vulnerablePct / 100;
  }

  let perHitDmg = 0;
  if (perHitRaw > 0) {
    if (skill.ignoreDef) {
      perHitDmg = Math.max(10, perHitRaw);
    } else {
      const def = getEffectiveDef(enemy);
      const bulwark = enemy.passiveSkills.find((p) => p.passiveId === 'bulwark_convert');
      const bulwarkBonus =
        bulwark && bulwark.acquiredValue > 0
          ? def * (bulwark.acquiredValue / 100)
          : 0;
      const totalDef = def + bulwarkBonus;
      const piercePct =
        skill.armorPiercePct ??
        (skill.effectTag === 'catastrophe' && enemyDebuffs >= 2 ? 50 : 0);
      const effectiveTargetDef = piercePct
        ? totalDef * (1 - piercePct / 100)
        : totalDef;
      perHitDmg = Math.max(10, perHitRaw - effectiveTargetDef);
    }
  }

  const hitProb = skill.sureHit ? 1 : Math.max(0.05, 1 - getEffectiveAvd(enemy) / 100);
  return perHitDmg * expectedHits * hitProb;
}

function getEnemyThreatScore(enemy: PlayerState): number {
  const atk = getEffectiveAtk(enemy);
  const mag = getEffectiveMag(enemy);
  const def = getEffectiveDef(enemy);
  const avd = getEffectiveAvd(enemy);
  const maxReadyUlt = enemy.activeSkills.some(
    (s) => s.maxEnergy && (s.currentEnergy ?? 0) >= 70
  )
    ? 45
    : 0;
  const sustain = enemy.activeSkills.some(
    (s) =>
      s.effectTag === 'heal' ||
      s.effectTag === 'heal_all' ||
      s.effectTag === 'vital_surge' ||
      s.effectTag === 'drain' ||
      s.effectTag === 'blood_siphon'
  )
    ? 25
    : 0;
  return (
    Math.max(atk, mag) * 2.2 +
    def * 1.4 +
    avd * 0.6 +
    enemy.hp * 0.085 +
    maxReadyUlt +
    sustain
  );
}

/**
 * バトル中のCPU行動＆ターゲット選択（完全ルールベース）
 */
export function decideCpuBattleAction(
  actor: PlayerState,
  allPlayers: PlayerState[],
  round: number
): { skillId: string | null; targetId: number | null } {
  const usable = actor.activeSkills.filter(
    (s) =>
      s.remainingCooldown === 0 &&
      (!s.maxEnergy || (s.currentEnergy ?? 0) >= s.maxEnergy)
  );
  if (usable.length === 0) {
    return { skillId: null, targetId: null };
  }

  const isTeamMode = Boolean(actor.team);
  const enemies = allPlayers.filter((p) => p.alive && isEnemy(actor, p));
  if (enemies.length === 0) {
    return { skillId: null, targetId: null };
  }
  const allies = isTeamMode
    ? allPlayers.filter((p) => p.alive && p.id !== actor.id && areAllies(actor, p))
    : [];

  const avgEnemyHp =
    enemies.reduce((sum, e) => sum + e.hp, 0) / Math.max(1, enemies.length);
  const lowestEnemyHpRatio = Math.min(
    ...enemies.map((e) => e.hp / Math.max(1, e.maxHp))
  );

  const noHeal = hasNoHealPassive(actor);
  const noBuff = hasNoBuffPassive(actor);
  const isGambler = actor.cpuArchetype === 'romance_chaos_gambler';
  const hpRatio = actor.maxHp > 0 ? actor.hp / actor.maxHp : 1;
  const hasUnchargedUltimate = actor.activeSkills.some(
    (s) => s.maxEnergy && (s.currentEnergy ?? 0) < s.maxEnergy
  );
  const hasReadyAttackNextTurn = actor.activeSkills.some(
    (s) =>
      s.skillCategory !== 'support' &&
      s.remainingCooldown <= 1 &&
      (!s.maxEnergy || (s.currentEnergy ?? 0) >= s.maxEnergy)
  );

  let bestSkillId = usable[0].itemId;
  let bestTargetId: number | null =
    usable[0].targetType === 'single' ? enemies[0].id : null;
  let bestScore = -Infinity;

  for (const skill of usable) {
    if (skill.targetType === 'self') {
      const canTargetAlly =
        isTeamMode && skill.effectTag !== 'chrono_reset' && allies.length > 0;
      const recipients = canTargetAlly ? [actor, ...allies] : [actor];

      let bestSelfScore = -Infinity;
      let bestSelfTargetId: number | null = null;

      for (const recipient of recipients) {
        const isAllyRecipient = recipient.id !== actor.id;
        const rNoHeal = hasNoHealPassive(recipient);
        const rNoBuff = hasNoBuffPassive(recipient);
        const rHpRatio = recipient.maxHp > 0 ? recipient.hp / recipient.maxHp : 1;
        const rHasAttackReady =
          recipient.id === actor.id
            ? hasReadyAttackNextTurn
            : recipient.activeSkills.some(
                (s) =>
                  s.skillCategory !== 'support' &&
                  s.remainingCooldown <= 1 &&
                  (!s.maxEnergy || (s.currentEnergy ?? 0) >= s.maxEnergy)
              );

        let score = 0;

        if (skill.effectTag === 'heal') {
          if (rNoHeal || recipient.hp >= recipient.maxHp * 0.92) {
            score = -100;
          } else {
            const rawHeal =
              (skill.acquiredValue + getEffectiveMag(actor) * 1.5) *
              (recipient.healPenaltyTurns > 0 ? 0.2 : 1);
            const effectiveHeal = Math.min(rawHeal, recipient.maxHp - recipient.hp);
            const urgency =
              rHpRatio <= 0.4
                ? isAllyRecipient
                  ? 2.65
                  : 2.4
                : rHpRatio <= 0.65
                  ? 1.55
                  : 0.7;
            score = effectiveHeal * urgency;
          }
        } else if (skill.effectTag === 'vital_surge') {
          if (rNoHeal || recipient.hp >= recipient.maxHp * 0.92) {
            score = -100;
          } else {
            const rawHeal =
              (recipient.maxHp * (skill.acquiredValue / 100) +
                getEffectiveDef(actor) * 2) *
              (recipient.healPenaltyTurns > 0 ? 0.2 : 1);
            const effectiveHeal = Math.min(rawHeal, recipient.maxHp - recipient.hp);
            const urgency =
              rHpRatio <= 0.42
                ? isAllyRecipient
                  ? 2.65
                  : 2.4
                : rHpRatio <= 0.68
                  ? 1.6
                  : 0.75;
            score = effectiveHeal * urgency;
          }
        } else if (skill.effectTag === 'chrono_reset') {
          const rawHeal = noHeal
            ? 0
            : (skill.acquiredValue + getEffectiveMag(actor) * 1.5) *
              (actor.healPenaltyTurns > 0 ? 0.2 : 1);
          const effectiveHeal = Math.min(rawHeal, actor.maxHp - actor.hp);
          const coolingCount = actor.activeSkills.filter(
            (s) => s.itemId !== skill.itemId && s.remainingCooldown > 0
          ).length;
          score =
            effectiveHeal * (hpRatio <= 0.5 ? 2.0 : 1.1) +
            coolingCount * 75 +
            (noBuff ? 0 : 70);
        } else if (skill.effectTag === 'iron_guard') {
          if (rNoBuff || recipient.ironGuardTurns > 1) {
            score = -100;
          } else {
            const allyBias = isAllyRecipient && rHpRatio < hpRatio ? 1.15 : 1.0;
            score =
              (skill.acquiredValue * 2.4 + 30) *
              (rHpRatio < 0.75 ? 1.25 : 0.95) *
              allyBias;
          }
        } else if (skill.effectTag === 'reflect_barrier') {
          if (rNoBuff || recipient.reflectBarrierTurns > 1) {
            score = -100;
          } else {
            const allyBias = isAllyRecipient && rHpRatio < hpRatio ? 1.12 : 1.0;
            score =
              skill.acquiredValue *
              2.0 *
              (enemies.length >= 2 ? 1.2 : 0.95) *
              allyBias;
          }
        } else if (skill.effectTag === 'acceleration') {
          if (rNoBuff || recipient.accelTurns > 1) {
            score = -100;
          } else {
            score = skill.acquiredValue * 1.8 + 20;
            if (isAllyRecipient) {
              const allyHasSpdSynergy =
                recipient.passiveSkills.some(
                  (p) => p.passiveId === 'velocity_evade' || p.passiveId === 'mirage_thorns'
                ) ||
                recipient.activeSkills.some(
                  (s) => s.scalingStat === 'SPD' || s.scalingStat === 'AVD'
                );
              if (allyHasSpdSynergy) score *= 1.18;
            }
          }
        } else if (skill.effectTag === 'war_cry') {
          if (rNoBuff || !rHasAttackReady || recipient.warCryTurns > 0) {
            score = -100;
          } else {
            const rPower = Math.max(
              getEffectiveAtk(recipient),
              getEffectiveMag(recipient)
            );
            const myPower = Math.max(getEffectiveAtk(actor), getEffectiveMag(actor));
            const powerBoost =
              isAllyRecipient && rPower > myPower
                ? Math.min(1.45, 1 + (rPower - myPower) / 45)
                : 1.0;
            score = skill.acquiredValue * 1.7 * powerBoost;
          }
        } else if (skill.effectTag === 'echo_stance') {
          if (rNoBuff || !rHasAttackReady || recipient.echoStanceTurns > 0) {
            score = -100;
          } else {
            const rPower = Math.max(
              getEffectiveAtk(recipient),
              getEffectiveMag(recipient)
            );
            const myPower = Math.max(getEffectiveAtk(actor), getEffectiveMag(actor));
            const powerBoost =
              isAllyRecipient && rPower > myPower
                ? Math.min(1.5, 1 + (rPower - myPower) / 40)
                : 1.0;
            score = (skill.acquiredValue * 2.1 + 40) * powerBoost;
          }
        } else if (skill.effectTag === 'guardian_cover') {
          const livingAllies = allies.filter((a) => a.alive);
          if (
            livingAllies.length === 0 ||
            noBuff ||
            actor.guardianCoverTurns > 1 ||
            skill.acquiredValue <= 0
          ) {
            score = -100;
          } else {
            const allyNeed = livingAllies.reduce((acc, a) => {
              const aHp = a.maxHp > 0 ? a.hp / a.maxHp : 1;
              return acc + (aHp < 0.6 ? 50 : 25);
            }, 0);
            const myBulkBonus = getEffectiveDef(actor) * 1.4 + (hpRatio > 0.55 ? 35 : -30);
            score = skill.acquiredValue * 1.6 + allyNeed + myBulkBonus;
          }
        }

        if (score > bestSelfScore) {
          bestSelfScore = score;
          bestSelfTargetId = canTargetAlly ? recipient.id : null;
        }
      }

      if (hasUnchargedUltimate && !skill.maxEnergy) {
        bestSelfScore += (skill.energyChargePct ?? 0) * 1.6;
      }

      if (bestSelfScore > bestScore) {
        bestScore = bestSelfScore;
        bestSkillId = skill.itemId;
        bestTargetId = bestSelfTargetId;
      }
      continue;
    }

    if (skill.targetType === 'all_allies') {
      const allyRecipients = [actor, ...allies];
      let score = 0;

      if (skill.effectTag === 'heal_all') {
        const rawHeal = skill.acquiredValue + getEffectiveMag(actor) * 0.85;
        let benefited = 0;
        for (const recipient of allyRecipients) {
          if (hasNoHealPassive(recipient)) continue;
          const rHpRatio =
            recipient.maxHp > 0 ? recipient.hp / recipient.maxHp : 1;
          if (recipient.hp >= recipient.maxHp * 0.92 && recipient.healBlock === 0) {
            continue;
          }
          const effectiveHeal = Math.min(
            rawHeal,
            Math.max(0, recipient.maxHp - recipient.hp) + recipient.healBlock
          );
          if (effectiveHeal <= 0) continue;
          const urgency =
            rHpRatio <= 0.4 ? 2.55 : rHpRatio <= 0.65 ? 1.55 : 0.75;
          score += effectiveHeal * urgency;
          benefited += 1;
        }
        if (benefited === 0) score = -100;
      } else if (skill.effectTag === 'team_buff') {
        let benefited = 0;
        for (const recipient of allyRecipients) {
          if (hasNoBuffPassive(recipient) || recipient.rallyTurns > 1) continue;
          score += skill.acquiredValue * 2.1 + 26;
          benefited += 1;
        }
        if (benefited === 0) score = -100;
      }

      if (hasUnchargedUltimate && !skill.maxEnergy && score > -50) {
        score += (skill.energyChargePct ?? 0) * 1.6;
      }

      if (score > bestScore) {
        bestScore = score;
        bestSkillId = skill.itemId;
        bestTargetId = null;
      }
      continue;
    }

    if (skill.targetType === 'chaos') {
      const score =
        skill.acquiredValue * (isGambler ? 1.5 : 1.15) +
        (hasUnchargedUltimate ? (skill.energyChargePct ?? 0) * 1.4 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestSkillId = skill.itemId;
        bestTargetId = null;
      }
      continue;
    }

    if (
      skill.targetType === 'all_enemies' ||
      skill.targetType === 'random_enemies' ||
      skill.targetType === 'random_all'
    ) {
      let totalVal = 0;
      if (skill.targetType === 'all_enemies') {
        if (skill.effectTag === 'heal_block') {
          for (const e of enemies) {
            const dmg = estimateExpectedDamageOnEnemy(actor, e, skill, round);
            const lethalBonus = dmg >= e.hp * 0.92 ? 190 : 0;
            totalVal += Math.min(dmg, e.hp) + lethalBonus;

            if (hasNoHealPassive(e)) continue;
            const hitProb = skill.sureHit
              ? 1
              : Math.max(0.05, 1 - getEffectiveAvd(e) / 100);
            const rawBlockGain =
              skill.acquiredValue > 0
                ? Math.max(1, Math.round(e.maxHp * (skill.acquiredValue / 1000)))
                : 0;
            const blockGain = Math.min(
              rawBlockGain,
              Math.max(0, e.hp - e.healBlock)
            );
            const eHasHealing =
              e.activeSkills.some((s) =>
                [
                  'heal',
                  'heal_all',
                  'vital_surge',
                  'drain',
                  'blood_siphon',
                  'chrono_reset',
                  'eternal_nova',
                ].includes(s.effectTag ?? '')
              ) ||
              e.passiveSkills.some(
                (p) =>
                  p.passiveId === 'regeneration' ||
                  p.passiveId === 'poison_heal' ||
                  p.passiveId === 'kill_triumph'
              );
            if (blockGain > 0) {
              const stackDamp = e.healBlock > blockGain * 2 ? 0.55 : 1.0;
              totalVal +=
                blockGain * (eHasHealing ? 1.7 : 0.6) * hitProb * stackDamp;
            }
          }
        } else {
          for (const e of enemies) {
            const dmg = estimateExpectedDamageOnEnemy(actor, e, skill, round);
            const lethalBonus = dmg >= e.hp * 0.92 ? 190 : 0;
            const vulnBonus =
              skill.effectTag === 'curse_vulnerable' && e.vulnerableTurns === 0 ? 35 : 0;
            const slowBonus =
              skill.effectTag === 'mirage_flare' && e.slowTurns === 0 ? 25 : 0;
            let splashBonus = 0;
            if (skill.effectTag === 'meteor_splash' && enemies.length > 1) {
              const hitProb = skill.sureHit
                ? 1
                : Math.max(0.05, 1 - getEffectiveAvd(e) / 100);
              splashBonus = dmg * 0.3 * 0.5 * (enemies.length - 1) * hitProb;
            }
            totalVal +=
              Math.min(dmg, e.hp) + lethalBonus + vulnBonus + slowBonus + splashBonus;
          }
          if (skill.effectTag === 'eternal_nova' && !noHeal) {
            totalVal += Math.min(actor.maxHp - actor.hp, totalVal * 0.3) * 0.85;
          }
          if (skill.effectTag === 'soul_cost') {
            const selfCost = Math.floor(actor.hp * 0.1);
            totalVal -= selfCost * (hpRatio < 0.35 ? 1.8 : 0.7);
          }
        }
      } else if (skill.targetType === 'random_enemies') {
        const avgDmg =
          enemies.reduce(
            (sum, e) => sum + estimateExpectedDamageOnEnemy(actor, e, skill, round),
            0
          ) / enemies.length;
        totalVal = avgDmg;
      } else {
        const totalTargets = enemies.length + allies.length + 1;
        const avgEnemyDmg =
          enemies.reduce(
            (sum, e) => sum + estimateExpectedDamageOnEnemy(actor, e, skill, round),
            0
          ) / enemies.length;
        const selfDmg = estimateExpectedDamageOnEnemy(actor, actor, skill, round);
        const selfPenaltyMult = isGambler
          ? 0.9
          : hpRatio < 0.45
            ? 2.6
            : 1.35;
        let allyPenalty = 0;
        for (const allyUnit of allies) {
          const allyDmg = estimateExpectedDamageOnEnemy(actor, allyUnit, skill, round);
          const allyHpRatio =
            allyUnit.maxHp > 0 ? allyUnit.hp / allyUnit.maxHp : 1;
          const allyPenaltyMult = isGambler
            ? 0.8
            : allyHpRatio < 0.45
              ? 2.4
              : 1.25;
          allyPenalty += (allyDmg / totalTargets) * allyPenaltyMult;
        }
        totalVal =
          avgEnemyDmg * (enemies.length / totalTargets) -
          (selfDmg / totalTargets) * selfPenaltyMult -
          allyPenalty;
      }

      if (hasUnchargedUltimate && !skill.maxEnergy) {
        totalVal += (skill.energyChargePct ?? 0) * 1.5;
      }

      if (totalVal > bestScore) {
        bestScore = totalVal;
        bestSkillId = skill.itemId;
        bestTargetId = null;
      }
      continue;
    }

    for (const enemy of enemies) {
      const dmg = estimateExpectedDamageOnEnemy(actor, enemy, skill, round);
      const effectiveDmg = Math.min(dmg, enemy.hp);
      const isLethal = dmg >= enemy.hp * 0.9;
      let score = effectiveDmg + getEnemyThreatScore(enemy) * 0.35;

      if (skill.effectTag === 'chain_bounce' && enemies.length >= 2) {
        const others = enemies.filter((e) => e.id !== enemy.id);
        const firstHitProb = skill.sureHit
          ? 1
          : Math.max(0.05, 1 - getEffectiveAvd(enemy) / 100);
        const avgOtherDmg =
          others.reduce(
            (sum, o) => sum + estimateExpectedDamageOnEnemy(actor, o, skill, round),
            0
          ) / others.length;
        const avgOtherHitProb =
          others.reduce(
            (sum, o) =>
              sum + (skill.sureHit ? 1 : Math.max(0.05, 1 - getEffectiveAvd(o) / 100)),
            0
          ) / others.length;
        const pBounce = Math.min(
          0.88,
          (Math.min(90, skill.acquiredSecondaryValue ?? 45) / 100) * avgOtherHitProb
        );
        const expectedExtraBounceDmg =
          avgOtherDmg * ((firstHitProb * pBounce) / Math.max(0.1, 1 - pBounce));
        score += Math.min(260, expectedExtraBounceDmg * 0.85);
      }

      if (isLethal) {
        score += 220;
        if (skill.effectTag === 'execution' || skill.effectTag === 'soul_harvest') {
          score += 95;
        }
        if (
          actor.passiveSkills.some(
            (p) => p.passiveId === 'kill_triumph' || p.passiveId === 'blood_feast'
          )
        ) {
          score += 75;
        }
      }

      if (skill.effectTag === 'poison' && !isLethal) {
        if (enemy.poisonTurns === 0) {
          const hasBulwark = enemy.passiveSkills.some(
            (p) => p.passiveId === 'bulwark_convert'
          );
          const tick = hasBulwark ? skill.acquiredValue * 0.5 : skill.acquiredValue;
          score += tick * Math.min(3, Math.ceil(enemy.hp / Math.max(30, tick))) * 0.95;
        } else {
          score -= 35;
        }
      }

      if (
        (skill.effectTag === 'drain' || skill.effectTag === 'blood_siphon') &&
        !noHeal
      ) {
        const absorbRatio = skill.effectTag === 'blood_siphon' ? 0.6 : 0.5;
        const healGain = Math.min(actor.maxHp - actor.hp, dmg * absorbRatio);
        score += healGain * (hpRatio < 0.6 ? 1.25 : 0.75);
      }

      if (skill.effectTag === 'buff_steal') {
        let stealValue = 0;
        if (enemy.ironGuardTurns > 0) stealValue += 55;
        if (enemy.warCryTurns > 0) stealValue += 60;
        if (enemy.accelTurns > 0) stealValue += 50;
        if (enemy.reflectBarrierTurns > 0) stealValue += 85;
        if (enemy.echoStanceTurns > 0) stealValue += 70;
        if (enemy.rallyTurns > 0) stealValue += 45;
        if (enemy.guardianCoverTurns > 0) stealValue += 40;
        if (enemy.reactiveArmorTurns > 0) stealValue += 35;
        if (enemy.retaliationSpdTurns > 0) stealValue += 30;
        if (enemy.evadeBoostReady) stealValue += 35;

        if (stealValue > 0) {
          score += noBuff ? stealValue * 0.55 : stealValue;
        } else if (!isLethal) {
          score -= 45;
        }
      }

      if (skill.effectTag === 'armor_break' && !isLethal) {
        score += getEffectiveDef(enemy) >= 10 ? 48 : 20;
      }
      if (skill.effectTag === 'weaken' && enemy.weakenTurns === 0 && !isLethal) {
        score += Math.max(getEffectiveAtk(enemy), getEffectiveMag(enemy)) * 1.4;
      }
      if (skill.effectTag === 'slow' && enemy.slowTurns === 0 && !isLethal) {
        score += 32;
      }
      if (skill.effectTag === 'stun_shock' && !isLethal) {
        score +=
          (enemy.vulnerableTurns === 0 ? 28 : 10) +
          Math.min(48, enemy.activeSkills.length * 14);
      }

      if (
        enemy.reflectBarrierTurns > 0 &&
        enemy.reflectBarrierPct > 0 &&
        skill.effectTag !== 'buff_steal'
      ) {
        const expectedReflect = dmg * (enemy.reflectBarrierPct / 100);
        if (expectedReflect >= actor.hp * 0.75 && !isLethal) {
          score -= expectedReflect * 1.5;
        } else {
          score -= expectedReflect * 0.65;
        }
      }

      if (
        !skill.sureHit &&
        getEffectiveAvd(enemy) >= 25 &&
        enemy.passiveSkills.some((p) => p.passiveId === 'mirage_thorns')
      ) {
        score -= 35;
      }

      if (skill.effectTag === 'blood_recoil') {
        const recoil = Math.floor(actor.maxHp * 0.08);
        score -= recoil * (hpRatio < 0.35 && !isLethal ? 2.1 : 0.65);
      }
      if (skill.effectTag === 'reckless' && !isLethal && !isGambler) {
        score -= enemies.length >= 2 ? 65 : 25;
      }

      if (hasUnchargedUltimate && !skill.maxEnergy) {
        score += (skill.energyChargePct ?? 0) * 1.5;
      }

      // 個人戦は漁夫の利警戒（無傷牽制）、チーム戦は逆に削れた敵へフォーカスして人数有利を作る
      if (enemies.length >= 2 && !isLethal) {
        const enemyHpRatio = enemy.hp / Math.max(1, enemy.maxHp);
        if (isTeamMode && allies.length > 0) {
          if (enemyHpRatio < 0.8) {
            score += (1 - enemyHpRatio) * 85;
          }
        } else {
          if (lowestEnemyHpRatio < 0.88) {
            if (enemyHpRatio >= 0.94) {
              score += 48;
            } else if (enemyHpRatio >= 0.82) {
              score += 22;
            }
          }
          const hpLead = enemy.hp - avgEnemyHp;
          if (hpLead > 0) {
            score += Math.min(85, hpLead * 0.14);
          }
        }
      }

      // 近接スコアの敵に全員が完全集中しすぎないよう微細な揺らぎを入れる
      score += (Math.random() - 0.5) * 24;

      if (score > bestScore) {
        bestScore = score;
        bestSkillId = skill.itemId;
        bestTargetId = enemy.id;
      }
    }
  }

  return { skillId: bestSkillId, targetId: bestTargetId };
}
