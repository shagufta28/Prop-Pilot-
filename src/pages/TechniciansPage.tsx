import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  Phone,
  Mail,
  Wrench,
  Star,
  CheckCircle2,
  Clock,
  Shield,
} from 'lucide-react';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';
import { Technician, Property } from '../types';
import { useToast } from '../context/ToastContext';

export function TechniciansPage() {
  const { success, error } = useToast();

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+971 55 ');
  const [skillsStr, setSkillsStr] = useState('HVAC Chiller Plants, Plumbing');
  const [employmentStatus, setEmploymentStatus] = useState<'Full-time' | 'Contractor'>('Full-time');

  const loadData = async () => {
    try {
      setLoading(true);
      const [techList, propList] = await Promise.all([
        api.getTechnicians(),
        api.getProperties(),
      ]);
      setTechnicians(techList);
      setProperties(propList);
    } catch (err: any) {
      error('Failed to load technicians', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email) {
      error('Validation', 'Please provide technician name and email.');
      return;
    }

    try {
      const skills = skillsStr.split(',').map(s => s.trim()).filter(Boolean);
      await api.createTechnician({
        fullName,
        email,
        phone,
        skills,
        availability: 'Available',
        employmentStatus,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
      });
      success('Technician Added', `${fullName} added to internal facilities team.`);
      setShowAddModal(false);
      setFullName('');
      setEmail('');
      loadData();
    } catch (err: any) {
      error('Error', err.message);
    }
  };

  const filtered = technicians.filter(t => {
    const matchesSearch =
      t.fullName.toLowerCase().includes(search.toLowerCase()) ||
      t.skills.some(s => s.toLowerCase().includes(search.toLowerCase()));
    const matchesAvail = availabilityFilter === 'all' || t.availability === availabilityFilter;
    return matchesSearch && matchesAvail;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Facilities Engineering & MEP Technicians
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track technician workloads, active dispatch tickets, skill matrices, and response ratings.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Technician</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, skill (HVAC, Plumbing, MEP)..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0]"
          />
        </div>

        <select
          value={availabilityFilter}
          onChange={e => setAvailabilityFilter(e.target.value)}
          className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Availability States</option>
          <option value="Available">Available for Dispatch</option>
          <option value="Busy">Currently On Job</option>
          <option value="On Leave">On Leave</option>
        </select>
      </div>

      {/* Technicians Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No Technicians Found"
          description="No personnel match the filter. Add an MEP engineer or adjust search criteria."
          actionText="Add Technician"
          onAction={() => setShowAddModal(true)}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(tc => (
            <div
              key={tc.id}
              className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={tc.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80'}
                      alt={tc.fullName}
                      className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-tight">
                        {tc.fullName}
                      </h3>
                      <p className="text-[11px] text-slate-400">{tc.employmentStatus}</p>
                    </div>
                  </div>
                  <StatusBadge status={tc.availability} />
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-[11px]">{tc.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-[11px]">{tc.phone}</span>
                  </p>
                </div>

                {/* Skills tags */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-2">
                    Verified Specializations
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {tc.skills.map(s => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded text-[10px] bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Workload Stats */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Active</span>
                  <span className="font-bold text-amber-500 tabular-nums">{tc.activeJobsCount}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Completed</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{tc.completedJobsCount}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Rating</span>
                  <span className="font-bold text-emerald-500 tabular-nums flex items-center justify-center gap-0.5">
                    <Star className="w-3 h-3 fill-emerald-500" /> {tc.rating || 4.9}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Register Internal MEP Technician"
        subtitle="Add facilities team member and configure skill specializations"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Legal Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="e.g. Rashid Khan"
              required
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Corporate Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="tech@proppilot.ae"
                required
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Skill Disciplines (comma separated)
            </label>
            <input
              type="text"
              value={skillsStr}
              onChange={e => setSkillsStr(e.target.value)}
              placeholder="HVAC Chiller Plants, Plumbing & Drainage, Electrical BMS"
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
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
              Register Technician
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
