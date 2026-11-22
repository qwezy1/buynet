export interface Category {
  id: number;
  slug: string;
  name: string;
  count?: number;
}

export interface ListingAuthor {
  id: number;
  name: string;
}

export interface Listing {
  id: number;
  title: string;
  description: string;
  price: number;
  city: string;
  imageUrl: string | null;
  isActive: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  category: Category | null;
  author: ListingAuthor | null;
  /** Только в детальной выдаче: галерея фото */
  images?: string[];
  /** Только в детальной выдаче: сколько пользователей добавили в избранное */
  favoritesCount?: number;
}

export interface SearchResult {
  items: Listing[];
  total: number;
  page: number;
  pages: number;
}

export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  email: string;
  name: string;
  phone?: string | null;
  role?: UserRole;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ListingQuery {
  q?: string;
  ids?: string;
  categoryId?: number;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  hasPhoto?: boolean;
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

export interface CreateListingPayload {
  title: string;
  description: string;
  price: number;
  city: string;
  categoryId: number;
  imageUrl?: string;
  imageUrls?: string[];
}

export interface UpdateListingPayload extends Partial<CreateListingPayload> {
  isActive?: boolean;
}

/** Контакт продавца (кнопка «Показать телефон») */
export interface SellerContact {
  id: number;
  name: string;
  phone: string | null;
  createdAt: string;
  activeListings: number;
}

/** Публичный профиль продавца */
export interface SellerProfile {
  user: {
    id: number;
    name: string;
    createdAt: string;
    listingsCount: number;
  };
  listings: Listing[];
}

export interface DialogSummary {
  id: number;
  updatedAt: string;
  listing: { id: number; title: string; imageUrl: string | null } | null;
  other: { id: number; name: string };
  isSeller: boolean;
  lastMessage: { text: string; createdAt: string; mine: boolean } | null;
  unread: number;
}

export interface ChatMessage {
  id: number;
  text: string;
  createdAt: string;
  mine: boolean;
  isRead: boolean;
}

export interface AdminStats {
  users: number;
  listings: number;
  activeListings: number;
  favorites: number;
  dialogs: number;
  messages: number;
  byCategory: { name: string; count: number }[];
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  listingsCount: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
