import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Clock,
  Sparkles,
  Download,
  CheckCircle2,
  Building,
  User,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';
import { api } from '../services/api';
import { MaintenanceTicket, TicketCategory, TicketPriority, TicketStatus, Property } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function MaintenancePage() {
  const navigate = useNavigate();
  const { formatDate } = useI18n();
  const { success, error } = useToast();

  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Create Modal
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Plumbing');
  const [priority, setPriority] = useState<TicketPriority>('High');
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const [ticketData, propData] = await Promise.all([
        api.getTickets(),
        api.getProperties(),
      ]);
      setTickets(ticketData);
      setProperties(propData);
      if (propData.length > 0 && !selectedPropertyId) {
        setSelectedPropertyId(propData[0].id);
      }
    } catch (err: any) {
      error('Failed to load tickets', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleAiDiagnose = async () => {
    if (!description.trim()) {
      error('Input Required', 'Please enter the problem description first.');
      return;
    }
    setIsAiAnalyzing(true);
    try {
      const propObj = properties.find(p => p.id === selectedPropertyId);
      const res = await api.classifyMaintenance({
        complaint: description,
        propertyContext: propObj?.name,
      });
      setAiAnalysis(res);
      setCategory(res.category);
      setPriority(res.priority);
      if (!title.trim()) {
        setTitle(res.summary);
      }
      success('AI Classification Complete', `Assigned ${res.category} with ${res.priority} priority`);
    } catch (e: any) {
      error('AI Service Error', e.message);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !selectedPropertyId) {
      error('Validation', 'Please provide a ticket title and select a property.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === selectedPropertyId);
      await api.createTicket({
        title,
        description,
        propertyId: selectedPropertyId,
        propertyName: propObj?.name,
        category,
        priority,
        status: 'New',
        aiAnalysis,
        createdBy: 'Facilities Lead',
      });
      success('Ticket Logged', `Ticket "${title}" created.`);
      setShowModal(false);
      setTitle('');
      setDescription('');
      setAiAnalysis(null);
      fetchTickets();
    } catch (err: any) {
      error('Failed to create ticket', err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['Ticket ID', 'Property', 'Title', 'Category', 'Priority', 'Status', 'Technician', 'Created Date'];
    const rows = filteredTickets.map(t => [
      t.id,
      `"${t.propertyName || ''}"`,
      `"${t.title.replace(/"/g, '""')}"`,
      t.category,
      t.priority,
      t.status,
      `"${t.assignedTechnicianName || 'Unassigned'}"`,
      t.createdAt,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `proppilot-maintenance-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Export Complete', 'Downloaded maintenance CSV report.');
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, priorityFilter, categoryFilter]);

  const filteredTickets = tickets.filter(t => {
    const matchesSearch =
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.propertyName && t.propertyName.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  const paginatedTickets = filteredTickets.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Facility Maintenance Operations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            SLA tracking, technician dispatch, and AI-assisted triage for UAE property portfolios.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121D2F] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#18263B] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Ticket</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by ticket ID (e.g. TICK-1042), title..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="New">New</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Categories</option>
              {['HVAC', 'Plumbing', 'Electrical', 'Carpentry', 'Painting', 'Cleaning', 'Pest Control', 'Appliance Repair', 'Structural', 'Other'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tickets Table */}
      {filteredTickets.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No Maintenance Tickets Found"
          description="There are currently no tickets matching the active filters or query."
          actionText="Log New Ticket"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Property & Unit</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned Personnel</th>
                <th className="py-3 px-4">Due / SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedTickets.map(t => (
                <tr
                  key={t.id}
                  onClick={() => navigate(`/app/maintenance/${t.id}`)}
                  className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors cursor-pointer group"
                >
                  <td className="py-3.5 px-4">
                    <span className="font-mono font-bold text-slate-900 dark:text-white group-hover:text-[#16A6A0] transition-colors block">
                      {t.id}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 font-medium line-clamp-1 max-w-xs block">
                      {t.title}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900 dark:text-white block">{t.propertyName}</span>
                    <span className="text-[11px] text-slate-400">{t.unitNumber || 'Common Area'}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {t.category}
                  </td>
                  <td className="py-3.5 px-4">
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                    {t.assignedTechnicianName ? (
                      <span className="font-medium">{t.assignedTechnicianName}</span>
                    ) : t.assignedVendorName ? (
                      <span className="text-blue-500 font-medium">{t.assignedVendorName}</span>
                    ) : (
                      <span className="text-amber-500 font-medium">Pending Dispatch</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-500">
                    {t.dueDate ? formatDate(t.dueDate) : 'Standard 24h'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      <Pagination
        currentPage={currentPage}
        totalItems={filteredTickets.length}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setItemsPerPage}
      />

      {/* Create Ticket Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create Maintenance Work Order"
        subtitle="Submit service request with Gemini AI automatic categorization"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Building Asset
            </label>
            <select
              value={selectedPropertyId}
              onChange={e => setSelectedPropertyId(e.target.value)}
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {properties.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.area})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tenant Complaint / Incident Details
              </label>
              <button
                type="button"
                onClick={handleAiDiagnose}
                disabled={isAiAnalyzing || !description.trim()}
                className="text-[11px] font-bold text-[#16A6A0] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isAiAnalyzing ? 'Diagnosing...' : 'AI Diagnose'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. Water is leaking under the kitchen sink in Suite 1402 and flooding the parquet floor..."
              className="w-full p-2.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          {aiAnalysis && (
            <div className="p-3 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl text-xs space-y-1">
              <span className="font-bold text-[#16A6A0] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Recommendation Applied
              </span>
              <p className="text-slate-800 dark:text-slate-200 font-medium">{aiAnalysis.summary}</p>
              <p className="text-[11px] text-slate-500">{aiAnalysis.reasoning}</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Incident Title
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. High pressure leak below kitchen disposal unit"
              required
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as TicketCategory)}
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
                value={priority}
                onChange={e => setPriority(e.target.value as TicketPriority)}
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
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm"
            >
              Save & Dispatch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
