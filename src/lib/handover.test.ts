import { describe, it, expect } from "vitest";
import { activeCheckoutForAsset, canCheckInAsset, canCheckOutAsset, tripDistance, type HandoverRecord } from "./handover";

function handover(kind: HandoverRecord["kind"], createdAt: string, approvalStatus: HandoverRecord["approvalStatus"] = "approved"): HandoverRecord {
  return { assetId: "V-1", assetName: "تويوتا", kind, approvalStatus, createdAt, driver: "أحمد", odometer: 1000 };
}

describe("asset checkin eligibility", () => {
  it("allows checkin after an approved checkout", () => {
    const checkout = activeCheckoutForAsset([handover("checkout", "2026-01-01")], "V-1", "تويوتا");
    expect(canCheckInAsset({ assetType: "vehicle" }, checkout)).toBe(true);
  });
  it("rejects checkin when the vehicle was never checked out", () => {
    expect(canCheckInAsset({ assetType: "vehicle" }, null)).toBe(false);
  });
  it("rejects a second checkin after the checkout was closed", () => {
    const rows = [handover("checkin", "2026-01-02"), handover("checkout", "2026-01-01")];
    expect(activeCheckoutForAsset(rows, "V-1", "تويوتا")).toBeNull();
  });
  it("does not treat a pending checkout as a handover", () => {
    expect(activeCheckoutForAsset([handover("checkout", "2026-01-01", "pending")], "V-1", "تويوتا")).toBeNull();
  });
  it.each(["equipment", "other"])("allows checkin for %s after approved checkout", (assetType) => {
    const checkout = handover("checkout", "2026-01-01");
    expect(canCheckInAsset({ assetType }, checkout)).toBe(true);
  });
  it.each(["vehicle", "equipment", "other"])("rejects checkin for %s without checkout", (assetType) => {
    expect(canCheckInAsset({ assetType }, null)).toBe(false);
  });
  it("requires a selected asset", () => {
    expect(canCheckInAsset(null, handover("checkout", "2026-01-01"))).toBe(false);
  });
});

describe("asset checkout eligibility", () => {
  it.each(["vehicle", "equipment", "other"])("allows checkout for registered %s", (assetType) => {
    expect(canCheckOutAsset({ assetType }, null)).toBe(true);
  });
  it("excludes an asset already checked out", () => {
    expect(canCheckOutAsset({ assetType: "equipment" }, handover("checkout", "2026-01-01"))).toBe(false);
  });
  it("requires a selected asset", () => expect(canCheckOutAsset(null, null)).toBe(false));
});

describe("tripDistance", () => {
  it("subtracts checkout from checkin odometer", () => expect(tripDistance(1000, 1250)).toBe(250));
  it("rejects a lower checkin reading", () => expect(tripDistance(1000, 900)).toBeNull());
  it("is unknown without readings", () => expect(tripDistance(null, 900)).toBeNull());
});
