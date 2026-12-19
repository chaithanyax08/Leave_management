const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export async function api(path, options = {}) {
  const token = sessionStorage.getItem("leave-token");
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Unable to reach the service. Check your connection and try again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/login" && path !== "/auth/admin/login") {
      sessionStorage.removeItem("leave-token");
      window.dispatchEvent(new Event("leave:unauthorized"));
    }
    throw new Error(data.message || "The request could not be completed.");
  }
  return data;
}

export function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en", { timeZone: "UTC", ...options }).format(new Date(value));
}

export function titleCase(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
