"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { completeOnboarding } from "./actions";
import { logoutAction } from "@/lib/actions/logout";
import type { OnboardingInput } from "@/lib/validations/onboarding";

type ExerciseOption = { id: string; name: string; categoryName: string };

const SEX_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

const LEVEL_OPTIONS = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const GOAL_OPTIONS = [
  { value: "GAIN_MUSCLE", label: "Gain muscle" },
  { value: "LOSE_FAT", label: "Lose fat" },
  { value: "RECOMP", label: "Body recomposition" },
  { value: "GAIN_STRENGTH", label: "Gain strength" },
  { value: "IMPROVE_CONDITIONING", label: "Improve conditioning" },
  { value: "MAINTAIN", label: "Maintain" },
  { value: "OTHER", label: "Other" },
];

const EQUIPMENT_OPTIONS = [
  { value: "FULL_GYM", label: "Full gym" },
  { value: "BASIC_GYM", label: "Basic gym" },
  { value: "HOME_GYM", label: "Home gym" },
  { value: "DUMBBELLS", label: "Dumbbells" },
  { value: "MACHINES", label: "Machines" },
  { value: "BARBELL", label: "Barbell" },
  { value: "BODYWEIGHT", label: "Bodyweight" },
  { value: "OTHER", label: "Other" },
];

const WEEKDAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const DURATIONS = [30, 45, 60, 75, 90];

const PRIORITY_MUSCLES = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "core",
];

const RIR_RPE_OPTIONS = [
  { value: "RIR", label: "RIR (reps in reserve)" },
  { value: "RPE", label: "RPE (rate of perceived exertion)" },
  { value: "NONE", label: "Neither" },
];

type FormState = {
  age: string;
  sex: string;
  heightCm: string;
  weightKg: string;
  weightGoalKg: string;
  level: string;
  primaryGoal: string;
  secondaryGoals: string[];
  trainingDays: number[];
  sessionDurationMin: number;
  equipment: string[];
  favoriteExerciseIds: string[];
  excludedExerciseIds: string[];
  priorityMuscles: string[];
  cardioPreference: boolean;
  rirRpeMode: string;
  limitations: string;
};

const INITIAL_STATE: FormState = {
  age: "",
  sex: "",
  heightCm: "",
  weightKg: "",
  weightGoalKg: "",
  level: "",
  primaryGoal: "",
  secondaryGoals: [],
  trainingDays: [],
  sessionDurationMin: 60,
  equipment: [],
  favoriteExerciseIds: [],
  excludedExerciseIds: [],
  priorityMuscles: [],
  cardioPreference: false,
  rirRpeMode: "RIR",
  limitations: "",
};

const STEP_TITLES = [
  "Welcome",
  "About you",
  "Your goal",
  "Availability",
  "Equipment",
  "Preferences",
  "Anything to avoid?",
];

function toggleInArray<T>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
}

