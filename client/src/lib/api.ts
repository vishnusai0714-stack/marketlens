import type {
  ApiErrorDetail,
  ComparisonResult,
  Competitor,
  CompetitorInput,
  CompetitorListResponse,
  CompetitorQuery,
  DashboardStats,
  ExtractedMetadata,
  MetaResponse,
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
