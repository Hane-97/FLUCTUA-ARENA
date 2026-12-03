import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Clock,
  Crosshair,
  Dices,
  Flag,
  Shield,
  Skull,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  AcquiredActiveSkill,
  BattleLogEntry,
  FloatingFeedback,
  PlayerState,
} from '../types/game';
import {
  getEffectiveAtk,
  getEffectiveAvd,
  getEffectiveDef,
  getEffectiveMag,
  getEffectiveSpd,
  hasNoBuffPassive,
  hasNoHealPassive,
} from '../utils/battleEngine';

interface BattleScreenProps {
  players: PlayerState[];
  round: number;
  turnOrder: number[];
  currentActorId: number;
  logs: BattleLogEntry[];
  feedbacks: FloatingFeedback[];
  muted: boolean;
  onExecuteSkill: (skillId: string | null, targetId: number | null) => void;
  onToggleMute: () => void;
  onEndMatchEarly: () => void;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  players,
  round,
  turnOrder,
  currentActorId,
  logs,
  feedbacks,
  muted,
  onExecuteSkill,
  onToggleMute,
  onEndMatchEarly,
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const actor = players.find((p) => p.id === currentActorId);
  const selectedSkill = actor?.activeSkills.find(
    (s) => s.itemId === selectedSkillId
  );
  const isTeamMode = players.some((p) => Boolean(p.team));

  const usableSkills =
    actor?.activeSkills.filter(
      (s) =>
        s.remainingCooldown === 0 &&
        (!s.maxEnergy || (s.currentEnergy ?? 0) >= s.maxEnergy)
    ) ?? [];
  const livingEnemies = players.filter(
    (p) =>
      p.alive &&
      p.id !== currentActorId &&
      (!actor?.team || p.team !== actor.team)
  );
  const livingAllies = actor?.team
    ? players.filter(
        (p) => p.alive && p.id !== currentActorId && p.team === actor.team
      )
    : [];

  const isAllyTargetableSkill = (
    skill?: AcquiredActiveSkill | null
  ): boolean =>
    Boolean(
      skill &&
        isTeamMode &&
        skill.targetType === 'self' &&
        skill.effectTag !== 'chrono_reset' &&
        skill.effectTag !== 'guardian_cover' &&
        livingAllies.length > 0
    );

  const handleSkillClick = (skillId: string) => {
    if (!actor || actor.isCpu) return;
    const skill = actor.activeSkills.find((s) => s.itemId === skillId);
    if (
      !skill ||
      skill.remainingCooldown > 0 ||
      (skill.maxEnergy && (skill.currentEnergy ?? 0) < skill.maxEnergy)
    ) {
      return;
    }

    if (skill.targetType === 'single') {
      if (livingEnemies.length === 1) {
        setSelectedSkillId(null);
        onExecuteSkill(skill.itemId, livingEnemies[0].id);
      } else {
        setSelectedSkillId((prev) =>
          prev === skill.itemId ? null : skill.itemId
        );
      }
    } else if (isAllyTargetableSkill(skill)) {
      setSelectedSkillId((prev) =>
        prev === skill.itemId ? null : skill.itemId
      );
    } else {
      setSelectedSkillId(null);
      onExecuteSkill(skill.itemId, null);
    }
  };

