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
