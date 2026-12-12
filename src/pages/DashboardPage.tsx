import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  Home,
  Users,
  Wrench,
  Clock,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Plus,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Receipt,
  Truck,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { StatCard } from '../components/StatCard';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { api } from '../services/api';
import { DashboardMetrics, MaintenanceTicket, Property } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function DashboardPage() {
  const navigate = useNavigate();
  const { t, formatCurrency, formatDate } = useI18n();
  const { success, error } = useToast();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [recentTickets, setRecentTickets] = useState<MaintenanceTicket[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Action Modals
  const [showAddTicketModal, setShowAddTicketModal] = useState(false);
  const [newTicketTitle, setNewTicketTitle] = useState('');
  const [newTicketDesc, setNewTicketDesc] = useState('');
  const [newTicketProperty, setNewTicketProperty] = useState('');
  const [newTicketPriority, setNewTicketPriority] = useState('High');
  const [newTicketCategory, setNewTicketCategory] = useState('Plumbing');
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [dashMetrics, propList, ticketList] = await Promise.all([
        api.getDashboardMetrics(),
        api.getProperties(),
        api.getTickets(),
      ]);
      setMetrics(dashMetrics);
      setProperties(propList);
      setRecentTickets(ticketList.slice(0, 5));
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAiClassify = async () => {
    if (!newTicketDesc.trim()) return;
    setIsAiAnalyzing(true);
    try {
      const res = await api.classifyMaintenance({
        complaint: newTicketDesc,
        propertyContext: properties.find(p => p.id === newTicketProperty)?.name,
      });
      setAiSuggestion(res);
      setNewTicketCategory(res.category);
      setNewTicketPriority(res.priority);
      if (!newTicketTitle.trim()) {
        setNewTicketTitle(res.summary);
      }
      success('AI Diagnostic Complete', `Category set to ${res.category} (${res.priority} priority)`);
    } catch (err: any) {
      error('AI Service Error', 'Using manual selection.');
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const handleCreateTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketTitle || !newTicketProperty) {
      error('Validation Error', 'Please select a property and provide a ticket title.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === newTicketProperty);
      await api.createTicket({
        title: newTicketTitle,
        description: newTicketDesc,
        propertyId: newTicketProperty,
        propertyName: propObj?.name,
        category: newTicketCategory as any,
        priority: newTicketPriority as any,
        status: 'New',
        aiAnalysis: aiSuggestion || undefined,
        createdBy: 'Property Manager',
      });
      success('Ticket Created', `Maintenance incident ${newTicketTitle} dispatched.`);
      setShowAddTicketModal(false);
      setNewTicketTitle('');
      setNewTicketDesc('');
      setAiSuggestion(null);
      loadData();
    } catch (err: any) {
      error('Creation Failed', err.message);
    }
  };

  const PIE_COLORS = ['#16A6A0', '#4385D7', '#D99A35', '#D84F55', '#8B5CF6'];

  if (loading && !metrics) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Page Header with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Executive Operations Command
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time portfolio metrics, occupancy telemetry, and facilities SLA tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              if (properties.length > 0) setNewTicketProperty(properties[0].id);
              setShowAddTicketModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Maintenance Ticket</span>
          </button>
          <button
            onClick={() => navigate('/app/ai-assistant')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 hover:border-[#16A6A0] rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#16A6A0]" />
            <span>AI Facility Assistant</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards (8 Key Indicators) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Properties"
          value={metrics?.totalProperties || 0}
          subValue="4 Prime Assets in Dubai"
          icon={Building2}
          iconBg="bg-blue-50 dark:bg-blue-950/50 text-[#4385D7]"
        />
        <StatCard
          title="Portfolio Occupancy"
          value={`${metrics?.occupancyRate || 0}%`}
          change="+1.8% vs last mo"
          subValue={`${metrics?.occupiedUnits || 0} / ${metrics?.totalUnits || 0} Total Units`}
          icon={Home}
          iconBg="bg-teal-50 dark:bg-teal-950/50 text-[#16A6A0]"
        />
        <StatCard
          title="Open Maintenance"
          value={metrics?.openMaintenanceRequests || 0}
          change={metrics?.overdueRequests ? `${metrics.overdueRequests} Overdue SLA` : 'All On Track'}
          isPositive={!metrics?.overdueRequests}
          subValue="Active technician queues"
          icon={Wrench}
          iconBg="bg-amber-50 dark:bg-amber-950/50 text-[#D99A35]"
        />
        <StatCard
          title="Monthly M&O Expenses"
          value={formatCurrency(metrics?.monthlyMaintenanceExpenses || 0, metrics?.currency)}
          subValue="5% UAE VAT Reconciled"
          icon={DollarSign}
          iconBg="bg-emerald-50 dark:bg-emerald-950/50 text-[#16865C]"
        />
      </div>

      {/* Charts Row: Occupancy & Expense Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Monthly Expense Trend */}
        <div className="lg:col-span-8 bg-white dark:bg-[#121D2F] border border-[#E6EAF0] dark:border-[#1E2D42] rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Monthly Operating & Facilities Expenses (AED)
              </h3>
              <p className="text-xs text-slate-400">Scheduled maintenance vs external contractor charges</p>
            </div>
            <span className="text-xs font-semibold text-[#16A6A0] bg-[#16A6A0]/10 px-2 py-0.5 rounded">
              Audited 2026
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics?.monthlyExpenses || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} tickFormatter={v => `${v / 1000}k`} />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val)), 'Amount']}
                  contentStyle={{ backgroundColor: '#101B2D', borderColor: '#1E2D42', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="maintenance" name="In-House MEP" fill="#16A6A0" radius={[4, 4, 0, 0]} />
                <Bar dataKey="vendor" name="External Contractors" fill="#4385D7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tickets By Category Donut */}
        <div className="lg:col-span-4 bg-white dark:bg-[#121D2F] border border-[#E6EAF0] dark:border-[#1E2D42] rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
              Incidents By Category
            </h3>
            <p className="text-xs text-slate-400 mb-4">Distribution across MEP, HVAC, and civil assets</p>
            <div className="h-44 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics?.ticketsByCategory || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {(metrics?.ticketsByCategory || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#101B2D', borderColor: '#1E2D42', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            {(metrics?.ticketsByCategory || []).map((cat, idx) => (
              <div key={cat.category} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                <span className="text-slate-600 dark:text-slate-300 truncate">{cat.category}</span>
                <span className="ml-auto font-bold tabular-nums text-slate-900 dark:text-white">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real Recent Maintenance Queue & Audit Trail */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Active Tickets Table */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121D2F] border border-[#E6EAF0] dark:border-[#1E2D42] rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Active Maintenance SLA Queue
              </h3>
              <p className="text-xs text-slate-400">High & Critical tickets requiring dispatch</p>
            </div>
            <Link to="/app/maintenance" className="text-xs font-semibold text-[#16A6A0] hover:underline flex items-center gap-1">
              <span>View all tickets</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Ticket</th>
                  <th className="py-2.5 px-3">Property</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Technician</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTickets.map(ticket => (
                  <tr
                    key={ticket.id}
                    onClick={() => navigate(`/app/maintenance/${ticket.id}`)}
                    className="hover:bg-slate-50 dark:hover:bg-[#18263B]/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900 dark:text-white block font-mono">
                        {ticket.id}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate max-w-[180px] block">
                        {ticket.title}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300 truncate max-w-[140px]">
                      {ticket.propertyName}
                    </td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      {ticket.assignedTechnicianName || (
                        <span className="text-amber-500 font-medium">Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-Time Immutable Audit Log Feed */}
        <div className="lg:col-span-5 bg-white dark:bg-[#121D2F] border border-[#E6EAF0] dark:border-[#1E2D42] rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Live Audit & Compliance Trail
              </h3>
              <p className="text-xs text-slate-400">Immutable security events logged to server</p>
            </div>
            <Link to="/app/audit-logs" className="text-xs font-semibold text-[#16A6A0] hover:underline flex items-center gap-1">
              <span>Full Audit</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {(metrics?.recentActivity || []).map(log => (
              <div
                key={log.id}
                className="p-3 bg-slate-50 dark:bg-[#18263B]/50 rounded-lg border border-slate-200/60 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-900 dark:text-white font-mono text-[11px]">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {formatDate(log.timestamp)}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-snug">
                  {log.details}
                </p>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Actor: {log.userName}</span>
                  <span className="font-mono">{log.resourceType}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Create Maintenance Ticket with Gemini AI Classification */}
      <Modal
        isOpen={showAddTicketModal}
        onClose={() => setShowAddTicketModal(false)}
        title="Log Maintenance Service Request"
        subtitle="Submit manual incident details or analyze with Gemini AI"
      >
        <form onSubmit={handleCreateTicketSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Property Asset
            </label>
            <select
              value={newTicketProperty}
              onChange={e => setNewTicketProperty(e.target.value)}
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {properties.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.area}, {p.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Detailed Incident Description / Tenant Complaint
              </label>
              <button
                type="button"
                onClick={handleAiClassify}
                disabled={isAiAnalyzing || !newTicketDesc.trim()}
                className="text-[11px] font-bold text-[#16A6A0] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isAiAnalyzing ? 'Classifying...' : 'Auto-Diagnose with AI'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={newTicketDesc}
              onChange={e => setNewTicketDesc(e.target.value)}
              placeholder="e.g. Water is leaking under the kitchen sink in Suite 1402 and flooding the parquet floor..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          {/* AI Suggestion Card */}
          {aiSuggestion && (
            <div className="p-3 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl text-xs space-y-1.5 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#16A6A0] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> AI Diagnostic Recommendation
                </span>
                <span className="text-[10px] bg-[#16A6A0] text-white px-2 py-0.5 rounded font-bold">
                  {aiSuggestion.priority} Priority
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 font-medium">{aiSuggestion.summary}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{aiSuggestion.reasoning}</p>
              <div className="pt-1 flex flex-wrap gap-1">
                {aiSuggestion.suggestedSkills?.map((skill: string) => (
                  <span key={skill} className="px-2 py-0.5 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-700 rounded text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    Required: {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Ticket Summary Title
            </label>
            <input
              type="text"
              value={newTicketTitle}
              onChange={e => setNewTicketTitle(e.target.value)}
              placeholder="e.g. Under-sink active water leak"
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={newTicketCategory}
                onChange={e => setNewTicketCategory(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {['Plumbing', 'Electrical', 'HVAC', 'Carpentry', 'Painting', 'Cleaning', 'Pest Control', 'Appliance Repair', 'Structural', 'Other'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={newTicketPriority}
                onChange={e => setNewTicketPriority(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {['Low', 'Medium', 'High', 'Critical'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddTicketModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#18263B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm"
            >
              Dispatch Ticket
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
