import { z } from "zod";
import {
  Sex,
  ExperienceLevel,
  FitnessGoal,
  EquipmentType,
  RirRpeMode,
} from "@/generated/prisma/client";

export const onboardingSchema = z.object({
  // Personal info
  age: z.number().int().min(13).max(100),
  sex: z.enum(Sex),
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(30).max(300),
  weightGoalKg: z.number().min(30).max(300),
  level: z.enum(ExperienceLevel),

  // Goal
  primaryGoal: z.enum(FitnessGoal),
  secondaryGoals: z.array(z.enum(FitnessGoal)).default([]),

  // Availability
  daysPerWeek: z.number().int().min(1).max(7),
  trainingDays: z.array(z.number().int().min(0).max(6)).min(1),
  sessionDurationMin: z.number().int().min(15).max(180),

  // Equipment
  equipment: z.array(z.enum(EquipmentType)).min(1),

  // Preferences
  favoriteExerciseIds: z.array(z.string()).default([]),
  excludedExerciseIds: z.array(z.string()).default([]),
  priorityMuscles: z.array(z.string()).default([]),
  cardioPreference: z.boolean().default(false),
  rirRpeMode: z.enum(RirRpeMode).default("RIR"),

  // Limitations
  limitations: z.string().max(1000).optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
