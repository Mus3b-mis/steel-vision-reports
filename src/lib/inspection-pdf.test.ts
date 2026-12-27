import { afterEach, expect, it, vi } from "vitest";
import type { OrgInspection } from "./org-data";
import { downloadInspectionPdf } from "./inspection-pdf";

const { download } = vi.hoisted(() => ({ download: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ download }) } },
}));
afterEach(() => vi.resetAllMocks());

it("does not export an incomplete report when a private photo cannot be downloaded", async () => {
  download.mockResolvedValueOnce({ data: new Blob(["photo"]), error: null });
  download.mockResolvedValueOnce({ data: null, error: new Error("storage unavailable") });
  const inspection = { photos: ["org/inspection/1.jpg", "org/inspection/2.jpg"] } as OrgInspection;
  await expect(downloadInspectionPdf(inspection, undefined, "")).rejects.toThrow("لم يتم تنزيل تقرير ناقص");
  expect(download).toHaveBeenCalledTimes(2);
  expect(download).toHaveBeenNthCalledWith(2, "org/inspection/2.jpg");
});