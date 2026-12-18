export interface PaginationMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta | null;
}

export function extractPaginatedData<T = any>(payload: any): PaginatedResult<T> {
  if (Array.isArray(payload)) {
    return { items: payload, pagination: null };
  }

  const root = payload && typeof payload === 'object' ? payload : {};
  const pagination: PaginationMeta | null =
    root.pagination && typeof root.pagination === 'object'
      ? {
          page: Number(root.pagination.page ?? 0),
          size: Number(root.pagination.size ?? 20),
          totalElements: Number(root.pagination.totalElements ?? 0),
          totalPages: Number(root.pagination.totalPages ?? 0),
        }
      : null;

  const inner = root.data !== undefined ? root.data : root;
  let items: T[] = [];
  if (Array.isArray(inner)) {
    items = inner;
  } else if (inner && typeof inner === 'object') {
    if (Array.isArray(inner.results)) items = inner.results;
    else if (Array.isArray(inner.requests)) items = inner.requests;
    else if (Array.isArray(inner.expenses)) items = inner.expenses;
    else if (Array.isArray(inner.visits)) items = inner.visits;
    else if (Array.isArray(inner.data)) items = inner.data;
  }

  return { items, pagination };
}

export async function fetchAllPaginated<T = any>(
  fetchPage: (page: number, size: number) => Promise<any>,
  pageSize = 50,
  maxPages = 10
): Promise<T[]> {
  const firstResponse = await fetchPage(0, pageSize);
  const firstPayload = firstResponse?.data !== undefined ? firstResponse.data : firstResponse;
  const { items, pagination } = extractPaginatedData<T>(firstPayload);
  if (!pagination || pagination.totalPages <= 1) {
    return items;
  }

  const allItems = [...items];
  const limit = Math.min(pagination.totalPages, maxPages);
  for (let p = 1; p < limit; p++) {
    const nextResponse = await fetchPage(p, pageSize);
    const nextPayload = nextResponse?.data !== undefined ? nextResponse.data : nextResponse;
    const next = extractPaginatedData<T>(nextPayload);
    allItems.push(...next.items);
  }
  return allItems;
}
