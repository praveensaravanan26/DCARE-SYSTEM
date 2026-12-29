import React, { useState, useEffect } from 'react';
import { AnimatedCounter } from './LoadingStates';

export const RiskGauge = ({ score = 0, level = 'LOW', recommendation = '' }) => {
  const numScore = Math.max(0, Math.min(100, Number(score) || 0));
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnimatedPct(numScore), 80);
    return () => clearTimeout(t);
  }, [numScore]);

  const getColor = (lvl) => {
    switch (lvl?.toUpperCase()) {
      case 'CRITICAL': return '#ef4444';
      case 'HIGH': return '#f97316';
      case 'MEDIUM': return '#f59e0b';
      default: return '#10b981';
    }
  };

  const color = getColor(level);
  const circumference = 2 * Math.PI * 48;
  const strokeDashoffset = circumference - (animatedPct / 100) * circumference;

  return (
    <div className="dcare-card-lift flex flex-col items-center justify-center p-6 text-center">
      <h3 className="text-[12px] font-semibold tracking-wider uppercase mb-3" style={{ color: 'var(--text-muted)' }}>
        Risk Score
      </h3>

      <div className="relative flex items-center justify-center w-40 h-40">
        <div
          className="absolute inset-4 rounded-full opacity-20 blur-xl transition-colors duration-500"
          style={{ backgroundColor: color }}
        />
        <svg className="w-full h-full transform -rotate-90 relative z-10" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="48"
            stroke="var(--gauge-track)"
            strokeWidth="10"
            fill="transparent"
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{
              transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
              filter: `drop-shadow(0 0 6px ${color}88)`
            }}
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center z-10">
          <span className="text-3xl font-extrabold font-heading" style={{ color: 'var(--text-primary)' }}>
            <AnimatedCounter value={numScore} decimals={1} duration={900} />
          </span>
          <span
            className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mt-1"
            style={{ color, backgroundColor: `${color}1f`, border: `1px solid ${color}44` }}
          >
            {level}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t w-full text-center" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          AI Decision-Support Recommendation
        </div>
        <div className="text-xs font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
          {recommendation || 'Standard Processing Protocol'}
        </div>
      </div>
    </div>
  );
};
