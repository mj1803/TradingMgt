import test from "node:test";
import assert from "node:assert/strict";
import { buildPortfolioSummary } from "../src/portfolio.js";

test("buildPortfolioSummary computes weights and rebalance ideas", () => {
  const accountSummary = {
    currencyCode: "GBP",
    freeCash: 100,
    blockedCash: 0
  };

  const positions = [
    {
      averagePricePaid: 10,
      currentPrice: 12,
      quantity: 10,
      instrument: {
        ticker: "AAA_GB_EQ",
        name: "Alpha ETF",
        currencyCode: "GBP"
      }
    },
    {
      averagePricePaid: 20,
      currentPrice: 18,
      quantity: 5,
      instrument: {
        ticker: "BBB_GB_EQ",
        name: "Beta ETF",
        currencyCode: "GBP"
      }
    }
  ];

  const targets = {
    cashTargetPct: 10,
    holdings: [
      { ticker: "AAA_GB_EQ", targetPct: 50 },
      { ticker: "BBB_GB_EQ", targetPct: 40 }
    ]
  };

  const summary = buildPortfolioSummary(accountSummary, positions, targets);

  assert.equal(summary.account.totalValue, 310);
  assert.equal(summary.holdings[0].ticker, "AAA_GB_EQ");
  assert.equal(Math.round(summary.holdings[0].weightPct), 39);
  assert.equal(summary.rebalance.ideas[0].ticker, "AAA_GB_EQ");
  assert.equal(summary.rebalance.targetCashPct, 10);
});
