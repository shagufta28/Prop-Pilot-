import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Building,
  User,
  Shield,
  Save,
  CheckCircle2,
  Globe,
  DollarSign,
  Percent,
} from 'lucide-react';
import { api } from '../services/api';
import { Organization } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function SettingsPage() {
  const { user } = useAuth();
  const { success, error } = useToast();

  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState<'AED' | 'USD' | 'INR'>('AED');
  const [vatRate, setVatRate] = useState<number>(5);
  const [timeZone, setTimeZone] = useState('Asia/Dubai (UTC+4)');

  useEffect(() => {
    api.getOrganization().then(data => {
      setOrg(data);
      setName(data.name);
      setBusinessEmail(data.businessEmail);
      setPhone(data.phone || '');
      setDefaultCurrency(data.defaultCurrency);
      setVatRate(data.vatRate);
      setTimeZone(data.timeZone);
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateOrganization({
        name,
        businessEmail,
        phone,
        defaultCurrency,
        vatRate: Number(vatRate),
        timeZone,
      });
      setOrg(updated);
      success('Settings Updated', 'Organization configuration saved successfully.');
    } catch (err: any) {
      error('Failed to save settings', err.message);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Enterprise Workspace Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure corporate entity details, UAE VAT rate, time zone, and multi-tenant preferences.
        </p>
      </div>

      <div className="grid md:grid-cols-12 gap-6">
        {/* Left Column: Organization Configuration Form */}
        <div className="md:col-span-8 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Building className="w-5 h-5 text-[#16A6A0]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Corporate Organization Profile
            </h2>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company Legal Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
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
                  value={businessEmail}
                  onChange={e => setBusinessEmail(e.target.value)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Contact Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default Operational Currency
                </label>
                <select
                  value={defaultCurrency}
                  onChange={e => setDefaultCurrency(e.target.value as any)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="AED">AED - United Arab Emirates Dirham</option>
                  <option value="USD">USD - United States Dollar</option>
                  <option value="INR">INR - Indian Rupee</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  UAE VAT Tax Rate (%)
                </label>
                <input
                  type="number"
                  value={vatRate}
                  onChange={e => setVatRate(Number(e.target.value))}
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Regional Time Zone
              </label>
              <input
                type="text"
                value={timeZone}
                onChange={e => setTimeZone(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#16A6A0] hover:bg-[#118A85] shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Organization Settings</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: User Profile & Subscription */}
        <div className="md:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <User className="w-4 h-4 text-[#16A6A0]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Session Profile</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">User Identity</span>
                <span className="font-bold text-slate-900 dark:text-white">{user?.fullName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Corporate Email</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{user?.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Role Permission</span>
                <span className="font-semibold text-[#16A6A0] bg-[#16A6A0]/10 px-2 py-0.5 rounded text-[11px] inline-block mt-0.5">
                  {user?.role}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Shield className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Subscription & Plan</h3>
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-slate-900 dark:text-white text-base">Enterprise Portfolio Tier</p>
              <p className="text-slate-400">Unlimited properties, real-time Gemini AI integration, multi-role access control.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
