import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type Status = "todo" | "inprogress" | "inreview" | "blocked" | "done";
type Priority = "critical" | "high" | "medium" | "low";

interface Member { id: string; name: string; role: string; initials: string; color: string; supervisor?: boolean; }

interface Subtask { id: string; title: string; done: boolean; }

interface Task {
  id: string;
  key: string;
  title: string;
  description: string;
  epic: string;
  phase: number;           // 1..8 research phases
  assignee: string;
  reviewer: string;
  priority: Priority;
  status: Status;
  start: string;           // YYYY-MM-DD
  deadline: string;
  estHours: number;
  actualHours: number;
  dependsOn: string[];
  subtasks: Subtask[];
  acceptance: string;
  links: string[];
  comments: { id: string; author: string; text: string; ts: string }[];
  activity: { id: string; text: string; ts: string }[];
}

interface Meeting {
  id: string;
  date: string;
  time: string;
  status: "confirmed" | "proposed" | "held";
  agenda: string;
  progress: string;
  deliverables: string;
  questions: string;
  feedback: string;
  decisions: string;
  followups: { id: string; text: string; done: boolean }[];
}

interface Decision {
  id: string; date: string; title: string; context: string; chosen: string; status: "open" | "decided" | "deferred"; owner: string;
}

interface Hypothesis { id: string; text: string; mechanism: string; status: "proposed" | "supported" | "rejected" | "testing"; taskId?: string; }

interface LitEntry { id: string; authors: string; year: number; title: string; venue: string; contribution: string; relevance: string; status: "to read" | "reading" | "summarized"; taskId?: string; }

interface Dataset { id: string; name: string; source: string; period: string; format: string; access: string; notes: string; taskId?: string; }

interface Experiment {
  id: string; version: number; hypothesis: string; dependent: string; independent: string; controls: string;
  fe: string; sample: string; method: string; dataVersion: string; git: string;
  results: string; interpretation: string; limitations: string; review: "draft" | "in review" | "approved";
  createdAt: string;
}

interface DB {
  users: Member[];
  currentUser: string;
  tasks: Task[];
  meetings: Meeting[];
  decisions: Decision[];
  hypotheses: Hypothesis[];
  literature: LitEntry[];
  datasets: Dataset[];
  experiments: Experiment[];
  notifications: { id: string; text: string; ts: string; read: boolean }[];
  theme: "light" | "dark";
  projectStart: string;
}

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */

const MEMBERS: Member[] = [
  { id: "u1", name: "Murodjon", role: "Researcher · Data & Networks", initials: "MU", color: "#6366f1" },
  { id: "u2", name: "Akhadjon", role: "Researcher · Econometrics", initials: "AK", color: "#0ea5e9" },
  { id: "u3", name: "Jasurjon", role: "Researcher · Literature & Writing", initials: "JA", color: "#10b981" },
  { id: "u4", name: "Supervisor", role: "Read-only supervisor", initials: "SV", color: "#f59e0b", supervisor: true },
];

const PHASES = [
  "Preparation", "Literature review", "Research design", "Data collection & engineering",
  "Production network construction", "Econometric analysis", "Scientific writing", "Finalization & submission",
];

const EPICS = ["Setup & Governance", "Literature", "Research Design", "Data", "Networks", "Empirics", "Writing", "Submission"];

