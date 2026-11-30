import { CATALOG } from '../data/catalog';
import { MarketItemState, MarketTrend } from '../types/game';

function randomTrend(): MarketTrend {
  const r = Math.random();
  if (r < 0.35) return 'bull';
  if (r < 0.7) return 'bear';
  return 'neutral';
}

function nextTrend(current: MarketTrend, nextVal: number, min: number, max: number): MarketTrend {
  // 極端な底値・高値に到達すると反発/転換しやすい
  if (nextVal <= min && Math.random() < 0.72) return 'bull';
  if (nextVal >= max && Math.random() < 0.72) return 'bear';

  // 通常時は15%の確率でトレンド転換（トレンドが数ターン持続して波を作りやすくする）
  if (Math.random() < 0.15) {
    const others: MarketTrend[] = (['bull', 'neutral', 'bear'] as MarketTrend[]).filter(
      (t) => t !== current
    );
    return others[Math.floor(Math.random() * others.length)];
  }
  return current;
}

function roundToDecimals(value: number, decimals: number): number {
  if (decimals <= 0) return Math.round(value);
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * ターン1の開始値をランダム生成（初期値から遠いほど低確率になる三角分布）
 */
function sampleInitialValue(
  base: number,
  min: number,
  max: number,
  decimals = 0
): number {
  const offsetRatio = Math.random() + Math.random() - 1; // -1 〜 +1（0付近が最頻、端ほど低確率）
  const raw = base * (1 + offsetRatio);
  return Math.max(min, Math.min(max, roundToDecimals(raw, decimals)));
}

function stepValue(
  cur: number,
  base: number,
  min: number,
  max: number,
  trend: MarketTrend,
  decimals = 0
): { nextVal: number; nextTrendVal: MarketTrend } {
  const baseUpProbability =
    trend === 'bull' ? 0.74 : trend === 'bear' ? 0.26 : 0.5;
  // 初期値からの乖離に応じて最大±12%だけ初期値方向へ引き戻す
  const deviation =
    base > 0 ? Math.max(-1, Math.min(1, (cur - base) / base)) : 0;
  const upProbability = Math.max(
    0.12,
    Math.min(0.88, baseUpProbability - 0.12 * deviation)
  );

  let direction: 1 | -1;
  if (cur <= min) {
    direction = 1;
  } else if (cur >= max) {
    direction = -1;
  } else {
    direction = Math.random() < upProbability ? 1 : -1;
  }

  const factor = Math.pow(10, decimals);
  const curUnits = Math.round(cur * factor);
  const targetBound = direction === 1 ? max : min;
  const targetUnits = Math.round(targetBound * factor);
  const distanceUnits = Math.abs(targetUnits - curUnits);

  const u = Math.random();
  const weight = Math.pow(u, 1.45);
  const deltaUnits =
    distanceUnits > 0 ? Math.max(1, Math.round(distanceUnits * weight)) : 0;
  const rawNext = (curUnits + direction * deltaUnits) / factor;
  const nextVal = Math.max(
    min,
    Math.min(max, roundToDecimals(rawNext, decimals))
  );

  return {
    nextVal,
    nextTrendVal: nextTrend(trend, nextVal, min, max),
  };
}

/**
 * 初期値をもとに相場データを初期化（ターン1から初期値中心・遠方低確率のランダム位置で開始）
 */
export function createInitialMarket(): Record<string, MarketItemState> {
  const market: Record<string, MarketItemState> = {};
  for (const item of CATALOG) {
    const decimals = item.valueDecimals ?? 0;
    const minVal = 0;
    const maxVal = roundToDecimals(item.baseValue * 2, decimals);
    const startVal = sampleInitialValue(
      item.baseValue,
      minVal,
      maxVal,
      decimals
    );

    const entry: MarketItemState = {
      itemId: item.id,
      currentValue: startVal,
      previousValue: startVal,
      minValue: minVal,
      maxValue: maxVal,
      trend: randomTrend(),
      history: [startVal],
    };

    if (item.secondaryBaseValue !== undefined) {
      const secMin = 0;
      const secMax = item.secondaryBaseValue * 2;
      const secStart = sampleInitialValue(
        item.secondaryBaseValue,
        secMin,
        secMax,
        0
      );
      entry.secondaryCurrentValue = secStart;
      entry.secondaryPreviousValue = secStart;
      entry.secondaryMinValue = secMin;
      entry.secondaryMaxValue = secMax;
      entry.secondaryTrend = randomTrend();
      entry.secondaryHistory = [secStart];
    }

    market[item.id] = entry;
  }
  return market;
}

/**
 * 相場変動ロジック：
 * - 範囲は初期値の -100% (0) 〜 +100% (2倍)（整数または小数点第1位）
 * - 各スキルのトレンド（上昇傾向 74% / 下降傾向 26% / 横ばい 50%）に対し、初期値からの乖離に応じて最大±12%の引き戻し補正を加えて + / - を判定
 * - 現在値から離れるほど出にくい累乗カーブ（u^1.45）で変動幅を抽選しつつ、1ターンごとにしっかり値が動くよう調整
 * - ターン経過でトレンドが転換することもある
 * - 2値変動スキル（威力と確率など）はそれぞれ独立してトレンドと値動きを持つ
 */
export function fluctuateMarket(
  currentMarket: Record<string, MarketItemState>
): Record<string, MarketItemState> {
  const nextMarket: Record<string, MarketItemState> = {};

  for (const item of CATALOG) {
    const decimals = item.valueDecimals ?? 0;
    const prev = currentMarket[item.id];
    const primary = stepValue(
      prev.currentValue,
      item.baseValue,
      prev.minValue,
      prev.maxValue,
      prev.trend,
      decimals
    );

    const nextEntry: MarketItemState = {
      itemId: item.id,
      currentValue: primary.nextVal,
      previousValue: prev.currentValue,
      minValue: prev.minValue,
      maxValue: prev.maxValue,
      trend: primary.nextTrendVal,
      history: [...prev.history, primary.nextVal],
    };

    if (
      item.secondaryBaseValue !== undefined &&
      prev.secondaryCurrentValue !== undefined &&
      prev.secondaryMinValue !== undefined &&
      prev.secondaryMaxValue !== undefined &&
      prev.secondaryTrend !== undefined &&
      prev.secondaryHistory !== undefined
    ) {
      const secondary = stepValue(
        prev.secondaryCurrentValue,
        item.secondaryBaseValue,
        prev.secondaryMinValue,
        prev.secondaryMaxValue,
        prev.secondaryTrend,
        0
      );
      nextEntry.secondaryCurrentValue = secondary.nextVal;
      nextEntry.secondaryPreviousValue = prev.secondaryCurrentValue;
      nextEntry.secondaryMinValue = prev.secondaryMinValue;
      nextEntry.secondaryMaxValue = prev.secondaryMaxValue;
      nextEntry.secondaryTrend = secondary.nextTrendVal;
      nextEntry.secondaryHistory = [...prev.secondaryHistory, secondary.nextVal];
    }

    nextMarket[item.id] = nextEntry;
  }

  return nextMarket;
}
