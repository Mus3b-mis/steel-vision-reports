import { expect, it, vi } from "vitest";
import { drawSignature, emptySignatures } from "./inspection-signatures";

it("renders signature coordinates inside the PDF signature box", () => {
  const ctx = { save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), rect: vi.fn(), clip: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() };
  drawSignature(ctx as unknown as CanvasRenderingContext2D, [[{ x: 0, y: 0 }, { x: 1, y: 1 }]], 10, 20, 300, 90);
  expect(ctx.moveTo).toHaveBeenCalledWith(10, 20);
  expect(ctx.lineTo).toHaveBeenCalledWith(310, 110);
  expect(ctx.rect).toHaveBeenCalledWith(10, 20, 300, 90);
  expect(ctx.stroke).toHaveBeenCalledTimes(1);
});

it("starts each new inspection with separate empty client and employee signatures", () => {
  const first = emptySignatures();
  first.client.push([{ x: 0.5, y: 0.5 }]);
  expect(first.employee).toEqual([]);
  expect(emptySignatures()).toEqual({ client: [], employee: [] });
});