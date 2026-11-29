import { useState } from "react";
import { AlertTriangle, Compass, ShieldAlert, TrendingUp } from "lucide-react";
import type { OptionAnalysis } from "../types/decision";

interface SwotViewProps {
  options: OptionAnalysis[];
}

export function SwotView({ options }: SwotViewProps) {
  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    options[0]?.id || ""
  );
  const [layoutMode, setLayoutMode] = useState<"single" | "compare">("single");

  const activeOption =
    options.find((o) => o.id === selectedOptionId) || options[0];

  if (!activeOption) return null;

  return (
    <section aria-labelledby="swot-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="swot-heading" className="font-display text-xl font-semibold text-slate-900">
            SWOT Strategic Matrix
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Inspect internal advantages and exposures alongside external tailwinds and risks, with concrete mitigations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {layoutMode === "single" && options.length > 1 && (
            <div className="inline-flex p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto">
              {options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedOptionId(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    opt.id === activeOption.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.name}
                </button>
              ))}
            </div>
          )}

          {options.length > 1 && (
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLayoutMode("single")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  layoutMode === "single"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                2×2 Matrix
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("compare")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  layoutMode === "compare"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Compare All
              </button>
            </div>
          )}
        </div>
      </div>

      {layoutMode === "single" ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {activeOption.name}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">{activeOption.tagline}</p>
            </div>
            <span className="text-xs text-slate-500">
              Internal factors (top) · External factors (bottom)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {/* Strengths */}
            <div className="p-6 bg-emerald-50/55 border-b border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  <h4 className="text-sm font-semibold text-emerald-900">
                    Strengths
                  </h4>
                </div>
                <span className="text-xs text-emerald-800/80">Internal · Positive</span>
              </div>
              <ul className="space-y-3.5">
                {activeOption.swot.strengths.map((item, idx) => (
                  <li key={idx} className="space-y-1">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {item.point}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="p-6 bg-amber-50/55 border-b border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <h4 className="text-sm font-semibold text-amber-900">
                    Weaknesses
                  </h4>
                </div>
                <span className="text-xs text-amber-800/80">Internal · Exposure</span>
              </div>
              <ul className="space-y-4">
                {activeOption.swot.weaknesses.map((item, idx) => (
                  <li key={idx} className="space-y-1">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {item.point}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                    <p className="text-xs text-slate-700 pt-0.5">
                      <span className="font-semibold text-amber-900">Mitigation: </span>
                      {item.mitigation}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Opportunities */}
            <div className="p-6 bg-blue-50/55 border-b md:border-b-0 border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-blue-700" />
                  <h4 className="text-sm font-semibold text-blue-900">
                    Opportunities
                  </h4>
                </div>
                <span className="text-xs text-blue-800/80">External · Tailwind</span>
              </div>
              <ul className="space-y-3.5">
                {activeOption.swot.opportunities.map((item, idx) => (
                  <li key={idx} className="space-y-1">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {item.point}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Threats */}
            <div className="p-6 bg-rose-50/55">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-700" />
                  <h4 className="text-sm font-semibold text-red-900">
                    Threats
                  </h4>
                </div>
                <span className="text-xs text-red-800/80">External · Risk</span>
              </div>
              <ul className="space-y-4">
                {activeOption.swot.threats.map((item, idx) => (
                  <li key={idx} className="space-y-1">
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      {item.point}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                    <p className="text-xs text-slate-700 pt-0.5">
                      <span className="font-semibold text-red-900">Mitigation: </span>
                      {item.mitigation}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {(
            [
              { key: "strengths", label: "Strengths — Internal Advantage", color: "text-emerald-900" },
              { key: "weaknesses", label: "Weaknesses — Internal Exposure", color: "text-amber-900" },
              { key: "opportunities", label: "Opportunities — External Tailwind", color: "text-blue-900" },
              { key: "threats", label: "Threats — External Risk", color: "text-red-900" },
            ] as const
          ).map((quad) => (
            <div key={quad.key} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/80">
                <h3 className={`text-sm font-semibold ${quad.color}`}>{quad.label}</h3>
              </div>
              <div
                className={`grid divide-y md:divide-y-0 md:divide-x divide-slate-200 ${
                  options.length === 2
                    ? "grid-cols-1 md:grid-cols-2"
                    : options.length === 3
                    ? "grid-cols-1 md:grid-cols-3"
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
                }`}
              >
                {options.map((opt) => {
                  const items = opt.swot[quad.key];
                  return (
                    <div key={opt.id} className="p-5 space-y-3">
                      <div className="text-xs font-semibold text-slate-500">
                        {opt.name}
                      </div>
                      <ul className="space-y-3">
                        {items.map((item, i) => (
                          <li key={i} className="space-y-1">
                            <p className="text-sm font-medium text-slate-900 leading-snug">
                              {item.point}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.detail}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
