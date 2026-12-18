import { useMemo, useState } from 'react';
import { Play, SlidersHorizontal, RotateCcw } from 'lucide-react';

const ALL_YEARS = Array.from({ length: 17 }, (_, i) => 2026 - i); // 2026..2010

export default function CustomTestView({ metadata, questions, onLaunchCustom }) {
  const [selectedYears, setSelectedYears] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState(['MCQ', 'MSQ', 'NAT']);
  const [selectedMarks, setSelectedMarks] = useState([1, 2]);
  const [count, setCount] = useState(25);
  const [durationMinutes, setDurationMinutes] = useState(65);
  const [untimed, setUntimed] = useState(false);
  const [onlyInlineSol, setOnlyInlineSol] = useState(false);
  const [shuffle, setShuffle] = useState(true);

  const toggleItem = (list, setList, val) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const availableCount = useMemo(() => {
    return questions.filter((q) => {
      if (selectedYears.length > 0 && !selectedYears.includes(q.year)) return false;
      if (selectedSubjects.length > 0 && !selectedSubjects.includes(q.subject)) return false;
      if (selectedTypes.length > 0 && !selectedTypes.includes(q.type)) return false;
      if (selectedMarks.length > 0 && !selectedMarks.includes(q.marks)) return false;
      if (onlyInlineSol && !q.explanation) return false;
      return true;
    }).length;
  }, [questions, selectedYears, selectedSubjects, selectedTypes, selectedMarks, onlyInlineSol]);

  const effectiveCount = Math.min(count, availableCount);

  const handleReset = () => {
    setSelectedYears([]);
    setSelectedSubjects([]);
    setSelectedTypes(['MCQ', 'MSQ', 'NAT']);
    setSelectedMarks([1, 2]);
    setCount(25);
    setDurationMinutes(65);
    setUntimed(false);
    setOnlyInlineSol(false);
    setShuffle(true);
  };

  const handleStart = () => {
    if (effectiveCount === 0) return;
    onLaunchCustom({
      years: selectedYears,
      subjects: selectedSubjects,
      types: selectedTypes,
      marks: selectedMarks,
      count: effectiveCount,
      durationMinutes,
      untimed,
      onlyWithInlineSolution: onlyInlineSol,
      shuffle,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <SlidersHorizontal className="h-6 w-6 text-blue-700" />
            Custom Test Builder
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mix years, subjects, question types (MCQ/MSQ/NAT), and marks to build your ideal GATE practice test.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        {/* Years */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-bold text-slate-900">
              Years {selectedYears.length === 0 ? '(All 2010–2026)' : `(${selectedYears.length} selected)`}
            </label>
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setSelectedYears([2024, 2025, 2026])}
                className="font-semibold text-blue-700 hover:underline"
              >
                Last 3 yrs
              </button>
              <button
                onClick={() => setSelectedYears([2022, 2023, 2024, 2025, 2026])}
                className="font-semibold text-blue-700 hover:underline"
              >
                Last 5 yrs
              </button>
              {selectedYears.length > 0 && (
                <button
                  onClick={() => setSelectedYears([])}
                  className="font-semibold text-slate-500 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALL_YEARS.map((yr) => {
              const active = selectedYears.includes(yr);
              return (
                <button
                  key={yr}
                  onClick={() => toggleItem(selectedYears, setSelectedYears, yr)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#0B2D5C] bg-[#0B2D5C] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subjects */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-bold text-slate-900">
              Subjects {selectedSubjects.length === 0 ? '(All Subjects)' : `(${selectedSubjects.length} selected)`}
            </label>
            {selectedSubjects.length > 0 && (
              <button
                onClick={() => setSelectedSubjects([])}
                className="text-xs font-semibold text-slate-500 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {metadata.subjects.map((s) => {
              const active = selectedSubjects.includes(s.name);
              return (
                <button
                  key={s.name}
                  onClick={() => toggleItem(selectedSubjects, setSelectedSubjects, s.name)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {s.name} <span className="text-[10px] opacity-65">({s.questionCount})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Type & Marks */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-900">Question Types</label>
            <div className="flex flex-wrap gap-2">
              {['MCQ', 'MSQ', 'NAT'].map((t) => {
                const active = selectedTypes.includes(t);
                return (
                  <button
                    key={t}
                    onClick={() => {
                      const next = active
                        ? selectedTypes.filter((x) => x !== t)
                        : [...selectedTypes, t];
                      if (next.length > 0) setSelectedTypes(next);
                    }}
                    className={`rounded-lg border px-4 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-[#0B2D5C] bg-[#0B2D5C] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-900">Marks</label>
            <div className="flex flex-wrap gap-2">
              {[1, 2].map((m) => {
                const active = selectedMarks.includes(m);
                return (
                  <button
                    key={m}
                    onClick={() => {
                      const next = active
                        ? selectedMarks.filter((x) => x !== m)
                        : [...selectedMarks, m];
                      if (next.length > 0) setSelectedMarks(next);
                    }}
                    className={`rounded-lg border px-4 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-[#0B2D5C] bg-[#0B2D5C] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {m} Mark{m > 1 ? 's' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Count & Duration */}
        <div className="grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <label className="font-bold text-slate-900">Number of Questions</label>
              <span className="font-mono font-bold text-blue-700">{effectiveCount}</span>
            </div>
            <input
              type="range"
              min={5}
              max={Math.min(100, Math.max(5, availableCount))}
              value={Math.min(count, Math.max(5, availableCount))}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCount(val);
                setDurationMinutes(Math.max(10, Math.round(val * (180 / 65))));
              }}
              className="w-full accent-[#0B2D5C]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>5</span>
              <span>{availableCount.toLocaleString()} matching PYQs available</span>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <label className="font-bold text-slate-900">Timer (minutes)</label>
              <span className="font-mono font-bold text-blue-700">
                {untimed ? 'Untimed' : `${durationMinutes} min`}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={180}
              step={5}
              disabled={untimed}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full accent-[#0B2D5C] disabled:opacity-40"
            />
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={untimed}
                  onChange={(e) => setUntimed(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Untimed
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={shuffle}
                  onChange={(e) => setShuffle(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Shuffle questions
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={onlyInlineSol}
                  onChange={(e) => setOnlyInlineSol(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Only inline solutions (2025–2026)
              </label>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-700">
            Ready to launch <strong className="text-slate-900">{effectiveCount}</strong> verified PYQs{' '}
            {untimed ? '(untimed)' : `(${durationMinutes} min timer)`}
          </div>
          <button
            disabled={effectiveCount === 0}
            onClick={handleStart}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2D5C] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#103d7a] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Launch Custom Test
          </button>
        </div>
      </div>
    </div>
  );
}
