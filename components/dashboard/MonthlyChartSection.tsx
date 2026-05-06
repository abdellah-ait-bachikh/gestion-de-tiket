// components/dashboard/MonthlyChartSection.tsx
"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, Chip } from "@heroui/react";
import { Calendar } from "lucide-react";
import type { MonthlyStat } from "@/types/dashboard";

interface MonthlyChartSectionProps {
  monthlyStats: MonthlyStat[];
  selectedYear: number;
}

// Composant Tooltip personnalisé avec le style du projet
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const getLabel = (dataKey: string) => {
    const labels: Record<string, string> = {
      completed: "Terminés",
      inProgress: "En cours",
      cancelled: "Annulés",
      closed: "Clôturés",
      deleted: "Supprimés",
    };
    return labels[dataKey] || dataKey;
  };

  const getTextColor = (dataKey: string) => {
    const colors: Record<string, string> = {
      completed: "text-emerald-600 dark:text-emerald-400",
      inProgress: "text-amber-600 dark:text-amber-400",
      cancelled: "text-rose-600 dark:text-rose-400",
      closed: "text-gray-600 dark:text-gray-400",
      deleted: "text-red-600 dark:text-red-400",
    };
    return colors[dataKey] || "text-gray-600 dark:text-gray-400";
  };

  return (
    <div className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg p-3 shadow-lg">
      <p className="font-semibold text-gray-900 dark:text-gray-100 mb-2 border-b border-gray-200 dark:border-zinc-700 pb-2">
        {label}
      </p>
      {payload.map((entry: any, index: number) => (
        <div key={index} className="flex items-center gap-2 text-sm py-1">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className={`font-medium ${getTextColor(entry.dataKey)}`}>
            {getLabel(entry.dataKey)}:
          </span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const MonthlyChartSection: React.FC<MonthlyChartSectionProps> = ({
  monthlyStats,
  selectedYear,
}) => {
  // Palette de couleurs modernes pour les différents statuts
  const COLORS = {
    completed: "#10B981", // Vert émeraude
    inProgress: "#F59E0B", // Ambre
    cancelled: "#F43F5E", // Rose/soft danger
    closed: "#6B7280", // Gris
    deleted: "#EF4444", // Rouge
  };

  return (
    <Card className="p-4 md:p-6 shadow">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-accent-600 dark:text-accent-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Statistiques mensuelles
          </h2>
        </div>
        <Chip color="accent" variant="soft" size="sm">
          Année {selectedYear}
        </Chip>
      </div>
      <div className="h-[400px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthlyStats}>
            <CartesianGrid
              strokeDasharray="3 3"
              className="stroke-gray-200 dark:stroke-zinc-700"
            />
            <XAxis
              dataKey="monthName"
              className="text-gray-600 dark:text-gray-400 text-xs"
              tick={{ fill: 'currentColor' }}
            />
            <YAxis
              className="text-gray-600 dark:text-gray-400 text-xs"
              tick={{ fill: 'currentColor' }}
            />
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{
                paddingTop: "20px",
              }}
              formatter={(value: string) => {
                const labels: Record<string, string> = {
                  completed: "Terminés",
                  inProgress: "En cours",
                  cancelled: "Annulés",
                  closed: "Clôturés",
                  deleted: "Supprimés",
                };
                return (
                  <span className="text-gray-700 dark:text-gray-300 text-sm">
                    {labels[value] || value}
                  </span>
                );
              }}
            />
            <Bar
              dataKey="completed"
              fill={COLORS.completed}
              name="completed"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="inProgress"
              fill={COLORS.inProgress}
              name="inProgress"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="cancelled"
              fill={COLORS.cancelled}
              name="cancelled"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="closed"
              fill={COLORS.closed}
              name="closed"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="deleted"
              fill={COLORS.deleted}
              name="deleted"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default MonthlyChartSection;