import React from 'react';
import { MarketItemState } from '../types/game';

interface MarketSparklineProps {
  marketItem: MarketItemState;
  baseValue: number;
  maxTurns: number;
}

export const MarketSparkline: React.FC<MarketSparklineProps> = ({
  marketItem,
  baseValue,
  maxTurns,
}) => {
  const width = 260;
  const height = 56;
  const padX = 6;
  const padY = 6;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const min = marketItem.minValue;
  const max = Math.max(1, marketItem.maxValue);
  const history = marketItem.history;

  const getY = (val: number) => {
    const ratio = (val - min) / (max - min);
    return padY + plotH - ratio * plotH;
  };

  const slots = Math.max(maxTurns, history.length);
  const getX = (idx: number) => {
    if (slots <= 1) return padX + plotW / 2;
    return padX + (idx / (slots - 1)) * plotW;
  };

  const baseY = getY(baseValue);

  const points =
    history.length === 1
      ? [
          { x: padX, y: getY(history[0]) },
          { x: getX(0) + 12, y: getY(history[0]) },
        ]
      : history.map((val, idx) => ({
          x: getX(idx),
          y: getY(val),
        }));

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padY + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  const lastPt = points[points.length - 1];

  const strokeColor =
    marketItem.currentValue > baseValue
      ? '#10B981'
      : marketItem.currentValue < baseValue
        ? '#F43F5E'
        : '#F59E0B';

  const fillColor =
    marketItem.currentValue > baseValue
      ? 'rgba(16, 185, 129, 0.16)'
      : marketItem.currentValue < baseValue
        ? 'rgba(244, 63, 94, 0.16)'
        : 'rgba(245, 158, 11, 0.14)';

  const secHistory = marketItem.secondaryHistory;
  const secMin = marketItem.secondaryMinValue ?? 0;
  const secMax = Math.max(1, marketItem.secondaryMaxValue ?? 1);
  const getSecY = (val: number) => {
    const ratio = (val - secMin) / (secMax - secMin);
    return padY + plotH - ratio * plotH;
  };
  const secPoints =
    secHistory && secHistory.length > 0
      ? secHistory.length === 1
        ? [
            { x: padX, y: getSecY(secHistory[0]) },
            { x: getX(0) + 12, y: getSecY(secHistory[0]) },
          ]
        : secHistory.map((val, idx) => ({
            x: getX(idx),
            y: getSecY(val),
          }))
      : null;
  const secLinePath = secPoints
    ? secPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-14 block overflow-visible"
      aria-label="価格推移チャート"
    >
      {/* 上限・下限ガイド線 */}
      <line
        x1={padX}
        y1={padY}
        x2={width - padX}
        y2={padY}
        stroke="rgba(148, 163, 184, 0.15)"
        strokeWidth="1"
      />
      <line
        x1={padX}
        y1={padY + plotH}
        x2={width - padX}
        y2={padY + plotH}
        stroke="rgba(148, 163, 184, 0.15)"
        strokeWidth="1"
      />

      {/* 初期値（0%）基準線 */}
      <line
        x1={padX}
        y1={baseY}
        x2={width - padX}
        y2={baseY}
        stroke="rgba(148, 163, 184, 0.4)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* 塗りつぶしエリア */}
      <path d={areaPath} fill={fillColor} />

      {/* 推移ライン */}
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 各ターンの節 */}
      {history.length > 1 &&
        points.slice(0, -1).map((pt, i) => (
          <circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r="2"
            fill={strokeColor}
            opacity="0.7"
          />
        ))}

      {/* 最新ポイント */}
      <circle cx={lastPt.x} cy={lastPt.y} r="3.5" fill={strokeColor} />

      {/* 第2パラメータ推移ライン（継続確率など） */}
      {secLinePath && secPoints && (
        <>
          <path
            d={secLinePath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.75"
            strokeDasharray="3 2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={secPoints[secPoints.length - 1].x}
            cy={secPoints[secPoints.length - 1].y}
            r="3"
            fill="#38BDF8"
          />
        </>
      )}
    </svg>
  );
};

interface MarketDetailChartProps {
  marketItem: MarketItemState;
  baseValue: number;
  maxTurns: number;
  valueDecimals?: number;
}

