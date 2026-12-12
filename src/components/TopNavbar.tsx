import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Search,
  Sun,
  Moon,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { NotificationItem } from '../types';

export function TopNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useI18n();
  const { user, isDemoMode } = useAuth();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api.getNotifications()
      .then(items => setNotifications(items))
      .catch(() => {});
  }, []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/app/ai-assistant?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  // Build breadcrumb segments
  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumbs = pathParts.map((part, idx) => {
    const url = `/${pathParts.slice(0, idx + 1).join('/')}`;
    const name = part.charAt(0).toUpperCase() + part.slice(1);
    return { name, url };
  });

  return (
    <header className="h-16 bg-white dark:bg-[#121D2F] border-b border-[#E6EAF0] dark:border-[#1E2D42] px-6 flex items-center justify-between gap-4 sticky top-0 z-20 transition-colors">
      {/* Left Breadcrumbs Zone */}
      <div className="flex items-center gap-2 text-sm min-w-0">
        <Link
          to="/app/dashboard"
          className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium"
        >
          PropPilot
        </Link>
        {breadcrumbs.map((bc, i) => (
          <React.Fragment key={bc.url}>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            {i === breadcrumbs.length - 1 ? (
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {bc.name}
              </span>
            ) : (
              <Link
                to={bc.url}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white truncate"
              >
                {bc.name}
              </Link>
            )}
          </React.Fragment>
        ))}
        {isDemoMode && (
          <span className="ml-3 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            DEMO MODE
          </span>
        )}
      </div>

      {/* Right Controls Zone */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Global Search Bar with AI routing */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-64 lg:w-80 pl-9 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-[#18263B] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#16A6A0] transition-colors"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <button
            type="submit"
            title="Ask AI Assistant"
            className="absolute right-2.5 top-2 text-[#16A6A0] hover:text-[#118A85]"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Language Switcher (EN / AR RTL) */}
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#18263B] transition-colors"
          title="Toggle English / Arabic RTL"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>{language === 'en' ? 'العربية' : 'English'}</span>
        </button>

        {/* Theme Switcher (Dark / Light) */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#18263B] transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#18263B] transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#D84F55] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#121D2F] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95">
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  {t('notifications')}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#16A6A0] hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">No new notifications</div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-[#18263B] ${
                        !n.isRead ? 'bg-[#16A6A0]/5 font-medium' : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {n.type === 'sla' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#16A6A0] shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{n.title}</p>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-[11px]">{n.message}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#18263B]/40 text-center">
                <Link
                  to="/app/notifications"
                  onClick={() => setShowNotifMenu(false)}
                  className="text-xs font-semibold text-[#16A6A0] hover:text-[#118A85] inline-flex items-center gap-1"
                >
                  <span>View all notifications</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Identity Chip */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="w-7 h-7 rounded-full bg-[#101B2D] text-white flex items-center justify-center text-xs font-bold shrink-0">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <span className="hidden sm:inline-block text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
            {user?.fullName}
          </span>
        </div>
      </div>
    </header>
  );
}
