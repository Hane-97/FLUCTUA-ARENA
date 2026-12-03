import React, { useEffect, useState } from 'react';
import { Bot, History, Shuffle, Swords, TrendingUp, Shield, User, Users, Zap, Volume2, VolumeX, X } from 'lucide-react';
import { CHANGELOG, ChangelogTag } from '../data/changelog';
import { INITIAL_STATS, PLAYER_COLORS } from '../data/catalog';
import { TeamId } from '../types/game';

interface SetupScreenProps {
  playerCount: number;
  playerNames: string[];
  playerIsCpu: boolean[];
  teamMode: boolean;
  playerTeams: TeamId[];
  draftTurns: number;
  initialPoints: number;
  muted: boolean;
  onChangePlayerCount: (count: number) => void;
  onChangePlayerName: (index: number, name: string) => void;
  onTogglePlayerCpu: (index: number) => void;
  onChangeTeamMode: (teamMode: boolean) => void;
  onTogglePlayerTeam: (index: number) => void;
  onRandomizeTeams: () => void;
  onApplySoloCpuPreset: () => void;
  onApplyLocalPvpPreset: () => void;
  onChangeDraftTurns: (turns: number) => void;
  onChangeInitialPoints: (points: number) => void;
  onToggleMute: () => void;
  onStartGame: () => void;
}

const TURN_PRESETS = [5, 8, 10, 12, 15];
const POINT_PRESETS = [60, 100, 140, 200];

const TAG_BADGE_STYLES: Record<ChangelogTag, string> = {
  追加: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  強化: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  弱体: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  調整: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  機能: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
};

