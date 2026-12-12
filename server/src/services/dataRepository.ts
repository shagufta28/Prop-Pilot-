import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  Organization,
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
  UserProfile,
} from '../../../src/types';
import {
  DEMO_ORG_ID,
  DEMO_ORGANIZATION,
  DEMO_PROPERTIES,
  DEMO_UNITS,
  DEMO_TENANTS,
  DEMO_TECHNICIANS,
  DEMO_VENDORS,
  DEMO_TICKETS,
  DEMO_EXPENSES,
  DEMO_INVOICES,
  DEMO_AUDIT_LOGS,
  DEMO_NOTIFICATIONS,
} from '../../../src/lib/demoData';
import {
  SECONDARY_ORG_ID,
  SECONDARY_ORG,
  SECONDARY_PROPERTIES,
} from '../constants/secondaryOrg';
import { getAdminFirestore, isFirebaseAdminReady } from '../lib/firebaseAdmin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.resolve(__dirname, '../../../data/db');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function cleanRecord(data: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
        cleaned[k] = cleanRecord(v);
      } else {
        cleaned[k] = v;
      }
    }
  }
  return cleaned;
}

// Initial demo leases
const INITIAL_DEMO_LEASES: Lease[] = [
  {
    id: 'lease-bc-4201',
    leaseNumber: 'LS-2026-001',
    organizationId: DEMO_ORG_ID,
    propertyId: 'prop-burj-crown',
    propertyName: 'Burj Crown Residence',
    unitId: 'unit-bc-4201',
    unitNumber: 'Penthouse 4201',
    tenantId: 'tenant-mv-01',
    tenantName: 'Marcus Vance',
    tenantEmail: 'tenant@proppilot.ae',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    annualRent: 456000,
    monthlyRent: 38000,
    securityDeposit: 38000,
    paymentFrequency: 'Quarterly',
    chequesCount: 4,
    ejariNumber: 'EJ-2026-DXB-984210',
    status: 'Active',
    termsAndConditions: 'Standard Dubai Land Department Unified Tenancy Contract with VIP Penthouse maintenance rider.',
    renewalNoticeDays: 90,
    createdAt: '2026-01-01T08:00:00Z',
  },
  {
    id: 'lease-bc-1402',
    leaseNumber: 'LS-2026-002',
    organizationId: DEMO_ORG_ID,
    propertyId: 'prop-burj-crown',
    propertyName: 'Burj Crown Residence',
    unitId: 'unit-bc-1402',
    unitNumber: 'Unit 1402',
    tenantId: 'tenant-ak-02',
    tenantName: 'Amira Khalid',
    tenantEmail: 'amira.khalid@dubaimedia.ae',
    startDate: '2026-03-15',
    endDate: '2027-03-14',
    annualRent: 198000,
    monthlyRent: 16500,
    securityDeposit: 16500,
    paymentFrequency: 'Quarterly',
    chequesCount: 4,
    ejariNumber: 'EJ-2026-DXB-442819',
    status: 'Active',
    termsAndConditions: 'Standard DLD residential tenancy agreement with DEWA tenant transfer.',
    renewalNoticeDays: 90,
    createdAt: '2026-03-15T09:00:00Z',
  },
  {
    id: 'lease-mg-2404',
    leaseNumber: 'LS-2026-003',
    organizationId: DEMO_ORG_ID,
    propertyId: 'prop-marina-gate',
    propertyName: 'Marina Gate Tower One',
    unitId: 'unit-mg-2404',
    unitNumber: 'Suite 2404',
    tenantId: 'tenant-js-03',
    tenantName: 'Jean-Luc Sorel',
    tenantEmail: 'jl.sorel@shipping-intl.com',
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    annualRent: 288000,
    monthlyRent: 24000,
    securityDeposit: 24000,
    paymentFrequency: 'Bi-annual',
    chequesCount: 2,
    ejariNumber: 'EJ-2026-DXB-771922',
    status: 'Active',
    termsAndConditions: 'Marina Gate luxury residential tenancy agreement.',
    renewalNoticeDays: 90,
    createdAt: '2026-02-01T10:00:00Z',
  },
];

export interface QueryPaginationFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  propertyId?: string;
  unitId?: string;
  tenantId?: string;
  category?: string;
}

class DataRepository {
  private organizations: Organization[] = [];
  private properties: Property[] = [];
  private units: Unit[] = [];
  private tenants: Tenant[] = [];
  private leases: Lease[] = [];
  private technicians: Technician[] = [];
  private vendors: Vendor[] = [];
  private tickets: MaintenanceTicket[] = [];
  private expenses: Expense[] = [];
  private invoices: Invoice[] = [];
  private auditLogs: AuditLog[] = [];
  private notifications: NotificationItem[] = [];
  private initialized = false;

  constructor() {
    this.init();
  }

  public init() {
    if (this.initialized) return;
    ensureDir(DB_DIR);

    this.organizations = this.loadOrSeed('organizations.json', [DEMO_ORGANIZATION, SECONDARY_ORG]);
    this.properties = this.loadOrSeed('properties.json', [...DEMO_PROPERTIES, ...SECONDARY_PROPERTIES]);
    this.units = this.loadOrSeed('units.json', [...DEMO_UNITS]);
    this.tenants = this.loadOrSeed('tenants.json', [...DEMO_TENANTS]);
    this.leases = this.loadOrSeed('leases.json', INITIAL_DEMO_LEASES);
    this.technicians = this.loadOrSeed('technicians.json', [...DEMO_TECHNICIANS]);
    this.vendors = this.loadOrSeed('vendors.json', [...DEMO_VENDORS]);
    this.tickets = this.loadOrSeed('tickets.json', [...DEMO_TICKETS]);
    this.expenses = this.loadOrSeed('expenses.json', [...DEMO_EXPENSES]);
    this.invoices = this.loadOrSeed('invoices.json', [...DEMO_INVOICES]);
    this.auditLogs = this.loadOrSeed('audit_logs.json', [...DEMO_AUDIT_LOGS]);
    this.notifications = this.loadOrSeed('notifications.json', [...DEMO_NOTIFICATIONS]);

    this.initialized = true;
    console.log('[DataRepository] Database initialized & synced with persistent storage.');
  }

