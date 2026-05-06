"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import { Card, Chip } from "@heroui/react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface MonthlyStat {
  month: number;
  monthName: string;
  total: number;
  completed: number;
  inProgress: number;
  cancelled: number;
  closed: number;
}

interface TrendChartProps {
  monthlyStats: MonthlyStat[];
  selectedYear: number;
}

// Composant Tooltip personnalisé
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const getLabel = (dataKey: string) => {
    const labels: Record<string, string> = {
      total: "Tickets créés",
      completedCount: "Tickets clôturés",
      completionRate: "Taux de clôture",
    };
    return labels[dataKey] || dataKey;
  };

  const getTextColor = (dataKey: string) => {
    const colors: Record<string, string> = {
      total: "text-purple-600 dark:text-purple-400",
      completedCount: "text-gray-600 dark:text-gray-400",
      completionRate: "text-indigo-600 dark:text-indigo-400",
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
            {entry.dataKey === "completionRate" ? `${entry.value}%` : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const TrendChart: React.FC<TrendChartProps> = ({ monthlyStats, selectedYear }) => {
  // Calculer le taux de complétion par mois (utilise uniquement les clôturés)
  const dataWithRate = monthlyStats.map(stat => {
    // Utilise uniquement les tickets clôturés
    const completedCount = stat.closed || 0;
    
    // S'assurer que le nombre complété ne dépasse pas le total
    const validCompletedCount = Math.min(completedCount, stat.total);
    
    const completionRate = stat.total > 0 
      ? Number((validCompletedCount / stat.total * 100).toFixed(1))
      : 0;
    
    // S'assurer que le taux ne dépasse pas 100%
    const finalRate = Math.min(completionRate, 100);
    
    return {
      ...stat,
      completedCount: validCompletedCount,
      completionRate: finalRate,
    };
  });

  // Calculer la tendance globale
  const lastThreeMonths = dataWithRate.slice(-3);
  const averageLastThreeMonths = lastThreeMonths.length > 0
    ? lastThreeMonths.reduce((sum, m) => sum + m.completionRate, 0) / lastThreeMonths.length
    : 0;
  
  const firstThreeMonths = dataWithRate.slice(0, 3);
  const averageFirstThreeMonths = firstThreeMonths.length > 0
    ? firstThreeMonths.reduce((sum, m) => sum + m.completionRate, 0) / firstThreeMonths.length
    : 0;
  
  const trend = averageLastThreeMonths - averageFirstThreeMonths;
  const trendIcon = trend > 0 ? <TrendingUp className="w-4 h-4 text-green-500" /> : trend < 0 ? <TrendingDown className="w-4 h-4 text-red-500" /> : <Minus className="w-4 h-4 text-gray-500" />;
  const trendText = trend > 0 ? `+${trend.toFixed(1)}%` : trend < 0 ? `${trend.toFixed(1)}%` : 'Stable';
  const trendColor = trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-gray-600';

  // Trouver le meilleur et pire mois
  const bestMonth = [...dataWithRate].sort((a, b) => b.completionRate - a.completionRate)[0];
  const worstMonth = [...dataWithRate].sort((a, b) => a.completionRate - b.completionRate)[0];

  return (
    <Card className="shadow p-4 md:p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Tendance des tickets clôturés
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-zinc-800 rounded-lg">
            {trendIcon}
            <span className={`text-sm font-medium ${trendColor}`}>
              {trendText}
            </span>
          </div>
          <Chip color="accent" variant="soft" size="sm">
            Année {selectedYear}
          </Chip>
        </div>
      </div>

      {/* Statistiques clés */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <div className="text-xs text-gray-500">Meilleur mois</div>
          <div className="text-sm font-semibold text-green-700 dark:text-green-300">
            {bestMonth?.monthName}
          </div>
          <div className="text-lg font-bold text-green-600">
            {Math.min(bestMonth?.completionRate || 0, 100)}%
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {bestMonth?.completedCount}/{bestMonth?.total} tickets clôturés
          </div>
        </div>
        <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <div className="text-xs text-gray-500">Mois à améliorer</div>
          <div className="text-sm font-semibold text-red-700 dark:text-red-300">
            {worstMonth?.monthName}
          </div>
          <div className="text-lg font-bold text-red-600">
            {Math.min(worstMonth?.completionRate || 0, 100)}%
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {worstMonth?.completedCount}/{worstMonth?.total} tickets clôturés
          </div>
        </div>
      </div>

      {/* Graphique combiné */}
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={dataWithRate}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-zinc-700" />
            <XAxis 
              dataKey="monthName" 
              tick={{ fontSize: 12 }}
              interval={0}
              angle={-45}
              textAnchor="end"
              height={60}
              className="text-gray-600 dark:text-gray-400 text-xs"
            />
            <YAxis 
              yAxisId="left" 
              label={{ value: 'Nombre de tickets', angle: -90, position: 'insideLeft' }}
              className="text-gray-600 dark:text-gray-400 text-xs"
            />
            <YAxis 
              yAxisId="right" 
              orientation="right" 
              unit="%" 
              domain={[0, 100]} 
              label={{ value: 'Taux de clôture (%)', angle: 90, position: 'insideRight' }}
              className="text-gray-600 dark:text-gray-400 text-xs"
            />
            <RechartsTooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{
                paddingTop: "20px",
              }}
              formatter={(value: string) => {
                const labels: Record<string, string> = {
                  total: "Tickets créés",
                  completedCount: "Tickets clôturés",
                  completionRate: "Taux de clôture",
                };
                return (
                  <span className="text-gray-700 dark:text-gray-300 text-sm">
                    {labels[value] || value}
                  </span>
                );
              }}
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="total"
              fill="#8884d8"
              stroke="#8884d8"
              fillOpacity={0.3}
              name="total"
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="completedCount"
              fill="#6B7280"
              stroke="#6B7280"
              fillOpacity={0.5}
              name="completedCount"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="completionRate"
              stroke="#6366F1"
              name="completionRate"
              strokeWidth={3}
              dot={{ r: 5, fill: "#6366F1" }}
              activeDot={{ r: 7 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Explication */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-zinc-800">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          * Le taux de clôture représente le pourcentage de tickets clôturés par rapport au total des tickets créés
        </p>
      </div>
    </Card>
  );
};

export default TrendChart;