import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  Building2,
  CheckCircle2,
  TrendingUp,
  Clock,
  PieChart as PieIcon,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { api } from '../services/api';
import { DashboardMetrics, Property } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function ReportsPage() {
  const { formatCurrency } = useI18n();
  const { success } = useToast();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [dateRange, setDateRange] = useState('2026-Q4');

  useEffect(() => {
    Promise.all([api.getDashboardMetrics(), api.getProperties()]).then(([m, p]) => {
      setMetrics(m);
      setProperties(p);
    });
  }, []);

  const exportReport = (reportName: string) => {
    success('Export Initiated', `Generating ${reportName} audit PDF summary.`);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Operations & Financial Analytics Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Aggregated SLA compliance, occupancy performance, contractor response times, and expense breakdowns.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            className="py-1.5 px-3 text-xs bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 font-medium"
          >
            <option value="2026-Q4">Q4 2026 (Oct - Dec)</option>
            <option value="2026-Q3">Q3 2026 (Jul - Sep)</option>
            <option value="2026-FY">Full Year 2026</option>
          </select>

          <button
            onClick={() => exportReport('Portfolio Performance')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Executive Dossier</span>
          </button>
        </div>
      </div>

      {/* Grid of Reports */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Report 1: SLA Resolution Compliance */}
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                SLA Compliance by Incident Priority
              </h3>
              <p className="text-xs text-slate-400">Resolution time vs contractual threshold</p>
            </div>
            <span className="text-xs font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
              96.8% Compliant
            </span>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Critical Priority (2-Hour Target)</span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">98.2% on time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-[#16865C] h-full rounded-full" style={{ width: '98.2%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">High Priority (6-Hour Target)</span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">95.4% on time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-[#16A6A0] h-full rounded-full" style={{ width: '95.4%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Medium & Low (24-Hour Target)</span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">97.0% on time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-[#4385D7] h-full rounded-full" style={{ width: '97%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Report 2: Property Occupancy Comparison */}
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Occupancy Benchmark Across Portfolios
              </h3>
              <p className="text-xs text-slate-400">Downtown vs Marina vs DIFC</p>
            </div>
            <span className="text-xs font-bold text-[#16A6A0] tabular-nums">
              {metrics?.occupancyRate || 93.3}% Average
            </span>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            {properties.map(p => {
              const occ = p.totalUnits ? Math.round(((p.occupiedUnits || 0) / p.totalUnits) * 100) : 0;
              return (
                <div key={p.id}>
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{p.name} ({p.area})</span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">{occ}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-[#16A6A0] h-full rounded-full" style={{ width: `${occ}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
