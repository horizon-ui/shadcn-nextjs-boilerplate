/**
 * Write operation classification utilities
 * Following AGENTS_BACKEND.yaml principles
 *
 * @see AGENTS_BACKEND.yaml - write_classification
 */

/**
 * Write operation types
 */
export enum WriteMode {
  /** Write must complete before returning - P0 security or blocking ops */
  SYNCHRONOUS = 'SYNCHRONOUS',
  /** Write can complete eventually - audit logs, timestamps */
  ASYNCHRONOUS = 'ASYNCHRONOUS',
  /** Async write with Dead Letter Queue for guaranteed delivery */
  ASYNCHRONOUS_WITH_DLQ = 'ASYNCHRONOUS_WITH_DLQ',
}

/**
 * Write classification metadata
 */
export interface WriteClassification {
  mode: WriteMode;
  reason: string;
  maxDelayMs: number;
  field?: string;
}

/**
 * Security-critical writes (auth, permissions) - ALWAYS SYNCHRONOUS
 *
 * Examples: user.role = 'admin', user.status = 'suspended'
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.sync_security_critical
 */
export function classifySecurityCritical(field: string): WriteClassification {
  return {
    mode: WriteMode.SYNCHRONOUS,
    reason: 'P0 security requirement - affects auth or permissions',
    maxDelayMs: 0,
    field,
  };
}

/**
 * User preference writes - SYNCHRONOUS for instant feedback
 *
 * Examples: user.displayName, user.theme, user.preferences.*
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.sync_user_preference
 */
export function classifyUserPreference(field: string): WriteClassification {
  return {
    mode: WriteMode.SYNCHRONOUS,
    reason: 'UX requirement - user expects immediate feedback',
    maxDelayMs: 50,
    field,
  };
}

/**
 * Blocking operation writes - SYNCHRONOUS when required for next op
 *
 * Examples: account creation before login, session creation
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.sync_required_for_next_op
 */
export function classifyBlockingOperation(operation: string): WriteClassification {
  return {
    mode: WriteMode.SYNCHRONOUS,
    reason: `Blocking operation - ${operation} must complete before continuing`,
    maxDelayMs: 0,
  };
}

/**
 * Audit log writes - ASYNC with DLQ for compliance
 *
 * Examples: auditLogs.*, loginHistory.*
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.async_audit
 */
export function classifyAuditLog(field: string): WriteClassification {
  return {
    mode: WriteMode.ASYNCHRONOUS_WITH_DLQ,
    reason: 'Eventual consistency acceptable; DLQ ensures compliance',
    maxDelayMs: 30000,
    field,
  };
}

/**
 * Timestamp writes - ASYNC, not user-visible
 *
 * Examples: users.lastLoginAt, users.updatedAt
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.async_timestamp
 */
export function classifyTimestamp(field: string): WriteClassification {
  return {
    mode: WriteMode.ASYNCHRONOUS,
    reason: 'Timestamp for audit; no user impact',
    maxDelayMs: 10000,
    field,
  };
}

/**
 * Activity feed writes - ASYNC with UI loading state
 *
 * Examples: activityFeed.*
 *
 * @see AGENTS_BACKEND.yaml - write_classification.decision_rules.async_activity_feed
 */
export function classifyActivityFeed(field: string): WriteClassification {
  return {
    mode: WriteMode.ASYNCHRONOUS,
    reason: 'UI handles delay gracefully with loading state',
    maxDelayMs: 10000,
    field,
  };
}

/**
 * Automatic write classification based on field name patterns
 */
export function classifyWrite(field: string): WriteClassification {
  // Security-critical fields
  if (
    field.includes('role') ||
    field.includes('permission') ||
    field.includes('status') ||
    field.includes('suspended') ||
    field.includes('banned')
  ) {
    return classifySecurityCritical(field);
  }

  // User preferences
  if (
    field.includes('displayName') ||
    field.includes('theme') ||
    field.includes('preferences') ||
    field.includes('settings')
  ) {
    return classifyUserPreference(field);
  }

  // Audit logs
  if (
    field.includes('auditLog') ||
    field.includes('loginHistory') ||
    field.includes('accessLog')
  ) {
    return classifyAuditLog(field);
  }

  // Timestamps
  if (
    field.includes('lastLoginAt') ||
    field.includes('updatedAt') ||
    field.includes('lastSeenAt')
  ) {
    return classifyTimestamp(field);
  }

  // Activity feeds
  if (field.includes('activityFeed') || field.includes('notification')) {
    return classifyActivityFeed(field);
  }

  // Default to synchronous for unknown fields (safer)
  return {
    mode: WriteMode.SYNCHRONOUS,
    reason: 'Unknown field pattern - defaulting to sync for safety',
    maxDelayMs: 0,
    field,
  };
}

/**
 * Format write classification as a comment for code documentation
 *
 * @see AGENTS_BACKEND.yaml - principles.write_classification.template
 */
export function formatWriteComment(classification: WriteClassification): string {
  return `// WRITE: ${classification.mode} - Reason: ${classification.reason} - Max delay: ${classification.maxDelayMs}ms`;
}

/**
 * Example usage:
 *
 * ```typescript
 * // Classify a write operation
 * const classification = classifyWrite('user.role');
 * console.log(formatWriteComment(classification));
 * // Output: // WRITE: SYNCHRONOUS - Reason: P0 security requirement - affects auth or permissions - Max delay: 0ms
 *
 * // Execute write based on classification
 * if (classification.mode === WriteMode.SYNCHRONOUS) {
 *   await db.update(user).set({ role: 'admin' });
 * } else {
 *   await queue.enqueue(() => db.update(user).set({ role: 'admin' }));
 * }
 * ```
 */
