import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Menu, Printer } from "lucide-react";
import { AnalysisSkeleton } from "./components/AnalysisSkeleton";
import { ComparisonTableView } from "./components/ComparisonTableView";
import { DecisionCharts } from "./components/DecisionCharts";
import { DecisionComposer } from "./components/DecisionComposer";
import { DecisionSidebar } from "./components/DecisionSidebar";
import { ProsConsView } from "./components/ProsConsView";
import { SwotView } from "./components/SwotView";
import { VerdictView } from "./components/VerdictView";
import type {
  ComparisonCriterion,
  DecisionAnalysis,
  LensView,
  ProConPoint,
  SavedDecisionRecord,
} from "./types/decision";
import { getOptionColor } from "./utils/palette";
import { computeOptionScores, exportDecisionMarkdown } from "./utils/scoring";

const STORAGE_KEY = "the-tiebreaker-records-v1";

function loadSavedRecords(): SavedDecisionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function safeParseJsonResponse<T>(response: Response): Promise<T> {
  const rawText = await response.text();
  const trimmed = rawText.trim();
  if (trimmed.startsWith("<")) {
    throw new Error(
      "The server took too long or is restarting right now. Please wait a few seconds and try again."
    );
  }
  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error(
      response.ok
        ? "Received an unexpected response format from the server. Please try again."
        : `Request failed (${response.status}). Please try again.`
    );
  }
}

