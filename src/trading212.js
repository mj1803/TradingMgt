const BASE_URLS = {
  demo: "https://demo.trading212.com/api/v0",
  live: "https://live.trading212.com/api/v0"
};

function toBasicAuthHeader(apiKey, apiSecret) {
  return `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`;
}

function ensureCredentials() {
  const apiKey = process.env.TRADING212_API_KEY;
  const apiSecret = process.env.TRADING212_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error(
      "Missing Trading 212 credentials. Set TRADING212_API_KEY and TRADING212_API_SECRET."
    );
  }

  return { apiKey, apiSecret };
}

export function getApiBaseUrl(envName = process.env.TRADING212_ENV || "demo") {
  const normalizedEnv = envName.toLowerCase();
  return BASE_URLS[normalizedEnv] || BASE_URLS.demo;
}

export async function trading212Request(path, options = {}) {
  const { apiKey, apiSecret } = ensureCredentials();
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: toBasicAuthHeader(apiKey, apiSecret),
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Trading 212 API ${response.status} for ${path}: ${body || response.statusText}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function getAccountSummary() {
  return trading212Request("/equity/account/summary");
}

export async function getPositions() {
  return trading212Request("/equity/positions");
}

export async function getOrders() {
  return trading212Request("/equity/orders");
}
