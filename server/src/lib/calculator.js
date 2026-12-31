import { CLOUDWISE_CONFIG, IAAS_SIZES } from "../config/cloudwise.js";

function round2(n) {
  return Math.round(n * 100) / 100;
}

function formatHour(hour) {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  return `${String(h).padStart(2, "0")}:00`;
}

function formatINRSmart(amount) {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  const hasCents = Math.abs(rounded - Math.round(rounded)) >= 0.01;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(rounded);
}

/**
 * Exact Page 1 formula:
 * instances needed = ceiling(req/s ÷ (instance capacity × target utilisation)),
 * never below minimum instances (1).
 */
export function computeInstancesNeeded(rps, capacityRps) {
  const { targetUtilisation, minInstances } = CLOUDWISE_CONFIG.system;
  const effectiveCapacity = capacityRps * targetUtilisation;
  const safeRps = Math.max(0, rps);
  if (safeRps === 0) return minInstances;
  const ratio = Number((safeRps / effectiveCapacity).toFixed(10));
  return Math.max(minInstances, Math.ceil(ratio));
}

export function computeTrafficStats(curve) {
  let peakRps = -Infinity;
  let peakHour = 0;
  let minRps = Infinity;
  let sum = 0;

  for (let h = 0; h < curve.length; h++) {
    const val = Math.max(0, curve[h]);
    sum += val;
    if (val > peakRps) {
      peakRps = val;
      peakHour = h;
    }
    if (val < minRps) {
      minRps = val;
    }
  }

  const avgRps = sum / curve.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  return {
    peakRps: round2(peakRps),
    peakHour,
    minRps: round2(minRps),
    avgRps: round2(avgRps),
    peakToAvgRatio: round2(peakToAvgRatio),
    totalDailyRequests: Math.round(sum * 3600),
  };
}

