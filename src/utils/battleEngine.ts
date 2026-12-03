import { CATALOG } from '../data/catalog';
import {
  AcquiredActiveSkill,
  BattleLogEntry,
  FloatingFeedback,
  PlayerState,
} from '../types/game';

export function hasNoHealPassive(player: PlayerState): boolean {
  return player.passiveSkills.some((p) => p.passiveId === 'berserk_oath');
}

export function hasNoBuffPassive(player: PlayerState): boolean {
  return player.passiveSkills.some((p) => p.passiveId === 'arcane_solitude');
}

export function areAllies(a: PlayerState, b: PlayerState): boolean {
  return Boolean(a.team && b.team && a.team === b.team);
}

export function isEnemy(actor: PlayerState, target: PlayerState): boolean {
  if (target.id === actor.id) return false;
  return !areAllies(actor, target);
}

export function getEffectiveSpd(player: PlayerState): number {
  const firstStrike = player.passiveSkills.find(
    (p) => p.passiveId === 'first_strike'
  );
  const arcaneTurbine = player.passiveSkills.find(
    (p) => p.passiveId === 'arcane_turbine'
  );
  const turbineSpdBonus = arcaneTurbine
    ? Math.round(player.stats.MAG * (arcaneTurbine.acquiredValue / 100))
    : 0;
  const warCrySpd = player.warCryTurns > 0 ? 10 : 0;
  const accelSpd = player.accelTurns > 0 ? player.accelSpd : 0;
  const retSpd = player.retaliationSpdTurns > 0 ? player.retaliationSpdVal : 0;
  const slowPenalty = player.slowTurns > 0 ? player.slowSpd : 0;
  let spd =
    player.stats.SPD +
    (firstStrike ? firstStrike.acquiredValue : 0) +
    turbineSpdBonus +
    warCrySpd +
    accelSpd +
    retSpd -
    slowPenalty;

  const glassGale = player.passiveSkills.find(
    (p) => p.passiveId === 'glass_gale'
  );
  if (glassGale) {
    spd *= glassGale.acquiredValue;
  }
  const heavyFortress = player.passiveSkills.find(
    (p) => p.passiveId === 'heavy_fortress'
  );
  if (heavyFortress) {
    spd *= 0.5;
  }
  return Math.max(0, Math.round(spd));
}

export function getEffectiveDef(player: PlayerState): number {
  if (player.passiveSkills.some((p) => p.passiveId === 'glass_gale')) {
    return 0;
  }
  const martialFortitude = player.passiveSkills.find(
    (p) => p.passiveId === 'martial_fortitude'
  );
  const martialDefBonus = martialFortitude
    ? Math.round(player.stats.ATK * (martialFortitude.acquiredValue / 100))
    : 0;
  const base = Math.max(0, player.stats.DEF + martialDefBonus - player.defReduction);
  const guardBonus = player.ironGuardTurns > 0 ? player.ironGuardDef : 0;
  const reactiveBonus =
    player.reactiveArmorTurns > 0 ? player.reactiveArmorDef : 0;
  const rallyBonus = player.rallyTurns > 0 ? player.rallyDef : 0;
  let total = base + guardBonus + reactiveBonus + rallyBonus;
  if (player.recklessTurns > 0) {
    total = Math.floor(total * 0.5);
  }
  const heavyFortress = player.passiveSkills.find(
    (p) => p.passiveId === 'heavy_fortress'
  );
  if (heavyFortress) {
    total = Math.max(0, Math.round(total * heavyFortress.acquiredValue));
  }
  return total;
}

export function getEffectiveAvd(player: PlayerState): number {
  if (player.passiveSkills.some((p) => p.passiveId === 'heavy_fortress')) {
    return 0;
  }
  const guardBonus = player.ironGuardTurns > 0 ? 15 : 0;
  const accelBonus = player.accelTurns > 0 ? player.accelAvd : 0;
  const slowPenalty = player.slowTurns > 0 ? 15 : 0;
  const velocityEvade = player.passiveSkills.find(
    (p) => p.passiveId === 'velocity_evade'
  );
  const velocityBonus = velocityEvade
    ? Math.round(getEffectiveSpd(player) * (velocityEvade.acquiredValue / 100))
    : 0;
  return Math.min(
    100,
    Math.max(
      0,
      player.stats.AVD + guardBonus + accelBonus + velocityBonus - slowPenalty
    )
  );
}

export function getEffectiveAtk(player: PlayerState): number {
  const titanMight = player.passiveSkills.find(
    (p) => p.passiveId === 'titan_might'
  );
  const titanBonus = titanMight
    ? Math.round(player.maxHp * (titanMight.acquiredValue / 100))
    : 0;
  const martialFortitude = player.passiveSkills.find(
    (p) => p.passiveId === 'martial_fortitude'
  );
  const martialAtkBonus = martialFortitude
    ? Math.round(player.stats.DEF * (martialFortitude.acquiredValue / 100))
    : 0;

  const base =
    player.stats.ATK + player.battleAtkBonus + titanBonus + martialAtkBonus;
  let val = base;
  const atkBuffPct =
    (player.warCryTurns > 0 ? player.warCryPct : 0) +
    (player.rallyTurns > 0 ? player.rallyPct : 0);
  if (atkBuffPct > 0) {
    val = Math.round(val * (1 + atkBuffPct / 100));
  }
  if (player.weakenTurns > 0) {
    val = Math.round(val * 0.7);
  }
  const berserkOath = player.passiveSkills.find(
    (p) => p.passiveId === 'berserk_oath'
  );
  if (berserkOath) {
    val = Math.max(0, Math.round(val * berserkOath.acquiredValue));
  }
  return val;
}

export function getEffectiveMag(player: PlayerState): number {
  const manaCycle = player.passiveSkills.find(
    (p) => p.passiveId === 'mana_cycle'
  );
  const mcBonus = manaCycle ? Math.round(manaCycle.acquiredValue * 0.4) : 0;
  const titanMight = player.passiveSkills.find(
    (p) => p.passiveId === 'titan_might'
  );
  const titanBonus = titanMight
    ? Math.round(player.maxHp * (titanMight.acquiredValue / 100))
    : 0;
  const arcaneTurbine = player.passiveSkills.find(
    (p) => p.passiveId === 'arcane_turbine'
  );
  const turbineMagBonus = arcaneTurbine
    ? Math.round(player.stats.SPD * (arcaneTurbine.acquiredValue / 200))
    : 0;

  let val =
    player.stats.MAG +
    mcBonus +
    titanBonus +
    turbineMagBonus +
    player.battleMagBonus;
  const magBuffPct =
    (player.warCryTurns > 0 ? player.warCryPct : 0) +
    (player.rallyTurns > 0 ? player.rallyPct : 0);
  if (magBuffPct > 0) {
    val = Math.round(val * (1 + magBuffPct / 100));
  }
  if (player.weakenTurns > 0) {
    val = Math.round(val * 0.7);
  }
  const arcaneSolitude = player.passiveSkills.find(
    (p) => p.passiveId === 'arcane_solitude'
  );
  if (arcaneSolitude) {
    val = Math.max(0, Math.round(val * arcaneSolitude.acquiredValue));
  }
  return val;
}

/**
 * SPD降順で行動順を決定（同値のみランダム）
 */
export function buildRoundTurnOrder(players: PlayerState[]): number[] {
  const living = players.filter((p) => p.alive);
  const withTieBreaker = living.map((p) => ({
    id: p.id,
    spd: getEffectiveSpd(p),
    tie: Math.random(),
  }));

  withTieBreaker.sort((a, b) => {
    if (b.spd !== a.spd) return b.spd - a.spd;
    return a.tie - b.tie;
  });

  return withTieBreaker.map((x) => x.id);
}

function reduceCooldownsByOne(
  player: PlayerState,
  skipSkillId?: string
): AcquiredActiveSkill[] {
  return player.activeSkills.map((s) => {
    if (skipSkillId && s.itemId === skipSkillId) return s;
    if (s.remainingCooldown > 0) {
      return { ...s, remainingCooldown: s.remainingCooldown - 1 };
    }
    return s;
  });
}

function triggerManaCycle(
  player: PlayerState,
  skipSkillId?: string,
  chance = 1
): { player: PlayerState; triggered: boolean } {
  const hasManaCycle = player.passiveSkills.some(
    (p) => p.passiveId === 'mana_cycle'
  );
  if (!hasManaCycle || player.manaCycleUsedThisTurn) {
    return { player, triggered: false };
  }
  const anyCooling = player.activeSkills.some(
    (s) => s.itemId !== skipSkillId && s.remainingCooldown > 0
  );
  if (!anyCooling) {
    return { player, triggered: false };
  }
  if (chance < 1 && Math.random() >= chance) {
    return { player, triggered: false };
  }
  return {
    player: {
      ...player,
      manaCycleUsedThisTurn: true,
      activeSkills: reduceCooldownsByOne(player, skipSkillId),
    },
    triggered: true,
  };
}

let logSeq = 0;
function makeLog(
  round: number,
  message: string,
  tone: BattleLogEntry['tone'],
  actor?: PlayerState
): BattleLogEntry {
  logSeq += 1;
  return {
    id: `log_${round}_${logSeq}_${Date.now()}`,
    round,
    actorId: actor?.id,
    actorName: actor?.name,
    actorColorHex: actor?.color.hex,
    message,
    tone,
  };
}

function makeFeedback(
  playerId: number,
  text: string,
  tone: FloatingFeedback['tone']
): FloatingFeedback {
  logSeq += 1;
  return {
    id: `fb_${playerId}_${logSeq}_${Date.now()}`,
    playerId,
    text,
    tone,
  };
}

function applyHealWithBlock(
  target: PlayerState,
  rawHeal: number
): { actualHeal: number; absorbed: number } {
  const effectiveRawHeal =
    target.healPenaltyTurns > 0 ? Math.round(rawHeal * 0.2) : rawHeal;
  if (effectiveRawHeal <= 0 || hasNoHealPassive(target)) {
    return { actualHeal: 0, absorbed: 0 };
  }
  const absorbed =
    target.healBlock > 0 ? Math.min(target.healBlock, effectiveRawHeal) : 0;
  if (absorbed > 0) {
    target.healBlock -= absorbed;
  }
  const remaining = effectiveRawHeal - absorbed;
  const actualHeal = Math.min(
    remaining,
    Math.max(0, target.maxHp - target.hp)
  );
  target.hp += actualHeal;
  return { actualHeal, absorbed };
}

export interface TurnStartOutcome {
  players: PlayerState[];
  logs: BattleLogEntry[];
  feedbacks: FloatingFeedback[];
  actorStillAlive: boolean;
}

/**
 * 手番開始時の処理：毒・再生・バフ/デバフ持続ターン更新
 */
