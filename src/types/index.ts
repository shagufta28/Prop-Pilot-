export type UserRole = 'SUPER_ADMIN' | 'PROPERTY_MANAGER' | 'TECHNICIAN' | 'TENANT' | 'VENDOR';

export interface UserProfile {
  uid: string;
  organizationId: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'invited';
  createdAt: string;
  updatedAt?: string;
  isDemoUser?: boolean;
  permissions?: string[];
  emailVerified?: boolean;
}

export interface OrganizationMember {
  userId: string;
  organizationId: string;
  role: UserRole;
  displayName: string;
  email: string;
  status: 'active' | 'suspended' | 'invited';
  createdAt: string;
  updatedAt: string;
}

export type Permission =
  | 'manage_organizations'
  | 'manage_users'
  | 'manage_properties'
  | 'manage_units'
  | 'manage_tenants'
  | 'create_tickets'
  | 'view_all_tickets'
  | 'view_assigned_tickets'
  | 'view_own_tickets'
  | 'assign_tickets'
  | 'update_ticket_status'
  | 'manage_finances'
  | 'manage_invoices'
  | 'view_audit_logs'
  | 'access_ai_assistant';

export interface Organization {
  id: string;
  name: string;
  logo?: string;
  businessEmail: string;
  phone?: string;
  country: string;
  city: string;
  timeZone: string;
  defaultCurrency: 'AED' | 'USD' | 'INR';
  vatRate: number; // e.g. 5 for UAE
  subscriptionPlan: 'Starter' | 'Professional' | 'Enterprise';
  status: 'active' | 'suspended' | 'trial';
  createdAt: string;
  updatedAt?: string;
}

export type PropertyType = 'Residential' | 'Commercial' | 'Mixed-use' | 'Office' | 'Retail' | 'Industrial';
export type PropertyStatus = 'Active' | 'Inactive' | 'Under Maintenance' | 'Archived';

export interface Property {
  id: string;
  organizationId: string;
  name: string;
  type: PropertyType;
  description: string;
  address: string;
  buildingName: string;
  area: string;
  city: string;
  country: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  floors: number;
  totalUnits: number;
  occupiedUnits?: number;
  propertyManagerId?: string;
  propertyManagerName?: string;
  status: PropertyStatus;
  coverImage?: string;
  amenities?: string[];
  createdAt: string;
  updatedAt?: string;
}

export type UnitOccupancyStatus = 'Occupied' | 'Vacant' | 'Reserved' | 'Under Maintenance';

