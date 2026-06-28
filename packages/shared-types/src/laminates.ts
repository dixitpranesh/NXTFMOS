export interface ApiLaminate {
  id: string;
  catalogSource: string;
  brand: string;
  catalog: string;
  collection: string;
  code: string;
  name: string;
  finishType: string | null;
  pageNumber: number | null;
  sourcePdf: string | null;
  /** Legacy path as stored in greenlam.json (e.g. assets/laminates/...) */
  primaryImagePath: string;
  /** Resolved URL for the primary swatch image */
  primaryImageUrl: string;
  /** Legacy texture_url alias — same as primaryImageUrl for backward compatibility */
  textureUrl: string;
  images: string[];
  imageUrls: string[];
  materialType: string;
  status: string;
  metadata: Record<string, unknown>;
}

export interface LaminateListResponse {
  items: ApiLaminate[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  filters: {
    brands: string[];
    finishTypes: string[];
    catalogs: string[];
  };
}

export interface LaminateBrandsResponse {
  brands: string[];
}
