const BASE = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export function apiUrl(path) {
  return `${BASE}${path}`;
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(apiUrl(path), {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const getConfig = () => apiFetch("/api/config");
export const postEstimate = (workload) =>
  apiFetch("/api/estimate", { method: "POST", body: JSON.stringify(workload) });
export const listScenarios = () => apiFetch("/api/scenarios");
export const getScenario = (id) => apiFetch(`/api/scenarios/${encodeURIComponent(id)}`);
export const saveScenario = (payload) =>
  apiFetch("/api/scenarios", { method: "POST", body: JSON.stringify(payload) });
export const deleteScenario = (id) =>
  apiFetch(`/api/scenarios/${encodeURIComponent(id)}`, { method: "DELETE" });
