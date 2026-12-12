import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Mail,
  Phone,
  Building2,
  Home,
  Send,
  Calendar,
  DollarSign,
  ShieldAlert,
  FileText,
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';
import { Tenant, Property, Unit, Lease, LeaseStatus } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function TenantsPage() {
  const { formatCurrency } = useI18n();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'tenants' | 'leases'>('tenants');
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Add Tenant Modal
  const [showAddTenantModal, setShowAddTenantModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+971 50 ');
  const [propertyId, setPropertyId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [leaseStart, setLeaseStart] = useState('2026-01-01');
  const [leaseEnd, setLeaseEnd] = useState('2026-12-31');
  const [monthlyRent, setMonthlyRent] = useState(16500);
  const [emergencyContact, setEmergencyContact] = useState('');

  // Add Lease Modal
  const [showAddLeaseModal, setShowAddLeaseModal] = useState(false);
  const [leaseTenantId, setLeaseTenantId] = useState('');
  const [leasePropertyId, setLeasePropertyId] = useState('');
  const [leaseUnitId, setLeaseUnitId] = useState('');
  const [leaseAnnualRent, setLeaseAnnualRent] = useState(198000);
  const [leasePaymentFreq, setLeasePaymentFreq] = useState<'Annual' | 'Bi-annual' | 'Quarterly' | 'Monthly'>('Quarterly');
  const [leaseCheques, setLeaseCheques] = useState(4);
  const [leaseEjari, setLeaseEjari] = useState('');
  const [leaseStartDate, setLeaseStartDate] = useState('2026-01-01');
  const [leaseEndDate, setLeaseEndDate] = useState('2026-12-31');

  // Terminate Lease Modal
  const [terminateModalLease, setTerminateModalLease] = useState<Lease | null>(null);
  const [terminationReason, setTerminationReason] = useState('Mutual agreement / early vacating');

  // Renew Lease Modal
  const [renewModalLease, setRenewModalLease] = useState<Lease | null>(null);
  const [renewEndDate, setRenewEndDate] = useState('');
  const [renewAnnualRent, setRenewAnnualRent] = useState<number>(0);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tList, lList, pList, uList] = await Promise.all([
        api.getTenants(),
        api.getLeases(),
        api.getProperties(),
        api.getUnits(),
      ]);
      setTenants(tList);
      setLeases(lList);
      setProperties(pList);
      setUnits(uList);
      if (pList.length > 0 && !propertyId) {
        setPropertyId(pList[0].id);
        setLeasePropertyId(pList[0].id);
      }
      if (tList.length > 0 && !leaseTenantId) {
        setLeaseTenantId(tList[0].id);
      }
    } catch (err: any) {
      error('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSendInvite = (tenant: Tenant) => {
    success('Portal Invitation Sent', `Sent secure magic login link to ${tenant.email}`);
  };

  const handleAddTenantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !propertyId) {
      error('Validation', 'Please provide full name, email, and property.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === propertyId);
      const unitObj = units.find(u => u.id === unitId);

      const newT = await api.createTenant({
        fullName,
        email,
        phone,
        assignedPropertyId: propertyId,
        propertyName: propObj?.name,
        assignedUnitId: unitId || 'unit-default',
        unitNumber: unitObj?.unitNumber || 'TBD',
        leaseStartDate: leaseStart,
        leaseEndDate: leaseEnd,
        monthlyRent: Number(monthlyRent),
        securityDeposit: Number(monthlyRent),
        status: 'Active',
        emergencyContact,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80',
      });

      success('Tenant Registered', `${newT.fullName} added and active lease created.`);
      setShowAddTenantModal(false);
      setFullName('');
      setEmail('');
      loadData();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const handleAddLeaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaseUnitId) {
      error('Validation', 'Please select a unit to bind the tenancy contract.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === leasePropertyId);
      const unitObj = units.find(u => u.id === leaseUnitId);
      const tenantObj = tenants.find(t => t.id === leaseTenantId);

      const newL = await api.createLease({
        propertyId: leasePropertyId,
        propertyName: propObj?.name,
        unitId: leaseUnitId,
        unitNumber: unitObj?.unitNumber || 'TBD',
        tenantId: leaseTenantId,
        tenantName: tenantObj?.fullName,
        tenantEmail: tenantObj?.email,
        startDate: leaseStartDate,
        endDate: leaseEndDate,
        annualRent: Number(leaseAnnualRent),
        monthlyRent: Math.round(Number(leaseAnnualRent) / 12),
        securityDeposit: Math.round(Number(leaseAnnualRent) / 12),
        paymentFrequency: leasePaymentFreq,
        chequesCount: Number(leaseCheques),
        ejariNumber: leaseEjari || undefined,
        status: 'Active',
      });

      success('Lease Created', `Ejari contract ${newL.leaseNumber} registered.`);
      setShowAddLeaseModal(false);
      loadData();
    } catch (err: any) {
      error('Lease Error', err.message);
    }
  };

  const handleTerminateLease = async () => {
    if (!terminateModalLease) return;
    try {
      await api.terminateLease(terminateModalLease.id, { terminationReason });
      success('Lease Terminated', `Lease ${terminateModalLease.leaseNumber} has been terminated.`);
      setTerminateModalLease(null);
      loadData();
    } catch (err: any) {
      error('Termination Error', err.message);
    }
  };

  const handleRenewLease = async () => {
    if (!renewModalLease || !renewEndDate) return;
    try {
      await api.renewLease(renewModalLease.id, {
        newEndDate: renewEndDate,
        newAnnualRent: renewAnnualRent || renewModalLease.annualRent,
      });
      success('Lease Renewed', `Contract ${renewModalLease.leaseNumber} renewed until ${renewEndDate}.`);
      setRenewModalLease(null);
      loadData();
    } catch (err: any) {
      error('Renewal Error', err.message);
    }
  };

  const filteredTenants = tenants.filter(t => {
    const matchesSearch =
      t.fullName.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase()) ||
      (t.propertyName && t.propertyName.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredLeases = leases.filter(l => {
    const matchesSearch =
      l.leaseNumber.toLowerCase().includes(search.toLowerCase()) ||
      (l.ejariNumber && l.ejariNumber.toLowerCase().includes(search.toLowerCase())) ||
      (l.tenantName && l.tenantName.toLowerCase().includes(search.toLowerCase())) ||
      (l.propertyName && l.propertyName.toLowerCase().includes(search.toLowerCase())) ||
      (l.unitNumber && l.unitNumber.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tenancy & Lease Contract Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage residential and commercial occupants, official UAE Ejari registrations, renewals, and rent schedules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'tenants' ? (
            <button
              onClick={() => setShowAddTenantModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Onboard New Tenant</span>
            </button>
          ) : (
            <button
              onClick={() => {
                if (properties.length > 0) setLeasePropertyId(properties[0].id);
                if (tenants.length > 0) setLeaseTenantId(tenants[0].id);
                setShowAddLeaseModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Tenancy Lease</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => {
            setActiveTab('tenants');
            setStatusFilter('all');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'tenants'
              ? 'border-[#16A6A0] text-[#16A6A0]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Active Residents & Occupants</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            {tenants.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('leases');
            setStatusFilter('all');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'leases'
              ? 'border-[#16A6A0] text-[#16A6A0]'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Ejari Tenancy Contracts</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-semibold">
            {leases.length}
          </span>
        </button>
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
              placeholder={
                activeTab === 'tenants'
                  ? 'Search tenant name, email, property...'
                  : 'Search lease number, Ejari, tenant, unit...'
              }
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Statuses</option>
              {activeTab === 'tenants' ? (
                <>
                  <option value="Active">Active</option>
                  <option value="Notice">Notice</option>
                  <option value="Past">Past</option>
                  <option value="Suspended">Suspended</option>
                </>
              ) : (
                <>
                  <option value="Active">Active</option>
                  <option value="Renewed">Renewed</option>
                  <option value="Terminated">Terminated</option>
                  <option value="Expired">Expired</option>
                  <option value="Draft">Draft</option>
                </>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Tab 1: Tenants View */}
      {activeTab === 'tenants' && (
        filteredTenants.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Tenants Found"
            description="No tenant records matched your active query. Onboard a tenant to populate the registry."
            actionText="Onboard Tenant"
            onAction={() => setShowAddTenantModal(true)}
          />
        ) : (
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Tenant / Occupant</th>
                  <th className="py-3 px-4">Assigned Property</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Monthly Rent</th>
                  <th className="py-3 px-4">Lease Term</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTenants.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={t.avatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&h=100&q=80'}
                          alt={t.fullName}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {t.fullName}
                          </span>
                          <span className="text-[11px] text-slate-400 block font-mono">
                            {t.email} · {t.phone}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      {t.propertyName}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {t.unitNumber}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(t.monthlyRent)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-500">
                      {t.leaseStartDate} to {t.leaseEndDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleSendInvite(t)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#16A6A0] hover:bg-[#16A6A0]/10 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send Portal Invite</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Tab 2: Leases & Ejari Contracts View */}
      {activeTab === 'leases' && (
        filteredLeases.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No Lease Contracts Found"
            description="No active tenancy contracts match your query. Create a lease to bind an occupant to an apartment or commercial unit."
            actionText="Create Lease Contract"
            onAction={() => setShowAddLeaseModal(true)}
          />
        ) : (
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Lease & Ejari Number</th>
                  <th className="py-3 px-4">Tenant</th>
                  <th className="py-3 px-4">Property & Unit</th>
                  <th className="py-3 px-4">Annual Rent</th>
                  <th className="py-3 px-4">Payment Schedule</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Lifecycle Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLeases.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white font-mono block">
                          {l.leaseNumber}
                        </span>
                        <span className="text-[11px] text-[#16A6A0] font-mono block">
                          {l.ejariNumber || 'Pending Ejari'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-white block">
                        {l.tenantName}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono block">
                        {l.tenantEmail}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-800 dark:text-slate-200 font-medium block">
                        {l.propertyName}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono block">
                        Unit {l.unitNumber}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(l.annualRent)}
                      <span className="text-[10px] text-slate-400 font-normal block">
                        {formatCurrency(l.monthlyRent)}/mo
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-700 dark:text-slate-300 font-medium block">
                        {l.chequesCount} Cheques ({l.paymentFrequency})
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Deposit: {formatCurrency(l.securityDeposit)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-600 dark:text-slate-400">
                      <div>{l.startDate}</div>
                      <div className="text-[10px] text-slate-400">to {l.endDate}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                          l.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : l.status === 'Renewed'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                            : l.status === 'Terminated'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {l.status === 'Active' && (
                          <>
                            <button
                              onClick={() => {
                                setRenewModalLease(l);
                                const nextYear = new Date(new Date(l.endDate).getTime() + 365 * 24 * 3600 * 1000)
                                  .toISOString()
                                  .split('T')[0];
                                setRenewEndDate(nextYear);
                                setRenewAnnualRent(l.annualRent);
                              }}
                              className="px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded transition-colors"
                              title="Renew Tenancy Agreement"
                            >
                              Renew
                            </button>
                            <button
                              onClick={() => setTerminateModalLease(l)}
                              className="px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded transition-colors"
                              title="Terminate Lease"
                            >
                              Terminate
                            </button>
                          </>
                        )}
                        {l.status === 'Terminated' && (
                          <span className="text-[11px] text-slate-400 italic">Terminated</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Add Tenant Modal */}
      <Modal
        isOpen={showAddTenantModal}
        onClose={() => setShowAddTenantModal(false)}
        title="Onboard New Tenant / Resident"
        subtitle="Record occupant details, assigned residence, and initial lease term"
      >
        <form onSubmit={handleAddTenantSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Legal Name / Entity Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="e.g. Dr. Tariq Al-Hashimi or Kestrel Capital DIFC"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="tenant@domain.ae"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phone Number (UAE)
              </label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+971 50 123 4567"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assigned Property
              </label>
              <select
                value={propertyId}
                onChange={e => {
                  setPropertyId(e.target.value);
                  const availableUnits = units.filter(u => u.propertyId === e.target.value);
                  if (availableUnits.length > 0) setUnitId(availableUnits[0].id);
                }}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.area})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assigned Unit
              </label>
              <select
                value={unitId}
                onChange={e => setUnitId(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="">Select Unit</option>
                {units
                  .filter(u => !propertyId || u.propertyId === propertyId)
                  .map(u => (
                    <option key={u.id} value={u.id}>
                      {u.unitNumber} - {u.unitType} ({u.occupancyStatus})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lease Start Date
              </label>
              <input
                type="date"
                value={leaseStart}
                onChange={e => setLeaseStart(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lease Expiry Date
              </label>
              <input
                type="date"
                value={leaseEnd}
                onChange={e => setLeaseEnd(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Monthly Rent (AED)
              </label>
              <input
                type="number"
                value={monthlyRent}
                onChange={e => setMonthlyRent(Number(e.target.value))}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddTenantModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm cursor-pointer"
            >
              Onboard Tenant
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Lease Contract Modal (Module 6) */}
      <Modal
        isOpen={showAddLeaseModal}
        onClose={() => setShowAddLeaseModal(false)}
        title="Create Official Ejari Tenancy Contract"
        subtitle="UAE Law No. 26 of 2007 compliant tenancy lease registration with automated duplicate protection"
      >
        <form onSubmit={handleAddLeaseSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Tenant
              </label>
              <select
                value={leaseTenantId}
                onChange={e => setLeaseTenantId(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.fullName} ({t.email})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Property Asset
              </label>
              <select
                value={leasePropertyId}
                onChange={e => {
                  setLeasePropertyId(e.target.value);
                  const pUnits = units.filter(u => u.propertyId === e.target.value);
                  if (pUnits.length > 0) setLeaseUnitId(pUnits[0].id);
                }}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Unit (Checked for active lease conflicts)
              </label>
              <select
                value={leaseUnitId}
                onChange={e => {
                  setLeaseUnitId(e.target.value);
                  const u = units.find(item => item.id === e.target.value);
                  if (u) setLeaseAnnualRent(u.annualRent || u.monthlyRent * 12);
                }}
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              >
                <option value="">Select Unit</option>
                {units
                  .filter(u => !leasePropertyId || u.propertyId === leasePropertyId)
                  .map(u => (
                    <option key={u.id} value={u.id}>
                      {u.unitNumber} - {u.unitType} (Current: {u.occupancyStatus} - {formatCurrency(u.annualRent)}/yr)
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contract Start Date
              </label>
              <input
                type="date"
                value={leaseStartDate}
                onChange={e => setLeaseStartDate(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contract Expiry Date
              </label>
              <input
                type="date"
                value={leaseEndDate}
                onChange={e => setLeaseEndDate(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Annual Rent (AED)
              </label>
              <input
                type="number"
                value={leaseAnnualRent}
                onChange={e => setLeaseAnnualRent(Number(e.target.value))}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Payment Schedule (Cheques)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={leasePaymentFreq}
                  onChange={e => setLeasePaymentFreq(e.target.value as any)}
                  className="w-full py-2 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="Quarterly">Quarterly</option>
                  <option value="Bi-annual">Bi-annual</option>
                  <option value="Annual">Annual (1 Cheque)</option>
                  <option value="Monthly">Monthly</option>
                </select>
                <input
                  type="number"
                  value={leaseCheques}
                  onChange={e => setLeaseCheques(Number(e.target.value))}
                  placeholder="Cheques"
                  className="w-full py-2 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ejari Number (Optional - Auto-generated if left blank)
              </label>
              <input
                type="text"
                value={leaseEjari}
                onChange={e => setLeaseEjari(e.target.value)}
                placeholder="EJ-2026-DXB-XXXXXX"
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              Double-Lease Protection: Creating this contract will automatically mark the unit as Occupied and prevent other active contracts for overlapping periods.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddLeaseModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm cursor-pointer"
            >
              Register Tenancy Agreement
            </button>
          </div>
        </form>
      </Modal>

      {/* Terminate Lease Modal */}
      {terminateModalLease && (
        <Modal
          isOpen={true}
          onClose={() => setTerminateModalLease(null)}
          title={`Terminate Lease Contract: ${terminateModalLease.leaseNumber}`}
          subtitle={`Unit ${terminateModalLease.unitNumber} (${terminateModalLease.tenantName})`}
        >
          <div className="space-y-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-800 dark:text-rose-300">
              Terminating this lease contract will immediately mark the tenancy as terminated and revert Unit {terminateModalLease.unitNumber} back to <strong>Vacant</strong> status.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Reason for Early Termination
              </label>
              <textarea
                value={terminationReason}
                onChange={e => setTerminationReason(e.target.value)}
                rows={3}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setTerminateModalLease(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleTerminateLease}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700 shadow-sm cursor-pointer"
              >
                Confirm Termination
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Renew Lease Modal */}
      {renewModalLease && (
        <Modal
          isOpen={true}
          onClose={() => setRenewModalLease(null)}
          title={`Renew Tenancy Contract: ${renewModalLease.leaseNumber}`}
          subtitle={`Unit ${renewModalLease.unitNumber} · ${renewModalLease.tenantName}`}
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Set the new expiration date and updated annual rental amount for this renewed contract period.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  New Expiry Date
                </label>
                <input
                  type="date"
                  value={renewEndDate}
                  onChange={e => setRenewEndDate(e.target.value)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Renewed Annual Rent (AED)
                </label>
                <input
                  type="number"
                  value={renewAnnualRent}
                  onChange={e => setRenewAnnualRent(Number(e.target.value))}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRenewModalLease(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRenewLease}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm cursor-pointer"
              >
                Confirm Renewal
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
