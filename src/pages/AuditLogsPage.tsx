import React, { useState, useEffect } from 'react';
import { ShieldCheck, Search, Filter, Lock, Clock, User, Download } from 'lucide-react';
import { api } from '../services/api';
import { AuditLog } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function AuditLogsPage() {
  const { formatDate } = useI18n();
  const { success } = useToast();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState('all');

  useEffect(() => {
    api.getAuditLogs().then(data => {
      setLogs(data);
      setLoading(false);
    });
  }, []);

  const exportAudit = () => {
    const headers = ['Log ID', 'Timestamp', 'Actor', 'Action', 'Resource', 'Details'];
    const rows = filtered.map(l => [
      l.id,
      l.timestamp,
      `"${l.userName}"`,
      l.action,
      l.resourceType,
      `"${l.details.replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `proppilot-audit-log-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Audit Exported', 'Downloaded immutable audit trail to CSV.');
  };

  const filtered = logs.filter(l => {
    const matchesSearch =
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.userName.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase());
    const matchesRes = resourceFilter === 'all' || l.resourceType === resourceFilter;
    return matchesSearch && matchesRes;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Security & Operations Audit Trail
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              <span>Immutable Ledger</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Cryptographically timestamped record of administrative actions, ticket transitions, and financial mutations.
          </p>
        </div>

        <button
          onClick={exportAudit}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121D2F] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#18263B] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {/* Filter */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search audit actions, users, descriptions..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
          />
        </div>

        <select
          value={resourceFilter}
          onChange={e => setResourceFilter(e.target.value)}
          className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Resource Types</option>
          <option value="Property">Property</option>
          <option value="MaintenanceTicket">MaintenanceTicket</option>
          <option value="Expense">Expense</option>
          <option value="Invoice">Invoice</option>
          <option value="Organization">Organization</option>
        </select>
      </div>

      {/* Audit Table */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Target Resource</th>
              <th className="py-3 px-4">Event Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map(l => (
              <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                <td className="py-3.5 px-4 tabular-nums text-slate-500 font-mono whitespace-nowrap">
                  {formatDate(l.timestamp)}
                </td>
                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {l.userName}
                </td>
                <td className="py-3.5 px-4">
                  <span className="font-mono text-[11px] font-bold text-[#16A6A0] bg-[#16A6A0]/10 px-2 py-0.5 rounded">
                    {l.action}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                  {l.resourceType}
                </td>
                <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-md">
                  {l.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
