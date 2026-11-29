import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, CheckSquare, MessageSquare, RefreshCw, Square } from "lucide-react";
import type { DecisionAnalysis, FollowUpEntry } from "../types/decision";
import type { ComputedOptionScore } from "../utils/scoring";

interface VerdictViewProps {
  analysis: DecisionAnalysis;
  scores: ComputedOptionScore[];
  followUps: FollowUpEntry[];
  onRefine: (instruction: string) => Promise<void>;
  onAskFollowUp: (question: string) => Promise<void>;
  isRefining: boolean;
  isAskingFollowUp: boolean;
  actionError: string | null;
}

export function VerdictView({
  analysis,
  scores,
  followUps,
  onRefine,
  onAskFollowUp,
  isRefining,
  isAskingFollowUp,
  actionError,
}: VerdictViewProps) {
  const [checkedSpots, setCheckedSpots] = useState<Record<number, boolean>>({});
  const [refineInput, setRefineInput] = useState("");
  const [questionInput, setQuestionInput] = useState("");

  const sortedScores = [...scores].sort(
    (a, b) => b.netAdjustedScore - a.netAdjustedScore
  );
  const liveLeader = sortedScores[0];
  const liveRunnerUp = sortedScores[1];
  const leaderDiffersFromBaseline =
    liveLeader && liveLeader.optionId !== analysis.verdict.recommendedOptionId;

  const toggleSpot = (idx: number) => {
    setCheckedSpots((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleRefineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!refineInput.trim() || isRefining) return;
    const text = refineInput.trim();
    setRefineInput("");
    await onRefine(text);
  };

  const handleFollowUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || isAskingFollowUp) return;
    const q = questionInput.trim();
    setQuestionInput("");
    await onAskFollowUp(q);
  };

  return (
    <section aria-labelledby="verdict-heading" className="space-y-6">
      <div>
        <h2 id="verdict-heading" className="font-display text-xl font-semibold text-slate-900">
          Tiebreaker Verdict &amp; Stress Test
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Synthesized recommendation combining weighted matrix scores, long-horizon impact, and pre-commitment checks.
        </p>
      </div>

      {/* Primary Verdict Summary */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
            <span className="font-semibold text-blue-700">
              {leaderDiffersFromBaseline
                ? "Your Weighted Priorities Leader"
                : "Recommended Choice"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {liveLeader ? liveLeader.optionName : analysis.verdict.recommendedOptionName}
            </span>
            {liveLeader && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {liveLeader.netAdjustedScore.toFixed(1)} / 10.0 net score
                </span>
              </>
            )}
          </div>

          <h3 className="font-display text-2xl font-semibold text-slate-900 leading-snug text-balance">
            {leaderDiffersFromBaseline && liveLeader
              ? `With your adjusted weights, ${liveLeader.optionName} pulls ahead${
                  liveRunnerUp
                    ? ` (${liveLeader.netAdjustedScore.toFixed(1)} vs. ${liveRunnerUp.netAdjustedScore.toFixed(1)})`
                    : ""
                }.`
              : analysis.verdict.headline}
          </h3>

          {leaderDiffersFromBaseline && (
            <p className="mt-2 text-xs text-slate-500">
              Baseline AI recommendation before your weight adjustments:{" "}
              <span className="font-medium text-slate-700">
                {analysis.verdict.recommendedOptionName}
              </span>
              .
            </p>
          )}

          <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
            {analysis.verdict.rationale}
          </p>

          <p className="mt-4 text-sm text-slate-600 leading-relaxed pt-4 border-t border-slate-100">
            <span className="font-semibold text-slate-900">When the runner-up wins: </span>
            {analysis.verdict.runnerUpNote}
          </p>
        </div>

        {/* 10-10-10 Horizon */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-slate-50/50">
          <div className="p-6">
            <p className="text-xs font-semibold text-slate-500 font-mono tabular-nums">
              In 10 Days
            </p>
            <p className="mt-2 text-sm text-slate-800 leading-relaxed">
              {analysis.verdict.tenTenTen.tenDays}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold text-slate-500 font-mono tabular-nums">
              In 10 Months
            </p>
            <p className="mt-2 text-sm text-slate-800 leading-relaxed">
              {analysis.verdict.tenTenTen.tenMonths}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold text-slate-500 font-mono tabular-nums">
              In 10 Years
            </p>
            <p className="mt-2 text-sm text-slate-800 leading-relaxed">
              {analysis.verdict.tenTenTen.tenYears}
            </p>
          </div>
        </div>
      </div>

      {/* Gut Check & Pre-Commitment Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              The Tiebreaker Gut Check
            </h3>
            <p className="mt-3 text-base font-display font-medium text-slate-900 leading-relaxed">
              “{analysis.verdict.gutCheckQuestion}”
            </p>
          </div>
          <p className="mt-4 text-xs text-slate-500 leading-relaxed pt-4 border-t border-slate-100">
            Notice your immediate emotional reaction when imagining committing to the leading option today. If relief outweighs dread, you have your answer.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Verify Before Committing
          </h3>
          <ul className="space-y-2.5">
            {analysis.verdict.blindSpots.map((spot, idx) => {
              const checked = !!checkedSpots[idx];
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleSpot(idx)}
                    className="w-full text-left flex items-start gap-2.5 py-1 group"
                  >
                    <span className="mt-0.5 text-slate-400 group-hover:text-blue-700 shrink-0">
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-blue-700" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </span>
                    <span
                      className={`text-sm leading-snug ${
                        checked ? "line-through text-slate-400" : "text-slate-700"
                      }`}
                    >
                      {spot}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg" role="alert">
          {actionError}
        </div>
      )}

      {/* Stress Test & Follow-Up Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
        {/* Refine Matrix */}
        <form
          onSubmit={handleRefineSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <RefreshCw className="w-4 h-4 text-blue-700" />
            <span>Stress-Test or Update Matrix</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Change an assumption, add a new option, or test a “what-if” scenario to regenerate the entire analysis.
          </p>
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={refineInput}
              onChange={(e) => setRefineInput(e.target.value)}
              placeholder='e.g., "Add a hybrid option" or "Assume 20% lower budget"'
              className="flex-1 min-w-0 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={isRefining || !refineInput.trim()}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isRefining ? "Updating..." : "Update"}
            </button>
          </div>
        </form>

        {/* Quick Follow-Up Q&A */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <MessageSquare className="w-4 h-4 text-blue-700" />
            <span>Ask a Follow-Up Question</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Probe a specific trade-off, ask for negotiation angles, or explore a hidden risk without altering your table scores.
          </p>
          <form onSubmit={handleFollowUpSubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="e.g., What is the biggest irreversible risk here?"
              className="flex-1 min-w-0 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={isAskingFollowUp || !questionInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>{isAskingFollowUp ? "Thinking..." : "Ask"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {followUps.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-4 max-h-72 overflow-y-auto">
              {followUps.map((entry) => (
                <div key={entry.id} className="space-y-1.5 text-sm">
                  <p className="font-semibold text-slate-900">{entry.question}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{entry.answer}</p>
                  <p className="text-xs text-blue-800 font-medium">
                    Takeaway: {entry.keyTakeaway}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
