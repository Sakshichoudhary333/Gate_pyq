import { Clock3, Play, Trash2 } from 'lucide-react';

export default function SavedTestsView({ tests, onResume, onDiscard }) {
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
    <header><h1 className="text-2xl font-extrabold">Saved Tests</h1><p className="mt-1 text-sm text-slate-500">Incomplete attempts are saved separately on this device.</p></header>
    {!tests.length ? <div className="rounded-xl border bg-white p-8 text-center text-slate-500">No incomplete tests saved.</div> : tests.map((test) => {
      const answered = Object.keys(test.responses || {}).filter((id) => test.responses[id] !== null && test.responses[id] !== '').length;
      return <article key={test.sessionId} className="flex flex-col justify-between gap-4 rounded-xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div><h2 className="font-bold">{test.title}</h2><p className="text-sm text-slate-500">{test.subtitle}</p><p className="mt-2 flex items-center gap-3 text-xs text-slate-600"><span>{answered}/{test.questionIds?.length || 0} answered</span><span><Clock3 className="mr-1 inline h-3.5 w-3.5" />{test.untimed ? 'Untimed' : `${Math.ceil((test.remainingSeconds || 0) / 60)} min left`}</span><span>{new Date(test.startedAt).toLocaleString()}</span></p><p className="mt-1 font-mono text-[10px] text-slate-400">ID: {test.sessionId}</p></div>
        <div className="flex gap-2"><button onClick={() => onDiscard(test.sessionId)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-rose-700"><Trash2 className="h-4 w-4"/>Discard</button><button onClick={() => onResume(test)} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"><Play className="h-4 w-4"/>Resume</button></div>
      </article>;
    })}
  </main>;
}
