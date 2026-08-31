"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logWeight, logMeasurement } from "./actions";

const MEASUREMENT_TYPES = [
  { value: "WAIST", label: "Waist" },
  { value: "CHEST", label: "Chest" },
  { value: "ARM", label: "Arm" },
  { value: "LEG", label: "Leg" },
  { value: "HIP", label: "Hip" },
  { value: "NECK", label: "Neck" },
  { value: "CUSTOM", label: "Custom" },
];

export function QuickAddWeight() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)} className="w-full">
        Log weight
      </Button>
    );
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const weightKg = Number(value);
        if (!weightKg) return;
        startTransition(async () => {
          await logWeight({ weightKg });
          setValue("");
          setOpen(false);
        });
      }}
    >
      <Input
        type="number"
        inputMode="decimal"
        placeholder="kg"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}

export function QuickAddMeasurement() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("WAIST");
  const [customLabel, setCustomLabel] = useState("");
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)} className="w-full">
        Log measurement
      </Button>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const valueCm = Number(value);
        if (!valueCm) return;
        startTransition(async () => {
          await logMeasurement({ type, customLabel: customLabel || undefined, valueCm });
          setValue("");
          setOpen(false);
        });
      }}
    >
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-accent"
      >
        {MEASUREMENT_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
      {type === "CUSTOM" && (
        <Input
          placeholder="Label"
          value={customLabel}
          onChange={(e) => setCustomLabel(e.target.value)}
        />
      )}
      <div className="flex gap-2">
        <Input
          type="number"
          inputMode="decimal"
          placeholder="cm"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}