export function simulateElasticity(curve, modelKey, modelLabel, unitPricePerHour, capacityRps) {
  const { targetUtilisation, scaleUpDelayHours, daysPerMonth, minInstances } =
    CLOUDWISE_CONFIG.system;
  const effectiveCapacityPerInstance = capacityRps * targetUtilisation;
  const needed = curve.map((rps) => computeInstancesNeeded(rps, capacityRps));
  const peakInstances = Math.max(...needed);
  const minNeededInstances = Math.min(...needed);
  const peakRps = Math.max(...curve);
  const avgRps = curve.reduce((a, b) => a + b, 0) / curve.length;

  const hourly = [];
  const slaBreaches = [];

  let totalElasticInstanceHoursPerDay = 0;
  let totalPreWarmedHoursPerDay = 0;
  const totalFixedInstanceHoursPerDay = peakInstances * curve.length;

  for (let h = 0; h < curve.length; h++) {
    const rps = Math.max(0, curve[h]);
    const target = needed[h];

    // Reactive scaling with configured scale-up delay
    let serving = target;
    for (let lag = 1; lag <= scaleUpDelayHours; lag++) {
      const prevHour = (h - lag + curve.length) % curve.length;
      serving = Math.min(serving, needed[prevHour]);
    }
    serving = Math.max(minInstances, serving);

    // Predictive pre-warming: launch `scaleUpDelayHours` early so all `target` instances are ready
    let preWarmedLaunched = target;
    for (let ahead = 1; ahead <= scaleUpDelayHours; ahead++) {
      const futureHour = (h + ahead) % curve.length;
      preWarmedLaunched = Math.max(preWarmedLaunched, needed[futureHour]);
    }
    totalPreWarmedHoursPerDay += preWarmedLaunched;

    const effectiveCapacityRps = serving * capacityRps;
    const safeCapacityRps = round2(serving * effectiveCapacityPerInstance);
    const utilisationPct = effectiveCapacityRps > 0 ? round2((rps / effectiveCapacityRps) * 100) : 0;
    const isSlaBreach = serving < target;
    const shortfallInstances = Math.max(0, target - serving);
    const excessRps = isSlaBreach ? round2(Math.max(0, rps - safeCapacityRps)) : 0;

    const hourlyCostElastic = round2(target * unitPricePerHour);
    const hourlyCostFixed = round2(peakInstances * unitPricePerHour);
    totalElasticInstanceHoursPerDay += target;

    const label = formatHour(h);
    hourly.push({
      hour: h,
      label,
      rps: round2(rps),
      neededInstances: target,
      servingInstances: serving,
      preWarmedLaunchedInstances: preWarmedLaunched,
      preWarmedServingInstances: target,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps: round2(effectiveCapacityRps),
      safeCapacityRps,
      utilisationPct,
      isSlaBreach,
      shortfallInstances,
      excessRps,
      hourlyCostElastic,
      hourlyCostFixed,
    });

    if (isSlaBreach) {
      const prevLabel = formatHour((h - 1 + curve.length) % curve.length);
      slaBreaches.push({
        hour: h,
        label,
        rps: round2(rps),
        neededInstances: target,
        servingInstances: serving,
        shortfallInstances,
        safeCapacityRps,
        excessRps,
        utilisationPct,
        reason: `Traffic jumped from ${prevLabel} requiring ${target} instance(s), but only ${serving} instance(s) are ready due to the ${scaleUpDelayHours}-hour scale-up delay (+${excessRps} req/s above ${Math.round(targetUtilisation * 100)}% target).`,
      });
    }
  }

  const wasteHours = totalFixedInstanceHoursPerDay - totalElasticInstanceHoursPerDay;
  const overProvisioningWastePct =
    totalFixedInstanceHoursPerDay > 0 ? round2((wasteHours / totalFixedInstanceHoursPerDay) * 100) : 0;
  const elasticMonthlyCompute = round2(totalElasticInstanceHoursPerDay * unitPricePerHour * daysPerMonth);
  const fixedPeakMonthlyCompute = round2(totalFixedInstanceHoursPerDay * unitPricePerHour * daysPerMonth);
  const moneySavedPerMonth = round2(fixedPeakMonthlyCompute - elasticMonthlyCompute);

  const preWarmedMonthlyCompute = round2(totalPreWarmedHoursPerDay * unitPricePerHour * daysPerMonth);
  const preWarmExtraMonthlyCost = round2(preWarmedMonthlyCompute - elasticMonthlyCompute);
  const preWarmWasteAvoidedPct =
    totalFixedInstanceHoursPerDay > 0
      ? round2(((totalFixedInstanceHoursPerDay - totalPreWarmedHoursPerDay) / totalFixedInstanceHoursPerDay) * 100)
      : 0;

  return {
    modelKey,
    modelLabel,
    unitPricePerHour,
    capacityRps,
    effectiveCapacityPerInstance: round2(effectiveCapacityPerInstance),
    peakRps: round2(peakRps),
    avgRps: round2(avgRps),
    peakInstances,
    minNeededInstances,
    totalElasticInstanceHoursPerDay,
    totalFixedInstanceHoursPerDay,
    overProvisioningWastePct,
    elasticMonthlyCompute,
    fixedPeakMonthlyCompute,
    moneySavedPerMonth,
    preWarmedMonthlyCompute,
    preWarmExtraMonthlyCost,
    preWarmWasteAvoidedPct,
    preWarmSavingsVsFixed: round2(fixedPeakMonthlyCompute - preWarmedMonthlyCompute),
    slaBreachCount: slaBreaches.length,
    slaBreaches,
    hourly,
  };
}

/**
 * Bonus feature: exact optimizer for Mixed Plan
 * (Reserved base instances across 720 hrs + On-Demand burst for peaks).
 */
