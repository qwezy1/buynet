import type {
  AdminStats,
  AdminUser,
  AuthResponse,
  Category,
  ChatMessage,
  CreateListingPayload,
  DialogSummary,
  Listing,
  ListingQuery,
  PagedResult,
  SearchResult,
  SellerContact,
  SellerProfile,
  UpdateListingPayload,
  User,
  UserRole,
} from '@/types';

const API_BASE = '/api';
const TOKEN_KEY = 'buynet_token';
const USER_KEY = 'buynet_user';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveAuth(auth: AuthResponse) {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  window.dispatchEvent(new Event('buynet-auth'));
}

/** Обновить данные пользователя в localStorage (после редактирования профиля). */
export function updateStoredUser(user: User) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('buynet-auth'));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('buynet-auth'));
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  // Для FormData Content-Type с boundary выставит браузер
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const body = await res.json();
      if (Array.isArray(body.message)) message = body.message.join('. ');
      else if (body.message) message = body.message;
    } catch {
      // оставляем дефолтное сообщение
    }
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

// ---------- Auth ----------

export function login(email: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function register(email: string, name: string, password: string) {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, name, password }),
  });
}

// ---------- Listings ----------

export function searchListings(query: ListingQuery) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return apiFetch<SearchResult>(`/listings${qs ? `?${qs}` : ''}`);
}

export function getListing(id: number) {
  return apiFetch<Listing>(`/listings/${id}`);
}

export function getListingContact(id: number) {
  return apiFetch<SellerContact>(`/listings/${id}/contact`);
}

export function getSimilarListings(id: number) {
  return apiFetch<Listing[]>(`/listings/${id}/similar`);
}

export function getMyListings(page = 1, limit = 10) {
  return apiFetch<SearchResult>(`/listings/mine?page=${page}&limit=${limit}`);
}

export function createListing(payload: CreateListingPayload) {
  return apiFetch<Listing>('/listings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteListing(id: number) {
  return apiFetch<{ ok: boolean }>(`/listings/${id}`, { method: 'DELETE' });
}

export function updateListing(id: number, payload: UpdateListingPayload) {
  return apiFetch<Listing>(`/listings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function setListingActive(id: number, isActive: boolean) {
  return updateListing(id, { isActive });
}

// ---------- Uploads ----------

export async function uploadImages(files: File[]): Promise<string[]> {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  const res = await apiFetch<{ urls: string[] }>('/uploads', {
    method: 'POST',
    body: form,
  });
  return res.urls;
}

// ---------- Categories ----------

export function getCategories() {
  return apiFetch<Category[]>('/categories');
}

// ---------- Favorites ----------

export function getFavoriteIds() {
  return apiFetch<number[]>('/favorites');
}

export function addFavorite(listingId: number) {
  return apiFetch<{ ok: boolean }>(`/favorites/${listingId}`, { method: 'POST' });
}

export function removeFavorite(listingId: number) {
  return apiFetch<{ ok: boolean }>(`/favorites/${listingId}`, { method: 'DELETE' });
}

// ---------- Users / profile ----------

export function getMe() {
  return apiFetch<User>('/users/me');
}

export function updateProfile(payload: { name?: string; phone?: string }) {
  return apiFetch<User>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function changePassword(currentPassword: string, newPassword: string) {
  return apiFetch<{ ok: boolean }>('/users/me/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function deleteAccount(password: string) {
  return apiFetch<{ ok: boolean }>('/users/me', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
}

export function getSellerProfile(id: number) {
  return apiFetch<SellerProfile>(`/users/${id}`);
}

// ---------- Dialogs ----------

export function getDialogs() {
  return apiFetch<DialogSummary[]>('/dialogs');
}

export function openDialog(listingId: number) {
  return apiFetch<DialogSummary>('/dialogs', {
    method: 'POST',
    body: JSON.stringify({ listingId }),
  });
}

export function getDialogMessages(dialogId: number) {
  return apiFetch<ChatMessage[]>(`/dialogs/${dialogId}/messages`);
}

export function sendDialogMessage(dialogId: number, text: string) {
  return apiFetch<ChatMessage>(`/dialogs/${dialogId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function getUnreadMessages() {
  return apiFetch<{ unread: number }>('/dialogs/unread');
}

// ---------- Admin ----------

export function getAdminStats() {
  return apiFetch<AdminStats>('/admin/stats');
}

export function getAdminUsers(q: string, page: number) {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set('q', q);
  return apiFetch<PagedResult<AdminUser>>(`/admin/users?${params}`);
}

export function adminSetUserRole(id: number, role: UserRole) {
  return apiFetch<{ ok: boolean }>(`/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function getAdminListings(q: string, page: number) {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set('q', q);
  return apiFetch<SearchResult>(`/admin/listings?${params}`);
}

export function adminSetListingActive(id: number, isActive: boolean) {
  return apiFetch<{ ok: boolean }>(`/admin/listings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export function adminDeleteListing(id: number) {
  return apiFetch<{ ok: boolean }>(`/admin/listings/${id}`, { method: 'DELETE' });
}
