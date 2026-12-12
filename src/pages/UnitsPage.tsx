import React, { useState, useEffect } from 'react';
import {
  Home,
  Plus,
  Search,
  Building2,
  Users,
  CheckCircle2,
  DollarSign,
  Maximize2,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';
import { api } from '../services/api';
import { Unit, Property, UnitOccupancyStatus } from '../types';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';

export function UnitsPage() {
  const { formatCurrency } = useI18n();
  const { success, error } = useToast();

  const [units, setUnits] = useState<Unit[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState('all');
  const [selectedOccupancyFilter, setSelectedOccupancyFilter] = useState('all');

  // Add Unit Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [unitNumber, setUnitNumber] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [floor, setFloor] = useState(1);
  const [unitType, setUnitType] = useState('2BHK Luxury Suite');
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(2.5);
  const [areaSqFt, setAreaSqFt] = useState(1450);
  const [monthlyRent, setMonthlyRent] = useState(16500);

  const loadData = async () => {
    try {
      setLoading(true);
      const [uList, pList] = await Promise.all([api.getUnits(), api.getProperties()]);
      setUnits(uList);
      setProperties(pList);
      if (pList.length > 0 && !propertyId) {
        setPropertyId(pList[0].id);
      }
    } catch (err: any) {
      error('Failed to load units', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddUnitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitNumber || !propertyId) {
      error('Validation', 'Please provide a unit number and select a building.');
      return;
    }

    try {
      const propObj = properties.find(p => p.id === propertyId);
      const newU = await api.createUnit({
        propertyId,
        propertyName: propObj?.name,
        unitNumber,
        floor: Number(floor),
        unitType,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        areaSqFt: Number(areaSqFt),
        monthlyRent: Number(monthlyRent),
        annualRent: Number(monthlyRent) * 12,
        occupancyStatus: 'Vacant',
      });
      success('Unit Registered', `Unit "${newU.unitNumber}" added.`);
      setShowAddModal(false);
      setUnitNumber('');
      loadData();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const handleDeleteUnit = async (uId: string, uNumber: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteUnit(uId);
      success('Unit Removed', `Unit ${uNumber} removed from inventory.`);
      loadData();
    } catch (err: any) {
      error('Delete Failed', err.message);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedPropertyFilter, selectedOccupancyFilter]);

  const filtered = units.filter(u => {
    const matchesSearch =
      u.unitNumber.toLowerCase().includes(search.toLowerCase()) ||
      (u.tenantName && u.tenantName.toLowerCase().includes(search.toLowerCase())) ||
      (u.propertyName && u.propertyName.toLowerCase().includes(search.toLowerCase()));
    const matchesProp = selectedPropertyFilter === 'all' || u.propertyId === selectedPropertyFilter;
    const matchesOcc = selectedOccupancyFilter === 'all' || u.occupancyStatus === selectedOccupancyFilter;
    return matchesSearch && matchesProp && matchesOcc;
  });

  const paginatedUnits = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Unit & Apartment Inventory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage individual rentable units, lease states, and tenancy allocations across buildings.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Unit</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by unit number, tenant name..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <select
              value={selectedPropertyFilter}
              onChange={e => setSelectedPropertyFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Properties</option>
              {properties.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={selectedOccupancyFilter}
              onChange={e => setSelectedOccupancyFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Occupancy States</option>
              <option value="Occupied">Occupied</option>
              <option value="Vacant">Vacant</option>
              <option value="Reserved">Reserved</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>
          </div>
        </div>
      </div>

      {/* Units Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Home}
          title="No Units Found"
          description="Try adjusting your filters or register a new unit in the selected property."
          actionText="Add New Unit"
          onAction={() => setShowAddModal(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Unit Number</th>
                <th className="py-3 px-4">Building Asset</th>
                <th className="py-3 px-4">Floor</th>
                <th className="py-3 px-4">Layout / Type</th>
                <th className="py-3 px-4">Area</th>
                <th className="py-3 px-4">Monthly Rent (AED)</th>
                <th className="py-3 px-4">Occupancy</th>
                <th className="py-3 px-4">Assigned Tenant</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedUnits.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-[#18263B]/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                    {u.unitNumber}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {u.propertyName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                    Floor {u.floor}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                    {u.unitType}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {u.areaSqFt} sq ft
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(u.monthlyRent)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={u.occupancyStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 font-medium">
                    {u.tenantName ? (
                      <span className="text-[#16A6A0]">{u.tenantName}</span>
                    ) : (
                      <span className="text-slate-400 italic">Vacant</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={e => handleDeleteUnit(u.id, u.unitNumber, e)}
                      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Delete Unit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
        totalItems={filtered.length}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={setItemsPerPage}
      />

      {/* Add Unit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Rentable Unit"
        subtitle="Specify unit floor, layout, and monthly rent in AED"
      >
        <form onSubmit={handleAddUnitSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Parent Property Asset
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
                Unit Number / Identifier
              </label>
              <input
                type="text"
                value={unitNumber}
                onChange={e => setUnitNumber(e.target.value)}
                placeholder="e.g. Unit 1404 or Penthouse 4202"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Floor Number
              </label>
              <input
                type="number"
                value={floor}
                onChange={e => setFloor(Number(e.target.value))}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unit Type / Plan
              </label>
              <input
                type="text"
                value={unitType}
                onChange={e => setUnitType(e.target.value)}
                placeholder="e.g. 2BHK Luxury Suite"
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Total Area (Sq Ft)
              </label>
              <input
                type="number"
                value={areaSqFt}
                onChange={e => setAreaSqFt(Number(e.target.value))}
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
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm"
            >
              Create Unit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
