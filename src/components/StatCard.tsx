import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  change?: string;
  isPositive?: boolean;
  icon: LucideIcon;
  iconBg?: string;
}

export function StatCard({
  title,
  value,
  subValue,
  change,
  isPositive = true,
  icon: Icon,
  iconBg = 'bg-[#16A6A0]/10 text-[#16A6A0]',
}: StatCardProps) {
  return (
    <div className="bg-white dark:bg-[#121D2F] border border-[#E6EAF0] dark:border-[#1E2D42] rounded-xl p-5 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {title}
        </span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
          {value}
        </div>
        {change && (
          <span
            className={`text-xs font-semibold tabular-nums ${
              isPositive ? 'text-[#16865C]' : 'text-[#D84F55]'
            }`}
          >
            {change}
          </span>
        )}
      </div>
      {subValue && (
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 truncate">
          {subValue}
        </p>
      )}
    </div>
  );
}
