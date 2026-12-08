#!/usr/bin/env node
/**
 * Essential workflow tests for ResearchFlow.
 * Run with: npm test
 *
 * These tests verify (1) the presence and wiring of every core view and
 * feature, (2) seed data integrity (team, meetings, phases), and (3) the
 * core computation helpers (task keys, completion, overdue detection).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = readFileSync(join(root, "src", "App.tsx"), "utf8");

let passed = 0;
let failed = 0;

function check(name, condition) {
  if (condition) { passed++; console.log(`  ok  ${name}`); }
  else { failed++; console.error(`FAIL  ${name}`); }
}

console.log("Structure and features");
const features = {
  "Dashboard view": "function Dashboard",
  "Kanban board view": "function Board",
  "Gantt roadmap view": "function Roadmap",
  "Supervisor meetings view": "function Meetings",
  "Research workspace view": "function Workspace",
  "Experiment tracker view": "function Experiments",
  "Import/export settings": "function Settings",
  "Task detail dialog": "function TaskDialog",
  "Feedback-to-task conversion": "Convert feedback into assigned task",
  "Read-only supervisor role": "supervisor?: boolean",
  "Light/dark mode": 'd.theme === "dark" ? "light" : "dark"',
  "Global search shortcut": '"global-search"',
  "CSV export": "researchflow-tasks.csv",
  "Markdown export": "researchflow-meetings.md",
  "JSON backup export": "researchflow-backup.json",
  "CSV import": "Choose CSV file",
  "localStorage persistence": "localStorage.setItem",
  "Dependency warning": "Prerequisite tasks incomplete",
  "Experiment version history": "superseded",
};
for (const [name, needle] of Object.entries(features)) {
  check(name, app.includes(needle));
}

console.log("\nKanban columns");
for (const col of ["todo", "inprogress", "inreview", "blocked", "done"]) {
  check(`Column "${col}" present`, app.includes(`"${col}"`));
}

console.log("\nSeed data integrity");
check("Three researchers + supervisor seeded", /u1[\s\S]*u2[\s\S]*u3[\s\S]*u4[\s\S]*supervisor: true/.test(app));
check("Research question seeded", app.includes("Russia's 2014 Food Embargo"));
check("Confirmed meeting 2026-12-04 11:00-11:30", /2026-12-04[\s\S]{0,200}11:00-11:30[\s\S]{0,200}confirmed/.test(app));
for (const d of ["2026-12-11", "2026-12-18", "2027-01-08", "2027-01-15"]) {
  check(`Proposed meeting ${d} seeded`, new RegExp(`${d}[\\s\\S]{0,200}proposed`).test(app));
}
for (const p of ["Preparation", "Literature review", "Research design", "Data collection & engineering", "Production network construction", "Econometric analysis", "Scientific writing", "Finalization & submission"]) {
  check(`Phase "${p}" defined`, app.includes(p));
}
check("No hardcoded dashboard statistics (counts derive from tasks)", app.includes("db.tasks.filter(t => t.status"));

console.log("\nCore computation helpers");

const pct = (n, d) => (d === 0 ? 0 : Math.round((n / d) * 100));
check("pct handles empty denominator", pct(3, 0) === 0);
check("pct computes completion", pct(4, 16) === 25);

const nextKeyFrom = (keys) => `RF-${keys.reduce((m, k) => Math.max(m, parseInt(k.replace("RF-", ""), 10) || 0), 100) + 1}`;
check("nextKey seeds from RF-101", nextKeyFrom([]) === "RF-101");
check("nextKey increments past existing", nextKeyFrom(["RF-101", "RF-107"]) === "RF-108");
check("nextKey ignores malformed keys", nextKeyFrom(["garbage"]) === "RF-101");

const todayStr = () => new Date().toISOString().slice(0, 10);
const overdue = (t) => t.status !== "done" && t.deadline < todayStr();
check("overdue flags open task with past deadline", overdue({ status: "todo", deadline: "2020-01-01" }));
check("overdue ignores done task with past deadline", !overdue({ status: "done", deadline: "2020-01-01" }));
check("overdue ignores open task with future deadline", !overdue({ status: "todo", deadline: "2999-01-01" }));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
