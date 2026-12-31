import assert from "node:assert/strict";
import { CLOUDWISE_CONFIG } from "../src/config/cloudwise.js";
import { calculateEstimate, computeInstancesNeeded } from "../src/lib/calculator.js";
import { WORKLOAD_TEMPLATES } from "../src/lib/templates.js";

// 1. Instance sizing formula checks: ceil(rps / (cap * 0.70)), min 1
assert.equal(computeInstancesNeeded(0, 100), 1);
assert.equal(computeInstancesNeeded(70, 100), 1);
assert.equal(computeInstancesNeeded(71, 100), 2);
assert.equal(computeInstancesNeeded(140, 200), 1);
assert.equal(computeInstancesNeeded(141, 200), 2);
assert.equal(computeInstancesNeeded(280, 400), 1);
assert.equal(computeInstancesNeeded(281, 400), 2);
assert.equal(computeInstancesNeeded(105, 150), 1);
assert.equal(computeInstancesNeeded(106, 150), 2);

// 2. Flat 70 req/s exact arithmetic check
const flat = calculateEstimate({
  name: "Flat 70",
  users: 100,
  trafficCurve: Array(24).fill(70),
  storageGb: 100,
  dataOutGb: 50,
  needsOsControl: false,
  dataOnCampus: false,
});
assert.equal(flat.storageCost, 200);
assert.equal(flat.transferCost, 250);
assert.equal(flat.costs.onDemandIaas.computeCost, 2880);
assert.equal(flat.costs.onDemandIaas.totalMonthlyCost, 3330);
assert.equal(flat.costs.reservedIaas.computeCost, 1728);
assert.equal(flat.costs.paas.computeCost, 4320);
assert.equal(flat.costs.saas.totalMonthlyCost, 15000);
assert.equal(flat.costs.onPremise.computeCost, 9666.67);
assert.equal(flat.elasticity.slaBreachCount, 0);
assert.equal(flat.elasticity.overProvisioningWastePct, 0);
assert.equal(flat.mixedPlan.reservedInstances, 1);

// 3. Scale-up delay SLA breach ramp check (1 -> 2 -> 3)
const ramp = Array(24).fill(50);
ramp[8] = 100;
ramp[9] = 180;
ramp[10] = 180;
const rampEst = calculateEstimate({
  name: "Ramp test",
  users: 100,
  trafficCurve: ramp,
  storageGb: 0,
  dataOutGb: 0,
  needsOsControl: true,
  dataOnCampus: false,
  preferredVmSize: "small",
});
assert.equal(rampEst.recommendation.serviceModel, "IaaS");
assert.deepEqual(
  rampEst.elasticity.slaBreaches.map((b) => b.hour),
  [8, 9]
);

// 4. All templates sanity & variety check
const byId = {};
for (const tpl of WORKLOAD_TEMPLATES) {
  const est = calculateEstimate(tpl.workload);
  byId[tpl.id] = est;
  assert.ok(est.mixedPlan.totalMonthlyCost <= est.costs.onDemandIaas.totalMonthlyCost);
  assert.ok(est.mixedPlan.totalMonthlyCost <= est.costs.reservedIaas.totalMonthlyCost);
  assert.equal(est.systemParameters.targetUtilisation, CLOUDWISE_CONFIG.system.targetUtilisation);
  assert.equal(est.elasticity.hourly.length, 24);
}
assert.equal(byId["college-erp"].recommendation.deploymentModel, "Hybrid");
assert.equal(byId["food-delivery"].recommendation.serviceModel, "PaaS");
assert.equal(byId["startup-saas-mvp"].recommendation.serviceModel, "SaaS");
assert.equal(byId["steady-analytics"].recommendation.serviceModel, "IaaS");
assert.equal(byId["aktu-consortium"].recommendation.deploymentModel, "Community");
assert.equal(byId["college-erp"].recommendation.ruleEvaluations.length, 8);
assert.ok(
  byId["college-erp"].elasticity.preWarmedMonthlyCompute >=
    byId["college-erp"].elasticity.elasticMonthlyCompute
);

// 5. Community & Private deployment rules
const community = calculateEstimate({
  ...WORKLOAD_TEMPLATES[1].workload,
  dataOnCampus: false,
  sharedConsortium: true,
});
assert.equal(community.recommendation.deploymentModel, "Community");

const priv = calculateEstimate({
  ...WORKLOAD_TEMPLATES[4].workload,
  dataOnCampus: true,
});
assert.equal(priv.recommendation.deploymentModel, "Private");

console.log("ALL CLOUDWISE EXPRESS MATH & RULE CHECKS PASSED!");
for (const tpl of WORKLOAD_TEMPLATES) {
  const r = byId[tpl.id];
  console.log(
    `- ${tpl.id.padEnd(18)} => ${r.recommendation.serviceModel}/${r.recommendation.deploymentModel} | cheapest: ${r.recommendation.cheapestOptionLabel} (Rs. ${r.recommendation.cheapestOptionMonthlyCost}) | breaches: ${r.elasticity.slaBreachCount} | waste: ${r.elasticity.overProvisioningWastePct}%`
  );
}
