import { describe, it, expect } from "vitest";
import { ltvMax, breakevenDrop, weekendInterest } from "../lib/ltv";
import { feedState, nextMondayMaturity, etParts } from "../lib/schedule";
import { settlementDecision } from "../lib/guard";

const d = (s: string) => new Date(s);

describe("ltv", () => {
  it("matches the research table", () => {
    expect(ltvMax({ q: -0.1418, slippage: 0.03 }) * 100).toBeCloseTo(82.6, 1);
    expect(ltvMax({ q: -0.2, slippage: 0.01 }) * 100).toBeCloseTo(78.6, 1);
    expect(ltvMax({ q: -0.05, slippage: 0.05 }) * 100).toBeCloseTo(89.5, 1);
  });
  it("breakeven at 70% LTV is about 27%", () => {
    expect(breakevenDrop(0.7, 0.03) * 100).toBeCloseTo(27.3, 1);
    expect(breakevenDrop(0.8, 0.03) * 100).toBeCloseTo(16.9, 1);
  });
  it("49 hours at 4.66% is about 2.6 bps", () => {
    expect(weekendInterest(0.0466) * 10000).toBeCloseTo(2.6, 1);
  });
  it("rejects positive q", () => { expect(() => ltvMax({ q: 0.1, slippage: 0.03 })).toThrow(); });
});

describe("schedule", () => {
  it("Saturday is frozen", () => { expect(feedState(d("2026-12-12T18:00:00Z")).state).toBe("frozen"); });
  it("Friday 20:01 ET is frozen, 19:59 ET is session", () => {
    expect(feedState(d("2026-12-12T01:01:00Z")).state).toBe("frozen");
    expect(feedState(d("2026-12-12T00:59:00Z")).state).toBe("session");
  });
  it("Sunday 20:01 ET is restart, not session", () => {
    expect(feedState(d("2026-12-14T01:01:00Z")).state).toBe("restart");
  });
  it("Monday 09:29 ET is restart, 09:31 is session", () => {
    expect(feedState(d("2026-12-14T14:29:00Z")).state).toBe("restart");
    expect(feedState(d("2026-12-14T14:31:00Z")).state).toBe("session");
  });
  it("Christmas gap is frozen from Thu 17:00 ET to Sun 20:00 ET", () => {
    expect(feedState(d("2026-12-24T22:30:00Z")).state).toBe("frozen");
    expect(feedState(d("2026-12-26T12:00:00Z")).state).toBe("frozen");
    expect(feedState(d("2026-12-28T00:30:00Z")).state).toBe("frozen");
    expect(feedState(d("2026-12-28T01:30:00Z")).state).toBe("restart");
  });
  it("next maturity from Friday Dec 11 is Monday Dec 14 14:35 UTC", () => {
    expect(nextMondayMaturity(d("2026-12-11T20:00:00Z")).toISOString()).toBe("2026-12-14T14:35:00.000Z");
  });
  it("next maturity moves a week once the Monday time has passed", () => {
    expect(nextMondayMaturity(d("2026-12-14T15:00:00Z")).toISOString()).toBe("2026-12-21T14:35:00.000Z");
  });
  it("maturity stays 09:35 ET across DST (March 2027)", () => {
    const m = nextMondayMaturity(d("2027-03-12T20:00:00Z"));
    const p = etParts(m);
    expect([p.h, p.mi, p.dow]).toEqual([9, 35, 1]);
    expect(m.toISOString()).toBe("2027-03-15T13:35:00.000Z");
  });
});

