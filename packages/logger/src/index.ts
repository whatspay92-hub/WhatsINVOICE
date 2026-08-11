import { sanitizeForLogs } from '@whatsinvoice/shared';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type LogService =
  | 'API'
  | 'BOT'
  | 'WHATSAPP'
  | 'PAYMENT'
  | 'PDF'
  | 'DATABASE'
  | 'STORAGE'
  | 'WEBHOOK'
  | 'AUTH'
  | 'WORKER'
  | 'WEB';

export interface LogContext {
  requestId?: string;
  correlationId?: string;
  organizationId?: string;
  userId?: string;
  service?: LogService;
  event?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  fatal: 50,
};

function currentLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL ?? 'info').toLowerCase();
  if (raw in LEVEL_ORDER) return raw as LogLevel;
  return 'info';
}

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[currentLevel()];
}

function write(level: LogLevel, message: string, context: LogContext = {}): void {
  if (!shouldLog(level)) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    service: context.service ?? 'API',
    event: context.event,
    message,
    request_id: context.requestId,
    correlation_id: context.correlationId,
    organization_id: context.organizationId,
    user_id: context.userId,
    duration_ms: context.durationMs,
    metadata: context.metadata ? sanitizeForLogs(context.metadata) : undefined,
  };

  const line = JSON.stringify(entry);
  if (level === 'error' || level === 'fatal') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => write('debug', message, context),
  info: (message: string, context?: LogContext) => write('info', message, context),
  warn: (message: string, context?: LogContext) => write('warn', message, context),
  error: (message: string, context?: LogContext) => write('error', message, context),
  fatal: (message: string, context?: LogContext) => write('fatal', message, context),
  child(base: LogContext) {
    const wrap =
      (level: LogLevel) =>
      (message: string, context: LogContext = {}) =>
        write(level, message, { ...base, ...context, metadata: { ...base.metadata, ...context.metadata } });
    return {
      debug: wrap('debug'),
      info: wrap('info'),
      warn: wrap('warn'),
      error: wrap('error'),
      fatal: wrap('fatal'),
    };
  },
};

export type Logger = typeof logger;
