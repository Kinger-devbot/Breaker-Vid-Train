"use client";

import { useEffect, useState, type FormEvent } from "react";
import { watchStatus, csvCell } from "@/lib/training-summary";
import { lessons } from "@/lib/lessons";

type Row = {id: string; name: string; updated: number; progress: number[]};

async function readProgress() {
  const response = await fetch("/api/training", {cache: "no-store"});
  if (response.status === 401) return null;
  const data = await response.json() as Row[] | {error?: string};
  if (!response.ok || !Array.isArray(data)) throw new Error(!Array.isArray(data) && data.error || "Couldn’t load progress.");
  return data;
}

export default function Dashboard() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [code, setCode] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void readProgress().then(setRows).catch(() => setStatus("Couldn’t check your session. Try signing in.")).finally(() => setReady(true));
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/training/session", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({code: code.trim()}),
      });
      const result = await response.json() as {error?: string};
      if (!response.ok) throw new Error(result.error || "Couldn’t sign in.");
      const progress = await readProgress();
      if (!progress) throw new Error("Couldn’t start your session. Check that cookies are enabled.");
      setCode("");
      setRows(progress);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn’t sign in.");
    } finally { setPending(false); }
  }

  async function refresh() {
    setPending(true);
    setStatus("");
    try {
      const progress = await readProgress();
      setRows(progress);
      if (!progress) setStatus("Your session expired. Sign in again.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn’t refresh progress.");
    } finally { setPending(false); }
  }

  async function logout() {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/training/session", {method: "DELETE"});
      if (!response.ok) throw new Error();
      setRows(null);
    } catch { setStatus("Couldn’t sign out. Try again."); }
    finally { setPending(false); }
  }

  async function removeViewer(row: Row) {
    if (pending || !window.confirm("Delete " + row.name + " and their watch progress?")) return;
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/training", {
        method: "DELETE", headers: {"Content-Type": "application/json"}, body: JSON.stringify({id: row.id}),
      });
      if (response.status === 401) {
        setRows(null);
        setStatus("Your session expired. Sign in again.");
        return;
      }
      if (!response.ok) throw new Error();
      setRows(current => current?.filter(item => item.id !== row.id) ?? null);
    } catch { setStatus("Couldn’t delete that entry. Try again."); }
    finally { setPending(false); }
  }

  const complete = (row: Row) => watchStatus(row.progress, lessons.length) === "Watched";
  const state = (row: Row) => watchStatus(row.progress, lessons.length);
  const visible = (rows || []).filter(r => r.name.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || state(r) === filter));
  function exportCSV() {
    if (!rows) return;
    const cell = csvCell;
    const lines = [["Name", "Status", ...lessons.map(l => l.platform + " watched %"), "Last activity"], ...visible.map(r => [r.name, state(r), ...r.progress, new Date(r.updated).toISOString()])];
    const url = URL.createObjectURL(new Blob([lines.map(r => r.map(cell).join(",")).join("\r\n")], {type: "text/csv;charset=utf-8"}));
    const a = document.createElement("a");a.href = url;a.download = "wheelhouse-training-progress.csv";a.click();URL.revokeObjectURL(url);
  }
  return <main>
    <header className="brand"><span className="mark">WH</span><span>Wheelhouse Cards <small>Staff training</small></span><a className="management-link" href="/">Back to training</a></header>
    <section className="intro"><p className="eyebrow">MANAGEMENT</p><h1>Watch progress</h1><p>See how much of each LivePro lesson your team has played.</p></section>
    {ready && !rows && <form className="panel entry" onSubmit={login}>
      <label htmlFor="code">Management password</label>
      <input id="code" type="password" autoComplete="current-password" value={code} onChange={e => setCode(e.target.value)} required />
      <button className="primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>}
    {status && <p role="status">{status}</p>}
    {rows && <>
      <div className="manager-actions">
        <button className="primary" disabled={pending} onClick={refresh}>Refresh progress</button>
        <button className="plain" disabled={pending} onClick={logout}>Sign out</button>
      </div>
      <section className="panel"><div className="training-stats"><p><strong>{rows.length}</strong> Registered viewers</p><p><strong>{rows.filter(complete).length}</strong> Watched all lessons</p><p><strong>{rows.filter(r => !complete(r) && r.progress.some(p => p > 0)).length}</strong> In progress</p></div><p className="muted">Watch percentages count unique footage, not repeat views. They do not prove attention or quiz completion. Only registered viewers appear here.</p><div className="manager-filters"><label>Find a breaker<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search names" /></label><label>Watch status<select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All viewers</option><option>Not started</option><option>In progress</option><option>Watched</option></select></label><button className="primary" onClick={exportCSV}>Export filtered CSV</button></div></section>
      <section className="panel results" aria-label="Staff progress">
        {visible.length ? <table><thead><tr><th>Name</th><th>Status</th>{lessons.map(lesson => <th key={lesson.id}>{lesson.platform}</th>)}<th>Last activity</th><th>Remove</th></tr></thead>
          <tbody>{visible.map(row => <tr key={row.id}><th scope="row">{row.name}</th><td>{state(row)}</td>{row.progress.map((p, i) =>
            <td className={p === 100 ? "complete" : ""} key={i}>{p === 100 ? "Watched" : p + "%"}</td>)}
            <td>{new Date(row.updated).toLocaleString()}</td><td><button type="button" className="remove-viewer" disabled={pending} aria-label={"Delete " + row.name} onClick={() => void removeViewer(row)}>×</button></td></tr>)}</tbody></table> : <p>{rows.length ? "No viewers match these filters." : "No one has started training yet."}</p>}
      </section>
    </>}
  </main>;
}

