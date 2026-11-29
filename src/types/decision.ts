export type ImpactLevel = 'high' | 'medium' | 'low';

export type LensView = 'all' | 'pros-cons' | 'comparison' | 'swot' | 'verdict';

export interface ProConPoint {
  id: string;
  text: string;
  category: string;
  impact: ImpactLevel;
  explanation: string;
}

export interface SwotPoint {
  point: string;
  detail: string;
}

export interface SwotMitigationPoint {
  point: string;
  detail: string;
  mitigation: string;
}

export interface OptionSwot {
  strengths: SwotPoint[];
  weaknesses: SwotMitigationPoint[];
  opportunities: SwotPoint[];
  threats: SwotMitigationPoint[];
}

export interface OptionAnalysis {
  id: string;
  name: string;
  tagline: string;
  bestFor: string;
  pros: ProConPoint[];
  cons: ProConPoint[];
  swot: OptionSwot;
}

export interface ComparisonCell {
  optionId: string;
  score: number;
  summary: string;
  detail: string;
}

export interface ComparisonCriterion {
  id: string;
  name: string;
  description: string;
  defaultWeight: number;
  cells: ComparisonCell[];
}

export interface TenTenTen {
  tenDays: string;
  tenMonths: string;
  tenYears: string;
}

export interface TiebreakerVerdict {
  recommendedOptionId: string;
  recommendedOptionName: string;
  headline: string;
  rationale: string;
  runnerUpNote: string;
  tenTenTen: TenTenTen;
  gutCheckQuestion: string;
  blindSpots: string[];
}

export interface DecisionAnalysis {
  id: string;
  createdAt: string;
  decisionTitle: string;
  originalPrompt: string;
  context: string;
  decisionType: string;
  options: OptionAnalysis[];
  criteria: ComparisonCriterion[];
  verdict: TiebreakerVerdict;
}

export interface SavedDecisionRecord {
  analysis: DecisionAnalysis;
  criteriaWeights: Record<string, number>;
  pinnedPointIds: string[];
  dismissedPointIds: string[];
  followUps: FollowUpEntry[];
  updatedAt: string;
}

export interface FollowUpEntry {
  id: string;
  question: string;
  answer: string;
  keyTakeaway: string;
  createdAt: string;
}

export interface AnalyzeRequest {
  decision: string;
  options?: string[];
  context?: string;
}
