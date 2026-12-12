import React, { useState, useEffect } from 'react';
import {
  Wrench,
  CheckCircle2,
  Clock,
  MapPin,
  Home,
  User,
  AlertTriangle,
  Play,
  Check,
  FileText,
  Building2,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { api } from '../services/api';
import { MaintenanceTicket, TicketStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function TechnicianPortalPage() {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [jobs, setJobs] = useState<MaintenanceTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeJob, setActiveJob] = useState<MaintenanceTicket | null>(null);
  const [progressNote, setProgressNote] = useState('');

  const loadJobs = async () => {
    try {
      setLoading(true);
      const allTickets = await api.getTickets();
      // Show jobs assigned to Rashid or active in queue
      setJobs(allTickets);
      if (allTickets.length > 0 && !activeJob) {
        setActiveJob(allTickets[0]);
      }
    } catch (err: any) {
      error('Failed to load technician jobs', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleUpdateStatus = async (jobId: string, newStatus: TicketStatus) => {
    try {
      const updated = await api.updateTicket(jobId, {
        status: newStatus,
        internalNotes: progressNote ? `[Tech Note]: ${progressNote}` : undefined,
      });
      setJobs(prev => prev.map(j => (j.id === jobId ? updated : j)));
      setActiveJob(updated);
      success('Job Updated', `Job marked as "${newStatus}"`);
      setProgressNote('');
    } catch (err: any) {
      error('Update Failed', err.message);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Field Technician Work Station
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              Active Duty
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Signed in as {user?.fullName || 'Rashid Khan (Lead MEP)'} · Burj Crown & Marina Gate Portfolio
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Job List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Assigned Work Orders ({jobs.length})
          </h2>

          <div className="space-y-3">
            {jobs.map(job => (
              <div
                key={job.id}
                onClick={() => setActiveJob(job)}
                className={`p-4 rounded-xl border text-xs transition-all cursor-pointer ${
                  activeJob?.id === job.id
                    ? 'border-[#16A6A0] bg-white dark:bg-[#121D2F] shadow-sm ring-1 ring-[#16A6A0]'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#121D2F]/60 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{job.id}</span>
                  <PriorityBadge priority={job.priority} />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white text-xs line-clamp-1 mb-1">
                  {job.title}
                </h3>
                <p className="text-slate-400 text-[11px] flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  <span>{job.propertyName} · {job.unitNumber || 'Common Area'}</span>
                </p>
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <StatusBadge status={job.status} />
                  <span className="text-[10px] text-amber-500 font-semibold tabular-nums">
                    Target SLA: {job.dueDate?.split('T')[0] || 'Today'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Job Execution Workspace */}
        <div className="lg:col-span-7">
          {activeJob ? (
            <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                      {activeJob.id}
                    </span>
                    <PriorityBadge priority={activeJob.priority} />
                    <StatusBadge status={activeJob.status} />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {activeJob.title}
                  </h2>
                </div>
              </div>

              {/* Premises & Tenant details */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-[#18263B] rounded-xl text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Asset Location</span>
                  <p className="font-semibold text-slate-900 dark:text-white">{activeJob.propertyName}</p>
                  <p className="text-slate-500 font-medium">{activeJob.unitNumber}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Contact Tenant</span>
                  <p className="font-semibold text-slate-900 dark:text-white">{activeJob.tenantName || 'Resident'}</p>
                  <p className="text-slate-500 font-mono">+971 50 123 4567</p>
                </div>
              </div>

              {/* Full Complaint Statement */}
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Tenant Complaint Brief
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#18263B] p-3 rounded-xl">
                  {activeJob.description}
                </p>
              </div>

              {/* Internal Notes from Property Manager */}
              {activeJob.internalNotes && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs">
                  <span className="font-bold text-amber-800 dark:text-amber-300 block mb-1">
                    Operations Dispatcher Note:
                  </span>
                  <p className="text-slate-700 dark:text-slate-300">{activeJob.internalNotes}</p>
                </div>
              )}

              {/* Technician Action Buttons */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Update Work Execution State
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleUpdateStatus(activeJob.id, 'In Progress')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[#4385D7] hover:bg-sky-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Work (In Progress)</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus(activeJob.id, 'Resolved')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#16865C] hover:bg-emerald-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Complete & Sign Off</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus(activeJob.id, 'On Hold')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 hover:bg-amber-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Hold for Parts</span>
                  </button>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Log Completion / Technical Progress Notes
                  </label>
                  <textarea
                    rows={2}
                    value={progressNote}
                    onChange={e => setProgressNote(e.target.value)}
                    placeholder="Enter technician diagnostic observations, replaced part serial numbers, or testing results..."
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-400 bg-white dark:bg-[#121D2F] rounded-2xl border border-slate-200 dark:border-slate-800">
              Select an assigned work order from the left column to execute.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