function iso(d: Date) { return d.toISOString().slice(0, 10); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

function seed(): DB {
  const t0 = new Date("2026-11-16");
  const T: Task[] = [];
  const mk = (
    n: number, title: string, phase: number, epic: string, assignee: string, reviewer: string,
    priority: Priority, status: Status, startOff: number, dlOff: number, est: number, act: number,
    dependsOn: string[], acceptance: string, description = ""
  ): Task => {
    const t: Task = {
      id: `t${n}`, key: `RF-${100 + n}`, title, description, epic, phase, assignee, reviewer,
      priority, status, start: iso(addDays(t0, startOff)), deadline: iso(addDays(t0, dlOff)),
      estHours: est, actualHours: act, dependsOn, subtasks: [], acceptance, links: [], comments: [],
      activity: [{ id: `a${n}`, text: "Task created", ts: iso(addDays(t0, startOff)) + "T09:00" }],
    };
    T.push(t); return t;
  };
  const t1 = mk(1, "Set up shared repository and project conventions", 1, "Setup & Governance", "u1", "u1", "high", "done", 0, 3, 6, 7, [], "Repo exists; README documents workflow; branch protection enabled.");
  const t2 = mk(2, "Define research question and scope memo", 1, "Setup & Governance", "u2", "u1", "critical", "done", 0, 4, 8, 9, [], "One-page memo approved by all members; question falsifiable.");
  const t3 = mk(3, "Systematic literature search (embargo, input imports, production networks)", 2, "Literature", "u3", "u1", "critical", "inreview", 3, 12, 16, 13, [t2.id], "≥ 25 papers in literature matrix; search strings documented.");
  const t4 = mk(4, "Write theoretical mechanisms section (upstream import shock propagation)", 2, "Literature", "u3", "u2", "high", "inprogress", 8, 18, 12, 6, [t3.id], "Mechanisms diagram + 4 testable implications.");
  const t5 = mk(5, "Specify identification strategy (event study + input exposure)", 3, "Research Design", "u2", "u1", "critical", "inprogress", 7, 16, 10, 7, [t2.id], "Written spec with assumptions, threats, placebo design.");
  const t6 = mk(6, "Collect 2014 counter-sanctions decree and HS6 tariff lists", 4, "Data", "u1", "u2", "critical", "todo", 14, 24, 10, 0, [t5.id], "Banned-product list coded to HS6 with source citations.");
  const t7 = mk(7, "Obtain trade flow data (UN Comtrade, mirror imports)", 4, "Data", "u1", "u2", "high", "todo", 15, 28, 14, 0, [t6.id], "Cleaned panel 2010-2019 at HS6-country-month level.");
  const t8 = mk(8, "Build input-output matrix and production network (2013 base year)", 5, "Networks", "u2", "u1", "critical", "todo", 30, 48, 24, 0, [t7.id], "Weighted directed network; centrality measures validated against literature.");
  const t9 = mk(9, "Compute upstream exposure measures for each industry", 5, "Networks", "u2", "u1", "high", "todo", 48, 58, 14, 0, [t8.id], "Exposure variables at industry and firm level with documentation.");
  const t10 = mk(10, "Baseline event-study estimation", 6, "Empirics", "u1", "u2", "critical", "todo", 58, 70, 16, 0, [t9.id], "Pre-trends pass; coefficients table with cluster-robust SEs.");
  const t11 = mk(11, "Heterogeneity by network position and upstreamness", 6, "Empirics", "u1", "u2", "high", "todo", 70, 82, 12, 0, [t10.id], "Interaction results consistent with propagation hypothesis.");
  const t12 = mk(12, "Robustness: alternative network weights, placebo dates, donut regions", 6, "Empirics", "u1", "u2", "medium", "todo", 80, 92, 12, 0, [t11.id], "All robustness tables; no result depends on one choice.");
  const t13 = mk(13, "First full draft (intro, lit, data, results)", 7, "Writing", "u3", "u1", "high", "todo", 85, 105, 30, 0, [t11.id], "Complete draft circulated for internal review.");
  const t14 = mk(14, "Internal review round and revisions", 7, "Writing", "u3", "u1", "medium", "todo", 105, 116, 12, 0, [t13.id], "All comments addressed; revision log kept.");
  const t15 = mk(15, "Replication package, code and data documentation", 8, "Submission", "u1", "u2", "high", "todo", 110, 122, 12, 0, [t12.id], "One-click replication; data appendix; disclosure statement.");
  const t16 = mk(16, "Submit to target journal and prepare cover letter", 8, "Submission", "u2", "u1", "medium", "todo", 122, 132, 6, 0, [t14.id, t15.id], "Submission confirmed; acknowledgement received.");
  t1.subtasks = [{ id: "s1", title: "Git repo + branches", done: true }, { id: "s2", title: "Folder structure", done: true }, { id: "s3", title: "Code style guide", done: true }];
  t3.subtasks = [{ id: "s4", title: "Embargo policy literature", done: true }, { id: "s5", title: "Input import dependence", done: true }, { id: "s6", title: "Production networks methods", done: false }, { id: "s7", title: "Write matrix rows", done: false }];
  t5.subtasks = [{ id: "s8", title: "Choose estimator", done: true }, { id: "s9", title: "Define treatment exposure", done: false }];
  t6.subtasks = [{ id: "s10", title: "Government decree 2014 text", done: false }, { id: "s11", title: "HS code mapping", done: false }];
  t8.dependsOn = [t7.id];
  t3.comments = [{ id: "c1", author: "u2", text: "Add Crozet & Hinz (2020) on the embargo gravity results.", ts: "2026-11-25T14:10" }];
  t4.comments = [{ id: "c2", author: "u1", text: "Please separate direct cost channel from network propagation channel.", ts: "2026-11-30T10:45" }];
  t5.status = "blocked";
  t5.activity.push({ id: "a5b", text: "Status set to blocked: awaiting decision D-1 on treatment definition", ts: "2026-12-01T16:20" });

  const today = iso(new Date());

  const meetings: Meeting[] = [
    { id: "m1", date: "2026-12-04", time: "11:00-11:30", status: "confirmed",
      agenda: "Kick-off: scope, data plan, task assignments; review of research question memo.",
      progress: "Phases 1-2 started; research question finalized; lit search underway.",
      deliverables: "Scope memo; repo; task board live.",
      questions: "Do we include Belarus/Kazakhstan re-exports in scope? Supervisor access to tracker?",
      feedback: "", decisions: "", followups: [] },
    { id: "m2", date: "2026-12-11", time: "TBD", status: "proposed",
      agenda: "Literature matrix review; identification strategy sign-off.",
      progress: "", deliverables: "Lit matrix draft; identification memo.", questions: "", feedback: "", decisions: "", followups: [] },
    { id: "m3", date: "2026-12-18", time: "TBD", status: "proposed",
      agenda: "Data collection progress; banned goods HS mapping.",
      progress: "", deliverables: "Banned list coded to HS6.", questions: "", feedback: "", decisions: "", followups: [] },
    { id: "m4", date: "2027-01-08", time: "TBD", status: "proposed",
      agenda: "Production network construction plan; IO matrix choices.",
      progress: "", deliverables: "Network build notebook.", questions: "", feedback: "", decisions: "", followups: [] },
    { id: "m5", date: "2027-01-15", time: "TBD", status: "proposed",
      agenda: "Baseline specification review before estimation begins.",
      progress: "", deliverables: "Specification document v1.", questions: "", feedback: "", decisions: "", followups: [] },
  ];

  const decisions: Decision[] = [
    { id: "d1", date: "2026-12-01", title: "Treatment definition for input import exposure", context: "Should exposure be measured by share of banned upstream inputs in total intermediate use (2013 IO weights) or by pre-2014 import dependence from Comtrade? Each changes identification.", chosen: "", status: "open", owner: "u2" },
    { id: "d2", date: "2026-11-28", title: "Use 2013 input-output table as base year", context: "2013 is the last pre-shock year and avoids anticipation.", chosen: "Use 2013 IO matrix from Rosstat / WIOD-linked table.", status: "decided", owner: "u1" },
  ];

  const hypotheses: Hypothesis[] = [
    { id: "h1", text: "Industries more exposed to banned upstream inputs experienced larger declines in output after August 2014.", mechanism: "Input cost shock raises marginal costs; limited short-run substitution amplifies the effect.", status: "testing", taskId: "t10" },
    { id: "h2", text: "The negative effect propagates to downstream industries through production networks.", mechanism: "Downstream industries face higher input prices from affected suppliers (Leontief/FS-Network propagation).", status: "testing", taskId: "t11" },
    { id: "h3", text: "Import substitution from non-embargo countries offset part of the shock, with stronger offset in homogeneous-goods industries.", mechanism: "Rauch classification: search/traded goods substitute faster.", status: "proposed", taskId: "t12" },
  ];

  const literature: LitEntry[] = [
    { id: "l1", authors: "Crozet, Hinz", year: 2020, title: "Friendly fire: The trade impact of the Russia sanctions and counter-sanctions", venue: "Economic Policy", contribution: "Gravity estimates of embargo effects on bilateral trade", relevance: "Core treatment; embargo pass-through", status: "summarized", taskId: "t3" },
    { id: "l2", authors: "Gopinath et al.", year: 2020, title: "Changing the reference currency for trade pricing", venue: "AER", contribution: "Currency of invoicing and price adjustment", relevance: "Mechanism for price pass-through", status: "reading", taskId: "t4" },
    { id: "l3", authors: "Acemoglu et al.", year: 2012, title: "The network origins of aggregate fluctuations", venue: "Econometrica", contribution: "Production network propagation framework", relevance: "Theoretical backbone for network effects", status: "summarized", taskId: "t4" },
    { id: "l4", authors: "Liu", year: 2019, title: "Industrial policies in production networks", venue: "QJE", contribution: "Upstream shock propagation in Chinese IO networks", relevance: "Empirical strategy analogue", status: "to read", taskId: "t5" },
  ];

  const datasets: Dataset[] = [
    { id: "ds1", name: "UN Comtrade bilateral imports", source: "comtrade.un.org", period: "2010-2019, monthly, HS6", format: "CSV", access: "Premium API key (Murodjon)", notes: "Use mirror imports from reporter Russia to reduce missingness.", taskId: "t7" },
    { id: "ds2", name: "2014 counter-sanctions decree (RF Government Decree No. 560)", source: "government.ru", period: "2014-08-06", format: "PDF", access: "Public", notes: "Annex contains banned product list; code to HS6.", taskId: "t6" },
    { id: "ds3", name: "Russia input-output table 2013", source: "Rosstat / WIOD", period: "2013", format: "XLSX", access: "Public download", notes: "Symmetric industry-by-industry table; base for network.", taskId: "t8" },
  ];

  const experiments: Experiment[] = [
    { id: "e1", version: 2, hypothesis: "h1", dependent: "Log output by industry-month", independent: "Banned input share × Post-2014m8", controls: "Industry size, capital intensity, pre-trend", fe: "Industry and month FE; region×month where applicable",
      sample: "Russian industries 2010-2019, excluding food retail", method: "Two-way fixed effects event study", dataVersion: "comtrade_v3_2026-11", git: "a1b2c3d",
      results: "Baseline coefficient -0.11***; pre-trends flat.", interpretation: "Consistent with a negative input cost shock of meaningful magnitude.", limitations: "No firm-level data yet; substitution margin imperfect.", review: "in review", createdAt: "2026-11-29" },
    { id: "e1", version: 1, hypothesis: "h1", dependent: "Log output by industry-month", independent: "Banned dummy × Post", controls: "None", fe: "Industry and month FE",
      sample: "Russian industries 2010-2019", method: "Diff-in-diff", dataVersion: "comtrade_v1_2026-11-20", git: "9911aa2",
      results: "Coefficient -0.07*", interpretation: "Suggestive negative effect.", limitations: "No continuous exposure; weak design.", review: "superseded", createdAt: "2026-11-20" },
  ];

  return {
    users: MEMBERS, currentUser: "u1", tasks: T, meetings, decisions, hypotheses, literature, datasets, experiments,
    notifications: [
      { id: "n1", text: "RF-105 was marked blocked pending decision D-1.", ts: "2026-12-01T16:20", read: false },
      { id: "n2", text: "Supervisor meeting confirmed for Dec 4, 11:00-11:30.", ts: "2026-11-28T09:00", read: false },
    ],
    theme: "light", projectStart: "2026-11-16",
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const LS_KEY = "researchflow-db-v1";

function load(): DB {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const db = JSON.parse(raw) as DB;
      if (db && db.tasks && db.users) return db;
    }
  } catch { /* fall through */ }
  return seed();
}

function save(db: DB) { try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch { /* quota */ } }

const STATUS_LABEL: Record<Status, string> = { todo: "To do", inprogress: "In progress", inreview: "In review", blocked: "Blocked", done: "Done" };
const COLUMNS: Status[] = ["todo", "inprogress", "inreview", "blocked", "done"];
const PRIORITY_STYLE: Record<Priority, string> = {
  critical: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  high: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  medium: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  low: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
};
const STATUS_STYLE: Record<Status, string> = {
  todo: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  inprogress: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  inreview: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  blocked: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  done: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

function fmtDate(s: string) { return s ? s.slice(5).replace("-", "/") : ""; }
function todayStr() { return new Date().toISOString().slice(0, 10); }

function nextKey(tasks: Task[]) { const max = tasks.reduce((m, t) => Math.max(m, parseInt(t.key.replace("RF-", ""), 10) || 0), 100); return `RF-${max + 1}`; }
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

/* ------------------------------------------------------------------ */
/* Root app                                                            */
/* ------------------------------------------------------------------ */

export default function App() {
  const [db, setDb] = useState<DB>(load);
  const [view, setView] = useState<"dashboard" | "board" | "roadmap" | "meetings" | "workspace" | "experiments" | "settings">("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [openTask, setOpenTask] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => { save(db); }, [db]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", db.theme === "dark");
  }, [db.theme]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (e.key === "/" && !typing) { e.preventDefault(); document.getElementById("global-search")?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isSupervisor = db.users.find(u => u.id === db.currentUser)?.supervisor ?? false;
  const canEdit = !isSupervisor;

  const update = useCallback((fn: (d: DB) => void) => {
    setDb(prev => { const next = JSON.parse(JSON.stringify(prev)) as DB; fn(next); return next; });
  }, []);

  const me = db.users.find(u => u.id === db.currentUser)!;

  /* ---------------- notifications generated from data ---------------- */
  const alerts = useMemo(() => {
    const list: { text: string; kind: "overdue" | "blocked" | "dep" | "deadline" }[] = [];
    const today = todayStr();
    for (const t of db.tasks) {
      if (t.status !== "done" && t.deadline < today) list.push({ text: `${t.key} is overdue (due ${t.deadline})`, kind: "overdue" });
      if (t.status === "blocked") list.push({ text: `${t.key} is blocked: ${t.title}`, kind: "blocked" });
      const missing = t.dependsOn.filter(id => db.tasks.find(x => x.id === id && x.status !== "done"));
      if (missing.length && t.status !== "done") list.push({ text: `${t.key} depends on incomplete ${missing.map(id => db.tasks.find(x => x.id === id)?.key).join(", ")}`, kind: "dep" });
    }
    for (const m of db.meetings) if (m.status === "confirmed" && m.date >= today) list.push({ text: `Supervisor meeting ${m.date} ${m.time}`, kind: "deadline" });
    return list;
  }, [db.tasks, db.meetings]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return {
      tasks: db.tasks.filter(t => (t.title + t.description + t.key).toLowerCase().includes(q)).slice(0, 6),
      meetings: db.meetings.filter(m => m.agenda.toLowerCase().includes(q)).slice(0, 3),
      decisions: db.decisions.filter(d => d.title.toLowerCase().includes(q)).slice(0, 3),
    };
  }, [search, db]);

  /* ---------------------------- render ---------------------------- */
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* top bar */}
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-2.5 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90">
        <button className="rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => setSidebarOpen(o => !o)} aria-label="Toggle sidebar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">RF</div>
          <span className="hidden font-semibold sm:block">ResearchFlow</span>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks, meetings, decisions…  (press /)"
            className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-gray-700 dark:bg-gray-800 dark:focus:ring-indigo-900"
            onKeyDown={e => { if (e.key === "Escape") setSearch(""); }} id="global-search" />
          {searchResults && (
            <div className="absolute left-0 right-0 top-10 z-50 rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">
              {searchResults.tasks.length === 0 && searchResults.meetings.length === 0 && searchResults.decisions.length === 0 && (
                <div className="p-2 text-sm text-gray-500">No results.</div>)}
              {searchResults.tasks.map(t => (
                <button key={t.id} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => { setOpenTask(t.id); setSearch(""); }}>
                  <span className="font-mono text-xs text-indigo-500">{t.key}</span> {t.title}
                </button>))}
              {searchResults.meetings.map(m => (
                <button key={m.id} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => { setView("meetings"); setSearch(""); }}>Meeting {m.date}: {m.agenda.slice(0, 60)}</button>))}
              {searchResults.decisions.map(d => (
                <button key={d.id} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => { setView("workspace"); setSearch(""); }}>Decision: {d.title}</button>))}
            </div>)}
        </div>
        <div className="relative">
          <button className="relative rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => { setNotifOpen(o => !o); if (!notifOpen) update(d => { d.notifications.forEach(n => n.read = true); }); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/></svg>
            {db.notifications.some(n => !n.read) && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 z-50 w-80 rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">
              <div className="px-2 py-1 text-xs font-semibold text-gray-500">Notifications & alerts</div>
              {alerts.map((a, i) => (
                <div key={i} className="flex gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${a.kind === "overdue" ? "bg-red-500" : a.kind === "blocked" ? "bg-orange-500" : a.kind === "dep" ? "bg-amber-500" : "bg-indigo-500"}`} />
                  {a.text}
                </div>))}
              {db.notifications.slice(-5).map(n => (
                <div key={n.id} className="rounded-lg px-2 py-1.5 text-sm text-gray-500 dark:text-gray-400">{n.text}</div>))}
            </div>)}
        </div>
        <button className="rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => update(d => { d.theme = d.theme === "dark" ? "light" : "dark"; })} aria-label="Toggle theme">
          {db.theme === "dark" ? "☀️" : "🌙"}
        </button>
        <select value={db.currentUser} onChange={e => update(d => { d.currentUser = e.target.value; })}
          className="rounded-lg border border-gray-300 bg-gray-50 px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-800">
          {db.users.map(u => <option key={u.id} value={u.id}>{u.name}{u.supervisor ? " (read-only)" : ""}</option>)}
        </select>
      </header>

      <div className="flex">
        {/* sidebar */}
        <aside className={`${sidebarOpen ? "w-56" : "w-14"} shrink-0 border-r border-gray-200 bg-white transition-all dark:border-gray-800 dark:bg-gray-900 min-h-[calc(100vh-49px)]`}>
          <nav className="flex flex-col gap-1 p-2">
            {([
              ["dashboard", "Dashboard", "M3 12l9-9 9 9M5 10v10h14V10"],
              ["board", "Kanban board", "M4 4h16v16H4zM9 4v16M15 4v16"],
              ["roadmap", "Academic roadmap", "M3 5h18M6 5v14M12 5v10M18 5v6"],
              ["meetings", "Supervisor meetings", "M8 2v4M16 2v4M3 8h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"],
              ["workspace", "Research workspace", "M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z"],
              ["experiments", "Experiment tracker", "M9 3h6M10 3v6l-6 9a2 2 0 002 3h12a2 2 0 002-3l-6-9V3"],
              ["settings", "Import / Export", "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"],
            ] as const).map(([v, label, path]) => (
              <button key={v} onClick={() => setView(v)}
                className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium ${view === v ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"}`}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0"><path d={path} /></svg>
                {sidebarOpen && label}
              </button>))}
          </nav>
          {sidebarOpen && (
            <div className="mt-4 border-t border-gray-200 px-4 py-3 text-xs text-gray-500 dark:border-gray-800">
              <div className="font-semibold text-gray-700 dark:text-gray-300">Current project</div>
              <div className="mt-1">Russia's 2014 Food Embargo, Upstream Input Imports and Production Networks</div>
              <div className="mt-2">Current phase: <span className="font-medium text-indigo-600 dark:text-indigo-400">{PHASES[currentPhase(db) - 1] ?? PHASES[0]}</span></div>
              <div className="mt-2">Signed in as {me.name}</div>
            </div>)}
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-6">
          {view === "dashboard" && <Dashboard db={db} alerts={alerts} onOpenTask={setOpenTask} setView={setView} />}
          {view === "board" && <Board db={db} update={update} onOpenTask={setOpenTask} canEdit={canEdit} />}
          {view === "roadmap" && <Roadmap db={db} onOpenTask={setOpenTask} canEdit={canEdit} update={update} />}
          {view === "meetings" && <Meetings db={db} update={update} canEdit={canEdit} onConvert={(m, text) => {
            update(d => {
              const n = d.tasks.length + 1;
              const t: Task = { id: uid(), key: nextKey(d.tasks), title: text, description: `From supervisor feedback at meeting ${m.date}.`, epic: "Setup & Governance", phase: Math.min(8, currentPhase(d)), assignee: d.currentUser, reviewer: "u1", priority: "high", status: "todo", start: todayStr(), deadline: iso(addDays(new Date(), 10)), estHours: 6, actualHours: 0, dependsOn: [], subtasks: [], acceptance: "Feedback addressed.", links: [], comments: [], activity: [{ id: uid(), text: "Created from supervisor feedback", ts: todayStr() }] };
              d.tasks.push(t);
              const mt = d.meetings.find(x => x.id === m.id); if (mt) mt.followups.push({ id: uid(), text, done: false });
              d.notifications.push({ id: uid(), text: `${t.key} created from supervisor feedback: ${text}`, ts: new Date().toISOString().slice(0, 16), read: false });
            });
          }} />}
          {view === "workspace" && <Workspace db={db} update={update} canEdit={canEdit} />}
          {view === "experiments" && <Experiments db={db} update={update} canEdit={canEdit} />}
          {view === "settings" && <Settings db={db} update={update} />}
        </main>
      </div>

      {openTask && <TaskDialog id={openTask} db={db} update={update} onClose={() => setOpenTask(null)} canEdit={canEdit} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared small components                                             */
/* ------------------------------------------------------------------ */

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 ${className}`}>{children}</div>;
}

function Badge({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

function currentPhase(db: DB): number {
  const active = db.tasks.filter(t => t.status !== "done");
  if (active.length === 0) return 8;
  return Math.min(...active.map(t => t.phase));
}

function pct(n: number, d: number) { return d === 0 ? 0 : Math.round((n / d) * 100); }

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

function Dashboard({ db, alerts, onOpenTask, setView }: { db: DB; alerts: { text: string; kind: string }[]; onOpenTask: (id: string) => void; setView: (v: any) => void }) {
  const total = db.tasks.length;
  const done = db.tasks.filter(t => t.status === "done").length;
  const overdue = db.tasks.filter(t => t.status !== "done" && t.deadline < todayStr()).length;
  const blocked = db.tasks.filter(t => t.status === "blocked").length;
  const completion = pct(done, total);
  const phase = currentPhase(db);
  const today = todayStr();

  const workload = db.users.filter(u => !u.supervisor).map(u => {
    const mine = db.tasks.filter(t => t.assignee === u.id);
    return {
      name: u.name, color: u.color,
      open: mine.filter(t => t.status !== "done").length,
      hours: mine.filter(t => t.status !== "done").reduce((s, t) => s + t.estHours - t.actualHours, 0),
      total: mine.length,
    };
  });

  const statusData = COLUMNS.map(s => ({ name: STATUS_LABEL[s], value: db.tasks.filter(t => t.status === s).length }));
  const COLORS = ["#94a3b8", "#3b82f6", "#8b5cf6", "#ef4444", "#10b981"];

  const upcoming = db.meetings.filter(m => m.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const deadlines = db.tasks.filter(t => t.status !== "done" && t.deadline >= today).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5);
  const openDecisions = db.decisions.filter(d => d.status === "open");
  const recent = db.tasks.flatMap(t => t.activity.map(a => ({ ...a, task: t }))).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 6);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Project dashboard</h1>
        <p className="text-sm text-gray-500">Russia's 2014 Food Embargo, Upstream Input Imports and Production Networks</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <Card><div className="text-xs text-gray-500">Completion</div><div className="mt-1 text-2xl font-bold">{completion}%</div>
          <div className="mt-2 h-1.5 rounded bg-gray-200 dark:bg-gray-800"><div className="h-1.5 rounded bg-indigo-500" style={{ width: `${completion}%` }} /></div></Card>
        <Card><div className="text-xs text-gray-500">Total tasks</div><div className="mt-1 text-2xl font-bold">{total}</div><div className="mt-1 text-xs text-gray-400">{done} done</div></Card>
        <Card className={overdue ? "border-red-300 dark:border-red-800" : ""}><div className="text-xs text-gray-500">Overdue</div><div className={`mt-1 text-2xl font-bold ${overdue ? "text-red-600" : ""}`}>{overdue}</div></Card>
        <Card className={blocked ? "border-orange-300 dark:border-orange-800" : ""}><div className="text-xs text-gray-500">Blocked</div><div className={`mt-1 text-2xl font-bold ${blocked ? "text-orange-600" : ""}`}>{blocked}</div></Card>
        <Card><div className="text-xs text-gray-500">Current phase</div><div className="mt-1 text-sm font-semibold leading-tight">{phase}. {PHASES[phase - 1]}</div></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-2 font-semibold">Upcoming deadlines</div>
          <div className="space-y-1.5">
            {deadlines.map(t => (
              <button key={t.id} onClick={() => onOpenTask(t.id)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
                <span><span className="font-mono text-xs text-indigo-500">{t.key}</span> {t.title}</span>
                <span className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">{fmtDate(t.deadline)}</span>
                  {t.deadline < today && <Badge className={PRIORITY_STYLE.critical}>overdue</Badge>}
                </span>
              </button>))}
            {deadlines.length === 0 && <div className="text-sm text-gray-500">No upcoming deadlines.</div>}
          </div>
          <div className="mb-2 mt-4 font-semibold">Next supervisor meetings</div>
          <div className="space-y-1.5">
            {upcoming.map(m => (
              <button key={m.id} onClick={() => setView("meetings")} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
                <span>{new Date(m.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {m.time}</span>
                <Badge className={m.status === "confirmed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}>{m.status}</Badge>
              </button>))}
          </div>
          <div className="mb-2 mt-4 font-semibold">Outstanding research decisions</div>
          {openDecisions.length === 0 && <div className="text-sm text-gray-500">None.</div>}
          <div className="space-y-1.5">
            {openDecisions.map(d => (
              <div key={d.id} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm dark:border-amber-900 dark:bg-amber-950/40">
                <span className="font-medium">{d.title}</span> <span className="text-xs text-gray-500">owner {db.users.find(u => u.id === d.owner)?.name}</span>
              </div>))}
          </div>
        </Card>

        <Card>
          <div className="mb-2 font-semibold">Workload by member</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={workload}>
              <XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip />
              <Bar dataKey="open" name="Open tasks" radius={[4, 4, 0, 0]}>
                {workload.map((w, i) => <Cell key={i} fill={w.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-2">
            {workload.map(w => (
              <div key={w.name} className="text-xs">
                <div className="flex justify-between"><span style={{ color: w.color }} className="font-medium">{w.name}</span><span>{w.hours}h remaining / {w.open} open</span></div>
              </div>))}
          </div>
          <div className="mb-2 mt-4 font-semibold">Status distribution</div>
          <ResponsiveContainer width="100%" height={150}>
            <PieChart>
              <Pie data={statusData.filter(s => s.value > 0)} dataKey="value" nameKey="name" innerRadius={35} outerRadius={60} paddingAngle={2}>
                {statusData.filter(s => s.value > 0).map((s, i) => <Cell key={i} fill={COLORS[COLUMNS.findIndex(c => STATUS_LABEL[c] === s.name)]} />)}
              </Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-2 font-semibold">Recent activity</div>
          <div className="space-y-2">
            {recent.map(a => (
              <button key={a.id} onClick={() => onOpenTask(a.task.id)} className="block w-full rounded-lg px-2 py-1 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800">
                <span className="font-mono text-xs text-indigo-500">{a.task.key}</span> {a.text}
                <span className="ml-2 text-xs text-gray-400">{a.ts.slice(0, 16).replace("T", " ")}</span>
              </button>))}
          </div>
        </Card>
        <Card>
          <div className="mb-2 font-semibold">Alerts & reminders</div>
          <div className="space-y-1.5">
            {alerts.length === 0 && <div className="text-sm text-gray-500">Nothing needs attention.</div>}
            {alerts.slice(0, 8).map((a, i) => (
              <div key={i} className={`rounded-lg px-3 py-2 text-sm ${a.kind === "overdue" ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300" : a.kind === "blocked" ? "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300" : a.kind === "dep" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300" : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"}`}>{a.text}</div>))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kanban board                                                        */
/* ------------------------------------------------------------------ */

function Board({ db, update, onOpenTask, canEdit }: { db: DB; update: (fn: (d: DB) => void) => void; onOpenTask: (id: string) => void; canEdit: boolean }) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const [creating, setCreating] = useState(false);
  const [filterAssignee, setFilterAssignee] = useState("all");
  const [filterPhase, setFilterPhase] = useState("all");

  const filtered = db.tasks.filter(t =>
    (filterAssignee === "all" || t.assignee === filterAssignee) && (filterPhase === "all" || String(t.phase) === filterPhase));

  const drop = (status: Status) => {
    if (!dragId || !canEdit) return;
    update(d => {
      const t = d.tasks.find(x => x.id === dragId);
      if (!t || t.status === status) return;
      // dependency warning when moving to done
      const incomplete = t.dependsOn.map(id => d.tasks.find(x => x.id === id)).filter(x => x && x.status !== "done");
      if (status === "done" && incomplete.length > 0) {
        const ok = window.confirm(`Prerequisite tasks incomplete: ${incomplete.map(x => x!.key).join(", ")}. Move anyway?`);
        if (!ok) return;
      }
      t.activity.push({ id: uid(), text: `Status: ${STATUS_LABEL[t.status]} → ${STATUS_LABEL[status]}`, ts: new Date().toISOString().slice(0, 16) });
      t.status = status;
    });
    setDragId(null); setOverCol(null);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Kanban board</h1>
        <select value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-800">
          <option value="all">All assignees</option>
          {db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select value={filterPhase} onChange={e => setFilterPhase(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-800">
          <option value="all">All phases</option>
          {PHASES.map((p, i) => <option key={i} value={i + 1}>{i + 1}. {p}</option>)}
        </select>
        {canEdit && <button onClick={() => setCreating(true)} className="ml-auto rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">+ New task</button>}
        {!canEdit && <Badge className="ml-auto bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">Supervisor: read-only</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {COLUMNS.map(col => {
          const colTasks = filtered.filter(t => t.status === col);
          return (
            <div key={col}
              onDragOver={e => { e.preventDefault(); setOverCol(col); }}
              onDragLeave={() => setOverCol(c => (c === col ? null : c))}
              onDrop={() => drop(col)}
              className={`rounded-xl border p-2 ${overCol === col ? "border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30" : "border-gray-200 bg-gray-100/60 dark:border-gray-800 dark:bg-gray-900/60"}`}>
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">{STATUS_LABEL[col]}</span>
                <span className="rounded-full bg-gray-200 px-1.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">{colTasks.length}</span>
              </div>
              <div className="flex min-h-[80px] flex-col gap-2">
                {colTasks.map(t => <TaskCard key={t.id} t={t} db={db} onOpen={() => onOpenTask(t.id)} onDragStart={() => setDragId(t.id)} canEdit={canEdit} />)}
              </div>
            </div>);
        })}
      </div>

      {creating && <NewTaskDialog db={db} update={update} onClose={() => setCreating(false)} />}
    </div>
  );
}

function TaskCard({ t, db, onOpen, onDragStart, canEdit }: { t: Task; db: DB; onOpen: () => void; onDragStart: () => void; canEdit: boolean }) {
  const overdue = t.status !== "done" && t.deadline < todayStr();
  const assignee = db.users.find(u => u.id === t.assignee);
  const subDone = t.subtasks.filter(s => s.done).length;
  const depOpen = t.dependsOn.filter(id => db.tasks.find(x => x.id === id)?.status !== "done");
  return (
    <div draggable={canEdit} onDragStart={onDragStart} onClick={onOpen}
      className="cursor-pointer rounded-lg border border-gray-200 bg-white p-2.5 text-sm shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-indigo-500">{t.key}</span>
        <Badge className={PRIORITY_STYLE[t.priority]}>{t.priority}</Badge>
      </div>
      <div className="mt-1 font-medium leading-snug">{t.title}</div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
        <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{t.epic}</Badge>
        <span>P{t.phase}</span>
        <span>· {t.actualHours}/{t.estHours}h</span>
      </div>
      {t.subtasks.length > 0 && (
        <div className="mt-2 h-1 rounded bg-gray-200 dark:bg-gray-800">
          <div className="h-1 rounded bg-emerald-500" style={{ width: `${pct(subDone, t.subtasks.length)}%` }} />
        </div>)}
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-500">due {fmtDate(t.deadline)}</span>
        <span className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: assignee?.color }}>{assignee?.initials}</span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {overdue && <Badge className={PRIORITY_STYLE.critical}>overdue</Badge>}
        {t.status !== "blocked" && depOpen.length > 0 && <Badge className={PRIORITY_STYLE.high}>⏳ blocked by {depOpen.map(id => db.tasks.find(x => x.id === id)?.key).join(", ")}</Badge>}
      </div>
    </div>
  );
}

function NewTaskDialog({ db, update, onClose }: { db: DB; update: (fn: (d: DB) => void) => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [phase, setPhase] = useState("1");
  const [epic, setEpic] = useState(EPICS[0]);
  const [assignee, setAssignee] = useState(db.currentUser);
  const [priority, setPriority] = useState<Priority>("medium");
  const [deadline, setDeadline] = useState(iso(addDays(new Date(), 14)));
  const [est, setEst] = useState("8");
  return (
    <Modal title="New task" onClose={onClose}>
      <Field label="Title"><input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Description"><textarea className={inputCls} rows={2} value={desc} onChange={e => setDesc(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Phase"><select className={inputCls} value={phase} onChange={e => setPhase(e.target.value)}>{PHASES.map((p, i) => <option key={i} value={i + 1}>{i + 1}. {p}</option>)}</select></Field>
        <Field label="Epic"><select className={inputCls} value={epic} onChange={e => setEpic(e.target.value)}>{EPICS.map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Assignee"><select className={inputCls} value={assignee} onChange={e => setAssignee(e.target.value)}>{db.users.filter(u => !u.supervisor).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
        <Field label="Priority"><select className={inputCls} value={priority} onChange={e => setPriority(e.target.value as Priority)}>{["critical", "high", "medium", "low"].map(p => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Deadline"><input type="date" className={inputCls} value={deadline} onChange={e => setDeadline(e.target.value)} /></Field>
        <Field label="Estimated hours"><input type="number" className={inputCls} value={est} onChange={e => setEst(e.target.value)} /></Field>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700">Cancel</button>
        <button disabled={!title.trim()} onClick={() => {
          update(d => { d.tasks.push({ id: uid(), key: nextKey(d.tasks), title: title.trim(), description: desc, epic, phase: Number(phase), assignee, reviewer: assignee, priority, status: "todo", start: todayStr(), deadline, estHours: Number(est) || 0, actualHours: 0, dependsOn: [], subtasks: [], acceptance: "", links: [], comments: [], activity: [{ id: uid(), text: "Task created", ts: new Date().toISOString().slice(0, 16) }] }); });
          onClose();
        }} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">Create task</button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Task detail dialog                                                  */
/* ------------------------------------------------------------------ */

function TaskDialog({ id, db, update, onClose, canEdit }: { id: string; db: DB; update: (fn: (d: DB) => void) => void; onClose: () => void; canEdit: boolean }) {
  const t = db.tasks.find(x => x.id === id);
  const [comment, setComment] = useState("");
  const [hours, setHours] = useState<string>(String(t?.actualHours ?? 0));
  const [subText, setSubText] = useState("");
  if (!t) return null;
  const me = db.users.find(u => u.id === db.currentUser)!;
  const depOpen = t.dependsOn.map(tid => db.tasks.find(x => x.id === tid)).filter(x => x && x.status !== "done");
  const set = (fn: (task: Task) => void) => update(d => { const task = d.tasks.find(x => x.id === id); if (task) { fn(task); task.activity.push({ id: uid(), text: "Task updated", ts: new Date().toISOString().slice(0, 16) }); } });

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onClick={onClose}>
      <div className="mt-8 w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-indigo-500">{t.key} · {t.epic} · Phase {t.phase} ({PHASES[t.phase - 1]})</div>
            <input value={t.title} disabled={!canEdit} onChange={e => set(x => { x.title = e.target.value; })}
              className="mt-1 w-full bg-transparent text-lg font-semibold outline-none focus:bg-gray-50 dark:focus:bg-gray-800" />
          </div>
          <button onClick={onClose} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-800">✕</button>
        </div>

        {depOpen.length > 0 && (
          <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            ⚠ Prerequisite tasks incomplete: {depOpen.map(x => x!.key).join(", ")}. This task cannot sensibly start before they finish.
          </div>)}

        <textarea value={t.description} disabled={!canEdit} onChange={e => set(x => { x.description = e.target.value; })} rows={2} placeholder="Description"
          className={`${inputCls} mt-3`} />

        <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <Field label="Status"><select className={inputCls} disabled={!canEdit} value={t.status} onChange={e => set(x => { x.status = e.target.value as Status; })}>{COLUMNS.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></Field>
          <Field label="Priority"><select className={inputCls} disabled={!canEdit} value={t.priority} onChange={e => set(x => { x.priority = e.target.value as Priority; })}>{["critical", "high", "medium", "low"].map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Assignee"><select className={inputCls} disabled={!canEdit} value={t.assignee} onChange={e => set(x => { x.assignee = e.target.value; })}>{db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Reviewer"><select className={inputCls} disabled={!canEdit} value={t.reviewer} onChange={e => set(x => { x.reviewer = e.target.value; })}>{db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Start"><input type="date" className={inputCls} disabled={!canEdit} value={t.start} onChange={e => set(x => { x.start = e.target.value; })} /></Field>
          <Field label="Deadline"><input type="date" className={inputCls} disabled={!canEdit} value={t.deadline} onChange={e => set(x => { x.deadline = e.target.value; })} /></Field>
          <Field label="Est. hours"><input type="number" className={inputCls} disabled={!canEdit} value={t.estHours} onChange={e => set(x => { x.estHours = Number(e.target.value); })} /></Field>
          <Field label="Actual hours"><input type="number" className={inputCls} disabled={!canEdit} value={hours} onChange={e => setHours(e.target.value)} onBlur={() => set(x => { x.actualHours = Number(hours) || 0; })} /></Field>
        </div>

        <div className="mt-4">
          <div className="mb-1 text-sm font-semibold">Dependencies</div>
          <div className="flex flex-wrap gap-1.5">
            {t.dependsOn.map(depId => {
              const dep = db.tasks.find(x => x.id === depId);
              if (!dep) return null;
              return <Badge key={depId} className={dep.status === "done" ? STATUS_STYLE.done : STATUS_STYLE.blocked}>{dep.key}: {STATUS_LABEL[dep.status]}</Badge>;
            })}
            {t.dependsOn.length === 0 && <span className="text-sm text-gray-500">None.</span>}
          </div>
          {canEdit && (
            <select className={`${inputCls} mt-2`} value="" onChange={e => { if (e.target.value) set(x => { if (!x.dependsOn.includes(e.target.value)) x.dependsOn.push(e.target.value); }); }}>
              <option value="">+ Add dependency…</option>
              {db.tasks.filter(x => x.id !== id && !t.dependsOn.includes(x.id)).map(x => <option key={x.id} value={x.id}>{x.key} {x.title}</option>)}
            </select>)}
        </div>

        <div className="mt-4">
          <div className="mb-1 text-sm font-semibold">Subtasks</div>
          {t.subtasks.map(s => (
            <label key={s.id} className="flex items-center gap-2 py-0.5 text-sm">
              <input type="checkbox" disabled={!canEdit} checked={s.done} onChange={() => set(x => { const st = x.subtasks.find(y => y.id === s.id); if (st) st.done = !st.done; })} />
              <span className={s.done ? "line-through text-gray-400" : ""}>{s.title}</span>
            </label>))}
          {canEdit && (
            <div className="mt-1 flex gap-2">
              <input className={inputCls} placeholder="New subtask…" value={subText} onChange={e => setSubText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && subText.trim()) { set(x => { x.subtasks.push({ id: uid(), title: subText.trim(), done: false }); }); setSubText(""); } }} />
            </div>)}
        </div>

        <div className="mt-4">
          <div className="mb-1 text-sm font-semibold">Acceptance criteria</div>
          <textarea className={inputCls} rows={2} disabled={!canEdit} value={t.acceptance} onChange={e => set(x => { x.acceptance = e.target.value; })} />
        </div>

        <div className="mt-4">
          <div className="mb-1 text-sm font-semibold">Comments</div>
          <div className="space-y-2">
            {t.comments.map(c => {
              const a = db.users.find(u => u.id === c.author);
              return (
                <div key={c.id} className="rounded-lg bg-gray-50 p-2 text-sm dark:bg-gray-800">
                  <span className="font-medium" style={{ color: a?.color }}>{a?.name}</span>
                  <span className="ml-2 text-xs text-gray-400">{c.ts.replace("T", " ")}</span>
                  <div>{c.text}</div>
                </div>);
            })}
            {t.comments.length === 0 && <div className="text-sm text-gray-500">No comments yet.</div>}
          </div>
          {canEdit && (
            <div className="mt-2 flex gap-2">
              <input className={inputCls} placeholder={`Comment as ${me.name}…`} value={comment} onChange={e => setComment(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && comment.trim()) { set(x => { x.comments.push({ id: uid(), author: db.currentUser, text: comment.trim(), ts: new Date().toISOString().slice(0, 16) }); }); setComment(""); } }} />
              <button className="rounded-lg bg-indigo-600 px-3 text-sm text-white" onClick={() => { if (comment.trim()) { set(x => { x.comments.push({ id: uid(), author: db.currentUser, text: comment.trim(), ts: new Date().toISOString().slice(0, 16) }); }); setComment(""); } }}>Post</button>
            </div>)}
        </div>

        <div className="mt-4">
          <div className="mb-1 text-sm font-semibold">Activity history</div>
          <div className="space-y-1 text-xs text-gray-500">
            {[...t.activity].reverse().map(a => <div key={a.id}>{a.ts.replace("T", " ")} · {a.text}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Roadmap (Gantt)                                                     */
/* ------------------------------------------------------------------ */

function Roadmap({ db, onOpenTask, canEdit, update }: { db: DB; onOpenTask: (id: string) => void; canEdit: boolean; update: (fn: (d: DB) => void) => void }) {
  const [gran, setGran] = useState<"week" | "day">("week");
  const [showDeps, setShowDeps] = useState(true);

  const tasks = [...db.tasks].sort((a, b) => a.phase - b.phase || a.start.localeCompare(b.start));
  const dates = tasks.flatMap(t => [t.start, t.deadline]);
  const minD = dates.reduce((a, b) => (a < b ? a : b));
  const maxD = dates.reduce((a, b) => (a > b ? a : b));
  const start = new Date(minD + "T00:00"); start.setDate(start.getDate() - start.getDay() + 1); // Monday
  const end = new Date(maxD + "T00:00");
  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 7);
  const colW = gran === "week" ? 90 : 26;

  const dayIndex = (d: string) => Math.round((new Date(d + "T00:00").getTime() - start.getTime()) / 86400000);

  const ticks: { label: string; offset: number; days: number }[] = [];
  if (gran === "week") {
    for (let d = 0; d < totalDays; d += 7) {
      const dt = addDays(start, d);
      ticks.push({ label: `W${iso(dt).slice(5).replace("-", "/")}`, offset: d, days: 7 });
    }
  } else {
    for (let d = 0; d < totalDays; d++) ticks.push({ label: String(addDays(start, d).getDate()), offset: d, days: 1 });
  }

  const barLeft = (t: Task) => dayIndex(t.start) * (gran === "week" ? colW / 7 : colW);
  const barW = (t: Task) => Math.max(6, (dayIndex(t.deadline) - dayIndex(t.start) + 1) * (gran === "week" ? colW / 7 : colW));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Academic roadmap</h1>
        <div className="flex rounded-lg border border-gray-300 dark:border-gray-700">
          {(["week", "day"] as const).map(g => (
            <button key={g} onClick={() => setGran(g)} className={`px-3 py-1 text-sm capitalize ${gran === g ? "bg-indigo-600 text-white" : ""}`}>{g}</button>))}
        </div>
        <label className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
          <input type="checkbox" checked={showDeps} onChange={e => setShowDeps(e.target.checked)} /> Dependencies
        </label>
        <span className="ml-auto text-xs text-gray-500">Click a bar to open the task; edit dates in the task dialog.</span>
      </div>

      <Card className="overflow-x-auto">
        <div style={{ width: 280 + totalDays * (gran === "week" ? colW / 7 : colW) }}>
          {/* header */}
          <div className="flex">
            <div className="w-[280px] shrink-0 border-b border-gray-200 pb-1 pr-2 text-xs font-semibold text-gray-500 dark:border-gray-800">Phase / task</div>
            <div className="relative flex-1 border-b border-gray-200 dark:border-gray-800" style={{ height: 22 }}>
              {ticks.map((tk, i) => (
                <div key={i} className="absolute top-0 border-l border-gray-200 pl-1 text-[10px] text-gray-400 dark:border-gray-800" style={{ left: tk.offset * (gran === "week" ? colW / 7 : colW), height: "100%" }}>{tk.label}</div>))}
            </div>
          </div>
          {/* rows */}
          <div className="relative">
            {tasks.map(t => {
              const assignee = db.users.find(u => u.id === t.assignee);
              const phaseColor = ["#6366f1", "#0ea5e9", "#14b8a6", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7"][t.phase - 1];
              const late = t.status !== "done" && t.deadline < todayStr();
              return (
                <div key={t.id} className="group flex items-center" style={{ height: 34 }}>
                  <div className="w-[280px] shrink-0 truncate pr-2 text-sm">
                    <button className="hover:underline" onClick={() => onOpenTask(t.id)}>
                      <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: phaseColor }} />
                      <span className="font-mono text-xs text-indigo-500">{t.key}</span> {t.title}
                    </button>
                  </div>
                  <div className="relative flex-1" style={{ height: "100%" }}>
                    {ticks.map((tk, i) => (
                      <div key={i} className="absolute top-0 border-l border-gray-100 dark:border-gray-800/60" style={{ left: tk.offset * (gran === "week" ? colW / 7 : colW), height: "100%" }} />))}
                    {canEdit && (
                      <input type="date" value={t.deadline} onChange={e => update(d => { const x = d.tasks.find(y => y.id === t.id); if (x) x.deadline = e.target.value; })}
                        className="absolute right-1 top-1 z-10 hidden w-36 rounded border border-gray-300 bg-white px-1 text-xs group-hover:block dark:border-gray-700 dark:bg-gray-800" title="Edit deadline" />)}
                    <button onClick={() => onOpenTask(t.id)}
                      className={`absolute top-1.5 h-[22px] rounded-md text-[10px] font-medium text-white opacity-90 hover:opacity-100 ${late ? "ring-2 ring-red-500" : ""} ${t.status === "done" ? "opacity-60" : ""}`}
                      style={{ left: barLeft(t), width: barW(t), background: phaseColor, display: "flex", alignItems: "center", paddingLeft: 4 }}>
                      {t.status === "done" ? "✓ " : ""}{t.actualHours}/{t.estHours}h
                    </button>
                    {/* milestone dot at deadline */}
                    <div className="absolute top-[15px] h-2.5 w-2.5 rotate-45 rounded-[2px]" style={{ left: dayIndex(t.deadline) * (gran === "week" ? colW / 7 : colW) - 5, background: late ? "#ef4444" : phaseColor }} title={`Deadline ${t.deadline}`} />
                  </div>
                </div>);
            })}
            {/* dependency lines drawn as an SVG overlay */}
            {showDeps && (
              <svg className="pointer-events-none absolute left-[280px] top-0" width={totalDays * (gran === "week" ? colW / 7 : colW)} height={tasks.length * 34}>
                {tasks.map((t, i) => t.dependsOn.map(depId => {
                  const dep = db.tasks.find(x => x.id === depId); if (!dep) return null;
                  const from = tasks.findIndex(x => x.id === depId);
                  const x1 = dayIndex(dep.deadline) * (gran === "week" ? colW / 7 : colW);
                  const x2 = dayIndex(t.start) * (gran === "week" ? colW / 7 : colW);
                  const y1 = from * 34 + 17, y2 = i * 34 + 17;
                  const mx = Math.max(x1 + 8, (x1 + x2) / 2);
                  return <path key={t.id + depId} d={`M${x1},${y1} C ${mx},${y1} ${mx},${y2} ${x2 - 4},${y2}`} fill="none" stroke={dep.status === "done" ? "#94a3b8" : "#f97316"} strokeWidth={1.4} markerEnd="url(#arrow)" />;
                }))}
                <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#94a3b8" /></marker></defs>
              </svg>)}
          </div>
        </div>
      </Card>

      <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
        {PHASES.map((p, i) => (
          <span key={i} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: ["#6366f1", "#0ea5e9", "#14b8a6", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7"][i] }} />{i + 1}. {p}</span>))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meetings                                                            */
/* ------------------------------------------------------------------ */

function Meetings({ db, update, canEdit, onConvert }: { db: DB; update: (fn: (d: DB) => void) => void; canEdit: boolean; onConvert: (m: Meeting, text: string) => void }) {
  const [open, setOpen] = useState<string | null>(db.meetings[0]?.id ?? null);
  const [conv, setConv] = useState<{ m: Meeting; text: string } | null>(null);
  const meetings = [...db.meetings].sort((a, b) => a.date.localeCompare(b.date));
  const set = (id: string, fn: (m: Meeting) => void) => update(d => { const m = d.meetings.find(x => x.id === id); if (m) fn(m); });

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Supervisor meetings</h1>
      <div className="space-y-3">
        {meetings.map(m => {
          const isOpen = open === m.id;
          return (
            <Card key={m.id}>
              <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(isOpen ? null : m.id)}>
                <div>
                  <div className="font-semibold">{new Date(m.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {m.time}</div>
                  <div className="text-sm text-gray-500">{m.agenda.slice(0, 90)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={m.status === "confirmed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : m.status === "held" ? STATUS_STYLE.done : STATUS_STYLE.todo}>{m.status}</Badge>
                  <span>{isOpen ? "▾" : "▸"}</span>
                </div>
              </button>
              {isOpen && (
                <div className="mt-3 space-y-3 text-sm">
                  {([["agenda", "Agenda"], ["progress", "Research progress"], ["deliverables", "Deliverables"], ["questions", "Questions for supervisor"], ["feedback", "Supervisor feedback"], ["decisions", "Decisions"]] as const).map(([k, label]) => (
                    <div key={k}>
                      <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</div>
                      <textarea className={`${inputCls} mt-1`} rows={2} disabled={!canEdit} value={m[k]}
                        onChange={e => set(m.id, x => { (x as any)[k] = e.target.value; })} />
                    </div>))}
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Follow-up tasks</div>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {m.followups.map(f => (
                        <Badge key={f.id} className={f.done ? STATUS_STYLE.done : STATUS_STYLE.inprogress}>{f.done ? "✓ " : ""}{f.text}</Badge>))}
                      {m.followups.length === 0 && <span className="text-gray-500">None yet.</span>}
                    </div>
                    {m.feedback && canEdit && (
                      <button className="mt-2 rounded-lg border border-indigo-300 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
                        onClick={() => setConv({ m, text: m.feedback.slice(0, 80) })}>Convert feedback into assigned task</button>)}
                  </div>
                </div>)}
            </Card>);
        })}
      </div>
      {conv && (
        <Modal title="Create task from feedback" onClose={() => setConv(null)}>
          <div className="text-sm text-gray-600 dark:text-gray-400">Feedback: {conv.m.feedback}</div>
          <Field label="Task title"><input className={inputCls} value={conv.text} onChange={e => setConv({ ...conv, text: e.target.value })} /></Field>
          <div className="mt-3 flex justify-end gap-2">
            <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => setConv(null)}>Cancel</button>
            <button className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => { onConvert(conv.m, conv.text); setConv(null); }}>Create task</button>
          </div>
        </Modal>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Research workspace                                                  */
/* ------------------------------------------------------------------ */

function Workspace({ db, update, canEdit }: { db: DB; update: (fn: (d: DB) => void) => void; canEdit: boolean }) {
  const [tab, setTab] = useState<"question" | "literature" | "hypotheses" | "data" | "dictionary" | "specs" | "results" | "decisions" | "ai">("question");
  const tabs = [
    ["question", "Question & problem"], ["literature", "Literature matrix"], ["hypotheses", "Hypotheses"], ["data", "Data inventory"],
    ["dictionary", "Variable dictionary"], ["specs", "Specifications"], ["results", "Empirical results"], ["decisions", "Decision log"], ["ai", "AI usage disclosure"],
  ] as const;

  return (
    <div>
      <h1 className="mb-3 text-xl font-semibold">Scientific research workspace</h1>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === k ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"}`}>{label}</button>))}
      </div>

      {tab === "question" && (
        <QuestionTab db={db} update={update} canEdit={canEdit} />)}
      {tab === "literature" && <LitTab db={db} update={update} canEdit={canEdit} />}
      {tab === "hypotheses" && <HypTab db={db} update={update} canEdit={canEdit} />}
      {tab === "data" && <DataTab db={db} update={update} canEdit={canEdit} />}
      {tab === "dictionary" && <DictTab db={db} />}
      {tab === "specs" && <SpecsTab db={db} />}
      {tab === "results" && <ResultsTab db={db} update={update} onOpenExp={() => setTab("results")} />}
      {tab === "decisions" && <DecisionTab db={db} update={update} canEdit={canEdit} />}
      {tab === "ai" && <AiTab db={db} update={update} canEdit={canEdit} />}
    </div>
  );
}

function QuestionTab({ db, update, canEdit }: any) {
  const q = (db as any).researchQuestion ?? {
    question: "How did Russia's 2014 counter-sanctions food embargo affect production of downstream and upstream industries through input import dependence and production network linkages?",
    problem: "The embargo is a plausibly exogenous trade policy shock. Whether its costs propagated through production networks beyond directly affected sectors is an open empirical question with implications for sanctions design.",
  } as any;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <div className="font-semibold">Research question</div>
        <textarea className={`${inputCls} mt-2`} rows={4} disabled={!canEdit} value={q.question}
          onChange={e => update((d: any) => { (d as any).researchQuestion = { ...q, question: e.target.value }; })} />
      </Card>
      <Card>
        <div className="font-semibold">Scientific problem</div>
        <textarea className={`${inputCls} mt-2`} rows={6} disabled={!canEdit} value={q.problem}
          onChange={e => update((d: any) => { (d as any).researchQuestion = { ...q, problem: e.target.value }; })} />
      </Card>
    </div>
  );
}

function LitTab({ db, update, canEdit }: { db: DB; update: any; canEdit: boolean }) {
  const [form, setForm] = useState<Partial<LitEntry>>({});
  return (
    <div className="space-y-3">
      {db.literature.map(l => (
        <Card key={l.id} className="text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><span className="font-semibold">{l.authors} ({l.year}).</span> {l.title}. <span className="italic text-gray-500">{l.venue}</span></div>
            <div className="flex items-center gap-2">
              {l.taskId && <Badge className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">linked to {db.tasks.find(t => t.id === l.taskId)?.key}</Badge>}
              <select disabled={!canEdit} value={l.status} onChange={e => update((d: DB) => { const x = d.literature.find(y => y.id === l.id); if (x) x.status = e.target.value as LitEntry["status"]; })} className="rounded border border-gray-300 bg-transparent px-1 py-0.5 text-xs dark:border-gray-700">
                {["to read", "reading", "summarized"].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-1 text-gray-600 dark:text-gray-400"><span className="font-medium">Contribution:</span> {l.contribution} · <span className="font-medium">Relevance:</span> {l.relevance}</div>
        </Card>))}
      {canEdit && (
        <Card>
          <div className="font-semibold text-sm">Add literature entry</div>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            <input className={inputCls} placeholder="Authors" value={form.authors ?? ""} onChange={e => setForm({ ...form, authors: e.target.value })} />
            <input className={inputCls} placeholder="Year" type="number" value={form.year ?? ""} onChange={e => setForm({ ...form, year: Number(e.target.value) })} />
            <input className={inputCls} placeholder="Venue" value={form.venue ?? ""} onChange={e => setForm({ ...form, venue: e.target.value })} />
            <input className={`${inputCls} col-span-2`} placeholder="Title" value={form.title ?? ""} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input className={inputCls} placeholder="Contribution" value={form.contribution ?? ""} onChange={e => setForm({ ...form, contribution: e.target.value })} />
            <input className={inputCls} placeholder="Relevance to our project" value={form.relevance ?? ""} onChange={e => setForm({ ...form, relevance: e.target.value })} />
            <select className={inputCls} value={form.taskId ?? ""} onChange={e => setForm({ ...form, taskId: e.target.value || undefined })}>
              <option value="">No linked task</option>
              {db.tasks.map(t => <option key={t.id} value={t.id}>{t.key}</option>)}
            </select>
          </div>
          <button className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => {
            if (!form.title) return;
            update((d: DB) => { d.literature.push({ id: uid(), authors: form.authors ?? "", year: form.year ?? new Date().getFullYear(), title: form.title!, venue: form.venue ?? "", contribution: form.contribution ?? "", relevance: form.relevance ?? "", status: "to read", taskId: form.taskId }); });
            setForm({});
          }}>Add entry</button>
        </Card>)}
    </div>
  );
}

function HypTab({ db, update, canEdit }: { db: DB; update: any; canEdit: boolean }) {
  const [text, setText] = useState(""); const [mech, setMech] = useState("");
  return (
    <div className="space-y-3">
      {db.hypotheses.map(h => (
        <Card key={h.id} className="text-sm">
          <div className="flex items-start justify-between gap-3">
            <div><span className="font-mono text-xs text-indigo-500">{h.id.toUpperCase()}</span> <span className="font-medium">{h.text}</span>
              <div className="mt-1 text-gray-500">Mechanism: {h.mechanism}</div></div>
            <select disabled={!canEdit} value={h.status} onChange={e => update((d: DB) => { const x = d.hypotheses.find(y => y.id === h.id); if (x) x.status = e.target.value as Hypothesis["status"]; })}
              className="rounded border border-gray-300 bg-transparent px-1 py-0.5 text-xs dark:border-gray-700">
              {["proposed", "testing", "supported", "rejected"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          {h.taskId && <Badge className="mt-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">linked task {db.tasks.find(t => t.id === h.taskId)?.key}</Badge>}
        </Card>))}
      {canEdit && (
        <Card>
          <input className={inputCls} placeholder="Hypothesis text" value={text} onChange={e => setText(e.target.value)} />
          <input className={`${inputCls} mt-2`} placeholder="Theoretical mechanism" value={mech} onChange={e => setMech(e.target.value)} />
          <button className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => {
            if (!text.trim()) return;
            update((d: DB) => { d.hypotheses.push({ id: "h" + (d.hypotheses.length + 1), text: text.trim(), mechanism: mech, status: "proposed" }); });
            setText(""); setMech("");
          }}>Add hypothesis</button>
        </Card>)}
    </div>
  );
}

function DataTab({ db, update, canEdit }: { db: DB; update: any; canEdit: boolean }) {
  const [form, setForm] = useState<Partial<Dataset>>({});
  return (
    <div className="space-y-3">
      {db.datasets.map(ds => (
        <Card key={ds.id} className="text-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold">{ds.name}</span>
            {ds.taskId && <Badge className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{db.tasks.find(t => t.id === ds.taskId)?.key}</Badge>}
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2 text-gray-600 dark:text-gray-400 md:grid-cols-4">
            <div><span className="font-medium">Source:</span> {ds.source}</div>
            <div><span className="font-medium">Period:</span> {ds.period}</div>
            <div><span className="font-medium">Format:</span> {ds.format}</div>
            <div><span className="font-medium">Access:</span> {ds.access}</div>
          </div>
          <div className="mt-1 text-gray-500">Notes: {ds.notes}</div>
        </Card>))}
      {canEdit && (
        <Card>
          <div className="font-semibold text-sm">Add dataset</div>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            <input className={inputCls} placeholder="Name" value={form.name ?? ""} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input className={inputCls} placeholder="Source" value={form.source ?? ""} onChange={e => setForm({ ...form, source: e.target.value })} />
            <input className={inputCls} placeholder="Period" value={form.period ?? ""} onChange={e => setForm({ ...form, period: e.target.value })} />
            <input className={inputCls} placeholder="Format" value={form.format ?? ""} onChange={e => setForm({ ...form, format: e.target.value })} />
            <input className={inputCls} placeholder="Access" value={form.access ?? ""} onChange={e => setForm({ ...form, access: e.target.value })} />
            <select className={inputCls} value={form.taskId ?? ""} onChange={e => setForm({ ...form, taskId: e.target.value || undefined })}>
              <option value="">No linked task</option>
              {db.tasks.map(t => <option key={t.id} value={t.id}>{t.key}</option>)}
            </select>
          </div>
          <button className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => {
            if (!form.name) return;
            update((d: DB) => { d.datasets.push({ id: uid(), name: form.name!, source: form.source ?? "", period: form.period ?? "", format: form.format ?? "", access: form.access ?? "", notes: "", taskId: form.taskId }); });
            setForm({});
          }}>Add dataset</button>
        </Card>)}
    </div>
  );
}

function DictTab({ db }: { db: DB }) {
  const rows = [
    ["banned_share_i", "Share of banned products in industry i's intermediate inputs (2013 IO weights)", "0-1", "Treatment intensity"],
    ["post", "Indicator for months after August 2014", "0/1", "Shock timing"],
    ["log_output_im", "Log real output, industry i month m", "log level", "Dependent variable"],
    ["upstream_exposure_i", "Weighted sum of suppliers' banned shares through network", "0-1", "Propagation channel"],
    ["rauch_h", "Homogeneous goods classification (Rauch)", "0/1", "Heterogeneity"],
    ["pre_trend_i", "Average monthly output growth 2012-2014", "growth rate", "Control / balance"],
  ];
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500 dark:border-gray-800">
          <th className="py-2 pr-4">Variable</th><th className="py-2 pr-4">Definition</th><th className="py-2 pr-4">Units</th><th className="py-2">Role</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r[0]} className="border-b border-gray-100 dark:border-gray-800/60">{r.map((c, i) => <td key={i} className={`py-2 pr-4 ${i === 0 ? "font-mono text-xs" : ""}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </Card>
  );
}

function SpecsTab({ db }: { db: DB }) {
  const eq = "log_output_{i,t} = α_i + δ_t + β · banned_share_i × post_t + γ X_{i,t} + ε_{i,t}";
  return (
    <div className="space-y-3">
      <Card>
        <div className="font-semibold">Baseline two-way fixed effects specification</div>
        <div className="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-3 font-mono text-sm dark:bg-gray-800">$ {eq} $</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-400">
          <li>α_i: industry fixed effects absorb time-invariant heterogeneity.</li>
          <li>δ_t: month fixed effects absorb aggregate shocks (ruble crisis, oil prices, sanctions).</li>
          <li>β identifies the differential output response of industries more exposed to banned inputs.</li>
          <li>Standard errors clustered at industry level.</li>
        </ul>
        <div className="mt-2 text-sm text-gray-500">Linked tasks: RF-105 (identification), RF-110 (estimation).</div>
      </Card>
      <Card>
        <div className="font-semibold">Event-study specification</div>
        <div className="mt-2 rounded-lg bg-gray-50 p-3 font-mono text-sm dark:bg-gray-800">log_output_{i,t} = α_i + δ_t + Σ_k β_k · banned_share_i × 1[t = k] + ε_{i,t}</div>
        <div className="mt-2 text-sm text-gray-500">k ∈ [-24, +36] relative to August 2014; k = -1 omitted. Pre-trend coefficients test parallel trends.</div>
      </Card>
    </div>
  );
}

function ResultsTab({ db, update }: { db: DB; update: any; onOpenExp: () => void }) {
  const latest = db.experiments.filter(e => e.review !== "superseded").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-3">
      {latest.map(e => (
        <Card key={e.id + e.version} className="text-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Experiment {e.id} (v{e.version}) · {e.method}</span>
            <select value={e.review} onChange={ev => update((d: DB) => { const x = d.experiments.find(y => y.id === e.id && y.version === e.version); if (x) x.review = ev.target.value as Experiment["review"]; })}
              className="rounded border border-gray-300 bg-transparent px-1 py-0.5 text-xs dark:border-gray-700">
              {["draft", "in review", "approved"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="mt-1 text-gray-600 dark:text-gray-400">Results: {e.results}</div>
          <div className="mt-1 text-gray-600 dark:text-gray-400">Interpretation: {e.interpretation}</div>
          <div className="mt-1 text-xs text-gray-500">Data version {e.dataVersion} · git {e.git} · hypothesis {e.hypothesis.toUpperCase()}</div>
        </Card>))}
      <div className="text-sm text-gray-500">Full version history in the Experiment tracker tab.</div>
    </div>
  );
}

function DecisionTab({ db, update, canEdit }: { db: DB; update: any; canEdit: boolean }) {
  const [form, setForm] = useState<Partial<Decision>>({});
  return (
    <div className="space-y-3">
      {db.decisions.map(d => (
        <Card key={d.id} className="text-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold">{d.title}</div>
              <div className="text-gray-500">Raised {d.date} · owner {db.users.find(u => u.id === d.owner)?.name}</div>
              <div className="mt-1 text-gray-600 dark:text-gray-400">{d.context}</div>
              {d.chosen && <div className="mt-1 rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">Decision: {d.chosen}</div>}
            </div>
            <select disabled={!canEdit} value={d.status} onChange={e => update((x: DB) => { const y = x.decisions.find(z => z.id === d.id); if (y) y.status = e.target.value as Decision["status"]; })}
              className="rounded border border-gray-300 bg-transparent px-1 py-0.5 text-xs dark:border-gray-700">
              {["open", "decided", "deferred"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </Card>))}
      {canEdit && (
        <Card>
          <div className="font-semibold text-sm">Log a research decision</div>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            <input className={inputCls} placeholder="Decision title / question" value={form.title ?? ""} onChange={e => setForm({ ...form, title: e.target.value })} />
            <input className={inputCls} placeholder="Context and alternatives" value={form.context ?? ""} onChange={e => setForm({ ...form, context: e.target.value })} />
          </div>
          <button className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => {
            if (!form.title) return;
            update((d: DB) => { d.decisions.push({ id: uid(), date: todayStr(), title: form.title!, context: form.context ?? "", chosen: "", status: "open", owner: d.currentUser }); });
            setForm({});
          }}>Add decision</button>
        </Card>)}
    </div>
  );
}

function AiTab({ db, update, canEdit }: { db: DB; update: any; canEdit: boolean }) {
  const text = (db as any).aiDisclosure ?? `We use large language models only for language editing, code assistance, and literature search triage. All substantive research choices, data construction, and empirical analysis were performed by the authors. No confidential data were shared with third-party model providers.`;
  return (
    <Card>
      <div className="font-semibold">AI usage disclosure</div>
      <textarea className={`${inputCls} mt-2`} rows={6} disabled={!canEdit} value={text}
        onChange={e => update((d: any) => { (d as any).aiDisclosure = e.target.value; })} />
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Experiment tracker                                                  */
/* ------------------------------------------------------------------ */

function Experiments({ db, update, canEdit }: { db: DB; update: (fn: (d: DB) => void) => void; canEdit: boolean }) {
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Partial<Experiment>>({});
  const byId = new Map<string, Experiment[]>();
  for (const e of db.experiments) { const arr = byId.get(e.id) ?? []; arr.push(e); byId.set(e.id, arr); }

  const exps = [...byId.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-xl font-semibold">Experiment tracker</h1>
        {canEdit && <button className="ml-auto rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => setCreating(true)}>+ New experiment</button>}
      </div>
      <div className="space-y-4">
        {exps.map(([id, versions]) => {
          const sorted = versions.sort((a, b) => b.version - a.version);
          const cur = sorted.find(v => v.review !== "superseded") ?? sorted[0];
          return (
            <Card key={id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold">Experiment {id} <span className="ml-2 text-sm font-normal text-gray-500">v{cur.version} · {cur.createdAt} · hypothesis {cur.hypothesis.toUpperCase()}</span></div>
                <div className="flex items-center gap-2">
                  {sorted.length > 1 && <Badge className={STATUS_STYLE.inreview}>{sorted.length} versions preserved</Badge>}
                  <select value={cur.review} disabled={!canEdit} onChange={e => update(d => { const x = d.experiments.find(y => y.id === id && y.version === cur.version); if (x) x.review = e.target.value as Experiment["review"]; })}
                    className="rounded border border-gray-300 bg-transparent px-1 py-0.5 text-xs dark:border-gray-700">
                    {["draft", "in review", "approved"].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm md:grid-cols-3">
                <Row k="Dependent" v={cur.dependent} /><Row k="Independent" v={cur.independent} /><Row k="Controls" v={cur.controls} />
                <Row k="Fixed effects" v={cur.fe} /><Row k="Sample" v={cur.sample} /><Row k="Method" v={cur.method} />
                <Row k="Dataset version" v={cur.dataVersion} /><Row k="Git commit" v={cur.git} /><Row k="Review" v={cur.review} />
              </div>
              <div className="mt-2 rounded-lg bg-gray-50 p-2 text-sm dark:bg-gray-800">
                <div><span className="font-medium">Results:</span> {cur.results}</div>
                <div><span className="font-medium">Interpretation:</span> {cur.interpretation}</div>
                <div><span className="font-medium">Known limitations:</span> {cur.limitations}</div>
              </div>
              {sorted.length > 1 && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400">Version history</summary>
                  {sorted.slice(1).map(v => (
                    <div key={v.version} className="mt-2 rounded-lg border border-gray-200 p-2 text-xs text-gray-500 dark:border-gray-800">
                      v{v.version} · {v.createdAt} · git {v.git} · {v.method} · {v.results} <Badge className="ml-2 bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">superseded</Badge>
                    </div>))}
                </details>)}
            </Card>);
        })}
      </div>
      {creating && (
        <Modal title="New experiment" onClose={() => setCreating(false)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Experiment ID"><input className={inputCls} value={form.id ?? ""} placeholder="e.g. e2" onChange={e => setForm({ ...form, id: e.target.value })} /></Field>
            <Field label="Hypothesis"><select className={inputCls} value={form.hypothesis ?? ""} onChange={e => setForm({ ...form, hypothesis: e.target.value })}>{db.hypotheses.map(h => <option key={h.id} value={h.id}>{h.id.toUpperCase()}</option>)}</select></Field>
            <Field label="Dependent variable"><input className={inputCls} value={form.dependent ?? ""} onChange={e => setForm({ ...form, dependent: e.target.value })} /></Field>
            <Field label="Independent variables"><input className={inputCls} value={form.independent ?? ""} onChange={e => setForm({ ...form, independent: e.target.value })} /></Field>
            <Field label="Controls"><input className={inputCls} value={form.controls ?? ""} onChange={e => setForm({ ...form, controls: e.target.value })} /></Field>
            <Field label="Fixed effects"><input className={inputCls} value={form.fe ?? ""} onChange={e => setForm({ ...form, fe: e.target.value })} /></Field>
            <Field label="Sample restrictions"><input className={inputCls} value={form.sample ?? ""} onChange={e => setForm({ ...form, sample: e.target.value })} /></Field>
            <Field label="Estimation method"><input className={inputCls} value={form.method ?? ""} onChange={e => setForm({ ...form, method: e.target.value })} /></Field>
            <Field label="Dataset version"><input className={inputCls} value={form.dataVersion ?? ""} onChange={e => setForm({ ...form, dataVersion: e.target.value })} /></Field>
            <Field label="Git commit"><input className={inputCls} value={form.git ?? ""} onChange={e => setForm({ ...form, git: e.target.value })} /></Field>
          </div>
          <Field label="Results"><textarea className={inputCls} rows={2} value={form.results ?? ""} onChange={e => setForm({ ...form, results: e.target.value })} /></Field>
          <Field label="Interpretation"><textarea className={inputCls} rows={2} value={form.interpretation ?? ""} onChange={e => setForm({ ...form, interpretation: e.target.value })} /></Field>
          <Field label="Known limitations"><textarea className={inputCls} rows={2} value={form.limitations ?? ""} onChange={e => setForm({ ...form, limitations: e.target.value })} /></Field>
          <div className="mt-3 flex justify-end gap-2">
            <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => setCreating(false)}>Cancel</button>
            <button className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => {
              if (!form.id) return;
              update(d => {
                const prev = d.experiments.filter(x => x.id === form.id);
                if (prev.length > 0) prev.forEach(p => { p.review = "superseded" as any; });
                d.experiments.push({ id: form.id!, version: (prev.length ? Math.max(...prev.map(p => p.version)) : 0) + 1, hypothesis: form.hypothesis ?? "h1", dependent: form.dependent ?? "", independent: form.independent ?? "", controls: form.controls ?? "", fe: form.fe ?? "", sample: form.sample ?? "", method: form.method ?? "", dataVersion: form.dataVersion ?? "", git: form.git ?? "", results: form.results ?? "", interpretation: form.interpretation ?? "", limitations: form.limitations ?? "", review: "draft", createdAt: todayStr() });
              });
              setForm({}); setCreating(false);
            }}>Save experiment</button>
          </div>
        </Modal>)}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div><span className="text-xs font-semibold uppercase tracking-wide text-gray-500">{k}</span><div>{v || "—"}</div></div>;
}

/* ------------------------------------------------------------------ */
/* Settings: import / export / reset                                   */
/* ------------------------------------------------------------------ */

function Settings({ db, update }: { db: DB; update: (fn: (d: DB) => void) => void }) {
  const [importMsg, setImportMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const download = (name: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const csvEscape = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
  const tasksCsv = () => {
    const header = ["Key", "Title", "Description", "Epic", "Phase", "Assignee", "Reviewer", "Priority", "Status", "Start", "Deadline", "EstHours", "ActualHours", "DependsOn", "Acceptance"];
    const rows = db.tasks.map(t => [t.key, t.title, t.description, t.epic, t.phase, db.users.find(u => u.id === t.assignee)?.name ?? "", db.users.find(u => u.id === t.reviewer)?.name ?? "", t.priority, STATUS_LABEL[t.status], t.start, t.deadline, t.estHours, t.actualHours, t.dependsOn.map(id => db.tasks.find(x => x.id === id)?.key).join("|"), t.acceptance].map(csvEscape).join(","));
    return header.join(",") + "\n" + rows.join("\n");
  };
  const decisionsMd = () => "# Research decision log\n\n" + db.decisions.map(d => `## ${d.title} (${d.date}, ${d.status})\n\n- Context: ${d.context}\n- Decision: ${d.chosen || "pending"}\n- Owner: ${db.users.find(u => u.id === d.owner)?.name}\n`).join("\n");
  const meetingsMd = () => "# Supervisor meetings\n\n" + db.meetings.map(m => `## ${m.date} (${m.status}, ${m.time})\n\n- Agenda: ${m.agenda}\n- Progress: ${m.progress}\n- Deliverables: ${m.deliverables}\n- Questions: ${m.questions}\n- Feedback: ${m.feedback}\n- Decisions: ${m.decisions}\n- Follow-ups: ${m.followups.map(f => f.text).join("; ") || "none"}\n`).join("\n");
  const expCsv = () => {
    const header = ["ID", "Version", "Hypothesis", "Dependent", "Independent", "Controls", "FE", "Sample", "Method", "DataVersion", "Git", "Results", "Interpretation", "Limitations", "Review", "CreatedAt"];
    const rows = db.experiments.map(e => [e.id, e.version, e.hypothesis, e.dependent, e.independent, e.controls, e.fe, e.sample, e.method, e.dataVersion, e.git, e.results, e.interpretation, e.limitations, e.review, e.createdAt].map(csvEscape).join(","));
    return header.join(",") + "\n" + rows.join("\n");
  };

  const importFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result);
        const lines = text.split(/\r?\n/).filter(l => l.trim());
        if (lines.length < 2) throw new Error("empty");
        // parse CSV with quoted fields
        const parse = (line: string) => { const out: string[] = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else { if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c; } } out.push(cur); return out; };
        const header = parse(lines[0]).map(h => h.toLowerCase());
        const keyIdx = header.findIndex(h => h === "key" || h === "task id" || h === "taskid");
        if (keyIdx === -1) throw new Error("no key column");
        const gi = (names: string[]) => header.findIndex(h => names.includes(h));
        const mapCol = { title: gi(["title", "summary"]), desc: gi(["description", "details"]), status: gi(["status"]), assignee: gi(["assignee", "owner"]), deadline: gi(["deadline", "due date", "due"]), est: gi(["estimate", "est hours", "estimated hours", "estimate (h)"]) };
        let imported = 0, updated = 0;
        update(d => {
          for (const line of lines.slice(1)) {
            const cells = parse(line);
            const key = cells[keyIdx]?.trim();
            if (!key) continue;
            const existing = d.tasks.find(t => t.key === key);
            if (existing) {
              if (mapCol.status >= 0) { const s = cells[mapCol.status]?.toLowerCase().replace(/\s/g, ""); const match = (Object.keys(STATUS_LABEL) as Status[]).find(k => STATUS_LABEL[k].toLowerCase().replace(/\s/g, "") === s); if (match && existing.status !== match) { existing.activity.push({ id: uid(), text: `Status set to ${STATUS_LABEL[match]} by Excel import`, ts: new Date().toISOString().slice(0, 16) }); existing.status = match; } }
              updated++;
            } else {
              d.tasks.push({ id: uid(), key, title: mapCol.title >= 0 ? cells[mapCol.title] || key : key, description: mapCol.desc >= 0 ? cells[mapCol.desc] ?? "" : "", epic: "Imported", phase: currentPhase(d), assignee: d.users.find(u => u.name.toLowerCase() === (mapCol.assignee >= 0 ? cells[mapCol.assignee] : "")?.toLowerCase())?.id ?? d.currentUser, reviewer: d.currentUser, priority: "medium", status: "todo", start: todayStr(), deadline: mapCol.deadline >= 0 && cells[mapCol.deadline]?.match(/^\d{4}-\d{2}-\d{2}$/) ? cells[mapCol.deadline] : iso(addDays(new Date(), 14)), estHours: mapCol.est >= 0 ? Number(cells[mapCol.est]) || 4 : 4, actualHours: 0, dependsOn: [], subtasks: [], acceptance: "", links: [], comments: [], activity: [{ id: uid(), text: "Imported from Excel/CSV tracker", ts: new Date().toISOString().slice(0, 16) }] });
              imported++;
            }
          }
        });
        setImportMsg(`Import complete: ${imported} tasks created, ${updated} updated. Expected columns include Key, Title, Status, Assignee, Deadline.`);
      } catch {
        setImportMsg("Import failed: the file must be a CSV export of the tracker with a 'Key' column (export your Excel workbook as CSV first).");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">Import / Export & administration</h1>
      <Card>
        <div className="font-semibold">Import Group 2 Research Tracker (Excel workbook)</div>
        <p className="mt-1 text-sm text-gray-500">Export the workbook as CSV, then import it here. Matching task keys are updated, new keys are created.</p>
        <input type="file" accept=".csv,text/csv" ref={fileRef} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
        <button className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => fileRef.current?.click()}>Choose CSV file…</button>
        {importMsg && <div className="mt-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">{importMsg}</div>}
      </Card>
      <Card>
        <div className="font-semibold">Export</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => download("researchflow-tasks.csv", tasksCsv(), "text/csv")}>Tasks · CSV</button>
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => download("researchflow-experiments.csv", expCsv(), "text/csv")}>Experiments · CSV</button>
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => download("researchflow-decisions.md", decisionsMd(), "text/markdown")}>Decisions · Markdown</button>
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => download("researchflow-meetings.md", meetingsMd(), "text/markdown")}>Meetings · Markdown</button>
          <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700" onClick={() => download("researchflow-backup.json", JSON.stringify(db, null, 2), "application/json")}>Full backup · JSON</button>
        </div>
      </Card>
      <Card>
        <div className="font-semibold text-red-600">Danger zone</div>
        <p className="mt-1 text-sm text-gray-500">Reset all data to the initial seeded project state. This cannot be undone.</p>
        <button className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white" onClick={() => { if (window.confirm("Reset all ResearchFlow data to seed state?")) { localStorage.removeItem(LS_KEY); window.location.reload(); } }}>Reset to seed data</button>
      </Card>
      <Card>
        <div className="font-semibold">Keyboard shortcuts</div>
        <ul className="mt-1 list-disc pl-5 text-sm text-gray-500">
          <li><code>/</code> focus global search · <code>Esc</code> clear search or close dialogs</li>
          <li>Press <code>g d</code>, <code>g b</code>, <code>g r</code> in sequence… (coming with Phase 4; use the sidebar)</li>
        </ul>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Generic modal & field                                               */
/* ------------------------------------------------------------------ */

const inputCls = "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-400 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800";

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onClick={onClose}>
      <div className="mt-10 w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900" onClick={e => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <div className="text-lg font-semibold">{title}</div>
          <button onClick={onClose} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-800">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</div>{children}</div>;
}