export function OnboardingWizard({
  exerciseOptions,
}: {
  exerciseOptions: ExerciseOption[];
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pending, startTransition] = useTransition();

  const filteredExercises = useMemo(() => {
    if (!search.trim()) return exerciseOptions.slice(0, 30);
    const q = search.toLowerCase();
    return exerciseOptions.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 30);
  }, [search, exerciseOptions]);

  const lastStep = STEP_TITLES.length - 1;

  const canAdvance = (() => {
    switch (step) {
      case 1:
        return form.age && form.sex && form.heightCm && form.weightKg && form.weightGoalKg && form.level;
      case 2:
        return Boolean(form.primaryGoal);
      case 3:
        return form.trainingDays.length > 0;
      case 4:
        return form.equipment.length > 0;
      default:
        return true;
    }
  })();

  function handleNext() {
    setError(null);
    if (step < lastStep) setStep(step + 1);
  }

  function handleBack() {
    setError(null);
    if (step > 0) setStep(step - 1);
  }

  function handleFinish() {
    const input: OnboardingInput = {
      age: Number(form.age),
      sex: form.sex as OnboardingInput["sex"],
      heightCm: Number(form.heightCm),
      weightKg: Number(form.weightKg),
      weightGoalKg: Number(form.weightGoalKg),
      level: form.level as OnboardingInput["level"],
      primaryGoal: form.primaryGoal as OnboardingInput["primaryGoal"],
      secondaryGoals: form.secondaryGoals as OnboardingInput["secondaryGoals"],
      daysPerWeek: form.trainingDays.length,
      trainingDays: form.trainingDays,
      sessionDurationMin: form.sessionDurationMin,
      equipment: form.equipment as OnboardingInput["equipment"],
      favoriteExerciseIds: form.favoriteExerciseIds,
      excludedExerciseIds: form.excludedExerciseIds,
      priorityMuscles: form.priorityMuscles,
      cardioPreference: form.cardioPreference,
      rirRpeMode: form.rirRpeMode as OnboardingInput["rirRpeMode"],
      limitations: form.limitations || undefined,
    };

    startTransition(async () => {
      const result = await completeOnboarding(input);
      if (result && "error" in result) {
        setError(result.error);
      }
    });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-4 py-10">
      <form action={logoutAction} className="text-right">
        <button type="submit" className="text-xs text-muted underline">
          Log out
        </button>
      </form>
      {step > 0 && (
        <div className="flex gap-1">
          {STEP_TITLES.slice(1).map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${
                i < step ? "bg-accent" : "bg-border"
              }`}
            />
          ))}
        </div>
      )}

      <Card>
        {step === 0 && (
          <div className="text-center">
            <h1 className="mb-2 text-2xl font-bold">
              Let&apos;s build your training plan 💪
            </h1>
            <p className="mb-6 text-sm text-muted">
              A few quick questions so your program actually fits you — your
              goal, your schedule, your equipment.
            </p>
            <Button onClick={handleNext} className="w-full">
              Get started
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">About you</h2>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                placeholder="Age"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Height (cm)"
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Weight (kg)"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Goal weight (kg)"
                value={form.weightGoalKg}
                onChange={(e) => setForm({ ...form, weightGoalKg: e.target.value })}
              />
            </div>
            <div>
              <p className="mb-2 text-sm text-muted">Sex</p>
              <div className="flex flex-wrap gap-2">
                {SEX_OPTIONS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={form.sex === o.value}
                    onClick={() => setForm({ ...form, sex: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm text-muted">Experience level</p>
              <div className="flex flex-wrap gap-2">
                {LEVEL_OPTIONS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={form.level === o.value}
                    onClick={() => setForm({ ...form, level: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">What&apos;s your main goal?</h2>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={form.primaryGoal === o.value}
                  onClick={() => setForm({ ...form, primaryGoal: o.value })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            <p className="pt-2 text-sm text-muted">Secondary goals (optional)</p>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.filter((o) => o.value !== form.primaryGoal).map((o) => (
                <Chip
                  key={o.value}
                  selected={form.secondaryGoals.includes(o.value)}
                  onClick={() =>
                    setForm({
                      ...form,
                      secondaryGoals: toggleInArray(form.secondaryGoals, o.value),
                    })
                  }
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">When can you train?</h2>
            <p className="text-sm text-muted">Select your training days</p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((d) => (
                <Chip
                  key={d.value}
                  selected={form.trainingDays.includes(d.value)}
                  onClick={() =>
                    setForm({
                      ...form,
                      trainingDays: toggleInArray(form.trainingDays, d.value),
                    })
                  }
                >
                  {d.label}
                </Chip>
              ))}
            </div>
            <p className="pt-2 text-sm text-muted">
              How long is each session, roughly?
            </p>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map((d) => (
                <Chip
                  key={d}
                  selected={form.sessionDurationMin === d}
                  onClick={() => setForm({ ...form, sessionDurationMin: d })}
                >
                  {d} min
                </Chip>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">What equipment do you have?</h2>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={form.equipment.includes(o.value)}
                  onClick={() =>
                    setForm({ ...form, equipment: toggleInArray(form.equipment, o.value) })
                  }
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Preferences</h2>
            <div>
              <p className="mb-2 text-sm text-muted">Priority muscle groups</p>
              <div className="flex flex-wrap gap-2">
                {PRIORITY_MUSCLES.map((m) => (
                  <Chip
                    key={m}
                    selected={form.priorityMuscles.includes(m)}
                    onClick={() =>
                      setForm({
                        ...form,
                        priorityMuscles: toggleInArray(form.priorityMuscles, m),
                      })
                    }
                  >
                    {m}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm text-muted">Do you want cardio included?</p>
              <div className="flex gap-2">
                <Chip
                  selected={form.cardioPreference}
                  onClick={() => setForm({ ...form, cardioPreference: true })}
                >
                  Yes
                </Chip>
                <Chip
                  selected={!form.cardioPreference}
                  onClick={() => setForm({ ...form, cardioPreference: false })}
                >
                  No
                </Chip>
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm text-muted">Track effort with</p>
              <div className="flex flex-wrap gap-2">
                {RIR_RPE_OPTIONS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={form.rirRpeMode === o.value}
                    onClick={() => setForm({ ...form, rirRpeMode: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <Input
                placeholder="Search exercises to mark as favorite or excluded"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                {filteredExercises.map((ex) => {
                  const isFav = form.favoriteExerciseIds.includes(ex.id);
                  const isExcluded = form.excludedExerciseIds.includes(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-surface-raised"
                    >
                      <span>
                        {ex.name}{" "}
                        <span className="text-xs text-muted">{ex.categoryName}</span>
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            isFav ? "bg-accent text-accent-foreground" : "bg-border"
                          }`}
                          onClick={() =>
                            setForm({
                              ...form,
                              favoriteExerciseIds: toggleInArray(
                                form.favoriteExerciseIds,
                                ex.id
                              ),
                              excludedExerciseIds: form.excludedExerciseIds.filter(
                                (id) => id !== ex.id
                              ),
                            })
                          }
                        >
                          ♥
                        </button>
                        <button
                          type="button"
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            isExcluded ? "bg-danger text-white" : "bg-border"
                          }`}
                          onClick={() =>
                            setForm({
                              ...form,
                              excludedExerciseIds: toggleInArray(
                                form.excludedExerciseIds,
                                ex.id
                              ),
                              favoriteExerciseIds: form.favoriteExerciseIds.filter(
                                (id) => id !== ex.id
                              ),
                            })
                          }
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Anything to avoid?</h2>
            <p className="text-sm text-muted">
              Let us know about any physical limitation or exercise you&apos;d
              rather skip. This isn&apos;t medical advice — we&apos;ll just
              avoid what you tell us to.
            </p>
            <textarea
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-accent"
              rows={4}
              placeholder="e.g. sensitive lower back, avoid overhead pressing..."
              value={form.limitations}
              onChange={(e) => setForm({ ...form, limitations: e.target.value })}
            />
          </div>
        )}

        {error && <p className="mt-4 text-sm text-danger">{error}</p>}

        {step > 0 && (
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" onClick={handleBack} disabled={pending}>
              Back
            </Button>
            {step < lastStep ? (
              <Button onClick={handleNext} disabled={!canAdvance} className="flex-1">
                Next
              </Button>
            ) : (
              <Button onClick={handleFinish} disabled={pending} className="flex-1">
                {pending ? "Building your plan..." : "Build my plan"}
              </Button>
            )}
          </div>
        )}
      </Card>
    </main>
  );
}
