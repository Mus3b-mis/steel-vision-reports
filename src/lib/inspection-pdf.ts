import type { OrgAsset, OrgInspection } from "./org-data";
import { resultLabels } from "./demo-data";
import { KIND_LABELS, FUEL_LABELS } from "./handover";
import { drawSignature } from "./inspection-signatures";

// Render one A4 page at a time: native canvas shaping preserves Arabic RTL,
// while bounded pages keep a 20-photo report within mobile memory limits.
export async function createInspectionPdf(
  inspection: OrgInspection,
  asset: OrgAsset | undefined,
  company: string,
  photoBlobs: Blob[],
): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  await document.fonts.load('16px "Cairo"');
  const pdf = new jsPDF({ format: "a4", compress: true });
  const width = 794, height = 1123, margin = 48, bottom = 1050;
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("تعذّر تجهيز التقرير");
  ctx.scale(2, 2);
  let y = 0, page = 1;
  function font(size = 16, bold = false) {
    ctx!.font = `${bold ? "700" : "400"} ${size}px Cairo, sans-serif`;
    ctx!.textAlign = "right";
    ctx!.direction = "rtl";
    ctx!.fillStyle = "#243443";
  }
  function start() {
    ctx!.fillStyle = "#ffffff";
    ctx!.fillRect(0, 0, width, height);
    ctx!.fillStyle = "#18313e";
    ctx!.fillRect(0, 0, width, 104);
    font(26, true); ctx!.fillStyle = "#ffffff";
    ctx!.fillText("وثيق | تقرير فحص المركبة", width - margin, 49);
    font(14); ctx!.fillStyle = "#d8e8ee";
    ctx!.fillText(company || "تقرير الفحص", width - margin, 80);
    y = 139;
  }
  function flush() {
    font(12); ctx!.fillStyle = "#667787";
    ctx!.fillText(`${inspection.id} · صفحة ${page}`, width - margin, 1090);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
  }
  function ensure(space: number) {
    if (y + space <= bottom) return;
    flush(); pdf.addPage(); page++; start();
  }
  function text(value: string, size = 16, bold = false) {
    const lineHeight = size * 1.8;
    font(size, bold);
    // Break unspaced identifiers too, so long notes never cross a page edge.
    for (const paragraph of value.split("\n")) {
      let line = "";
      const tokens = paragraph.match(/\S+\s*|\s+/g) ?? [""];
      for (const token of tokens) {
        if (ctx!.measureText(line + token).width <= width - margin * 2) {
          line += token; continue;
        }
        if (line) {
          ensure(lineHeight); font(size, bold);
          ctx!.fillText(line.trim(), width - margin, y); y += lineHeight; line = "";
        }
        for (const char of token) {
          if (ctx!.measureText(line + char).width > width - margin * 2) {
            ensure(lineHeight); font(size, bold);
            ctx!.fillText(line.trim(), width - margin, y); y += lineHeight; line = "";
          }
          line += char;
        }
      }
      ensure(lineHeight); font(size, bold);
      ctx!.fillText(line.trim(), width - margin, y); y += lineHeight;
    }
  }
  function heading(value: string) {
    ensure(85); y += 12; text(value, 19, true); y += 5;
  }
  start();
  text(inspection.assetName, 22, true);
  text(`رقم الفحص: ${inspection.id}     التاريخ: ${inspection.date}`, 14);
  text(`نوع الفحص: ${KIND_LABELS[inspection.kind]}     النتيجة: ${resultLabels[inspection.result]}`, 14);
  text(`حالة الاعتماد: ${inspection.approvalStatus === "approved" ? "معتمد" : "بانتظار الاعتماد — غير معتمد"}`, 14, true);
  text(`المفتش: ${inspection.inspector || "—"}`, 14);
  if (asset) {
    text(`اللوحة: ${asset.plate || "—"}     رقم الهيكل: ${asset.vin || "—"}`, 14);
    text(`الماركة / الموديل: ${[asset.make, asset.model, asset.year].filter(Boolean).join(" / ") || "—"}`, 14);
  }
  if (inspection.driver) text(`السائق: ${inspection.driver}`, 14);
  if (inspection.odometer != null) text(`قراءة العداد: ${inspection.odometer} كم`, 14);
  if (inspection.fuel != null) text(`مستوى الوقود: ${FUEL_LABELS[inspection.fuel] ?? "—"}`, 14);
  heading("المشاكل والملاحظات المرصودة");
  text(inspection.findings.trim() || "لا توجد ملاحظات مسجلة في هذا الفحص.");
  heading(`صور المركبة (${photoBlobs.length})`);
  if (!photoBlobs.length) text("لا توجد صور محفوظة لهذا الفحص.");
  for (const [index, blob] of photoBlobs.entries()) {
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image(); image.src = url;
      await image.decode();
      const boxWidth = width - margin * 2, boxHeight = 330;
      ensure(boxHeight + 50);
      ctx.fillStyle = "#f1f5f7";
      ctx.fillRect(margin, y, boxWidth, boxHeight);
      const scale = Math.min(boxWidth / image.naturalWidth, boxHeight / image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      ctx.drawImage(image, margin + (boxWidth - w) / 2, y + (boxHeight - h) / 2, w, h);
      y += boxHeight + 23; text(`صورة ${index + 1}`, 13); y += 10;
    } finally { URL.revokeObjectURL(url); }
  }
  ensure(240);
  heading("التوقيعات");
  const half = (width - margin * 2 - 30) / 2;
  font(17, true);
  ctx.fillText("توقيع العميل", width - margin, y);
  ctx.fillText("توقيع موظف التسليم", margin + half, y);
  ctx.strokeStyle = "#a6b5bf"; ctx.lineWidth = 1;
  ctx.strokeRect(margin, y + 18, half, 90);
  ctx.strokeRect(margin + half + 30, y + 18, half, 90);
  ctx.strokeStyle = "#243443";
  const signatures = inspection.report?.signatures;
  if (signatures) {
    drawSignature(ctx, signatures.client, margin + half + 42, y + 26, half - 24, 74);
    drawSignature(ctx, signatures.employee, margin + 12, y + 26, half - 24, 74);
  }
  y += 140;
  text("الاسم: __________________     التاريخ: __________________", 13);
  flush();
  pdf.setProperties({ title: `Watheeq inspection ${inspection.id}`, author: company || "Watheeq" });
  return pdf.output("blob");
}

export async function downloadInspectionPdf(
  inspection: OrgInspection, asset: OrgAsset | undefined, company: string,
) {
  const { supabase } = await import("@/integrations/supabase/client");
  // Download using the existing authenticated private bucket; never publish photos.
  const blobs: Blob[] = [];
  for (const path of inspection.photos) {
    const { data, error } = await supabase.storage.from("inspection-photos").download(path);
    if (error || !data) throw new Error("تعذّر تحميل إحدى صور الفحص. حاول مجددًا؛ لم يتم تنزيل تقرير ناقص.");
    blobs.push(data);
  }
  const blob = await createInspectionPdf(inspection, asset, company, blobs);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Watheeq-${inspection.id.replace(/[^\p{L}\p{N}_-]/gu, "_")}.pdf`;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}