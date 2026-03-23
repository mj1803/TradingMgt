import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { getAccountSummary, getOrders, getPositions } from "./trading212.js";
import { buildPortfolioSummary, loadTargetsConfig } from "./portfolio.js";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const PUBLIC_DIR = join(process.cwd(), "public");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(payload, null, 2));
}

async function readRequestBody(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function serveStatic(pathname, response) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = join(PUBLIC_DIR, requestedPath);

  try {
    const file = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": CONTENT_TYPES[extname(filePath)] || "application/octet-stream"
    });
    response.end(file);
  } catch (error) {
    sendJson(response, 404, { error: "Not found" });
  }
}

async function buildDashboardPayload() {
  const [accountSummary, positions, orders, targetsConfig] = await Promise.all([
    getAccountSummary(),
    getPositions(),
    getOrders(),
    loadTargetsConfig()
  ]);

  const summary = buildPortfolioSummary(accountSummary, positions, targetsConfig);

  return {
    fetchedAt: new Date().toISOString(),
    environment: process.env.TRADING212_ENV || "demo",
    summary,
    orders
  };
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      return sendJson(response, 200, { ok: true });
    }

    if (request.method === "GET" && url.pathname === "/api/dashboard") {
      const payload = await buildDashboardPayload();
      return sendJson(response, 200, payload);
    }

    if (request.method === "POST" && url.pathname === "/api/targets/preview") {
      const body = await readRequestBody(request);
      const customTargets = body ? JSON.parse(body) : null;
      const [accountSummary, positions] = await Promise.all([getAccountSummary(), getPositions()]);
      const summary = buildPortfolioSummary(accountSummary, positions, customTargets);
      return sendJson(response, 200, summary.rebalance);
    }

    return serveStatic(url.pathname, response);
  } catch (error) {
    return sendJson(response, 500, {
      error: error.message
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Portfolio manager running at http://${HOST}:${PORT}`);
});