export default function App() {
  const [records, setRecords] = useState<SavedDecisionRecord[]>(() => loadSavedRecords());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const initial = loadSavedRecords();
    return initial.length > 0 ? initial[0].analysis.id : null;
  });
  const [activeLens, setActiveLens] = useState<LensView>("all");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [records]);

  const activeRecord = useMemo(
    () => records.find((r) => r.analysis.id === activeId) || null,
    [records, activeId]
  );

  const liveScores = useMemo(() => {
    if (!activeRecord) return [];
    return computeOptionScores(
      activeRecord.analysis,
      activeRecord.criteriaWeights,
      activeRecord.pinnedPointIds,
      activeRecord.dismissedPointIds
    );
  }, [activeRecord]);

  const sortedScores = useMemo(
    () => [...liveScores].sort((a, b) => b.netAdjustedScore - a.netAdjustedScore),
    [liveScores]
  );

  const updateActiveRecord = (
    updater: (current: SavedDecisionRecord) => SavedDecisionRecord
  ) => {
    if (!activeId) return;
    setRecords((prev) =>
      prev.map((rec) =>
        rec.analysis.id === activeId
          ? { ...updater(rec), updatedAt: new Date().toISOString() }
          : rec
      )
    );
  };

  const handleAnalyze = async (payload: {
    decision: string;
    options: string[];
    context: string;
    initialLens: LensView;
  }) => {
    setError(null);
    setActionError(null);
    setIsAnalyzing(true);
    setActiveLens(payload.initialLens);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: payload.decision,
          options: payload.options,
          context: payload.context,
        }),
      });
      const data = await safeParseJsonResponse<{ analysis?: DecisionAnalysis; error?: string }>(
        response
      );
      if (!response.ok || !data.analysis) {
        throw new Error(data.error || "Failed to analyze decision.");
      }

      const analysis = data.analysis as DecisionAnalysis;
      const defaultWeights: Record<string, number> = {};
      for (const crit of analysis.criteria) {
        defaultWeights[crit.id] = crit.defaultWeight;
      }

      const newRecord: SavedDecisionRecord = {
        analysis,
        criteriaWeights: defaultWeights,
        pinnedPointIds: [],
        dismissedPointIds: [],
        followUps: [],
        updatedAt: new Date().toISOString(),
      };

      setRecords((prev) => [newRecord, ...prev]);
      setActiveId(analysis.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRefine = async (instruction: string) => {
    if (!activeRecord) return;
    setActionError(null);
    setIsRefining(true);

    try {
      const response = await fetch("/api/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis: activeRecord.analysis,
          instruction,
        }),
      });
      const data = await safeParseJsonResponse<{ analysis?: DecisionAnalysis; error?: string }>(
        response
      );
      if (!response.ok || !data.analysis) {
        throw new Error(data.error || "Failed to refine decision.");
      }

      const updatedAnalysis = data.analysis as DecisionAnalysis;
      const updatedWeights: Record<string, number> = {};
      for (const crit of updatedAnalysis.criteria) {
        updatedWeights[crit.id] =
          activeRecord.criteriaWeights[crit.id] ?? crit.defaultWeight;
      }

      updateActiveRecord((curr) => ({
        ...curr,
        analysis: updatedAnalysis,
        criteriaWeights: updatedWeights,
      }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update decision.");
    } finally {
      setIsRefining(false);
    }
  };

  const handleAskFollowUp = async (question: string) => {
    if (!activeRecord) return;
    setActionError(null);
    setIsAskingFollowUp(true);

    try {
      const response = await fetch("/api/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis: activeRecord.analysis,
          question,
        }),
      });
      const data = await safeParseJsonResponse<{
        answer?: string;
        keyTakeaway?: string;
        error?: string;
      }>(response);
      if (!response.ok || !data.answer) {
        throw new Error(data.error || "Failed to answer follow-up.");
      }

      const answerText = data.answer;
      const takeawayText = data.keyTakeaway || "";

      updateActiveRecord((curr) => ({
        ...curr,
        followUps: [
          {
            id: `fu-${Date.now()}`,
            question,
            answer: answerText,
            keyTakeaway: takeawayText,
            createdAt: new Date().toISOString(),
          },
          ...curr.followUps,
        ],
      }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not answer follow-up.");
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const handleTogglePin = (pointId: string) => {
    updateActiveRecord((curr) => {
      const exists = curr.pinnedPointIds.includes(pointId);
      return {
        ...curr,
        pinnedPointIds: exists
          ? curr.pinnedPointIds.filter((id) => id !== pointId)
          : [...curr.pinnedPointIds, pointId],
      };
    });
  };

  const handleToggleDismiss = (pointId: string) => {
    updateActiveRecord((curr) => {
      const exists = curr.dismissedPointIds.includes(pointId);
      return {
        ...curr,
        dismissedPointIds: exists
          ? curr.dismissedPointIds.filter((id) => id !== pointId)
          : [...curr.dismissedPointIds, pointId],
      };
    });
  };

  const handleAddCustomPoint = (
    optionId: string,
    kind: "pros" | "cons",
    point: Omit<ProConPoint, "id">
  ) => {
    const newPoint: ProConPoint = {
      ...point,
      id: `custom-${kind}-${Date.now()}`,
    };
    updateActiveRecord((curr) => ({
      ...curr,
      analysis: {
        ...curr.analysis,
        options: curr.analysis.options.map((opt) =>
          opt.id === optionId
            ? { ...opt, [kind]: [newPoint, ...opt[kind]] }
            : opt
        ),
      },
    }));
  };

  const handleWeightChange = (criterionId: string, weight: number) => {
    updateActiveRecord((curr) => ({
      ...curr,
      criteriaWeights: {
        ...curr.criteriaWeights,
        [criterionId]: weight,
      },
    }));
  };

  const handleResetWeights = () => {
    if (!activeRecord) return;
    const defaults: Record<string, number> = {};
    for (const crit of activeRecord.analysis.criteria) {
      defaults[crit.id] = crit.defaultWeight;
    }
    updateActiveRecord((curr) => ({
      ...curr,
      criteriaWeights: defaults,
    }));
  };

  const handleAddCriterion = (criterion: ComparisonCriterion) => {
    updateActiveRecord((curr) => ({
      ...curr,
      analysis: {
        ...curr.analysis,
        criteria: [...curr.analysis.criteria, criterion],
      },
      criteriaWeights: {
        ...curr.criteriaWeights,
        [criterion.id]: criterion.defaultWeight,
      },
    }));
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => {
      const remaining = prev.filter((r) => r.analysis.id !== id);
      if (activeId === id) {
        setActiveId(remaining.length > 0 ? remaining[0].analysis.id : null);
      }
      return remaining;
    });
  };

  const handleCopyMarkdown = async () => {
    if (!activeRecord) return;
    const md = exportDecisionMarkdown(activeRecord);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("Clipboard copy was blocked by your browser.");
    }
  };

  const topScore = sortedScores[0]?.netAdjustedScore ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-[65px] bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-md"
            aria-label="Open saved decisions"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveId(null);
              setError(null);
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            The Tiebreaker
          </button>
        </div>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {activeRecord && !isAnalyzing ? (
            <>
              {(
                [
                  { id: "all", label: "All Lenses" },
                  { id: "pros-cons", label: "Pros & Cons" },
                  { id: "comparison", label: "Comparison Table" },
                  { id: "swot", label: "SWOT Matrix" },
                  { id: "verdict", label: "Verdict" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLens(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    activeLens === item.id
                      ? "text-slate-900 border-blue-700"
                      : "border-transparent hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="py-1 text-slate-900 border-b-2 border-blue-700 whitespace-nowrap shrink-0"
              >
                Composer
              </button>
              <a
                href="#starter-dilemmas-heading"
                className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Examples
              </a>
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveId(records[0].analysis.id)}
                  className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Latest Decision
                </button>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveId(null);
              setError(null);
              setActionError(null);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            New Decision
          </button>
        </div>
      </header>

      <div className="flex-1 flex">
        <DecisionSidebar
          records={records}
          activeId={activeId}
          onSelect={(id) => {
            setActiveId(id);
            setError(null);
            setActionError(null);
          }}
          onNewDecision={() => {
            setActiveId(null);
            setError(null);
            setActionError(null);
          }}
          onDelete={handleDeleteRecord}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0">
          {isAnalyzing ? (
            <AnalysisSkeleton />
          ) : !activeRecord ? (
            <DecisionComposer
              onAnalyze={handleAnalyze}
              isLoading={isAnalyzing}
              error={error}
            />
          ) : (
            <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
              {/* Decision Header & Live Scoreboard */}
              <div className="border-b border-slate-200 pb-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                      <span>{activeRecord.analysis.decisionType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {activeRecord.analysis.options.length} options
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(activeRecord.analysis.createdAt).toLocaleDateString(
                          undefined,
                          { month: "short", day: "numeric", year: "numeric" }
                        )}
                      </span>
                    </div>

                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance leading-tight">
                      {activeRecord.analysis.decisionTitle}
                    </h1>

                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {activeRecord.analysis.originalPrompt}
                    </p>

                    {activeRecord.analysis.context && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Constraints: </span>
                        {activeRecord.analysis.context}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 no-print shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? "Copied summary" : "Copy summary"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>

                {/* Live Option Scoreboard */}
                <div
                  className={`grid gap-3 ${
                    sortedScores.length === 2
                      ? "grid-cols-1 sm:grid-cols-2"
                      : sortedScores.length === 3
                      ? "grid-cols-1 sm:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  }`}
                >
                  {sortedScores.map((score) => {
                    const isLeader = Math.abs(score.netAdjustedScore - topScore) < 0.01;
                    const optIdx = activeRecord.analysis.options.findIndex(
                      (o) => o.id === score.optionId
                    );
                    const color = getOptionColor(Math.max(0, optIdx));

                    return (
                      <div
                        key={score.optionId}
                        className={`rounded-xl border overflow-hidden transition-colors bg-white ${
                          isLeader ? color.borderClass : "border-slate-200"
                        }`}
                      >
                        <div className="h-1 w-full" style={{ backgroundColor: color.hex }} />
                        <div className="p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-xs shrink-0"
                                style={{ backgroundColor: color.hex }}
                                aria-hidden="true"
                              />
                              <span className="text-sm font-semibold text-slate-900 truncate">
                                {score.optionName}
                              </span>
                            </span>
                            {isLeader && (
                              <span
                                className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${color.textClass}`}
                              >
                                Leading
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                                {score.netAdjustedScore.toFixed(1)}
                              </span>
                              <span className="text-xs font-mono tabular-nums text-slate-400">
                                / 10
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {score.activeProsCount} pros · {score.activeConsCount} cons
                            </span>
                          </div>
                          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, score.netAdjustedScore * 10)}%`,
                                backgroundColor: color.hex,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Lens Switcher Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 no-print">
                  <div className="inline-flex p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                    {(
                      [
                        { id: "all", label: "All Lenses" },
                        { id: "pros-cons", label: "Pros & Cons" },
                        { id: "comparison", label: "Comparison Table" },
                        { id: "swot", label: "SWOT Analysis" },
                        { id: "verdict", label: "The Verdict" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveLens(tab.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          activeLens === tab.id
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

              {/* Active Lens Content */}
              <div className="space-y-12 pb-12">
                {(activeLens === "all" || activeLens === "verdict") && (
                  <VerdictView
                    analysis={activeRecord.analysis}
                    scores={liveScores}
                    followUps={activeRecord.followUps}
                    onRefine={handleRefine}
                    onAskFollowUp={handleAskFollowUp}
                    isRefining={isRefining}
                    isAskingFollowUp={isAskingFollowUp}
                    actionError={actionError}
                  />
                )}

                {(activeLens === "all" ||
                  activeLens === "comparison" ||
                  activeLens === "verdict") && (
                  <DecisionCharts
                    analysis={activeRecord.analysis}
                    criteriaWeights={activeRecord.criteriaWeights}
                    scores={liveScores}
                    pinnedPointIds={activeRecord.pinnedPointIds}
                    dismissedPointIds={activeRecord.dismissedPointIds}
                  />
                )}

                {(activeLens === "all" || activeLens === "comparison") && (
                  <ComparisonTableView
                    options={activeRecord.analysis.options}
                    criteria={activeRecord.analysis.criteria}
                    criteriaWeights={activeRecord.criteriaWeights}
                    scores={liveScores}
                    onWeightChange={handleWeightChange}
                    onResetWeights={handleResetWeights}
                    onAddCriterion={handleAddCriterion}
                  />
                )}

                {(activeLens === "all" || activeLens === "pros-cons") && (
                  <ProsConsView
                    options={activeRecord.analysis.options}
                    pinnedPointIds={activeRecord.pinnedPointIds}
                    dismissedPointIds={activeRecord.dismissedPointIds}
                    onTogglePin={handleTogglePin}
                    onToggleDismiss={handleToggleDismiss}
                    onAddCustomPoint={handleAddCustomPoint}
                  />
                )}

                {(activeLens === "all" || activeLens === "swot") && (
                  <SwotView options={activeRecord.analysis.options} />
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
