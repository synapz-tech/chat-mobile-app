const DEFAULT_BASE_URL = 'https://services.synapz.tech/webhook';
export const REQUEST_TIMEOUT_MS = 30_000;

/** Webhook failure: HTTP status (0 = no answer) and the API's own code. */
export class BackofficeError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = 'BackofficeError';
    this.status = status;
    this.code = code;
  }
}

export function webhookUrl(route: string): string {
  const base = process.env.EXPO_PUBLIC_N8N_BASE_URL || DEFAULT_BASE_URL;
  return `${base.replace(/\/$/, '')}/${route}`;
}

function compact(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}

interface Envelope {
  success?: boolean;
  error?: unknown;
}

function parseBody(raw: string): Envelope | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' ? (parsed as Envelope) : null;
  } catch {
    return null;
  }
}

/** The API sends `error` as a string or as `{ code }`, depending on the module. */
function errorCode(body: Envelope | null): string | null {
  const error = body?.error;
  if (typeof error === 'string' && error) return error;
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' && code ? code : null;
}

/**
 * Posts one action to a Backoffice webhook. No automatic retry: every call is
 * an n8n execution, so repeating is always the person's choice.
 */
export async function postWebhook<T>(
  route: string,
  token: string,
  body: Record<string, unknown>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(webhookUrl(route), {
      method: 'POST',
      // The app only has the personal access token; `Authorization: Bearer`
      // needs the session cookie that exists in the web Backoffice.
      headers: { 'Content-Type': 'application/json', api_access_token: token },
      body: JSON.stringify(compact(body)),
      signal: controller.signal,
    });
    const raw = await response.text();
    const data = parseBody(raw);

    if (!response.ok) {
      throw new BackofficeError(response.status, errorCode(data) ?? `http_${response.status}`);
    }
    if (raw === '') throw new BackofficeError(response.status, 'empty_response');
    if (!data || data.success === false) {
      throw new BackofficeError(response.status, errorCode(data) ?? 'invalid_response');
    }
    return data as T;
  } catch (error) {
    if (error instanceof BackofficeError) throw error;
    throw new BackofficeError(0, controller.signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export function toBackofficeError(error: unknown): BackofficeError {
  return error instanceof BackofficeError ? error : new BackofficeError(0, 'unknown');
}

export type ErrorKind = 'module_off' | 'session' | 'no_access' | 'offline' | 'generic';

export function errorKind({ status, code }: BackofficeError): ErrorKind {
  if (code === 'module_disabled') return 'module_off';
  if (status === 401) return 'session';
  if (status === 403) return 'no_access';
  if (status === 0 && code !== 'unknown') return 'offline';
  return 'generic';
}