export function optimizeMixedPlan(
  curve,
  storageCost,
  transferCost,
  preferredSize,
  baselineOnDemandTotal,
  baselineReservedTotal
) {
  const { daysPerMonth, hoursPerMonth } = CLOUDWISE_CONFIG.system;
  const { reservedDiscount } = CLOUDWISE_CONFIG.rates;
  const candidateSizes =
    preferredSize === "auto" ? IAAS_SIZES : [CLOUDWISE_CONFIG.rates.iaas[preferredSize]];

  let best = null;

  for (const tier of candidateSizes) {
    const needed = curve.map((rps) => computeInstancesNeeded(rps, tier.capacityRps));
    const peak = Math.max(...needed);
    const reservedRate = tier.pricePerHour * (1 - reservedDiscount);

    const candidates = [];
    for (let r = 0; r <= peak; r++) {
      const reservedMonthlyCost = round2(r * hoursPerMonth * reservedRate);
      let onDemandHoursPerDay = 0;
      for (const n of needed) {
        onDemandHoursPerDay += Math.max(0, n - r);
      }
      const onDemandMonthlyCost = round2(onDemandHoursPerDay * daysPerMonth * tier.pricePerHour);
      const computeCost = round2(reservedMonthlyCost + onDemandMonthlyCost);

      candidates.push({
        reservedInstances: r,
        reservedMonthlyCost,
        onDemandMonthlyCost,
        computeCost,
      });
    }

    let tierBest = candidates[0];
    for (const c of candidates) {
      if (c.computeCost < tierBest.computeCost) {
        tierBest = c;
      }
    }

    if (!best || tierBest.computeCost < best.computeCost) {
      best = {
        tier,
        reservedCount: tierBest.reservedInstances,
        reservedMonthlyCost: tierBest.reservedMonthlyCost,
        onDemandMonthlyCost: tierBest.onDemandMonthlyCost,
        computeCost: tierBest.computeCost,
        needed,
        candidates,
      };
    }
  }

  const reservedRatePerHour = round2(best.tier.pricePerHour * (1 - reservedDiscount));
  const peakOnDemandInstances = Math.max(
    0,
    ...best.needed.map((n) => Math.max(0, n - best.reservedCount))
  );
  const totalMonthlyCost = round2(best.computeCost + storageCost + transferCost);

  return {
    vmSize: best.tier.key,
    vmLabel: best.tier.label,
    specs: best.tier.specs,
    capacityRps: best.tier.capacityRps,
    reservedInstances: best.reservedCount,
    peakOnDemandInstances,
    reservedRatePerHour,
    onDemandRatePerHour: best.tier.pricePerHour,
    reservedMonthlyCost: best.reservedMonthlyCost,
    onDemandMonthlyCost: best.onDemandMonthlyCost,
    computeCost: best.computeCost,
    storageCost: round2(storageCost),
    transferCost: round2(transferCost),
    totalMonthlyCost,
    savingsVsOnDemand: round2(baselineOnDemandTotal - totalMonthlyCost),
    savingsVsReserved: round2(baselineReservedTotal - totalMonthlyCost),
    hourly: curve.map((rps, h) => {
      const n = best.needed[h];
      return {
        hour: h,
        label: formatHour(h),
        rps: round2(rps),
        neededInstances: n,
        reservedUsed: Math.min(best.reservedCount, n),
        onDemandUsed: Math.max(0, n - best.reservedCount),
      };
    }),
    candidates: best.candidates,
  };
}

function findBreakEvenMonth(upfrontCapex, onPremMonthlyOpex, cloudMonthlyCost, horizonMonths) {
  for (let m = 1; m <= horizonMonths; m++) {
    if (upfrontCapex + m * onPremMonthlyOpex <= m * cloudMonthlyCost) {
      return m;
    }
  }
  return null;
}

