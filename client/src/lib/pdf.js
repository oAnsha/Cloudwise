import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDateShort, formatHour, formatPct } from "./format.js";

function formatRs(amount) {
  const rounded = Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
  const hasCents = Math.abs(rounded - Math.round(rounded)) >= 0.01;
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(rounded)}`;
}

export function exportScenarioPdf(estimate, options = {}) {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const title = options.title || estimate.workload.name || "CloudWise Scenario";
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 86, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise — Workload & Cost Report", 40, 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(`Scenario: ${title}  |  Generated: ${formatDateShort(estimate.generatedAt)}`, 40, 56);
  if (options.shareUrl) {
    doc.text(`Share URL: ${options.shareUrl}`, 40, 72);
  }

  let y = 112;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Recommendation & Workload Inputs", 40, y);

  autoTable(doc, {
    startY: y + 10,
    margin: { left: 40, right: 40 },
    theme: "grid",
    headStyles: { fillColor: [29, 78, 216], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [["Metric", "Value"]],
    body: [
      ["Recommended Service Model", `${estimate.recommendation.serviceModel} (Rule ${estimate.recommendation.serviceRuleId})`],
      ["Service Rationale", estimate.recommendation.serviceReason],
      ["Recommended Deployment Model", `${estimate.recommendation.deploymentModel} (Rule ${estimate.recommendation.deploymentRuleId})`],
      ["Deployment Rationale", estimate.recommendation.deploymentReason],
      ["Lowest Monthly Option", `${estimate.recommendation.cheapestOptionLabel} (${formatRs(estimate.recommendation.cheapestOptionMonthlyCost)}/mo)`],
      [
        "Workload Profile",
        `${estimate.workload.users} users | Storage ${estimate.workload.storageGb} GB | Data-out ${estimate.workload.dataOutGb} GB | OS Control: ${estimate.workload.needsOsControl ? "Yes" : "No"} | On-Campus: ${estimate.workload.dataOnCampus ? "Yes" : "No"}`,
      ],
      [
        "Traffic Stats",
        `Peak ${estimate.trafficStats.peakRps} req/s at ${formatHour(estimate.trafficStats.peakHour)} | Avg ${estimate.trafficStats.avgRps} req/s | Peak/Avg ${estimate.trafficStats.peakToAvgRatio}x`,
      ],
      [
        "System Parameters",
        `Target Util ${Math.round(estimate.systemParameters.targetUtilisation * 100)}% | Min ${estimate.systemParameters.minInstances} | Scale-up delay ${estimate.systemParameters.scaleUpDelayHours} hr | 30-day month (720 hrs)`,
      ],
    ],
    columnStyles: { 0: { cellWidth: 165, fontStyle: "bold" } },
  });

  y = doc.lastAutoTable.finalY + 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Monthly Cost Comparison (30-day month, ABES Cloud Rate Card)", 40, y);

  autoTable(doc, {
    startY: y + 10,
    margin: { left: 40, right: 40 },
    theme: "striped",
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [["Option", "Compute / License", "Storage", "Transfer Out", "Total / Month"]],
    body: estimate.costTable.map((row) => [
      `${row.label}\n(${row.subtitle})`,
      formatRs(row.computeCost),
      formatRs(row.storageCost),
      formatRs(row.transferCost),
      formatRs(row.totalMonthlyCost),
    ]),
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", fontStyle: "bold" },
    },
  });

  y = doc.lastAutoTable.finalY + 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Elasticity Simulator & Bonus Optimizations", 40, y);

  const be = estimate.breakEven;
  autoTable(doc, {
    startY: y + 10,
    margin: { left: 40, right: 40 },
    theme: "grid",
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [["Metric", "Result"]],
    body: [
      ["Simulated Compute Tier", estimate.elasticity.modelLabel],
      [
        "Elastic vs Fixed-Peak Compute / mo",
        `${formatRs(estimate.elasticity.elasticMonthlyCompute)} vs ${formatRs(estimate.elasticity.fixedPeakMonthlyCompute)}`,
      ],
      ["Over-Provisioning Waste Avoided", formatPct(estimate.elasticity.overProvisioningWastePct)],
      ["Money Saved by Scaling / mo", formatRs(estimate.elasticity.moneySavedPerMonth)],
      [
        "SLA Breach Hours (1-hr delay)",
        estimate.elasticity.slaBreachCount === 0
          ? "0 hours"
          : `${estimate.elasticity.slaBreachCount} hr(s): ${estimate.elasticity.slaBreaches.map((b) => b.label).join(", ")}`,
      ],
      [
        "Optimal Mixed Plan (Bonus)",
        `${estimate.mixedPlan.reservedInstances} reserved + up to ${estimate.mixedPlan.peakOnDemandInstances} on-demand (${estimate.mixedPlan.vmLabel}) = ${formatRs(estimate.mixedPlan.totalMonthlyCost)}/mo`,
      ],
      [
        "On-Premise Break-Even (Bonus)",
        be.breakEvenMonthVsCheapestCloud !== null
          ? `Month ${be.breakEvenMonthVsCheapestCloud} vs ${be.cheapestCloudLabel}`
          : `Beyond ${be.horizonMonths} months vs ${be.cheapestCloudLabel}`,
      ],
    ],
    columnStyles: { 0: { cellWidth: 195, fontStyle: "bold" } },
  });

  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`4. Hourly Elasticity Log — ${estimate.elasticity.modelLabel}`, 40, 46);

  autoTable(doc, {
    startY: 58,
    margin: { left: 40, right: 40 },
    theme: "striped",
    headStyles: { fillColor: [29, 78, 216], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    head: [["Hour", "Req/s", "Needed", "Serving", "Fixed Peak", "Util %", "Status"]],
    body: estimate.elasticity.hourly.map((h) => [
      h.label,
      String(h.rps),
      String(h.neededInstances),
      String(h.servingInstances),
      String(h.fixedPeakInstances),
      formatPct(h.utilisationPct),
      h.isSlaBreach ? `SLA BREACH (-${h.shortfallInstances})` : "OK",
    ]),
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 6 && String(data.cell.raw).startsWith("SLA")) {
        data.cell.styles.textColor = [185, 28, 28];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "scenario";
  doc.save(`cloudwise-${slug}.pdf`);
}
