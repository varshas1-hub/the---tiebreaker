import type { DecisionAnalysis, SavedDecisionRecord } from "../types/decision";

export interface ComputedOptionScore {
  optionId: string;
  optionName: string;
  weightedCriteriaScore: number; // 0 to 10
  prioritizedProsCount: number;
  prioritizedConsCount: number;
  activeProsCount: number;
  activeConsCount: number;
  netAdjustedScore: number; // criteria score + small tiebreak delta from pinned pros/cons
}

export function computeOptionScores(
  analysis: DecisionAnalysis,
  criteriaWeights: Record<string, number>,
  pinnedPointIds: string[],
  dismissedPointIds: string[]
): ComputedOptionScore[] {
  const pinnedSet = new Set(pinnedPointIds);
  const dismissedSet = new Set(dismissedPointIds);

  let totalWeight = 0;
  for (const crit of analysis.criteria) {
    const w = criteriaWeights[crit.id] ?? crit.defaultWeight;
    totalWeight += Math.max(0, w);
  }

  return analysis.options.map((opt) => {
    let weightedSum = 0;
    for (const crit of analysis.criteria) {
      const w = Math.max(0, criteriaWeights[crit.id] ?? crit.defaultWeight);
      const cell = crit.cells.find((c) => c.optionId === opt.id);
      const score = cell ? cell.score : 5;
      weightedSum += score * w;
    }

    const weightedCriteriaScore = totalWeight > 0 ? weightedSum / totalWeight : 5;

    const activePros = opt.pros.filter((p) => !dismissedSet.has(p.id));
    const activeCons = opt.cons.filter((c) => !dismissedSet.has(c.id));
    const prioritizedProsCount = activePros.filter((p) => pinnedSet.has(p.id)).length;
    const prioritizedConsCount = activeCons.filter((c) => pinnedSet.has(c.id)).length;

    const tiebreakDelta = (prioritizedProsCount - prioritizedConsCount) * 0.25;
    const netAdjustedScore = Math.max(0, Math.min(10, weightedCriteriaScore + tiebreakDelta));

    return {
      optionId: opt.id,
      optionName: opt.name,
      weightedCriteriaScore,
      prioritizedProsCount,
      prioritizedConsCount,
      activeProsCount: activePros.length,
      activeConsCount: activeCons.length,
      netAdjustedScore,
    };
  });
}

export function exportDecisionMarkdown(record: SavedDecisionRecord): string {
  const { analysis, criteriaWeights, pinnedPointIds, dismissedPointIds } = record;
  const scores = computeOptionScores(analysis, criteriaWeights, pinnedPointIds, dismissedPointIds);
  const sorted = [...scores].sort((a, b) => b.netAdjustedScore - a.netAdjustedScore);
  const leader = sorted[0];

  const lines: string[] = [
    `# ${analysis.decisionTitle}`,
    `Category: ${analysis.decisionType} · Created: ${new Date(analysis.createdAt).toLocaleDateString()}`,
    ``,
    `## Original Question`,
    analysis.originalPrompt,
    analysis.context ? `Context: ${analysis.context}` : ``,
    ``,
    `## Weighted Summary`,
    ...sorted.map(
      (s, i) =>
        `${i + 1}. **${s.optionName}** — Weighted Score: ${s.weightedCriteriaScore.toFixed(1)}/10 (Net Adjusted: ${s.netAdjustedScore.toFixed(1)}/10)`
    ),
    ``,
    `Current Leader: **${leader?.optionName || analysis.verdict.recommendedOptionName}**`,
    ``,
    `## Comparison Table`,
    `| Criterion | Weight | ${analysis.options.map((o) => o.name).join(" | ")} |`,
    `| --- | --- | ${analysis.options.map(() => "---").join(" | ")} |`,
    ...analysis.criteria.map((c) => {
      const w = criteriaWeights[c.id] ?? c.defaultWeight;
      const cells = analysis.options.map((o) => {
        const cell = c.cells.find((x) => x.optionId === o.id);
        return cell ? `${cell.score}/10 (${cell.summary})` : "5/10";
      });
      return `| ${c.name} | ${w}/5 | ${cells.join(" | ")} |`;
    }),
    ``,
    `## Pros & Cons`,
    ...analysis.options.flatMap((opt) => [
      `### ${opt.name}`,
      `*${opt.tagline}*`,
      `**Pros:**`,
      ...opt.pros.map((p) => `- [${p.impact.toUpperCase()} · ${p.category}] ${p.text} — ${p.explanation}`),
      `**Cons:**`,
      ...opt.cons.map((c) => `- [${c.impact.toUpperCase()} · ${c.category}] ${c.text} — ${c.explanation}`),
      ``,
    ]),
    `## SWOT Analysis`,
    ...analysis.options.flatMap((opt) => [
      `### ${opt.name}`,
      `- **Strengths:** ${opt.swot.strengths.map((s) => s.point).join("; ")}`,
      `- **Weaknesses:** ${opt.swot.weaknesses.map((w) => w.point).join("; ")}`,
      `- **Opportunities:** ${opt.swot.opportunities.map((o) => o.point).join("; ")}`,
      `- **Threats:** ${opt.swot.threats.map((t) => t.point).join("; ")}`,
      ``,
    ]),
    `## Tiebreaker Verdict`,
    `**${analysis.verdict.headline}**`,
    analysis.verdict.rationale,
    ``,
    `- **10 Days:** ${analysis.verdict.tenTenTen.tenDays}`,
    `- **10 Months:** ${analysis.verdict.tenTenTen.tenMonths}`,
    `- **10 Years:** ${analysis.verdict.tenTenTen.tenYears}`,
    ``,
    `**Gut-Check Question:** ${analysis.verdict.gutCheckQuestion}`,
  ];

  return lines.filter((l) => l !== undefined).join("\n");
}
