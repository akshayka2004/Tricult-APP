// Fails while the published content is not fit for a store release.
//   API_URL=https://api.example.org node scripts/release-check.mjs
const base = (process.env.API_URL || "http://localhost:4000").replace(/\/$/, "");

const response = await fetch(`${base}/v1/bundle`).catch(() => null);
if (!response?.ok) {
  console.error(`Could not read published content from ${base}.`);
  process.exit(1);
}
const bundle = await response.json();
const { event } = bundle;
const problems = [];
const need = (ok, message) => ok || problems.push(message);

need(base.startsWith("https://"), "The API must be served over https.");
const demo = [event, ...Object.values(bundle).filter(Array.isArray).flat()].filter(
  (item) => item.isDemo,
);
need(!demo.length, `${demo.length} published items are still demonstration content.`);
need(event.privacyPolicyUrl, "The event has no privacy policy link.");
need(event.supportEmail, "The event has no support email.");
need(event.startAt && event.endAt, "The event dates are not set.");
need(event.venueName, "The venue is not set.");
need(
  bundle.infoPages.some((page) => page.kind === "EMERGENCY" && (page.phone || page.email)),
  "The emergency page has no phone number or email.",
);

for (const url of [event.privacyPolicyUrl].filter(Boolean)) {
  const page = await fetch(url).catch(() => null);
  need(page?.ok, `The privacy policy link does not load: ${url}`);
}

if (problems.length) {
  console.error(`Not ready for release:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
console.log("Published content passes the release checks.");
