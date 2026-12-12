import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  Download,
  Building2,
  PieChart as PieIcon,
  TrendingDown,
  TrendingUp,
  CreditCard,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';
import { Expense, Property } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function FinancePage() {
  const { formatCurrency, formatDate } = useI18n();
  const { success, error } = useToast();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const [currency, setCurrency] = useState<'AED' | 'USD' | 'INR'>('AED');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Record Expense Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [propertyId, setPropertyId] = useState('');
  const [category, setCategory] = useState('HVAC & MEP Maintenance');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number>(2500);
  const [invoiceReference, setInvoiceReference] = useState('INV-DXB-');
  const [paymentStatus, setPaymentStatus] = useState<'Pending' | 'Paid'>('Paid');

  const loadData = async () => {
    try {
      setLoading(true);
      const [expList, propList] = await Promise.all([
        api.getExpenses(),
        api.getProperties(),
      ]);
      setExpenses(expList);
      setProperties(propList);
      if (propList.length > 0 && !propertyId) {
        setPropertyId(propList[0].id);
      }
    } catch (err: any) {
      error('Failed to load expenses', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !propertyId || amount <= 0) {
      error('Validation', 'Please provide property, description, and valid amount.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === propertyId);
      // UAE VAT is 5%
      const taxAmount = Math.round(amount * 0.05 * 100) / 100;

      await api.createExpense({
        propertyId,
        propertyName: propObj?.name,
        category,
        description,
        amount: Number(amount),
        currency,
        taxAmount,
        invoiceReference,
        expenseDate: new Date().toISOString().split('T')[0],
        paymentStatus,
        createdBy: 'Finance Manager',
      });

      success('Expense Logged', `Recorded ${amount} ${currency} under ${category}`);
      setShowAddModal(false);
      setDescription('');
      loadData();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['Expense ID', 'Property', 'Category', 'Description', 'Amount', 'Currency', 'VAT (5%)', 'Date', 'Status'];
    const rows = filtered.map(e => [
      e.id,
      `"${e.propertyName || ''}"`,
      `"${e.category}"`,
      `"${e.description.replace(/"/g, '""')}"`,
      e.amount,
      e.currency,
      e.taxAmount,
      e.expenseDate,
      e.paymentStatus,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `proppilot-expenses-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Export Complete', 'Exported expense ledger to CSV.');
  };

  const totalExpense = expenses.reduce((acc, e) => acc + e.amount, 0);
  const totalVat = expenses.reduce((acc, e) => acc + (e.taxAmount || 0), 0);

  const filtered = expenses.filter(e => {
    const matchesSearch =
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      (e.propertyName && e.propertyName.toLowerCase().includes(search.toLowerCase())) ||
      (e.invoiceReference && e.invoiceReference.toLowerCase().includes(search.toLowerCase()));
    const matchesCat = categoryFilter === 'all' || e.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Finance & Facility Expense Ledger
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Operational maintenance expenditures, contractor settlements, and UAE 5% VAT tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Currency Toggle */}
          <div className="flex items-center bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            {(['AED', 'USD', 'INR'] as ('AED' | 'USD' | 'INR')[]).map(c => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  currency === c ? 'bg-[#16A6A0] text-white shadow-xs' : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121D2F] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#18263B] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* Top Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
            Total Operational Outflow
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {formatCurrency(totalExpense, currency)}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">Active Portfolio YTD</span>
        </div>

        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
            UAE 5% VAT Incurred
          </span>
          <p className="text-2xl font-bold text-[#16A6A0] tabular-nums mt-1">
            {formatCurrency(totalVat, currency)}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">Recoverable under UAE FTA rules</span>
        </div>

        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
            Settled vs Pending
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {expenses.filter(e => e.paymentStatus === 'Paid').length} / {expenses.length} Paid
          </p>
          <span className="text-xs text-emerald-500 font-medium mt-1 block">All contractor balances reconciled</span>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by description, reference, building..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Expense Categories</option>
          <option value="HVAC & MEP Maintenance">HVAC & MEP Maintenance</option>
          <option value="Elevator & Vertical Transport">Elevator & Vertical Transport</option>
          <option value="Fire & Life Safety">Fire & Life Safety</option>
          <option value="Plumbing & Drainage">Plumbing & Drainage</option>
        </select>
      </div>

      {/* Expense Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title="No Expenses Found"
          description="Record maintenance parts or vendor payments to populate this ledger."
          actionText="Record Expense"
          onAction={() => setShowAddModal(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Expense Reference</th>
                <th className="py-3 px-4">Building Asset</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Subtotal</th>
                <th className="py-3 px-4">VAT (5%)</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(e => (
                <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                    {e.invoiceReference || e.id}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {e.propertyName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                    {e.category}
                  </td>
                  <td className="py-3.5 px-4 text-slate-900 dark:text-white max-w-xs truncate font-medium">
                    {e.description}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-600 dark:text-slate-400">
                    {formatCurrency(e.amount, currency)}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-500">
                    {formatCurrency(e.taxAmount, currency)}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(e.amount + (e.taxAmount || 0), currency)}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-500">
                    {e.expenseDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={e.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Record Expense Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Record Operating & Maintenance Expense"
        subtitle="Log invoice reference, supplier charges, and automatic 5% VAT"
      >
        <form onSubmit={handleRecordExpense} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Property Asset
              </label>
              <select
                value={propertyId}
                onChange={e => setPropertyId(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.area})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="HVAC & MEP Maintenance">HVAC & MEP Maintenance</option>
                <option value="Elevator & Vertical Transport">Elevator & Vertical Transport</option>
                <option value="Fire & Life Safety">Fire & Life Safety</option>
                <option value="Plumbing & Drainage">Plumbing & Drainage</option>
                <option value="Cleaning & Facade Wash">Cleaning & Facade Wash</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Invoice / PO Reference
              </label>
              <input
                type="text"
                value={invoiceReference}
                onChange={e => setInvoiceReference(e.target.value)}
                placeholder="INV-DXB-99120"
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expenditure Description
              </label>
              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g. TXV valve replacement & nitrogen leak test"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Net Amount ({currency})
              </label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(Number(e.target.value))}
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Settlement Status
              </label>
              <select
                value={paymentStatus}
                onChange={e => setPaymentStatus(e.target.value as any)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="Paid">Settled / Paid</option>
                <option value="Pending">Pending Approval</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-[#18263B] rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex justify-between items-center">
            <span className="text-slate-500">Estimated UAE 5% VAT:</span>
            <span className="font-bold font-mono text-slate-900 dark:text-white">
              {formatCurrency(Math.round(amount * 0.05), currency)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm"
            >
              Record Expense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
