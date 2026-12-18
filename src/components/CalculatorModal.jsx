import { useState } from 'react';
import { X, Calculator } from 'lucide-react';

function factorial(n) {
  if (n < 0 || !Number.isFinite(n)) return NaN;
  if (n > 170) return Infinity;
  const k = Math.floor(n);
  if (k !== n) return NaN;
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

export default function CalculatorModal({ open, onClose }) {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');
  const [deg, setDeg] = useState(true);
  const [memory, setMemory] = useState(0);

  if (!open) return null;

  const toRad = (x) => (deg ? (x * Math.PI) / 180 : x);

  const evaluate = () => {
    try {
      const cleaned = expr.trim();
      if (!cleaned) return;
      const scope = {
        sin: (x) => Math.sin(toRad(x)),
        cos: (x) => Math.cos(toRad(x)),
        tan: (x) => Math.tan(toRad(x)),
        asin: (x) => (deg ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)),
        acos: (x) => (deg ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)),
        atan: (x) => (deg ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)),
        ln: Math.log,
        log: (x) => Math.log10(x),
        log2: (x) => Math.log2(x),
        sqrt: Math.sqrt,
        cbrt: Math.cbrt,
        exp: Math.exp,
        abs: Math.abs,
        fact: factorial,
        PI: Math.PI,
        E: Math.E,
      };
      const jsExpr = cleaned
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'PI')
        .replace(/\^/g, '**')
        .replace(/(\d+(?:\.\d+)?)!/g, 'fact($1)');

      if (!/^[0-9+\-*/().,\sA-Za-z_]+$/.test(jsExpr)) {
        setResult('Error');
        return;
      }

      const fn = new Function(...Object.keys(scope), `return (${jsExpr});`);
      const val = fn(...Object.values(scope));
      if (typeof val !== 'number' || Number.isNaN(val)) {
        setResult('Error');
      } else {
        const formatted = Number.isFinite(val)
          ? Number(val.toPrecision(10)).toString()
          : val.toString();
        setResult(formatted);
        setExpr(formatted);
      }
    } catch {
      setResult('Error');
    }
  };

  const append = (tok) => setExpr((prev) => prev + tok);

  const buttons = [
    ['sin(', 'cos(', 'tan(', 'ln(', 'log('],
    ['asin(', 'acos(', 'atan(', 'log2(', 'exp('],
    ['sqrt(', 'cbrt(', '^', '(', ')'],
    ['7', '8', '9', '÷', 'π'],
    ['4', '5', '6', '×', 'E'],
    ['1', '2', '3', '-', '!'],
    ['0', '.', 'abs(', '+', '='],
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[340px] max-w-[95vw] overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-[#0B2D5C] px-3.5 py-2 text-white">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Calculator className="h-4 w-4" />
          Scientific Calculator
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDeg((d) => !d)}
            className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
          >
            {deg ? 'DEG' : 'RAD'}
          </button>
          <button onClick={onClose} className="rounded p-0.5 hover:bg-white/15">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2 bg-slate-50 p-3">
        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') evaluate();
          }}
          placeholder="0"
          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
        />
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-medium text-slate-400">
            M: {memory}
          </span>
          <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {result}
          </span>
        </div>

        {/* Memory & clear row */}
        <div className="grid grid-cols-5 gap-1">
          <button
            onClick={() => setExpr((p) => p + String(memory))}
            className="rounded bg-slate-200 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
          >
            MR
          </button>
          <button
            onClick={() => setMemory(parseFloat(result) || 0)}
            className="rounded bg-slate-200 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
          >
            MS
          </button>
          <button
            onClick={() => setMemory(0)}
            className="rounded bg-slate-200 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
          >
            MC
          </button>
          <button
            onClick={() => setExpr((p) => p.slice(0, -1))}
            className="rounded bg-amber-100 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"
          >
            BKSP
          </button>
          <button
            onClick={() => {
              setExpr('');
              setResult('0');
            }}
            className="rounded bg-red-100 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-200"
          >
            AC
          </button>
        </div>

        {/* Keypad */}
        <div className="space-y-1">
          {buttons.map((row, ri) => (
            <div key={ri} className="grid grid-cols-5 gap-1">
              {row.map((btn) => {
                const isEq = btn === '=';
                const isOp = ['+', '-', '×', '÷', '^', '!'].includes(btn);
                const isNum = /^[0-9.]$/.test(btn);
                return (
                  <button
                    key={btn}
                    onClick={() => (isEq ? evaluate() : append(btn))}
                    className={`rounded py-1.5 font-mono text-xs font-semibold transition ${
                      isEq
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : isNum
                        ? 'border border-slate-200 bg-white text-slate-900 hover:bg-slate-100'
                        : isOp
                        ? 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                        : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {btn.length > 1 ? btn.replace(/\($/, '') : btn}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
