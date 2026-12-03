// Validates questions/*.json: required fields, https sources, unique ids/questions, 3 wrong answers.
const fs = require("fs"), path = require("path");
const qdir = path.join(__dirname, "..", "questions");
const norm = t => t.toLowerCase().replace(/[^a-z0-9]/g, "");
let fail = 0; const allQ = new Set();
for (const f of fs.readdirSync(qdir).filter(f => f.endsWith(".json"))) {
  const bank = JSON.parse(fs.readFileSync(path.join(qdir, f), "utf8"));
  const ids = new Set(); let bad = 0, dup = 0;
  bank.items.forEach((i, n) => {
    const problems = [];
    if (!i || !i.id || !i.q || !i.a || !i.f || !i.s) problems.push("missing field");
    if (!["easy","medium","hard"].includes(i.d)) problems.push("missing difficulty");
    if (n > 0 && i.d === "hard" && bank.items[n - 1].d === "hard") problems.push("two hard days in a row");
    if (!Array.isArray(i.w) || i.w.length !== 3) problems.push("needs 3 wrong answers");
    else if (i.w.includes(i.a) || new Set(i.w).size !== 3) problems.push("duplicate choice");
    if (!/^https:\/\//.test(i.u || "")) problems.push("source URL");
    if (ids.has(i.id)) problems.push("duplicate id"); ids.add(i.id);
    if (allQ.has(norm(i.q))) { problems.push("duplicate question"); dup++; } allQ.add(norm(i.q));
    if (problems.length) { bad++; console.log(`  ${f} #${n + 1} ${i && i.id}: ${problems.join(", ")}`); }
  });
  console.log(`${f}: ${bank.items.length} questions, ${bad} with problems`);
  fail += bad;
  // Same-questions-for-everyone guard: today and the next 14 days must match the last pushed version exactly.
  try {
    const prev = JSON.parse(require("child_process").execSync(`git show origin/main:questions/${f}`, { cwd: path.join(__dirname, ".."), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date()).map(x => [x.type, +x.value]));
    const today = Math.floor((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(2026, 10, 17)) / 864e5) + 1;
    for (let d = 1; d <= today + 14 && d <= prev.items.length; d++) {
      if (!bank.items[d - 1] || bank.items[d - 1].id !== prev.items[d - 1].id) { console.log(`  ${f}: day ${d} changed (${prev.items[d - 1].id} -> ${bank.items[d - 1] && bank.items[d - 1].id}). Past days, today and the next 14 days must never change.`); fail++; break; }
    }
  } catch (e) { /* not pushed yet */ }
}
process.exit(fail ? 1 : 0);
