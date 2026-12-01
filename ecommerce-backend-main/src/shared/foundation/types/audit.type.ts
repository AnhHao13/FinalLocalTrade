// src/shared/foundation/types/audit.type.ts

/** Audit event action categories */
export type AuditAction =
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'EXPORT'
  | 'IMPORT'
  | 'PAYMENT'
  | 'REFUND'
  | 'PERMISSION_CHANGE'
  | 'SETTINGS_CHANGE'
  | (string & {});

/** Severity level for audit events */
export type AuditSeverity = 'low' | 'medium' | 'high' | 'critical';

/** Audit log entry */
export interface AuditEntry {
  /** Action performed */
  action: AuditAction;
  /** Entity type (e.g., 'Order', 'Product', 'User') */
  entityType: string;
  /** Entity identifier */
  entityId: string | number;
  /** User who performed the action */
  userId: number;
  /** Severity level */
  severity?: AuditSeverity;
  /** Previous state (for UPDATE/DELETE) */
  oldValue?: Record<string, unknown>;
  /** New state (for CREATE/UPDATE) */
  newValue?: Record<string, unknown>;
  /** List of changed field names */
  changedFields?: string[];
  /** Client IP address */
  ipAddress?: string;
  /** Client user-agent string */
  userAgent?: string;
  /** Additional context metadata */
  metadata?: Record<string, unknown>;
  /** ISO 8601 timestamp (auto-set if omitted) */
  timestamp?: string;
}

/** Query filters for retrieving audit logs */
export interface AuditQuery {
  entityType?: string;
  entityId?: string | number;
  userId?: number;
  action?: AuditAction;
  severity?: AuditSeverity;
  fromDate?: Date;
  toDate?: Date;
  limit?: number;
  offset?: number;
}
