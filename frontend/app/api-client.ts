import { useEffect, useRef, useState } from 'react';

export type Language = 'vi' | 'en';
export type Tokens = { accessToken: string; refreshToken: string };
export type Actor = { id: number; admin: boolean; seller: boolean; shopName?: string };
export type Category = { id: number; name: string; logo?: string | null; productCount?: number };
export type Facets = { categories: Category[]; provinces: string[] };
export type Listing = {
  productId: number; producer: string; province: string; stars: number;
  certificate: string; description: string; publicCode: string | null;
  status?: 'PENDING' | 'VERIFIED' | 'REJECTED'; reviewReason?: string; updatedAt?: string; reviewedAt?: string;
  product: {
    name: string; basePrice: number; images: string[]; createdById: number;
    createdBy?: { shop?: { name: string } };
    categories: Category[];
    skus: { id: number; value?: string; price: number; stock: number }[];
  };
};
export type Order = {
  id: number; orderNumber: string; status: string; totalAmount: number; confirmedAt?: string;
  items: { id: number; productId?: number; productName: string; quantity: number }[];
  payment: { status: string; method: string };
};

let lang: Language = 'vi';
export function setApiLanguage(next: Language) { lang = next; }
export function translate(language: Language, vi: string, en: string) {
  return language === 'vi' ? vi : en;
}
export function money(amount: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

/**
 * Sessions live in localStorage so they survive new tabs, reloads and the Back button.
 * The admin console (/admin) keeps its own session, so an admin and a shopper can be
 * signed in side by side in the same browser.
 */
function sessionKey() {
  return window.location.pathname.startsWith('/admin') ? 'localtrade-admin-session' : 'localtrade-session';
}
export function getTokens(key = sessionKey()): Tokens | null {
  const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
  try { return raw ? JSON.parse(raw) as Tokens : null; } catch { return null; }
}
export function saveTokens(value: Tokens | null, key = sessionKey()) {
  sessionStorage.removeItem(key);
  if (value) localStorage.setItem(key, JSON.stringify(value));
  else localStorage.removeItem(key);
}

const SESSION_ENDED = 'localtrade-session-ended';
/**
 * Calls `onEnded` when this page's session is gone: its refresh token was rejected,
 * or another tab signed out. The page should then drop its signed-in state.
 */
export function useSessionEnded(onEnded: () => void) {
  const latest = useRef(onEnded);
  useEffect(() => { latest.current = onEnded; });
  useEffect(() => {
    const key = sessionKey();
    const check = (event: Event) => {
      const changed = event instanceof StorageEvent ? event.key : (event as CustomEvent<string>).detail;
      if (changed === key && !getTokens(key)) latest.current();
    };
    window.addEventListener('storage', check);
    window.addEventListener(SESSION_ENDED, check);
    return () => { window.removeEventListener('storage', check); window.removeEventListener(SESSION_ENDED, check); };
  }, []);
}

const refreshing = new Map<string, Promise<Tokens>>();
async function request(path: string, method: string, body?: object, auth = true): Promise<Response> {
  // Fix the session key now: the user may move between the store and /admin while this runs.
  const key = sessionKey();
  const headers = new Headers({ 'Accept-Language': lang });
  const tokens = auth ? getTokens(key) : null;
  if (tokens) headers.set('Authorization', `Bearer ${tokens.accessToken}`);
  if (body && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const init = { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined };
  const response = await fetch(`/api/${path}`, init);
  if (response.status !== 401 || !tokens) return response;
  try {
    let pending = refreshing.get(key);
    if (!pending) {
      pending = api<Tokens>('auth/refresh-token', 'POST', { refreshToken: tokens.refreshToken }, false)
        .then((next) => { saveTokens(next, key); return next; })
        .finally(() => refreshing.delete(key));
      refreshing.set(key, pending);
    }
    headers.set('Authorization', `Bearer ${(await pending).accessToken}`);
    return fetch(`/api/${path}`, init);
  } catch (error) {
    // fetch() throws TypeError when the server cannot be reached: keep the session and let the caller retry.
    if (error instanceof TypeError) return response;
    // Another tab may have rotated the refresh token first: use its tokens instead of signing out.
    const latest = getTokens(key);
    if (latest && latest.refreshToken !== tokens.refreshToken) {
      headers.set('Authorization', `Bearer ${latest.accessToken}`);
      return fetch(`/api/${path}`, init);
    }
    saveTokens(null, key);
    window.dispatchEvent(new CustomEvent(SESSION_ENDED, { detail: key }));
    return response;
  }
}

export async function api<T>(path: string, method = 'GET', body?: object, auth = true): Promise<T> {
  const response = await request(path, method, body, auth);
  const payload = await response.json().catch(() => ({})) as {
    data?: T; message?: string | string[]; errors?: { message: string }[];
  };
  if (!response.ok) {
    const message = [payload.message].flat().filter(Boolean).join(' · ');
    // Token errors come back as raw message keys (Auth.AccessTokenMissing…): say what happened instead.
    if (response.status === 401 && /AccessToken|RefreshToken/.test(message)) {
      throw new Error(translate(lang, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'Your session has ended. Please sign in again.'));
    }
    const details = payload.errors?.map((error) => error.message).join(' · ');
    throw new Error(details || message || `HTTP ${response.status}`);
  }
  return (payload.data ?? payload) as T;
}

export async function downloadEvidence(productId: number) {
  const response = await request(`localtrade/evidence/${productId}`, 'GET');
  if (!response.ok) throw new Error('Không mở được minh chứng.');
  const file = await response.blob();
  download(URL.createObjectURL(file), `ocop-${productId}.${file.type.split('/')[1]}`);
}

export function download(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** `keep` shows the previous result while a new path loads, so lists do not collapse and make the page jump. */
export function useResource<T>(path: string | null, revision = 0, auth = true, keep = false) {
  const [state, setState] = useState<{ path: string; revision: number; data?: T; error?: string }>();
  useEffect(() => {
    if (!path) return;
    let active = true;
    api<T>(path, 'GET', undefined, auth)
      .then((data) => { if (active) setState({ path, revision, data }); })
      .catch((error: unknown) => { if (active) setState({ path, revision, error: errorMessage(error) }); });
    return () => { active = false; };
  }, [path, revision, auth]);
  const current = state?.path === path ? state : undefined;
  return {
    data: current?.data ?? (keep && path ? state?.data : undefined),
    error: current?.error,
    loading: Boolean(path && current?.revision !== revision),
  };
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
export const list = <T>(value?: T[] | { items?: T[]; data?: T[] }) =>
  Array.isArray(value) ? value : value?.items ?? value?.data ?? [];

/** URL slug from a Vietnamese name: "Cà phê" → "ca-phe". */
export function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
