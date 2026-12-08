import apiClient, { getErrorMessage } from './axios';

export const DEFAULT_COLLEGE_ID = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const response = await apiClient.get(url, { params });
  return (response.data?.data ?? response.data) as T;
}

export async function apiSend<T>(
  method: 'post' | 'put' | 'delete',
  url: string,
  body?: unknown,
  config?: Record<string, unknown>
): Promise<T> {
  const response = await apiClient.request({ method, url, data: body, ...(config ?? {}) });
  return (response.data?.data ?? response.data) as T;
}

export async function apiDownload(url: string, fileName: string): Promise<void> {
  const response = await apiClient.get(url, { responseType: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(response.data);
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function rowsOf<T>(page: SpringPage<T> | T[] | null | undefined): T[] {
  if (!page) return [];
  if (Array.isArray(page)) return page;
  return page.content ?? [];
}

export function totalOf<T>(page: SpringPage<T> | T[] | null | undefined): number {
  if (!page) return 0;
  if (Array.isArray(page)) return page.length;
  return page.totalElements ?? page.content?.length ?? 0;
}

export { getErrorMessage };
