import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Download,
  Printer,
  CheckCircle2,
  Clock,
  Eye,
  Building2,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';
import { Invoice, InvoiceLineItem, Property, Tenant } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function InvoicesPage() {
  const { formatCurrency, formatDate } = useI18n();
  const { success, error } = useToast();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Selected Invoice for Tax Invoice PDF / Print Preview Modal
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Create Invoice Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [dueDate, setDueDate] = useState('2026-11-25');
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([
    { id: '1', description: 'Monthly Residence Rent', quantity: 1, unitPrice: 18500, total: 18500 },
    { id: '2', description: 'Chiller District Cooling Surcharge', quantity: 1, unitPrice: 850, total: 850 },
  ]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [invList, propList, tenList] = await Promise.all([
        api.getInvoices(),
        api.getProperties(),
        api.getTenants(),
      ]);
      setInvoices(invList);
      setProperties(propList);
      setTenants(tenList);
      if (propList.length > 0 && !propertyId) {
        setPropertyId(propList[0].id);
      }
    } catch (err: any) {
      error('Failed to load invoices', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addLineItem = () => {
    setLineItems(prev => [
      ...prev,
      { id: String(Date.now()), description: 'Additional Facility Charge', quantity: 1, unitPrice: 500, total: 500 },
    ]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems(prev => prev.filter(li => li.id !== id));
    }
  };

  const updateLineItem = (id: string, field: 'description' | 'quantity' | 'unitPrice', val: any) => {
    setLineItems(prev =>
      prev.map(li => {
        if (li.id !== id) return li;
        const updated = { ...li, [field]: val };
        updated.total = updated.quantity * updated.unitPrice;
        return updated;
      })
    );
  };

  const subtotal = lineItems.reduce((acc, li) => acc + li.total, 0);
  const taxAmount = Math.round(subtotal * 0.05 * 100) / 100;
  const totalAmount = subtotal + taxAmount;

  const handleCreateInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerEmail || lineItems.length === 0) {
      error('Validation', 'Please provide customer details and valid line items.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === propertyId);
      const newInv = await api.createInvoice({
        customerName,
        customerEmail,
        propertyId,
        propertyName: propObj?.name,
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate,
        lineItems,
        subtotal,
        taxRate: 5,
        taxAmount,
        discountAmount: 0,
        totalAmount,
        currency: 'AED',
        paymentStatus: 'Sent',
        notes: 'UAE FTA Compliant Tax Invoice. VAT calculated at 5%.',
      });

      success('Invoice Created', `Invoice ${newInv.invoiceNumber} generated.`);
      setShowCreateModal(false);
      setCustomerName('');
      setCustomerEmail('');
      loadData();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filtered = invoices.filter(inv => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(search.toLowerCase()) ||
      (inv.propertyName && inv.propertyName.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tax Invoices & Billing Operations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Issue UAE FTA compliant commercial tax invoices with 5% VAT calculations and PDF generation.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Tax Invoice</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by invoice number (e.g. INV-PP-2026-0182), tenant name..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
          />
        </div>
      </div>

      {/* Invoices Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No Invoices Found"
          description="Create customer rent or service charge tax invoices to populate this view."
          actionText="Create Invoice"
          onAction={() => setShowCreateModal(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer / Tenant</th>
                <th className="py-3 px-4">Property & Unit</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Subtotal (AED)</th>
                <th className="py-3 px-4">VAT (5%)</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900 dark:text-white block">{inv.customerName}</span>
                    <span className="text-[11px] text-slate-400 font-mono">{inv.customerEmail}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                    <span className="block">{inv.propertyName}</span>
                    <span className="text-[10px] text-slate-400">{inv.unitNumber || 'Main Portfolio'}</span>
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-500">
                    {inv.dueDate}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-600 dark:text-slate-400">
                    {formatCurrency(inv.subtotal, inv.currency)}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-slate-500">
                    {formatCurrency(inv.taxAmount, inv.currency)}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(inv.totalAmount, inv.currency)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={inv.paymentStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => setPreviewInvoice(inv)}
                      className="px-2.5 py-1 text-xs font-semibold text-[#16A6A0] hover:bg-[#16A6A0]/10 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Tax Invoice</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tax Invoice Printable Document Modal */}
      {previewInvoice && (
        <Modal
          isOpen={!!previewInvoice}
          onClose={() => setPreviewInvoice(null)}
          title={`Tax Invoice: ${previewInvoice.invoiceNumber}`}
          subtitle="Compliant with UAE Federal Tax Authority (FTA) Requirements"
          maxWidth="max-w-2xl"
        >
          <div className="space-y-6 text-xs text-slate-800 dark:text-slate-200">
            {/* Header Lockup */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-lg bg-[#16A6A0] text-white flex items-center justify-center font-bold text-xs">
                    P
                  </div>
                  <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                    PropPilot Real Estate LLC
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">Downtown Dubai, Sheikh Mohammed Bin Rashid Blvd</p>
                <p className="text-slate-400 text-[11px] font-mono">TRN (Tax Registration #): 100-38829-00003</p>
              </div>

              <div className="text-right">
                <span className="text-lg font-bold font-mono text-slate-900 dark:text-white block">
                  {previewInvoice.invoiceNumber}
                </span>
                <span className="text-slate-400 text-[11px] block">Date: {previewInvoice.invoiceDate}</span>
                <span className="text-slate-400 text-[11px] block">Due: {previewInvoice.dueDate}</span>
                <div className="mt-1">
                  <StatusBadge status={previewInvoice.paymentStatus} />
                </div>
              </div>
            </div>

            {/* Billed To */}
            <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 dark:bg-[#18263B] rounded-xl border border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Billed To (Customer):</span>
                <p className="font-bold text-slate-900 dark:text-white">{previewInvoice.customerName}</p>
                <p className="text-slate-500 font-mono">{previewInvoice.customerEmail}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Premises Details:</span>
                <p className="font-semibold text-slate-900 dark:text-white">{previewInvoice.propertyName}</p>
                <p className="text-slate-500">{previewInvoice.unitNumber || 'Primary Residence'}</p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-100 dark:bg-[#18263B] text-slate-500 font-bold uppercase tracking-wider text-[10px] border-y border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2 px-3">Description</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    <th className="py-2 px-3 text-right">Unit Price</th>
                    <th className="py-2 px-3 text-right">Amount (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {previewInvoice.lineItems.map(li => (
                    <tr key={li.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{li.description}</td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-slate-500">{li.quantity}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                        {formatCurrency(li.unitPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(li.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="w-64 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal Net:</span>
                  <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {formatCurrency(previewInvoice.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>UAE VAT (5%):</span>
                  <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {formatCurrency(previewInvoice.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span>Total Due:</span>
                  <span className="tabular-nums text-[#16A6A0]">
                    {formatCurrency(previewInvoice.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Print & Download Button */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              {previewInvoice.paymentStatus !== 'Paid' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const remaining = previewInvoice.totalAmount - (previewInvoice.paidAmount || 0);
                      const updated = await api.payInvoice(previewInvoice.id, {
                        amount: remaining,
                        paymentMethod: 'UAE Direct Debit / Card',
                        transactionRef: `TXN-DXB-${Date.now()}`,
                      });
                      setPreviewInvoice(updated);
                      success('Payment Recorded', `Invoice ${previewInvoice.invoiceNumber} paid in full.`);
                      loadData();
                    } catch (err: any) {
                      error('Payment Error', err.message);
                    }
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Record Payment ({formatCurrency(previewInvoice.totalAmount - (previewInvoice.paidAmount || 0))})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Tax Invoice (PDF)</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create Tax Invoice Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Issue UAE Tax Invoice"
        subtitle="Create line item invoice with automatic 5% VAT calculation"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateInvoiceSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Customer / Tenant Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="e.g. Marcus Vance or Kestrel Capital DIFC"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Customer Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="tenant@domain.ae"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Property Asset
              </label>
              <select
                value={propertyId}
                onChange={e => setPropertyId(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Dynamic Line Items */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Invoice Line Items
              </span>
              <button
                type="button"
                onClick={addLineItem}
                className="text-[11px] font-bold text-[#16A6A0] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2">
              {lineItems.map(li => (
                <div key={li.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={li.description}
                    onChange={e => updateLineItem(li.id, 'description', e.target.value)}
                    placeholder="Description"
                    className="flex-1 py-1.5 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    value={li.quantity}
                    onChange={e => updateLineItem(li.id, 'quantity', Number(e.target.value))}
                    placeholder="Qty"
                    className="w-16 py-1.5 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-center"
                  />
                  <input
                    type="number"
                    value={li.unitPrice}
                    onChange={e => updateLineItem(li.id, 'unitPrice', Number(e.target.value))}
                    placeholder="Unit Price"
                    className="w-24 py-1.5 px-2 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-right"
                  />
                  <span className="w-20 font-bold tabular-nums text-right text-xs text-slate-900 dark:text-white">
                    {formatCurrency(li.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLineItem(li.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-[#18263B] rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal:</span>
              <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>UAE VAT (5%):</span>
              <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200">{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
              <span>Grand Total:</span>
              <span className="tabular-nums text-[#16A6A0]">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm"
            >
              Generate Tax Invoice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
