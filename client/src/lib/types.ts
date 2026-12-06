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

export interface ApiErrorDetail {
  path: string;
  message: string;
}
