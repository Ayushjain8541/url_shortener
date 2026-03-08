/**
 * URL shortener API client.
 * POST /api/v1/urls — create short URL
 * GET /api/v1/urls — list shortened URLs
 *
 * Set VITE_STUB_API=true in .env to use stub data when the backend is not ready.
 */

const BASE = '/api/v1';
const STUB = import.meta.env.VITE_STUB_API === 'true';

function stubCreateUrl(longUrl) {
  const code = Math.random().toString(36).slice(2, 7);
  const shortUrl = `${window.location.origin}/${code}`;
  return Promise.resolve({
    id: Date.now(),
    code,
    shortUrl,
    longUrl,
    createdAt: new Date().toISOString(),
  });
}

function stubGetUrls() {
  return Promise.resolve([
    {
      id: 1,
      code: 'abc12',
      shortUrl: `${window.location.origin}/abc12`,
      longUrl: 'https://example.com/page1',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      clickCount: 12,
    },
    {
      id: 2,
      code: 'xyz99',
      shortUrl: `${window.location.origin}/xyz99`,
      longUrl: 'https://example.com/another',
      createdAt: new Date().toISOString(),
      clickCount: 3,
    },
  ]);
}

/**
 * @param {string} longUrl - Full URL to shorten
 * @returns {Promise<{ id: number, code: string, shortUrl: string, longUrl: string, createdAt: string }>}
 */
export async function createUrl(longUrl) {
  if (STUB) return stubCreateUrl(longUrl);

  const res = await fetch(`${BASE}/urls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ longUrl }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `Request failed: ${res.status}`);
  }

  const data = await res.json();
  return {
    id: data.id,
    code: data.code,
    shortUrl: data.shortUrl ?? `${window.location.origin}/${data.code}`,
    longUrl: data.longUrl ?? longUrl,
    createdAt: data.createdAt,
    clickCount: data.clickCount ?? data.click_count ?? 0,
  };
}

/**
 * @returns {Promise<Array<{ id: number, code: string, shortUrl: string, longUrl: string, createdAt: string }>>}
 */
export async function getUrls() {
  if (STUB) return stubGetUrls();

  const res = await fetch(`${BASE}/urls`);

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `Request failed: ${res.status}`);
  }

  const list = await res.json();
  return (Array.isArray(list) ? list : list.urls ?? []).map((row) => ({
    id: row.id,
    code: row.code,
    shortUrl: row.shortUrl ?? `${window.location.origin}/${row.code}`,
    longUrl: row.longUrl ?? row.long_url,
    createdAt: row.createdAt ?? row.created_at,
    clickCount: row.clickCount ?? row.click_count ?? 0,
  }));
}

function stubGetStats() {
  return stubGetUrls().then((urls) => ({
    totalUrls: urls.length,
    totalClicks: urls.reduce((sum, item) => sum + (item.clickCount || 0), 0),
    topUrls: urls
      .slice()
      .sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))
      .slice(0, 3),
  }));
}

/**
 * @returns {Promise<{ totalUrls: number, totalClicks: number, topUrls: Array<{ id: number, code: string, shortUrl: string, longUrl: string, clickCount: number, createdAt: string }> }>}
 */
export async function getUrlStats() {
  if (STUB) return stubGetStats();

  const res = await fetch(`${BASE}/urls/stats`);

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `Request failed: ${res.status}`);
  }

  const data = await res.json();

  return {
    totalUrls: Number(data.totalUrls) || 0,
    totalClicks: Number(data.totalClicks) || 0,
    topUrls: Array.isArray(data.topUrls)
      ? data.topUrls.map((row) => ({
          id: row.id,
          code: row.code,
          shortUrl: row.shortUrl ?? `${window.location.origin}/${row.code}`,
          longUrl: row.longUrl ?? row.long_url,
          clickCount: row.clickCount ?? row.click_count ?? 0,
          createdAt: row.createdAt ?? row.created_at,
        }))
      : [],
  };
}
