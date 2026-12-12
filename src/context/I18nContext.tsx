import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'ar';

interface I18nContextType {
  language: Language;
  direction: 'ltr' | 'rtl';
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  formatCurrency: (amount: number, currency?: string) => string;
  formatDate: (dateStr: string) => string;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    properties: 'Properties',
    units: 'Units',
    tenants: 'Tenants',
    maintenance: 'Maintenance',
    technicians: 'Technicians',
    vendors: 'Vendors',
    finance: 'Finance & Expenses',
    invoices: 'Invoices',
    reports: 'Reports & Analytics',
    aiAssistant: 'AI Facility Assistant',
    auditLogs: 'Audit Logs',
    settings: 'Settings',
    notifications: 'Notifications',
    searchPlaceholder: 'Search properties, tickets, units, tenants...',
    addProperty: 'Add Property',
    addTenant: 'Add Tenant',
    createTicket: 'Create Ticket',
    recordExpense: 'Record Expense',
    createInvoice: 'Create Invoice',
    quickActions: 'Quick Actions',
    occupancyRate: 'Occupancy Rate',
    totalProperties: 'Total Properties',
    totalUnits: 'Total Units',
    activeTenants: 'Active Tenants',
    openTickets: 'Open Maintenance',
    monthlyExpenses: 'Monthly Expenses',
    resolutionTime: 'Avg Resolution Time',
  },
  ar: {
    dashboard: 'لوحة القيادة',
    properties: 'العقارات',
    units: 'الوحدات',
    tenants: 'المستأجرون',
    maintenance: 'إدارة الصيانة',
    technicians: 'الفنيون',
    vendors: 'الموردون والمقاولون',
    finance: 'المالية والمصروفات',
    invoices: 'الفواتير والتحصيل',
    reports: 'التقارير والتحليلات',
    aiAssistant: 'مساعد الصيانة بالذكاء الاصطناعي',
    auditLogs: 'سجلات التدقيق',
    settings: 'الإعدادات',
    notifications: 'الإشعارات',
    searchPlaceholder: 'ابحث عن عقار، تذكرة صيانة، مستأجر...',
    addProperty: 'إضافة عقار جديد',
    addTenant: 'إضافة مستأجر',
    createTicket: 'إنشاء تذكرة صيانة',
    recordExpense: 'تسجيل مصروف',
    createInvoice: 'إصدار فاتورة',
    quickActions: 'الإجراءات السريعة',
    occupancyRate: 'معدل الإشغال',
    totalProperties: 'إجمالي العقارات',
    totalUnits: 'إجمالي الوحدات',
    activeTenants: 'المستأجرون النشطون',
    openTickets: 'طلبات الصيانة المفتوحة',
    monthlyExpenses: 'المصروفات الشهرية',
    resolutionTime: 'متوسط وقت الحل',
  },
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('proppilot_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });

  const direction = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    localStorage.setItem('proppilot_lang', language);
  }, [language, direction]);

  const toggleLanguage = () => {
    setLanguageState(prev => (prev === 'en' ? 'ar' : 'en'));
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  const formatCurrency = (amount: number, currency: string = 'AED'): string => {
    return new Intl.NumberFormat(language === 'ar' ? 'ar-AE' : 'en-AE', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string): string => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar-AE' : 'en-AE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  return (
    <I18nContext.Provider
      value={{
        language,
        direction,
        setLanguage,
        toggleLanguage,
        formatCurrency,
        formatDate,
        t,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
