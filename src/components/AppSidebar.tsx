import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Home,
  Users,
  Wrench,
  UserCheck,
  Truck,
  DollarSign,
  Receipt,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Building,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { UserRole } from '../types';

export function AppSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user, isDemoMode, switchRolePersona, logout } = useAuth();
  const { t, language } = useI18n();

  const isTenant = user?.role === 'TENANT';
  const isTechnician = user?.role === 'TECHNICIAN';

  interface NavItem {
    name: string;
    to: string;
    icon: any;
    highlight?: boolean;
  }

  const adminNavItems: NavItem[] = [
    { name: t('dashboard'), to: '/app/dashboard', icon: LayoutDashboard },
    { name: t('properties'), to: '/app/properties', icon: Building2 },
    { name: t('units'), to: '/app/units', icon: Home },
    { name: t('tenants'), to: '/app/tenants', icon: Users },
    { name: t('maintenance'), to: '/app/maintenance', icon: Wrench },
    { name: t('technicians'), to: '/app/technicians', icon: UserCheck },
    { name: t('vendors'), to: '/app/vendors', icon: Truck },
    { name: t('finance'), to: '/app/finance', icon: DollarSign },
    { name: t('invoices'), to: '/app/invoices', icon: Receipt },
    { name: t('reports'), to: '/app/reports', icon: BarChart3 },
    { name: t('aiAssistant'), to: '/app/ai-assistant', icon: Sparkles, highlight: true },
    { name: t('auditLogs'), to: '/app/audit-logs', icon: ShieldCheck },
    { name: t('settings'), to: '/app/settings', icon: Settings },
  ];

  const tenantNavItems: NavItem[] = [
    { name: 'My Residence', to: '/tenant/dashboard', icon: Home },
    { name: 'Maintenance Requests', to: '/tenant/maintenance', icon: Wrench },
    { name: 'Request Service (AI)', to: '/tenant/maintenance/new', icon: Sparkles, highlight: true },
    { name: 'My Profile & Lease', to: '/tenant/profile', icon: User },
  ];

  const technicianNavItems: NavItem[] = [
    { name: 'Work Dashboard', to: '/technician/dashboard', icon: LayoutDashboard },
    { name: 'Assigned Jobs', to: '/technician/jobs', icon: Wrench },
    { name: 'My Workload & Profile', to: '/technician/profile', icon: UserCheck },
  ];

  const navItems = isTenant ? tenantNavItems : isTechnician ? technicianNavItems : adminNavItems;

  const roles: { role: UserRole; label: string }[] = [
    { role: 'SUPER_ADMIN', label: 'Super Admin' },
    { role: 'PROPERTY_MANAGER', label: 'Manager' },
    { role: 'TECHNICIAN', label: 'Technician' },
    { role: 'TENANT', label: 'Tenant' },
  ];

  return (
    <aside
      className={`relative flex flex-col shrink-0 bg-[#101B2D] text-slate-300 border-r border-[#1E2D42] transition-all duration-300 z-30 select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-[#1E2D42]">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-[#16A6A0] flex items-center justify-center text-white shrink-0 shadow-sm font-bold text-lg tracking-wider">
            P
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-white font-bold tracking-tight text-base leading-tight truncate">
                PropPilot
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#16A6A0] font-semibold">
                Facilities UAE
              </span>
            </div>
          )}
        </div>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-[#18263B] transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Persona Role Switcher for Portfolio Reviewers */}
      {!isCollapsed && isDemoMode && (
        <div className="p-3 bg-[#18263B]/60 border-b border-[#1E2D42]">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>Demo Persona</span>
            <span className="text-[#16A6A0] text-[10px]">Demo Mode</span>
          </p>
          <div className="grid grid-cols-2 gap-1">
            {roles.map(r => (
              <button
                key={r.role}
                onClick={() => switchRolePersona(r.role).catch(console.error)}
                className={`px-2 py-1 text-[11px] rounded font-medium text-left truncate transition-colors ${
                  user?.role === r.role
                    ? 'bg-[#16A6A0] text-white shadow-sm'
                    : 'bg-[#101B2D] text-slate-300 hover:text-white hover:bg-[#1E2D42]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {!isCollapsed && !isDemoMode && (
        <div className="p-3 bg-[#18263B]/40 border-b border-[#1E2D42]">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Production Mode</span>
            <span className="text-emerald-400 text-[10px] font-bold">Verified Org</span>
          </div>
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#16A6A0] text-white shadow-sm'
                    : item.highlight
                    ? 'text-[#1EC1BA] hover:bg-[#18263B]'
                    : 'text-slate-300 hover:text-white hover:bg-[#18263B]'
                }`
              }
              title={isCollapsed ? item.name : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.name}</span>}
              {!isCollapsed && item.highlight && (
                <span className="ml-auto text-[10px] bg-[#16A6A0]/20 text-[#1EC1BA] px-1.5 py-0.5 rounded font-semibold">
                  AI
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Footer Profile */}
      <div className="p-3 border-t border-[#1E2D42] bg-[#0E1624]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName}
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#18263B] text-slate-200 flex items-center justify-center font-bold text-xs shrink-0">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
            )}
            {!isCollapsed && (
              <div className="min-w-0 flex flex-col">
                <span className="text-xs font-semibold text-white truncate leading-tight">
                  {user?.fullName}
                </span>
                <span className="text-[10px] text-slate-400 truncate">
                  {user?.role?.replace('_', ' ')}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => logout()}
            className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-[#18263B] transition-colors"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
