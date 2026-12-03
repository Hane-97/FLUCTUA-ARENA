import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  ChevronRight,
  Eye,
  Flag,
  Minus,
  Search,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATALOG,
  getSkillReferencedStats,
  isDebuffInflictingSkill,
} from '../data/catalog';
import {
  CatalogCategory,
  CatalogItem,
  DraftSelection,
  MarketItemState,
  PlayerState,
  StatKey,
} from '../types/game';
import { MarketDetailChart, MarketSparkline } from './MarketChart';

interface DraftScreenProps {
  players: PlayerState[];
  turn: number;
  maxTurns: number;
  market: Record<string, MarketItemState>;
  selections: Record<number, DraftSelection>;
  muted: boolean;
  onSelectCard: (playerId: number, itemId: string) => void;
  onSelectPass: (playerId: number) => void;
  onAllPass: () => void;
  onAdvanceTurn: () => void;
  onToggleMute: () => void;
  onEndMatchEarly: () => void;
}

type SortMode = 'default' | 'surge' | 'cost';

function normalizeSearchText(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
}

export const DraftScreen: React.FC<DraftScreenProps> = ({
  players,
  turn,
  maxTurns,
  market,
  selections,
  muted,
  onSelectCard,
  onSelectPass,
  onAllPass,
  onAdvanceTurn,
  onToggleMute,
  onEndMatchEarly,
}) => {
  const [filter, setFilter] = useState<'all' | CatalogCategory | 'debuff'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statFilter, setStatFilter] = useState<'all' | StatKey>('all');
  const [sortBy, setSortBy] = useState<SortMode>('default');
  const [inspectPlayerId, setInspectPlayerId] = useState<number | null>(null);
  const [chartItemId, setChartItemId] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const isTeamMode = players.some((p) => Boolean(p.team));
  const readyCount = players.filter((p) => selections[p.id] !== null).length;
  const allReady = readyCount === players.length;

  const noActiveSkillPlayers = useMemo(() => {
    if (turn < maxTurns || !allReady) return [];
    return players.filter((p) => {
      const hasOwnedActive = p.activeSkills.length > 0;
      const sel = selections[p.id];
      const pickingActive =
        sel?.type === 'item' &&
        CATALOG.find((c) => c.id === sel.itemId)?.category === 'active';
      return !hasOwnedActive && !pickingActive;
    });
  }, [players, selections, turn, maxTurns, allReady]);

  const energyOnlyPlayers = useMemo(() => {
    if (turn < maxTurns || !allReady) return [];
    return players.filter((p) => {
      const sel = selections[p.id];
      const pickedItem =
        sel?.type === 'item'
          ? CATALOG.find((c) => c.id === sel.itemId && c.category === 'active')
          : null;
      const totalActives =
        p.activeSkills.length + (pickedItem ? 1 : 0);
      if (totalActives === 0) return false;
      const hasNormalSkill =
        p.activeSkills.some((s) => !s.maxEnergy) ||
        Boolean(pickedItem && !pickedItem.maxEnergy);
      return !hasNormalSkill;
    });
  }, [players, selections, turn, maxTurns, allReady]);

  const hasActiveSkillFilter =
    searchQuery.trim() !== '' || statFilter !== 'all';

  const filteredItems = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    const list = CATALOG.filter((item) => {
      if (filter === 'debuff') {
        if (!isDebuffInflictingSkill(item)) return false;
      } else if (filter !== 'all' && item.category !== filter) {
        return false;
      }
      if (
        normalizedQuery &&
        !normalizeSearchText(item.name).includes(normalizedQuery)
      ) {
        return false;
      }
      if (statFilter !== 'all') {
        const refs = getSkillReferencedStats(item);
        if (!refs.includes(statFilter)) return false;
      }
      return true;
    });

    if (sortBy === 'surge') {
      list.sort((a, b) => {
        const ma = market[a.id];
        const mb = market[b.id];
        const ratioA = a.baseValue > 0 ? ma.currentValue / a.baseValue : 1;
        const ratioB = b.baseValue > 0 ? mb.currentValue / b.baseValue : 1;
        return ratioB - ratioA;
      });
    } else if (sortBy === 'cost') {
      list.sort((a, b) => a.cost - b.cost);
    }
    return list;
  }, [filter, searchQuery, statFilter, sortBy, market]);

  const inspectedPlayer =
    inspectPlayerId !== null
      ? players.find((p) => p.id === inspectPlayerId) ?? null
      : null;

  const chartCatalogItem =
    chartItemId !== null
      ? CATALOG.find((c) => c.id === chartItemId) ?? null
      : null;
  const chartMarketItem =
    chartCatalogItem !== null ? market[chartCatalogItem.id] : null;

  const getCategoryLabel = (item: CatalogItem) => {
    if (item.category === 'stat') return 'ステータス';
    if (item.category === 'passive') return 'パッシブ';
    if (item.skillCategory === 'physical') return '物理スキル';
    if (item.skillCategory === 'magic') return '魔法スキル';
    if (item.skillCategory === 'special') return '特殊スキル';
    if (item.skillCategory === 'chaos') return '混沌スキル';
    return '補助スキル';
  };

  const getTargetLabel = (item: CatalogItem) => {
    if (item.targetType === 'single') return '敵単体';
    if (item.targetType === 'all_enemies') return '敵全体';
    if (item.targetType === 'random_enemies') return '敵ランダム';
    if (item.targetType === 'random_all') {
      return isTeamMode ? '敵味方ランダム' : '自分含むランダム';
    }
    if (item.targetType === 'chaos') return '完全ランダム';
    if (item.targetType === 'all_allies') {
      return isTeamMode ? '味方全体' : '自身';
    }
    if (item.targetType === 'self') {
      if (isTeamMode) {
        return item.effectTag === 'chrono_reset' ||
          item.effectTag === 'guardian_cover'
          ? '自身専用'
          : '自分 / 味方単体';
      }
      return '自身';
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Sticky Top Bar & Turn Action Bar */}
      <div className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950">
        <header className="px-4 sm:px-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 border-b border-slate-800/70">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="font-[family-name:var(--font-display)] text-lg sm:text-2xl font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0">
              FLUCTUA ARENA
            </div>

            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-300 font-medium">
              <span className="whitespace-nowrap shrink-0">選択フェーズ</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono font-bold text-amber-400 tabular-nums whitespace-nowrap shrink-0">
                ターン {turn} / {maxTurns}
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
                <div className="flex items-center gap-1.5 bg-slate-900 border border-rose-500/40 rounded-lg px-2.5 py-1">
                  <span className="text-xs text-rose-300 whitespace-nowrap">中断？</span>
                  <button
                    type="button"
                    onClick={onEndMatchEarly}
                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    終了
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEnd(false)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs whitespace-nowrap cursor-pointer"
                  >
                    戻る
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmEnd(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>試合を終了</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Pinned Turn Progress & Advance Bar */}
        <section
          aria-label="ターン進行コントロール"
          className="px-4 sm:px-6 py-2 bg-slate-900"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm min-w-0">
              <span className="font-semibold text-slate-100 whitespace-nowrap shrink-0">
                選択完了
                <span className="font-mono text-amber-400 tabular-nums ml-1.5">
                  {readyCount} / {players.length}
                </span>
              </span>

              <span aria-hidden="true" className="text-slate-700 hidden sm:inline">·</span>

              <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                {players.map((p, idx) => {
                  const sel = selections[p.id];
                  return (
                    <React.Fragment key={p.id}>
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-slate-700">/</span>
                      )}
                      <span
                        className={`whitespace-nowrap ${
                          sel === null
                            ? 'text-slate-500'
                            : sel.type === 'pass'
                              ? 'text-slate-300'
                              : p.color.textClass
                        }`}
                      >
                        {p.color.shortLabel}{' '}
                        {sel === null ? '未' : sel.type === 'pass' ? 'パス' : '済'}
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>

              {noActiveSkillPlayers.length > 0 && (
                <span className="text-xs text-amber-300">
                  ※ {noActiveSkillPlayers.map((p) => p.name).join('・')} はアクティブスキル未取得です（バトルで行動できません）
                </span>
              )}
              {energyOnlyPlayers.length > 0 && (
                <span className="text-xs text-violet-300">
                  ※ {energyOnlyPlayers.map((p) => p.name).join('・')} は要チャージスキルのみのため他スキルでチャージできません
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              {!allReady && (
                <button
                  type="button"
                  onClick={onAllPass}
                  className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  未選択を全員パス
                </button>
              )}

              {allReady && (
                <button
                  type="button"
                  onClick={onAdvanceTurn}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {turn < maxTurns ? (
                    <>
                      <span>次のターンへ（相場変動）</span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Swords className="w-4 h-4" />
                      <span>バトル開始！</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Player Roster Strip */}
        <section
          aria-label="プレイヤー状況"
          className={`grid gap-3 ${
            players.length === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : players.length === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          }`}
        >
          {players.map((p) => {
            const sel = selections[p.id];
            const selectedItem =
              sel?.type === 'item'
                ? CATALOG.find((c) => c.id === sel.itemId)
                : null;
            const pendingCost = selectedItem ? selectedItem.cost : 0;
            const remainingAfterPick = p.points - pendingCost;

            return (
              <div
                key={p.id}
                className={`bg-slate-900 rounded-xl p-3.5 border transition-colors ${
                  sel !== null
                    ? p.color.borderClass
                    : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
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
                    <span className="font-semibold text-sm text-slate-100 truncate">
                      {p.name}
                    </span>
                    {p.isCpu && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono font-semibold text-cyan-300 shrink-0">
                        <Bot className="w-2.5 h-2.5" />
                        CPU
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                      {remainingAfterPick}
                      <span className="text-xs font-normal text-slate-400 ml-0.5">
                        pt
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setInspectPlayerId(p.id)}
                      className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer"
                      title="取得済みスキルを確認"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Compact Stats */}
                <div className="grid grid-cols-6 gap-1 text-center bg-slate-950 border border-slate-800/80 rounded-lg py-1.5 px-1 font-mono text-[11px] tabular-nums mb-2.5">
                  <div>
                    <div className="text-slate-500">HP</div>
                    <div className="text-emerald-400 font-semibold">{p.maxHp}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">ATK</div>
                    <div className="text-slate-200 font-semibold">{p.stats.ATK}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">MAG</div>
                    <div className="text-slate-200 font-semibold">{p.stats.MAG}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">DEF</div>
                    <div className="text-slate-200 font-semibold">{p.stats.DEF}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">AVD</div>
                    <div className="text-slate-200 font-semibold">{p.stats.AVD}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">SPD</div>
                    <div className="text-slate-200 font-semibold">{p.stats.SPD}</div>
                  </div>
                </div>

                {/* Turn Decision Row */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    {sel === null ? (
                      <span className="text-slate-400">
                        カードから選択またはパス
                      </span>
                    ) : sel.type === 'pass' ? (
                      <span className="text-slate-300 font-medium">
                        今ターン：パス
                      </span>
                    ) : (
                      <span className={`font-semibold ${p.color.textClass}`}>
                        選択：{selectedItem?.name} (-{selectedItem?.cost}pt)
                      </span>
                    )}
                  </div>

                  {p.isCpu ? (
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-cyan-300 whitespace-nowrap shrink-0">
                      自動決定
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectPass(p.id)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sel?.type === 'pass'
                          ? 'bg-slate-700 text-white'
                          : 'bg-slate-950 border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {sel?.type === 'pass' ? 'パス済' : 'パス'}
                    </button>
                  )}
                </div>

                {/* Owned Skill Count */}
                <div className="mt-2 pt-2 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>
                    Aスキル {p.activeSkills.length} · Pスキル {p.passiveSkills.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectPlayerId(p.id)}
                    className="text-slate-400 hover:text-slate-200 underline underline-offset-2 cursor-pointer font-sans"
                  >
                    詳細
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Filter & Sort Controls */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { key: 'all', label: `すべて (${CATALOG.length})` },
                  {
                    key: 'stat',
                    label: `ステータス (${CATALOG.filter((i) => i.category === 'stat').length})`,
                  },
                  {
                    key: 'active',
                    label: `アクティブ (${CATALOG.filter((i) => i.category === 'active').length})`,
                  },
                  {
                    key: 'passive',
                    label: `パッシブ (${CATALOG.filter((i) => i.category === 'passive').length})`,
                  },
                  {
                    key: 'debuff',
                    label: `デバフ付与 (${CATALOG.filter(isDebuffInflictingSkill).length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.key
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
              {(
                [
                  { key: 'default', label: '標準順' },
                  { key: 'surge', label: '倍率が高い順' },
                  { key: 'cost', label: 'コスト順' },
                ] as const
              ).map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setSortBy(s.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortBy === s.key
                      ? 'bg-slate-800 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Referenced Stat Filter & Name Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
              {(
                ['all', 'HP', 'ATK', 'MAG', 'DEF', 'AVD', 'SPD'] as const
              ).map((stat) => (
                <button
                  key={stat}
                  type="button"
                  onClick={() => setStatFilter(stat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statFilter === stat
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {stat === 'all' ? '参照: すべて' : stat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 flex-1 min-w-[220px] max-w-md ml-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="スキル・項目名で検索..."
                  aria-label="スキル・項目名で検索"
                  className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="検索をクリア"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {hasActiveSkillFilter && (
                <span className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
                  {filteredItems.length} 件
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Market Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-8">
          {filteredItems.length === 0 ? (
            <div className="col-span-full bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-300">
                条件に一致するスキル・項目が見つかりませんでした。
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                  setStatFilter('all');
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
              >
                すべての条件をリセット
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
            const m = market[item.id];
            const decimals = item.valueDecimals ?? 0;
            const fmt = (v: number) =>
              decimals > 0 ? v.toFixed(decimals) : String(v);
            const diffFromPrev =
              decimals > 0
                ? Number((m.currentValue - m.previousValue).toFixed(decimals))
                : m.currentValue - m.previousValue;
            const pctFromBase =
              item.baseValue > 0
                ? Math.round(
                    ((m.currentValue - item.baseValue) / item.baseValue) * 100
                  )
                : 0;

            const isHigh = pctFromBase >= 30;
            const isLow = pctFromBase <= -30;

            return (
              <article
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3.5"
              >
                <div>
                  {/* Card Title & Metadata */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-50 leading-snug">
                        {item.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <span>{getCategoryLabel(item)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-amber-400 tabular-nums">
                          {item.cost} pt
                        </span>
                        {item.category === 'active' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {item.maxEnergy
                                ? `要チャージ ${item.maxEnergy}%`
                                : `CT ${item.cooldown}`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{getTargetLabel(item)}</span>
                          </>
                        )}
                        {item.traitLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-medium ${
                                item.traitLabel.startsWith('代償')
                                  ? 'text-rose-300'
                                  : item.traitLabel === '必中'
                                    ? 'text-sky-300'
                                    : 'text-amber-300'
                              }`}
                            >
                              {item.traitLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Current Market Value & Stock Chart */}
                  <div className="mt-3 bg-slate-950 border border-slate-800/80 rounded-lg p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xs text-slate-400">現在値</span>
                        <span
                          className={`font-mono text-2xl font-bold tabular-nums ${
                            m.currentValue === 0
                              ? 'text-slate-500'
                              : isHigh
                                ? 'text-emerald-400'
                                : isLow
                                  ? 'text-rose-400'
                                  : 'text-slate-50'
                          }`}
                        >
                          {fmt(m.currentValue)}
                        </span>
                        <span className="text-xs text-slate-400">{item.unit}</span>
                      </div>

                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span
                          className={
                            pctFromBase > 0
                              ? 'text-emerald-400'
                              : pctFromBase < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                          }
                        >
                          初期 {fmt(item.baseValue)} ({pctFromBase >= 0 ? '+' : ''}
                          {pctFromBase}%)
                        </span>

                        {turn > 1 && (
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              diffFromPrev > 0
                                ? 'text-emerald-400'
                                : diffFromPrev < 0
                                  ? 'text-rose-400'
                                  : 'text-slate-500'
                            }`}
                            title="前ターンからの変動"
                          >
                            {diffFromPrev > 0 ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : diffFromPrev < 0 ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3 h-3" />
                            )}
                            {diffFromPrev > 0 ? `+${fmt(diffFromPrev)}` : fmt(diffFromPrev)}
                          </span>
                        )}
                      </div>
                    </div>

                    {item.secondaryBaseValue !== undefined &&
                      m.secondaryCurrentValue !== undefined &&
                      m.secondaryPreviousValue !== undefined && (
                        <div className="mt-1.5 pt-1.5 border-t border-slate-800/70 flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xs text-sky-400">継続率</span>
                            <span className="font-mono text-lg font-bold tabular-nums text-sky-300">
                              {m.secondaryCurrentValue}
                            </span>
                            <span className="text-xs text-slate-400">
                              {item.secondaryUnit}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                            {(() => {
                              const secBase = item.secondaryBaseValue;
                              const secCur = m.secondaryCurrentValue;
                              const secPrev = m.secondaryPreviousValue;
                              const secPct =
                                secBase > 0
                                  ? Math.round(((secCur - secBase) / secBase) * 100)
                                  : 0;
                              const secDiff = secCur - secPrev;
                              return (
                                <>
                                  <span
                                    className={
                                      secPct > 0
                                        ? 'text-emerald-400'
                                        : secPct < 0
                                          ? 'text-rose-400'
                                          : 'text-slate-400'
                                    }
                                  >
                                    初期 {secBase} ({secPct >= 0 ? '+' : ''}
                                    {secPct}%)
                                  </span>
                                  {turn > 1 && (
                                    <span
                                      className={
                                        secDiff > 0
                                          ? 'text-emerald-400'
                                          : secDiff < 0
                                            ? 'text-rose-400'
                                            : 'text-slate-500'
                                      }
                                    >
                                      {secDiff > 0 ? `+${secDiff}` : secDiff}
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      )}

                    {/* Clickable Stock Sparkline */}
                    <button
                      type="button"
                      onClick={() => setChartItemId(item.id)}
                      className="mt-2 w-full group text-left rounded hover:bg-slate-900/70 transition-colors p-1 -mx-1 cursor-pointer"
                      title="クリックして詳細チャートを表示"
                    >
                      <MarketSparkline
                        marketItem={m}
                        baseValue={item.baseValue}
                        maxTurns={maxTurns}
                      />
                      <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono text-slate-500 group-hover:text-slate-300 tabular-nums">
                        <span>{fmt(0)} (-100%) 〜 {fmt(m.maxValue)} (+100%)</span>
                        <span className="inline-flex items-center gap-1">
                          <BarChart3 className="w-3 h-3" />
                          詳細チャート
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Description */}
                  <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Color-coded Player Buttons */}
                <div
                  className={`grid gap-1.5 pt-2 border-t border-slate-800/80 ${
                    players.length === 2
                      ? 'grid-cols-2'
                      : players.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-4'
                  }`}
                >
                  {players.map((p) => {
                    const sel = selections[p.id];
                    const isPickedThisTurn =
                      sel?.type === 'item' && sel.itemId === item.id;
                    const alreadyOwnedSkill =
                      (item.category === 'active' &&
                        p.activeSkills.some((s) => s.itemId === item.id)) ||
                      (item.category === 'passive' &&
                        p.passiveSkills.some((s) => s.itemId === item.id));
                    const canAfford = p.points >= item.cost;
                    const disabled =
                      p.isCpu || alreadyOwnedSkill || (!canAfford && !isPickedThisTurn);

                    let buttonLabel = p.color.shortLabel;
                    if (isPickedThisTurn) buttonLabel = `${p.color.shortLabel} 選択中`;
                    else if (alreadyOwnedSkill) buttonLabel = `${p.color.shortLabel} 済`;
                    else if (!canAfford) buttonLabel = `${p.color.shortLabel} 不足`;
                    else if (p.isCpu) buttonLabel = `${p.color.shortLabel} CPU`;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (!p.isCpu) onSelectCard(p.id, item.id);
                        }}
                        title={p.isCpu ? 'CPUが自動判断します' : undefined}
                        className={`py-2 px-2 rounded-lg text-xs font-bold font-mono transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                          isPickedThisTurn
                            ? `${p.color.bgClass} ring-2 ${p.color.ringClass} ${
                                p.isCpu ? 'cursor-default opacity-90' : 'cursor-pointer'
                              }`
                            : disabled
                              ? 'bg-slate-950 border border-slate-800/60 text-slate-600 cursor-not-allowed'
                              : `bg-slate-950 border ${p.color.borderClass} ${p.color.textClass} hover:bg-slate-800 cursor-pointer`
                        }`}
                      >
                        {isPickedThisTurn && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span className="truncate">{buttonLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })
          )}
        </section>
      </main>

      {/* Player Build Inspector Modal */}
      {inspectedPlayer && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setInspectPlayerId(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span
                  className={`px-2.5 py-1 rounded text-xs font-bold font-mono ${inspectedPlayer.color.bgSoftClass}`}
                >
                  {inspectedPlayer.color.shortLabel}
                </span>
                {inspectedPlayer.team && (
                  <span
                    className={`px-2 py-0.5 rounded border text-xs font-mono font-bold ${
                      inspectedPlayer.team === 'A'
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                        : 'bg-orange-500/20 border-orange-400/50 text-orange-300'
                    }`}
                  >
                    TEAM {inspectedPlayer.team}
                  </span>
                )}
                <h3 className="text-lg font-bold text-slate-50">
                  {inspectedPlayer.name} の取得済みビルド
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectPlayerId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2">
                  アクティブスキル ({inspectedPlayer.activeSkills.length})
                </h4>
                {inspectedPlayer.activeSkills.length === 0 ? (
                  <p className="text-xs text-slate-500">まだ取得していません。</p>
                ) : (
                  <div className="space-y-2">
                    {inspectedPlayer.activeSkills.map((s) => (
                      <div
                        key={s.itemId}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-3"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-slate-100">
                          <span>{s.name}</span>
                          <span className="font-mono text-amber-400 tabular-nums">
                            確定値 {s.acquiredValue}
                            {s.acquiredSecondaryValue !== undefined
                              ? ` / 継続 ${s.acquiredSecondaryValue}%`
                              : ''}{' '}
                            · {s.maxEnergy ? `要チャージ ${s.maxEnergy}%` : `CT ${s.cooldown}`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{s.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2">
                  パッシブスキル ({inspectedPlayer.passiveSkills.length})
                </h4>
                {inspectedPlayer.passiveSkills.length === 0 ? (
                  <p className="text-xs text-slate-500">まだ取得していません。</p>
                ) : (
                  <div className="space-y-2">
                    {inspectedPlayer.passiveSkills.map((s) => (
                      <div
                        key={s.itemId}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-3"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-slate-100">
                          <span>{s.name}</span>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            確定値 {s.acquiredValue}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{s.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectPlayerId(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Chart Detail Modal */}
      {chartCatalogItem && chartMarketItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setChartItemId(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-50">
                  {chartCatalogItem.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {chartCatalogItem.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChartItemId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono tabular-nums">
              {(() => {
                const dec = chartCatalogItem.valueDecimals ?? 0;
                const fmtChart = (v: number) =>
                  dec > 0 ? v.toFixed(dec) : String(v);
                return (
                  <>
                    <div>
                      <div className="text-[11px] text-slate-400">現在値</div>
                      <div className="text-base font-bold text-amber-400">
                        {fmtChart(chartMarketItem.currentValue)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">初期値</div>
                      <div className="text-base font-bold text-slate-200">
                        {fmtChart(chartCatalogItem.baseValue)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">期間最高</div>
                      <div className="text-base font-bold text-emerald-400">
                        {fmtChart(Math.max(...chartMarketItem.history))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">期間最安</div>
                      <div className="text-base font-bold text-rose-400">
                        {fmtChart(Math.min(...chartMarketItem.history))}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {chartCatalogItem.secondaryBaseValue !== undefined &&
              chartMarketItem.secondaryCurrentValue !== undefined &&
              chartMarketItem.secondaryHistory && (
                <div className="grid grid-cols-4 gap-2 text-center bg-slate-950 border border-sky-900/50 rounded-lg p-3 font-mono tabular-nums">
                  <div>
                    <div className="text-[11px] text-sky-400">継続率 現在値</div>
                    <div className="text-base font-bold text-sky-300">
                      {chartMarketItem.secondaryCurrentValue}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">継続率 初期値</div>
                    <div className="text-base font-bold text-slate-200">
                      {chartCatalogItem.secondaryBaseValue}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">継続率 最高</div>
                    <div className="text-base font-bold text-emerald-400">
                      {Math.max(...chartMarketItem.secondaryHistory)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">継続率 最安</div>
                    <div className="text-base font-bold text-rose-400">
                      {Math.min(...chartMarketItem.secondaryHistory)}%
                    </div>
                  </div>
                </div>
              )}

            <MarketDetailChart
              marketItem={chartMarketItem}
              baseValue={chartCatalogItem.baseValue}
              maxTurns={maxTurns}
              valueDecimals={chartCatalogItem.valueDecimals ?? 0}
            />

            {chartCatalogItem.secondaryBaseValue !== undefined && (
              <div className="text-[11px] text-slate-400 flex items-center gap-4 font-mono">
                <span className="text-slate-200">実線：威力 ({chartCatalogItem.unit})</span>
                <span className="text-sky-300">破線：継続確率 (%)</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setChartItemId(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 cursor-pointer"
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
