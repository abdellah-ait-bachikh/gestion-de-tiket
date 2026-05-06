// components/dashboard/DashboardSkeleton.tsx (version complète)
"use client";

import { Skeleton, Chip } from "@heroui/react";
import { Calendar, Clock, TrendingUp, CheckCircle, XCircle, Archive } from "lucide-react";

export default function DashboardSkeleton() {
  return (
    <div className="p-4 md:p-8">
      {/* Header Skeleton */}
      <div className="mb-6 md:mb-8">
        <Skeleton className="h-8 w-64 rounded-lg mb-2" />
        <Skeleton className="h-4 w-48 rounded-lg" />
      </div>

      {/* All-Time Statistics Section Skeleton */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-gray-400" />
            <Skeleton className="h-6 w-40 rounded-lg" />
          </div>
          <Skeleton className="h-5 w-32 rounded-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-zinc-900 shadow rounded-lg px-4 md:px-6 py-3 md:py-4 flex items-center justify-between"
            >
              <div>
                <Skeleton className="h-7 w-16 rounded-lg mb-2" />
                <Skeleton className="h-4 w-24 rounded-lg" />
              </div>
              <Skeleton className="h-12 w-12 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Tickets de la semaine skeleton - Version simplifiée */}
      <div className="bg-white dark:bg-zinc-900 shadow rounded-lg overflow-hidden mb-6">
        <div className="border-b border-gray-200 dark:border-zinc-800 px-4 py-3 bg-gray-50 dark:bg-zinc-800/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-gray-400" />
              <Skeleton className="h-5 w-48 rounded-lg" />
            </div>
            <Chip color="accent" variant="soft" size="sm">
              <Skeleton className="h-3 w-8 rounded" />
            </Chip>
          </div>
          <Skeleton className="h-3 w-64 rounded-lg mt-1" />
        </div>
        <div className="p-4">
          <div className="flex gap-4 border-b border-gray-200 dark:border-zinc-800 pb-2 mb-4">
            {["En cours", "Terminés", "Annulés", "Clôturés"].map((tab, i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-4 w-16 rounded" />
                <Skeleton className="h-5 w-8 rounded-full" />
              </div>
            ))}
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 border-b border-gray-200 dark:border-zinc-800">
              <div className="flex flex-col sm:flex-row justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Skeleton className="h-5 w-5 rounded" />
                    <Skeleton className="h-5 w-48 rounded-lg" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-full max-w-md rounded-lg mb-2" />
                  <div className="flex flex-wrap gap-3">
                    <Skeleton className="h-3 w-32 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                    <Skeleton className="h-3 w-40 rounded" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Year Statistics Cards Skeleton */}
      <div className="bg-white dark:bg-zinc-900 shadow rounded-lg overflow-hidden p-4 md:p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <Skeleton className="h-6 w-40 rounded-lg" />
          </div>
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="bg-gray-50 dark:bg-zinc-800/50 rounded-lg px-4 md:px-6 py-3 md:py-4 flex items-center justify-between"
            >
              <div>
                <Skeleton className="h-7 w-16 rounded-lg mb-2" />
                <Skeleton className="h-4 w-24 rounded-lg" />
                <Skeleton className="h-3 w-20 rounded-lg mt-2" />
              </div>
              <Skeleton className="h-12 w-12 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Chart Skeleton */}
      <div className="bg-white dark:bg-zinc-900 shadow rounded-lg p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-40 rounded-lg" />
          <Chip color="accent" variant="soft" size="sm">
            <Skeleton className="h-3 w-16 rounded" />
          </Chip>
        </div>
        <div className="h-[400px] bg-gray-100 dark:bg-zinc-800 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}