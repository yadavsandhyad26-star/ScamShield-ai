export async function parseResponseJsonSafely<T = Record<string, unknown>>(
  res: Response
): Promise<{ ok: boolean; status: number; data: T | null; errorMessage?: string; code?: string }> {
  const rawText = await res.text();
  let parsed: (T & { error?: string; code?: string }) | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string; code?: string };
    } catch {
      parsed = null;
    }
  }

  if (res.ok && parsed) {
    return { ok: true, status: res.status, data: parsed };
  }

  if (parsed?.error) {
    return {
      ok: false,
      status: res.status,
      data: parsed,
      errorMessage: parsed.error,
      code: parsed.code,
    };
  }

  if (res.status === 503 || res.status === 502) {
    return {
      ok: false,
      status: res.status,
      data: null,
      errorMessage: 'The AI analysis service is temporarily busy due to high demand. Please retry in a few moments.',
      code: 'AI_BUSY',
    };
  }

  if (res.status === 504) {
    return {
      ok: false,
      status: res.status,
      data: null,
      errorMessage: 'The AI analysis request timed out while waiting for a response. Please retry shortly.',
      code: 'AI_TIMEOUT',
    };
  }

  if (res.status === 429) {
    return {
      ok: false,
      status: res.status,
      data: null,
      errorMessage: 'Too many requests right now. Please wait briefly before retrying.',
      code: 'RATE_LIMITED',
    };
  }

  return {
    ok: false,
    status: res.status,
    data: null,
    errorMessage: `Analysis request failed (HTTP ${res.status}). Please try again.`,
  };
}

export function formatClientFetchError(err: unknown): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'The AI analysis request timed out because the service is busy. Please retry in a few moments.';
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Please check your internet connection and try again.';
  }
  if (err instanceof Error && err.message && !err.message.toLowerCase().includes('failed to fetch')) {
    return err.message;
  }
  return 'Could not reach the analysis server. Please check your connection or retry in a few moments.';
}
