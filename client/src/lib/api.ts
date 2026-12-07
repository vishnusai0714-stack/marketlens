import type {
  ApiErrorDetail,
  CalculateScoreInput,
  CategoryResearchSummary,
  ComparisonResult,
  CompetitiveGap,
  Competitor,
  CompetitorInput,
  CompetitorListResponse,
  CompetitorQuery,
  DashboardStats,
  ExtractedMetadata,
  IndustrySummary,
  MarketIntelligenceDashboardStats,
  MarketTrend,
  MarketTrendInput,
  MarketTrendListResponse,
  MarketTrendQuery,
  MetaResponse,
  Opportunity,
  OpportunityInput,
  OpportunityListResponse,
  OpportunityQuery,
  OpportunityScoreDistribution,
  RecentlyUpdatedTrend,
  RecentActivity,
  ResearchAttachment,
  ResearchEvidence,
  ResearchEvidenceInput,
  ResearchEvidenceListResponse,
  ResearchEvidenceQuery,
  ResearchNote,
  ResearchNoteInput,
  ResearchNoteListResponse,
  ResearchNoteQuery,
  ResearchStats,
  ReportRecord,
  CreateReportInput,
  ResearchActivityQuery,
  ResearchActivityListResponse,
  ScoreCalculationResult,
  ScoreHistoryEntry,
  TopOpportunity,
  TrendDistribution,
  UpdateScoreInputsInput,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    code = 'REQUEST_FAILED',
    details: ApiErrorDetail[] = [],
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }

  fieldErrors(): Record<string, string> {
    return this.details.reduce<Record<string, string>>((accumulator, detail) => {
      if (detail.path && !accumulator[detail.path]) accumulator[detail.path] = detail.message;
      return accumulator;
    }, {});
  }
}

async function requestData<T>(path: string, init: RequestInit = {}): Promise<{ data: T }> {
  return { data: await request<T>(path, init) };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      'Unable to reach the MarketLens API. Check that the server is running.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (response.status === 204) return undefined as T;

  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    error?: { message?: string; code?: string; details?: ApiErrorDetail[]; requestId?: string };
  } | null;

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      error?.code,
      error?.details ?? [],
      error?.requestId,
    );
  }

  return payload?.data as T;
}

function queryString(params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export const competitorsApi = {
  list(query: CompetitorQuery, signal?: AbortSignal) {
    return requestWithMeta<CompetitorListResponse>(`/competitors${queryString(query)}`, signal);
  },
  get(id: string, signal?: AbortSignal) {
    return request<Competitor>(`/competitors/${encodeURIComponent(id)}`, { signal });
  },
  create(input: CompetitorInput) {
    return request<Competitor>('/competitors', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: Partial<CompetitorInput>) {
    return request<Competitor>(`/competitors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  remove(id: string) {
    return request<void>(`/competitors/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  extract(url: string) {
    return request<ExtractedMetadata>('/competitors/extract', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },
};

/** List responses carry pagination metadata alongside `data`. */
async function requestWithMeta<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      'Unable to reach the MarketLens API. Check that the server is running.',
      0,
      'NETWORK_ERROR',
    );
  }

  const payload = (await response.json().catch(() => null)) as {
    data?: unknown;
    meta?: unknown;
    error?: { message?: string; code?: string; details?: ApiErrorDetail[]; requestId?: string };
  } | null;

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      error?.code,
      error?.details ?? [],
      error?.requestId,
    );
  }

  return payload as T;
}

export const comparisonApi = {
  get(ids: string[], signal?: AbortSignal) {
    return request<ComparisonResult>(`/comparison?ids=${encodeURIComponent(ids.join(','))}`, {
      signal,
    });
  },
};

export const metaApi = {
  get(signal?: AbortSignal) {
    return request<MetaResponse>('/meta', { signal });
  },
};

export const statsApi = {
  get(signal?: AbortSignal) {
    return request<DashboardStats>('/stats', { signal });
  },
};

