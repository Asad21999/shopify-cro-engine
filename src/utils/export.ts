import { AuditReport } from "@/types/cro";

function download(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportJson(report: AuditReport) {
  download(JSON.stringify(report, null, 2), `cro-audit-${Date.now()}.json`, "application/json");
}

export function exportMarkdown(report: AuditReport) {
  const lines: string[] = [];
  lines.push(`# Shopify CRO Opportunity Engine Report`);
  lines.push(``);
  lines.push(`- Store: ${report.requestUrl}`);
  lines.push(`- Generated: ${report.generatedAt}`);
  lines.push(`- CRO Score: ${report.overallCroScore}`);
  lines.push(`- Revenue Opportunity: ${report.revenueOpportunityEstimate}`);
  lines.push(``);
  lines.push(`## Top Recommendations`);
  for (const rec of report.recommendations.slice(0, 20)) {
    lines.push(`### ${rec.title}`);
    lines.push(`- Category: ${rec.category}`);
    lines.push(`- Priority: ${rec.priorityScore}`);
    lines.push(`- Evidence: ${rec.evidence}`);
    lines.push(`- Explanation: ${rec.explanation}`);
    lines.push(``);
  }
  download(lines.join("\n"), `cro-audit-${Date.now()}.md`, "text/markdown");
}

export async function exportCsv(report: AuditReport) {
  const Papa = (await import("papaparse")).default;
  const csv = Papa.unparse(
    report.recommendations.map((r) => ({
      title: r.title,
      category: r.category,
      priority: r.priorityScore,
      impact: r.expectedImpact,
      confidence: r.confidence,
      effort: r.implementationEffort,
      evidence: r.evidence,
      explanation: r.explanation,
    })),
  );
  download(csv, `cro-audit-${Date.now()}.csv`, "text/csv");
}

export async function exportPdf(report: AuditReport) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  let y = 12;
  pdf.setFontSize(14);
  pdf.text("Shopify CRO Opportunity Engine Report", 10, y);
  y += 8;
  pdf.setFontSize(10);
  pdf.text(`Store: ${report.requestUrl}`, 10, y);
  y += 5;
  pdf.text(`CRO Score: ${report.overallCroScore}`, 10, y);
  y += 5;
  pdf.text(`Revenue Opportunity: ${report.revenueOpportunityEstimate}`, 10, y);
  y += 8;

  for (const rec of report.recommendations.slice(0, 12)) {
    const block = [`${rec.title} (${rec.priorityScore})`, `Evidence: ${rec.evidence}`, `Why: ${rec.explanation}`];
    const wrapped = pdf.splitTextToSize(block.join("\n"), 185);
    if (y > 260) {
      pdf.addPage();
      y = 12;
    }
    pdf.text(wrapped, 10, y);
    y += wrapped.length * 4 + 4;
  }

  pdf.save(`cro-audit-${Date.now()}.pdf`);
}