export function processTurnStart(
  players: PlayerState[],
  actorId: number,
  round: number
): TurnStartOutcome {
  const logs: BattleLogEntry[] = [];
  const feedbacks: FloatingFeedback[] = [];
  let actorStillAlive = true;

  const updated = players.map((p) => {
    if (p.id !== actorId || !p.alive) return p;

    let next: PlayerState = {
      ...p,
      manaCycleUsedThisTurn: false,
      ironGuardTurns: Math.max(0, p.ironGuardTurns - 1),
      warCryTurns: Math.max(0, p.warCryTurns - 1),
      accelTurns: Math.max(0, p.accelTurns - 1),
      reflectBarrierTurns: Math.max(0, p.reflectBarrierTurns - 1),
      echoStanceTurns: Math.max(0, p.echoStanceTurns - 1),
      rallyTurns: Math.max(0, p.rallyTurns - 1),
      guardianCoverTurns: Math.max(0, p.guardianCoverTurns - 1),
      healPenaltyTurns: Math.max(0, p.healPenaltyTurns - 1),
      recklessTurns: Math.max(0, p.recklessTurns - 1),
      weakenTurns: Math.max(0, p.weakenTurns - 1),
      slowTurns: Math.max(0, p.slowTurns - 1),
      vulnerableTurns: Math.max(0, p.vulnerableTurns - 1),
      reactiveArmorTurns: Math.max(0, p.reactiveArmorTurns - 1),
      retaliationSpdTurns: Math.max(0, p.retaliationSpdTurns - 1),
    };

    if (next.ironGuardTurns === 0 && p.ironGuardTurns > 0) {
      next.ironGuardDef = 0;
      logs.push(
        makeLog(round, `${next.name} のアイアンガード効果が切れた。`, 'buff', next)
      );
    }
    if (next.warCryTurns === 0 && p.warCryTurns > 0) {
      next.warCryPct = 0;
      logs.push(
        makeLog(round, `${next.name} のウォークライ効果が切れた。`, 'buff', next)
      );
    }
    if (next.accelTurns === 0 && p.accelTurns > 0) {
      next.accelSpd = 0;
      next.accelAvd = 0;
      logs.push(
        makeLog(round, `${next.name} のアクセラレーション効果が切れた。`, 'buff', next)
      );
    }
    if (next.reflectBarrierTurns === 0 && p.reflectBarrierTurns > 0) {
      next.reflectBarrierPct = 0;
      logs.push(
        makeLog(round, `${next.name} のリフレクトバリア効果が切れた。`, 'buff', next)
      );
    }
    if (next.echoStanceTurns === 0 && p.echoStanceTurns > 0) {
      next.echoStancePct = 0;
      logs.push(
        makeLog(round, `${next.name} の鏡像の陣効果が切れた。`, 'buff', next)
      );
    }
    if (next.rallyTurns === 0 && p.rallyTurns > 0) {
      next.rallyPct = 0;
      next.rallyDef = 0;
      logs.push(
        makeLog(round, `${next.name} の戦陣の鼓舞効果が切れた。`, 'buff', next)
      );
    }
    if (next.guardianCoverTurns === 0 && p.guardianCoverTurns > 0) {
      next.guardianCoverPct = 0;
      logs.push(
        makeLog(round, `${next.name} のガーディアンカバー効果が切れた。`, 'buff', next)
      );
    }
    if (next.healPenaltyTurns === 0 && p.healPenaltyTurns > 0) {
      logs.push(
        makeLog(round, `${next.name} の回復低下デバフ（回復20%）が切れた。`, 'neutral', next)
      );
    }
    if (next.slowTurns === 0) {
      next.slowSpd = 0;
    }
    if (next.vulnerableTurns === 0) {
      next.vulnerablePct = 0;
    }
    if (next.reactiveArmorTurns === 0) {
      next.reactiveArmorDef = 0;
    }
    if (next.retaliationSpdTurns === 0) {
      next.retaliationSpdVal = 0;
    }

    // 毒ダメージ（DEF無視・回避不可、重厚なる城壁で半減、毒血転化で無効化＆回復転換）
    if (next.poisonTurns > 0) {
      const hasBulwark = next.passiveSkills.some(
        (pas) => pas.passiveId === 'bulwark_convert'
      );
      const dmg =
        next.poisonDamage > 0 && hasBulwark
          ? Math.max(1, Math.round(next.poisonDamage * 0.5))
          : next.poisonDamage;
      const poisonHeal = next.passiveSkills.find(
        (pas) => pas.passiveId === 'poison_heal'
      );
      next.poisonTurns -= 1;

      if (poisonHeal && poisonHeal.acquiredValue > 0 && dmg > 0) {
        const rawConvert = Math.round(dmg * (poisonHeal.acquiredValue / 100));
        if (hasNoHealPassive(next)) {
          feedbacks.push(makeFeedback(next.id, '毒無効', 'buff'));
          logs.push(
            makeLog(
              round,
              `${next.name} は毒血転化で毒ダメージ（${dmg}）を無効化した（回復不可のため回復なし・残り${next.poisonTurns}ターン）。`,
              'neutral',
              next
            )
          );
        } else if (rawConvert > 0) {
          const { actualHeal, absorbed } = applyHealWithBlock(next, rawConvert);
          if (actualHeal > 0) {
            feedbacks.push(
              makeFeedback(next.id, `毒転化 +${actualHeal}`, 'heal')
            );
            logs.push(
              makeLog(
                round,
                `${next.name} の毒血転化！ 毒ダメージ（${dmg}）を無効化し HP を ${actualHeal} 回復${
                  absorbed > 0
                    ? `（回復阻害に ${absorbed} 吸収・残${next.healBlock}）`
                    : ''
                }（残り${next.poisonTurns}ターン）。`,
                'heal',
                next
              )
            );
            const mc = triggerManaCycle(next, undefined, 0.5);
            next = mc.player;
            if (mc.triggered) {
              logs.push(
                makeLog(
                  round,
                  `${next.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
                  'buff',
                  next
                )
              );
            }
          } else if (absorbed > 0) {
            feedbacks.push(makeFeedback(next.id, `阻害 -${absorbed}`, 'miss'));
            logs.push(
              makeLog(
                round,
                `${next.name} の毒血転化！ 毒（${dmg}）を無効化したが、回復（${rawConvert}）は回復阻害に吸収された（残阻害 ${next.healBlock}・残り${next.poisonTurns}ターン）。`,
                'neutral',
                next
              )
            );
          } else {
            feedbacks.push(makeFeedback(next.id, '毒無効', 'buff'));
            logs.push(
              makeLog(
                round,
                `${next.name} は毒血転化で毒ダメージ（${dmg}）を無効化した（HP満タン・残り${next.poisonTurns}ターン）。`,
                'heal',
                next
              )
            );
          }
        } else {
          feedbacks.push(makeFeedback(next.id, '毒無効', 'buff'));
          logs.push(
            makeLog(
              round,
              `${next.name} は毒血転化で毒ダメージ（${dmg}）を無効化した（残り${next.poisonTurns}ターン）。`,
              'buff',
              next
            )
          );
        }
      } else {
        next.hp = Math.max(0, next.hp - dmg);
        next.healBlock = Math.min(next.healBlock, next.hp);
        if (dmg > 0) {
          feedbacks.push(makeFeedback(next.id, `毒 -${dmg}`, 'damage'));
          logs.push(
            makeLog(
              round,
              `${next.name} は毒により ${dmg} ダメージを受けた（残り${next.poisonTurns}ターン）。`,
              'damage',
              next
            )
          );
        }
        if (next.hp <= 0) {
          next.alive = false;
          actorStillAlive = false;
          feedbacks.push(makeFeedback(next.id, '戦闘不能', 'ko'));
          logs.push(
            makeLog(round, `${next.name} は毒で倒れた！`, 'ko', next)
          );
          return next;
        }
      }
    }

    // パッシブ：再生の息吹
    const regen = next.passiveSkills.find(
      (pas) => pas.passiveId === 'regeneration'
    );
    if (
      regen &&
      regen.acquiredValue > 0 &&
      (next.hp < next.maxHp || next.healBlock > 0) &&
      !hasNoHealPassive(next)
    ) {
      const { actualHeal, absorbed } = applyHealWithBlock(
        next,
        regen.acquiredValue
      );
      if (actualHeal > 0) {
        feedbacks.push(makeFeedback(next.id, `+${actualHeal}`, 'heal'));
        logs.push(
          makeLog(
            round,
            `${next.name} は再生の息吹で HP を ${actualHeal} 回復した${
              absorbed > 0
                ? `（回復阻害に ${absorbed} 吸収・残${next.healBlock}）`
                : ''
            }。`,
            'heal',
            next
          )
        );
        const mc = triggerManaCycle(next, undefined, 0.5);
        next = mc.player;
        if (mc.triggered) {
          logs.push(
            makeLog(
              round,
              `${next.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
              'buff',
              next
            )
          );
        }
      } else if (absorbed > 0) {
        feedbacks.push(makeFeedback(next.id, `阻害 -${absorbed}`, 'miss'));
        logs.push(
          makeLog(
            round,
            `${next.name} の再生の息吹（${regen.acquiredValue}回復）は回復阻害に吸収された（残阻害 ${next.healBlock}）。`,
            'neutral',
            next
          )
        );
      }
    }

    return next;
  });

  return { players: updated, logs, feedbacks, actorStillAlive };
}

export interface SkillExecutionOutcome {
  players: PlayerState[];
  logs: BattleLogEntry[];
  feedbacks: FloatingFeedback[];
  hitOccurred: boolean;
  missOccurred: boolean;
  healOccurred: boolean;
  buffOccurred: boolean;
}

/**
 * アクティブスキル発動（または待機）の解決
 */
export function executeSkillAction(
  players: PlayerState[],
  actorId: number,
  skillId: string | null,
  targetId: number | null,
  round: number
): SkillExecutionOutcome {
  const logs: BattleLogEntry[] = [];
  const feedbacks: FloatingFeedback[] = [];
  let working = players.map((p) => ({
    ...p,
    activeSkills: p.activeSkills.map((s) => ({ ...s })),
  }));

  const actorIndex = working.findIndex((p) => p.id === actorId);
  if (actorIndex === -1) {
    return {
      players: working,
      logs,
      feedbacks,
      hitOccurred: false,
      missOccurred: false,
      healOccurred: false,
      buffOccurred: false,
    };
  }

  let actor = working[actorIndex];

  // 待機
  if (!skillId) {
    actor.activeSkills = reduceCooldownsByOne(actor);
    working[actorIndex] = actor;
    logs.push(
      makeLog(
        round,
        `${actor.name} は発動できるスキルがなく待機した。`,
        'neutral',
        actor
      )
    );
    return {
      players: working,
      logs,
      feedbacks,
      hitOccurred: false,
      missOccurred: false,
      healOccurred: false,
      buffOccurred: false,
    };
  }

  const ownedSkill = actor.activeSkills.find((s) => s.itemId === skillId);
  if (!ownedSkill) {
    return {
      players: working,
      logs,
      feedbacks,
      hitOccurred: false,
      missOccurred: false,
      healOccurred: false,
      buffOccurred: false,
    };
  }

  let hitOccurred = false;
  let missOccurred = false;
  let healOccurred = false;
  let buffOccurred = false;

  const finalizeActorSkills = (
    targetActor: PlayerState,
    usedItemId: string,
    appliedCooldown: number,
    chargeGainPct: number
  ): PlayerState => {
    const newlyChargedNames: string[] = [];
    const chargeUpdates: string[] = [];
    const updatedSkills = reduceCooldownsByOne(targetActor, usedItemId).map((s) => {
      if (s.itemId === usedItemId) {
        return {
          ...s,
          remainingCooldown: appliedCooldown,
          currentEnergy: s.maxEnergy ? 0 : s.currentEnergy,
        };
      }
      if (s.maxEnergy && s.maxEnergy > 0 && chargeGainPct > 0) {
        const prevE = s.currentEnergy ?? 0;
        if (prevE < s.maxEnergy) {
          const nextE = Math.min(s.maxEnergy, prevE + chargeGainPct);
          if (nextE >= s.maxEnergy) {
            newlyChargedNames.push(s.name);
          } else {
            chargeUpdates.push(`${s.name} (${nextE}%)`);
          }
          return { ...s, currentEnergy: nextE };
        }
      }
      return s;
    });

    if (chargeUpdates.length > 0) {
      logs.push(
        makeLog(
          round,
          `${targetActor.name} のチャージ進行：${chargeUpdates.join('・')}`,
          'neutral',
          targetActor
        )
      );
    }

    for (const sName of newlyChargedNames) {
      feedbacks.push(makeFeedback(targetActor.id, `${sName} 準備完了!`, 'buff'));
      logs.push(
        makeLog(
          round,
          `${targetActor.name} の「${sName}」のエネルギーが100%に達し、発動可能になった！`,
          'buff',
          targetActor
        )
      );
    }

    return { ...targetActor, activeSkills: updatedSkills };
  };

  let skill = ownedSkill;
  let resolvedTargetId = targetId;

  if (ownedSkill.effectTag === 'pandora_roulette') {
    if (ownedSkill.acquiredValue <= 0) {
      logs.push(
        makeLog(
          round,
          `${actor.name} の ${ownedSkill.name}！ しかし出力0%のため不発に終わった！`,
          'neutral',
          actor
        )
      );
      actor = finalizeActorSkills(
        actor,
        ownedSkill.itemId,
        ownedSkill.cooldown,
        ownedSkill.energyChargePct ?? 18
      );
      working[actorIndex] = actor;
      return {
        players: working,
        logs,
        feedbacks,
        hitOccurred,
        missOccurred,
        healOccurred,
        buffOccurred,
      };
    }

    const pool = CATALOG.filter(
      (c) =>
        c.category === 'active' &&
        c.id !== ownedSkill.itemId &&
        c.skillCategory &&
        c.targetType
    );
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const scaledValue = Math.round(
      picked.baseValue * (ownedSkill.acquiredValue / 100)
    );
    const scaledSecondaryValue =
      picked.secondaryBaseValue !== undefined
        ? Math.min(
            90,
            Math.round(picked.secondaryBaseValue * (ownedSkill.acquiredValue / 100))
          )
        : undefined;
    const livingEnemies = working.filter((p) => p.alive && isEnemy(actor, p));

    if (picked.targetType === 'single' && livingEnemies.length > 0) {
      resolvedTargetId =
        livingEnemies[Math.floor(Math.random() * livingEnemies.length)].id;
    } else {
      resolvedTargetId = null;
    }

    logs.push(
      makeLog(
        round,
        `${actor.name} の ${ownedSkill.name}（出力${ownedSkill.acquiredValue}%）→ 【${picked.name}】（効果値 ${scaledValue}${
          scaledSecondaryValue !== undefined ? ` / 継続 ${scaledSecondaryValue}%` : ''
        }）が飛び出した！`,
        'buff',
        actor
      )
    );

    skill = {
      itemId: ownedSkill.itemId,
      name: picked.name,
      skillCategory: picked.skillCategory!,
      scalingStat: picked.scalingStat,
      acquiredValue: scaledValue,
      acquiredSecondaryValue: scaledSecondaryValue,
      cooldown: ownedSkill.cooldown,
      remainingCooldown: ownedSkill.remainingCooldown,
      energyChargePct: picked.energyChargePct ?? ownedSkill.energyChargePct,
      targetType: picked.targetType!,
      hitCount: picked.hitCount ?? 1,
      sureHit: picked.sureHit,
      ignoreDef: picked.ignoreDef,
      armorPiercePct: picked.armorPiercePct,
      statScale: picked.statScale,
      flatBonus: picked.flatBonus,
      varianceRange: picked.varianceRange,
      executeScaling: picked.executeScaling,
      effectTag: picked.effectTag,
      traitLabel: picked.traitLabel,
      description: picked.description,
    };
  }

  // 自身または味方単体の回復・バフスキル（クロノリセット・ガーディアンカバーは自身専用）
  if (skill.targetType === 'self') {
    const canTargetAlly =
      skill.effectTag !== 'chrono_reset' &&
      skill.effectTag !== 'guardian_cover';
    const targetRecipientIndex =
      canTargetAlly && resolvedTargetId !== null
        ? working.findIndex(
            (p) =>
              p.id === resolvedTargetId &&
              p.alive &&
              (p.id === actor.id || areAllies(actor, p))
          )
        : actorIndex;
    const recipientIndex =
      targetRecipientIndex !== -1 ? targetRecipientIndex : actorIndex;
    let recipient = working[recipientIndex];
    const isAllyCast = recipient.id !== actor.id;
    const skillIntro = isAllyCast
      ? `${actor.name} は ${recipient.name} に ${skill.name}！`
      : `${actor.name} の ${skill.name}！`;

    const noHeal = hasNoHealPassive(recipient);
    const noBuff = hasNoBuffPassive(recipient);

    if (skill.effectTag === 'heal') {
      if (noHeal) {
        feedbacks.push(makeFeedback(recipient.id, '回復不可', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかし回復不可効果によりHPを回復できなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        const rawHeal =
          skill.acquiredValue + Math.round(getEffectiveMag(actor) * 1.5);
        const { actualHeal, absorbed } = applyHealWithBlock(recipient, rawHeal);
        if (actualHeal > 0) {
          healOccurred = true;
          feedbacks.push(makeFeedback(recipient.id, `+${actualHeal} HP`, 'heal'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} ${isAllyCast ? `${recipient.name} の` : ''}HPが ${actualHeal} 回復した${
                absorbed > 0
                  ? `（回復阻害に ${absorbed} 吸収・残${recipient.healBlock}）`
                  : ''
              }。`,
              'heal',
              actor
            )
          );
        } else if (absorbed > 0) {
          feedbacks.push(makeFeedback(recipient.id, `阻害 -${absorbed}`, 'miss'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} 回復は回復阻害に吸収された（${absorbed}消費・残阻害 ${recipient.healBlock}）！`,
              'neutral',
              actor
            )
          );
        } else {
          feedbacks.push(makeFeedback(recipient.id, '+0 HP', 'heal'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} ${isAllyCast ? `${recipient.name} の` : ''}HPは満タンだった。`,
              'heal',
              actor
            )
          );
        }
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
        if (actualHeal > 0) {
          const mc = triggerManaCycle(actor, skill.itemId, 0.5);
          actor = mc.player;
          if (mc.triggered) {
            logs.push(
              makeLog(
                round,
                `${actor.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
                'buff',
                actor
              )
            );
          }
        }
      }
    } else if (skill.effectTag === 'iron_guard') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        recipient.ironGuardTurns = 2;
        recipient.ironGuardDef = skill.acquiredValue;
        buffOccurred = true;
        feedbacks.push(
          makeFeedback(recipient.id, `DEF+${skill.acquiredValue}`, 'buff')
        );
        logs.push(
          makeLog(
            round,
            `${skillIntro} 2ターン DEF+${skill.acquiredValue}・AVD+15%。`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'war_cry') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        recipient.warCryTurns = 2;
        recipient.warCryPct = skill.acquiredValue;
        buffOccurred = true;
        feedbacks.push(
          makeFeedback(recipient.id, `ATK/MAG+${skill.acquiredValue}%`, 'buff')
        );
        logs.push(
          makeLog(
            round,
            `${skillIntro} 2ターン ATK・MAG+${skill.acquiredValue}%、SPD+10！`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'acceleration') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        const avdGain = Math.round(skill.acquiredValue * 0.6);
        recipient.accelTurns = 2;
        recipient.accelSpd = skill.acquiredValue;
        recipient.accelAvd = avdGain;
        buffOccurred = true;
        feedbacks.push(
          makeFeedback(recipient.id, `SPD+${skill.acquiredValue}`, 'buff')
        );
        logs.push(
          makeLog(
            round,
            `${skillIntro} 2ターン SPD+${skill.acquiredValue}・AVD+${avdGain}%！`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'reflect_barrier') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        recipient.reflectBarrierTurns = 2;
        recipient.reflectBarrierPct = skill.acquiredValue;
        buffOccurred = true;
        feedbacks.push(
          makeFeedback(recipient.id, `反射${skill.acquiredValue}%`, 'buff')
        );
        logs.push(
          makeLog(
            round,
            `${skillIntro} 2ターン 被ダメージの${skill.acquiredValue}%を反射！`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'echo_stance') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        recipient.echoStanceTurns = 2;
        recipient.echoStancePct = skill.acquiredValue;
        buffOccurred = true;
        feedbacks.push(
          makeFeedback(recipient.id, `多段化 ${skill.acquiredValue}%`, 'buff')
        );
        logs.push(
          makeLog(
            round,
            `${skillIntro} 2ターン 全攻撃が+1回化＆1撃威力${skill.acquiredValue}%！`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'guardian_cover') {
      if (noBuff) {
        feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかしバフ無効効果により発動しなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        const coverPct = Math.min(100, Math.max(0, skill.acquiredValue));
        recipient.guardianCoverTurns = 4;
        recipient.guardianCoverPct = coverPct;
        recipient.healPenaltyTurns = 4;
        buffOccurred = true;
        feedbacks.push(makeFeedback(recipient.id, `肩代${coverPct}%`, 'buff'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} 4ターン 味方への単体攻撃を${coverPct}%の確率で肩代わり（回避無効）＋自身に回復低下デバフ（4T・回復20%）！`,
            'buff',
            actor
          )
        );
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
      }
    } else if (skill.effectTag === 'chrono_reset') {
      const selfNoHeal = hasNoHealPassive(actor);
      const selfNoBuff = hasNoBuffPassive(actor);
      const rawHeal = selfNoHeal
        ? 0
        : skill.acquiredValue + Math.round(getEffectiveMag(actor) * 1.5);
      const { actualHeal, absorbed } = selfNoHeal
        ? { actualHeal: 0, absorbed: 0 }
        : applyHealWithBlock(actor, rawHeal);
      if (actualHeal > 0) healOccurred = true;
      buffOccurred = true;

      actor.activeSkills = actor.activeSkills.map((s) =>
        s.itemId === skill.itemId ? s : { ...s, remainingCooldown: 0 }
      );
      if (!selfNoBuff) {
        actor.accelTurns = Math.max(actor.accelTurns, 2);
        actor.accelSpd = Math.max(actor.accelSpd, 30);
        actor.accelAvd = Math.max(actor.accelAvd, 20);
      }

      feedbacks.push(
        makeFeedback(
          actor.id,
          selfNoHeal
            ? '全CT0'
            : actualHeal > 0
              ? `全CT0/+${actualHeal}HP`
              : `全CT0/阻害-${absorbed}`,
          selfNoHeal || actualHeal === 0 ? 'buff' : 'heal'
        )
      );
      logs.push(
        makeLog(
          round,
          `${actor.name} の ${skill.name}！ ${
            selfNoHeal
              ? '回復不可のため回復なし＆'
              : actualHeal > 0
                ? `HP+${actualHeal}回復${
                    absorbed > 0 ? `（阻害-${absorbed}）` : ''
                  }＆`
                : absorbed > 0
                  ? `回復は阻害に吸収（残${actor.healBlock}）＆`
                  : 'HP+0回復＆'
          }他全スキルのCTを0にリセット${
            selfNoBuff ? '（バフ無効のため加速効果なし）' : '＆2T SPD+30・AVD+20%！'
          }`,
          selfNoHeal || actualHeal === 0 ? 'buff' : 'heal',
          actor
        )
      );
      if (actualHeal > 0) {
        const mc = triggerManaCycle(actor, skill.itemId, 0.5);
        actor = mc.player;
      }
    } else if (skill.effectTag === 'vital_surge') {
      if (noHeal) {
        feedbacks.push(makeFeedback(recipient.id, '回復不可', 'miss'));
        logs.push(
          makeLog(
            round,
            `${skillIntro} しかし回復不可効果によりHPを回復できなかった！`,
            'neutral',
            actor
          )
        );
      } else {
        const rawHeal =
          Math.round(recipient.maxHp * (skill.acquiredValue / 100)) +
          getEffectiveDef(actor) * 2;
        const { actualHeal, absorbed } = applyHealWithBlock(recipient, rawHeal);
        if (actualHeal > 0) {
          healOccurred = true;
          feedbacks.push(makeFeedback(recipient.id, `+${actualHeal} HP`, 'heal'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} ${isAllyCast ? `${recipient.name} の` : ''}HPが ${actualHeal} 回復した${
                absorbed > 0
                  ? `（回復阻害に ${absorbed} 吸収・残${recipient.healBlock}）`
                  : ''
              }。`,
              'heal',
              actor
            )
          );
        } else if (absorbed > 0) {
          feedbacks.push(makeFeedback(recipient.id, `阻害 -${absorbed}`, 'miss'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} 回復は回復阻害に吸収された（${absorbed}消費・残阻害 ${recipient.healBlock}）！`,
              'neutral',
              actor
            )
          );
        } else {
          feedbacks.push(makeFeedback(recipient.id, '+0 HP', 'heal'));
          logs.push(
            makeLog(
              round,
              `${skillIntro} ${isAllyCast ? `${recipient.name} の` : ''}HPは満タンだった。`,
              'heal',
              actor
            )
          );
        }
        working[recipientIndex] = recipient;
        if (recipientIndex === actorIndex) actor = recipient;
        if (actualHeal > 0) {
          const mc = triggerManaCycle(actor, skill.itemId, 0.5);
          actor = mc.player;
          if (mc.triggered) {
            logs.push(
              makeLog(
                round,
                `${actor.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
                'buff',
                actor
              )
            );
          }
        }
      }
    }

    actor = finalizeActorSkills(
      actor,
      skill.itemId,
      skill.cooldown,
      skill.energyChargePct ?? 0
    );
    working[actorIndex] = actor;

    return {
      players: working,
      logs,
      feedbacks,
      hitOccurred,
      missOccurred,
      healOccurred,
      buffOccurred,
    };
  }

  // 味方全体（自分含む）小回復・微バフスキル
  if (skill.targetType === 'all_allies') {
    const allyIndices = working
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.alive && (p.id === actor.id || areAllies(actor, p)));

    if (skill.effectTag === 'heal_all') {
      const rawHeal =
        skill.acquiredValue + Math.round(getEffectiveMag(actor) * 0.85);
      let anyActualHeal = false;
      const summaryParts: string[] = [];

      for (const { idx } of allyIndices) {
        const recipient = working[idx];
        if (hasNoHealPassive(recipient)) {
          feedbacks.push(makeFeedback(recipient.id, '回復不可', 'miss'));
          summaryParts.push(`${recipient.name}:回復不可`);
        } else {
          const { actualHeal, absorbed } = applyHealWithBlock(
            recipient,
            rawHeal
          );
          if (actualHeal > 0) {
            anyActualHeal = true;
            healOccurred = true;
            feedbacks.push(
              makeFeedback(recipient.id, `+${actualHeal} HP`, 'heal')
            );
            summaryParts.push(
              `${recipient.name}+${actualHeal}${
                absorbed > 0 ? `(阻害-${absorbed})` : ''
              }`
            );
          } else if (absorbed > 0) {
            feedbacks.push(
              makeFeedback(recipient.id, `阻害 -${absorbed}`, 'miss')
            );
            summaryParts.push(
              `${recipient.name}:阻害-${absorbed}(残${recipient.healBlock})`
            );
          } else {
            feedbacks.push(makeFeedback(recipient.id, '+0 HP', 'heal'));
            summaryParts.push(`${recipient.name}:満タン`);
          }
        }
        working[idx] = recipient;
        if (idx === actorIndex) actor = recipient;
      }

      logs.push(
        makeLog(
          round,
          `${actor.name} の ${skill.name}！ 味方全体へ回復（${summaryParts.join(' / ')}）。`,
          anyActualHeal ? 'heal' : 'neutral',
          actor
        )
      );

      if (anyActualHeal) {
        const mc = triggerManaCycle(actor, skill.itemId, 0.5);
        actor = mc.player;
        if (mc.triggered) {
          logs.push(
            makeLog(
              round,
              `${actor.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
              'buff',
              actor
            )
          );
        }
      }
    } else if (skill.effectTag === 'team_buff') {
      const defGain = Math.round(skill.acquiredValue * 0.8);
      const summaryParts: string[] = [];

      for (const { idx } of allyIndices) {
        const recipient = working[idx];
        if (hasNoBuffPassive(recipient)) {
          feedbacks.push(makeFeedback(recipient.id, 'バフ無効', 'miss'));
          summaryParts.push(`${recipient.name}:バフ無効`);
        } else {
          recipient.rallyTurns = 2;
          recipient.rallyPct = skill.acquiredValue;
          recipient.rallyDef = defGain;
          buffOccurred = true;
          feedbacks.push(
            makeFeedback(
              recipient.id,
              `鼓舞 +${skill.acquiredValue}%`,
              'buff'
            )
          );
          summaryParts.push(`${recipient.name}`);
        }
        working[idx] = recipient;
        if (idx === actorIndex) actor = recipient;
      }

      logs.push(
        makeLog(
          round,
          `${actor.name} の ${skill.name}！ 2ターン ATK・MAG+${skill.acquiredValue}%・DEF+${defGain}（${summaryParts.join(' / ')}）！`,
          'buff',
          actor
        )
      );
    }

    actor = finalizeActorSkills(
      actor,
      skill.itemId,
      skill.cooldown,
      skill.energyChargePct ?? 0
    );
    working[actorIndex] = actor;

    return {
      players: working,
      logs,
      feedbacks,
      hitOccurred,
      missOccurred,
      healOccurred,
      buffOccurred,
    };
  }

  // 代償：発動前コスト（ソウルバースト：現在HPの10%）
  if (skill.effectTag === 'soul_cost' && actor.hp > 1) {
    const costHp = Math.min(actor.hp - 1, Math.floor(actor.hp * 0.1));
    if (costHp > 0) {
      actor.hp -= costHp;
      actor.healBlock = Math.min(actor.healBlock, actor.hp);
      feedbacks.push(makeFeedback(actor.id, `代償 -${costHp}`, 'damage'));
      logs.push(
        makeLog(
          round,
          `${actor.name} はソウルバーストの代償として HP を ${costHp} 消費した。`,
          'neutral',
          actor
        )
      );
    }
  }

  // 攻撃倍率の計算（発動時点）
  // getEffectiveAtk/Mag/Def/Spd/Avd は最終補正を反映している
  const getSkillStatFactor = (): number => {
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
  };
  const statFactor = getSkillStatFactor();

  let dmgMultiplier = 1;
  const desperation = actor.passiveSkills.find(
    (p) => p.passiveId === 'desperation'
  );
  if (desperation && actor.hp <= actor.maxHp * 0.5) {
    dmgMultiplier += desperation.acquiredValue / 100;
  }
  const firstStrike = actor.passiveSkills.find(
    (p) => p.passiveId === 'first_strike'
  );
  if (firstStrike && round === 1) {
    dmgMultiplier += 0.2;
  }
  const evadeCounter = actor.passiveSkills.find(
    (p) => p.passiveId === 'evade_counter'
  );
  const usedEvadeBoost = Boolean(actor.evadeBoostReady && evadeCounter);
  if (usedEvadeBoost && evadeCounter) {
    dmgMultiplier += evadeCounter.acquiredValue / 100;
  }

  // 多段化シナジー（パッシブ「分身連撃」+ バフ「鏡像の陣」）
  const phantomEcho = actor.passiveSkills.find(
    (p) => p.passiveId === 'phantom_echo'
  );
  const echoStanceActive = actor.echoStanceTurns > 0;
  const extraHits = (phantomEcho ? 2 : 0) + (echoStanceActive ? 1 : 0);
  let splitPowerRatio = 1;
  if (phantomEcho) {
    splitPowerRatio *= phantomEcho.acquiredValue / 100;
  }
  if (echoStanceActive) {
    splitPowerRatio *= actor.echoStancePct / 100;
  }

  // ヒットシーケンス構築（単体連撃 / ランダム複数 / 全体）
  const hitsToResolve: Array<() => number | null> = [];
  const baseHits = Math.max(1, skill.hitCount || 1);

  if (skill.targetType === 'all_enemies') {
    const fixedTargets = working
      .filter((p) => p.alive && isEnemy(actor, p))
      .map((p) => p.id);
    const hitsPerEnemy = 1 + extraHits;
    for (const tid of fixedTargets) {
      for (let h = 0; h < hitsPerEnemy; h++) {
        hitsToResolve.push(() => tid);
      }
    }
  } else if (skill.targetType === 'random_enemies') {
    const totalHits = baseHits + extraHits;
    for (let h = 0; h < totalHits; h++) {
      hitsToResolve.push(() => {
        const candidates = working.filter((p) => p.alive && isEnemy(actor, p));
        if (candidates.length === 0) return null;
        return candidates[Math.floor(Math.random() * candidates.length)].id;
      });
    }
  } else if (skill.targetType === 'random_all') {
    const totalHits = baseHits + extraHits;
    for (let h = 0; h < totalHits; h++) {
      hitsToResolve.push(() => {
        const candidates = working.filter((p) => p.alive);
        if (candidates.length === 0) return null;
        return candidates[Math.floor(Math.random() * candidates.length)].id;
      });
    }
  } else if (skill.effectTag === 'chain_bounce') {
    hitsToResolve.push(() => {
      const t = working.find((p) => p.id === resolvedTargetId && p.alive);
      return t ? t.id : null;
    });
  } else {
    const totalHits = baseHits + extraHits;
    for (let h = 0; h < totalHits; h++) {
      hitsToResolve.push(() => {
        const t = working.find((p) => p.id === resolvedTargetId && p.alive);
        return t ? t.id : null;
      });
    }
  }

  let remainingBounceEchoHits =
    skill.effectTag === 'chain_bounce' ? extraHits : 0;

  // 1回のスキル行動内で1度だけ発動する被弾時パッシブ等の重複防止
  const onHitTriggeredTargets = new Set<number>();
  const healBlockAppliedTargets = new Set<number>();
  let executionResetReady = false;

  const applyKillRewards = (
    killer: PlayerState,
    usedSkillId?: string,
    usedEffectTag?: AcquiredActiveSkill['effectTag']
  ): PlayerState => {
    let updated = { ...killer };

    const mc = triggerManaCycle(updated, usedSkillId);
    updated = mc.player;
    if (mc.triggered) {
      logs.push(
        makeLog(
          round,
          `${updated.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
          'buff',
          updated
        )
      );
    }

    const triumph = updated.passiveSkills.find(
      (p) => p.passiveId === 'kill_triumph'
    );
    if (triumph) {
      const healPct = triumph.acquiredValue;
      const rawHeal = hasNoHealPassive(updated)
        ? 0
        : Math.round(updated.maxHp * (healPct / 100));
      const { actualHeal, absorbed } = applyHealWithBlock(updated, rawHeal);
      if (actualHeal > 0) {
        healOccurred = true;
        feedbacks.push(makeFeedback(updated.id, `凱歌 +${actualHeal}`, 'heal'));
      } else if (absorbed > 0) {
        feedbacks.push(makeFeedback(updated.id, `阻害 -${absorbed}`, 'miss'));
      }
      updated.activeSkills = reduceCooldownsByOne(updated, usedSkillId);
      logs.push(
        makeLog(
          round,
          `${updated.name} の勝者の凱歌！ ${
            hasNoHealPassive(updated)
              ? '待機CT-1（回復不可）！'
              : actualHeal > 0
                ? `HP+${actualHeal}回復${
                    absorbed > 0 ? `（阻害-${absorbed}）` : ''
                  }＆待機CT-1！`
                : absorbed > 0
                  ? `回復は阻害に吸収（残${updated.healBlock}）＆待機CT-1！`
                  : 'HP+0回復＆待機CT-1！'
          }`,
          'heal',
          updated
        )
      );
    }

    const feast = updated.passiveSkills.find(
      (p) => p.passiveId === 'blood_feast'
    );
    if (feast && feast.acquiredValue > 0 && !hasNoBuffPassive(updated)) {
      const gain = feast.acquiredValue;
      updated.battleAtkBonus += gain;
      updated.battleMagBonus += gain;
      updated.stats = { ...updated.stats, SPD: updated.stats.SPD + gain };
      feedbacks.push(makeFeedback(updated.id, `血の宴 +${gain}`, 'buff'));
      logs.push(
        makeLog(
          round,
          `${updated.name} の血の宴！ 永続でATK・MAG・SPDが＋${gain}上昇！`,
          'buff',
          updated
        )
      );
    }

    if (usedEffectTag === 'execution') {
      executionResetReady = true;
      if (!hasNoBuffPassive(updated)) {
        updated.battleAtkBonus += 8;
      }
      feedbacks.push(
        makeFeedback(
          updated.id,
          hasNoBuffPassive(updated) ? '処刑 CT0' : '処刑 ATK+8/CT0',
          'buff'
        )
      );
      logs.push(
        makeLog(
          round,
          `${updated.name} のエクスキューション撃破効果！ ${
            hasNoBuffPassive(updated) ? 'スキルCTリセット！' : 'ATK+8＆スキルCTリセット！'
          }`,
          'buff',
          updated
        )
      );
    } else if (usedEffectTag === 'soul_harvest') {
      const rawHeal = hasNoHealPassive(updated)
        ? 0
        : Math.round(updated.maxHp * 0.3);
      const { actualHeal, absorbed } = applyHealWithBlock(updated, rawHeal);
      if (!hasNoBuffPassive(updated)) {
        updated.battleMagBonus += 8;
      }
      if (actualHeal > 0) healOccurred = true;
      feedbacks.push(
        makeFeedback(
          updated.id,
          `刈取 ${
            actualHeal > 0
              ? `+${actualHeal}`
              : absorbed > 0
                ? `阻害-${absorbed}`
                : ''
          }${!hasNoBuffPassive(updated) ? '/MAG+8' : ''}`.trim(),
          actualHeal > 0 ? 'heal' : 'buff'
        )
      );
      logs.push(
        makeLog(
          round,
          `${updated.name} のソウルハーベスト撃破効果！ ${
            hasNoHealPassive(updated)
              ? '回復不可'
              : actualHeal > 0
                ? `HP+${actualHeal}回復${
                    absorbed > 0 ? `（阻害-${absorbed}）` : ''
                  }`
                : absorbed > 0
                  ? `回復は阻害に吸収（残${updated.healBlock}）`
                  : 'HP+0回復'
          }${hasNoBuffPassive(updated) ? '・バフ無効' : '＆MAG+8'}！`,
          actualHeal > 0 ? 'heal' : 'buff',
          updated
        )
      );
    }

    return updated;
  };

  let skillTotalDamage = 0;
  let chainAttemptCount = 0;

  const countActiveDebuffs = (target: PlayerState): number => {
    let count = 0;
    if (target.poisonTurns > 0) count += 1;
    if (target.weakenTurns > 0) count += 1;
    if (target.slowTurns > 0) count += 1;
    if (target.vulnerableTurns > 0) count += 1;
    if (target.defReduction > 0) count += 1;
    if (target.recklessTurns > 0) count += 1;
    if (target.healBlock > 0) count += 1;
    if (target.healPenaltyTurns > 0) count += 1;
    return count;
  };

  for (let hitIdx = 0; hitIdx < hitsToResolve.length; hitIdx++) {
    const resolveTargetId = hitsToResolve[hitIdx];
    if (!actor.alive) break;
    working[actorIndex] = actor;
    const tid = resolveTargetId();
    if (tid === null) break;

    let tIndex = working.findIndex((p) => p.id === tid);
    if (tIndex === -1) continue;
    let defender = working[tIndex];
    if (!defender.alive) continue;

    // ガーディアンカバー：他の味方への単体攻撃（ランダム命中含む）を確率で肩代わり（防御自己計算・回避無効）
    let coveredByGuardian = false;
    const isCoverableAttack =
      skill.targetType === 'single' ||
      skill.targetType === 'random_enemies' ||
      skill.targetType === 'random_all';
    if (isCoverableAttack) {
      for (let gIdx = 0; gIdx < working.length; gIdx++) {
        const guardian = working[gIdx];
        if (
          guardian.alive &&
          guardian.id !== defender.id &&
          guardian.id !== actor.id &&
          areAllies(defender, guardian) &&
          guardian.guardianCoverTurns > 0 &&
          guardian.guardianCoverPct > 0 &&
          Math.random() * 100 < Math.min(100, guardian.guardianCoverPct)
        ) {
          const originalDefenderName = defender.name;
          tIndex = gIdx;
          defender = guardian;
          coveredByGuardian = true;
          feedbacks.push(makeFeedback(defender.id, '肩代わり!', 'buff'));
          logs.push(
            makeLog(
              round,
              `${defender.name} が ${originalDefenderName} への攻撃を肩代わりした（回避無効）！`,
              'buff',
              defender
            )
          );
          break;
        }
      }
    }

    const isSelfHit = defender.id === actor.id;
    const isAllyHit = !isSelfHit && areAllies(actor, defender);
    let lastHitLanded = false;
    let preTargetRawBase = 0;

    chainAttemptCount += 1;
    const avdChance =
      skill.sureHit || coveredByGuardian ? 0 : getEffectiveAvd(defender);
    const evaded = Math.random() * 100 < avdChance;

    if (evaded) {
      missOccurred = true;
      const hasEvadeCounter = defender.passiveSkills.some(
        (p) => p.passiveId === 'evade_counter'
      );
      if (hasEvadeCounter && !isSelfHit && !isAllyHit && !hasNoBuffPassive(defender)) {
        defender.evadeBoostReady = true;
      }
      working[tIndex] = defender;
      if (isSelfHit) actor = defender;
      feedbacks.push(makeFeedback(defender.id, 'MISS', 'miss'));
      logs.push(
        makeLog(
          round,
          `${actor.name} の ${skill.name} → ${
            isSelfHit
              ? '自分自身に向かったが回避した'
              : isAllyHit
                ? `味方 ${defender.name} に向かったが回避した`
                : `${defender.name} は回避した`
          }（0ダメージ）！`,
          'miss',
          actor
        )
      );

      // パッシブ：陽炎のカウンター（AVD参照の回避時反撃）
      const mirageThorns = defender.passiveSkills.find(
        (p) => p.passiveId === 'mirage_thorns'
      );
      if (
        mirageThorns &&
        mirageThorns.acquiredValue > 0 &&
        !isSelfHit &&
        !isAllyHit &&
        actor.alive
      ) {
        const counterDmg = Math.max(
          5,
          Math.round(
            getEffectiveAvd(defender) * (mirageThorns.acquiredValue / 100)
          )
        );
        actor.hp = Math.max(0, actor.hp - counterDmg);
        actor.healBlock = Math.min(actor.healBlock, actor.hp);
        defender.totalDamageDealt += counterDmg;
        feedbacks.push(makeFeedback(actor.id, `陽炎 -${counterDmg}`, 'damage'));
        logs.push(
          makeLog(
            round,
            `${defender.name} の陽炎のカウンター！ ${actor.name} に ${counterDmg} の貫通反撃！`,
            'damage',
            defender
          )
        );
        if (actor.hp <= 0) {
          actor.alive = false;
          defender.kills += 1;
          feedbacks.push(makeFeedback(actor.id, 'K.O.', 'ko'));
          logs.push(
            makeLog(round, `${actor.name} は陽炎のカウンターで倒れた！`, 'ko', defender)
          );
          defender = applyKillRewards(defender);
        }
        working[tIndex] = defender;
        working[actorIndex] = actor;
      }
    } else {
      lastHitLanded = true;
      // 博打斬り：命中時35%で会心2.0倍
    const isLuckyCrit =
      skill.effectTag === 'lucky_crit' && Math.random() < 0.35;
    const critMult = isLuckyCrit ? 2.0 : 1.0;

    // スキルごとの乱数ブレ
    let varianceMult = 1.0;
    if (skill.varianceRange) {
      const [vMin, vMax] = skill.varianceRange;
      varianceMult = vMin + Math.random() * (vMax - vMin);
    }

    // 処刑・刈取系のHP依存特効
    let executeMult = 1.0;
    if (skill.executeScaling) {
      if (skill.effectTag === 'execution') {
        executeMult = 1 + 0.45 * (1 - defender.hp / Math.max(1, defender.maxHp));
      } else if (skill.effectTag === 'soul_harvest') {
        executeMult = defender.hp <= defender.maxHp * 0.5 ? 1.3 : 1.0;
      }
    }

    // 災厄の共鳴：相手のデバフ数に応じて威力+35%＆2種以上でDEF50%貫通
    const catastropheDebuffs =
      skill.effectTag === 'catastrophe' ? countActiveDebuffs(defender) : 0;
    const debuffSynergyMult = 1 + catastropheDebuffs * 0.35;

    const basePower = skill.effectTag === 'heal_block' ? 18 : skill.acquiredValue;
    preTargetRawBase =
      (basePower *
        statFactor *
        dmgMultiplier *
        varianceMult *
        critMult *
        executeMult *
        debuffSynergyMult +
        (skill.flatBonus ?? 0)) *
      splitPowerRatio;
    let rawBase = preTargetRawBase;

    if (defender.recklessTurns > 0) {
      rawBase *= 1.25;
    }
    if (defender.vulnerableTurns > 0 && defender.vulnerablePct > 0) {
      rawBase *= 1 + defender.vulnerablePct / 100;
    }

    let finalDamage = 0;
    if (rawBase > 0) {
      if (skill.ignoreDef) {
        finalDamage = Math.max(10, Math.round(rawBase));
      } else {
        const def = getEffectiveDef(defender);
        const bulwark = defender.passiveSkills.find(
          (p) => p.passiveId === 'bulwark_convert'
        );
        const bulwarkBonus =
          bulwark && bulwark.acquiredValue > 0
            ? Math.round(def * (bulwark.acquiredValue / 100))
            : 0;
        const totalDef = def + bulwarkBonus;
        const piercePct =
          skill.armorPiercePct ??
          (skill.effectTag === 'catastrophe' && catastropheDebuffs >= 2 ? 50 : 0);
        const effectiveTargetDef = piercePct
          ? Math.round(totalDef * (1 - piercePct / 100))
          : totalDef;
        finalDamage = Math.max(10, Math.round(rawBase) - effectiveTargetDef);
      }
    }

    hitOccurred = true;
    defender.hp = Math.max(0, defender.hp - finalDamage);
    defender.healBlock = Math.min(defender.healBlock, defender.hp);
    if (!isSelfHit) {
      actor.totalDamageDealt += finalDamage;
      skillTotalDamage += finalDamage;
    }

    const varianceNote =
      skill.varianceRange && varianceMult >= 1.22
        ? '·上振れ!'
        : skill.varianceRange && varianceMult <= 0.78
          ? '·下振れ'
          : '';
    const executeNote =
      executeMult >= 1.2 ? '·処刑特効!' : '';
    const catastropheNote =
      catastropheDebuffs > 0 ? `·災厄×${catastropheDebuffs}!` : '';
    const extraTag = `${isLuckyCrit ? '会心2倍!' : ''}${varianceNote}${executeNote}${catastropheNote}`.replace(
      /^·/,
      ''
    );

    feedbacks.push(
      makeFeedback(
        defender.id,
        isLuckyCrit ? `会心 -${finalDamage}!` : `-${finalDamage}`,
        'damage'
      )
    );
    logs.push(
      makeLog(
        round,
        `${actor.name} の ${skill.name}${extraTag ? `（${extraTag}）` : ''}！ ${
          isSelfHit
            ? `誤って自分自身に ${finalDamage} ダメージ！`
            : isAllyHit
              ? `誤って味方 ${defender.name} に ${finalDamage} ダメージ！`
              : `${defender.name} に ${finalDamage} ダメージ！`
        }`,
        'damage',
        actor
      )
    );

    // ===== デバフ・ヒット時追加効果 =====
    if (skill.effectTag === 'armor_break' && defender.hp > 0 && finalDamage > 0) {
      const breakVal = Math.max(1, Math.round(skill.acquiredValue * 0.3));
      defender.defReduction += breakVal;
      logs.push(
        makeLog(
          round,
          `${defender.name} のDEFが永続で ${breakVal} 低下した！`,
          'buff',
          actor
        )
      );
    }

    if (skill.effectTag === 'weaken' && defender.hp > 0) {
      defender.weakenTurns = 2;
      logs.push(
        makeLog(
          round,
          `${defender.name} は衰弱状態になった（2ターン・与ダメージ -30%）。`,
          'buff',
          actor
        )
      );
    }

    if (skill.effectTag === 'slow' && defender.hp > 0) {
      defender.slowTurns = 2;
      defender.slowSpd = skill.acquiredValue;
      logs.push(
        makeLog(
          round,
          `${defender.name} は鈍足状態になった（2ターン・SPD-${skill.acquiredValue}・AVD-15%）。`,
          'buff',
          actor
        )
      );
    }

    if (skill.effectTag === 'curse_vulnerable' && defender.hp > 0) {
      defender.vulnerableTurns = 2;
      defender.vulnerablePct = Math.max(defender.vulnerablePct, 20);
      logs.push(
        makeLog(
          round,
          `${defender.name} は脆弱状態になった（2ターン・被ダメージ +20%）。`,
          'buff',
          actor
        )
      );
    }

    if (skill.effectTag === 'poison' && defender.hp > 0) {
      defender.poisonTurns = 3;
      defender.poisonDamage = skill.acquiredValue;
      logs.push(
        makeLog(
          round,
          `${defender.name} は毒状態になった（3ターン・毎ターン ${skill.acquiredValue} ダメージ）。`,
          'buff',
          actor
        )
      );
    }

    if (
      skill.effectTag === 'iron_breaker' &&
      defender.hp > 0 &&
      Math.random() < 0.25
    ) {
      defender.weakenTurns = Math.max(defender.weakenTurns, 2);
      feedbacks.push(makeFeedback(defender.id, '衰弱!', 'buff'));
      logs.push(
        makeLog(
          round,
          `${defender.name} は鋼鉄破砕拳で2ターン衰弱状態になった（与ダメージ -30%）。`,
          'buff',
          actor
        )
      );
    }

    if (skill.effectTag === 'mirage_flare' && defender.hp > 0) {
      defender.slowTurns = Math.max(defender.slowTurns, 2);
      defender.slowSpd = Math.max(defender.slowSpd, 10);
      logs.push(
        makeLog(
          round,
          `${defender.name} は星霧で2ターン鈍足状態になった（SPD-10・AVD-15%）。`,
          'buff',
          actor
        )
      );
    }

    if (
      skill.effectTag === 'heal_block' &&
      defender.hp > 0 &&
      !healBlockAppliedTargets.has(defender.id)
    ) {
      healBlockAppliedTargets.add(defender.id);
      const blockGain =
        skill.acquiredValue > 0
          ? Math.max(1, Math.round(defender.maxHp * (skill.acquiredValue / 1000)))
          : 0;
      const actualGain = Math.min(
        blockGain,
        Math.max(0, defender.hp - defender.healBlock)
      );
      if (actualGain > 0) {
        defender.healBlock += actualGain;
        buffOccurred = true;
        feedbacks.push(makeFeedback(defender.id, `阻害 +${actualGain}`, 'buff'));
        logs.push(
          makeLog(
            round,
            `${defender.name} に永続回復阻害 ${actualGain} を付与（累計 ${defender.healBlock}）！`,
            'buff',
            actor
          )
        );
      } else if (blockGain > 0) {
        logs.push(
          makeLog(
            round,
            `${defender.name} の回復阻害はすでに上限（現在HP ${defender.hp}）に達している。`,
            'neutral',
            actor
          )
        );
      }
    }

    // スタンショック：確定で2ターン脆弱(+15%)＋各スキル個別40%でCT+1延長（CT0も対象）
    if (skill.effectTag === 'stun_shock' && defender.hp > 0) {
      defender.vulnerableTurns = Math.max(defender.vulnerableTurns, 2);
      defender.vulnerablePct = Math.max(defender.vulnerablePct, 15);
      buffOccurred = true;

      const extendedSkillNames: string[] = [];
      defender.activeSkills = defender.activeSkills.map((s) => {
        if (Math.random() < 0.4) {
          extendedSkillNames.push(s.name);
          return { ...s, remainingCooldown: s.remainingCooldown + 1 };
        }
        return s;
      });

      if (extendedSkillNames.length > 0) {
        feedbacks.push(
          makeFeedback(
            defender.id,
            `脆弱/CT+1(${extendedSkillNames.length})`,
            'buff'
          )
        );
        logs.push(
          makeLog(
            round,
            `ショック効果発動！ ${defender.name} に2T脆弱(+15%)＆[${extendedSkillNames.join('・')}]のCT+1延長！`,
            'buff',
            actor
          )
        );
      } else {
        feedbacks.push(makeFeedback(defender.id, '脆弱2T!', 'buff'));
        logs.push(
          makeLog(
            round,
            `ショック効果！ ${defender.name} に2T脆弱(+15%)を付与（CT延長は不発）。`,
            'buff',
            actor
          )
        );
      }
    }

    // 確率50%でランダム特殊効果（カオスボルト）
    if (
      skill.effectTag === 'chaos_proc' &&
      defender.hp > 0 &&
      Math.random() < 0.5
    ) {
      const roll = Math.floor(Math.random() * 3);
      if (roll === 0) {
        const bonus = Math.max(10, Math.round(skill.acquiredValue * 0.5));
        defender.hp = Math.max(0, defender.hp - bonus);
        defender.healBlock = Math.min(defender.healBlock, defender.hp);
        actor.totalDamageDealt += bonus;
        feedbacks.push(makeFeedback(defender.id, `カオス追撃 -${bonus}`, 'damage'));
        logs.push(
          makeLog(
            round,
            `カオス発動（DEF貫通追撃）！ ${defender.name} に追加 ${bonus} ダメージ！`,
            'damage',
            actor
          )
        );
      } else if (roll === 1) {
        const pDmg = Math.max(10, Math.round(skill.acquiredValue * 0.6));
        defender.poisonTurns = Math.max(defender.poisonTurns, 2);
        defender.poisonDamage = Math.max(defender.poisonDamage, pDmg);
        feedbacks.push(makeFeedback(defender.id, 'カオス毒!', 'buff'));
        logs.push(
          makeLog(
            round,
            `カオス発動（毒付与）！ ${defender.name} に2ターン毒（${pDmg}dmg）を付与！`,
            'buff',
            actor
          )
        );
      } else {
        actor.activeSkills = reduceCooldownsByOne(actor, skill.itemId);
        feedbacks.push(makeFeedback(actor.id, 'CT短縮!', 'buff'));
        logs.push(
          makeLog(
            round,
            `カオス発動（時間加速）！ ${actor.name} の待機中スキルCTが1短縮！`,
            'buff',
            actor
          )
        );
      }
    }

    if (
      (skill.effectTag === 'drain' || skill.effectTag === 'blood_siphon') &&
      finalDamage > 0 &&
      !hasNoHealPassive(actor)
    ) {
      const absorbRatio = skill.effectTag === 'blood_siphon' ? 0.6 : 0.5;
      const rawDrain = Math.round(finalDamage * absorbRatio);
      const { actualHeal: drainHeal, absorbed } = applyHealWithBlock(
        actor,
        rawDrain
      );
      if (drainHeal > 0) {
        healOccurred = true;
        feedbacks.push(makeFeedback(actor.id, `+${drainHeal}`, 'heal'));
        logs.push(
          makeLog(
            round,
            `${actor.name} は${
              skill.effectTag === 'blood_siphon' ? '吸血斬り' : 'ドレイン'
            }で HP を ${drainHeal} 吸収した${
              absorbed > 0
                ? `（回復阻害に ${absorbed} 吸収・残${actor.healBlock}）`
                : ''
            }！`,
            'heal',
            actor
          )
        );
        const mc = triggerManaCycle(actor, skill.itemId, 0.5);
        actor = mc.player;
        if (mc.triggered) {
          logs.push(
            makeLog(
              round,
              `${actor.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
              'buff',
              actor
            )
          );
        }
      } else if (absorbed > 0) {
        feedbacks.push(makeFeedback(actor.id, `阻害 -${absorbed}`, 'miss'));
        logs.push(
          makeLog(
            round,
            `${actor.name} の吸収回復は回復阻害に吸われた（${absorbed}消費・残阻害 ${actor.healBlock}）！`,
            'neutral',
            actor
          )
        );
      }
    }

    if (skill.effectTag === 'buff_steal' && !isSelfHit) {
      const actorNoBuff = hasNoBuffPassive(actor);
      const stolenNames: string[] = [];

      if (defender.ironGuardTurns > 0) {
        stolenNames.push('アイアンガード');
        if (!actorNoBuff) {
          actor.ironGuardTurns = Math.max(
            actor.ironGuardTurns,
            defender.ironGuardTurns
          );
          actor.ironGuardDef = Math.max(
            actor.ironGuardDef,
            defender.ironGuardDef
          );
        }
        defender.ironGuardTurns = 0;
        defender.ironGuardDef = 0;
      }
      if (defender.warCryTurns > 0) {
        stolenNames.push('ウォークライ');
        if (!actorNoBuff) {
          actor.warCryTurns = Math.max(actor.warCryTurns, defender.warCryTurns);
          actor.warCryPct = Math.max(actor.warCryPct, defender.warCryPct);
        }
        defender.warCryTurns = 0;
        defender.warCryPct = 0;
      }
      if (defender.accelTurns > 0) {
        stolenNames.push('加速バフ');
        if (!actorNoBuff) {
          actor.accelTurns = Math.max(actor.accelTurns, defender.accelTurns);
          actor.accelSpd = Math.max(actor.accelSpd, defender.accelSpd);
          actor.accelAvd = Math.max(actor.accelAvd, defender.accelAvd);
        }
        defender.accelTurns = 0;
        defender.accelSpd = 0;
        defender.accelAvd = 0;
      }
      if (defender.reflectBarrierTurns > 0) {
        stolenNames.push('リフレクトバリア');
        if (!actorNoBuff) {
          actor.reflectBarrierTurns = Math.max(
            actor.reflectBarrierTurns,
            defender.reflectBarrierTurns
          );
          actor.reflectBarrierPct = Math.max(
            actor.reflectBarrierPct,
            defender.reflectBarrierPct
          );
        }
        defender.reflectBarrierTurns = 0;
        defender.reflectBarrierPct = 0;
      }
      if (defender.echoStanceTurns > 0) {
        stolenNames.push('鏡像の陣');
        if (!actorNoBuff) {
          actor.echoStanceTurns = Math.max(
            actor.echoStanceTurns,
            defender.echoStanceTurns
          );
          actor.echoStancePct = Math.max(
            actor.echoStancePct,
            defender.echoStancePct
          );
        }
        defender.echoStanceTurns = 0;
        defender.echoStancePct = 0;
      }
      if (defender.rallyTurns > 0) {
        stolenNames.push('戦陣の鼓舞');
        if (!actorNoBuff) {
          actor.rallyTurns = Math.max(actor.rallyTurns, defender.rallyTurns);
          actor.rallyPct = Math.max(actor.rallyPct, defender.rallyPct);
          actor.rallyDef = Math.max(actor.rallyDef, defender.rallyDef);
        }
        defender.rallyTurns = 0;
        defender.rallyPct = 0;
        defender.rallyDef = 0;
      }
      if (defender.guardianCoverTurns > 0) {
        stolenNames.push('ガーディアンカバー');
        if (!actorNoBuff) {
          actor.guardianCoverTurns = Math.max(
            actor.guardianCoverTurns,
            defender.guardianCoverTurns
          );
          actor.guardianCoverPct = Math.max(
            actor.guardianCoverPct,
            defender.guardianCoverPct
          );
        }
        defender.guardianCoverTurns = 0;
        defender.guardianCoverPct = 0;
      }
      if (defender.reactiveArmorTurns > 0) {
        stolenNames.push('反動装甲');
        if (!actorNoBuff) {
          actor.reactiveArmorTurns = Math.max(
            actor.reactiveArmorTurns,
            defender.reactiveArmorTurns
          );
          actor.reactiveArmorDef = Math.max(
            actor.reactiveArmorDef,
            defender.reactiveArmorDef
          );
        }
        defender.reactiveArmorTurns = 0;
        defender.reactiveArmorDef = 0;
      }
      if (defender.retaliationSpdTurns > 0) {
        stolenNames.push('報復加速');
        if (!actorNoBuff) {
          actor.retaliationSpdTurns = Math.max(
            actor.retaliationSpdTurns,
            defender.retaliationSpdTurns
          );
          actor.retaliationSpdVal = Math.max(
            actor.retaliationSpdVal,
            defender.retaliationSpdVal
          );
        }
        defender.retaliationSpdTurns = 0;
        defender.retaliationSpdVal = 0;
      }
      if (defender.evadeBoostReady) {
        stolenNames.push('見切り強化');
        if (!actorNoBuff) {
          actor.evadeBoostReady = true;
        }
        defender.evadeBoostReady = false;
      }

      if (stolenNames.length > 0) {
        buffOccurred = true;
        feedbacks.push(makeFeedback(defender.id, 'バフ消去!', 'miss'));
        if (!actorNoBuff) {
          feedbacks.push(makeFeedback(actor.id, 'バフ強奪!', 'buff'));
        }
        logs.push(
          makeLog(
            round,
            `${actor.name} は ${defender.name} のバフ（${stolenNames.join('・')}）を消去し${
              actorNoBuff ? 'た（バフ無効のため奪取なし）！' : '、奪い取った！'
            }`,
            'buff',
            actor
          )
        );
      }
    }

    // 撃破判定（通常ダメージ・カオス追撃合算後）
    if (defender.hp <= 0) {
      defender.alive = false;
      if (isSelfHit) {
        feedbacks.push(makeFeedback(defender.id, '自滅', 'ko'));
        logs.push(
          makeLog(round, `${defender.name} は自らの攻撃で倒れた！`, 'ko', actor)
        );
      } else if (isAllyHit) {
        feedbacks.push(makeFeedback(defender.id, '誤爆', 'ko'));
        logs.push(
          makeLog(
            round,
            `${defender.name} は味方の攻撃に巻き込まれて倒れた！`,
            'ko',
            actor
          )
        );
      } else {
        actor.kills += 1;
        feedbacks.push(makeFeedback(defender.id, 'K.O.', 'ko'));
        logs.push(
          makeLog(round, `${defender.name} は力尽きた！`, 'ko', actor)
        );
        actor = applyKillRewards(actor, skill.itemId, skill.effectTag);
      }
    }

    // 被弾時効果（生存時のみの成長/加速系）
    if (
      !isSelfHit &&
      !isAllyHit &&
      defender.alive &&
      finalDamage > 0 &&
      !onHitTriggeredTargets.has(defender.id)
    ) {
      onHitTriggeredTargets.add(defender.id);

      const defenderNoBuff = hasNoBuffPassive(defender);

      const vengeance = defender.passiveSkills.find(
        (p) => p.passiveId === 'vengeance'
      );
      if (vengeance && vengeance.acquiredValue > 0 && !defenderNoBuff) {
        defender.battleAtkBonus += vengeance.acquiredValue;
        defender.battleMagBonus += vengeance.acquiredValue;
        feedbacks.push(
          makeFeedback(
            defender.id,
            `逆境 ATK/MAG+${vengeance.acquiredValue}`,
            'buff'
          )
        );
        logs.push(
          makeLog(
            round,
            `${defender.name} の逆境の牙！ ATKとMAGが永続で＋${vengeance.acquiredValue}上昇！`,
            'buff',
            defender
          )
        );
      }

      const retPulse = defender.passiveSkills.find(
        (p) => p.passiveId === 'retaliation_pulse'
      );
      if (retPulse) {
        defender.activeSkills = reduceCooldownsByOne(defender);
        if (!defenderNoBuff) {
          defender.retaliationSpdTurns = 1;
          defender.retaliationSpdVal = retPulse.acquiredValue;
        }
        logs.push(
          makeLog(
            round,
            `${defender.name} の報復の鼓動！ ${
              defenderNoBuff
                ? '待機CT-1（バフ無効のためSPD上昇なし）！'
                : `待機CT-1＆次手番までSPD+${retPulse.acquiredValue}！`
            }`,
            'buff',
            defender
          )
        );
      }

      const reactiveArmor = defender.passiveSkills.find(
        (p) => p.passiveId === 'reactive_armor'
      );
      if (reactiveArmor && reactiveArmor.acquiredValue > 0 && !defenderNoBuff) {
        defender.reactiveArmorTurns = 1;
        defender.reactiveArmorDef = reactiveArmor.acquiredValue;
        logs.push(
          makeLog(
            round,
            `${defender.name} の反動装甲！ 次手番までDEF+${reactiveArmor.acquiredValue}！`,
            'buff',
            defender
          )
        );
      }
    }

    // 反射系（ヒット毎）：パッシブ棘の鎧 + アクティブ リフレクトバリア
    let totalReflect = 0;
    if (!isSelfHit && !isAllyHit) {
      const thorns = defender.passiveSkills.find(
        (p) => p.passiveId === 'thorns'
      );
      if (thorns && thorns.acquiredValue > 0 && finalDamage > 0) {
        totalReflect += thorns.acquiredValue;
      }
      if (
        defender.reflectBarrierTurns > 0 &&
        defender.reflectBarrierPct > 0 &&
        finalDamage > 0
      ) {
        totalReflect += Math.round(
          finalDamage * (defender.reflectBarrierPct / 100)
        );
      }
    }

    if (totalReflect > 0 && actor.alive) {
      actor.hp = Math.max(0, actor.hp - totalReflect);
      actor.healBlock = Math.min(actor.healBlock, actor.hp);
      defender.totalDamageDealt += totalReflect;
      feedbacks.push(makeFeedback(actor.id, `反射 -${totalReflect}`, 'damage'));
      logs.push(
        makeLog(
          round,
          `${defender.name} の反射効果！ ${actor.name} に ${totalReflect} の反射ダメージ！`,
          'damage',
          defender
        )
      );
      if (actor.hp <= 0) {
        actor.alive = false;
        defender.kills += 1;
        feedbacks.push(makeFeedback(actor.id, 'K.O.', 'ko'));
        logs.push(
          makeLog(round, `${actor.name} は反射ダメージで倒れた！`, 'ko', defender)
        );
        defender = applyKillRewards(defender);
      }
    }

    working[tIndex] = defender;
    if (isSelfHit) {
      actor = defender;
    }
    working[actorIndex] = actor;
    }

    // メテオストライク：大元ヒット時に他の生存敵それぞれへ50%で20〜40%の破片飛び火（再連鎖なし・個別DEF20%無視計算）
    if (
      lastHitLanded &&
      skill.effectTag === 'meteor_splash' &&
      actor.alive &&
      preTargetRawBase > 0
    ) {
      const otherEnemyIndices = working
        .map((p, idx) => ({ p, idx }))
        .filter(({ p }) => p.alive && isEnemy(actor, p) && p.id !== defender.id);
      const piercePct = skill.armorPiercePct ?? 20;

      for (const { idx: otherIdx } of otherEnemyIndices) {
        if (Math.random() >= 0.5) continue;
        const other = working[otherIdx];
        if (!other.alive) continue;

        const splashRatio = 0.2 + Math.random() * 0.2;
        let rawSplash = preTargetRawBase * splashRatio;
        if (other.recklessTurns > 0) rawSplash *= 1.25;
        if (other.vulnerableTurns > 0 && other.vulnerablePct > 0) {
          rawSplash *= 1 + other.vulnerablePct / 100;
        }

        const def = getEffectiveDef(other);
        const bulwark = other.passiveSkills.find(
          (p) => p.passiveId === 'bulwark_convert'
        );
        const bulwarkBonus =
          bulwark && bulwark.acquiredValue > 0
            ? Math.round(def * (bulwark.acquiredValue / 100))
            : 0;
        const totalDef = def + bulwarkBonus;
        const effectiveOtherDef = Math.round(totalDef * (1 - piercePct / 100));
        const splashDmg = Math.max(10, Math.round(rawSplash) - effectiveOtherDef);

        other.hp = Math.max(0, other.hp - splashDmg);
        other.healBlock = Math.min(other.healBlock, other.hp);
        actor.totalDamageDealt += splashDmg;
        skillTotalDamage += splashDmg;

        feedbacks.push(makeFeedback(other.id, `破片 -${splashDmg}`, 'damage'));
        logs.push(
          makeLog(
            round,
            `隕石の破片が ${other.name} に飛び火！ ${splashDmg} ダメージ！`,
            'damage',
            actor
          )
        );

        if (other.hp <= 0) {
          other.alive = false;
          actor.kills += 1;
          feedbacks.push(makeFeedback(other.id, 'K.O.', 'ko'));
          logs.push(
            makeLog(round, `${other.name} は隕石の破片で倒れた！`, 'ko', actor)
          );
          actor = applyKillRewards(actor, skill.itemId, skill.effectTag);
        }

        working[otherIdx] = other;
        working[actorIndex] = actor;
      }
    }

    if (
      skill.effectTag === 'chain_rush' &&
      hitIdx === hitsToResolve.length - 1 &&
      actor.alive &&
      defender.alive &&
      hitsToResolve.length < 30
    ) {
      const chainProb = skill.acquiredSecondaryValue ?? 45;
      if (Math.random() * 100 < chainProb) {
        hitsToResolve.push(() => {
          const t = working.find((p) => p.id === resolvedTargetId && p.alive);
          return t ? t.id : null;
        });
      }
    }

    if (
      skill.effectTag === 'chain_bounce' &&
      hitIdx === hitsToResolve.length - 1 &&
      actor.alive &&
      hitsToResolve.length < 30
    ) {
      const otherCandidates = working.filter(
        (p) => p.alive && isEnemy(actor, p) && p.id !== defender.id
      );
      if (remainingBounceEchoHits > 0) {
        remainingBounceEchoHits -= 1;
        const pool =
          otherCandidates.length > 0
            ? otherCandidates
            : working.filter((p) => p.alive && isEnemy(actor, p));
        if (pool.length > 0) {
          const nextTargetId =
            pool[Math.floor(Math.random() * pool.length)].id;
          hitsToResolve.push(() => {
            const t = working.find((p) => p.id === nextTargetId && p.alive);
            return t ? t.id : null;
          });
        }
      } else if (lastHitLanded && otherCandidates.length > 0) {
        const bounceProb = Math.min(90, skill.acquiredSecondaryValue ?? 45);
        if (Math.random() * 100 < bounceProb) {
          const nextTargetId =
            otherCandidates[Math.floor(Math.random() * otherCandidates.length)].id;
          hitsToResolve.push(() => {
            const t = working.find((p) => p.id === nextTargetId && p.alive);
            return t ? t.id : null;
          });
        }
      }
    }
  }

  if (skill.effectTag === 'chain_rush' && chainAttemptCount > 0) {
    const chainProb = skill.acquiredSecondaryValue ?? 45;
    logs.push(
      makeLog(
        round,
        `${actor.name} の ${skill.name} は合計 ${chainAttemptCount} 連撃（継続確率 ${chainProb}%）で決着！`,
        'neutral',
        actor
      )
    );
  }

  if (skill.effectTag === 'chain_bounce' && chainAttemptCount > 1) {
    const bounceProb = Math.min(90, skill.acquiredSecondaryValue ?? 45);
    logs.push(
      makeLog(
        round,
        `${actor.name} の ${skill.name} は合計 ${chainAttemptCount} 回連鎖反射（反射確率 ${bounceProb}%）した！`,
        'neutral',
        actor
      )
    );
  }

  if (
    skill.effectTag === 'shield_bash' &&
    hitOccurred &&
    actor.alive &&
    !hasNoBuffPassive(actor)
  ) {
    actor.ironGuardTurns = Math.max(actor.ironGuardTurns, 2);
    actor.ironGuardDef = Math.max(actor.ironGuardDef, 10);
    feedbacks.push(makeFeedback(actor.id, 'DEF+10', 'buff'));
    logs.push(
      makeLog(
        round,
        `${actor.name} のシールドバッシュ効果！ 2ターン自身のDEF+10！`,
        'buff',
        actor
      )
    );
  }

  if (
    skill.effectTag === 'trick_spin' &&
    hitOccurred &&
    actor.alive &&
    !hasNoBuffPassive(actor)
  ) {
    actor.accelTurns = Math.max(actor.accelTurns, 1);
    actor.accelAvd = Math.max(actor.accelAvd, 12);
    feedbacks.push(makeFeedback(actor.id, 'AVD+12%', 'buff'));
    logs.push(
      makeLog(
        round,
        `${actor.name} のトリックスピン効果！ 次手番までAVD+12%！`,
        'buff',
        actor
      )
    );
  }

  if (skill.effectTag === 'overdrive' && actor.alive && !hasNoBuffPassive(actor)) {
    actor.battleAtkBonus += 8;
    feedbacks.push(makeFeedback(actor.id, 'ATK+8', 'buff'));
    logs.push(
      makeLog(
        round,
        `${actor.name} のオーバードライブ効果により永続でATK+8上昇した！`,
        'buff',
        actor
      )
    );
  }

  if (
    skill.effectTag === 'eternal_nova' &&
    actor.alive &&
    skillTotalDamage > 0 &&
    !hasNoHealPassive(actor)
  ) {
    const rawHeal = Math.round(skillTotalDamage * 0.3);
    const { actualHeal, absorbed } = applyHealWithBlock(actor, rawHeal);
    if (actualHeal > 0) {
      healOccurred = true;
      feedbacks.push(makeFeedback(actor.id, `吸収 +${actualHeal}`, 'heal'));
      logs.push(
        makeLog(
          round,
          `${actor.name} はエターナルノヴァで HP を ${actualHeal} 吸収した${
            absorbed > 0
              ? `（回復阻害に ${absorbed} 吸収・残${actor.healBlock}）`
              : ''
          }！`,
          'heal',
          actor
        )
      );
      const mc = triggerManaCycle(actor, skill.itemId, 0.5);
      actor = mc.player;
      if (mc.triggered) {
        logs.push(
          makeLog(
            round,
            `${actor.name} の魔力循環が発動し、待機中スキルのCTが1短縮された！`,
            'buff',
            actor
          )
        );
      }
    } else if (absorbed > 0) {
      feedbacks.push(makeFeedback(actor.id, `阻害 -${absorbed}`, 'miss'));
      logs.push(
        makeLog(
          round,
          `${actor.name} のエターナルノヴァ吸収回復は回復阻害に吸われた（${absorbed}消費・残阻害 ${actor.healBlock}）！`,
          'neutral',
          actor
        )
      );
    }
  }

  // 代償：攻撃後の反動（ブラッドエッジ / 捨て身の特攻）
  if (skill.effectTag === 'blood_recoil' && actor.alive && actor.hp > 1) {
    const recoil = Math.min(actor.hp - 1, Math.floor(actor.maxHp * 0.08));
    if (recoil > 0) {
      actor.hp -= recoil;
      actor.healBlock = Math.min(actor.healBlock, actor.hp);
      feedbacks.push(makeFeedback(actor.id, `代償 -${recoil}`, 'damage'));
      logs.push(
        makeLog(
          round,
          `${actor.name} はブラッドエッジの反動で ${recoil} ダメージを受けた。`,
          'neutral',
          actor
        )
      );
    }
  }

  if (skill.effectTag === 'reckless' && actor.alive) {
    actor.recklessTurns = 1;
    feedbacks.push(makeFeedback(actor.id, '無防備', 'damage'));
    logs.push(
      makeLog(
        round,
        `${actor.name} は捨て身の特攻の代償で次手番までDEF半減・被ダメ+25%！`,
        'neutral',
        actor
      )
    );
  }

  if (usedEvadeBoost) {
    actor.evadeBoostReady = false;
  }

  // CT更新（エクスキューション撃破時は即座にCT0リセット）＋隠しエネルギー更新
  actor = finalizeActorSkills(
    actor,
    skill.itemId,
    executionResetReady ? 0 : skill.cooldown,
    skill.energyChargePct ?? 0
  );
  working[actorIndex] = actor;

  return {
    players: working,
    logs,
    feedbacks,
    hitOccurred,
    missOccurred,
    healOccurred,
    buffOccurred,
  };
}
