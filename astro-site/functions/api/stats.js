const ALLOWED_HOSTS = new Set(["labj.dev", "www.labj.dev"]);

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function formatDay(date) {
  const parts = Object.fromEntries(
    dayFormatter.formatToParts(date).map(({ type, value }) => [type, value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

function shiftDay(day, amount) {
  const date = new Date(`${day}T00:00:00+08:00`);
  date.setUTCDate(date.getUTCDate() + amount);
  return formatDay(date);
}

function normalizePath(value) {
  if (typeof value !== "string") return null;

  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.length > 200 || path.includes("?") || path.includes("#")) return null;
  if (path.startsWith("/api/")) return null;

  return path;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function shouldCount(request) {
  const hostname = new URL(request.url).hostname;
  return (
    ALLOWED_HOSTS.has(hostname) ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

function isBot(request) {
  const userAgent = request.headers.get("user-agent") ?? "";
  return /bot|crawler|spider|headless|lighthouse|slurp|bingpreview|facebookexternalhit|preview/i.test(
    userAgent
  );
}

async function readStats(env, today, weekStart) {
  const row = await env.STATS_DB.prepare(
    `SELECT
      COALESCE((SELECT SUM(views) FROM daily_views WHERE day = ?), 0) AS todayViews,
      COALESCE((
        SELECT SUM(views) FROM daily_views
        WHERE day >= ? AND day <= ?
          AND path LIKE '/posts/%'
          AND path <> '/posts/'
      ), 0) AS weekViews`
  )
    .bind(today, weekStart, today)
    .first();

  return {
    todayViews: Number(row?.todayViews ?? 0),
    weekViews: Number(row?.weekViews ?? 0),
  };
}

async function handleStats(context, increment, path) {
  if (!context.env.STATS_DB) {
    return json({ error: "STATS_DB binding is not configured" }, 503);
  }

  const today = formatDay(new Date());
  const weekStart = shiftDay(today, -6);

  try {
    if (increment && path) {
      await context.env.STATS_DB.prepare(
        `INSERT INTO daily_views (day, path, views)
        VALUES (?, ?, 1)
        ON CONFLICT(day, path) DO UPDATE SET views = views + 1`
      )
        .bind(today, path)
        .run();
    }

    return json(await readStats(context.env, today, weekStart));
  } catch (error) {
    console.error("Failed to update page view stats", error);
    return json({ error: "Stats temporarily unavailable" }, 503);
  }
}

export async function onRequestGet(context) {
  return handleStats(context, false, null);
}

export async function onRequestPost(context) {
  let payload;

  try {
    payload = await context.request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const path = normalizePath(payload?.path);
  if (!path) {
    return json({ error: "Invalid path" }, 400);
  }

  return handleStats(
    context,
    shouldCount(context.request) && !isBot(context.request),
    path
  );
}
