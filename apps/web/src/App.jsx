import { useState, useEffect, useCallback } from 'react';
import { createUrl, getUrls, getUrlStats } from './api/urls';
import './App.css';

function App() {
  const [inputUrl, setInputUrl] = useState('');
  const [urls, setUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [lastCreated, setLastCreated] = useState(null);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadUrls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getUrls();
      setUrls(list);
    } catch (e) {
      setError(e.message ?? 'Failed to load URLs');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getUrlStats();
      setStats(data);
    } catch (e) {
      setError((prev) => prev ?? (e.message ?? 'Failed to load stats'));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUrls();
    loadStats();
  }, [loadUrls, loadStats]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = inputUrl.trim();
    if (!trimmed) return;

    setCreating(true);
    setError(null);
    setLastCreated(null);
    try {
      const created = await createUrl(trimmed);
      setLastCreated(created);
      setInputUrl('');
      setUrls((prev) => [created, ...prev]);
      loadStats();
    } catch (e) {
      setError(e.message ?? 'Failed to shorten URL');
    } finally {
      setCreating(false);
    }
  }

  function copyShortUrl(url) {
    navigator.clipboard?.writeText(url);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Momos URL Shortener</h1>
        <p className="tagline">Paste a long URL and get a short link.</p>
      </header>

      <section className="shorten-section">
        <form onSubmit={handleSubmit} className="shorten-form">
          <input
            type="url"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="https://example.com/your-long-url"
            className="url-input"
            disabled={creating}
            aria-label="Long URL"
          />
          <button type="submit" className="shorten-btn" disabled={creating}>
            {creating ? 'Shortening…' : 'Shorten'}
          </button>
        </form>

        {error && (
          <div className="message message-error" role="alert">
            {error}
          </div>
        )}

        {lastCreated && (
          <div className="result-box">
            <p className="result-label">Short URL</p>
            <div className="result-row">
              <code className="result-url">{lastCreated.shortUrl}</code>
              <button
                type="button"
                className="copy-btn"
                onClick={() => copyShortUrl(lastCreated.shortUrl)}
              >
                Copy
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="table-section">
        <div className="dashboard-section">
          <h2 className="section-title">Overview</h2>
          {statsLoading && !stats ? (
            <p className="message message-loading small">Loading stats…</p>
          ) : stats ? (
            <div className="dashboard-grid" aria-label="URL statistics">
              <div className="dashboard-item">
                <p className="dashboard-label">Total URLs</p>
                <p className="dashboard-value">{stats.totalUrls}</p>
              </div>
              <div className="dashboard-item">
                <p className="dashboard-label">Total clicks</p>
                <p className="dashboard-value">{stats.totalClicks}</p>
              </div>
              <div className="dashboard-item">
                <p className="dashboard-label">Top links</p>
                {stats.topUrls && stats.topUrls.length > 0 ? (
                  <ul className="dashboard-top-list">
                    {stats.topUrls.map((item) => (
                      <li key={item.id} className="dashboard-top-item">
                        <span className="dashboard-top-short">
                          {item.shortUrl}
                        </span>
                        <span className="dashboard-top-clicks">
                          {item.clickCount} clicks
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="dashboard-muted">No clicks yet.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="dashboard-muted">Stats are not available.</p>
          )}
        </div>

        <h2 className="section-title">Recently shortened</h2>
        {loading ? (
          <p className="message message-loading">Loading…</p>
        ) : urls.length === 0 ? (
          <p className="message message-empty">No shortened URLs yet. Create one above.</p>
        ) : (
          <div className="table-wrap">
            <table className="url-table">
              <thead>
                <tr>
                  <th>Short URL</th>
                  <th>Clicks</th>
                  <th>Original URL</th>
                  <th aria-label="Copy" />
                </tr>
              </thead>
              <tbody>
                {urls.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <code className="table-short">{row.shortUrl}</code>
                    </td>
                    <td>
                      <span className="table-clicks">
                        {row.clickCount ?? 0}
                      </span>
                    </td>
                    <td>
                      <a
                        href={row.longUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="table-long"
                      >
                        {row.longUrl}
                      </a>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="copy-btn small"
                        onClick={() => copyShortUrl(row.shortUrl)}
                      >
                        Copy
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