export interface Unit {
  id: string;
  organizationId: string;
  propertyId: string;
  propertyName?: string;
  unitNumber: string;
  floor: number;
  floorNumber?: number;
  unitType: string; // e.g. "1BHK", "2BHK", "Penthouse", "Retail Space", "Office Suite"
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt: number;
  sizeSqFt?: number;
  monthlyRent: number;
  annualRent: number;
  securityDeposit?: number;
  depositAmount?: number;
  occupancyStatus: UnitOccupancyStatus;
  status?: string;
  tenantId?: string;
  tenantName?: string;
  currentLeaseId?: string;
  features?: string[];
  amenities?: string[];
  leaseStartDate?: string;
  leaseEndDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type TenantStatus = 'Active' | 'Notice' | 'Past' | 'Suspended';

export interface Tenant {
  id: string;
  organizationId: string;
  userId?: string;
  fullName: string;
  name?: string;
  email: string;
  phone: string;
  avatar?: string;
  assignedPropertyId: string;
  propertyName?: string;
  assignedUnitId: string;
  unitNumber?: string;
  leaseStartDate: string;
  leaseEndDate: string;
  monthlyRent: number;
  securityDeposit: number;
  status: TenantStatus;
  emergencyContact?: string;
  documentsCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export type LeaseStatus = 'Draft' | 'Active' | 'Expiring' | 'Expired' | 'Terminated' | 'Renewed';

export interface Lease {
  id: string;
  leaseNumber: string;
  organizationId: string;
  propertyId: string;
  propertyName?: string;
  unitId: string;
  unitNumber?: string;
  tenantId: string;
  tenantName?: string;
  tenantEmail?: string;
  startDate: string;
  endDate: string;
  annualRent: number;
  monthlyRent: number;
  securityDeposit: number;
  paymentFrequency: 'Annual' | 'Bi-annual' | 'Quarterly' | 'Monthly';
  chequesCount: number;
  ejariNumber?: string;
  status: LeaseStatus;
  termsAndConditions?: string;
  notes?: string;
  renewalNoticeDays?: number;
  createdAt: string;
  updatedAt?: string;
  terminatedAt?: string;
  terminationReason?: string;
}

export type TicketCategory =
  | 'Plumbing'
  | 'Electrical'
  | 'HVAC'
  | 'Carpentry'
  | 'Painting'
  | 'Cleaning'
  | 'Pest Control'
  | 'Appliance Repair'
  | 'Structural'
  | 'General'
  | 'Other';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TicketStatus =
  | 'New'
  | 'Assigned'
  | 'In Progress'
  | 'On Hold'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';

export interface AIAnalysisResult {
  category: TicketCategory;
  priority: TicketPriority;
  summary: string;
  reasoning: string;
  suggestedSkills: string[];
  recommendedActions: string[];
  requiresHumanReview: boolean;
}

export interface MaintenanceTicket {
  id: string;
  organizationId: string;
  propertyId: string;
  propertyName?: string;
  unitId?: string;
  unitNumber?: string;
  tenantId?: string;
  tenantName?: string;
  tenantEmail?: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  assignedVendorId?: string;
  assignedVendorName?: string;
  dueDate?: string;
  slaDeadline?: string;
  isOverdue?: boolean;
  internalNotes?: string;
  attachments?: string[];
  aiAnalysis?: AIAnalysisResult;
  slaDueHours?: number;
  createdBy: string;
  createdByName?: string;
  createdByEmail?: string;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  organizationId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  isInternal: boolean;
  attachments?: string[];
  createdAt: string;
}

export interface TicketHistory {
  id: string;
  ticketId: string;
  organizationId: string;
  actorId: string;
  actorName: string;
  action: string;
  fromStatus?: TicketStatus;
  toStatus?: TicketStatus;
  note?: string;
  timestamp: string;
}

export interface Technician {
  id: string;
  organizationId: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  skills: string[];
  availability: 'Available' | 'Busy' | 'On Leave';
  assignedPropertyId?: string;
  assignedPropertyName?: string;
  employmentStatus: 'Full-time' | 'Contractor' | 'On-demand';
  avatar?: string;
  activeJobsCount: number;
  completedJobsCount: number;
  rating?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Vendor {
  id: string;
  organizationId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  serviceCategories: string[];
  address: string;
  licenseNumber?: string;
  tradeLicense?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive' | 'Preferred';
  rating: number;
  notes?: string;
  completedJobsCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Expense {
  id: string;
  organizationId: string;
  propertyId: string;
  propertyName?: string;
  ticketId?: string;
  vendorId?: string;
  vendorName?: string;
  category: string;
  description: string;
  amount: number;
  currency: 'AED' | 'USD' | 'INR';
  taxAmount: number;
  totalAmount?: number;
  invoiceReference?: string;
  expenseDate: string;
  date?: string;
  paymentStatus: 'Pending' | 'Paid' | 'Cancelled';
  status?: string;
  approvedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type InvoiceStatus = 'Draft' | 'Sent' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Pending';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  organizationId: string;
  tenantId?: string;
  customerName: string;
  customerEmail: string;
  propertyId?: string;
  propertyName?: string;
  unitId?: string;
  unitNumber?: string;
  invoiceDate?: string;
  issueDate?: string;
  dueDate: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number; // e.g. 5%
  taxAmount: number;
  discountAmount?: number;
  totalAmount: number;
  paidAmount?: number;
  balanceDue?: number;
  paidDate?: string;
  paymentMethod?: string;
  transactionRef?: string;
  currency: 'AED' | 'USD' | 'INR';
  paymentStatus: InvoiceStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  organizationId: string;
  recipientUserId: string;
  title: string;
  message: string;
  type: 'ticket' | 'assignment' | 'invoice' | 'system' | 'sla';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  timestamp: string;
}

export interface DashboardMetrics {
  totalProperties: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits?: number;
  occupancyRate: number;
  activeTenants?: number;
  openMaintenanceRequests?: number;
  overdueRequests?: number;
  monthlyMaintenanceExpenses?: number;
  totalRevenue?: number;
  pendingRevenue?: number;
  totalExpenses?: number;
  netOperatingIncome?: number;
  openTickets?: number;
  activeLeasesCount?: number;
  currency: string;
  averageResolutionTimeHours?: number;
  ticketsByStatus?: { status: TicketStatus; count: number }[];
  ticketsByCategory?: { category: string; count: number }[];
  ticketsByPriority?: { priority: TicketPriority; count: number }[];
  monthlyExpenses?: { month: string; amount: number; maintenance: number; vendor: number }[];
  recentActivity?: AuditLog[];
}
