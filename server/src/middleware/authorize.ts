import { Request, Response, NextFunction } from 'express';
import { UserRole, Permission } from '../../../src/types';
import { hasPermission } from '../../../src/lib/permissions';

/**
 * Reusable Role-Based Authorization Guard
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required. No active session.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access Denied: Role '${req.user.role}' lacks permission for this operation. Required: [${allowedRoles.join(', ')}]`,
        code: 'FORBIDDEN_ROLE',
      });
    }

    next();
  };
}

/**
 * Reusable Permission-Based Authorization Guard
 */
export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required. No active session.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: `Access Denied: Missing required permission '${permission}'.`,
        code: 'FORBIDDEN_PERMISSION',
      });
    }

    next();
  };
}

/**
 * Reusable Organization Scoping Guard
 */
export function requireOrganizationMembership(paramName: string = 'organizationId') {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.',
        code: 'AUTH_REQUIRED',
      });
    }

    const requestedOrgId = req.params[paramName] || req.query[paramName] || req.body[paramName];
    if (requestedOrgId && requestedOrgId !== req.user.organizationId && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        error: 'Access Denied: You cannot perform operations outside your organization.',
        code: 'CROSS_ORGANIZATION_FORBIDDEN',
      });
    }

    next();
  };
}