  const handleTargetClick = (targetId: number) => {
    if (!selectedSkill || !actor) return;
    if (selectedSkill.targetType === 'single') {
      if (!livingEnemies.some((e) => e.id === targetId)) return;
      setSelectedSkillId(null);
      onExecuteSkill(selectedSkill.itemId, targetId);
    } else if (isAllyTargetableSkill(selectedSkill)) {
      const validAlly =
        targetId === actor.id || livingAllies.some((a) => a.id === targetId);
      if (!validAlly) return;
      setSelectedSkillId(null);
      onExecuteSkill(selectedSkill.itemId, targetId);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-950 sticky top-0 z-30 px-4 sm:px-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0">
            FLUCTUA ARENA
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300 font-medium">
            <span className="whitespace-nowrap shrink-0">バトルフェーズ</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono font-bold text-amber-400 tabular-nums whitespace-nowrap shrink-0">
              ラウンド {round}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              className="p-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={muted ? '音声オン' : 'ミュート'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {confirmEnd ? (
              <div className="flex items-center gap-1.5 bg-slate-900 border border-rose-500/50 rounded-lg px-2.5 py-1">
                <span className="text-xs text-rose-300 whitespace-nowrap">
                  試合を終了しますか？
                </span>
                <button
                  type="button"
                  onClick={onEndMatchEarly}
                  className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  終了する
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs whitespace-nowrap cursor-pointer"
                >
                  キャンセル
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEnd(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>この試合を終了</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Round SPD Turn Order Bar */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1 whitespace-nowrap">
            <Wind className="w-3.5 h-3.5 text-sky-400" />
            <span>行動順 (SPD順)：</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {turnOrder.map((pid, idx) => {
              const p = players.find((pl) => pl.id === pid);
              if (!p) return null;
              const isCurrent = p.id === currentActorId;
              return (
                <React.Fragment key={p.id}>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      !p.alive
                        ? 'bg-slate-950 text-slate-600 line-through'
                        : isCurrent
                          ? `${p.color.bgClass} font-bold`
                          : 'bg-slate-950 border border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="font-mono">{p.color.shortLabel}</span>
                    {p.team && (
                      <span
                        className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold ${
                          isCurrent
                            ? 'bg-slate-950/30 text-white'
                            : p.team === 'A'
                              ? 'bg-indigo-500/20 text-indigo-300'
                              : 'bg-orange-500/20 text-orange-300'
                        }`}
                      >
                        {p.team}
                      </span>
                    )}
                    <span>{p.name}</span>
                    <span className="font-mono opacity-80 tabular-nums">
                      ({getEffectiveSpd(p)})
                    </span>
                  </div>
                  {idx < turnOrder.length - 1 && (
                    <span className="text-slate-600 text-xs" aria-hidden="true">
                      →
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </section>

        {/* Main 2-Column Split: Fighters + Command Deck | Combat Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols: Fighters & Command Deck */}
          <div className="lg:col-span-8 space-y-5">
            {/* Fighters Grid */}
            <section
              className={`grid gap-4 ${
                players.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {players.map((p) => {
                const isTurn = p.id === currentActorId && p.alive;
                const isEnemyTargetable =
                  selectedSkill?.targetType === 'single' &&
                  p.alive &&
                  p.id !== currentActorId &&
                  (!actor?.team || p.team !== actor.team);
                const isAllyTargetable =
                  isAllyTargetableSkill(selectedSkill) &&
                  p.alive &&
                  (p.id === currentActorId ||
                    (Boolean(actor?.team) && p.team === actor?.team));
                const isTargetable = isEnemyTargetable || isAllyTargetable;
                const hpRatio =
                  p.maxHp > 0 ? Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100)) : 0;
                const effectiveBlock = Math.min(p.hp, Math.max(0, p.healBlock));
                const unblockedPctOfHp =
                  p.hp > 0 ? Math.max(0, ((p.hp - effectiveBlock) / p.hp) * 100) : 0;
                const blockedPctOfHp =
                  p.hp > 0 ? Math.min(100, (effectiveBlock / p.hp) * 100) : 0;
                const playerFeedbacks = feedbacks.filter(
                  (f) => f.playerId === p.id
                );

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (isTargetable) handleTargetClick(p.id);
                    }}
                    className={`relative bg-slate-900 rounded-xl p-4 border transition-all ${
                      !p.alive
                        ? 'border-slate-800/60 opacity-50'
                        : isAllyTargetable
                          ? 'border-emerald-400 ring-2 ring-emerald-400/50 cursor-pointer hover:bg-slate-800/80'
                          : isEnemyTargetable
                            ? 'border-amber-400 ring-2 ring-amber-400/50 cursor-pointer hover:bg-slate-800/80'
                            : isTurn
                              ? `${p.color.borderClass} ring-1 ${p.color.ringClass}`
                              : 'border-slate-800'
                    }`}
                  >
                    {/* Floating Hit/Heal Feedback */}
                    <div className="pointer-events-none absolute right-4 top-3 flex flex-col items-end gap-1 z-20">
                      {playerFeedbacks.map((fb) => (
                        <span
                          key={fb.id}
                          className={`animate-float-hit font-mono text-sm font-bold px-2 py-0.5 rounded shadow ${
                            fb.tone === 'damage' || fb.tone === 'ko'
                              ? 'bg-rose-600 text-white'
                              : fb.tone === 'heal'
                                ? 'bg-emerald-500 text-slate-950'
                                : fb.tone === 'miss'
                                  ? 'bg-slate-700 text-slate-100'
                                  : 'bg-sky-500 text-slate-950'
                          }`}
                        >
                          {fb.text}
                        </span>
                      ))}
                    </div>

                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold font-mono shrink-0 ${p.color.bgSoftClass}`}
                        >
                          {p.color.shortLabel}
                        </span>
                        {p.team && (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${
                              p.team === 'A'
                                ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                                : 'bg-orange-500/20 border-orange-400/50 text-orange-300'
                            }`}
                          >
                            TEAM {p.team}
                          </span>
                        )}
                        <h3 className="font-bold text-base text-slate-50 truncate">
                          {p.name}
                        </h3>
                        {p.isCpu && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono font-semibold text-cyan-300 shrink-0">
                            <Bot className="w-2.5 h-2.5" />
                            CPU
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-semibold shrink-0">
                        {!p.alive ? (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Skull className="w-3.5 h-3.5" />
                            <span>戦闘不能</span>
                          </span>
                        ) : isAllyTargetable ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <Crosshair className="w-3.5 h-3.5" />
                            <span>{p.id === currentActorId ? '自分に使用' : '味方に使用'}</span>
                          </span>
                        ) : isTargetable ? (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Crosshair className="w-3.5 h-3.5" />
                            <span>対象に選択</span>
                          </span>
                        ) : isTurn ? (
                          <span className={p.color.textClass}>手番中</span>
                        ) : (
                          <span className="text-slate-500">待機</span>
                        )}
                      </div>
                    </div>

                    {/* HP Bar */}
                    <div className="mb-3">
                      <div className="flex items-baseline justify-between text-xs mb-1">
                        <span className="text-slate-400">HP</span>
                        <span className="font-mono font-bold tabular-nums text-slate-100">
                          {p.hp} / {p.maxHp}
                          {effectiveBlock > 0 && (
                            <span className="ml-1.5 text-[11px] font-semibold text-red-400">
                              (阻害 {effectiveBlock})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full flex transition-all duration-300"
                          style={{ width: `${hpRatio}%` }}
                        >
                          <div
                            className={`h-full transition-all duration-300 ${
                              hpRatio > 50
                                ? 'bg-emerald-500'
                                : hpRatio > 25
                                  ? 'bg-amber-500'
                                  : 'bg-rose-400'
                            }`}
                            style={{ width: `${unblockedPctOfHp}%` }}
                          />
                          {effectiveBlock > 0 && (
                            <div
                              className="h-full bg-red-600 transition-all duration-300 border-l border-red-200/80"
                              style={{ width: `${blockedPctOfHp}%` }}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Effective Stats */}
                    <div className="grid grid-cols-5 gap-1 text-center bg-slate-950 border border-slate-800/80 rounded-lg py-1.5 px-1 font-mono text-[11px] tabular-nums">
                      <div>
                        <div className="text-slate-500">ATK</div>
                        <div className="text-slate-200 font-semibold">
                          {getEffectiveAtk(p)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">MAG</div>
                        <div className="text-slate-200 font-semibold">
                          {getEffectiveMag(p)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">DEF</div>
                        <div className="text-slate-200 font-semibold">
                          {getEffectiveDef(p)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">AVD</div>
                        <div className="text-slate-200 font-semibold">
                          {getEffectiveAvd(p)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">SPD</div>
                        <div className="text-slate-200 font-semibold">
                          {getEffectiveSpd(p)}
                        </div>
                      </div>
                    </div>

                    {/* Active Buffs / Debuffs & Passives */}
                    <div className="mt-2.5 space-y-1 text-[11px] text-slate-400">
                      {(p.poisonTurns > 0 ||
                        p.ironGuardTurns > 0 ||
                        p.warCryTurns > 0 ||
                        p.accelTurns > 0 ||
                        p.reflectBarrierTurns > 0 ||
                        p.echoStanceTurns > 0 ||
                        p.recklessTurns > 0 ||
                        p.weakenTurns > 0 ||
                        p.slowTurns > 0 ||
                        p.vulnerableTurns > 0 ||
                        p.reactiveArmorTurns > 0 ||
                        p.retaliationSpdTurns > 0 ||
                        p.evadeBoostReady ||
                        p.defReduction > 0 ||
                        p.rallyTurns > 0 ||
                        p.guardianCoverTurns > 0 ||
                        p.healPenaltyTurns > 0 ||
                        p.healBlock > 0) && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-amber-300">
                          {p.poisonTurns > 0 && (
                            <span className="text-purple-300">
                              毒(残{p.poisonTurns}T·{p.poisonDamage}dmg)
                            </span>
                          )}
                          {p.healBlock > 0 && (
                            <span className="text-purple-300">
                              回復阻害(残{p.healBlock})
                            </span>
                          )}
                          {p.ironGuardTurns > 0 && (
                            <span className="text-sky-300">
                              ガード(残{p.ironGuardTurns}T·DEF+{p.ironGuardDef})
                            </span>
                          )}
                          {p.warCryTurns > 0 && (
                            <span className="text-amber-300">
                              ウォークライ(残{p.warCryTurns}T·+{p.warCryPct}%)
                            </span>
                          )}
                          {p.rallyTurns > 0 && (
                            <span className="text-amber-300">
                              鼓舞(残{p.rallyTurns}T·攻魔+{p.rallyPct}%/DEF+{p.rallyDef})
                            </span>
                          )}
                          {p.guardianCoverTurns > 0 && (
                            <span className="text-teal-300">
                              肩代(残{p.guardianCoverTurns}T·{p.guardianCoverPct}%)
                            </span>
                          )}
                          {p.healPenaltyTurns > 0 && (
                            <span className="text-rose-300">
                              回復低下20%(残{p.healPenaltyTurns}T)
                            </span>
                          )}
                          {p.accelTurns > 0 && (
                            <span className="text-cyan-300">
                              加速(残{p.accelTurns}T·SPD+{p.accelSpd})
                            </span>
                          )}
                          {p.reflectBarrierTurns > 0 && (
                            <span className="text-emerald-300">
                              反射壁(残{p.reflectBarrierTurns}T·{p.reflectBarrierPct}%)
                            </span>
                          )}
                          {p.echoStanceTurns > 0 && (
                            <span className="text-amber-300">
                              鏡像陣(残{p.echoStanceTurns}T·+1回/{p.echoStancePct}%)
                            </span>
                          )}
                          {p.reactiveArmorTurns > 0 && (
                            <span className="text-sky-300">
                              反動装甲(DEF+{p.reactiveArmorDef})
                            </span>
                          )}
                          {p.retaliationSpdTurns > 0 && (
                            <span className="text-cyan-300">
                              報復加速(SPD+{p.retaliationSpdVal})
                            </span>
                          )}
                          {p.weakenTurns > 0 && (
                            <span className="text-rose-300">
                              衰弱(残{p.weakenTurns}T·与ダメ-30%)
                            </span>
                          )}
                          {p.slowTurns > 0 && (
                            <span className="text-rose-300">
                              鈍足(残{p.slowTurns}T·SPD-{p.slowSpd}/AVD-15%)
                            </span>
                          )}
                          {p.vulnerableTurns > 0 && (
                            <span className="text-rose-300">
                              脆弱(残{p.vulnerableTurns}T·被ダメ+{p.vulnerablePct}%)
                            </span>
                          )}
                          {p.recklessTurns > 0 && (
                            <span className="text-rose-400">
                              無防備(DEF半減·被ダメ+25%)
                            </span>
                          )}
                          {p.evadeBoostReady && (
                            <span className="text-emerald-300">見切り強化待機</span>
                          )}
                          {p.defReduction > 0 && (
                            <span className="text-rose-300">
                              DEF-{p.defReduction}
                            </span>
                          )}
                        </div>
                      )}

                      {p.passiveSkills.length > 0 && (
                        <div className="text-slate-400 truncate">
                          パッシブ：
                          {p.passiveSkills
                            .map((pas) => {
                              const dec = pas.valueDecimals ?? 0;
                              const isMult =
                                pas.passiveId === 'berserk_oath' ||
                                pas.passiveId === 'arcane_solitude' ||
                                pas.passiveId === 'heavy_fortress' ||
                                pas.passiveId === 'glass_gale';
                              const formatted =
                                dec > 0 ? pas.acquiredValue.toFixed(dec) : String(pas.acquiredValue);
                              return isMult
                                ? `${pas.name}(×${formatted})`
                                : `${pas.name}(${formatted})`;
                            })
                            .join(' / ')}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Command Deck */}
            {actor && (
              <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-bold font-mono ${actor.color.bgSoftClass}`}
                    >
                      {actor.color.shortLabel}
                    </span>
                    {actor.team && (
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-mono font-bold ${
                          actor.team === 'A'
                            ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                            : 'bg-orange-500/20 border-orange-400/50 text-orange-300'
                        }`}
                      >
                        TEAM {actor.team}
                      </span>
                    )}
                    <h2 className="text-lg font-bold text-slate-50 flex items-center gap-2">
                      <span>{actor.name} の行動選択</span>
                      {actor.isCpu && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-xs font-mono font-semibold text-cyan-300">
                          <Bot className="w-3.5 h-3.5" />
                          CPU 思考中...
                        </span>
                      )}
                    </h2>
                  </div>

                  {selectedSkill && (
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          isAllyTargetableSkill(selectedSkill)
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        「{selectedSkill.name}」の対象を選んでください
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedSkillId(null)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        キャンセル
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick target buttons when single-target enemy skill is selected */}
                {selectedSkill && selectedSkill.targetType === 'single' && (
                  <div className="mb-4 p-3 rounded-lg bg-slate-950 border border-amber-500/40 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-300 mr-1">
                      ターゲット：
                    </span>
                    {livingEnemies.map((enemy) => (
                      <button
                        key={enemy.id}
                        type="button"
                        onClick={() => handleTargetClick(enemy.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${enemy.color.bgClass}`}
                      >
                        {enemy.color.shortLabel} {enemy.name} (HP {enemy.hp})
                      </button>
                    ))}
                  </div>
                )}

                {/* Quick target buttons when self/ally support skill is selected in team mode */}
                {selectedSkill && isAllyTargetableSkill(selectedSkill) && (
                  <div className="mb-4 p-3 rounded-lg bg-slate-950 border border-emerald-500/40 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-300 mr-1">
                      対象（自分・味方）：
                    </span>
                    {[actor, ...livingAllies].map((allyTarget) => {
                      const isHeal =
                        selectedSkill.effectTag === 'heal' ||
                        selectedSkill.effectTag === 'vital_surge';
                      const isBuff =
                        selectedSkill.effectTag === 'iron_guard' ||
                        selectedSkill.effectTag === 'war_cry' ||
                        selectedSkill.effectTag === 'acceleration' ||
                        selectedSkill.effectTag === 'reflect_barrier' ||
                        selectedSkill.effectTag === 'echo_stance';
                      const blockedNote =
                        isHeal && hasNoHealPassive(allyTarget)
                          ? ' · 回復不可'
                          : isBuff && hasNoBuffPassive(allyTarget)
                            ? ' · バフ無効'
                            : '';
                      return (
                        <button
                          key={allyTarget.id}
                          type="button"
                          onClick={() => handleTargetClick(allyTarget.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${allyTarget.color.bgClass}`}
                        >
                          {allyTarget.color.shortLabel} {allyTarget.name}
                          {allyTarget.id === actor.id ? ' (自分)' : ' (味方)'} (HP{' '}
                          {allyTarget.hp}/{allyTarget.maxHp}
                          {blockedNote})
                        </button>
                      );
                    })}
                  </div>
                )}

                {actor.activeSkills.length === 0 ? (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 text-center space-y-3">
                    <p className="text-sm text-slate-300">
                      アクティブスキルを所持していません（通常攻撃なし）。
                    </p>
                    {!actor.isCpu && (
                      <button
                        type="button"
                        onClick={() => onExecuteSkill(null, null)}
                        className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors cursor-pointer"
                      >
                        待機する（次のプレイヤーへ）
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {actor.activeSkills.map((skill) => {
                        const energyReady =
                          !skill.maxEnergy ||
                          (skill.currentEnergy ?? 0) >= skill.maxEnergy;
                        const ready = skill.remainingCooldown === 0 && energyReady;
                        const canClickSkill = ready && !actor.isCpu;
                        const isSelected = selectedSkillId === skill.itemId;
                        const targetLabel =
                          skill.targetType === 'single'
                            ? '敵単体'
                            : skill.targetType === 'all_enemies'
                              ? '敵全体'
                              : skill.targetType === 'all_allies'
                                ? isTeamMode
                                  ? '味方全体'
                                  : '自身'
                                : skill.targetType === 'random_enemies'
                                  ? '敵ランダム'
                                  : skill.targetType === 'random_all'
                                    ? isTeamMode
                                      ? '敵味方ランダム'
                                      : '自分含むランダム'
                                    : skill.targetType === 'chaos'
                                      ? '完全ランダム'
                                      : isTeamMode
                                        ? skill.effectTag === 'chrono_reset'
                                          ? '自身専用'
                                          : '自分 / 味方単体'
                                        : '自身';

                        return (
                          <button
                            key={skill.itemId}
                            type="button"
                            disabled={!canClickSkill}
                            onClick={() => handleSkillClick(skill.itemId)}
                            className={`text-left p-3.5 rounded-xl border transition-all ${
                              !ready
                                ? 'bg-slate-950 border-slate-800/70 opacity-55 cursor-not-allowed'
                                : actor.isCpu
                                  ? 'bg-slate-950 border-slate-800 opacity-85 cursor-default'
                                  : isSelected
                                    ? 'bg-slate-800 border-amber-400 ring-2 ring-amber-400/40 cursor-pointer'
                                    : 'bg-slate-950 border-slate-800 hover:border-amber-500/60 hover:bg-slate-800/60 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-bold text-sm text-slate-50 flex items-center gap-1.5">
                                {skill.skillCategory === 'support' ? (
                                  <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : skill.skillCategory === 'chaos' ? (
                                  <Dices className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
                                ) : skill.skillCategory === 'special' ? (
                                  <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                ) : (
                                  <Swords className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                                <span>{skill.name}</span>
                              </span>

                              {ready ? (
                                <span className="font-mono text-xs font-bold text-emerald-400 shrink-0">
                                  {skill.maxEnergy ? '⚡ 発動可' : '使用可'}
                                </span>
                              ) : !energyReady ? (
                                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-violet-300 shrink-0 tabular-nums">
                                  <Zap className="w-3 h-3" />
                                  充填 {skill.currentEnergy ?? 0}%
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-rose-400 shrink-0 tabular-nums">
                                  <Clock className="w-3 h-3" />
                                  あと{skill.remainingCooldown}T
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums mb-1.5">
                              <span>
                                確定値 {skill.acquiredValue}
                                {skill.skillCategory === 'chaos' ? '%' : ''}
                              </span>
                              {skill.acquiredSecondaryValue !== undefined && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-sky-300">
                                    {skill.effectTag === 'chain_bounce' ? '反射' : '継続'}{' '}
                                    {skill.acquiredSecondaryValue}%
                                  </span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>
                                {skill.maxEnergy
                                  ? `要チャージ ${skill.maxEnergy}%`
                                  : `CT ${skill.cooldown}`}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-sans">{targetLabel}</span>
                              {skill.traitLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`font-sans ${
                                      skill.traitLabel.startsWith('代償')
                                        ? 'text-rose-300'
                                        : skill.traitLabel === '必中'
                                          ? 'text-sky-300'
                                          : 'text-amber-300'
                                    }`}
                                  >
                                    {skill.traitLabel}
                                  </span>
                                </>
                              )}
                            </div>

                            <p className="text-xs text-slate-400 leading-relaxed">
                              {skill.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {usableSkills.length === 0 && (
                      <div className="pt-2 flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg px-4 py-3">
                        <span className="text-xs text-slate-300">
                          発動可能なスキルがないため、今ターンは待機します。
                        </span>
                        {!actor.isCpu && (
                          <button
                            type="button"
                            onClick={() => onExecuteSkill(null, null)}
                            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            待機する（CT回復）
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right 4 cols: Battle Log */}
          <aside className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[520px]">
            <h2 className="text-sm font-bold text-slate-100 pb-3 border-b border-slate-800 mb-3">
              バトルログ
            </h2>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500">バトル開始...</p>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="text-xs leading-relaxed bg-slate-950 border border-slate-800/80 rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center gap-2 mb-0.5 text-[11px] text-slate-500 font-mono">
                      <span>R{entry.round}</span>
                      {entry.actorName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className="font-sans font-semibold"
                            style={{ color: entry.actorColorHex }}
                          >
                            {entry.actorName}
                          </span>
                        </>
                      )}
                    </div>
                    <p
                      className={
                        entry.tone === 'damage'
                          ? 'text-rose-200'
                          : entry.tone === 'heal'
                            ? 'text-emerald-200'
                            : entry.tone === 'miss'
                              ? 'text-slate-300'
                              : entry.tone === 'ko'
                                ? 'text-amber-300 font-semibold'
                                : entry.tone === 'buff'
                                  ? 'text-sky-200'
                                  : 'text-slate-300'
                      }
                    >
                      {entry.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
