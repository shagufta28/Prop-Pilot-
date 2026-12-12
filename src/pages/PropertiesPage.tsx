import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  Filter,
  MapPin,
  Home,
  CheckCircle2,
  Layers,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';
import { api } from '../services/api';
import { Property, PropertyType, PropertyStatus } from '../types';
import { useToast } from '../context/ToastContext';

export function PropertiesPage() {
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Create Property Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<PropertyType>('Residential');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [area, setArea] = useState('Downtown Dubai');
  const [city, setCity] = useState('Dubai');
  const [floors, setFloors] = useState<number>(30);
  const [totalUnits, setTotalUnits] = useState<number>(120);
  const [coverImage, setCoverImage] = useState('https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80');

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const data = await api.getProperties();
      setProperties(data);
    } catch (err: any) {
      error('Failed to load properties', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !address) {
      error('Validation', 'Please provide a property name and address.');
      return;
    }

    try {
      const created = await api.createProperty({
        name,
        type,
        description,
        address,
        buildingName,
        area,
        city,
        country: 'United Arab Emirates',
        floors: Number(floors),
        totalUnits: Number(totalUnits),
        occupiedUnits: 0,
        status: 'Active',
        coverImage,
        amenities: ['24/7 Security', 'Concierge Service', 'Underground Parking', 'Smart BMS'],
      });
      success('Property Added', `Asset "${created.name}" created successfully.`);
      setShowCreateModal(false);
      setName('');
      setDescription('');
      setAddress('');
      fetchProperties();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(6);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedType, selectedStatus]);

  const filtered = properties.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.area.toLowerCase().includes(search.toLowerCase()) ||
      p.city.toLowerCase().includes(search.toLowerCase());
    const matchesType = selectedType === 'all' || p.type === selectedType;
    const matchesStatus = selectedStatus === 'all' || p.status === selectedStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Real Estate Portfolio Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage commercial, residential, and industrial towers across Dubai and UAE regions.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Property Asset</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filter by building name, area, or Dubai district..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {/* Type selector */}
            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Asset Types</option>
              <option value="Residential">Residential</option>
              <option value="Commercial">Commercial</option>
              <option value="Mixed-use">Mixed-use</option>
              <option value="Office">Office</option>
              <option value="Retail">Retail</option>
            </select>

            {/* Status selector */}
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Inactive">Inactive</option>
            </select>

            {/* View Switcher */}
            <div className="flex items-center bg-slate-100 dark:bg-[#18263B] rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-white dark:bg-[#121D2F] text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                  viewMode === 'table' ? 'bg-white dark:bg-[#121D2F] text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Property Cards Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No Properties Match Criteria"
          description="Try modifying search keywords, property types, or clear active status filters."
          actionText="Add New Property"
          onAction={() => setShowCreateModal(true)}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginated.map(prop => {
            const occupancyPct = prop.totalUnits ? Math.round(((prop.occupiedUnits || 0) / prop.totalUnits) * 100) : 0;
            return (
              <div
                key={prop.id}
                onClick={() => navigate(`/app/properties/${prop.id}`)}
                className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={prop.coverImage || 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80'}
                      alt={prop.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-[#101B2D]/80 backdrop-blur-xs text-white">
                        {prop.type}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <StatusBadge status={prop.status} />
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#16A6A0] transition-colors leading-snug">
                      {prop.name}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">
                      <MapPin className="w-3.5 h-3.5 text-[#16A6A0] shrink-0" />
                      <span>{prop.area}, {prop.city}</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
                      {prop.description}
                    </p>

                    <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 dark:border-slate-800 text-center">
                      <div>
                        <span className="block text-[10px] uppercase font-semibold text-slate-400">Floors</span>
                        <span className="font-bold text-sm text-slate-900 dark:text-white tabular-nums">{prop.floors}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-semibold text-slate-400">Total Units</span>
                        <span className="font-bold text-sm text-slate-900 dark:text-white tabular-nums">{prop.totalUnits}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-semibold text-slate-400">Occupancy</span>
                        <span className="font-bold text-sm text-[#16865C] tabular-nums">{occupancyPct}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#18263B]/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-[#16A6A0]">
                  <span>View 7-Tab Dossier</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#18263B] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4">Area & District</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Floors</th>
                <th className="py-3 px-4">Units</th>
                <th className="py-3 px-4">Occupancy</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginated.map(p => {
                const occ = p.totalUnits ? Math.round(((p.occupiedUnits || 0) / p.totalUnits) * 100) : 0;
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/app/properties/${p.id}`)}
                    className="hover:bg-slate-50 dark:hover:bg-[#18263B]/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {p.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {p.area}, {p.city}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {p.type}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-900 dark:text-white">
                      {p.floors}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-900 dark:text-white">
                      {p.totalUnits}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#16865C] tabular-nums">
                      {occ}% ({p.occupiedUnits}/{p.totalUnits})
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                );
              })}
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

      {/* Create Property Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add New Real Estate Property"
        subtitle="Register building asset into PropPilot enterprise portfolio"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Property Asset Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Burj Crown Residence Tower B"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Asset Classification
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value as PropertyType)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Mixed-use">Mixed-use</option>
                <option value="Office">Office</option>
                <option value="Retail">Retail</option>
                <option value="Industrial">Industrial</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Area / District
              </label>
              <input
                type="text"
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="e.g. Downtown Dubai, Dubai Marina, DIFC"
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Physical Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Sheikh Mohammed bin Rashid Boulevard"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Number of Floors
              </label>
              <input
                type="number"
                value={floors}
                onChange={e => setFloors(Number(e.target.value))}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Total Rentable Units
              </label>
              <input
                type="number"
                value={totalUnits}
                onChange={e => setTotalUnits(Number(e.target.value))}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Asset Architectural Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="High-end residential high-rise with premium amenities, chiller-free cooling, and direct metro connectivity."
                className="w-full p-2.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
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
              Register Asset
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
