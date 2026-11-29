import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, BarChart3, CheckCircle2, Grid2x2, Plus, Scale, X } from "lucide-react";
import type { LensView } from "../types/decision";

interface StarterPrompt {
  title: string;
  category: string;
  accentClass: string;
  image: string;
  imageAlt: string;
  decision: string;
  options: string[];
  context: string;
}

const HERO_IMAGE = "/src/assets/images/hero_decision_desk_1795933582140.jpg";

const STARTER_PROMPTS: StarterPrompt[] = [
  {
    title: "Series A startup offer vs. Big Tech staff role",
    category: "Career",
    accentClass: "text-blue-700",
    image: "/src/assets/images/dilemma_career_crossroads_1795933582396.jpg",
    imageAlt: "Architectural illustration of two diverging glass walkways representing career choices",
    decision:
      "Should I leave my stable Big Tech senior engineering role to join a 25-person Series A AI startup as a founding engineer?",
    options: [
      "Join the Series A startup",
      "Stay at Big Tech and push for Staff",
      "Negotiate sabbatical or advisor path",
    ],
    context: "30% lower base salary at startup, 0.8% equity, 18 months runway, planning to buy a home in 2 years.",
  },
  {
    title: "Relocate to Austin, Denver, or Seattle",
    category: "Relocation",
    accentClass: "text-teal-700",
    image: "/src/assets/images/dilemma_city_relocation_1795933582907.jpg",
    imageAlt: "Architectural illustration of a sunlit walkable city neighborhood with distant mountains",
    decision: "Which city should I relocate to for the next 3-5 years for career growth and outdoor lifestyle?",
    options: ["Austin, TX", "Denver, CO", "Seattle, WA"],
    context: "Remote tech worker earning $165k, values outdoor access, walkable neighborhoods, and no state income tax preference.",
  },
  {
    title: "Buy a hybrid SUV vs. lease an EV",
    category: "Purchase",
    accentClass: "text-amber-700",
    image: "/src/assets/images/dilemma_ev_mobility_1795933583843.jpg",
    imageAlt: "Architectural illustration of a modern electric SUV charging at a sunlit concrete driveway",
    decision: "Should I buy a reliable hybrid SUV outright or lease a new electric SUV for my daily commute?",
    options: ["Buy Hybrid SUV ($38k)", "Lease New EV ($480/mo)"],
    context: "45-minute daily highway commute, apartment has Level 2 charging, plan to drive 14,000 miles/year.",
  },
];

interface DecisionComposerProps {
  onAnalyze: (payload: {
    decision: string;
    options: string[];
    context: string;
    initialLens: LensView;
  }) => void;
  isLoading: boolean;
  error: string | null;
}

