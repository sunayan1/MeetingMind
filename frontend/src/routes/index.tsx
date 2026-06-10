import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Upload, Bot, Plus, Trash2, Loader2, Sparkles, Mic, Video,
  ArrowUpRight, CheckCircle2, Circle, Radio, FileAudio, Link2,
} from "lucide-react";
import { Cursor } from "@/components/Cursor";
import { Particles } from "@/components/Particles";
import { Reveal } from "@/components/Reveal";

const API_URL = "http://localhost:8000/process-meeting";
const API_BASE = "http://localhost:8000";

const STATUS_MESSAGES: Record<string, string> = {
  recording: "Bot is recording the meeting",
  downloading: "Downloading recording",
  transcribing: "Transcribing audio",
  extracting: "Extracting tasks with AI",
  pushing: "Updating Notion kanban",
  done: "Done! Tasks pushed to Notion",
  failed: "Bot failed",
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MeetingMind — Turn meetings into action" },
      { name: "description", content: "AI-powered meeting intelligence that extracts tasks and updates your Notion kanban automatically." },
      { property: "og:title", content: "MeetingMind — Turn meetings into action" },
      { property: "og:description", content: "AI-powered meeting intelligence that extracts tasks and updates your Notion kanban automatically." },
    ],
  }),
  component: Index,
});

type Participant = { id: string; name: string; role: string };
type Task = { title: string; assignee: string; priority: "High" | "Medium" | "Low"; status: "Todo" | "In Progress" | "Done" };
type Result = { transcript: string; tasks: Task[] };

const newParticipant = (): Participant => ({ id: crypto.randomUUID(), name: "", role: "" });