export const SetupScreen: React.FC<SetupScreenProps> = ({
  playerCount,
  playerNames,
  playerIsCpu,
  teamMode,
  playerTeams,
  draftTurns,
  initialPoints,
  muted,
  onChangePlayerCount,
  onChangePlayerName,
  onTogglePlayerCpu,
  onChangeTeamMode,
  onTogglePlayerTeam,
  onRandomizeTeams,
  onApplySoloCpuPreset,
  onApplyLocalPvpPreset,
  onChangeDraftTurns,
  onChangeInitialPoints,
  onToggleMute,
  onStartGame,
}) => {
  const [showChangelog, setShowChangelog] = useState(false);

  useEffect(() => {
    if (!showChangelog) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowChangelog(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showChangelog]);

  const cpuCountInMatch = playerIsCpu
    .slice(0, playerCount)
    .filter(Boolean).length;
  const isSoloPreset =
    !playerIsCpu[0] && cpuCountInMatch === playerCount - 1;
  const isLocalPreset = cpuCountInMatch === 0;
  const isTeamBattle = playerCount === 4 && teamMode;
  const activeTeams = playerTeams.slice(0, playerCount);
  const teamACount = activeTeams.filter((t) => t === 'A').length;
  const teamBCount = activeTeams.filter((t) => t === 'B').length;
  const isTeamBalanced = !isTeamBattle || (teamACount === 2 && teamBCount === 2);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950 px-4 sm:px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
          <div className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0">
            FLUCTUA ARENA
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <span className="whitespace-nowrap shrink-0">2〜4人ローカル・CPU戦</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0 tabular-nums">
              {draftTurns}ターン相場ビルド
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">
              {isTeamBattle ? '2 vs 2 チーム戦' : 'SPD順バトルロイヤル'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowChangelog(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="更新履歴を開く"
            >
              <History className="w-4 h-4 text-amber-400" />
              <span>更新履歴</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートする'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{muted ? '音声OFF' : '音声ON'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Hero & Player Config */}
        <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-medium text-amber-400 tracking-wide mb-2">
              ローカル対戦 · 1人用CPU戦 · 1端末プレイ
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-slate-50 tracking-tight leading-tight">
              相場の波を読み切り、
              <br />
              最強のビルドで生き残れ。
            </h1>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              毎ターン個別に変動するスキル・ステータス市場から、
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {initialPoints}ポイント・全{draftTurns}ターン
              </span>
              で戦力を構築。通常攻撃のない極限のクールタイム戦を制した最後の1人が勝者となります。
            </p>
          </div>

          {/* Mode Quick Toggle + Player Count Selector */}
          <div className="mb-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                対戦モード（個別切替も可）
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={onApplySoloCpuPreset}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    isSoloPreset
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span>1人プレイ（対CPU）</span>
                </button>
                <button
                  type="button"
                  onClick={onApplyLocalPvpPreset}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    isLocalPreset
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>対人ローカル戦</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                参加人数（最大4人まで）
              </label>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                {[2, 3, 4].map((count) => {
                  const active = playerCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChangePlayerCount(count)}
                      className={`py-2.5 px-4 rounded-md text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                      }`}
                    >
                      {count}人対戦
                    </button>
                  );
                })}
              </div>
            </div>

            {playerCount === 4 && (
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  バトル形式（4人対戦）
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeTeamMode(false)}
                    className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                      !teamMode
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>個人戦（バトルロイヤル）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTeamMode(true)}
                    className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                      teamMode
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>チーム戦（2 vs 2）</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Draft Turns & Points Config */}
          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="draft-turns-input"
                  className="text-sm font-medium text-slate-200"
                >
                  選択フェーズの長さ
                </label>
                <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                  {draftTurns} ターン
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {TURN_PRESETS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChangeDraftTurns(t)}
                    className={`px-2.5 py-1.5 rounded-md font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      draftTurns === t
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {t}T
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  カスタム (1〜30)
                </span>
                <input
                  id="draft-turns-input"
                  type="number"
                  min={1}
                  max={30}
                  value={draftTurns}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      onChangeDraftTurns(Math.max(1, Math.min(30, n)));
                    }
                  }}
                  className="w-full bg-transparent text-right font-mono text-sm font-bold text-slate-100 tabular-nums focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="initial-points-input"
                  className="text-sm font-medium text-slate-200"
                >
                  初期配布ポイント
                </label>
                <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                  {initialPoints} pt
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {POINT_PRESETS.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => onChangeInitialPoints(pt)}
                    className={`px-2.5 py-1.5 rounded-md font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      initialPoints === pt
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {pt}pt
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  カスタム (10〜500)
                </span>
                <input
                  id="initial-points-input"
                  type="number"
                  min={10}
                  max={500}
                  step={5}
                  value={initialPoints}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      onChangeInitialPoints(Math.max(10, Math.min(500, n)));
                    }
                  }}
                  className="w-full bg-transparent text-right font-mono text-sm font-bold text-slate-100 tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Player Names, Human/CPU & Team Toggle */}
          <div className="mb-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <label className="block text-sm font-medium text-slate-200">
                {isTeamBattle
                  ? 'プレイヤー名・操作タイプ・チーム分け'
                  : 'プレイヤー名・担当カラー・操作タイプ'}
              </label>
              {isTeamBattle && (
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs tabular-nums text-slate-300">
                    <span className="text-indigo-300 font-bold">TEAM A: {teamACount}</span>
                    <span className="text-slate-600 mx-1.5">/</span>
                    <span className="text-orange-300 font-bold">TEAM B: {teamBCount}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onRandomizeTeams}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-950 border border-slate-700 hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>シャッフル</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: playerCount }).map((_, idx) => {
                const color = PLAYER_COLORS[idx];
                const isCpu = Boolean(playerIsCpu[idx]);
                const team = playerTeams[idx] ?? 'A';
                return (
                  <div
                    key={color.id}
                    className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold font-mono shrink-0 ${color.bgSoftClass}`}
                    >
                      {color.shortLabel}
                    </span>
                    <input
                      type="text"
                      value={playerNames[idx]}
                      maxLength={14}
                      onChange={(e) => onChangePlayerName(idx, e.target.value)}
                      placeholder={isCpu ? `CPU ${idx + 1}` : `Player ${idx + 1}`}
                      className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-100 placeholder:text-slate-600 focus:outline-none"
                    />
                    {isTeamBattle && (
                      <button
                        type="button"
                        onClick={() => onTogglePlayerTeam(idx)}
                        className={`px-2 py-1 rounded text-[11px] font-bold font-mono transition-colors shrink-0 cursor-pointer border ${
                          team === 'A'
                            ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300 hover:bg-indigo-500/30'
                            : 'bg-orange-500/20 border-orange-400/50 text-orange-300 hover:bg-orange-500/30'
                        }`}
                        title="クリックで TEAM A / TEAM B を切り替え"
                      >
                        TEAM {team}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTogglePlayerCpu(idx)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1 shrink-0 cursor-pointer ${
                        isCpu
                          ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30'
                          : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                      title="クリックで人間 / CPUを切り替え"
                    >
                      {isCpu ? (
                        <>
                          <Bot className="w-3.5 h-3.5" />
                          <span>CPU</span>
                        </>
                      ) : (
                        <>
                          <User className="w-3.5 h-3.5" />
                          <span>人間</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {!isTeamBalanced && (
              <p className="mt-2.5 text-xs text-rose-300 font-medium">
                ※ 2 vs 2 チーム戦を開始するには、TEAM A と TEAM B をそれぞれ2人ずつ選択してください（現在 A:{teamACount}人 / B:{teamBCount}人）。
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!isTeamBalanced}
            onClick={onStartGame}
            className={`w-full py-3.5 px-6 rounded-lg font-bold text-base transition-colors flex items-center justify-center gap-2.5 whitespace-nowrap ${
              isTeamBalanced
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Swords className="w-5 h-5" />
            <span>ゲーム開始（選択フェーズへ）</span>
          </button>
        </section>

        {/* Right: Game Rules Reference */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-bold text-slate-100 mb-4">
              初期ステータスと支給ポイント
            </h2>
            <div className="grid grid-cols-3 gap-2.5 text-center font-mono tabular-nums">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">HP</div>
                <div className="text-lg font-bold text-emerald-400">
                  {INITIAL_STATS.HP}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">ATK</div>
                <div className="text-lg font-bold text-slate-100">
                  {INITIAL_STATS.ATK}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">MAG</div>
                <div className="text-lg font-bold text-slate-100">
                  {INITIAL_STATS.MAG}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">DEF</div>
                <div className="text-lg font-bold text-slate-100">
                  {INITIAL_STATS.DEF}
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">AVD</div>
                <div className="text-lg font-bold text-slate-100">
                  {INITIAL_STATS.AVD}%
                </div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-400">SPD</div>
                <div className="text-lg font-bold text-slate-100">
                  {INITIAL_STATS.SPD}
                </div>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
              <span>設定中のルール</span>
              <span className="font-mono font-bold text-amber-400 tabular-nums">
                {initialPoints} pt / 全{draftTurns}ターン
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-100">
              基本ルール
            </h2>

            <div className="flex items-start gap-3">
              <TrendingUp className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-100">相場の変動：</span>
                全スキル効果量・ステータス上昇量は、毎ターン個別に初期値の{' '}
                <span className="font-mono text-slate-100">-100% (0) 〜 +100% (2倍)</span>{' '}
                の範囲で変動します。現在値から大きく動くほど低確率です。
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Zap className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-100">選択フェーズ：</span>
                1ターンに1人1つまで取得（またはパス）できます。同じスキルは1人1回まで（他プレイヤーとの被りはあり、ステータス強化は重複可）。取得時点の数値で性能が確定します。
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-100">バトルルール：</span>
                通常攻撃はなく、取得したスキルとCT管理のみで戦います。行動順はSPD降順（同値ランダム）。AVDで回避時は0ダメージ（上限100%）、命中時はDEF実数減算（最低10ダメージ保証）。
              </div>
            </div>

            {isTeamBattle && (
              <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
                <Users className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-indigo-300">2 vs 2 チーム戦ルール：</span>
                  敵対象・全体攻撃は味方に当たりません（ただし暴走系ランダム攻撃は味方にも誤爆します）。回復・バフスキルは味方にも使用可能（クロノリセットのみ自身専用）。相手チームを全滅させたチームの勝利です。
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Changelog Modal */}
      {showChangelog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="changelog-modal-title"
          onClick={() => setShowChangelog(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-amber-400" />
                <h2
                  id="changelog-modal-title"
                  className="text-lg font-bold text-slate-50"
                >
                  更新履歴
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowChangelog(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="更新履歴を閉じる"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-6">
              {CHANGELOG.map((entry) => (
                <section key={`${entry.date}_${entry.title}`} className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-2.5 border-b border-slate-800/80 pb-2">
                    <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                      {entry.date}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">
                      {entry.title}
                    </h3>
                  </div>

                  <ul className="space-y-2.5">
                    {entry.items.map((item, idx) => (
                      <li
                        key={`${entry.date}_${idx}`}
                        className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 flex items-start gap-3"
                      >
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap shrink-0 mt-0.5 ${TAG_BADGE_STYLES[item.tag]}`}
                        >
                          {item.tag}
                        </span>
                        <div className="text-xs leading-relaxed text-slate-300">
                          <span className="font-semibold text-slate-100 mr-1.5">
                            {item.target}：
                          </span>
                          <span>{item.detail}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowChangelog(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
