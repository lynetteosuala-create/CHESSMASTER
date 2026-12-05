let authToken: string | null = null;
let adminToken: string | null = null;
const PLAYER_KEY_STORAGE = 'chessmaster_player_key_v1';

export function getOrCreatePlayerKey(): string {
  if (typeof window === 'undefined') return 'guest-default';
  try {
    let key = window.localStorage.getItem(PLAYER_KEY_STORAGE);
    if (!key) {
      const arr = new Uint8Array(16);
      window.crypto.getRandomValues(arr);
      key = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
      window.localStorage.setItem(PLAYER_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return 'guest-default';
  }
}

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setAdminToken(token: string | null) {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit & { useAdminToken?: boolean } = {}
): Promise<T> {
  const { useAdminToken, headers: customHeaders, ...rest } = options;
  const token = useAdminToken ? adminToken || authToken : authToken || adminToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Player-Key': getOrCreatePlayerKey(),
    ...(customHeaders as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...rest, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}
