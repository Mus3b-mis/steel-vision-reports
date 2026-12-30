export type SignaturePoint = { x: number; y: number };
export type Signature = SignaturePoint[][];
export type InspectionSignatures = { client: Signature; employee: Signature };

export function emptySignatures(): InspectionSignatures {
  return { client: [], employee: [] };
}

// Shared normalized coordinates keep the screen and PDF identical at any size.
export function drawSignature(
  ctx: CanvasRenderingContext2D, strokes: Signature,
  x: number, y: number, width: number, height: number,
) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
  ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const stroke of strokes) {
    const first = stroke[0];
    if (!first) continue;
    ctx.beginPath(); ctx.moveTo(x + first.x * width, y + first.y * height);
    if (stroke.length === 1) ctx.lineTo(x + first.x * width + 0.1, y + first.y * height);
    for (const point of stroke.slice(1)) ctx.lineTo(x + point.x * width, y + point.y * height);
    ctx.stroke();
  }
  ctx.restore();
}