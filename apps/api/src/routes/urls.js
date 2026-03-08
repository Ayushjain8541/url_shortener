const express = require("express");
const pool = require("../db/pool");
const env = require("../config/env");
const { createUrlSchema } = require("../validators/urlValidators");
const { normalizeUrl } = require("../utils/normalizeUrl");
const { encodeBase62 } = require("../services/shortCode");

const router = express.Router();

function buildShortUrl(code) {
  const base = (env.appBaseUrl || "").replace(/\/+$/, "");
  return `${base}/${code}`;
}

router.post("/", async (req, res, next) => {
  try {
    const parsed = createUrlSchema.parse(req.body);
    const normalizedUrl = normalizeUrl(parsed.longUrl);

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Insert with a provisional, unique-looking code to satisfy NOT NULL + UNIQUE,
      // then update to the final deterministic code based on the generated ID.
      const insertResult = await client.query(
        `
        INSERT INTO urls (long_url)
        VALUES ($1)
        RETURNING id
      `,
        [normalizedUrl]
      );

      const inserted = insertResult.rows[0];
      const rawId = inserted.id;
      const numericId =
        typeof rawId === "string" ? Number(rawId) : Number(rawId);

      if (!Number.isInteger(numericId)) {
        throw new Error("Failed to parse generated URL ID");
      }

      const finalCode = encodeBase62(numericId);

      const updateResult = await client.query(
        `
        UPDATE urls
        SET code = $1
        WHERE id = $2
        RETURNING id, code, long_url, click_count, created_at, last_accessed_at
      `,
        [finalCode, rawId]
      );

      await client.query("COMMIT");

      const row = updateResult.rows[0];
      const shortUrl = buildShortUrl(row.code);

      return res.status(201).json({
        id: row.id,
        code: row.code,
        longUrl: row.long_url,
        shortUrl,
        createdAt: row.created_at,
        clickCount: row.click_count,
        lastAccessedAt: row.last_accessed_at,
      });
    } catch (err) {
      await client.query("ROLLBACK");
      return next(err);
    } finally {
      client.release();
    }
  } catch (err) {
    return next(err);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `
      SELECT id, code, long_url, click_count, created_at, last_accessed_at
      FROM urls
      ORDER BY created_at DESC
      LIMIT 100
    `
    );

    const urls = result.rows.map((row) => ({
      id: row.id,
      code: row.code,
      longUrl: row.long_url,
      shortUrl: buildShortUrl(row.code),
      createdAt: row.created_at,
      clickCount: row.click_count,
      lastAccessedAt: row.last_accessed_at,
    }));

    return res.json(urls);
  } catch (err) {
    return next(err);
  }
});

router.get("/stats", async (req, res, next) => {
  try {
    const [totalsResult, topResult] = await Promise.all([
      pool.query(
        `
        SELECT
          COUNT(*) AS total_urls,
          COALESCE(SUM(click_count), 0) AS total_clicks
        FROM urls
      `
      ),
      pool.query(
        `
        SELECT id, code, long_url, click_count, created_at
        FROM urls
        WHERE click_count > 0
        ORDER BY click_count DESC, created_at DESC
        LIMIT 3
      `
      ),
    ]);

    const totalsRow =
      totalsResult.rows[0] || { total_urls: "0", total_clicks: "0" };

    const totalUrls = Number(totalsRow.total_urls) || 0;
    const totalClicks = Number(totalsRow.total_clicks) || 0;

    const topUrls = topResult.rows.map((row) => ({
      id: row.id,
      code: row.code,
      longUrl: row.long_url,
      shortUrl: buildShortUrl(row.code),
      clickCount: row.click_count,
      createdAt: row.created_at,
    }));

    return res.json({
      totalUrls,
      totalClicks,
      topUrls,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

