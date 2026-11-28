import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert, OctagonAlert } from 'lucide-react';
import type { RiskCategory } from '../types';

export function getRiskMeta(category: RiskCategory) {
  switch (category) {
    case 'LOW':
      return {
        label: 'LOW RISK',
        colorHex: '#16A36A',
        textClass: 'text-[#16A36A] dark:text-emerald-400',
        bgClass: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70',
        barClass: 'bg-[#16A36A]',
        Icon: ShieldCheck,
        description: 'No major scam indicators detected in the submitted content.',
      };
    case 'MODERATE':
      return {
        label: 'MODERATE RISK',
        colorHex: '#E5A000',
        textClass: 'text-[#B45309] dark:text-amber-400',
        bgClass: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70',
        barClass: 'bg-[#E5A000]',
        Icon: AlertTriangle,
        description: 'Some suspicious or incomplete elements require verification.',
      };
    case 'HIGH':
      return {
        label: 'HIGH RISK',
        colorHex: '#EA580C',
        textClass: 'text-orange-700 dark:text-orange-400',
        bgClass: 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/70',
        barClass: 'bg-orange-600',
        Icon: ShieldAlert,
        description: 'Multiple concerning recruitment fraud indicators detected.',
      };
    case 'CRITICAL':
      return {
        label: 'CRITICAL RISK',
        colorHex: '#E5484D',
        textClass: 'text-[#E5484D] dark:text-rose-400',
        bgClass: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70',
        barClass: 'bg-[#E5484D]',
        Icon: OctagonAlert,
        description: 'Strong scam indicators present. Avoid payments and sharing sensitive data.',
      };
  }
}

export const RiskBadge: React.FC<{ category: RiskCategory; score?: number }> = ({ category, score }) => {
  const meta = getRiskMeta(category);
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold tracking-wide rounded-md border whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.textClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
      {typeof score === 'number' && <span className="font-mono tabular-nums opacity-80">({score})</span>}
    </span>
  );
};

export const RiskGauge: React.FC<{ score: number; category: RiskCategory; size?: number }> = ({
  score,
  category,
  size = 168,
}) => {
  const meta = getRiskMeta(category);
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={`Risk score ${clamped} out of 100`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.colorHex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-bold font-display tabular-nums text-[#101B32] dark:text-white leading-none">
          {clamped}
        </span>
        <span className="text-xs font-medium text-[#697586] dark:text-slate-400 mt-1">out of 100</span>
      </div>
    </div>
  );
};
