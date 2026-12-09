/**
 * Small structured logger: level + timestamp + JSON-ish context.
 * Never pass tokens, passwords, or full Authorization headers as context.
 */
type Level = 'info' | 'warn' | 'error' | 'debug';

function emit(level: Level, message: string, meta?: unknown) {
  const ts = new Date().toISOString();
  let metaStr = '';
  if (meta !== undefined) {
    try {
      const text = meta instanceof Error ? meta.message : typeof meta === 'string' ? meta : JSON.stringify(meta);
      metaStr = text ? ` ${text}` : '';
    } catch {
      metaStr = '';
    }
  }
  const line = `[${ts}] ${level.toUpperCase()} ${message}${metaStr}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (msg: string, meta?: unknown) => emit('info', msg, meta),
  warn: (msg: string, meta?: unknown) => emit('warn', msg, meta),
  error: (msg: string, meta?: unknown) => emit('error', msg, meta),
  debug: (msg: string, meta?: unknown) => emit('debug', msg, meta),
};
export default logger;