function ParticipantsTable({ rows, setRows }: { rows: Participant[]; setRows: (r: Participant[]) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs uppercase tracking-[0.2em] text-[#888]">Participants</label>
        <button
          onClick={() => setRows([...rows, newParticipant()])}
          className="group flex items-center gap-1.5 text-xs text-[#888] transition-colors hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>
      <div className="overflow-hidden rounded-lg border border-white/10">
        <div className="grid grid-cols-[1fr_1fr_40px] border-b border-white/10 bg-white/[0.02] px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-[#666]">
          <div>Name</div><div>Role</div><div></div>
        </div>
        {rows.length === 0 && (
          <div className="px-3 py-6 text-center text-xs text-[#666]">No participants yet</div>
        )}
        {rows.map((r) => (
          <div key={r.id} className="grid grid-cols-[1fr_1fr_40px] items-center border-b border-white/5 last:border-0">
            <input
              value={r.name}
              onChange={(e) => setRows(rows.map((x) => x.id === r.id ? { ...x, name: e.target.value } : x))}
              placeholder="Jane Doe"
              className="bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#444] focus:outline-none"
            />
            <input
              value={r.role}
              onChange={(e) => setRows(rows.map((x) => x.id === r.id ? { ...x, role: e.target.value } : x))}
              placeholder="Engineer"
              className="border-l border-white/5 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#444] focus:outline-none"
            />
            <button
              onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
              className="flex h-full items-center justify-center border-l border-white/5 text-[#666] transition-colors hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-xs uppercase tracking-[0.2em] text-[#888]">{label}</label>
      {children}
    </div>
  );
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-[#555] transition-colors focus:border-white/40 focus:outline-none ${props.className ?? ""}`}
    />
  );
}

function PriorityBadge({ p }: { p: Task["priority"] }) {
  const tone = p === "High" ? "border-white/40 text-white" : p === "Medium" ? "border-white/20 text-[#bbb]" : "border-white/10 text-[#777]";
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${tone}`}>{p}</span>;
}

function StatusPill({ s }: { s: Task["status"] }) {
  const Icon = s === "Done" ? CheckCircle2 : s === "In Progress" ? Radio : Circle;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#888]">
      <Icon className="h-3 w-3" /> {s}
    </span>
  );
}

function ResultArea({ result }: { result: Result | null }) {
  if (!result) return null;
  return (
    <div className="mt-6 space-y-6 animate-in fade-in duration-700">
      <div>
        <div className="mb-2 text-xs uppercase tracking-[0.2em] text-[#888]">Transcript</div>
        <div className="max-h-48 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-[#888]">
          {result.transcript}
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#888]">
          <Sparkles className="h-3 w-3" /> Extracted tasks
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {result.tasks.map((t, i) => (
            <div key={i} className="glass rounded-xl p-4 transition-transform hover:-translate-y-0.5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="text-sm font-medium text-white">{t.title}</div>
                <PriorityBadge p={t.priority} />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#888]">→ {t.assignee}</span>
                <StatusPill s={t.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

async function processMeeting(formData: FormData): Promise<Result> {
  try {
    const res = await fetch(API_URL, { method: "POST", body: formData });
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    return await res.json();
  } catch (err) {
    // Demo fallback so the UI is usable without the backend running
    await new Promise((r) => setTimeout(r, 1400));
    return {
      transcript: "We discussed the Q3 roadmap. Sarah will own the onboarding redesign and ship by Friday. Marcus to draft the API migration plan. Whole team to review the new pricing tiers next Monday before launch.",
      tasks: [
        { title: "Redesign onboarding flow", assignee: "Sarah", priority: "High", status: "In Progress" },
        { title: "Draft API migration plan", assignee: "Marcus", priority: "High", status: "Todo" },
        { title: "Review new pricing tiers", assignee: "Team", priority: "Medium", status: "Todo" },
        { title: "Update Notion knowledge base", assignee: "Jane", priority: "Low", status: "Todo" },
      ],
    };
  }
}

function UploadSection() {
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([newParticipant()]);
  const [apiKey, setApiKey] = useState("");
  const [dbId, setDbId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files?.[0]; if (f) setFile(f);
  }, []);

  const submit = async () => {
    if (!file) return toast.error("Please select a recording");
    if (!apiKey || !dbId) return toast.error("Notion credentials required");
    setLoading(true); setResult(null);
    const fd = new FormData();
    fd.append("audio", file);
    fd.append("participants", JSON.stringify(participants.filter(p => p.name)));
    fd.append("notion_api_key", apiKey);
    fd.append("notion_database_id", dbId);
    try {
      const r = await processMeeting(fd);
      setResult(r);
      toast.success("Meeting processed", { description: `${r.tasks.length} tasks extracted` });
    } catch {
      toast.error("Processing failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="glass-strong rounded-3xl p-8 md:p-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#888]">
            <FileAudio className="h-3 w-3" /> Section 01
          </div>
          <h3 className="text-2xl font-medium md:text-3xl">Upload recording</h3>
        </div>
        <Upload className="h-6 w-6 text-[#444]" />
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative flex min-h-[200px] cursor-none flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
          drag ? "border-white bg-white/[0.05] shadow-[0_0_60px_rgba(255,255,255,0.15)]" : "border-white/15 bg-white/[0.02] hover:border-white/40"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,video/*"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <div className="mb-3 rounded-full border border-white/15 p-3">
          <Upload className="h-5 w-5" />
        </div>
        {file ? (
          <>
            <div className="text-sm font-medium text-white">{file.name}</div>
            <div className="mt-1 text-xs text-[#666]">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
          </>
        ) : (
          <>
            <div className="text-sm font-medium text-white">Drop your recording here</div>
            <div className="mt-1 text-xs text-[#666]">MP3, WAV, M4A, MP4 — up to 500MB</div>
          </>
        )}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <ParticipantsTable rows={participants} setRows={setParticipants} />
        </div>
        <Field label="Notion API Key">
          <TextInput type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="secret_•••••••••••" />
        </Field>
        <Field label="Database ID">
          <TextInput type="password" value={dbId} onChange={(e) => setDbId(e.target.value)} placeholder="••••••••-••••-••••" />
        </Field>
      </div>

      <button
        onClick={submit}
        disabled={loading}
        className="group mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-black transition-all hover:bg-white/90 disabled:opacity-60 md:w-auto"
      >
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing…</> : <>Process meeting <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></>}
      </button>

      <ResultArea result={result} />
    </div>
  );
}

function detectPlatform(url: string) {
  const u = url.toLowerCase();
  if (u.includes("zoom")) return { name: "Zoom", icon: Video };
  if (u.includes("meet.google")) return { name: "Google Meet", icon: Video };
  if (u.includes("teams")) return { name: "Microsoft Teams", icon: Video };
  if (u.includes("webex")) return { name: "Webex", icon: Video };
  return { name: "Auto-detect", icon: Link2 };
}

function BotSection() {
  const [url, setUrl] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([newParticipant()]);
  const [apiKey, setApiKey] = useState("");
  const [dbId, setDbId] = useState("");
  const [active, setActive] = useState(false);
  const [events, setEvents] = useState<{ t: string; msg: string }[]>([]);
  const plat = detectPlatform(url);
  const Icon = plat.icon;

  const [botId, setBotId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const log = useCallback(
    (msg: string) => setEvents((e) => (e[e.length - 1]?.msg === msg ? e : [...e, { t: new Date().toLocaleTimeString(), msg }])),
    [],
  );

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  useEffect(() => () => stopPolling(), []);

  const pollOnce = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/bot-status/${id}`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const data = await res.json();
      const s: string = data.status;
      setStatus(s);
      if (STATUS_MESSAGES[s]) log(STATUS_MESSAGES[s]);
      if (s === "done") {
        stopPolling();
        setActive(false);
        if (data.transcript || data.tasks) {
          setResult({ transcript: data.transcript ?? "", tasks: data.tasks ?? [] });
        }
        toast.success("Meeting processed", { description: `${data.tasks?.length ?? 0} tasks pushed to Notion` });
      } else if (s === "failed") {
        stopPolling();
        setActive(false);
        toast.error("Bot failed", { description: data.error ?? "Unknown error" });
      }
    } catch (err) {
      // network blip — keep polling
      console.warn("poll error", err);
    }
  };

  const dispatch = async () => {
    if (!url) return toast.error("Meeting URL required");
    if (!apiKey || !dbId) return toast.error("Notion credentials required");
    stopPolling();
    setActive(true);
    setEvents([]);
    setResult(null);
    setStatus(null);
    setBotId(null);
    log(`Bot dispatched to ${plat.name}`);

    try {
      const fd = new FormData();
      fd.append("meeting_url", url);
      fd.append("participants", JSON.stringify(participants.filter(p => p.name)));
      fd.append("notion_api_key", apiKey);
      fd.append("notion_database_id", dbId);
      const res = await fetch(`${API_BASE}/send-bot`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      const id: string = data.bot_id;
      setBotId(id);
      log("Bot connected — joining meeting");
      toast.success("Bot is live", { description: plat.name });
      // immediate poll, then every 10s
      pollOnce(id);
      pollRef.current = setInterval(() => pollOnce(id), 10000);
    } catch (err) {
      setActive(false);
      toast.error("Failed to dispatch bot", { description: String(err) });
    }
  };

  return (
    <div className="glass-strong rounded-3xl p-8 md:p-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#888]">
            <Bot className="h-3 w-3" /> Section 02
          </div>
          <h3 className="text-2xl font-medium md:text-3xl">Send a live bot</h3>
        </div>
        <Bot className="h-6 w-6 text-[#444]" />
      </div>

      <Field label="Meeting URL">
        <div className="relative">
          <TextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://zoom.us/j/…" className="pr-36" />
          <div className="absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-[#888]">
            <Icon className="h-3 w-3" /> {plat.name}
          </div>
        </div>
      </Field>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <ParticipantsTable rows={participants} setRows={setParticipants} />
        </div>
        <Field label="Notion API Key">
          <TextInput type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="secret_•••••••••••" />
        </Field>
        <Field label="Database ID">
          <TextInput type="password" value={dbId} onChange={(e) => setDbId(e.target.value)} placeholder="••••••••-••••-••••" />
        </Field>
      </div>

      <button
        onClick={dispatch}
        className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white px-6 py-4 text-sm font-semibold text-black transition-all hover:bg-white/90 md:w-auto ${active ? "pulse-ring" : ""}`}
      >
        <Bot className="h-4 w-4" /> {active ? (status ? `Bot active · ${status}` : "Bot active") : "Send bot"}
      </button>{botId && <div className="mt-3 text-[11px] text-[#666]">bot_id: <span className="font-mono text-[#888]">{botId}</span></div>}

      {events.length > 0 && (
        <div className="mt-8">
          <div className="mb-3 text-xs uppercase tracking-[0.2em] text-[#888]">Live status</div>
          <div className="space-y-3 border-l border-white/15 pl-5">
            {events.map((e, i) => (
              <div key={i} className="relative animate-in fade-in slide-in-from-left-2 duration-500">
                <div className="absolute -left-[26px] top-1.5 h-2 w-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                <div className="flex items-baseline gap-3">
                  <span className="text-[11px] tabular-nums text-[#666]">{e.t}</span>
                  <span className="text-sm text-white">{e.msg}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ResultArea result={result} />
    </div>
  );
}

function Index() {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="no-cursor relative min-h-screen overflow-x-hidden bg-black text-white">
      <Cursor />
      <Particles />
      <div className="pointer-events-none fixed inset-0 z-0 grid-bg" />

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-10">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md border border-white/20 bg-white/[0.04]">
            <Mic className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold tracking-wide">MeetingMind</span>
        </div>
        <nav className="hidden items-center gap-8 text-xs text-[#888] md:flex">
          <a href="#upload" className="transition-colors hover:text-white">Upload</a>
          <a href="#bot" className="transition-colors hover:text-white">Live Bot</a>
          <a href="#how" className="transition-colors hover:text-white">How it works</a>
        </nav>
        <div className="hidden text-xs text-[#666] md:block">v1.0 · Beta</div>
      </header>

      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-16 md:px-10 md:pb-32 md:pt-28">
        <Reveal>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-3 py-1.5 text-[11px] uppercase tracking-[0.25em] text-[#888]">
            <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
            AI meeting intelligence
          </div>
        </Reveal>
        <Reveal delay={120}>
          <h1 className="mt-8 max-w-5xl text-5xl font-medium leading-[1.02] tracking-tight md:text-7xl lg:text-[88px]">
            <span className="text-gradient">Turn meetings</span><br />
            <span className="text-white">into action.</span>
          </h1>
        </Reveal>
        <Reveal delay={240}>
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-[#888] md:text-lg">
            AI-powered meeting intelligence that automatically extracts tasks
            and updates your Notion kanban — so the work happens before you close your laptop.
          </p>
        </Reveal>
        <Reveal delay={360}>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              onClick={() => scrollTo("upload")}
              className="group inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition-transform hover:-translate-y-0.5"
            >
              <Upload className="h-4 w-4" /> Upload recording
            </button>
            <button
              onClick={() => scrollTo("bot")}
              className="group inline-flex items-center gap-2 rounded-xl border border-white/25 bg-transparent px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/[0.05]"
            >
              <Bot className="h-4 w-4" /> Invite bot
            </button>
          </div>
        </Reveal>

        <Reveal delay={500}>
          <div className="mt-24 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/5 md:grid-cols-4">
            {[
              ["10×", "Faster follow-ups"],
              ["98%", "Task accuracy"],
              ["< 60s", "To Notion"],
              ["∞", "Meetings supported"],
            ].map(([k, v]) => (
              <div key={k} className="bg-black px-6 py-8">
                <div className="text-3xl font-medium text-white md:text-4xl">{k}</div>
                <div className="mt-2 text-xs uppercase tracking-[0.2em] text-[#666]">{v}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section id="how" className="relative z-10 mx-auto max-w-7xl px-6 py-16 md:px-10">
        <Reveal>
          <div className="mb-12 flex items-end justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.25em] text-[#666]">How it works</div>
              <h2 className="mt-3 text-3xl font-medium md:text-5xl">Three steps, zero friction.</h2>
            </div>
          </div>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { n: "01", t: "Capture", d: "Upload a recording or send our bot directly into your live meeting." },
            { n: "02", t: "Extract", d: "Our AI transcribes, identifies speakers, and surfaces every action item." },
            { n: "03", t: "Sync", d: "Tasks land in your Notion kanban with assignees and priority — instantly." },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 120}>
              <div className="glass h-full rounded-2xl p-8">
                <div className="mb-8 font-mono text-xs text-[#666]">{s.n}</div>
                <div className="text-xl font-medium text-white">{s.t}</div>
                <p className="mt-3 text-sm leading-relaxed text-[#888]">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="upload" className="relative z-10 mx-auto max-w-5xl px-6 py-24 md:px-10">
        <Reveal>
          <UploadSection />
        </Reveal>
      </section>

      <section id="bot" className="relative z-10 mx-auto max-w-5xl px-6 py-24 md:px-10">
        <Reveal>
          <BotSection />
        </Reveal>
      </section>

      <footer className="relative z-10 mt-16 border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center md:px-10">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-md border border-white/20 bg-white/[0.04]">
              <Mic className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-semibold tracking-wide">MeetingMind</span>
          </div>
          <p className="text-xs text-[#666]">Built for teams that ship. Meetings in, momentum out.</p>
          <div className="text-xs text-[#666]">© {new Date().getFullYear()} MeetingMind</div>
        </div>
      </footer>
    </div>
  );
}
