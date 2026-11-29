// Publishes or removes an urgent announcement through the admin API, to watch it reach the app.
//   node scripts/e2e-sync.mjs publish | archive [title]
const base = process.env.API_INTERNAL_URL || "http://localhost:4000";
process.loadEnvFile(new URL("../.env", import.meta.url));

const TITLE = process.argv[3] || "Sync check: gate B now open";

async function call(path, token, body) {
  const response = await fetch(`${base}/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return response.json();
}

const { token } = await call("auth/login", null, {
  email: process.env.SEED_ADMIN_EMAIL,
  password: process.env.SEED_ADMIN_PASSWORD,
});

if (process.argv[2] === "archive") {
  const { items } = await call(`admin/content/announcements?q=${encodeURIComponent(TITLE)}`, token);
  for (const item of items) {
    await call(`admin/content/announcements/${item.id}/status`, token, { status: "ARCHIVED" });
  }
  console.log(`archived ${items.length}`);
} else {
  const item = await call("admin/content/announcements", token, {
    title: TITLE,
    body: "Temporary test message.",
    priority: "URGENT",
  });
  await call(`admin/content/announcements/${item.id}/status`, token, { status: "PUBLISHED" });
  console.log(`published ${item.id}`);
}
