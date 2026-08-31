"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const ACCENT = "#7c9a2e";
const GRID = "#e6e6e0";

export function WeightChart({ data }: { data: { date: string; weightKg: number }[] }) {
  if (data.length < 2) {
    return <p className="text-sm text-muted">Log a few more entries to see a trend.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={160}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis domain={["dataMin - 2", "dataMax + 2"]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={30} />
        <Tooltip />
        <Line type="monotone" dataKey="weightKg" stroke={ACCENT} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function MeasurementChart({ data }: { data: { date: string; valueCm: number }[] }) {
  if (data.length < 2) {
    return <p className="text-xs text-muted">Log more entries to see a trend.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={100}>
      <LineChart data={data}>
        <XAxis dataKey="date" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={26} />
        <Tooltip />
        <Line type="monotone" dataKey="valueCm" stroke={ACCENT} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function StrengthChart({ data }: { data: { date: string; estimated1RM: number }[] }) {
  if (data.length < 2) {
    return <p className="text-xs text-muted">Train this exercise a few more times to see a trend.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={120}>
      <LineChart data={data}>
        <XAxis dataKey="date" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={30} />
        <Tooltip />
        <Line type="monotone" dataKey="estimated1RM" stroke={ACCENT} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function VolumeChart({ data }: { data: { week: string; volume: number }[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Complete workouts to see weekly volume.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data}>
        <XAxis dataKey="week" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={40} />
        <Tooltip />
        <Bar dataKey="volume" fill={ACCENT} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function FrequencyChart({ data }: { data: { week: string; workouts: number }[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Complete workouts to see your frequency.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data}>
        <XAxis dataKey="week" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={24} />
        <Tooltip />
        <Bar dataKey="workouts" fill={ACCENT} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MuscleGroupChart({ data }: { data: { muscle: string; volume: number }[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Complete workouts to see muscle group volume.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 28)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
        <XAxis type="number" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="muscle"
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          width={80}
        />
        <Tooltip />
        <Bar dataKey="volume" fill={ACCENT} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
