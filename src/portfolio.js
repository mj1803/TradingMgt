import { readFile } from "node:fs/promises";

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readFirstNumber(object, keys, fallback = 0) {
  for (const key of keys) {
    const value = object?.[key];
    if (Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return fallback;
}

export function normalizePosition(position) {
  const ticker = position?.instrument?.ticker || position?.ticker || "UNKNOWN";
  const quantity = asNumber(position?.quantity);
  const averagePrice = asNumber(position?.averagePricePaid ?? position?.averagePrice);
  const currentPrice = asNumber(position?.currentPrice);
  const marketValue = readFirstNumber(
    position?.walletImpact,
    ["marketValue", "currentMarketValue", "netValue", "value"],
    quantity * currentPrice
  );
  const investedValue = readFirstNumber(
    position?.walletImpact,
    ["investedValue", "currentInvestedAmount", "cost", "costBasis"],
    quantity * averagePrice
  );
  const profitLoss = readFirstNumber(
    position?.walletImpact,
    ["profitLoss", "pnl", "unrealizedProfitLoss", "result"],
    marketValue - investedValue
  );

  return {
    ticker,
    name: position?.instrument?.name || ticker,
    isin: position?.instrument?.isin || null,
    quantity,
    averagePrice,
    currentPrice,
    marketValue,
    investedValue,
    profitLoss,
    currency: position?.instrument?.currencyCode || null
  };
}

export function buildPortfolioSummary(accountSummary, positions, targetsConfig = null) {
  const normalizedPositions = positions.map(normalizePosition).sort((left, right) => right.marketValue - left.marketValue);
  const positionsValue = normalizedPositions.reduce((total, position) => total + position.marketValue, 0);
  const freeCash = readFirstNumber(accountSummary, ["freeCash", "cash", "availableCash"], 0);
  const blockedCash = readFirstNumber(accountSummary, ["blockedCash", "reservedCash"], 0);
  const totalCash = freeCash + blockedCash;
  const totalValue = positionsValue + totalCash;
  const totalProfitLoss = normalizedPositions.reduce((total, position) => total + position.profitLoss, 0);

  const holdings = normalizedPositions.map((position) => ({
    ...position,
    weightPct: totalValue > 0 ? (position.marketValue / totalValue) * 100 : 0
  }));

  return {
    account: {
      id: accountSummary?.accountId || accountSummary?.id || null,
      currency: accountSummary?.currencyCode || accountSummary?.currency || "GBP",
      freeCash,
      blockedCash,
      totalCash,
      totalValue,
      positionsValue,
      totalProfitLoss
    },
    holdings,
    rebalance: buildRebalancePlan({ totalValue, freeCash, holdings, targetsConfig })
  };
}

export function buildRebalancePlan({ totalValue, freeCash, holdings, targetsConfig }) {
  if (!targetsConfig?.holdings?.length) {
    return null;
  }

  const targetsByTicker = new Map(
    targetsConfig.holdings.map((holding) => [holding.ticker, holding])
  );
  const currentByTicker = new Map(holdings.map((holding) => [holding.ticker, holding]));
  const targetCashPct = asNumber(targetsConfig.cashTargetPct);
  const desiredCashValue = (targetCashPct / 100) * totalValue;
  const cashDelta = freeCash - desiredCashValue;
  const ideas = [];

  for (const target of targetsConfig.holdings) {
    const currentHolding = currentByTicker.get(target.ticker);
    const currentValue = currentHolding?.marketValue || 0;
    const targetValue = (asNumber(target.targetPct) / 100) * totalValue;
    const deltaValue = targetValue - currentValue;
    const referencePrice = currentHolding?.currentPrice || 0;

    ideas.push({
      ticker: target.ticker,
      name: target.name || currentHolding?.name || target.ticker,
      currentValue,
      targetValue,
      deltaValue,
      currentWeightPct: totalValue > 0 ? (currentValue / totalValue) * 100 : 0,
      targetWeightPct: asNumber(target.targetPct),
      referencePrice,
      estimatedShares: referencePrice > 0 ? deltaValue / referencePrice : null,
      action: deltaValue > 1 ? "buy" : deltaValue < -1 ? "trim" : "hold"
    });
  }

  for (const holding of holdings) {
    if (!targetsByTicker.has(holding.ticker)) {
      ideas.push({
        ticker: holding.ticker,
        name: holding.name,
        currentValue: holding.marketValue,
        targetValue: 0,
        deltaValue: -holding.marketValue,
        currentWeightPct: totalValue > 0 ? (holding.marketValue / totalValue) * 100 : 0,
        targetWeightPct: 0,
        referencePrice: holding.currentPrice,
        estimatedShares: holding.currentPrice > 0 ? -holding.marketValue / holding.currentPrice : null,
        action: "trim"
      });
    }
  }

  ideas.sort((left, right) => Math.abs(right.deltaValue) - Math.abs(left.deltaValue));

  return {
    targetCashPct,
    desiredCashValue,
    cashDelta,
    ideas
  };
}

export async function loadTargetsConfig(filePath = "portfolio-targets.json") {
  try {
    const content = await readFile(filePath, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}
