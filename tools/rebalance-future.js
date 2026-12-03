// Re-spreads difficulty across days that nobody has seen yet. Keeps every past day, today and the next
// 14 days exactly as they are, so a slow CDN refresh can never give two people different questions.
// Usage: node tools/rebalance-future.js
const fs = require("fs"), path = require("path"), { balance, report } = require("./schedule");
const LAUNCH = Date.UTC(2026, 10, 17), now = new Date();
const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now).map(x => [x.type, +x.value]));
const today = Math.floor((Date.UTC(p.year, p.month - 1, p.day) - LAUNCH) / 864e5) + 1; // the day number in Mountain Time, same as the widget
const keep = today + 14; // days 1..two weeks out stay fixed
for (const f of ["yellowstone", "parks", "roadtrips"]) {
  const file = path.join(__dirname, "..", "questions", f + ".json"), bank = JSON.parse(fs.readFileSync(file, "utf8"));
  const fixed = bank.items.slice(0, keep), rest = balance(bank.items.slice(keep), fixed[fixed.length - 1].d, keep);
  bank.items = fixed.concat(rest);
  fs.writeFileSync(file, JSON.stringify(bank, null, 1) + "\n");
  console.log(`${f} (days 1-${keep} kept): ${report(bank.items)}`);
}
