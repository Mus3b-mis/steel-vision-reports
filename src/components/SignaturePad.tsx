import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { drawSignature, type Signature, type SignaturePoint } from "@/lib/inspection-signatures";

export function SignaturePad({ label, value, onChange, disabled = false }: {
  label: string; value: Signature; onChange: (value: Signature) => void; disabled?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<Signature>(value);
  const pointer = useRef<number | null>(null);
  current.current = value;

  function paint(strokes: Signature) {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    ctx.clearRect(0, 0, element.width, element.height);
    ctx.strokeStyle = getComputedStyle(element).color;
    drawSignature(ctx, strokes, 12, 12, element.width - 24, element.height - 24);
  }
  useEffect(() => { paint(value); }, [value]);

  function point(e: PointerEvent<HTMLCanvasElement>): SignaturePoint {
    const bounds = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - bounds.left) * e.currentTarget.width / bounds.width;
    const y = (e.clientY - bounds.top) * e.currentTarget.height / bounds.height;
    return {
      x: Math.max(0, Math.min(1, (x - 12) / (e.currentTarget.width - 24))),
      y: Math.max(0, Math.min(1, (y - 12) / (e.currentTarget.height - 24))),
    };
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    onChange(current.current);
  }

  return <div className="min-w-0 space-y-2 rounded-xl border border-border bg-secondary/25 p-3">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-bold">{label}</h3>
      <Button type="button" variant="ghost" size="sm" disabled={disabled || !value.length}
        onClick={() => { pointer.current = null; current.current = []; onChange([]); }}
        aria-label={`مسح ${label}`}>مسح</Button>
    </div>
    <canvas ref={canvas} width={600} height={220} role="img" aria-label={label}
      className={`w-full rounded-lg border border-dashed border-input bg-background text-foreground ${disabled ? "opacity-70" : "touch-none cursor-crosshair"}`}
      onPointerDown={(e) => {
        if (disabled || !e.isPrimary || e.button !== 0) return;
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = e.pointerId;
        current.current = [...current.current, [point(e)]];
        paint(current.current); onChange(current.current);
      }}
      onPointerMove={(e) => {
        if (disabled || pointer.current !== e.pointerId) return;
        const strokes = current.current;
        current.current = [...strokes.slice(0, -1), [...(strokes.at(-1) ?? []), point(e)]];
        paint(current.current); onChange(current.current);
      }}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    />
    <p className="text-xs text-muted-foreground">{value.length ? "تم إدخال التوقيع" : "وقّع بإصبعك أو بالماوس داخل المساحة"}</p>
  </div>;
}