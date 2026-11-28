export interface SafeFetchOptions extends RequestInit {
  timeoutMs?: number;
}

/**
 * Safely fetches an API endpoint, reading response.text() first so plain-text
 * or HTML error pages (such as a 404 from a static host) never throw raw JSON
 * syntax errors like "Unexpected token 'T', ... is not valid JSON".
 */
export async function safeFetchJson<T = Record<string, any>>(
  url: string,
  options: SafeFetchOptions = {}
): Promise<T> {
  const { timeoutMs, ...fetchInit } = options;

  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  if (timeoutMs && !fetchInit.signal) {
    controller = new AbortController();
    fetchInit.signal = controller.signal;
    timer = setTimeout(() => controller?.abort(), timeoutMs);
  }

  let response: Response;
  try {
    response = await fetch(url, fetchInit);
  } catch (err: any) {
    if (timer) clearTimeout(timer);
    if (err?.name === 'AbortError') {
      throw new Error('The AI request timed out. Please try again in a moment.');
    }
    throw new Error(
      err?.message
        ? `Network error reaching ${url}: ${err.message}`
        : `Unable to reach ${url}. Please check your internet connection.`
    );
  } finally {
    if (timer) clearTimeout(timer);
  }

  const rawText = await response.text();
  const trimmed = rawText.trim();

  let parsed: any = null;
  let isJson = false;

  if (trimmed.length > 0) {
    try {
      parsed = JSON.parse(trimmed);
      isJson = true;
    } catch {
      isJson = false;
    }
  }

  if (!isJson) {
    if (response.status === 404 || /page could not be found/i.test(trimmed)) {
      throw new Error(
        `AI API route (${url}) is unavailable (404). Verify that the backend server or Vercel API functions and GEMINI_API_KEY are configured.`
      );
    }

    // Strip any HTML tags for a clean human-readable snippet
    const plainSnippet = trimmed
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140);

    throw new Error(
      plainSnippet
        ? `AI service returned a non-JSON response (HTTP ${response.status}): ${plainSnippet}`
        : `AI service returned an empty response (HTTP ${response.status}). Please retry.`
    );
  }

  if (!response.ok || (parsed && typeof parsed === 'object' && parsed.success === false)) {
    const serverMessage =
      (parsed && (parsed.error || parsed.message)) ||
      `Request to ${url} failed with HTTP ${response.status}.`;
    throw new Error(String(serverMessage));
  }

  return parsed as T;
}
