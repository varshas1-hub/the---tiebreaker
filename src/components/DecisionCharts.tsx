import { useState } from "react";
import type { ComparisonCriterion, DecisionAnalysis } from "../types/decision";
import type { ComputedOptionScore } from "../utils/scoring";
import { getOptionColor } from "../utils/palette";

interface DecisionChartsProps {
  analysis: DecisionAnalysis;
  criteriaWeights: Record<string, number>;
  scores: ComputedOptionScore[];
  pinnedPointIds: string[];
  dismissedPointIds: string[];
}

const CRITERION_SEGMENT_COLORS = [
  "#1D4ED8",
  "#0F766E",
  "#D97706",
  "#6D28D9",
  "#0284C7",
  "#059669",
  "#DC2626",
  "#4F46E5",
];

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function truncateLabel(text: string, maxLen = 16): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function DecisionCharts({
  analysis,
  criteriaWeights,
  scores,
  pinnedPointIds,
  dismissedPointIds,
}: DecisionChartsProps) {
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [hoveredCriterionId, setHoveredCriterionId] = useState<string | null>(null);

  const options = analysis.options;
  const criteria: ComparisonCriterion[] = analysis.criteria;

  // Radar Chart Geometry
  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 108;
  const ringLevels = [2, 4, 6, 8, 10];
  const axisCount = Math.max(3, criteria.length);

  const getAxisAngle = (index: number) =>
    -Math.PI / 2 + (index * 2 * Math.PI) / axisCount;

  const hoveredCriterion = criteria.find((c) => c.id === hoveredCriterionId) || null;

  // Weighted Criteria Contribution Calculations
  const totalWeight = criteria.reduce(
    (sum, c) => sum + Math.max(0, criteriaWeights[c.id] ?? c.defaultWeight),
    0
  );

  // Pros vs Cons weighted impact balance per option
  const pinnedSet = new Set(pinnedPointIds);
  const dismissedSet = new Set(dismissedPointIds);
  const impactPoints = (impact: "high" | "medium" | "low", isPinned: boolean) => {
    const base = impact === "high" ? 3 : impact === "medium" ? 2 : 1;
    return isPinned ? base * 1.5 : base;
  };

  const balanceData = options.map((opt, idx) => {
    const proPower = opt.pros
      .filter((p) => !dismissedSet.has(p.id))
      .reduce((acc, p) => acc + impactPoints(p.impact, pinnedSet.has(p.id)), 0);
    const conPower = opt.cons
      .filter((c) => !dismissedSet.has(c.id))
      .reduce((acc, c) => acc + impactPoints(c.impact, pinnedSet.has(c.id)), 0);
    return {
      optionId: opt.id,
      optionName: opt.name,
      color: getOptionColor(idx),
      proPower,
      conPower,
      net: proPower - conPower,
    };
  });
  const maxBalanceSide = Math.max(
    1,
    ...balanceData.flatMap((d) => [d.proPower, d.conPower])
  );

  return (
    <section aria-labelledby="visual-graphs-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="visual-graphs-heading" className="font-display text-xl font-semibold text-slate-900">
            Visual Trade-Off Graphs
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Compare option profiles across every criterion and inspect live weighted score contributions.
          </p>
        </div>

        {/* Option Legend */}
        <div className="flex flex-wrap items-center gap-4">
          {options.map((opt, idx) => {
            const color = getOptionColor(idx);
            const isActive = hoveredOptionId === null || hoveredOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onMouseEnter={() => setHoveredOptionId(opt.id)}
                onMouseLeave={() => setHoveredOptionId(null)}
                onClick={() =>
                  setHoveredOptionId((prev) => (prev === opt.id ? null : opt.id))
                }
                className={`inline-flex items-center gap-2 text-xs font-medium transition-opacity whitespace-nowrap ${
                  isActive ? "opacity-100 text-slate-900" : "opacity-45 text-slate-500"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: color.hex }}
                  aria-hidden="true"
                />
                <span>{opt.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Radar Profile Chart */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Criteria Profile Radar
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hover a criterion label to inspect exact scores (1–10 scale)
              </p>
            </div>
            {hoveredCriterion && (
              <div className="text-right text-xs">
                <p className="font-semibold text-slate-900">{hoveredCriterion.name}</p>
                <p className="font-mono tabular-nums text-slate-600">
                  Weight {criteriaWeights[hoveredCriterion.id] ?? hoveredCriterion.defaultWeight}/5
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-col items-center">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full max-w-[340px] h-auto overflow-visible"
              role="img"
              aria-label="Radar chart comparing option scores across decision criteria"
            >
              {/* Concentric rings */}
              {ringLevels.map((lvl) => {
                const r = (lvl / 10) * maxRadius;
                const pts = criteria
                  .map((_, i) => {
                    const p = polarToCartesian(cx, cy, r, getAxisAngle(i));
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(" ");
                return (
                  <polygon
                    key={lvl}
                    points={pts}
                    fill="none"
                    stroke={lvl === 10 ? "#CBD5E1" : "#E2E8F0"}
                    strokeWidth={lvl === 10 ? 1.25 : 1}
                    strokeDasharray={lvl === 10 ? undefined : "3 3"}
                  />
                );
              })}

              {/* Ring numeric labels along top axis */}
              {[4, 8, 10].map((lvl) => (
                <text
                  key={`lbl-${lvl}`}
                  x={cx + 4}
                  y={cy - (lvl / 10) * maxRadius + 3}
                  fontSize="9"
                  fill="#94A3B8"
                  className="font-mono tabular-nums"
                >
                  {lvl}
                </text>
              ))}

              {/* Spokes and labels */}
              {criteria.map((crit, i) => {
                const angle = getAxisAngle(i);
                const edge = polarToCartesian(cx, cy, maxRadius, angle);
                const labelPos = polarToCartesian(cx, cy, maxRadius + 22, angle);
                const isHovered = hoveredCriterionId === crit.id;
                const textAnchor =
                  Math.abs(Math.cos(angle)) < 0.25
                    ? "middle"
                    : Math.cos(angle) > 0
                    ? "start"
                    : "end";

                return (
                  <g
                    key={crit.id}
                    onMouseEnter={() => setHoveredCriterionId(crit.id)}
                    onMouseLeave={() => setHoveredCriterionId(null)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={cx}
                      y1={cy}
                      x2={edge.x}
                      y2={edge.y}
                      stroke={isHovered ? "#1D4ED8" : "#E2E8F0"}
                      strokeWidth={isHovered ? 1.75 : 1}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 3}
                      textAnchor={textAnchor}
                      fontSize="11"
                      fontWeight={isHovered ? 600 : 500}
                      fill={isHovered ? "#0F172A" : "#475569"}
                    >
                      {truncateLabel(crit.name, 16)}
                    </text>
                  </g>
                );
              })}

              {/* Option Polygons */}
              {options.map((opt, optIdx) => {
                const color = getOptionColor(optIdx);
                const isHighlighted =
                  hoveredOptionId === null || hoveredOptionId === opt.id;
                const pts = criteria.map((crit, i) => {
                  const cell = crit.cells.find((c) => c.optionId === opt.id);
                  const score = cell ? cell.score : 5;
                  const r = (score / 10) * maxRadius;
                  return polarToCartesian(cx, cy, r, getAxisAngle(i));
                });
                const pointsStr = pts
                  .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                  .join(" ");

                return (
                  <g
                    key={opt.id}
                    onMouseEnter={() => setHoveredOptionId(opt.id)}
                    onMouseLeave={() => setHoveredOptionId(null)}
                    style={{
                      opacity: isHighlighted ? 1 : 0.18,
                      transition: "opacity 150ms ease",
                    }}
                  >
                    <polygon
                      points={pointsStr}
                      fill={color.hex}
                      fillOpacity={hoveredOptionId === opt.id ? 0.24 : 0.14}
                      stroke={color.hex}
                      strokeWidth={hoveredOptionId === opt.id ? 2.5 : 2}
                    />
                    {pts.map((p, i) => (
                      <circle
                        key={`${opt.id}-${i}`}
                        cx={p.x}
                        cy={p.y}
                        r={hoveredCriterionId === criteria[i]?.id ? 4.5 : 3}
                        fill="#FFFFFF"
                        stroke={color.hex}
                        strokeWidth={2}
                      />
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Criterion Hover Detail Bar */}
          <div className="mt-3 pt-3 border-t border-slate-100 min-h-[40px] flex flex-wrap items-center justify-between gap-2 text-xs">
            {hoveredCriterion ? (
              options.map((opt, idx) => {
                const cell = hoveredCriterion.cells.find((c) => c.optionId === opt.id);
                const color = getOptionColor(idx);
                return (
                  <div key={opt.id} className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className="text-slate-600">{opt.name}:</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {cell?.score ?? 5}/10
                    </span>
                  </div>
                );
              })
            ) : (
              <span className="text-slate-400">
                Tip: Hover any axis label or option legend to isolate scores.
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Weighted Contribution Breakdown + Pros vs Cons Impact */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* Weighted Contribution Stacked Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Weighted Score Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                How each criterion contributes to the overall 10-point weighted score
              </p>
            </div>

            <div className="space-y-4">
              {options.map((opt, optIdx) => {
                const scoreEntry = scores.find((s) => s.optionId === opt.id);
                const totalScore = scoreEntry?.weightedCriteriaScore ?? 0;
                const color = getOptionColor(optIdx);

                return (
                  <div key={opt.id} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span className="font-semibold text-slate-900 truncate">
                          {opt.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {totalScore.toFixed(1)} / 10.0
                      </span>
                    </div>

                    <div className="h-5 w-full bg-slate-100 rounded-md overflow-hidden flex">
                      {criteria.map((crit, cIdx) => {
                        const w = Math.max(
                          0,
                          criteriaWeights[crit.id] ?? crit.defaultWeight
                        );
                        if (totalWeight === 0 || w === 0) return null;
                        const cell = crit.cells.find((c) => c.optionId === opt.id);
                        const cellScore = cell ? cell.score : 5;
                        const contributionOutOfTen = (cellScore * w) / totalWeight;
                        const widthPct = (contributionOutOfTen / 10) * 100;
                        const segColor =
                          CRITERION_SEGMENT_COLORS[cIdx % CRITERION_SEGMENT_COLORS.length];

                        return (
                          <div
                            key={crit.id}
                            title={`${crit.name}: +${contributionOutOfTen.toFixed(2)} pts (${cellScore}/10 × weight ${w})`}
                            onMouseEnter={() => setHoveredCriterionId(crit.id)}
                            onMouseLeave={() => setHoveredCriterionId(null)}
                            className="h-full border-r border-white/60 last:border-r-0 transition-opacity cursor-pointer"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: segColor,
                              opacity:
                                hoveredCriterionId && hoveredCriterionId !== crit.id
                                  ? 0.35
                                  : 0.9,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Criteria segment key */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1.5">
              {criteria.map((crit, cIdx) => {
                const w = criteriaWeights[crit.id] ?? crit.defaultWeight;
                if (w === 0) return null;
                return (
                  <button
                    key={crit.id}
                    type="button"
                    onMouseEnter={() => setHoveredCriterionId(crit.id)}
                    onMouseLeave={() => setHoveredCriterionId(null)}
                    className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 hover:text-slate-900"
                  >
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{
                        backgroundColor:
                          CRITERION_SEGMENT_COLORS[cIdx % CRITERION_SEGMENT_COLORS.length],
                      }}
                    />
                    <span className="truncate max-w-[130px]">{crit.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pros vs Cons Impact Balance */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Pros vs. Cons Impact Balance
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Weighted by impact level (High = 3, Medium = 2, Low = 1, Starred = 1.5×)
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-emerald-600" />
                  Pros
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-rose-600" />
                  Cons
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {balanceData.map((row) => {
                const proPct = (row.proPower / maxBalanceSide) * 50;
                const conPct = (row.conPower / maxBalanceSide) * 50;
                return (
                  <div key={row.optionId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 truncate">
                        {row.optionName}
                      </span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          row.net > 0
                            ? "text-emerald-700"
                            : row.net < 0
                            ? "text-rose-700"
                            : "text-slate-600"
                        }`}
                      >
                        {row.net > 0 ? `+${row.net.toFixed(1)}` : row.net.toFixed(1)} net
                      </span>
                    </div>
                    <div className="relative h-3.5 bg-slate-100 rounded-md overflow-hidden flex items-center">
                      {/* Left half: Cons */}
                      <div className="w-1/2 h-full flex justify-end pr-px">
                        <div
                          className="h-full bg-rose-500 rounded-l-sm"
                          style={{ width: `${Math.min(100, conPct * 2)}%` }}
                          title={`Cons impact: ${row.conPower.toFixed(1)}`}
                        />
                      </div>
                      <div className="w-px h-full bg-slate-400 shrink-0 z-10" />
                      {/* Right half: Pros */}
                      <div className="w-1/2 h-full flex justify-start pl-px">
                        <div
                          className="h-full bg-emerald-600 rounded-r-sm"
                          style={{ width: `${Math.min(100, proPct * 2)}%` }}
                          title={`Pros impact: ${row.proPower.toFixed(1)}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
