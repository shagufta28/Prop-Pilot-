import React, { useState, useEffect } from 'react';
import {
  Home,
  Wrench,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  Building2,
  Calendar,
  FileText,
  User,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { api } from '../services/api';
import { MaintenanceTicket, Tenant, Unit } from '../types';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function TenantPortalPage() {
  const { user } = useAuth();
  const { formatCurrency, formatDate } = useI18n();
  const { success, error } = useToast();

  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [activeLease, setActiveLease] = useState<any>(null);
  const [complaint, setComplaint] = useState('');
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [ticketData, leaseData] = await Promise.all([
        api.getTickets(),
        api.getLeases(),
      ]);
      setTickets(ticketData);
      if (leaseData.length > 0) {
        setActiveLease(leaseData[0]);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAiDiagnose = async () => {
    if (!complaint.trim()) {
      error('Input Required', 'Please describe your maintenance concern.');
      return;
    }
    setIsDiagnosing(true);
    try {
      const res = await api.classifyMaintenance({
        complaint,
        unitContext: 'Penthouse 4201',
        propertyContext: 'Burj Crown Residence',
      });
      setAiAnalysis(res);
      success('AI Diagnostic Ready', `Classified as ${res.category} (${res.priority} Priority)`);
    } catch (e: any) {
      error('AI Error', 'Could not run diagnostic');
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint.trim()) return;

    setSubmitting(true);
    try {
      await api.createTicket({
        title: aiAnalysis?.summary || 'Tenant Maintenance Request',
        description: complaint,
        propertyId: 'prop-burj-crown',
        propertyName: 'Burj Crown Residence',
        unitNumber: 'Penthouse 4201',
        category: aiAnalysis?.category || 'Plumbing',
        priority: aiAnalysis?.priority || 'High',
        status: 'New',
        aiAnalysis,
        createdBy: user?.fullName || 'Marcus Vance',
      });
      success('Work Order Dispatched', 'Your request has been routed to property management.');
      setComplaint('');
      setAiAnalysis(null);
      loadData();
    } catch (err: any) {
      error('Submission Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-5xl mx-auto">
      {/* Header Greeting */}
      <div className="bg-gradient-to-r from-[#101B2D] to-[#18263B] text-white p-6 sm:p-8 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A6A0] bg-[#16A6A0]/20 px-2 py-0.5 rounded">
            Tenant Resident Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">
            Welcome back, {user?.fullName || 'Marcus Vance'}
          </h1>
          <p className="text-slate-300 text-xs mt-1 max-w-xl">
            {activeLease?.propertyName || 'Burj Crown Residence'} · {activeLease?.unitNumber || 'Penthouse 4201'} · Tenancy #{activeLease?.leaseNumber || 'LS-2026-001'}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-[11px] text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full font-mono border border-emerald-800">
              Registered Ejari: {activeLease?.ejariNumber || 'EJ-2026-DXB-984210'}
            </span>
            <button
              type="button"
              onClick={() => success('Ejari Contract Ready', `Contract ${activeLease?.leaseNumber || 'LS-2026-001'} verified with Dubai Land Department.`)}
              className="text-[11px] text-white hover:text-[#16A6A0] underline transition-colors cursor-pointer"
            >
              Download Tenancy Summary
            </button>
          </div>
        </div>
      </div>

      {/* Residence & Lease Card */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 block mb-1">Residence</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {activeLease?.unitNumber || 'Penthouse 4201'}
          </p>
          <p className="text-xs text-slate-500">
            {activeLease?.propertyName || 'Burj Crown Residence'}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 block mb-1">Contract Validity</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {activeLease?.status || 'Active'} Lease
          </p>
          <p className="text-xs text-slate-500">
            {activeLease?.startDate || '2026-01-01'} to {activeLease?.endDate || '2026-12-31'}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 block mb-1">Monthly Lease Charge</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(activeLease?.monthlyRent || 38000)}
          </p>
          <p className="text-xs text-emerald-500 font-medium">
            {activeLease?.chequesCount || 4} Cheques ({activeLease?.paymentFrequency || 'Quarterly'})
          </p>
        </div>
      </div>


      {/* Smart Service Request Form with AI Assistant */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Report a Maintenance Concern
            </h2>
            <p className="text-xs text-slate-400">
              Describe the issue in your apartment. Gemini AI provides immediate safety advice and dispatches duty technicians.
            </p>
          </div>
          <span className="text-xs font-bold text-[#16A6A0] bg-[#16A6A0]/10 px-2 py-1 rounded flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Instant AI Triage
          </span>
        </div>

        <form onSubmit={handleTicketSubmit} className="space-y-4">
          <div>
            <textarea
              rows={3}
              value={complaint}
              onChange={e => setComplaint(e.target.value)}
              placeholder="e.g. Water is leaking from beneath the dishwasher and pooling on the marble floor..."
              required
              className="w-full p-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleAiDiagnose}
              disabled={isDiagnosing || !complaint.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[#16A6A0] hover:bg-teal-100 dark:hover:bg-teal-900 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isDiagnosing ? 'Running AI Diagnostics...' : '1. Diagnose with AI'}</span>
            </button>

            <button
              type="submit"
              disabled={submitting || !complaint.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>2. Submit Service Request</span>
            </button>
          </div>
        </form>

        {/* AI Immediate Advice Card */}
        {aiAnalysis && (
          <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#16A6A0] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Recommended Safety Protocol
              </span>
              <span className="font-bold text-[10px] bg-[#16A6A0] text-white px-2 py-0.5 rounded">
                Priority: {aiAnalysis.priority}
              </span>
            </div>
            <p className="text-slate-800 dark:text-slate-200 font-semibold">{aiAnalysis.summary}</p>
            <div className="space-y-1 text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Immediate Steps for Tenant:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {aiAnalysis.recommendedActions?.map((act: string, idx: number) => (
                  <li key={idx}>{act}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Active Service Requests for Tenant */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          My Active Service Requests
        </h3>

        {tickets.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No active maintenance requests for your apartment.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tickets.map(t => (
              <div key={t.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{t.id}</span>
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{t.title}</h4>
                  <p className="text-slate-500 mt-0.5">{t.description}</p>
                </div>
                <div className="text-right sm:shrink-0">
                  <span className="text-[11px] text-slate-400 block">SLA Target</span>
                  <span className="font-bold text-amber-500 tabular-nums">Within 4 Hours</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
