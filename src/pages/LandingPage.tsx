import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Sparkles,
  Wrench,
  BarChart3,
  Globe,
  ArrowRight,
  CheckCircle2,
  Users,
  DollarSign,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export function LandingPage() {
  const navigate = useNavigate();
  const { switchRolePersona } = useAuth();

  const handlePersonaLaunch = (role: UserRole) => {
    switchRolePersona(role);
    if (role === 'TENANT') {
      navigate('/tenant/dashboard');
    } else if (role === 'TECHNICIAN') {
      navigate('/technician/dashboard');
    } else {
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Top Navbar Contract: Brand - 4 Nav Links - Primary CTA */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121D2F] sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#101B2D] dark:text-white whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#16A6A0] text-white flex items-center justify-center font-extrabold text-sm shadow-xs">
              P
            </div>
            <span>PropPilot</span>
            <span className="text-[10px] uppercase tracking-wider text-[#16A6A0] font-semibold bg-[#16A6A0]/10 px-1.5 py-0.5 rounded">
              Dubai Enterprise
            </span>
          </Link>

          {/* Zone 2: Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">Features</a>
            <a href="#ai-assistant" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">AI Diagnostics</a>
            <a href="#portfolios" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">Portfolios</a>
            <a href="#compliance" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">UAE VAT & Compliance</a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="text-xs font-semibold px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
            >
              Sign In
            </Link>
            <button
              onClick={() => handlePersonaLaunch('SUPER_ADMIN')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#16A6A0] hover:bg-[#118A85] rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Live App
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-white to-slate-50 dark:from-[#101B2D] dark:to-[#0B111E]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#16A6A0]/10 border border-[#16A6A0]/20 text-[#16A6A0] text-xs font-semibold mb-6">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Next-Gen Facilities Management for UAE Real Estate</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white mb-6 text-balance">
                One Platform. Every Property. Complete Control.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-8 max-w-2xl leading-relaxed">
                Consolidate disconnected spreadsheets, tenant calls, and vendor tickets into an intelligent AI-orchestrated facilities command center. Purpose-built for Dubai residential towers, DIFC commercial hubs, and private island estates.
              </p>

              {/* Fast Persona Switcher Quick Launch */}
              <div className="p-4 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm mb-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-2.5">
                  Instant Portfolio Demo Access (Select Persona):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => handlePersonaLaunch('SUPER_ADMIN')}
                    className="p-2 text-left bg-slate-50 dark:bg-[#18263B] hover:bg-[#16A6A0]/10 hover:border-[#16A6A0] border border-slate-200 dark:border-slate-700 rounded-lg transition-all cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Super Admin</p>
                    <p className="text-[10px] text-slate-500">Full Executive View</p>
                  </button>
                  <button
                    onClick={() => handlePersonaLaunch('PROPERTY_MANAGER')}
                    className="p-2 text-left bg-slate-50 dark:bg-[#18263B] hover:bg-[#16A6A0]/10 hover:border-[#16A6A0] border border-slate-200 dark:border-slate-700 rounded-lg transition-all cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Property Manager</p>
                    <p className="text-[10px] text-slate-500">Ops & Leases</p>
                  </button>
                  <button
                    onClick={() => handlePersonaLaunch('TECHNICIAN')}
                    className="p-2 text-left bg-slate-50 dark:bg-[#18263B] hover:bg-[#16A6A0]/10 hover:border-[#16A6A0] border border-slate-200 dark:border-slate-700 rounded-lg transition-all cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">MEP Technician</p>
                    <p className="text-[10px] text-slate-500">Job Execution</p>
                  </button>
                  <button
                    onClick={() => handlePersonaLaunch('TENANT')}
                    className="p-2 text-left bg-slate-50 dark:bg-[#18263B] hover:bg-[#16A6A0]/10 hover:border-[#16A6A0] border border-slate-200 dark:border-slate-700 rounded-lg transition-all cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Resident Tenant</p>
                    <p className="text-[10px] text-slate-500">AI Service Requests</p>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16865C]" /> UAE 5% VAT Configured
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16865C]" /> Cloud Firestore & Auth
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16865C]" /> Gemini AI Automated SLA
                </span>
              </div>
            </div>

            {/* Hero Mockup Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121D2F] shadow-2xl overflow-hidden">
                <div className="bg-[#101B2D] px-4 py-3 flex items-center justify-between border-b border-[#1E2D42]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="ml-2 text-xs font-mono text-slate-400">proppilot.ae/app/dashboard</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#16A6A0]">Live Portfolio</span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 dark:bg-[#18263B] rounded-lg border border-slate-200/60 dark:border-slate-700">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Burj Crown Residence</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">93.3% Occupied</p>
                      <p className="text-[10px] text-emerald-600 font-medium">168 / 180 Units Leased</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-[#18263B] rounded-lg border border-slate-200/60 dark:border-slate-700">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Monthly Expense Ledger</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">AED 33,850</p>
                      <p className="text-[10px] text-slate-400">VAT Audited (5%)</p>
                    </div>
                  </div>

                  {/* AI Ticket Notification Callout */}
                  <div className="p-3.5 rounded-xl bg-[#16A6A0]/10 border border-[#16A6A0]/30 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[#16A6A0] flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> AI Diagnostic Assistant
                      </span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 px-1.5 py-0.5 rounded font-semibold">
                        Critical Priority
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                      &quot;Water seepage from under-sink waste disposal unit onto parquet floor&quot;
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      AI identified active slab leakage hazard. Auto-suggested: Plumbing & Drainage, immediate angle-valve isolation.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-400">Active Tenant Contracts: 14</span>
                    <button
                      onClick={() => handlePersonaLaunch('SUPER_ADMIN')}
                      className="text-[#16A6A0] font-semibold hover:underline flex items-center gap-1"
                    >
                      <span>Explore Dashboard</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
            Engineered for Modern Property & Facility Operators
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
            Eliminate operational friction between building owners, tenants, MEP engineers, and certified contractors.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-6 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#16A6A0]/10 text-[#16A6A0] flex items-center justify-center mb-4">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Full Portfolio Hierarchy
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Manage multi-building portfolios down to individual rental units, square footages, annual contracts, and occupancy states across Dubai.
            </p>
            <div className="text-xs font-semibold text-[#16A6A0]">
              Residential · Commercial · Mixed-use
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#4385D7]/10 text-[#4385D7] flex items-center justify-center mb-4">
              <Wrench className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Intelligent Ticket Lifecycle & SLA
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Track maintenance from tenant submission to technician dispatch, parts requisition, photo completion proofs, and tenant sign-offs.
            </p>
            <div className="text-xs font-semibold text-[#4385D7]">
              Real-time SLA Countdown & Overdue Alerts
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#16865C]/10 text-[#16865C] flex items-center justify-center mb-4">
              <DollarSign className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              Financial Ledger & UAE VAT
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Multi-currency support in AED, USD, and INR with automated 5% UAE VAT computations, tax-compliant invoice printouts, and expense categorizations.
            </p>
            <div className="text-xs font-semibold text-[#16865C]">
              Printable PDF Invoices & CSV Export
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121D2F] py-8 text-xs text-slate-500 dark:text-slate-400 transition-colors">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-medium">
            <span className="font-bold text-slate-900 dark:text-white">PropPilot</span>
            <span>— AI-Powered Property & Facilities Management SaaS</span>
          </div>
          <div className="flex items-center gap-6">
            <span>Dubai, United Arab Emirates</span>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
