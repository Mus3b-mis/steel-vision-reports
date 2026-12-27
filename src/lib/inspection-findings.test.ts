import { expect, it } from "vitest";
import { inspectionFindings } from "./inspection-findings";

it("preserves inspector notes verbatim separately after the AI findings", () => {
  expect(inspectionFindings({ summary: "حالة السيارة", findings: [{ title: "خدش", detail: "الباب الأيمن" }] }, "  العميل لاحظ صوتاً عند التشغيل  "))
    .toBe("حالة السيارة\nخدش: الباب الأيمن\n\nملاحظات المفتش:\nالعميل لاحظ صوتاً عند التشغيل");
});

it("keeps the AI report without inventing inspector notes when none are entered", () => {
  expect(inspectionFindings({ summary: "لا توجد أضرار", findings: [] }, " ")).toBe("لا توجد أضرار");
});