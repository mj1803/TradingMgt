const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 2
});

const percentFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
});

function formatMoney(value, currency = "GBP") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

function formatPercent(value) {
  return `${percentFormatter.format(Number(value || 0))}%`;
}

function renderSummaryCards(summary) {
  const grid = document.querySelector("#summaryGrid");
  const currency = summary.account.currency || "GBP";
  grid.innerHTML = "";

  const cards = [
    ["Account Value", formatMoney(summary.account.totalValue, currency)],
    ["Invested", formatMoney(summary.account.positionsValue, currency)],
    ["Free Cash", formatMoney(summary.account.freeCash, currency)],
    ["Unrealized P&L", formatMoney(summary.account.totalProfitLoss, currency)]
  ];

  for (const [label, value] of cards) {
    const article = document.createElement("article");
    article.className = "summary-card";
    article.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
    grid.appendChild(article);
  }
}

function renderHoldings(summary) {
  const tbody = document.querySelector("#holdingsBody");
  const currency = summary.account.currency || "GBP";
  tbody.innerHTML = "";

  for (const holding of summary.holdings) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${holding.ticker}</td>
      <td>${holding.name}</td>
      <td>${formatMoney(holding.marketValue, currency)}</td>
      <td>${formatPercent(holding.weightPct)}</td>
      <td class="${holding.profitLoss >= 0 ? "positive" : "negative"}">${formatMoney(holding.profitLoss, currency)}</td>
    `;
    tbody.appendChild(row);
  }
}

function renderRebalance(summary) {
  const tbody = document.querySelector("#rebalanceBody");
  tbody.innerHTML = "";

  if (!summary.rebalance) {
    tbody.innerHTML = `<tr><td colspan="6">Add a <code>portfolio-targets.json</code> file to see rebalance suggestions.</td></tr>`;
    return;
  }

  for (const idea of summary.rebalance.ideas) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${idea.ticker}</td>
      <td class="${idea.action === "buy" ? "positive" : idea.action === "trim" ? "negative" : ""}">${idea.action}</td>
      <td>${formatPercent(idea.currentWeightPct)}</td>
      <td>${formatPercent(idea.targetWeightPct)}</td>
      <td>${currencyFormatter.format(idea.deltaValue)}</td>
      <td>${idea.estimatedShares === null ? "n/a" : idea.estimatedShares.toFixed(2)}</td>
    `;
    tbody.appendChild(row);
  }
}

function renderOrders(orders) {
  const block = document.querySelector("#ordersBlock");
  block.textContent = JSON.stringify(orders, null, 2);
}

async function loadDashboard() {
  const statusText = document.querySelector("#statusText");
  statusText.textContent = "Refreshing...";

  try {
    const response = await fetch("/api/dashboard");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load dashboard");
    }

    renderSummaryCards(data.summary);
    renderHoldings(data.summary);
    renderRebalance(data.summary);
    renderOrders(data.orders);
    statusText.textContent = `Last synced ${new Date(data.fetchedAt).toLocaleString()} (${data.environment})`;
  } catch (error) {
    statusText.textContent = error.message;
  }
}

document.querySelector("#refreshButton").addEventListener("click", loadDashboard);
loadDashboard();
