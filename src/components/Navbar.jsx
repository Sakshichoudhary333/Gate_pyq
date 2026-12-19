import {
  BookOpen,
  BarChart3,
  History,
  Home,
  SlidersHorizontal,
  GraduationCap,
  Star,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Overview', icon: Home },
  { id: 'tests', label: 'Tests', icon: BookOpen },
  { id: 'custom', label: 'Custom Test', icon: SlidersHorizontal },
  { id: 'important', label: 'Important', icon: Star },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
];

export default function Navbar({ activeView, onNavigate, historyCount, importantCount, hasInProgress, onResume }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B2D5C] text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              GATE CSE <span className="text-blue-700">PYQ</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Verified 2010–2026
            </div>
          </div>
        </button>

        {/* Nav links */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.id === 'history' && historyCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    {historyCount}
                  </span>
                )}
                {item.id === 'important' && importantCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                    {importantCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right action */}
        <div className="flex items-center gap-2">
          {hasInProgress && (
            <button
              onClick={onResume}
              className="hidden items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 sm:inline-flex"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
              Resume Test
            </button>
          )}
          <button
            onClick={() => onNavigate('tests')}
            className="rounded-lg bg-[#0B2D5C] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#103d7a] sm:text-sm"
          >
            Start Test
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 md:hidden thin-scroll">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.id === 'important' && importantCount > 0 && (
                <span className="rounded-full bg-amber-200 px-1 py-0.5 text-[9px] font-semibold text-amber-900 leading-none">
                  {importantCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
