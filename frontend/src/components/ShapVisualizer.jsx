import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export const ShapVisualizer = ({ shapSummary }) => {
  if (!shapSummary || !shapSummary.top_contributors) {
    return (
      <div className="dcare-card p-6 text-center text-slate-400 text-sm">
        SHAP Explainability feature weights are computed upon risk evaluation.
      </div>
    );
  }

  const contributors = shapSummary.top_contributors || [];

  return (
    <div className="dcare-card">
      <div className="pb-4 mb-4 border-b flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h3 className="font-heading font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>
            Why This Score? (SHAP)
          </h3>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Top factors pushing risk up or down
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1 text-orange-500 font-semibold">
            <TrendingUp size={13} /> Increases Risk
          </span>
          <span className="flex items-center gap-1 text-emerald-500 font-semibold">
            <TrendingDown size={13} /> Lowers Risk
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {contributors.map((c, idx) => {
          const isPositive = c.shap_value > 1e-6;
          const isNegative = c.shap_value < -1e-6;
          const pct = isPositive || isNegative ? Math.min(100, Math.round(c.abs_shap * 100 * 2.5)) : 4;

          return (
            <div
              key={idx}
              className="p-3.5 rounded-xl border transition-all duration-200 hover:translate-x-0.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                animation: `pageSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 65}ms both`
              }}
            >
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {c.feature_name}
                </span>
                <span className={`text-xs font-mono font-bold ${isPositive ? 'text-orange-500' : isNegative ? 'text-emerald-500' : 'text-slate-400'}`}>
                  {isPositive ? '+' : ''}{c.shap_value.toFixed(3)}
                </span>
              </div>

              <div className="w-full h-2 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--gauge-track)' }}>
                <div
                  className={`h-full rounded-full animate-bar-grow ${isPositive ? 'bg-gradient-to-r from-amber-500 to-orange-500' : isNegative ? 'bg-gradient-to-r from-teal-500 to-emerald-500' : 'bg-slate-500'}`}
                  style={{ width: `${Math.max(isPositive || isNegative ? 8 : 3, pct)}%` }}
                />
              </div>

              <div className="text-xs mt-2 flex items-start gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                <span className="font-mono font-semibold" style={{ color: 'var(--text-muted)' }}>Rationale:</span>
                <span>{c.interpretation}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
