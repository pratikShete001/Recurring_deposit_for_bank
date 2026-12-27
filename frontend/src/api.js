const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

function encodeBasicCredentials(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `Basic ${btoa(binary)}`;
}

async function request(path, credentials, options = {}) {
  const headers = new Headers(options.headers);
  headers.set("Authorization", encodeBasicCredentials(credentials.username, credentials.password));
  headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not reach the API. Check that the backend is running.");
  }

  const text = await response.text();
  let body = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // The backend may return plain-text messages for errors and successful actions.
  }

  if (!response.ok) {
    const message =
      typeof body === "string"
        ? body
        : body?.message || body?.error || response.statusText;
    const error = new Error(message || "The request failed.");
    error.status = response.status;
    throw error;
  }

  return body;
}

export async function getAccounts(credentials) {
  try {
    return (await request("/api/rd/getAll", credentials)) || [];
  } catch (error) {
    if (error.status === 404) return [];
    throw error;
  }
}

export function getPassbook(id, credentials) {
  return request(`/api/rd/passbook?id=${encodeURIComponent(id)}`, credentials);
}

export function createAccount(account, credentials) {
  return request("/api/rd/register", credentials, {
    method: "POST",
    body: JSON.stringify(account),
  });
}

export function payInstallment(installmentId, credentials) {
  return request(
    `/api/rd/pay?installmentId=${encodeURIComponent(installmentId)}`,
    credentials,
    { method: "POST" },
  );
}

export function deleteAccount(id, credentials) {
  return request(`/api/rd/delete?id=${encodeURIComponent(id)}`, credentials, {
    method: "DELETE",
  });
}