describe("guard", () => {
  const maturity = d("2026-12-14T14:35:00Z");
  const base = { maturity, price: 100, lastGoodPrice: 100, sequencerUp: true };
  const u = (iso: string) => Math.floor(d(iso).getTime() / 1000);
  it("waits before maturity", () => {
    expect(settlementDecision({ ...base, now: d("2026-12-14T14:00:00Z"), updates: [] }).action).toBe("wait");
  });
  it("waits on a Sunday print", () => {
    expect(settlementDecision({ ...base, now: d("2026-12-14T02:00:00Z"), updates: [u("2026-12-14T01:30:00Z"), u("2026-12-14T01:31:00Z")] }).action).toBe("wait");
  });
  it("settles with two fresh updates in range", () => {
    expect(settlementDecision({ ...base, now: d("2026-12-14T14:36:00Z"), updates: [u("2026-12-14T14:35:30Z"), u("2026-12-14T14:31:00Z")] }).action).toBe("settle");
  });
  it("waits with one fresh update, extends after an hour", () => {
    const upd = [u("2026-12-14T14:32:00Z"), u("2026-12-14T14:00:00Z")];
    expect(settlementDecision({ ...base, now: d("2026-12-14T14:40:00Z"), updates: upd }).action).toBe("wait");
    expect(settlementDecision({ ...base, now: d("2026-12-14T15:40:00Z"), updates: upd }).action).toBe("extend");
  });
  it("extends on an out of bounds move and halts after the cap", () => {
    const upd = [u("2026-12-14T14:35:30Z"), u("2026-12-14T14:31:00Z")];
    const g = { ...base, price: 40, now: d("2026-12-14T14:36:00Z"), updates: upd };
    expect(settlementDecision(g).action).toBe("extend");
    expect(settlementDecision({ ...g, extensionsUsed: 3 }).action).toBe("halt");
  });
  it("waits when the sequencer is down", () => {
    expect(settlementDecision({ ...base, now: d("2026-12-14T14:36:00Z"), sequencerUp: false, updates: [] }).action).toBe("wait");
  });
});

import { lendTick, feeBpsToPriceWad } from "../lib/lend";
import { TickLib } from "@morpho-org/midnight-sdk";
describe("lend offer tick", () => {
  it("is a tick index in range, aligned, and never pays less than asked", () => {
    for (const fee of [1, 16.5, 56, 250, 1200]) {
      const t = lendTick(fee);
      expect(t >= 0n && t <= 6744n).toBe(true);
      expect(t % 4n).toBe(0n);
      expect(TickLib.tickToPrice(t) <= feeBpsToPriceWad(fee)).toBe(true);
    }
  });
});

import { createWalletClient, custom, publicActions } from "viem";
import { base } from "viem/chains";
import { BUILDER_CODE, DATA_SUFFIX } from "../lib/builder";

describe("builder code", () => {
  it("suffix ends with the 8021 marker and carries the code", () => {
    expect(DATA_SUFFIX.endsWith("8021".repeat(8))).toBe(true);
    const hex = Buffer.from(BUILDER_CODE, "ascii").toString("hex");
    expect(DATA_SUFFIX).toBe(`0x${hex}0b00${"8021".repeat(8)}`);
  });
  it("is appended to transactions sent the way the app sends them", async () => {
    const sent: { data?: string }[] = [];
    const transport = custom({
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        if (method === "eth_chainId") return "0x2105";
        if (method === "eth_sendTransaction") { sent.push((params as { data?: string }[])[0]); return `0x${"11".repeat(32)}`; }
        if (method === "eth_estimateGas") return "0x5208";
        if (method === "eth_getTransactionCount") return "0x0";
        if (method === "eth_getBlockByNumber") return { baseFeePerGas: "0x1", number: "0x1", timestamp: "0x1" };
        if (method === "eth_maxPriorityFeePerGas" || method === "eth_gasPrice") return "0x1";
        throw new Error(`unexpected ${method}`);
      },
    });
    const account = "0x8c37000000000000000000000000000000000001" as const;
    const client = createWalletClient({ account, chain: base, transport, dataSuffix: DATA_SUFFIX }).extend(publicActions);
    await client.sendTransaction({ to: account, data: "0xdeadbeef", account, chain: base });
    expect(sent).toHaveLength(1);
    expect(sent[0].data).toBe(`0xdeadbeef${DATA_SUFFIX.slice(2)}`);
  });
});