export function DecisionComposer({ onAnalyze, isLoading, error }: DecisionComposerProps) {
  const [decision, setDecision] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [showOptions, setShowOptions] = useState(false);
  const [context, setContext] = useState("");
  const [initialLens, setInitialLens] = useState<LensView>("all");
  const [heroImgError, setHeroImgError] = useState(false);
  const [cardImgErrors, setCardImgErrors] = useState<Record<string, boolean>>({});

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddOption = () => {
    if (options.length < 4) {
      setOptions((prev) => [...prev, ""]);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
    } else {
      setOptions((prev) => prev.map((item, i) => (i === index ? "" : item)));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!decision.trim() || isLoading) return;
    const cleanOptions = showOptions ? options.map((o) => o.trim()).filter(Boolean) : [];
    onAnalyze({
      decision: decision.trim(),
      options: cleanOptions,
      context: context.trim(),
      initialLens,
    });
  };

  const handleUseStarter = (starter: StarterPrompt) => {
    setDecision(starter.decision);
    setOptions(starter.options);
    setShowOptions(true);
    setContext(starter.context);
    onAnalyze({
      decision: starter.decision,
      options: starter.options,
      context: starter.context,
      initialLens,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 lg:py-12 space-y-10">
      {/* 2-Column Editorial Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
            Structured Decision Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance leading-[1.15]">
            Weigh every angle. Break the tie with clarity.
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-xl">
            Describe a choice you are facing. The Tiebreaker builds a side-by-side pros and cons ledger, interactive visual trade-off graphs, a weighted comparison matrix, and a SWOT breakdown.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-200">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Pros &amp; Cons</p>
                <p className="text-xs text-slate-500 mt-0.5">Pin dealmakers &amp; risks</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <BarChart3 className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Radar &amp; Matrix</p>
                <p className="text-xs text-slate-500 mt-0.5">Live weighted scores</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Grid2x2 className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-900">SWOT &amp; Verdict</p>
                <p className="text-xs text-slate-500 mt-0.5">10-10-10 horizon check</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-56 sm:h-64 lg:h-full min-h-[240px] rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-50 via-slate-100 to-emerald-50">
            {!heroImgError ? (
              <img
                src={HERO_IMAGE}
                alt="Minimalist brass balance scale with analytical notebooks and blue and green glass prisms on a sunlit travertine desk"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <Scale className="w-10 h-10 text-blue-700 mb-2" />
                <p className="text-sm font-medium text-slate-700">The Tiebreaker Decision Desk</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-900/75 via-slate-900/30 to-transparent flex items-end p-4">
              <p className="text-xs font-medium text-white">
                Multi-lens analysis · Live weighting · 2×2 SWOT
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Decision Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
      >
        <div className="h-1 w-full bg-gradient-to-r from-blue-700 via-teal-600 to-amber-600" />
        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <label htmlFor="decision-prompt" className="block text-sm font-semibold text-slate-900 mb-2">
              What decision do you need to make?
            </label>
            <textarea
              id="decision-prompt"
              rows={3}
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              placeholder="e.g., Should I accept a job offer in another city, negotiate remote work, or stay in my current role?"
              className="w-full px-4 py-3 text-sm sm:text-base bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors resize-y"
              required
            />
          </div>

          <div className="border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-sm font-medium text-slate-800">
                  Options to compare
                </span>
                <span className="ml-2 text-xs text-slate-500">
                  Optional — leave off to let AI infer choices
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                {showOptions ? "Hide explicit options" : "+ Specify options manually"}
              </button>
            </div>

            {showOptions && (
              <div className="mt-4 space-y-2.5">
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-mono tabular-nums text-slate-400 text-right shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${idx + 1} (e.g., ${
                        idx === 0 ? "Take the offer" : idx === 1 ? "Stay put" : "Hybrid compromise"
                      })`}
                      className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(idx)}
                        className="p-2 text-slate-400 hover:text-slate-700 rounded-md"
                        aria-label={`Remove option ${idx + 1}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                {options.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="ml-8 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 py-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add another option (up to 4)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="decision-context" className="block text-sm font-medium text-slate-800 mb-1.5">
                Constraints or priorities <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="decision-context"
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g., Budget cap $50k, 2-year horizon, low risk tolerance"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-1.5">
                Starting view
              </span>
              <div className="inline-flex w-full p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: "all", label: "All Lenses" },
                    { id: "pros-cons", label: "Pros & Cons" },
                    { id: "comparison", label: "Table" },
                    { id: "swot", label: "SWOT" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInitialLens(tab.id)}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      initialLens === tab.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg" role="alert">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500">
              Generates Visual Graphs, Pros &amp; Cons, Comparison Table, SWOT Matrix, and Verdict together.
            </p>
            <button
              type="submit"
              disabled={isLoading || !decision.trim()}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{isLoading ? "Analyzing..." : "Analyze Decision"}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </form>

      {/* Illustrated Starter Dilemmas */}
      <section aria-labelledby="starter-dilemmas-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2 id="starter-dilemmas-heading" className="font-display text-lg font-semibold text-slate-900">
            Explore an Example Decision
          </h2>
          <span className="text-xs text-slate-500">Click any scenario to run a live analysis</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STARTER_PROMPTS.map((starter) => {
            const hasErr = !!cardImgErrors[starter.title];
            return (
              <button
                key={starter.title}
                type="button"
                disabled={isLoading}
                onClick={() => handleUseStarter(starter)}
                className="group text-left bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm rounded-2xl overflow-hidden transition-all disabled:opacity-50 flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-gradient-to-br from-slate-100 to-blue-50 overflow-hidden relative">
                  {!hasErr ? (
                    <img
                      src={starter.image}
                      alt={starter.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setCardImgErrors((prev) => ({ ...prev, [starter.title]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4">
                      <Scale className="w-8 h-8 text-slate-400" />
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span className={`font-semibold ${starter.accentClass}`}>
                        {starter.category}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{starter.options.length} options</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 leading-snug group-hover:text-blue-800 transition-colors">
                      {starter.title}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {starter.context}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                    <span>Run analysis</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