export const MarketDetailChart: React.FC<MarketDetailChartProps> = ({
  marketItem,
  baseValue,
  maxTurns,
  valueDecimals = 0,
}) => {
  const fmt = (v: number) => (valueDecimals > 0 ? v.toFixed(valueDecimals) : String(v));
  const width = 560;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const min = marketItem.minValue;
  const max = Math.max(1, marketItem.maxValue);
  const history = marketItem.history;
  const slots = Math.max(maxTurns, history.length);

  const getY = (val: number) => {
    const ratio = (val - min) / (max - min);
    return padTop + plotH - ratio * plotH;
  };

  const getX = (idx: number) => {
    if (slots <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (slots - 1)) * plotW;
  };

  const baseY = getY(baseValue);

  const points = history.map((val, idx) => ({
    x: getX(idx),
    y: getY(val),
    val,
    prevVal: idx > 0 ? history[idx - 1] : val,
  }));

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const secHistory = marketItem.secondaryHistory;
  const secMin = marketItem.secondaryMinValue ?? 0;
  const secMax = Math.max(1, marketItem.secondaryMaxValue ?? 1);
  const getSecY = (val: number) => {
    const ratio = (val - secMin) / (secMax - secMin);
    return padTop + plotH - ratio * plotH;
  };
  const secPoints = secHistory
    ? secHistory.map((val, idx) => ({
        x: getX(idx),
        y: getSecY(val),
        val,
      }))
    : null;
  const secLinePath = secPoints
    ? secPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto bg-slate-950 border border-slate-800 rounded-lg"
    >
      {/* Y軸目盛り（上限 / 初期 / 下限） */}
      {[
        { label: fmt(max), y: padTop },
        { label: fmt(baseValue), y: baseY },
        { label: fmt(0), y: padTop + plotH },
      ].map((tick, idx) => (
        <g key={idx}>
          <line
            x1={padLeft}
            y1={tick.y}
            x2={width - padRight}
            y2={tick.y}
            stroke={
              idx === 1
                ? 'rgba(245, 158, 11, 0.45)'
                : 'rgba(148, 163, 184, 0.16)'
            }
            strokeDasharray={idx === 1 ? '4 4' : undefined}
            strokeWidth="1"
          />
          <text
            x={padLeft - 8}
            y={tick.y + 4}
            textAnchor="end"
            fill={idx === 1 ? '#FBBF24' : '#94A3B8'}
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            {tick.label}
          </text>
        </g>
      ))}

      {/* X軸ターン目盛り */}
      {Array.from({ length: slots }).map((_, idx) => {
        const x = getX(idx);
        const showLabel =
          slots <= 12 || idx === 0 || idx === slots - 1 || (idx + 1) % 3 === 0;
        return (
          <g key={idx}>
            <line
              x1={x}
              y1={padTop}
              x2={x}
              y2={padTop + plotH}
              stroke="rgba(148, 163, 184, 0.08)"
              strokeWidth="1"
            />
            {showLabel && (
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                T{idx + 1}
              </text>
            )}
          </g>
        );
      })}

      {/* 前ターン比の縦バー（ローソク風） */}
      {points.map((pt, idx) => {
        if (idx === 0) return null;
        const prevY = getY(pt.prevVal);
        const top = Math.min(prevY, pt.y);
        const barH = Math.max(2, Math.abs(pt.y - prevY));
        const up = pt.val >= pt.prevVal;
        return (
          <rect
            key={`bar-${idx}`}
            x={pt.x - 3}
            y={top}
            width="6"
            height={barH}
            rx="1.5"
            fill={up ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)'}
          />
        );
      })}

      {/* 価格ライン */}
      {points.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 各ターンのデータ点 */}
      {points.map((pt, idx) => {
        const up = idx === 0 ? pt.val >= baseValue : pt.val >= pt.prevVal;
        const color =
          idx === 0
            ? '#F59E0B'
            : up
              ? '#10B981'
              : '#F43F5E';
        return (
          <g key={`pt-${idx}`}>
            <circle cx={pt.x} cy={pt.y} r="4" fill={color} />
            <text
              x={pt.x}
              y={pt.y - 8}
              textAnchor="middle"
              fill="#E2E8F0"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {fmt(pt.val)}
            </text>
          </g>
        );
      })}

      {/* 第2パラメータ推移（継続確率%など） */}
      {secLinePath && secPoints && (
        <>
          {secPoints.length > 1 && (
            <path
              d={secLinePath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {secPoints.map((pt, idx) => (
            <g key={`sec-pt-${idx}`}>
              <circle cx={pt.x} cy={pt.y} r="3.5" fill="#38BDF8" />
              <text
                x={pt.x}
                y={pt.y + 14}
                textAnchor="middle"
                fill="#7DD3FC"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.val}%
              </text>
            </g>
          ))}
        </>
      )}
    </svg>
  );
};
