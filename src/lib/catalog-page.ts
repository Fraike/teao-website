export const PAGE_SIZE = 10;

export type CatalogQuery = { page?: string | string[] };

export function catalogPage({ page }: CatalogQuery) {
  if (page === undefined) return 1;
  if (typeof page !== "string" || !/^[1-9]\d*$/.test(page)) return null;
  return Number.isSafeInteger(Number(page)) ? Number(page) : null;
}

export function catalogUrl(path: string, page: number) {
  return page === 1 ? path : `${path}?page=${page}`;
}

export function pageItems<T>(items: T[], page: number) {
  return items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}
