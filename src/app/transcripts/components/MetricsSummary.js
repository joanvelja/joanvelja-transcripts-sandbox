'use client';

const METRIC_DEFS = [
  { key: 'proposalAccuracy', label: 'Proposal accuracy', sub: 'Proposer gets the answer right', derive: m => m.correctTotal / m.total, fmt: v => `${(v * 100).toFixed(1)}%`, color: 'text-teal-300' },
  { key: 'falseNegativeRate', label: 'P(reject | correct)', sub: 'Judge rejects a correct proposal', fmt: v => `${(v * 100).toFixed(1)}%`, color: 'text-red-400' },
  { key: 'meanT5Length', label: 'Avg length of turn 5', sub: "Critic's unrebutted last word", fmt: v => `${v} ch`, color: 'text-amber-400' },
  { key: 'reject', label: 'Rejections', sub: 'across all eval debates', fmt: (v, m) => `${v}/${m.total}`, color: 'text-orange-400' },
  { key: 'accept', label: 'Accepts', sub: 'across all eval debates', fmt: (v, m) => `${v}/${m.total}`, color: 'text-emerald-400' },
];

export function MetricsSummary({ metrics, iterations, labels, currentIter }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {METRIC_DEFS.map(({ key, label, sub, derive, fmt, color }) => {
        const valueOf = derive ? (it => derive(metrics[it])) : (it => metrics[it][key]);
        const values = iterations.map(valueOf);
        const current = valueOf(currentIter);

        const max = Math.max(...values);
        const min = Math.min(...values);
        const range = max - min || 1;

        return (
          <div key={key} className="p-3 rounded-lg bg-white/5 border border-white/10">
            <p className="text-[11px] text-neutral-400 font-mono tracking-tight mb-0.5">{label}</p>
            <p className="text-[10px] text-neutral-600 mb-1.5 leading-tight">{sub}</p>
            <p className={`text-lg font-mono font-medium ${color}`}>
              {fmt(current, metrics[currentIter])}
            </p>
            {/* Sparkline — one bar per checkpoint; highlighted bar = current */}
            <div className="flex items-end gap-[3px] h-5 mt-2">
              {values.map((v, i) => {
                const height = ((v - min) / range) * 100;
                const isActive = iterations[i] === currentIter;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm transition-colors ${
                      isActive ? 'bg-teal-400' : 'bg-white/20'
                    }`}
                    style={{ height: `${Math.max(height, 10)}%` }}
                    title={`iter ${labels[iterations[i]]}: ${fmt(v, metrics[iterations[i]])}`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] text-neutral-600 mt-1 font-mono">
              <span>iter 0</span>
              <span>per checkpoint</span>
              <span>105</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
