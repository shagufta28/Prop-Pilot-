import {
  Property,
  Unit,
  Tenant,
  Lease,
  MaintenanceTicket,
  Technician,
  Vendor,
  Expense,
  Invoice,
  AuditLog,
  NotificationItem,
  DashboardMetrics,
  AIAnalysisResult,
  Organization,
  UserProfile,
  OrganizationMember,
} from '../types';
import { saveRecordToFirestore, deleteRecordFromFirestore } from '../lib/firestoreSync';
import { API_BASE_URL } from '../lib/apiConfig';

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem('proppilot_auth_token');

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const authHeaders = getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      ...authHeaders,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Request failed with status ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, pass: string) =>
    fetchJson<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass }),
    }),
  logout: () => fetchJson<{ success: boolean; message: string }>('/auth/logout', { method: 'POST' }),
  getMe: () => fetchJson<{ user: UserProfile }>('/auth/me'),

  // Organization
  getOrganization: () => fetchJson<Organization>('/organizations/current'),
  getMembers: () => fetchJson<OrganizationMember[]>('/organizations/current/members'),
  updateOrganization: (data: Partial<Organization>) =>
    fetchJson<Organization>('/organizations/current', { method: 'PATCH', body: JSON.stringify(data) }),

  // Properties
  getProperties: (params?: { type?: string; status?: string; search?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<Property[]>(`/properties${query ? `?${query}` : ''}`);
  },
  getProperty: (id: string) => fetchJson<Property>(`/properties/${id}`),
  createProperty: async (data: Partial<Property>) => {
    const res = await fetchJson<Property>('/properties', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('properties', res.id, res);
    return res;
  },
  updateProperty: async (id: string, data: Partial<Property>) => {
    const res = await fetchJson<Property>(`/properties/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    saveRecordToFirestore('properties', id, res);
    return res;
  },
  deleteProperty: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/properties/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('properties', id);
    return res;
  },

  // Units
  getUnits: (params?: { propertyId?: string; occupancyStatus?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<Unit[]>(`/units${query ? `?${query}` : ''}`);
  },
  createUnit: async (data: Partial<Unit>) => {
    const res = await fetchJson<Unit>('/units', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('units', res.id, res);
    return res;
  },
  updateUnit: async (id: string, data: Partial<Unit>) => {
    const res = await fetchJson<Unit>(`/units/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    saveRecordToFirestore('units', id, res);
    return res;
  },
  deleteUnit: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/units/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('units', id);
    return res;
  },

  // Tenants
  getTenants: () => fetchJson<Tenant[]>('/tenants'),
  createTenant: async (data: Partial<Tenant>) => {
    const res = await fetchJson<Tenant>('/tenants', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('tenants', res.id, res);
    return res;
  },
  updateTenant: async (id: string, data: Partial<Tenant>) => {
    const res = await fetchJson<Tenant>(`/tenants/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    saveRecordToFirestore('tenants', id, res);
    return res;
  },
  deleteTenant: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/tenants/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('tenants', id);
    return res;
  },

  // Leases (Module 6 - UAE Ejari & Tenancy Contracts)
  getLeases: (params?: { propertyId?: string; status?: string; tenantId?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<Lease[]>(`/leases${query ? `?${query}` : ''}`);
  },
  getLease: (id: string) => fetchJson<Lease>(`/leases/${id}`),
  createLease: async (data: Partial<Lease>) => {
    const res = await fetchJson<Lease>('/leases', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('leases', res.id, res);
    return res;
  },
  updateLease: async (id: string, data: Partial<Lease>) => {
    const res = await fetchJson<Lease>(`/leases/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    saveRecordToFirestore('leases', id, res);
    return res;
  },
  terminateLease: async (id: string, data: { terminationReason: string }) => {
    const res = await fetchJson<Lease>(`/leases/${id}/terminate`, { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('leases', id, res);
    return res;
  },
  renewLease: async (id: string, data: { newEndDate: string; newAnnualRent?: number }) => {
    const res = await fetchJson<Lease>(`/leases/${id}/renew`, { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('leases', id, res);
    return res;
  },
  deleteLease: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/leases/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('leases', id);
    return res;
  },

  // Maintenance
  getTickets: (params?: { status?: string; priority?: string; category?: string; propertyId?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<MaintenanceTicket[]>(`/maintenance${query ? `?${query}` : ''}`);
  },
  getTicket: (id: string) => fetchJson<MaintenanceTicket>(`/maintenance/${id}`),
  createTicket: async (data: Partial<MaintenanceTicket>) => {
    const res = await fetchJson<MaintenanceTicket>('/maintenance', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('maintenanceTickets', res.id, res);
    return res;
  },
  updateTicket: async (id: string, data: Partial<MaintenanceTicket>) => {
    const res = await fetchJson<MaintenanceTicket>(`/maintenance/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    saveRecordToFirestore('maintenanceTickets', id, res);
    return res;
  },
  assignTicket: async (id: string, data: { technicianId?: string; technicianName?: string; vendorId?: string; vendorName?: string }) => {
    const res = await fetchJson<MaintenanceTicket>(`/maintenance/${id}/assign`, { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('maintenanceTickets', id, res);
    return res;
  },
  deleteTicket: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/maintenance/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('maintenanceTickets', id);
    return res;
  },

  // Technicians
  getTechnicians: () => fetchJson<Technician[]>('/technicians'),
  createTechnician: (data: Partial<Technician>) =>
    fetchJson<Technician>('/technicians', { method: 'POST', body: JSON.stringify(data) }),

  // Vendors
  getVendors: () => fetchJson<Vendor[]>('/vendors'),
  createVendor: (data: Partial<Vendor>) => fetchJson<Vendor>('/vendors', { method: 'POST', body: JSON.stringify(data) }),
  updateVendor: (id: string, data: Partial<Vendor>) =>
    fetchJson<Vendor>(`/vendors/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteVendor: (id: string) =>
    fetchJson<{ success: boolean; removedId: string }>(`/vendors/${id}`, { method: 'DELETE' }),

  // Finance & Expenses
  getExpenses: () => fetchJson<Expense[]>('/expenses'),
  createExpense: async (data: Partial<Expense>) => {
    const res = await fetchJson<Expense>('/expenses', { method: 'POST', body: JSON.stringify(data) });
    saveRecordToFirestore('expenses', res.id, res);
    return res;
  },
  deleteExpense: async (id: string) => {
    const res = await fetchJson<{ success: boolean; removedId: string }>(`/expenses/${id}`, { method: 'DELETE' });
    deleteRecordFromFirestore('expenses', id);
    return res;
  },

  // Invoices
  getInvoices: () => fetchJson<Invoice[]>('/invoices'),
  createInvoice: (data: Partial<Invoice>) => fetchJson<Invoice>('/invoices', { method: 'POST', body: JSON.stringify(data) }),
  payInvoice: (id: string, data: { amount: number; paymentMethod?: string; transactionRef?: string }) =>
    fetchJson<Invoice>(`/invoices/${id}/pay`, { method: 'POST', body: JSON.stringify(data) }),
  deleteInvoice: (id: string) =>
    fetchJson<{ success: boolean; removedId: string }>(`/invoices/${id}`, { method: 'DELETE' }),

  // Audit Logs
  getAuditLogs: () => fetchJson<AuditLog[]>('/audit-logs'),

  // Notifications & Emails
  getNotifications: () => fetchJson<NotificationItem[]>('/notifications'),
  markNotificationRead: (id: string) =>
    fetchJson<{ success: boolean }>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    fetchJson<{ success: boolean }>('/notifications/read-all', { method: 'POST' }),
  getEmailLogs: () => fetchJson<any[]>('/notifications/email-logs'),
  getEmailStatus: () => fetchJson<{ configured: boolean; provider: string; templatesCount: number }>('/notifications/email-status'),

  // Dashboard Aggregates
  getDashboardMetrics: () => fetchJson<DashboardMetrics>('/reports/dashboard'),

  // File Upload & Persistent Storage
  uploadFile: (fileData: { fileName: string; fileType: string; dataUrl: string; category?: string; ticketId?: string }) =>
    fetchJson<{ fileId: string; url: string; fileName: string; size: number; storagePath?: string }>('/storage/upload', {
      method: 'POST',
      body: JSON.stringify(fileData),
    }),
  getStorageFiles: () => fetchJson<any[]>('/storage/files'),
  deleteStorageFile: (fileId: string) =>
    fetchJson<{ success: boolean; removedId: string }>(`/storage/files/${fileId}`, { method: 'DELETE' }),

  // Gemini AI Endpoints
  classifyMaintenance: (data: { complaint: string; unitContext?: string; propertyContext?: string }) =>
    fetchJson<AIAnalysisResult>('/ai/classify-maintenance', { method: 'POST', body: JSON.stringify(data) }),
  summarizeTicket: (data: { title: string; description: string; history?: string }) =>
    fetchJson<{ summary: string }>('/ai/summarize-ticket', { method: 'POST', body: JSON.stringify(data) }),
  searchAssistant: (query: string) =>
    fetchJson<{ answer: string }>('/ai/search', { method: 'POST', body: JSON.stringify({ query }) }),
  generateInsights: () => fetchJson<{ insights: string }>('/ai/generate-insights', { method: 'POST' }),
};
