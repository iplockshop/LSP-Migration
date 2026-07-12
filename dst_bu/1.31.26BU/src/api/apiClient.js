// src/api/apiClient.js

// -------------------------------------------
// API base URL (Cloudflare Worker route)
// -------------------------------------------
const API_URL =
  import.meta.env.VITE_API_URL ||
 "https://locksmith-pro.info/api";


// -------------------------------------------
// UNIVERSAL REQUEST WRAPPER
// Cloudflare Access handles authentication
// -------------------------------------------
async function request(endpoint, options = {}) {
  const method = options.method || "GET";

  const config = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  };

  const res = await fetch(`${API_URL}${endpoint}`, config);

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Invalid JSON response from server");
  }

  if (!res.ok) {
    console.error("API ERROR:", data);
    throw new Error(data?.error || "Request failed");
  }

  return data;
}

// -------------------------------------------
// PUBLIC API EXPORT
// -------------------------------------------
export const api = {
  get: (endpoint) => request(endpoint),
  post: (endpoint, body) => request(endpoint, { method: "POST", body }),
  put: (endpoint, body) => request(endpoint, { method: "PUT", body }),
  delete: (endpoint) => request(endpoint, { method: "DELETE" }),
};

export default api;
