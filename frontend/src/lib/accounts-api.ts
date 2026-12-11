export interface AccountListItem {
  id: number;
  name?: string;
  email?: string;
  status: string;
  isAdmin: boolean;
  createdAt: string;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

function resolveBase() {
  const raw = (import.meta.env.VITE_API_URL as string | undefined) || '';
  const base = raw.replace(/\/$/, '');
  return /\/api$/i.test(base) ? base : `${base}/api`;
}

export async function fetchAccounts(params: { search?: string; page?: number; pageSize?: number; status?: string; role?: string; token: string; }): Promise<PagedResult<AccountListItem>> {
  const { search, page = 1, pageSize = 10, status, role, token } = params;
  const qs = new URLSearchParams();
  qs.set('page', String(page));
  qs.set('pageSize', String(pageSize));
  if (search) qs.set('search', search);
  if (status) qs.set('status', status);
  if (role) qs.set('role', role);
  const url = `${resolveBase()}/Accounts?${qs.toString()}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('Falha ao carregar usuários');
  const json = await res.json();
  // Accept either camel or Pascal case
  const payload = json.data || json;
  return {
    items: payload.items || payload.Items || [],
    total: payload.total ?? payload.Total ?? 0,
    page: payload.page ?? payload.Page ?? page,
    pageSize: payload.pageSize ?? payload.PageSize ?? pageSize
  };
}

export async function fetchAssignableAccounts(params: { token: string; search?: string; page?: number; pageSize?: number; status?: string; role?: string }): Promise<PagedResult<AccountListItem>> {
  const query = new URLSearchParams({ search: params.search || '', page: String(params.page || 1), pageSize: String(params.pageSize || 10) });
  const response = await fetch(`${resolveBase()}/Accounts/assignable?${query}`, { headers: { Authorization: `Bearer ${params.token}` } });
  if (!response.ok) throw new Error('Falha ao listar responsaveis');
  return response.json();
}
