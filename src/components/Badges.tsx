import React from 'react';
import { TicketPriority, TicketStatus, PropertyStatus, UnitOccupancyStatus, InvoiceStatus } from '../types';

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const styles: Record<TicketPriority, { bg: string; text: string; label: string }> = {
    Critical: { bg: 'bg-rose-50 dark:bg-rose-950/50', text: 'text-[#D84F55] border-rose-200 dark:border-rose-900', label: 'Critical' },
    High: { bg: 'bg-amber-50 dark:bg-amber-950/50', text: 'text-[#D99A35] border-amber-200 dark:border-amber-900', label: 'High' },
    Medium: { bg: 'bg-blue-50 dark:bg-blue-950/50', text: 'text-[#4385D7] border-blue-200 dark:border-blue-900', label: 'Medium' },
    Low: { bg: 'bg-slate-50 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700', label: 'Low' },
  };

  const style = styles[priority] || styles.Low;

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${style.bg} ${style.text}`}>
      {style.label}
    </span>
  );
}

export function StatusBadge({
  status,
}: {
  status: TicketStatus | PropertyStatus | UnitOccupancyStatus | InvoiceStatus | string;
}) {
  const normalized = String(status).toLowerCase();

  let colorClass = 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';

  if (['active', 'occupied', 'resolved', 'paid', 'preferred', 'available'].includes(normalized)) {
    colorClass = 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16865C] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
  } else if (['in progress', 'assigned', 'sent', 'partially paid', 'notice', 'busy'].includes(normalized)) {
    colorClass = 'bg-sky-50 dark:bg-sky-950/40 text-[#4385D7] dark:text-sky-300 border-sky-200 dark:border-sky-800';
  } else if (['on hold', 'under maintenance', 'reserved', 'draft'].includes(normalized)) {
    colorClass = 'bg-amber-50 dark:bg-amber-950/40 text-[#D99A35] dark:text-amber-300 border-amber-200 dark:border-amber-800';
  } else if (['overdue', 'cancelled', 'suspended', 'archived', 'critical', 'closed'].includes(normalized)) {
    colorClass = 'bg-rose-50 dark:bg-rose-950/40 text-[#D84F55] dark:text-rose-300 border-rose-200 dark:border-rose-800';
  } else if (['new', 'vacant'].includes(normalized)) {
    colorClass = 'bg-teal-50 dark:bg-teal-950/40 text-[#16A6A0] dark:text-teal-300 border-teal-200 dark:border-teal-800';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${colorClass}`}>
      {status}
    </span>
  );
}
