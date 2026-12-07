export interface IndustryRef {
  id: string;
  name: string;
}

export interface TagRef {
  id: string;
  name: string;
}

export interface Competitor {
  id: string;
  name: string;
  website: string;
  location: string;
  description: string;
  industry: IndustryRef;
  services: TagRef[];
  technologies: TagRef[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CompetitorListResponse {
  data: Competitor[];
  meta: PaginationMeta;
}

export interface CatalogItem {
  id: string;
  name: string;
  count: number;
}

export interface MetaResponse {
  industries: CatalogItem[];
  services: CatalogItem[];
  technologies: CatalogItem[];
}

export interface DashboardStats {
  totals: {
    competitors: number;
    industries: number;
    services: number;
    technologies: number;
  };
  byIndustry: CatalogItem[];
  topServices: CatalogItem[];
  recentCompetitors: {
    id: string;
    name: string;
    website: string;
    industry: IndustryRef;
    createdAt: string;
  }[];
}

export interface CompetitorInput {
  name: string;
  website: string;
  industry: string;
  location: string;
  description: string;
  services: string[];
  technologies: string[];
}

export interface CompetitorQuery {
  search?: string;
  industry?: string;
  service?: string;
  technology?: string;
  sort?: 'name' | 'createdAt' | 'updatedAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ComparisonTag {
  id: string;
  name: string;
  competitorIds: string[];
  shared: boolean;
  uniqueTo: string | null;
}

export interface ComparisonIndustry {
  id: string;
  name: string;
  competitorIds: string[];
  shared: boolean;
}

export interface ComparisonResult {
  competitors: Competitor[];
  services: ComparisonTag[];
  technologies: ComparisonTag[];
  industries: ComparisonIndustry[];
  summary: {
    competitorCount: number;
    sharedServiceCount: number;
    uniqueServiceCount: number;
    sharedTechnologyCount: number;
    uniqueTechnologyCount: number;
    commonIndustries: ComparisonIndustry[];
  };
}

export interface ExtractedMetadata {
  name: string | null;
  website: string | null;
  industry: string | null;
  location: string | null;
  description: string | null;
  services: string[];
  technologies: string[];
  raw: {
    title: string | null;
    metaDescription: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogSiteName: string | null;
    jsonLd: Record<string, unknown>[];
    htmlLang: string | null;
    techHints: string[];
  };
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ResearchNote {
  id: string;
  title: string;
  description: string;
  category: string;
  confidence: string;
  verification: string;
  origin: string;
  tags: string[];
  competitorId: string;
  competitor: { id: string; name: string };
  evidence: ResearchEvidence[];
  attachments: ResearchAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface ResearchEvidence {
  id: string;
  sourceUrl: string;
  sourceTitle: string;
  sourceExcerpt: string | null;
  competitorId: string;
  noteId: string | null;
  collectedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchAttachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  noteId: string;
  createdAt: string;
}

export interface ResearchActivity {
  id: string;
  type: string;
  description: string;
  noteId: string | null;
  evidenceId: string | null;
  attachmentId: string | null;
  competitorId: string;
  metadata: unknown | null;
  createdAt: string;
}

export interface ResearchStats {
  totalNotes: number;
  totalEvidence: number;
  verifiedFindings: number;
  unverifiedFindings: number;
  recentActivity: {
    id: string;
    type: string;
    description: string;
    createdAt: string;
  }[];
}

export interface ResearchNoteListResponse {
  data: ResearchNote[];
  meta: PaginationMeta;
}

export interface ResearchEvidenceListResponse {
  data: ResearchEvidence[];
  meta: PaginationMeta;
}

export interface ResearchActivityListResponse {
  data: ResearchActivity[];
  meta: PaginationMeta;
}

export interface ResearchNoteInput {
  title: string;
  description: string;
  category: string;
  confidence: string;
  verification: string;
  origin: string;
  tags: string[];
  competitorId: string;
}

export interface ResearchNoteQuery {
  search?: string;
  category?: string;
  confidence?: string;
  verification?: string;
  origin?: string;
  competitorId?: string;
  tag?: string;
  sort?: 'createdAt' | 'updatedAt' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ResearchEvidenceInput {
  sourceUrl: string;
  sourceTitle: string;
  sourceExcerpt?: string;
  competitorId: string;
  noteId?: string;
}

export interface ResearchEvidenceQuery {
  competitorId?: string;
  noteId?: string;
  search?: string;
  sort?: 'collectedAt' | 'createdAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ResearchActivityQuery {
  competitorId?: string;
  noteId?: string;
  type?: string;
  sort?: 'createdAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/* ===== Market Trends ===== */

export interface MarketTrend {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  origin: string;
  confidence: string;
  verification: string;
  industryId: string;
  industry: { id: string; name: string };
  sourceUrl: string | null;
  sourceTitle: string | null;
  firstObserved: string;
  lastUpdated: string;
  competitors: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketTrendListResponse {
  data: MarketTrend[];
  meta: PaginationMeta;
}

export interface MarketTrendInput {
  title: string;
  description: string;
  category: string;
  status: string;
  origin: string;
  confidence: string;
  verification: string;
  industryId: string;
  sourceUrl?: string;
  sourceTitle?: string;
  competitorIds?: string[];
}

export interface MarketTrendQuery {
  search?: string;
  industryId?: string;
  status?: string;
  origin?: string;
  confidence?: string;
  sort?: 'title' | 'status' | 'createdAt' | 'updatedAt' | 'lastUpdated';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/* ===== Opportunities ===== */

export interface Opportunity {
  id: string;
  title: string;
  description: string;
  marketProblem: string;
  proposedOpportunity: string;
  industryId: string;
  industry: { id: string; name: string };
  status: string;
  confidence: string;
  score: number;
  scoreBreakdown: unknown | null;
  competitors: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityListResponse {
  data: Opportunity[];
  meta: PaginationMeta;
}

export interface OpportunityInput {
  title: string;
  description: string;
  marketProblem: string;
  proposedOpportunity: string;
  industryId: string;
  status: string;
  confidence: string;
  competitorIds: string[];
}

export interface OpportunityQuery {
  search?: string;
  industryId?: string;
  status?: string;
  confidence?: string;
  competitorId?: string;
  sort?: 'title' | 'status' | 'score' | 'createdAt' | 'updatedAt';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/* ===== Opportunity Scoring ===== */

export interface ScoreDimensionInputs {
  marketDemand: number;
  competitiveIntensity: number;
  marketGap: number;
  growthPotential: number;
  evidenceConfidence: number;
}

export interface ScoreWeights {
  marketDemand: number;
  competitiveIntensity: number;
  marketGap: number;
  growthPotential: number;
  evidenceConfidence: number;
}

export interface ScoreBreakdownDetail extends ScoreDimensionInputs {
  weights: ScoreWeights;
  overallScore: number;
  potential: string;
  explanation: string;
}

export interface ScoreCalculationResult {
  id: string;
  opportunityId: string;
  overallScore: number;
  potential: string;
  breakdown: ScoreBreakdownDetail;
  calculatedAt: string;
}

export type ScoreHistoryEntry = ScoreCalculationResult;

export interface CalculateScoreInput {
  opportunityId: string;
  marketDemand?: number;
  competitiveIntensity?: number;
  marketGap?: number;
  growthPotential?: number;
  evidenceConfidence?: number;
  weights?: ScoreWeights;
}

export interface UpdateScoreInputsInput {
  marketDemand?: number;
  competitiveIntensity?: number;
  marketGap?: number;
  growthPotential?: number;
  evidenceConfidence?: number;
  weights?: ScoreWeights;
}

/* ===== Market Intelligence Dashboard ===== */

export interface MarketIntelligenceDashboardStats {
  totalTrends: number;
  emergingTrends: number;
  growingTrends: number;
  stableTrends: number;
  decliningTrends: number;
  totalOpportunities: number;
  highPotentialOpportunities: number;
  mediumPotentialOpportunities: number;
  lowPotentialOpportunities: number;
  opportunitiesUnderEvaluation: number;
  mostActiveIndustries: { industry: string; competitorCount: number }[];
  popularTechnologies: { name: string; count: number }[];
  competitiveGaps: { industry: string; gapCount: number }[];
}

export interface TrendDistribution {
  status: string;
  count: number;
}

export interface OpportunityScoreDistribution {
  range: string;
  count: number;
}

export interface RecentActivity {
  id: string;
  type: 'trend' | 'opportunity';
  title: string;
  status: string;
  updatedAt: string;
}

export interface TopOpportunity {
  id: string;
  title: string;
  score: number;
  potential: string;
  industry: string;
}

export interface RecentlyUpdatedTrend {
  id: string;
  title: string;
  status: string;
  industry: string;
  updatedAt: string;
}

/* ===== Category Intelligence ===== */

export interface IndustrySummary {
  industryId: string;
  industry: string;
  competitorCount: number;
  topServices: { name: string; count: number }[];
  topTechnologies: { name: string; count: number }[];
}

export interface CompetitiveGap {
  industry: string;
  sharedCapabilities: string[];
  uniqueCapabilities: { competitor: string; capabilities: string[] }[];
  gapOpportunities: string[];
}

export interface CategoryResearchSummary {
  industry: string;
  competitorCount: number;
  averageConfidence: number;
  verifiedRatio: number;
  recentActivityCount: number;
}

/* ===== Reports ===== */

export interface ReportRecord {
  id: string;
  title: string;
  type: string;
  format: string;
  filename: string;
  mimeType: string;
  size: number;
  summary: string | null;
  createdAt: string;
}

export interface CreateReportInput {
  type: string;
  format: string;
  title?: string;
}