export function buildBreakEven(
  serversNeeded,
  onDemandIaasMonthly,
  reservedIaasMonthly,
  paasMonthly,
  mixedPlanMonthly
) {
  const { oneTimeCost, monthlyPowerUpkeep } = CLOUDWISE_CONFIG.rates.onPremise;
  const horizonMonths = CLOUDWISE_CONFIG.system.breakEvenHorizonMonths;

  const onPremUpfrontCapex = round2(serversNeeded * oneTimeCost);
  const onPremMonthlyOpex = round2(serversNeeded * monthlyPowerUpkeep);

  const cloudOptions = [
    { label: "On-Demand IaaS", monthly: onDemandIaasMonthly },
    { label: "Reserved IaaS", monthly: reservedIaasMonthly },
    { label: "PaaS", monthly: paasMonthly },
    { label: "Mixed Plan (Reserved + On-Demand)", monthly: mixedPlanMonthly },
  ].sort((a, b) => a.monthly - b.monthly);

  const cheapest = cloudOptions[0];
  const series = [];
  for (let m = 0; m <= horizonMonths; m++) {
    series.push({
      month: m,
      onPremiseCumulative: round2(onPremUpfrontCapex + m * onPremMonthlyOpex),
      onDemandIaasCumulative: round2(m * onDemandIaasMonthly),
      reservedIaasCumulative: round2(m * reservedIaasMonthly),
      paasCumulative: round2(m * paasMonthly),
      mixedPlanCumulative: round2(m * mixedPlanMonthly),
    });
  }

  return {
    serversNeeded,
    onPremUpfrontCapex,
    onPremMonthlyOpex,
    horizonMonths,
    cheapestCloudLabel: cheapest.label,
    cheapestCloudMonthly: cheapest.monthly,
    breakEvenMonthVsCheapestCloud: findBreakEvenMonth(
      onPremUpfrontCapex,
      onPremMonthlyOpex,
      cheapest.monthly,
      horizonMonths
    ),
    breakEvenMonthVsOnDemandIaas: findBreakEvenMonth(
      onPremUpfrontCapex,
      onPremMonthlyOpex,
      onDemandIaasMonthly,
      horizonMonths
    ),
    breakEvenMonthVsReservedIaas: findBreakEvenMonth(
      onPremUpfrontCapex,
      onPremMonthlyOpex,
      reservedIaasMonthly,
      horizonMonths
    ),
    breakEvenMonthVsPaaS: findBreakEvenMonth(
      onPremUpfrontCapex,
      onPremMonthlyOpex,
      paasMonthly,
      horizonMonths
    ),
    breakEvenMonthVsMixed: findBreakEvenMonth(
      onPremUpfrontCapex,
      onPremMonthlyOpex,
      mixedPlanMonthly,
      horizonMonths
    ),
    series,
  };
}

