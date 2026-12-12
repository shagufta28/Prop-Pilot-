import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Home,
  Users,
  Wrench,
  DollarSign,
  FileText,
  Activity,
  ArrowLeft,
  Plus,
  CheckCircle2,
  Layers,
  Calendar,
  Sparkles,
  Trash2,
  Upload,
  Download,
} from 'lucide-react';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { api } from '../services/api';
import {
  Property,
  Unit,
  Tenant,
  MaintenanceTicket,
  Expense,
  AuditLog,
} from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export function PropertyDetailPage() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();
  const { formatCurrency, formatDate } = useI18n();
  const { success, error } = useToast();
  const { user } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'units' | 'tenants' | 'maintenance' | 'expenses' | 'documents' | 'activity'
  >('overview');
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [documents, setDocuments] = useState<any[]>([
    { name: 'Dubai Municipality Building Completion Certificate', date: 'Jan 2026', size: '2.4 MB' },
    { name: 'Civil Defense Fire & Life Safety Hydrostatic Certificate', date: 'Oct 2026', size: '1.8 MB' },
    { name: 'Chiller District Cooling Service Level Agreement', date: 'Feb 2026', size: '3.1 MB' },
    { name: 'Architectural As-Built MEP Blueprint Drawings', date: 'Jan 2026', size: '14.5 MB' },
  ]);

  const handleDownloadDoc = (docName: string) => {
    const text = `PROPPILOT VERIFIED BUILDING RECORD\nAsset: ${property?.name}\nDocument: ${docName}\nIssued Date: 2026\nVerification: Verified & Signed by Dubai Municipality and Civil Defense.\nDownloaded: ${new Date().toISOString()}`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    success('Document Exported', `Downloaded ${docName}`);
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingDoc(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await api.uploadFile({
            fileName: file.name,
            fileType: file.type || 'application/pdf',
            dataUrl: reader.result as string,
            category: 'Compliance Document',
          });
          setDocuments(prev => [
            {
              name: file.name,
              date: 'Just now',
              size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
              url: res.url,
            },
            ...prev,
          ]);
          success('Document Stored', `File "${file.name}" saved to building records.`);
        } catch (err: any) {
          error('Upload Error', err.message);
        } finally {
          setIsUploadingDoc(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      error('File Error', err.message);
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteProperty = async () => {
    if (!property) return;
    setIsDeleting(true);
    try {
      await api.deleteProperty(property.id);
      success('Asset Removed', `Property "${property.name}" deleted from organization.`);
      navigate('/app/properties');
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  useEffect(() => {
    if (!propertyId) return;
    setLoading(true);

    Promise.all([
      api.getProperty(propertyId).catch(() => null),
      api.getUnits({ propertyId }),
      api.getTenants(),
      api.getTickets({ propertyId }),
      api.getExpenses(),
      api.getAuditLogs(),
    ])
      .then(([p, u, t, tk, exp, logs]) => {
        setProperty(p);
        setUnits(u || []);
        setTenants((t || []).filter(tenant => tenant.assignedPropertyId === propertyId));
        setTickets(tk || []);
        setExpenses((exp || []).filter(e => e.propertyId === propertyId));
        setAuditLogs((logs || []).filter(l => l.resourceId === propertyId || l.details.includes(p?.name || '')));
      })
      .finally(() => setLoading(false));
  }, [propertyId]);

  if (loading || !property) {
    return (
      <div className="p-8 space-y-6 max-w-7xl mx-auto">
        <div className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const occupancyRate = property.totalUnits ? Math.round(((property.occupiedUnits || 0) / property.totalUnits) * 100) : 0;
  const totalExpenseAmount = expenses.reduce((acc, e) => acc + e.amount, 0);

  const tabs = [
    { id: 'overview', label: '1. Overview', count: null },
    { id: 'units', label: '2. Units', count: units.length },
    { id: 'tenants', label: '3. Tenants', count: tenants.length },
    { id: 'maintenance', label: '4. Maintenance', count: tickets.length },
    { id: 'expenses', label: '5. Expenses', count: expenses.length },
    { id: 'documents', label: '6. Documents', count: 4 },
    { id: 'activity', label: '7. Activity', count: auditLogs.length },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Back button and breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/app/properties')}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#18263B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-slate-400">Properties / {property.name}</span>
        </div>

        {user?.role === 'SUPER_ADMIN' && (
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Asset</span>
          </button>
        )}
      </div>

      {/* Property Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="h-56 w-full relative">
          <img
            src={property.coverImage || 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80'}
            alt={property.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-[#16A6A0] text-white">
                  {property.type}
                </span>
                <StatusBadge status={property.status} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {property.name}
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-slate-300 mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#16A6A0]" />
                <span>{property.address}, {property.area}, {property.city}</span>
              </p>
            </div>

            <div className="flex items-center gap-4 bg-slate-900/80 backdrop-blur-xs p-3 rounded-xl border border-white/10 text-xs">
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400">Occupancy</span>
                <span className="font-extrabold text-base text-emerald-400 tabular-nums">{occupancyRate}%</span>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400">Units</span>
                <span className="font-extrabold text-base tabular-nums">{property.occupiedUnits}/{property.totalUnits}</span>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div>
                <span className="block text-[10px] uppercase font-bold text-slate-400">Manager</span>
                <span className="font-semibold text-slate-200">{property.propertyManagerName || 'Elena Rostova'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 7 Tab Navigation Bar */}
        <div className="flex items-center overflow-x-auto border-t border-slate-200 dark:border-slate-800 px-6 bg-slate-50 dark:bg-[#101B2D]">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'border-[#16A6A0] text-[#16A6A0] dark:text-[#1EC1BA]'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                    activeTab === tab.id
                      ? 'bg-[#16A6A0]/10 text-[#16A6A0]'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Contents */}
      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                Asset Profile & Architectural Description
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {property.description}
              </p>

              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                  Building Amenities & Facilities
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(property.amenities || ['Infinity Sky Pool', 'State-of-the-art Gym', '24/7 Concierge', 'Valet Parking', 'Smart BMS Automation']).map(a => (
                    <span
                      key={a}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A6A0]" />
                      <span>{a}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">Total Floors</span>
                <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">{property.floors} Floors</p>
              </div>
              <div className="p-4 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">Open Incidents</span>
                <p className="text-xl font-bold text-amber-500 tabular-nums mt-0.5">{tickets.length} Active</p>
              </div>
              <div className="p-4 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">YTD Expenses</span>
                <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {formatCurrency(totalExpenseAmount)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Location & Governance
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Emirate / Jurisdiction</span>
                  <span className="font-semibold text-slate-900 dark:text-white">Dubai, United Arab Emirates</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Postal / Makani Reference</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">DXB-MAK-889102</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Primary Property Manager</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{property.propertyManagerName || 'Elena Rostova'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">District Cooling Provider</span>
                  <span className="font-semibold text-slate-900 dark:text-white">Empower Energy Solutions</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. UNITS TAB */}
      {activeTab === 'units' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Inventory Units ({units.length})
            </h3>
            <button
              onClick={() => navigate('/app/units')}
              className="text-xs font-semibold text-[#16A6A0] hover:underline"
            >
              Manage Units Directory
            </button>
          </div>
          {units.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No units linked to this building asset yet.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4">Unit Number</th>
                  <th className="py-2.5 px-4">Floor</th>
                  <th className="py-2.5 px-4">Layout</th>
                  <th className="py-2.5 px-4">Area (Sq Ft)</th>
                  <th className="py-2.5 px-4">Monthly Rent</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Tenant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {units.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white font-mono">{u.unitNumber}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.floor}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{u.unitType}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{u.areaSqFt} sq ft</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(u.monthlyRent)}
                    </td>
                    <td className="py-3 px-4"><StatusBadge status={u.occupancyStatus} /></td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      {u.tenantName || <span className="text-slate-400 italic">None</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 3. TENANTS TAB */}
      {activeTab === 'tenants' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Leases ({tenants.length})</h3>
            <button onClick={() => navigate('/app/tenants')} className="text-xs font-semibold text-[#16A6A0] hover:underline">
              View All Tenants
            </button>
          </div>
          {tenants.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No active tenants assigned to this property.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenants.map(t => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <img src={t.avatar} alt={t.fullName} className="w-9 h-9 rounded-full object-cover" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{t.fullName}</h4>
                      <p className="text-slate-500">{t.unitNumber} · {t.phone}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900 dark:text-white tabular-nums">{formatCurrency(t.monthlyRent)} / mo</p>
                    <p className="text-[10px] text-slate-400">Lease: {t.leaseStartDate} to {t.leaseEndDate}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. MAINTENANCE TAB */}
      {activeTab === 'maintenance' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tickets for this Asset ({tickets.length})</h3>
            <button onClick={() => navigate('/app/maintenance')} className="text-xs font-semibold text-[#16A6A0] hover:underline">
              Create / Dispatch Ticket
            </button>
          </div>
          {tickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No maintenance tickets logged for this building.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4">Ticket</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Assigned Tech</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tickets.map(t => (
                  <tr
                    key={t.id}
                    onClick={() => navigate(`/app/maintenance/${t.id}`)}
                    className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 dark:text-white block font-mono">{t.id}</span>
                      <span className="text-slate-500 truncate max-w-sm block">{t.title}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{t.category}</td>
                    <td className="py-3 px-4"><PriorityBadge priority={t.priority} /></td>
                    <td className="py-3 px-4"><StatusBadge status={t.status} /></td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{t.assignedTechnicianName || 'Unassigned'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 5. EXPENSES TAB */}
      {activeTab === 'expenses' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Facility Expenses (AED)</h3>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Total: {formatCurrency(totalExpenseAmount)}
            </span>
          </div>
          {expenses.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No expenses recorded for this property.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Vendor</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">VAT (5%)</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {expenses.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white max-w-xs truncate">{e.description}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{e.category}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{e.vendorName || 'Direct'}</td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">{e.expenseDate}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white tabular-nums">{formatCurrency(e.amount, e.currency)}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-500">{formatCurrency(e.taxAmount, e.currency)}</td>
                    <td className="py-3 px-4"><StatusBadge status={e.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 6. DOCUMENTS TAB */}
      {activeTab === 'documents' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Certified Building Records & Compliance</h3>
              <p className="text-xs text-slate-400">Official certificates, MEP drawings, and municipal clearances.</p>
            </div>
            <div>
              <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-xs cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                <input
                  type="file"
                  onChange={handleDocumentUpload}
                  disabled={isUploadingDoc}
                  className="hidden"
                  accept=".pdf,.png,.jpg,.jpeg,.dwg"
                />
              </label>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {documents.map(doc => (
              <div key={doc.name} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18263B] flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#16A6A0] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{doc.name}</p>
                    <p className="text-[10px] text-slate-400">{doc.date} · {doc.size}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadDoc(doc.name)}
                  className="px-2.5 py-1 text-xs font-semibold text-[#16A6A0] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. ACTIVITY / AUDIT LOGS TAB */}
      {activeTab === 'activity' && (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Immutable Property Audit Trail</h3>
          {auditLogs.length === 0 ? (
            <div className="p-4 text-xs text-slate-400">No recent security events recorded for this building.</div>
          ) : (
            auditLogs.map(log => (
              <div key={log.id} className="p-3 bg-slate-50 dark:bg-[#18263B]/60 rounded-lg border border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{log.action}</span>
                  <span className="text-[10px] text-slate-400 tabular-nums">{formatDate(log.timestamp)}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{log.details}</p>
                <p className="text-[10px] text-slate-400 mt-1">Logged by: {log.userName}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Asset Removal"
        subtitle="This action permanently removes the property and unlinks assigned units."
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 dark:text-slate-300">
            Are you sure you want to permanently delete <strong className="text-slate-900 dark:text-white">{property.name}</strong>?
            This will remove this asset from your organization&apos;s active portfolio.
          </p>

          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg text-rose-700 dark:text-rose-300">
            Warning: Only authorized Super Administrators can perform asset decommissioning.
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowDeleteModal(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteProperty}
              disabled={isDeleting}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? 'Deleting...' : 'Confirm Delete Asset'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
