const express = require("express");
const pool = require("../db/pool");

const router = express.Router();

// In-memory caches for redirects and batched click tracking.
const redirectCache = new Map(); // code -> longUrl
const clickBuffer = new Map(); // code -> pending click count
const FLUSH_INTERVAL_MS = 1000;
let isFlushing = false;

function registerClick(code) {
  const current = clickBuffer.get(code) || 0;
  clickBuffer.set(code, current + 1);
}

async function flushClicks() {
  if (isFlushing) return;
  if (clickBuffer.size === 0) return;

  isFlushing = true;

  const snapshot = Array.from(clickBuffer.entries());
  clickBuffer.clear();

  try {
    // Update each code's click_count and last_accessed_at.
    // If a code no longer exists, the UPDATE just affects 0 rows.
    for (const [code, count] of snapshot) {
      if (!code || !count) continue;

      await pool.query(
        `
        UPDATE urls
        SET click_count = click_count + $1,
            last_accessed_at = NOW()
        WHERE code = $2
      `,
        [count, code]
      );
    }
  } catch (err) {
    // If anything goes wrong, merge counts back so we don't lose clicks.
    for (const [code, count] of snapshot) {
      if (!code || !count) continue;
      clickBuffer.set(code, (clickBuffer.get(code) || 0) + count);
    }
    // Log and continue; app behavior (redirects) remains the same.
    console.error("Failed to flush click counts", err);
  } finally {
    isFlushing = false;
  }
}

setInterval(() => {
  // Fire and forget; errors are handled inside flushClicks.
  flushClicks().catch((err) => {
    console.error("Unexpected error in click flush interval", err);
  });
}, FLUSH_INTERVAL_MS);

router.get("/:code", async (req, res, next) => {
  const { code } = req.params;

  if (!code || typeof code !== "string" || code.length !== 5) {
    return res.status(404).json({
      error: "NOT_FOUND",
      message: "Short URL not found",
    });
  }

  const cachedLongUrl = redirectCache.get(code);
  if (cachedLongUrl) {
    registerClick(code);
    return res.redirect(cachedLongUrl);
  }

  try {
    const result = await pool.query(
      `
      SELECT long_url
      FROM urls
      WHERE code = $1
      LIMIT 1
    `,
      [code]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "NOT_FOUND",
        message: "Short URL not found",
      });
    }

    const row = result.rows[0];
    const longUrl = row.long_url;

    redirectCache.set(code, longUrl);
    registerClick(code);

    return res.redirect(longUrl);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

