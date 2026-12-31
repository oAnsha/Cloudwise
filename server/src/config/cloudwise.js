/**
 * CloudWise — Single Source of Truth Configuration
 *
 * ALL Cloud Hackathon 2026 Problem 2 system parameters and ABES Cloud
 * rate-card constants live in this one file.
 *
 * The React frontend reads these values via GET /api/config and runs
 * calculations via POST /api/estimate, so changing any value here and
 * redeploying Render updates the entire app immediately.
 */

export const CLOUDWISE_CONFIG = {
  problem: {
    number: 2,
    code: "CLOUDWISE",
    title: "CloudWise",
    subtitle: "Service-model, cost advisor, and elasticity simulator",
  },

  /** Set ROLL_NO in environment variables (preferred) or replace fallback here. */
  student: {
    rollNoFallback: "REPLACE_WITH_YOUR_ROLL_NO",
  },

  /** Page 1 — System Parameters (identical for every student) */
  system: {
    /** 70% target utilisation per instance */
    targetUtilisation: 0.7,
    /** Minimum running instances at every hour */
    minInstances: 1,
    /** Hours before a newly launched instance starts serving traffic */
    scaleUpDelayHours: 1,
    /** Billing month length used across all monthly comparisons */
    daysPerMonth: 30,
    hoursPerDay: 24,
    hoursPerMonth: 720, // 30 * 24
    /** Horizon for the On-Premise vs Cloud break-even chart */
    breakEvenHorizonMonths: 60,
  },

  /** Page 1 — ABES Cloud Rate Card (fictional, INR) */
  rates: {
    currency: "INR",
    currencySymbol: "₹",

    iaas: {
      small: {
        key: "small",
        label: "IaaS VM Small",
        shortLabel: "Small",
        specs: "2 vCPU, 4 GB RAM",
        vcpu: 2,
        ramGb: 4,
        pricePerHour: 4,
        capacityRps: 100,
      },
      medium: {
        key: "medium",
        label: "IaaS VM Medium",
        shortLabel: "Medium",
        specs: "4 vCPU, 8 GB RAM",
        vcpu: 4,
        ramGb: 8,
        pricePerHour: 8,
        capacityRps: 200,
      },
      large: {
        key: "large",
        label: "IaaS VM Large",
        shortLabel: "Large",
        specs: "8 vCPU, 16 GB RAM",
        vcpu: 8,
        ramGb: 16,
        pricePerHour: 16,
        capacityRps: 400,
      },
    },

    /** Reserved IaaS: 40% off on-demand rate, charged all 720 hrs/month */
    reservedDiscount: 0.4,

    /** PaaS app instance: ₹6/hr, scales 1 instance at a time, 150 req/s */
    paas: {
      label: "PaaS App Instance",
      pricePerHour: 6,
      capacityRps: 150,
    },

    /** SaaS subscription: ₹150/user/month, unlimited capacity */
    saas: {
      label: "SaaS Subscription",
      pricePerUserPerMonth: 150,
    },

    /** On-premise server (= VM Large): ₹2,40,000 over 36 mo + ₹3,000/mo upkeep */
    onPremise: {
      label: "On-Premise Server (= VM Large)",
      oneTimeCost: 240000,
      amortizationMonths: 36,
      monthlyPowerUpkeep: 3000,
      capacityRps: 400,
    },

    /** Storage: ₹2 per GB-month */
    storagePerGbMonth: 2,

    /** Data transfer out: ₹5 per GB */
    dataTransferOutPerGb: 5,
  },

  /** Transparent recommendation thresholds shown on /how-we-decide */
  rules: {
    paasNearCostTolerance: 1.15,
    spikyPeakToAvgThreshold: 1.8,
    hybridPeakToAvgThreshold: 2.0,
  },
};

export const IAAS_SIZES = [
  CLOUDWISE_CONFIG.rates.iaas.small,
  CLOUDWISE_CONFIG.rates.iaas.medium,
  CLOUDWISE_CONFIG.rates.iaas.large,
];
