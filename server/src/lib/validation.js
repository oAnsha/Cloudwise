import { z } from "zod";

export const workloadSchema = z.object({
  name: z.string().trim().max(120).optional(),
  users: z.coerce
    .number()
    .finite()
    .int("Users must be a whole number")
    .min(1, "At least 1 user is required")
    .max(10_000_000, "Users value is unrealistically high"),
  trafficCurve: z
    .array(
      z.coerce
        .number()
        .finite()
        .min(0, "Traffic req/s cannot be negative")
        .max(100_000, "Traffic req/s exceeds simulator bound (100,000)")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (00:00–23:00)"),
  storageGb: z.coerce
    .number()
    .finite()
    .min(0, "Storage cannot be negative")
    .max(10_000_000, "Storage value is too large"),
  dataOutGb: z.coerce
    .number()
    .finite()
    .min(0, "Data transfer out cannot be negative")
    .max(10_000_000, "Data transfer out value is too large"),
  needsOsControl: z.coerce.boolean(),
  dataOnCampus: z.coerce.boolean(),
  sharedConsortium: z.coerce.boolean().optional().default(false),
  preferredVmSize: z.enum(["auto", "small", "medium", "large"]).optional().default("auto"),
});

export const createScenarioSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(100, "Title must be under 100 characters"),
  description: z.string().trim().max(400).optional().default(""),
  templateId: z.string().trim().max(64).nullable().optional().default(null),
  workload: workloadSchema,
});
