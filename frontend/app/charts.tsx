'use client';

import { useState } from 'react';

export const SERIES = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
];

export type Slice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

export function DonutChart({
  slices,
  title,
  totalLabel,
  format = String,
}: {
  slices: Slice[];
  title: string;
  totalLabel: string;
  format?: (value: number) => string;
}) {
  const [active, setActive] = useState<string>();
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const gap = slices.filter((slice) => slice.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  const shown = slices.find((slice) => slice.key === active);
  return (
    <figure className="chart donut" aria-label={title}>
      <div className="donut-plot">
        <svg
          viewBox="0 0 200 200"
          role="img"
          aria-label={`${title}: ${slices.map((slice) => `${slice.label} ${slice.value}`).join(', ')}`}
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="var(--market-soft)"
            strokeWidth="26"
          />
          {total > 0 &&
            slices.map((slice) => {
              const length = (slice.value / total) * circumference;
              const dash = Math.max(0, length - gap);
              const element = slice.value > 0 && (
                <circle
                  key={slice.key}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={active === slice.key ? 32 : 26}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 100 100)"
                  className="donut-slice"
                  opacity={active && active !== slice.key ? 0.35 : 1}
                  onMouseEnter={() => setActive(slice.key)}
                  onMouseLeave={() => setActive(undefined)}
                />
              );
              offset += length;
              return element;
            })}
          <text x="100" y="96" textAnchor="middle" className="donut-value">
            {shown ? format(shown.value) : format(total)}
          </text>
          <text x="100" y="118" textAnchor="middle" className="donut-caption">
            {shown ? shown.label : totalLabel}
          </text>
        </svg>
      </div>
      <ul className="chart-legend">
        {slices.map((slice) => (
          <li
            key={slice.key}
            className={active === slice.key ? 'on' : undefined}
            onMouseEnter={() => setActive(slice.key)}
            onMouseLeave={() => setActive(undefined)}
          >
            <i style={{ background: slice.color }} aria-hidden />
            <span>{slice.label}</span>
            <strong>{format(slice.value)}</strong>
            <small>
              {total ? Math.round((slice.value / total) * 100) : 0}%
            </small>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export type Bar = {
  key: string;
  label: string;
  value: number;
  detail?: string;
};

function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step =
    [1, 2, 2.5, 5, 10].find((factor) => factor * power >= value / 1) ?? 10;
  return step * power;
}

export function ColumnChart({
  bars,
  title,
  format,
  color = 'var(--market-green)',
}: {
  bars: Bar[];
  title: string;
  format: (value: number) => string;
  color?: string;
}) {
  const [active, setActive] = useState<number>();
  const max = niceMax(Math.max(...bars.map((bar) => bar.value), 0));
  const ticks = [0, 0.5, 1].map((share) => share * max);
  const width = 640;
  const height = 240;
  const left = 64;
  const bottom = 28;
  const plotWidth = width - left - 8;
  const plotHeight = height - bottom - 12;
  const slot = plotWidth / Math.max(1, bars.length);
  const barWidth = Math.min(44, slot * 0.6);
  const hovered = active === undefined ? undefined : bars[active];
  return (
    <figure className="chart columns" aria-label={title}>
      <div className="columns-plot">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={title}
          preserveAspectRatio="xMidYMid meet"
        >
          {ticks.map((tick) => {
            const y = 12 + plotHeight - (tick / max) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={width - 8}
                  y1={y}
                  y2={y}
                  className="chart-gridline"
                />
                <text
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis"
                >
                  {format(tick)}
                </text>
              </g>
            );
          })}
          {bars.map((bar, index) => {
            const h = (bar.value / max) * plotHeight;
            const x = left + slot * index + (slot - barWidth) / 2;
            const y = 12 + plotHeight - h;
            const r = Math.min(4, h);
            return (
              <g
                key={bar.key}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(undefined)}
              >
                <rect
                  x={left + slot * index}
                  y={12}
                  width={slot}
                  height={plotHeight}
                  fill="transparent"
                />
                {h > 0 && (
                  <path
                    fill={color}
                    opacity={
                      active !== undefined && active !== index ? 0.45 : 1
                    }
                    d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barWidth - r} Q${x + barWidth},${y} ${x + barWidth},${y + r} V${y + h} Z`}
                  />
                )}
                <text
                  x={x + barWidth / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className="chart-axis"
                >
                  {bar.label}
                </text>
              </g>
            );
          })}
        </svg>
        {hovered && active !== undefined && (
          <div
            className="chart-tip"
            role="status"
            style={{
              left: `${((left + slot * active + slot / 2) / width) * 100}%`,
            }}
          >
            <small>{hovered.detail ?? hovered.label}</small>
            <strong>{format(hovered.value)}</strong>
          </div>
        )}
      </div>
      <table className="visually-hidden">
        <caption>{title}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <th>{bar.detail ?? bar.label}</th>
              <td>{format(bar.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function RankBars({
  rows,
  format,
  color = 'var(--market-green)',
}: {
  rows: { key: string; label: string; value: number }[];
  format: (value: number) => string;
  color?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ol className="rank-bars">
      {rows.map((row, index) => (
        <li key={row.key}>
          <span className="rank-index">{index + 1}</span>
          <div>
            <span className="rank-label">{row.label}</span>
            <i
              style={{
                width: `${(row.value / max) * 100}%`,
                background: color,
              }}
              aria-hidden
            />
          </div>
          <strong>{format(row.value)}</strong>
        </li>
      ))}
    </ol>
  );
}
