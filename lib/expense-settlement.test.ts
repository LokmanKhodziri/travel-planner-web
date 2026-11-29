import assert from "node:assert/strict";
import { test } from "node:test";
import { computeSettlement } from "./expense-settlement";

test("splits a single expense equally and nets the payer", () => {
  const result = computeSettlement([
    {
      amount: 100,
      paidBy: "Aisyah",
      splitBetween: ["Aisyah", "Omar"],
    },
  ]);

  assert.equal(result.counted, 1);
  assert.deepEqual(result.transfers, [
    { from: "Omar", to: "Aisyah", amount: 50 },
  ]);
  assert.deepEqual(result.balances, [
    { name: "Aisyah", amount: 50 },
    { name: "Omar", amount: -50 },
  ]);
});

test("settles a three-expense, three-person trip", () => {
  const result = computeSettlement([
    {
      amount: 300,
      paidBy: "Aisyah",
      splitBetween: ["Aisyah", "Omar", "Admin"],
    },
    {
      amount: 90,
      paidBy: "Omar",
      splitBetween: ["Aisyah", "Omar", "Admin"],
    },
    {
      amount: 120,
      paidBy: "Admin",
      splitBetween: ["Aisyah", "Omar"],
    },
  ]);

  assert.equal(result.counted, 3);
  assert.deepEqual(result.transfers, [
    { from: "Omar", to: "Aisyah", amount: 100 },
    { from: "Admin", to: "Aisyah", amount: 10 },
  ]);
});

test("handles amounts that do not divide evenly into cents", () => {
  const result = computeSettlement([
    {
      amount: 10,
      paidBy: "A",
      splitBetween: ["A", "B", "C"],
    },
  ]);

  assert.equal(result.counted, 1);
  assert.deepEqual(result.transfers, [
    { from: "B", to: "A", amount: 3.33 },
    { from: "C", to: "A", amount: 3.33 },
  ]);
});

test("ignores expenses without a payer, a split, or a converted amount", () => {
  const result = computeSettlement([
    { amount: 50, paidBy: null, splitBetween: ["A", "B"] },
    { amount: 40, paidBy: "A", splitBetween: [] },
    {
      amount: 30,
      paidBy: "A",
      splitBetween: ["A", "B"],
      conversionMissing: true,
    },
  ]);

  assert.equal(result.counted, 0);
  assert.deepEqual(result.transfers, []);
  assert.deepEqual(result.balances, []);
});

test("deduplicates repeated traveler names", () => {
  const result = computeSettlement([
    {
      amount: 60,
      paidBy: " Aisyah ",
      splitBetween: ["Aisyah", " Aisyah ", "Omar"],
    },
  ]);

  assert.deepEqual(result.transfers, [
    { from: "Omar", to: "Aisyah", amount: 30 },
  ]);
});
