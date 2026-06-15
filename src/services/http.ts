import { appConfig } from "@/config/app";

type RequestOptions = RequestInit & {
  params?: Record<string, string | number | boolean>;
};

function buildUrl(path: string, params?: RequestOptions["params"]) {
  const base = path.startsWith("http") ? path : `${appConfig.apiBaseUrl}${path}`;
  const url = new URL(base, "http://localhost");

  Object.entries(params ?? {}).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  return path.startsWith("http") ? url.toString() : `${url.pathname}${url.search}`;
}

export async function apiClient<T>(path: string, options: RequestOptions = {}) {
  const { params, headers, ...init } = options;
  const response = await fetch(buildUrl(path, params), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
