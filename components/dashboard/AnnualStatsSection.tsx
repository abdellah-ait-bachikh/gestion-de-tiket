// components/dashboard/AnnualStatsSection.tsx
"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { Select, ListBox, Card } from "@heroui/react";
import type { StatCard } from "@/types/dashboard";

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

interface AnnualStatsSectionProps {
  stats: StatCard[];
  selectedYear: number;
  availableYears: number[];
  onYearChange: (year: string) => void;
}

const AnnualStatsSection: React.FC<AnnualStatsSectionProps> = ({
  stats,
  selectedYear,
  availableYears,
  onYearChange,
}) => {
  // Séparer le "Total Tickets" du reste
  const totalTicketsStat = stats.find((stat) => stat.title === "Total Tickets");
  const otherStats = stats.filter((stat) => stat.title !== "Total Tickets");

  return (
    <Card className="p-4 md:p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-accent-600 dark:text-accent-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Statistiques annuelles
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Select
            className="w-32 z-10"
            selectedKey={selectedYear.toString()}
            onSelectionChange={(key) => onYearChange(key as string)}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {availableYears.map((year) => (
                  <ListBox.Item
                    key={year}
                    id={year.toString()}
                    textValue={year.toString()}
                  >
                    {year}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {/* Total Tickets - Pleine largeur */}
        {totalTicketsStat && (
          <div className="w-full">
            <Card className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/30 dark:to-blue-950/30 border border-indigo-100 dark:border-indigo-900 hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between p-4 md:p-6">
                <div className="flex items-center gap-4">
                  <div
                    className={`p-3 md:p-4 rounded-full ${totalTicketsStat.bgColor} dark:bg-opacity-20`}
                  >
                    {iconMap[totalTicketsStat.icon] && (
                      React.createElement(iconMap[totalTicketsStat.icon], {
                        className: `w-7 h-7 md:w-8 md:h-8 ${totalTicketsStat.textColor}`,
                      })
                    )}
                  </div>
                  <div>
                    <p className="text-sm md:text-base text-indigo-600 dark:text-indigo-400 font-medium">
                      {totalTicketsStat.title}
                    </p>
                    <h3 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-gray-100 mt-1">
                      {totalTicketsStat.value}
                    </h3>
                    {totalTicketsStat.subText && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {totalTicketsStat.subText}
                      </p>
                    )}
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs text-indigo-500 dark:text-indigo-400">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span>Année {selectedYear}</span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Autres stats - Grille responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {otherStats.map((stat, index) => {
            const IconComponent = iconMap[stat.icon];
            return (
              <Card
                key={index}
                className="bg-gray-50 dark:bg-zinc-800/50 flex items-center justify-between flex-row px-4 md:px-6 py-3 md:py-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {stat.value}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {stat.title}
                  </p>
                  {stat.subText && (
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                      {stat.subText}
                    </p>
                  )}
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
    </Card>
  );
};

export default AnnualStatsSection;