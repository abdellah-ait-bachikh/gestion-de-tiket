// components/dashboard/AllTimeStatsSection.tsx
"use client";

import React from "react";
import { TrendingUp } from "lucide-react";
import type { AllTimeStatCard } from "@/types/dashboard";
import { Card } from "@heroui/react";

type IconComponent = React.ComponentType<{ className?: string }>;

const iconMap: Record<string, IconComponent> = {
  Users: require("lucide-react").Users,
  Building2: require("lucide-react").Building2,
  Target: require("lucide-react").Target,
  CheckCircle: require("lucide-react").CheckCircle,
  Clock: require("lucide-react").Clock,
  XCircle: require("lucide-react").XCircle,
  Ticket: require("lucide-react").Ticket,
  AlertCircle: require("lucide-react").AlertCircle,
  TrendingUp: require("lucide-react").TrendingUp,
  Archive: require("lucide-react").Archive,
  Trash2: require("lucide-react").Trash2,
};

interface AllTimeStatsSectionProps {
  allTimeStats: AllTimeStatCard[];
}

const AllTimeStatsSection: React.FC<AllTimeStatsSectionProps> = ({
  allTimeStats,
}) => {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent-600 dark:text-accent-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Statistiques globales
          </h2>
        </div>
        <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 rounded-full">
          Toutes années confondues
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 md:gap-6">
        {allTimeStats.map((stat, index) => {
          const IconComponent = iconMap[stat.icon];
          return (
            <Card
              key={index}
              className="shadow hover:shadow-lg transition-shadow flex items-center justify-between flex-row py-4 px-4 md:py-6 md:px-4"
            >
              <div>
                <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stat.value}
                </h3>
                <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {stat.title}
                </p>
              </div>
              <div
                className={`p-2 md:p-3 rounded-full ${stat.bgColor} dark:bg-opacity-20`}
              >
                {IconComponent && (
                  <IconComponent
                    className={`w-5 h-5 md:w-6 md:h-6 ${stat.textColor}`}
                  />
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AllTimeStatsSection;