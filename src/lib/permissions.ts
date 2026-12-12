import { UserRole, Permission } from '../types';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: [
    'manage_organizations',
    'manage_users',
    'manage_properties',
    'manage_units',
    'manage_tenants',
    'create_tickets',
    'view_all_tickets',
    'view_assigned_tickets',
    'view_own_tickets',
    'assign_tickets',
    'update_ticket_status',
    'manage_finances',
    'manage_invoices',
    'view_audit_logs',
    'access_ai_assistant',
  ],
  PROPERTY_MANAGER: [
    'manage_properties',
    'manage_units',
    'manage_tenants',
    'create_tickets',
    'view_all_tickets',
    'view_assigned_tickets',
    'assign_tickets',
    'update_ticket_status',
    'manage_finances',
    'manage_invoices',
    'view_audit_logs',
    'access_ai_assistant',
  ],
  TECHNICIAN: [
    'view_assigned_tickets',
    'update_ticket_status',
    'access_ai_assistant',
  ],
  TENANT: [
    'create_tickets',
    'view_own_tickets',
    'access_ai_assistant',
  ],
  VENDOR: [
    'view_assigned_tickets',
    'update_ticket_status',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}
