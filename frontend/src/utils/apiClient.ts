export interface ApiErrorPayload {
  success: boolean;
  error?: {
    code: string;
    message: string;
  };
}

export async function apiRequest<T = any>(
  url: string,
  options: RequestInit = {},
  retries = 1
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  try {
    const res = await fetch(url, { ...options, headers });

    if (!res.ok) {
      let errorMessage = `HTTP Error ${res.status}`;
      try {
        const errorData = await res.json();
        if (errorData?.error?.message) {
          errorMessage = errorData.error.message;
        } else if (errorData?.detail) {
          errorMessage = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
        }
      } catch (e) {
        // Fallback
      }

      if (retries > 0 && res.status >= 500) {
        console.warn(`[API Client] Retrying request to ${url} (${retries} attempts left)...`);
        return apiRequest<T>(url, options, retries - 1);
      }

      throw new Error(errorMessage);
    }

    return await res.json();
  } catch (err: any) {
    if (retries > 0 && err.name === 'TypeError') {
      console.warn(`[API Client] Network error, retrying ${url}...`);
      return apiRequest<T>(url, options, retries - 1);
    }
    throw err;
  }
}
