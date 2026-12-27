export function inspectionFindings(
  report: { summary: string; findings: { title: string; detail: string }[] },
  notes: string,
) {
  const analysis = [report.summary, ...report.findings.map((f) => `${f.title}: ${f.detail}`)].join("\n");
  return notes.trim() ? `${analysis}\n\nملاحظات المفتش:\n${notes.trim()}` : analysis;
}