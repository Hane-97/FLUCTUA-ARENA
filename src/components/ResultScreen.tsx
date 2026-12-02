import React, { useState } from 'react';
import { Bot, RotateCcw, ScrollText, Trophy, Users } from 'lucide-react';
import { BattleLogEntry, PlayerState, TeamId } from '../types/game';
import {
  getEffectiveAtk,
  getEffectiveAvd,
  getEffectiveDef,
  getEffectiveMag,
  getEffectiveSpd,
} from '../utils/battleEngine';

interface ResultScreenProps {
  players: PlayerState[];
  round: number;
  endedEarly: boolean;
  logs: BattleLogEntry[];
  onRematchSamePlayers: () => void;
  onBackToSetup: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  players,
  round,
  endedEarly,
  logs,
  onRematchSamePlayers,
  onBackToSetup,
}) => {
  const [chronological, setChronological] = useState<boolean>(true);
  const isTeamMode = players.some((p) => Boolean(p.team));
  const survivors = players.filter((p) => p.alive);
  const aliveTeams = Array.from(
    new Set(survivors.map((p) => p.team).filter((t): t is TeamId => Boolean(t)))
  );
  const winningTeam: TeamId | null =
    !endedEarly && isTeamMode && aliveTeams.length === 1
      ? aliveTeams[0]
      : null;
  const winningTeamMembers = winningTeam
    ? players.filter((p) => p.team === winningTeam)
    : [];
  const winner =
    !endedEarly && !isTeamMode && survivors.length === 1
      ? survivors[0]
      : null;
  const displayedLogs = chronological ? [...logs].reverse() : logs;

  const sortedPlayers = [...players].sort((a, b) => {
    if (winningTeam) {
      const aWin = a.team === winningTeam;
      const bWin = b.team === winningTeam;
      if (aWin !== bWin) return aWin ? -1 : 1;
    }
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (b.hp !== a.hp) return b.hp - a.hp;
    return b.totalDamageDealt - a.totalDamageDealt;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-950 px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-wide text-slate-50">
            FLUCTUA ARENA
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {endedEarly ? '試合終了（手動中断）' : `決着 · ラウンド ${round}`}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 space-y-8">
        {/* Outcome Banner */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 mb-4">
            <Trophy className="w-6 h-6" />
          </div>

          {winningTeam ? (
            <>
              <p className="text-xs font-semibold text-amber-400 tracking-wide mb-1">
                VICTORY · 2 vs 2 チーム戦
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold text-slate-50">
                <span
                  className={
                    winningTeam === 'A' ? 'text-indigo-300' : 'text-orange-300'
                  }
                >
                  TEAM {winningTeam}
                </span>{' '}
                の勝利！
              </h1>
              <p className="mt-2 text-sm text-slate-300 font-mono tabular-nums">
                {winningTeamMembers
                  .map(
                    (m) =>
                      `${m.name} (${m.alive ? `残HP ${m.hp}/${m.maxHp}` : '戦闘不能'} · 与ダメ ${m.totalDamageDealt} · 撃破 ${m.kills})`
                  )
                  .join(' / ')}
              </p>
            </>
          ) : winner ? (
            <>
              <p className="text-xs font-semibold text-amber-400 tracking-wide mb-1">
                VICTORY · 最後の生存者
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold text-slate-50">
                {winner.name} の勝利！
              </h1>
              <p className="mt-2 text-sm text-slate-300 font-mono tabular-nums">
                残HP {winner.hp} / {winner.maxHp} · 総与ダメージ {winner.totalDamageDealt} · 撃破数 {winner.kills}
              </p>
            </>
          ) : endedEarly ? (
            <>
              <p className="text-xs font-semibold text-slate-400 tracking-wide mb-1">
                MATCH ENDED
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-slate-50">
                試合を終了しました
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                両者または全員の合意により試合を終了しました。
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold text-slate-400 tracking-wide mb-1">
                DRAW
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold text-slate-50">
                {isTeamMode ? '引き分け（両チーム全滅）' : '引き分け（両者相打ち）'}
              </h1>
            </>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRematchSamePlayers}
              className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>同じメンバーで再戦（選択フェーズへ）</span>
            </button>
            <button
              type="button"
              onClick={onBackToSetup}
              className="px-5 py-3 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 font-semibold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>人数・名前設定へ戻る</span>
            </button>
          </div>
        </section>

        {/* Player Breakdown */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedPlayers.map((p) => (
            <div
              key={p.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${p.color.bgSoftClass}`}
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
                  <span className="font-bold text-base text-slate-50">
                    {p.name}
                  </span>
                  {p.isCpu && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono font-semibold text-cyan-300 shrink-0">
                      <Bot className="w-2.5 h-2.5" />
                      CPU
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  {p.alive ? `生存 (HP ${p.hp}/${p.maxHp})` : '戦闘不能'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-slate-950 border border-slate-800 rounded-lg py-2 px-2 font-mono text-xs tabular-nums">
                <div>
                  <div className="text-slate-500">与ダメージ</div>
                  <div className="text-rose-300 font-bold">{p.totalDamageDealt}</div>
                </div>
                <div>
                  <div className="text-slate-500">撃破</div>
                  <div className="text-amber-300 font-bold">{p.kills}</div>
                </div>
                <div>
                  <div className="text-slate-500">残Pt</div>
                  <div className="text-slate-200 font-bold">{p.points}</div>
                </div>
              </div>

              <div className="text-xs text-slate-400 font-mono tabular-nums">
                ATK {getEffectiveAtk(p)} · MAG {getEffectiveMag(p)} · DEF {getEffectiveDef(p)} · AVD{' '}
                {getEffectiveAvd(p)}% · SPD {getEffectiveSpd(p)}
              </div>

              <div className="text-xs text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-500">アクティブ：</span>
                  {p.activeSkills.length === 0
                    ? 'なし'
                    : p.activeSkills
                        .map((s) =>
                          s.acquiredSecondaryValue !== undefined
                            ? `${s.name}(${s.acquiredValue}/${s.acquiredSecondaryValue}%)`
                            : `${s.name}(${s.acquiredValue})`
                        )
                        .join('、')}
                </div>
                <div>
                  <span className="text-slate-500">パッシブ：</span>
                  {p.passiveSkills.length === 0
                    ? 'なし'
                    : p.passiveSkills
                        .map((s) => `${s.name}(${s.acquiredValue})`)
                        .join('、')}
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Battle Log Review */}
        {logs.length > 0 && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-slate-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  バトルログ振り返り
                </h2>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  ({logs.length}件)
                </span>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChronological(true)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    chronological
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  R1から順
                </button>
                <button
                  type="button"
                  onClick={() => setChronological(false)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    !chronological
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  新しい順
                </button>
              </div>
            </div>

            <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
              {displayedLogs.map((entry) => (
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
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