export const marketTrendsApi = {
  list(query: MarketTrendQuery, signal?: AbortSignal) {
    return requestWithMeta<MarketTrendListResponse>(`/market-trends${queryString(query)}`, signal);
  },
  get(id: string, signal?: AbortSignal) {
    return requestData<MarketTrend>(`/market-trends/${encodeURIComponent(id)}`, {
      signal,
    });
  },
  create(input: MarketTrendInput) {
    return requestData<MarketTrend>('/market-trends', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: Partial<MarketTrendInput>) {
    return requestData<MarketTrend>(`/market-trends/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  remove(id: string) {
    return request<void>(`/market-trends/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  stats(signal?: AbortSignal) {
    return requestData<{ total: number; byStatus: { status: string; count: number }[] }>(
      '/market-trends/stats',
      { signal },
    );
  },
};

export const opportunitiesApi = {
  list(query: OpportunityQuery, signal?: AbortSignal) {
    return requestWithMeta<OpportunityListResponse>(`/opportunities${queryString(query)}`, signal);
  },
  get(id: string, signal?: AbortSignal) {
    return requestData<Opportunity>(`/opportunities/${encodeURIComponent(id)}`, {
      signal,
    });
  },
  create(input: OpportunityInput) {
    return requestData<Opportunity>('/opportunities', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  update(id: string, input: Partial<OpportunityInput>) {
    return requestData<Opportunity>(`/opportunities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  remove(id: string) {
    return request<void>(`/opportunities/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  stats(signal?: AbortSignal) {
    return requestData<unknown>('/opportunities/stats', { signal });
  },
};

export const scoringApi = {
  calculate(input: CalculateScoreInput) {
    return requestData<ScoreCalculationResult>(
      `/opportunities/scoring/${encodeURIComponent(input.opportunityId)}/score`,
      {
        method: 'POST',
        body: JSON.stringify({
          opportunityId: input.opportunityId,
          marketDemand: input.marketDemand,
          competitiveIntensity: input.competitiveIntensity,
          marketGap: input.marketGap,
          growthPotential: input.growthPotential,
          evidenceConfidence: input.evidenceConfidence,
          weights: input.weights,
        }),
      },
    );
  },
  get(opportunityId: string, signal?: AbortSignal) {
    return requestData<ScoreCalculationResult>(`/opportunities/scoring/${encodeURIComponent(opportunityId)}`, {
      signal,
    });
  },
  updateInputs(opportunityId: string, input: UpdateScoreInputsInput) {
    return requestData<ScoreCalculationResult>(`/opportunities/scoring/${encodeURIComponent(opportunityId)}/inputs`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  history(opportunityId: string, signal?: AbortSignal) {
    return requestData<ScoreHistoryEntry[]>(`/opportunities/scoring/${encodeURIComponent(opportunityId)}/history`, {
      signal,
    });
  },
};

export const categoryIntelligenceApi = {
  industries(signal?: AbortSignal) {
    return requestData<IndustrySummary[]>('/category-intelligence/industries', {
      signal,
    });
  },
  distribution(signal?: AbortSignal) {
    return requestData<{ industry: string; count: number }[]>('/category-intelligence/distribution', {
      signal,
    });
  },
  services(signal?: AbortSignal) {
    return requestData<{ name: string; count: number }[]>('/category-intelligence/services', {
      signal,
    });
  },
  technologies(signal?: AbortSignal) {
    return requestData<{ name: string; count: number }[]>('/category-intelligence/technologies', {
      signal,
    });
  },
  gaps(signal?: AbortSignal) {
    return requestData<CompetitiveGap[]>('/category-intelligence/gaps', { signal });
  },
  summaries(signal?: AbortSignal) {
    return requestData<CategoryResearchSummary[]>('/category-intelligence/summaries', {
      signal,
    });
  },
};

export const marketIntelligenceApi = {
  stats(signal?: AbortSignal) {
    return requestData<MarketIntelligenceDashboardStats>('/market-intelligence/stats', {
      signal,
    });
  },
  trends(signal?: AbortSignal) {
    return requestData<TrendDistribution[]>('/market-intelligence/trends', {
      signal,
    });
  },
  opportunities(signal?: AbortSignal) {
    return requestData<OpportunityScoreDistribution[]>('/market-intelligence/opportunities', {
      signal,
    });
  },
  activity(signal?: AbortSignal) {
    return requestData<RecentActivity[]>('/market-intelligence/activity', {
      signal,
    });
  },
  top(signal?: AbortSignal) {
    return requestData<TopOpportunity[]>('/market-intelligence/top-opportunities', {
      signal,
    });
  },
  recentTrends(signal?: AbortSignal) {
    return requestData<RecentlyUpdatedTrend[]>('/market-intelligence/recent-trends', {
      signal,
    });
  },
};

export const reportsApi = {
  list(signal?: AbortSignal) {
    return requestData<ReportRecord[]>('/reports', { signal });
  },
  generate(input: CreateReportInput) {
    return requestData<ReportRecord>('/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  remove(id: string) {
    return request<void>(`/reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  async download(id: string) {
    const response = await fetch(`${BASE_URL}/reports/${encodeURIComponent(id)}/download`);
    if (!response.ok) {
      const error = (await response.json().catch(() => null))?.error;
      throw new ApiError(
        error?.message ?? `Download failed with status ${response.status}`,
        response.status,
        error?.code,
        error?.details ?? [],
      );
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') ?? '';
    const match = /filename="([^"]+)"/.exec(disposition);
    return { blob, filename: match?.[1] ?? 'report' };
  },
};

export const researchApi = {
  listNotes(query: ResearchNoteQuery, signal?: AbortSignal) {
    return requestWithMeta<ResearchNoteListResponse>(`/research/notes${queryString(query)}`, signal);
  },
  getNote(id: string, signal?: AbortSignal) {
    return requestData<ResearchNote>(`/research/notes/${encodeURIComponent(id)}`, {
      signal,
    });
  },
  createNote(input: ResearchNoteInput) {
    return requestData<ResearchNote>('/research/notes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateNote(id: string, input: Partial<ResearchNoteInput>) {
    return requestData<ResearchNote>(`/research/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  removeNote(id: string) {
    return request<void>(`/research/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  listEvidence(query: ResearchEvidenceQuery, signal?: AbortSignal) {
    return requestWithMeta<ResearchEvidenceListResponse>(`/research/evidence${queryString(query)}`, signal);
  },
  createEvidence(input: ResearchEvidenceInput) {
    return requestData<ResearchEvidence>('/research/evidence', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateEvidence(id: string, input: Partial<ResearchEvidenceInput>) {
    return requestData<ResearchEvidence>(`/research/evidence/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  removeEvidence(id: string) {
    return request<void>(`/research/evidence/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  listActivity(query: ResearchActivityQuery, signal?: AbortSignal) {
    return requestWithMeta<ResearchActivityListResponse>(`/research/activity${queryString(query)}`, signal);
  },
  getStats(signal?: AbortSignal) {
    return requestData<ResearchStats>('/research/stats', { signal });
  },
  uploadAttachment(noteId: string, file: File, onProgress?: (percent: number) => void) {
    const formData = new FormData();
    formData.append('noteId', noteId);
    formData.append('file', file);

    return new Promise<{ data: ResearchAttachment }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch (error) {
            reject(new ApiError('Invalid server response', 0, 'INVALID_RESPONSE'));
          }
        } else {
          let message = `Request failed with status ${xhr.status}`;
          let code = 'REQUEST_FAILED';
          let details: ApiErrorDetail[] = [];
          try {
            const error = JSON.parse(xhr.responseText)?.error;
            if (error) {
              message = error.message ?? message;
              code = error.code ?? code;
              details = error.details ?? [];
            }
          } catch {
            // ignore parse errors
          }
          reject(new ApiError(message, xhr.status, code, details));
        }
      });
      xhr.addEventListener('error', () => {
        reject(new ApiError('Unable to reach the MarketLens API.', 0, 'NETWORK_ERROR'));
      });
      xhr.addEventListener('abort', () => {
        reject(new ApiError('Request aborted', 0, 'ABORTED'));
      });
      xhr.open('POST', `${BASE_URL}/research/attachments`);
      xhr.send(formData);
    });
  },
  listAttachments(noteId: string) {
    return requestData<ResearchAttachment[]>(`/research/notes/${encodeURIComponent(noteId)}/attachments`);
  },
  downloadAttachment(id: string) {
    return fetch(`${BASE_URL}/research/attachments/${encodeURIComponent(id)}/download`).then(
      async (response) => {
        if (!response.ok) {
          const error = (await response.json().catch(() => null))?.error;
          throw new ApiError(
            error?.message ?? `Download failed with status ${response.status}`,
            response.status,
            error?.code,
            error?.details ?? [],
          );
        }
        const blob = await response.blob();
        const filename = response.headers
          .get('content-disposition')
          ?.split('filename=')[1]
          ?.replace(/^"/, '')
          ?.replace(/"$/, '');
        return { blob, filename };
      },
    );
  },
  deleteAttachment(id: string) {
    return request<void>(`/research/attachments/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