  private loadOrSeed<T>(filename: string, seedData: T[]): T[] {
    const filePath = path.join(DB_DIR, filename);
    if (fs.existsSync(filePath)) {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.warn(`[DataRepository] Failed to read ${filename}, reseeding:`, e);
      }
    }
    this.persist(filePath, seedData);
    return seedData;
  }

  private persist<T>(filePath: string, data: T[]) {
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error(`[DataRepository] Error writing ${filePath}:`, err);
    }
  }

  private saveCollection(name: string) {
    const filePath = path.join(DB_DIR, `${name}.json`);
    switch (name) {
      case 'organizations':
        this.persist(filePath, this.organizations);
        break;
      case 'properties':
        this.persist(filePath, this.properties);
        break;
      case 'units':
        this.persist(filePath, this.units);
        break;
      case 'tenants':
        this.persist(filePath, this.tenants);
        break;
      case 'leases':
        this.persist(filePath, this.leases);
        break;
      case 'technicians':
        this.persist(filePath, this.technicians);
        break;
      case 'vendors':
        this.persist(filePath, this.vendors);
        break;
      case 'tickets':
        this.persist(filePath, this.tickets);
        break;
      case 'expenses':
        this.persist(filePath, this.expenses);
        break;
      case 'invoices':
        this.persist(filePath, this.invoices);
        break;
      case 'audit_logs':
        this.persist(filePath, this.auditLogs);
        break;
      case 'notifications':
        this.persist(filePath, this.notifications);
        break;
    }
  }

  /**
   * Authoritative Firestore Write with Error Escalation
   */
  private async persistToFirestore(collectionName: string, id: string, data: Record<string, any>): Promise<void> {
    if (isFirebaseAdminReady()) {
      try {
        const db = getAdminFirestore();
        await db.collection(collectionName).doc(id).set(cleanRecord(data), { merge: true });
      } catch (err: any) {
        if (process.env.NODE_ENV === 'production' && process.env.ENABLE_LOCAL_STORAGE !== 'true') {
          throw new Error(`FIRESTORE_WRITE_ERROR (${collectionName}/${id}): ${err.message}`);
        }
      }
    }
  }

  private async deleteFromFirestore(collectionName: string, id: string): Promise<void> {
    if (isFirebaseAdminReady()) {
      try {
        const db = getAdminFirestore();
        await db.collection(collectionName).doc(id).delete();
      } catch (err: any) {
        if (process.env.NODE_ENV === 'production' && process.env.ENABLE_LOCAL_STORAGE !== 'true') {
          throw new Error(`FIRESTORE_DELETE_ERROR (${collectionName}/${id}): ${err.message}`);
        }
      }
    }
  }

  // ==========================================
  // AUDIT LOGGING (Task 7 & Module 15)
  // Immutable Append-Only Audit Trail
  // ==========================================
  public async recordAudit(
    orgId: string,
    userId: string,
    userName: string,
    action: string,
    resourceType: string,
    resourceId: string,
    details: string
  ): Promise<AuditLog> {
    const log: AuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      organizationId: orgId,
      userId,
      userName,
      action,
      resourceType,
      resourceId,
      details,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(log);
    this.saveCollection('audit_logs');
    await this.persistToFirestore('auditLogs', log.id, log);
    return log;
  }

  public async getAuditLogs(orgId: string, limit = 100): Promise<AuditLog[]> {
    return this.auditLogs.filter(a => a.organizationId === orgId).slice(0, limit);
  }

  // ==========================================
  // ORGANIZATIONS (Module 2)
  // ==========================================
  public async getOrganizations(): Promise<Organization[]> {
    return this.organizations;
  }

  public async getOrganization(id: string): Promise<Organization | undefined> {
    return this.organizations.find(o => o.id === id);
  }

  public async updateOrganization(id: string, data: Partial<Organization>, user: UserProfile): Promise<Organization> {
    const idx = this.organizations.findIndex(o => o.id === id);
    if (idx === -1) throw new Error('Organization not found');
    this.organizations[idx] = {
      ...this.organizations[idx],
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('organizations');
    await this.recordAudit(id, user.uid, user.fullName, 'ORG_UPDATED', 'Organization', id, `Updated organization profile.`);
    await this.persistToFirestore('organizations', id, this.organizations[idx]);
    return this.organizations[idx];
  }

  // ==========================================
  // PROPERTIES (Module 3)
  // ==========================================
  public async getProperties(orgId: string, filters?: QueryPaginationFilters): Promise<Property[]> {
    let list = this.properties.filter(p => p.organizationId === orgId);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.area.toLowerCase().includes(q));
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter(p => p.status.toLowerCase() === filters.status!.toLowerCase());
    }
    if (filters?.page && filters?.limit) {
      const page = Number(filters.page);
      const limit = Number(filters.limit);
      const start = (page - 1) * limit;
      list = list.slice(start, start + limit);
    } else if (filters?.limit) {
      list = list.slice(0, Number(filters.limit));
    }
    return list;
  }

  public async getProperty(orgId: string, id: string): Promise<Property | undefined> {
    return this.properties.find(p => p.id === id && p.organizationId === orgId);
  }

  public async createProperty(orgId: string, data: Partial<Property>, user: UserProfile): Promise<Property> {
    const newProp: Property = {
      id: `prop-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      name: data.name || 'New UAE Property Asset',
      type: data.type || 'Residential',
      description: data.description || '',
      address: data.address || 'Dubai, United Arab Emirates',
      buildingName: data.buildingName || data.name || '',
      area: data.area || 'Downtown Dubai',
      city: data.city || 'Dubai',
      country: 'United Arab Emirates',
      floors: Number(data.floors) || 1,
      totalUnits: Number(data.totalUnits) || 0,
      occupiedUnits: 0,
      status: 'Active',
      coverImage: data.coverImage || 'https://images.unsplash.com/photo-1542314831-c6a4d2729a61?auto=format&fit=crop&w=800&q=80',
      amenities: data.amenities || ['24/7 Security', 'Elevators', 'Covered Parking'],
      createdAt: new Date().toISOString(),
    };
    this.properties.unshift(newProp);
    this.saveCollection('properties');
    await this.recordAudit(orgId, user.uid, user.fullName, 'PROPERTY_CREATED', 'Property', newProp.id, `Created property "${newProp.name}"`);
    await this.persistToFirestore('properties', newProp.id, newProp);
    return newProp;
  }

  public async updateProperty(orgId: string, id: string, data: Partial<Property>, user: UserProfile): Promise<Property> {
    const idx = this.properties.findIndex(p => p.id === id && p.organizationId === orgId);
    if (idx === -1) throw new Error('Property not found');
    this.properties[idx] = {
      ...this.properties[idx],
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('properties');
    await this.recordAudit(orgId, user.uid, user.fullName, 'PROPERTY_UPDATED', 'Property', id, `Updated property "${this.properties[idx].name}"`);
    await this.persistToFirestore('properties', id, this.properties[idx]);
    return this.properties[idx];
  }

  public async deleteProperty(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.properties.findIndex(p => p.id === id && p.organizationId === orgId);
    if (idx === -1) throw new Error('Property not found');
    const removed = this.properties.splice(idx, 1)[0];
    this.saveCollection('properties');
    await this.recordAudit(orgId, user.uid, user.fullName, 'PROPERTY_DELETED', 'Property', id, `Deleted property "${removed.name}"`);
    await this.deleteFromFirestore('properties', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // UNITS & INVENTORY (Module 4)
  // ==========================================
  public async getUnits(orgId: string, filters?: QueryPaginationFilters): Promise<Unit[]> {
    let list = this.units.filter(u => u.organizationId === orgId);
    if (filters?.propertyId && filters.propertyId !== 'all') {
      list = list.filter(u => u.propertyId === filters.propertyId);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter(u => u.occupancyStatus.toLowerCase() === filters.status!.toLowerCase());
    }
    if (filters?.page && filters?.limit) {
      const page = Number(filters.page);
      const limit = Number(filters.limit);
      const start = (page - 1) * limit;
      list = list.slice(start, start + limit);
    } else if (filters?.limit) {
      list = list.slice(0, Number(filters.limit));
    }
    return list;
  }

  public async getUnit(orgId: string, id: string): Promise<Unit | undefined> {
    return this.units.find(u => u.id === id && u.organizationId === orgId);
  }

  public async createUnit(orgId: string, data: Partial<Unit>, user: UserProfile): Promise<Unit> {
    const monthlyRent = Number(data.monthlyRent) || 12000;
    const annualRent = Number(data.annualRent) || monthlyRent * 12;
    const floor = Number(data.floor) || Number(data.floorNumber) || 1;
    const areaSqFt = Number(data.areaSqFt) || Number(data.sizeSqFt) || 1200;
    const newUnit: Unit = {
      id: `unit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      propertyId: data.propertyId || (this.properties.find(p => p.organizationId === orgId)?.id || 'prop-default'),
      unitNumber: data.unitNumber || 'Suite 101',
      unitType: data.unitType || '2BHK',
      floor,
      floorNumber: floor,
      areaSqFt,
      sizeSqFt: areaSqFt,
      monthlyRent,
      annualRent,
      securityDeposit: Number(data.securityDeposit) || monthlyRent,
      occupancyStatus: data.occupancyStatus || 'Vacant',
      tenantId: data.tenantId,
      tenantName: data.tenantName,
      createdAt: new Date().toISOString(),
    };
    this.units.unshift(newUnit);
    this.saveCollection('units');
    await this.recordAudit(orgId, user.uid, user.fullName, 'UNIT_CREATED', 'Unit', newUnit.id, `Created unit "${newUnit.unitNumber}"`);
    await this.persistToFirestore('units', newUnit.id, newUnit);
    return newUnit;
  }

  public async updateUnit(orgId: string, id: string, data: Partial<Unit>, user: UserProfile): Promise<Unit> {
    const idx = this.units.findIndex(u => u.id === id && u.organizationId === orgId);
    if (idx === -1) throw new Error('Unit not found');
    this.units[idx] = {
      ...this.units[idx],
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('units');
    await this.recordAudit(orgId, user.uid, user.fullName, 'UNIT_UPDATED', 'Unit', id, `Updated unit "${this.units[idx].unitNumber}"`);
    await this.persistToFirestore('units', id, this.units[idx]);
    return this.units[idx];
  }

  public async deleteUnit(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.units.findIndex(u => u.id === id && u.organizationId === orgId);
    if (idx === -1) throw new Error('Unit not found');
    const removed = this.units.splice(idx, 1)[0];
    this.saveCollection('units');
    await this.recordAudit(orgId, user.uid, user.fullName, 'UNIT_DELETED', 'Unit', id, `Deleted unit "${removed.unitNumber}"`);
    await this.deleteFromFirestore('units', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // TENANTS (Module 5)
  // ==========================================
  public async getTenants(orgId: string): Promise<Tenant[]> {
    return this.tenants.filter(t => t.organizationId === orgId);
  }

  public async getTenant(orgId: string, id: string): Promise<Tenant | undefined> {
    return this.tenants.find(t => t.id === id && t.organizationId === orgId);
  }

  public async createTenant(orgId: string, data: Partial<Tenant>, user: UserProfile): Promise<Tenant> {
    const assignedPropertyId = data.assignedPropertyId || (this.properties.find(p => p.organizationId === orgId)?.id || 'prop-default');
    const assignedUnitId = data.assignedUnitId || 'unit-default';
    const newTenant: Tenant = {
      id: `tenant-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      fullName: data.fullName || data.name || 'Resident',
      email: data.email || 'resident@proppilot.ae',
      phone: data.phone || '+971 50 123 4567',
      assignedPropertyId,
      assignedUnitId,
      unitNumber: data.unitNumber || '',
      monthlyRent: Number(data.monthlyRent) || 12000,
      securityDeposit: Number(data.securityDeposit) || 12000,
      leaseStartDate: data.leaseStartDate || '2026-01-01',
      leaseEndDate: data.leaseEndDate || '2026-12-31',
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    this.tenants.unshift(newTenant);
    this.saveCollection('tenants');

    // Automatically bind active lease if unit is assigned
    if (newTenant.assignedUnitId) {
      await this.createLease(orgId, {
        propertyId: newTenant.assignedPropertyId,
        unitId: newTenant.assignedUnitId,
        unitNumber: newTenant.unitNumber,
        tenantId: newTenant.id,
        tenantName: newTenant.fullName,
        tenantEmail: newTenant.email,
        startDate: newTenant.leaseStartDate,
        endDate: newTenant.leaseEndDate,
        annualRent: newTenant.monthlyRent * 12,
        monthlyRent: newTenant.monthlyRent,
        securityDeposit: newTenant.securityDeposit,
        status: 'Active',
      }, user, false);
    }

    await this.recordAudit(orgId, user.uid, user.fullName, 'TENANT_CREATED', 'Tenant', newTenant.id, `Created tenant "${newTenant.fullName}"`);
    await this.persistToFirestore('tenants', newTenant.id, newTenant);
    return newTenant;
  }

  public async updateTenant(orgId: string, id: string, data: Partial<Tenant>, user: UserProfile): Promise<Tenant> {
    const idx = this.tenants.findIndex(t => t.id === id && t.organizationId === orgId);
    if (idx === -1) throw new Error('Tenant not found');
    this.tenants[idx] = {
      ...this.tenants[idx],
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('tenants');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TENANT_UPDATED', 'Tenant', id, `Updated tenant "${this.tenants[idx].fullName}"`);
    await this.persistToFirestore('tenants', id, this.tenants[idx]);
    return this.tenants[idx];
  }

  public async deleteTenant(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.tenants.findIndex(t => t.id === id && t.organizationId === orgId);
    if (idx === -1) throw new Error('Tenant not found');
    const removed = this.tenants.splice(idx, 1)[0];
    this.saveCollection('tenants');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TENANT_DELETED', 'Tenant', id, `Deleted tenant "${removed.fullName}"`);
    await this.deleteFromFirestore('tenants', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // LEASE MANAGEMENT (Module 6)
  // Double-lease prevention, Rent Schedule, Ejari, Terminate, Renew
  // ==========================================
  public async getLeases(orgId: string, filters?: QueryPaginationFilters): Promise<Lease[]> {
    let list = this.leases.filter(l => l.organizationId === orgId);
    if (filters?.propertyId && filters.propertyId !== 'all') {
      list = list.filter(l => l.propertyId === filters.propertyId);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter(l => l.status.toLowerCase() === filters.status!.toLowerCase());
    }
    if (filters?.tenantId && filters.tenantId !== 'all') {
      list = list.filter(l => l.tenantId === filters.tenantId);
    }
    if (filters?.unitId && filters.unitId !== 'all') {
      list = list.filter(l => l.unitId === filters.unitId);
    }
    return list;
  }

  public async getLease(orgId: string, id: string): Promise<Lease | undefined> {
    return this.leases.find(l => l.id === id && l.organizationId === orgId);
  }

  public async createLease(orgId: string, data: Partial<Lease>, user: UserProfile, syncTenant = true): Promise<Lease> {
    const unitId = data.unitId;
    if (!unitId) throw new Error('A valid unit must be specified to create a lease contract.');

    // Date Validation
    if (data.startDate && data.endDate) {
      if (new Date(data.endDate) <= new Date(data.startDate)) {
        throw new Error('VALIDATION_ERROR: Lease end date must be strictly after lease start date.');
      }
    }

    // Double-Leasing Invariant Check
    if (data.status === 'Active') {
      const activeOverlap = this.leases.find(
        l => l.organizationId === orgId && l.unitId === unitId && l.status === 'Active'
      );
      if (activeOverlap) {
        throw new Error(
          `Conflict: Unit '${activeOverlap.unitNumber || unitId}' is already actively leased under contract #${activeOverlap.leaseNumber} to ${activeOverlap.tenantName}. Double-leasing is prevented.`
        );
      }
    }

    const targetUnit = this.units.find(u => u.id === unitId && u.organizationId === orgId);
    const targetProperty = targetUnit ? this.properties.find(p => p.id === targetUnit.propertyId) : undefined;
    const propertyId = data.propertyId || targetUnit?.propertyId || 'prop-default';
    const propertyName = data.propertyName || targetProperty?.name || targetUnit?.unitNumber || 'UAE Property Asset';
    const annualRent = Number(data.annualRent) || (targetUnit ? targetUnit.annualRent : 120000);
    const monthlyRent = Number(data.monthlyRent) || Math.round(annualRent / 12);

    const leaseSeq = String(this.leases.filter(l => l.organizationId === orgId).length + 1).padStart(3, '0');
    const newLease: Lease = {
      id: `lease-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      leaseNumber: `LS-${new Date().getFullYear()}-${leaseSeq}`,
      organizationId: orgId,
      propertyId,
      propertyName,
      unitId,
      unitNumber: data.unitNumber || targetUnit?.unitNumber || 'Unit',
      tenantId: data.tenantId || 'tenant-unassigned',
      tenantName: data.tenantName || 'Authorized Resident',
      tenantEmail: data.tenantEmail || 'resident@proppilot.ae',
      startDate: data.startDate || new Date().toISOString().split('T')[0],
      endDate: data.endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      annualRent,
      monthlyRent,
      securityDeposit: Number(data.securityDeposit) || monthlyRent,
      paymentFrequency: data.paymentFrequency || 'Quarterly',
      chequesCount: Number(data.chequesCount) || 4,
      ejariNumber: data.ejariNumber || `EJ-${new Date().getFullYear()}-DXB-${Math.floor(100000 + Math.random() * 900000)}`,
      status: data.status || 'Active',
      termsAndConditions: data.termsAndConditions || 'Standard unified Dubai Land Department (RERA) lease agreement.',
      renewalNoticeDays: Number(data.renewalNoticeDays) || 90,
      createdAt: new Date().toISOString(),
    };

    this.leases.unshift(newLease);
    this.saveCollection('leases');

    // Atomically synchronize unit occupancy
    if (newLease.status === 'Active' && targetUnit) {
      targetUnit.occupancyStatus = 'Occupied';
      targetUnit.tenantId = newLease.tenantId;
      targetUnit.tenantName = newLease.tenantName;
      this.saveCollection('units');
      await this.persistToFirestore('units', targetUnit.id, targetUnit);
    }

    await this.recordAudit(
      orgId,
      user.uid,
      user.fullName,
      'LEASE_CREATED',
      'Lease',
      newLease.id,
      `Created lease ${newLease.leaseNumber} for ${newLease.tenantName} (${newLease.unitNumber})`
    );
    await this.persistToFirestore('leases', newLease.id, newLease);
    return newLease;
  }

  public async renewLease(orgId: string, id: string, newEndDate: string, newAnnualRent: number | undefined, user: UserProfile): Promise<Lease> {
    const idx = this.leases.findIndex(l => l.id === id && l.organizationId === orgId);
    if (idx === -1) throw new Error('Lease contract not found');
    const old = this.leases[idx];

    this.leases[idx] = {
      ...old,
      endDate: newEndDate,
      annualRent: newAnnualRent || old.annualRent,
      monthlyRent: newAnnualRent ? Math.round(newAnnualRent / 12) : old.monthlyRent,
      status: 'Active',
      updatedAt: new Date().toISOString(),
    };

    this.saveCollection('leases');
    await this.recordAudit(
      orgId,
      user.uid,
      user.fullName,
      'LEASE_RENEWED',
      'Lease',
      id,
      `Renewed lease ${old.leaseNumber} until ${newEndDate} at ${this.leases[idx].annualRent} AED/year`
    );
    await this.persistToFirestore('leases', id, this.leases[idx]);
    return this.leases[idx];
  }

  public async updateLease(orgId: string, id: string, data: Partial<Lease>, user: UserProfile): Promise<Lease> {
    const idx = this.leases.findIndex(l => l.id === id && l.organizationId === orgId);
    if (idx === -1) throw new Error('Lease contract not found');
    const old = this.leases[idx];

    this.leases[idx] = {
      ...old,
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };

    this.saveCollection('leases');
    await this.recordAudit(
      orgId,
      user.uid,
      user.fullName,
      'LEASE_UPDATED',
      'Lease',
      id,
      `Updated lease agreement ${old.leaseNumber}`
    );
    await this.persistToFirestore('leases', id, this.leases[idx]);
    return this.leases[idx];
  }

  public async terminateLease(orgId: string, id: string, reason: string | undefined, user: UserProfile): Promise<Lease> {
    const idx = this.leases.findIndex(l => l.id === id && l.organizationId === orgId);
    if (idx === -1) throw new Error('Lease contract not found');
    const old = this.leases[idx];

    this.leases[idx] = {
      ...old,
      status: 'Terminated',
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('leases');

    // Atomically revert unit status to Vacant
    const unit = this.units.find(u => u.id === old.unitId && u.organizationId === orgId);
    if (unit) {
      unit.occupancyStatus = 'Vacant';
      delete unit.tenantId;
      delete unit.tenantName;
      this.saveCollection('units');
      await this.persistToFirestore('units', unit.id, unit);
    }

    await this.recordAudit(
      orgId,
      user.uid,
      user.fullName,
      'LEASE_TERMINATED',
      'Lease',
      id,
      `Terminated lease ${old.leaseNumber} (${reason || 'Mutual release'}). Unit ${old.unitNumber} reverted to Vacant.`
    );
    await this.persistToFirestore('leases', id, this.leases[idx]);
    return this.leases[idx];
  }

  public async deleteLease(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.leases.findIndex(l => l.id === id && l.organizationId === orgId);
    if (idx === -1) throw new Error('Lease contract not found');
    const removed = this.leases.splice(idx, 1)[0];
    this.saveCollection('leases');
    await this.recordAudit(orgId, user.uid, user.fullName, 'LEASE_DELETED', 'Lease', id, `Deleted lease record ${removed.leaseNumber}`);
    await this.deleteFromFirestore('leases', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // MAINTENANCE & WORK ORDERS (Module 7 & 8)
  // ==========================================
  public async getTickets(orgId: string, filters?: QueryPaginationFilters): Promise<MaintenanceTicket[]> {
    let list = this.tickets.filter(t => t.organizationId === orgId);
    if (filters?.status && filters.status !== 'all') {
      list = list.filter(t => t.status.toLowerCase() === filters.status!.toLowerCase());
    }
    if (filters?.category && filters.category !== 'all') {
      list = list.filter(t => t.category.toLowerCase() === filters.category!.toLowerCase());
    }
    return list;
  }

  public async getTicket(orgId: string, id: string): Promise<MaintenanceTicket | undefined> {
    return this.tickets.find(t => t.id === id && t.organizationId === orgId);
  }

  public async createTicket(orgId: string, data: Partial<MaintenanceTicket>, user: UserProfile): Promise<MaintenanceTicket> {
    const ticketSeq = String(1000 + this.tickets.filter(t => t.organizationId === orgId).length + 1);
    const newTicket: MaintenanceTicket = {
      id: `TKT-${ticketSeq}`,
      organizationId: orgId,
      propertyId: data.propertyId || (this.properties.find(p => p.organizationId === orgId)?.id || 'prop-default'),
      propertyName: data.propertyName || 'Property Asset',
      unitId: data.unitId,
      unitNumber: data.unitNumber || 'General Facility',
      title: data.title || 'Maintenance Request',
      description: data.description || '',
      category: data.category || 'General',
      priority: data.priority || 'Medium',
      status: 'New',
      slaDueHours: data.priority === 'Critical' ? 4 : data.priority === 'High' ? 24 : 48,
      assignedTechnicianId: data.assignedTechnicianId,
      assignedTechnicianName: data.assignedTechnicianName,
      aiAnalysis: data.aiAnalysis,
      createdBy: user.fullName,
      createdByEmail: user.email,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.tickets.unshift(newTicket);
    this.saveCollection('tickets');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TICKET_CREATED', 'Ticket', newTicket.id, `Created work order "${newTicket.title}" (${newTicket.priority})`);
    await this.persistToFirestore('maintenanceTickets', newTicket.id, newTicket);
    return newTicket;
  }

  public async updateTicket(orgId: string, id: string, data: Partial<MaintenanceTicket>, user: UserProfile): Promise<MaintenanceTicket> {
    const idx = this.tickets.findIndex(t => t.id === id && t.organizationId === orgId);
    if (idx === -1) throw new Error('Ticket not found');
    this.tickets[idx] = {
      ...this.tickets[idx],
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('tickets');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TICKET_UPDATED', 'Ticket', id, `Updated ticket status to "${this.tickets[idx].status}"`);
    await this.persistToFirestore('maintenanceTickets', id, this.tickets[idx]);
    return this.tickets[idx];
  }

  public async assignTicket(orgId: string, id: string, data: { technicianId?: string; technicianName?: string }, user: UserProfile): Promise<MaintenanceTicket> {
    const idx = this.tickets.findIndex(t => t.id === id && t.organizationId === orgId);
    if (idx === -1) throw new Error('Ticket not found');
    this.tickets[idx] = {
      ...this.tickets[idx],
      assignedTechnicianId: data.technicianId,
      assignedTechnicianName: data.technicianName,
      status: 'Assigned',
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('tickets');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TICKET_ASSIGNED', 'Ticket', id, `Assigned ticket to ${data.technicianName}`);
    await this.persistToFirestore('maintenanceTickets', id, this.tickets[idx]);
    return this.tickets[idx];
  }

  public async deleteTicket(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.tickets.findIndex(t => t.id === id && t.organizationId === orgId);
    if (idx === -1) throw new Error('Ticket not found');
    const removed = this.tickets.splice(idx, 1)[0];
    this.saveCollection('tickets');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TICKET_DELETED', 'Ticket', id, `Deleted ticket "${removed.title}"`);
    await this.deleteFromFirestore('maintenanceTickets', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // TECHNICIANS (Module 9)
  // ==========================================
  public async getTechnicians(orgId: string): Promise<Technician[]> {
    return this.technicians.filter(t => t.organizationId === orgId);
  }

  public async createTechnician(orgId: string, data: Partial<Technician>, user: UserProfile): Promise<Technician> {
    const newTech: Technician = {
      id: `tech-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      fullName: data.fullName || 'Service Technician',
      email: data.email || 'tech@proppilot.ae',
      phone: data.phone || '+971 55 000 1122',
      skills: data.skills || ['HVAC', 'General Maintenance'],
      availability: 'Available',
      employmentStatus: 'Full-time',
      activeJobsCount: 0,
      completedJobsCount: 0,
      rating: 5.0,
      createdAt: new Date().toISOString(),
    };
    this.technicians.unshift(newTech);
    this.saveCollection('technicians');
    await this.recordAudit(orgId, user.uid, user.fullName, 'TECH_CREATED', 'Technician', newTech.id, `Created technician "${newTech.fullName}"`);
    await this.persistToFirestore('technicians', newTech.id, newTech);
    return newTech;
  }

  // ==========================================
  // VENDORS (Module 10)
  // ==========================================
  public async getVendors(orgId: string): Promise<Vendor[]> {
    return this.vendors.filter(v => v.organizationId === orgId);
  }

  public async createVendor(orgId: string, data: Partial<Vendor>, user: UserProfile): Promise<Vendor> {
    const newVendor: Vendor = {
      id: `vendor-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      companyName: data.companyName || 'Contractor Services LLC',
      tradeLicense: data.tradeLicense || `DED-${Math.floor(100000 + Math.random() * 900000)}`,
      licenseNumber: data.licenseNumber || `CN-${Math.floor(100000 + Math.random() * 900000)}`,
      contactPerson: data.contactPerson || 'Operations Lead',
      email: data.email || 'contact@vendor.ae',
      phone: data.phone || '+971 4 000 0000',
      address: data.address || 'Dubai, United Arab Emirates',
      serviceCategories: data.serviceCategories || ['General MEP'],
      paymentTerms: data.paymentTerms || 'Net 30',
      completedJobsCount: Number(data.completedJobsCount) || 0,
      rating: Number(data.rating) || 4.8,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    this.vendors.unshift(newVendor);
    this.saveCollection('vendors');
    await this.recordAudit(orgId, user.uid, user.fullName, 'VENDOR_CREATED', 'Vendor', newVendor.id, `Created vendor "${newVendor.companyName}"`);
    await this.persistToFirestore('vendors', newVendor.id, newVendor);
    return newVendor;
  }

  public async updateVendor(orgId: string, id: string, data: Partial<Vendor>, user: UserProfile): Promise<Vendor> {
    const idx = this.vendors.findIndex(v => v.id === id && v.organizationId === orgId);
    if (idx === -1) throw new Error('Vendor not found');
    this.vendors[idx] = {
      ...this.vendors[idx],
      ...data,
      id,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
    };
    this.saveCollection('vendors');
    await this.recordAudit(orgId, user.uid, user.fullName, 'VENDOR_UPDATED', 'Vendor', id, `Updated vendor "${this.vendors[idx].companyName}"`);
    await this.persistToFirestore('vendors', id, this.vendors[idx]);
    return this.vendors[idx];
  }

  public async deleteVendor(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.vendors.findIndex(v => v.id === id && v.organizationId === orgId);
    if (idx === -1) throw new Error('Vendor not found');
    const removed = this.vendors.splice(idx, 1)[0];
    this.saveCollection('vendors');
    await this.recordAudit(orgId, user.uid, user.fullName, 'VENDOR_DELETED', 'Vendor', id, `Deleted vendor "${removed.companyName}"`);
    await this.deleteFromFirestore('vendors', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // EXPENSES & BUDGETING (Module 12)
  // ==========================================
  public async getExpenses(orgId: string): Promise<Expense[]> {
    return this.expenses.filter(e => e.organizationId === orgId);
  }

  public async createExpense(orgId: string, data: Partial<Expense>, user: UserProfile): Promise<Expense> {
    const amount = Number(data.amount) || 0;
    const taxRate = 5;
    const taxAmount = Math.round(amount * 0.05);
    const newExpense: Expense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      propertyId: data.propertyId || 'prop-default',
      category: data.category || 'General Operations',
      description: data.description || 'Facility Expense',
      amount,
      currency: 'AED',
      taxAmount,
      totalAmount: amount + taxAmount,
      expenseDate: data.expenseDate || data.date || new Date().toISOString().split('T')[0],
      date: data.date || data.expenseDate || new Date().toISOString().split('T')[0],
      paymentStatus: 'Paid',
      status: 'Approved',
      approvedBy: user.fullName,
      createdBy: user.fullName,
      createdAt: new Date().toISOString(),
    };
    this.expenses.unshift(newExpense);
    this.saveCollection('expenses');
    await this.recordAudit(orgId, user.uid, user.fullName, 'EXPENSE_RECORDED', 'Expense', newExpense.id, `Recorded expense "${newExpense.description}" (${newExpense.totalAmount} AED)`);
    await this.persistToFirestore('expenses', newExpense.id, newExpense);
    return newExpense;
  }

  public async deleteExpense(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.expenses.findIndex(e => e.id === id && e.organizationId === orgId);
    if (idx === -1) throw new Error('Expense not found');
    const removed = this.expenses.splice(idx, 1)[0];
    this.saveCollection('expenses');
    await this.recordAudit(orgId, user.uid, user.fullName, 'EXPENSE_DELETED', 'Expense', id, `Deleted expense "${removed.description}"`);
    await this.deleteFromFirestore('expenses', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // INVOICING & UAE 5% VAT SETTLEMENT (Module 11 & Task 7)
  // ==========================================
  public async getInvoices(orgId: string): Promise<Invoice[]> {
    return this.invoices.filter(i => i.organizationId === orgId);
  }

  public async getInvoice(orgId: string, id: string): Promise<Invoice | undefined> {
    return this.invoices.find(i => i.id === id && i.organizationId === orgId);
  }

  public async createInvoice(orgId: string, data: Partial<Invoice>, user: UserProfile): Promise<Invoice> {
    const lineItems = (data.lineItems && data.lineItems.length > 0)
      ? data.lineItems.map(item => ({
          id: item.id || Math.random().toString(36).substring(2, 7),
          description: item.description || 'Facility Service',
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
        }))
      : [{ id: '1', description: 'Property Management Fee', quantity: 1, unitPrice: 10000, total: 10000 }];

    // Authoritative Server-Side Financial Calculations
    const subtotal = lineItems.reduce((acc, curr) => acc + curr.total, 0);
    const taxRate = 5; // Fixed UAE VAT
    const taxAmount = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + taxAmount;

    const seq = String(this.invoices.filter(i => i.organizationId === orgId).length + 1).padStart(3, '0');
    const invoiceNumber = `INV-${new Date().getFullYear()}-${seq}`;

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      invoiceNumber,
      organizationId: orgId,
      customerName: data.customerName || 'Tenant Resident',
      customerEmail: data.customerEmail || 'tenant@proppilot.ae',
      lineItems,
      subtotal,
      taxRate,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      paymentStatus: 'Pending',
      currency: 'AED',
      issueDate: data.issueDate || new Date().toISOString().split('T')[0],
      dueDate: data.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };

    this.invoices.unshift(newInvoice);
    this.saveCollection('invoices');
    await this.recordAudit(orgId, user.uid, user.fullName, 'INVOICE_CREATED', 'Invoice', newInvoice.id, `Created tax invoice ${newInvoice.invoiceNumber} for ${newInvoice.totalAmount} AED`);
    await this.persistToFirestore('invoices', newInvoice.id, newInvoice);
    return newInvoice;
  }

  public async payInvoice(
    orgId: string,
    id: string,
    payment: { amount: number; paymentMethod?: string; transactionRef?: string },
    user: UserProfile
  ): Promise<Invoice> {
    const idx = this.invoices.findIndex(i => i.id === id && i.organizationId === orgId);
    if (idx === -1) throw new Error('Invoice not found');
    const inv = this.invoices[idx];

    const currentPaid = inv.paidAmount || 0;
    const paymentAmount = Number(payment.amount) || (inv.totalAmount - currentPaid);
    const newPaidAmount = currentPaid + paymentAmount;
    const isFullyPaid = newPaidAmount >= inv.totalAmount;

    this.invoices[idx] = {
      ...inv,
      paidAmount: newPaidAmount,
      balanceDue: Math.max(0, inv.totalAmount - newPaidAmount),
      paymentStatus: isFullyPaid ? 'Paid' : 'Partially Paid',
      paidDate: new Date().toISOString(),
      paymentMethod: payment.paymentMethod || 'Direct Debit / Card',
      transactionRef: payment.transactionRef || `TXN-DXB-${Math.floor(100000 + Math.random() * 900000)}`,
      updatedAt: new Date().toISOString(),
    };

    this.saveCollection('invoices');
    await this.recordAudit(
      orgId,
      user.uid,
      user.fullName,
      'INVOICE_PAID',
      'Invoice',
      id,
      `Settled payment of ${paymentAmount} AED on ${inv.invoiceNumber} (${this.invoices[idx].paymentStatus})`
    );
    await this.persistToFirestore('invoices', id, this.invoices[idx]);
    return this.invoices[idx];
  }

  public async deleteInvoice(orgId: string, id: string, user: UserProfile): Promise<{ success: boolean; removedId: string }> {
    const idx = this.invoices.findIndex(i => i.id === id && i.organizationId === orgId);
    if (idx === -1) throw new Error('Invoice not found');
    const removed = this.invoices.splice(idx, 1)[0];
    this.saveCollection('invoices');
    await this.recordAudit(orgId, user.uid, user.fullName, 'INVOICE_DELETED', 'Invoice', id, `Deleted invoice ${removed.invoiceNumber}`);
    await this.deleteFromFirestore('invoices', id);
    return { success: true, removedId: id };
  }

  // ==========================================
  // NOTIFICATIONS (Module 13)
  // ==========================================
  public async getNotifications(orgId: string): Promise<NotificationItem[]> {
    return this.notifications.filter(n => n.organizationId === orgId);
  }

  public async markNotificationRead(id: string): Promise<boolean> {
    const item = this.notifications.find(n => n.id === id);
    if (item) {
      item.isRead = true;
      this.saveCollection('notifications');
      await this.persistToFirestore('notifications', id, item);
      return true;
    }
    return false;
  }

  public async markAllNotificationsRead(orgId: string): Promise<boolean> {
    let changed = false;
    for (const n of this.notifications) {
      if (n.organizationId === orgId && !n.isRead) {
        n.isRead = true;
        changed = true;
        await this.persistToFirestore('notifications', n.id, n);
      }
    }
    if (changed) this.saveCollection('notifications');
    return true;
  }

  // ==========================================
  // DYNAMIC DASHBOARD METRICS (Task 7 & Module 14)
  // 100% Calculated authoritatively from live DB state
  // ==========================================
  public async calculateDashboardMetrics(orgId: string): Promise<DashboardMetrics> {
    const props = await this.getProperties(orgId);
    const units = await this.getUnits(orgId);
    const activeLeases = await this.getLeases(orgId, { status: 'Active' });
    const tickets = await this.getTickets(orgId);
    const invoices = await this.getInvoices(orgId);
    const expenses = await this.getExpenses(orgId);

    const totalUnits = units.length;
    const occupiedUnits = units.filter(u => u.occupancyStatus === 'Occupied').length;
    const vacantUnits = totalUnits - occupiedUnits;
    const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

    const totalRevenue = invoices
      .filter(i => i.paymentStatus === 'Paid')
      .reduce((sum, i) => sum + i.totalAmount, 0);

    const pendingRevenue = invoices
      .filter(i => i.paymentStatus !== 'Paid')
      .reduce((sum, i) => sum + (i.totalAmount - (i.paidAmount || 0)), 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + (e.totalAmount || (e.amount + (e.taxAmount || 0))), 0);
    const openTickets = tickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length;

    return {
      totalProperties: props.length,
      totalUnits,
      occupiedUnits,
      vacantUnits,
      occupancyRate,
      activeTenants: activeLeases.length,
      openMaintenanceRequests: openTickets,
      totalRevenue,
      pendingRevenue,
      totalExpenses,
      netOperatingIncome: totalRevenue - totalExpenses,
      openTickets,
      activeLeasesCount: activeLeases.length,
      currency: 'AED',
    };
  }
}

export const dataRepository = new DataRepository();