function buildRecommendation(workload, trafficStats, costs) {
  const { paasNearCostTolerance, spikyPeakToAvgThreshold, hybridPeakToAvgThreshold } =
    CLOUDWISE_CONFIG.rules;

  const cheapestCloudCompare = Math.min(
    costs.onDemandIaas.totalMonthlyCost,
    costs.reservedIaas.totalMonthlyCost,
    costs.paas.totalMonthlyCost
  );

  const r1Matched = workload.needsOsControl;
  const r2Matched =
    !workload.needsOsControl &&
    !workload.dataOnCampus &&
    costs.saas.totalMonthlyCost <= cheapestCloudCompare;
  const r3Matched =
    !workload.needsOsControl &&
    (costs.paas.totalMonthlyCost <= costs.onDemandIaas.totalMonthlyCost * paasNearCostTolerance ||
      trafficStats.peakToAvgRatio >= spikyPeakToAvgThreshold);

  let serviceModel;
  let serviceRuleId;
  let serviceReason;

  if (r1Matched) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    serviceReason = `OS-level control is required, so you need direct VM access (SSH, custom kernels/packages). Best elastic IaaS is ${formatINRSmart(costs.onDemandIaas.totalMonthlyCost)}/mo (or ${formatINRSmart(costs.mixedPlan.totalMonthlyCost)}/mo with a reserved+on-demand mix).`;
  } else if (r2Matched) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    serviceReason = `No OS-level control or on-campus lock-in is needed, and SaaS (${formatINRSmart(costs.saas.totalMonthlyCost)}/mo for ${workload.users} user${workload.users === 1 ? "" : "s"}) is cheaper than or equal to the lowest IaaS/PaaS option (${formatINRSmart(cheapestCloudCompare)}/mo) with zero infrastructure management.`;
  } else if (r3Matched) {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    const ratioNote =
      trafficStats.peakToAvgRatio >= spikyPeakToAvgThreshold
        ? `traffic is spiky (peak/avg ${trafficStats.peakToAvgRatio}x ≥ ${spikyPeakToAvgThreshold}x)`
        : `PaaS (${formatINRSmart(costs.paas.totalMonthlyCost)}/mo) is within ${Math.round((paasNearCostTolerance - 1) * 100)}% of elastic IaaS (${formatINRSmart(costs.onDemandIaas.totalMonthlyCost)}/mo)`;
    serviceReason = `No OS-level control is required and ${ratioNote}. PaaS scales cleanly one 150 req/s instance at a time while offloading OS patching and runtime operations.`;
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "S4";
    serviceReason = `Workload is steady (peak/avg ${trafficStats.peakToAvgRatio}x < ${spikyPeakToAvgThreshold}x) and IaaS (${formatINRSmart(costs.onDemandIaas.totalMonthlyCost)}/mo elastic, ${formatINRSmart(costs.reservedIaas.totalMonthlyCost)}/mo reserved) beats PaaS (${formatINRSmart(costs.paas.totalMonthlyCost)}/mo) by more than ${Math.round((paasNearCostTolerance - 1) * 100)}%.`;
  }

  const d1Matched = workload.dataOnCampus && trafficStats.peakToAvgRatio >= hybridPeakToAvgThreshold;
  const d2Matched = workload.dataOnCampus && !d1Matched;
  const d3Matched = !workload.dataOnCampus && Boolean(workload.sharedConsortium);

  let deploymentModel;
  let deploymentRuleId;
  let deploymentReason;

  if (d1Matched) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D1";
    deploymentReason = `Data must stay on campus, yet traffic is spiky (peak/avg ${trafficStats.peakToAvgRatio}x ≥ ${hybridPeakToAvgThreshold}x, peaking at ${trafficStats.peakRps} req/s). Keep sensitive records on private campus servers while bursting stateless web traffic to public cloud.`;
  } else if (d2Matched) {
    deploymentModel = "Private";
    deploymentRuleId = "D2";
    deploymentReason = `Data must stay on campus and traffic is predictable (peak/avg ${trafficStats.peakToAvgRatio}x < ${hybridPeakToAvgThreshold}x), so dedicated campus private infrastructure ensures full data residency without burst complexity.`;
  } else if (d3Matched) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason = `No single-campus lock-in is required and the workload is shared across partner colleges/academic consortium members, matching a Community cloud governance model.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason = `Data does not have to stay on campus and no consortium sharing is specified, so Public cloud delivers ₹0 upfront CapEx and instant pay-as-you-go elasticity.`;
  }

  const allOptions = [
    costs.onDemandIaas,
    costs.reservedIaas,
    costs.paas,
    costs.saas,
    costs.onPremise,
    costs.mixedPlan,
  ];
  const cheapestOverall = [...allOptions].sort((a, b) => a.totalMonthlyCost - b.totalMonthlyCost)[0];

  const ruleEvaluations = [
    {
      id: "S1",
      category: "service",
      label: "OS-level control required",
      conditionSummary: "needsOsControl == true",
      outcome: "IaaS",
      matched: r1Matched,
      selected: serviceRuleId === "S1",
      evidence: `needsOsControl = ${workload.needsOsControl}`,
    },
    {
      id: "S2",
      category: "service",
      label: "SaaS lowest-cost fit",
      conditionSummary: "!needsOsControl && !dataOnCampus && SaaS <= min(IaaS, Reserved, PaaS)",
      outcome: "SaaS",
      matched: r2Matched,
      selected: serviceRuleId === "S2",
      evidence: `SaaS ${formatINRSmart(costs.saas.totalMonthlyCost)} vs ${formatINRSmart(cheapestCloudCompare)} (onCampus=${workload.dataOnCampus})`,
    },
    {
      id: "S3",
      category: "service",
      label: "Spiky or near-cost PaaS",
      conditionSummary: `PaaS <= ${Math.round(paasNearCostTolerance * 100)}% IaaS || peak/avg >= ${spikyPeakToAvgThreshold}x`,
      outcome: "PaaS",
      matched: r3Matched,
      selected: serviceRuleId === "S3",
      evidence: `PaaS ${formatINRSmart(costs.paas.totalMonthlyCost)} vs ${formatINRSmart(costs.onDemandIaas.totalMonthlyCost * paasNearCostTolerance)}; peak/avg=${trafficStats.peakToAvgRatio}x`,
    },
    {
      id: "S4",
      category: "service",
      label: "Steady load default",
      conditionSummary: "Fallback when S1–S3 do not match",
      outcome: "IaaS",
      matched: serviceRuleId === "S4",
      selected: serviceRuleId === "S4",
      evidence: `Steady load (${trafficStats.peakToAvgRatio}x) favors IaaS`,
    },
    {
      id: "D1",
      category: "deployment",
      label: "On-campus + spiky burst",
      conditionSummary: `dataOnCampus && peak/avg >= ${hybridPeakToAvgThreshold}x`,
      outcome: "Hybrid",
      matched: d1Matched,
      selected: deploymentRuleId === "D1",
      evidence: `onCampus=${workload.dataOnCampus}, peak/avg=${trafficStats.peakToAvgRatio}x`,
    },
    {
      id: "D2",
      category: "deployment",
      label: "On-campus + steady load",
      conditionSummary: `dataOnCampus && peak/avg < ${hybridPeakToAvgThreshold}x`,
      outcome: "Private",
      matched: d2Matched,
      selected: deploymentRuleId === "D2",
      evidence: `onCampus=${workload.dataOnCampus}, peak/avg=${trafficStats.peakToAvgRatio}x`,
    },
    {
      id: "D3",
      category: "deployment",
      label: "Shared academic consortium",
      conditionSummary: "!dataOnCampus && sharedConsortium == true",
      outcome: "Community",
      matched: d3Matched,
      selected: deploymentRuleId === "D3",
      evidence: `sharedConsortium=${Boolean(workload.sharedConsortium)}`,
    },
    {
      id: "D4",
      category: "deployment",
      label: "Default elastic cloud",
      conditionSummary: "Fallback when D1–D3 do not match",
      outcome: "Public",
      matched: deploymentRuleId === "D4",
      selected: deploymentRuleId === "D4",
      evidence: "No campus residency or consortium flag",
    },
  ];

  return {
    serviceModel,
    serviceReason,
    serviceRuleId,
    deploymentModel,
    deploymentReason,
    deploymentRuleId,
    cheapestOptionId: cheapestOverall.id,
    cheapestOptionLabel: cheapestOverall.label,
    cheapestOptionMonthlyCost: cheapestOverall.totalMonthlyCost,
    ruleEvaluations,
  };
}

export function calculateEstimate(input) {
  const curve = input.trafficCurve.map((v) => Math.max(0, Number(v) || 0));
  if (curve.length !== 24) {
    throw new Error("trafficCurve must contain exactly 24 hourly values");
  }

  const preferredVmSize = input.preferredVmSize ?? "auto";
  const normalizedWorkload = {
    name: input.name?.trim() || "Custom Workload",
    users: Math.max(1, Math.round(input.users)),
    trafficCurve: curve,
    storageGb: Math.max(0, Number(input.storageGb) || 0),
    dataOutGb: Math.max(0, Number(input.dataOutGb) || 0),
    needsOsControl: Boolean(input.needsOsControl),
    dataOnCampus: Boolean(input.dataOnCampus),
    sharedConsortium: Boolean(input.sharedConsortium),
    preferredVmSize,
  };

  const { daysPerMonth, hoursPerMonth, targetUtilisation, minInstances, scaleUpDelayHours } =
    CLOUDWISE_CONFIG.system;
  const { storagePerGbMonth, dataTransferOutPerGb, reservedDiscount, paas, saas, onPremise } =
    CLOUDWISE_CONFIG.rates;

  const trafficStats = computeTrafficStats(curve);
  const storageCost = round2(normalizedWorkload.storageGb * storagePerGbMonth);
  const transferCost = round2(normalizedWorkload.dataOutGb * dataTransferOutPerGb);

  const iaasSizes = IAAS_SIZES.map((tier) => {
    const needed = curve.map((rps) => computeInstancesNeeded(rps, tier.capacityRps));
    const peakInstances = Math.max(...needed);
    const elasticHoursPerDay = needed.reduce((a, b) => a + b, 0);
    const fixedHoursPerDay = peakInstances * curve.length;
    const reservedRate = round2(tier.pricePerHour * (1 - reservedDiscount));

    const elasticComputeMonthly = round2(elasticHoursPerDay * daysPerMonth * tier.pricePerHour);
    const fixedPeakComputeMonthly = round2(fixedHoursPerDay * daysPerMonth * tier.pricePerHour);
    const reservedComputeMonthly = round2(peakInstances * hoursPerMonth * reservedRate);

    return {
      size: tier.key,
      label: tier.label,
      specs: tier.specs,
      capacityRps: tier.capacityRps,
      onDemandRate: tier.pricePerHour,
      reservedRate,
      peakInstances,
      elasticInstanceHoursPerDay: elasticHoursPerDay,
      fixedPeakInstanceHoursPerDay: fixedHoursPerDay,
      elasticComputeMonthly,
      fixedPeakComputeMonthly,
      reservedComputeMonthly,
      elasticTotalMonthly: round2(elasticComputeMonthly + storageCost + transferCost),
      reservedTotalMonthly: round2(reservedComputeMonthly + storageCost + transferCost),
    };
  });

  const bestOnDemandDetail =
    preferredVmSize === "auto"
      ? [...iaasSizes].sort((a, b) => a.elasticComputeMonthly - b.elasticComputeMonthly)[0]
      : iaasSizes.find((d) => d.size === preferredVmSize);

  const bestReservedDetail =
    preferredVmSize === "auto"
      ? [...iaasSizes].sort((a, b) => a.reservedComputeMonthly - b.reservedComputeMonthly)[0]
      : iaasSizes.find((d) => d.size === preferredVmSize);

  const elasticityByModel = {
    "iaas-small": simulateElasticity(
      curve,
      "iaas-small",
      "IaaS VM Small (100 req/s)",
      CLOUDWISE_CONFIG.rates.iaas.small.pricePerHour,
      CLOUDWISE_CONFIG.rates.iaas.small.capacityRps
    ),
    "iaas-medium": simulateElasticity(
      curve,
      "iaas-medium",
      "IaaS VM Medium (200 req/s)",
      CLOUDWISE_CONFIG.rates.iaas.medium.pricePerHour,
      CLOUDWISE_CONFIG.rates.iaas.medium.capacityRps
    ),
    "iaas-large": simulateElasticity(
      curve,
      "iaas-large",
      "IaaS VM Large (400 req/s)",
      CLOUDWISE_CONFIG.rates.iaas.large.pricePerHour,
      CLOUDWISE_CONFIG.rates.iaas.large.capacityRps
    ),
    paas: simulateElasticity(
      curve,
      "paas",
      "PaaS App Instance (150 req/s)",
      paas.pricePerHour,
      paas.capacityRps
    ),
  };

  const primaryElasticity = elasticityByModel[`iaas-${bestOnDemandDetail.size}`];
  const simPaas = elasticityByModel.paas;

  const onDemandIaas = {
    id: "iaas-on-demand",
    label: "On-Demand IaaS",
    serviceModel: "IaaS",
    subtitle: `${bestOnDemandDetail.label} · elastic, peak ${bestOnDemandDetail.peakInstances} VM(s)`,
    computeCost: bestOnDemandDetail.elasticComputeMonthly,
    storageCost,
    transferCost,
    totalMonthlyCost: bestOnDemandDetail.elasticTotalMonthly,
    meta: {
      vmSize: bestOnDemandDetail.size,
      vmLabel: bestOnDemandDetail.label,
      instanceCountPeak: bestOnDemandDetail.peakInstances,
      fixedPeakMonthlyCompute: bestOnDemandDetail.fixedPeakComputeMonthly,
      effectiveHourlyRate: bestOnDemandDetail.onDemandRate,
    },
  };

  const reservedIaas = {
    id: "iaas-reserved",
    label: "Reserved IaaS",
    serviceModel: "IaaS",
    subtitle: `${bestReservedDetail.label} · 40% off, ${bestReservedDetail.peakInstances} VM(s) × 720 hrs`,
    computeCost: bestReservedDetail.reservedComputeMonthly,
    storageCost,
    transferCost,
    totalMonthlyCost: bestReservedDetail.reservedTotalMonthly,
    meta: {
      vmSize: bestReservedDetail.size,
      vmLabel: bestReservedDetail.label,
      instanceCountPeak: bestReservedDetail.peakInstances,
      effectiveHourlyRate: bestReservedDetail.reservedRate,
    },
  };

  const paasOption = {
    id: "paas",
    label: "PaaS App Instance",
    serviceModel: "PaaS",
    subtitle: `150 req/s each · elastic, peak ${simPaas.peakInstances} instance(s)`,
    computeCost: simPaas.elasticMonthlyCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(simPaas.elasticMonthlyCompute + storageCost + transferCost),
    meta: {
      instanceCountPeak: simPaas.peakInstances,
      fixedPeakMonthlyCompute: simPaas.fixedPeakMonthlyCompute,
      effectiveHourlyRate: paas.pricePerHour,
    },
  };

  const saasCompute = round2(normalizedWorkload.users * saas.pricePerUserPerMonth);
  const saasOption = {
    id: "saas",
    label: "SaaS Subscription",
    serviceModel: "SaaS",
    subtitle: `${normalizedWorkload.users} users × ₹${saas.pricePerUserPerMonth}/user/mo · unlimited`,
    computeCost: saasCompute,
    storageCost: 0,
    transferCost: 0,
    totalMonthlyCost: saasCompute,
    meta: {
      storageNote: "Bundled in per-user SaaS plan",
      transferNote: "Bundled in per-user SaaS plan",
    },
  };

  const onPremServers = computeInstancesNeeded(trafficStats.peakRps, onPremise.capacityRps);
  const amortizedCapex = round2((onPremServers * onPremise.oneTimeCost) / onPremise.amortizationMonths);
  const powerUpkeep = round2(onPremServers * onPremise.monthlyPowerUpkeep);
  const onPremCompute = round2(amortizedCapex + powerUpkeep);
  const onPremOption = {
    id: "on-premise",
    label: "On-Premise Server",
    serviceModel: "On-Premise",
    subtitle: `${onPremServers} × server (= VM Large) · 36-mo amortised + power`,
    computeCost: onPremCompute,
    storageCost: 0,
    transferCost: 0,
    totalMonthlyCost: onPremCompute,
    meta: {
      instanceCountPeak: onPremServers,
      amortizedCapex,
      powerUpkeep,
      upfrontCapex: round2(onPremServers * onPremise.oneTimeCost),
      storageNote: "Local server disks included in server cost",
      transferNote: "Campus LAN; external ISP not billed via ABES Cloud",
    },
  };

  const mixedPlan = optimizeMixedPlan(
    curve,
    storageCost,
    transferCost,
    preferredVmSize,
    onDemandIaas.totalMonthlyCost,
    reservedIaas.totalMonthlyCost
  );

  const mixedPlanOption = {
    id: "mixed-plan",
    label: "Mixed Plan (Bonus)",
    serviceModel: "IaaS",
    subtitle: `${mixedPlan.reservedInstances} reserved + up to ${mixedPlan.peakOnDemandInstances} on-demand (${mixedPlan.vmLabel})`,
    computeCost: mixedPlan.computeCost,
    storageCost: mixedPlan.storageCost,
    transferCost: mixedPlan.transferCost,
    totalMonthlyCost: mixedPlan.totalMonthlyCost,
    meta: {
      vmSize: mixedPlan.vmSize,
      vmLabel: mixedPlan.vmLabel,
      reservedInstances: mixedPlan.reservedInstances,
      onDemandPeakInstances: mixedPlan.peakOnDemandInstances,
      reservedComputeCost: mixedPlan.reservedMonthlyCost,
      onDemandComputeCost: mixedPlan.onDemandMonthlyCost,
    },
  };

  const costs = {
    onDemandIaas,
    reservedIaas,
    paas: paasOption,
    saas: saasOption,
    onPremise: onPremOption,
    mixedPlan: mixedPlanOption,
  };

  const costTable = [
    onDemandIaas,
    reservedIaas,
    mixedPlanOption,
    paasOption,
    saasOption,
    onPremOption,
  ];

  const recommendation = buildRecommendation(normalizedWorkload, trafficStats, costs);
  const breakEven = buildBreakEven(
    onPremServers,
    onDemandIaas.totalMonthlyCost,
    reservedIaas.totalMonthlyCost,
    paasOption.totalMonthlyCost,
    mixedPlanOption.totalMonthlyCost
  );

  return {
    generatedAt: new Date().toISOString(),
    systemParameters: {
      targetUtilisation,
      minInstances,
      scaleUpDelayHours,
      daysPerMonth,
      hoursPerMonth,
    },
    workload: normalizedWorkload,
    trafficStats,
    storageCost,
    transferCost,
    selectedIaasOnDemandSize: bestOnDemandDetail.size,
    selectedIaasReservedSize: bestReservedDetail.size,
    iaasSizes,
    costs,
    costTable,
    recommendation,
    elasticity: primaryElasticity,
    elasticityByModel,
    mixedPlan,
    breakEven,
  };
}
