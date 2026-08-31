import { z } from "zod";
import { MeasurementType } from "@/generated/prisma/client";

export const weightEntrySchema = z.object({
  weightKg: z.number().min(20).max(400),
  loggedAt: z.string().optional(),
  note: z.string().max(280).optional(),
});

export const measurementSchema = z.object({
  type: z.enum(MeasurementType),
  customLabel: z.string().max(60).optional(),
  valueCm: z.number().min(1).max(300),
  loggedAt: z.string().optional(),
});

export type WeightEntryInput = z.infer<typeof weightEntrySchema>;
export type MeasurementInput = z.infer<typeof measurementSchema>;
