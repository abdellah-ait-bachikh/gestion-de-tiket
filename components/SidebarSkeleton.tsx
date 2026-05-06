// components/SidebarSkeleton.tsx
"use client";

import React from "react";
import { Skeleton } from "@heroui/react";

const SidebarSkeleton = () => {
  return (
    <>
      {/* Sidebar Desktop Skeleton - Version fermée (largeur réduite) */}
      <div className="hidden md:block fixed left-0 top-0 h-full w-[68px] bg-white dark:bg-zinc-900 z-30">
        <div className="flex flex-col h-full">
          {/* Logo Section - centré */}
          <div className="flex items-center justify-center px-2 py-6">
            <div className="flex items-center justify-center">
              <Skeleton className="w-8 h-8 rounded-lg" />
            </div>
          </div>

          {/* Navigation Items Skeleton - centrés */}
          <nav className="flex-1 py-6 px-3 space-y-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="flex items-center justify-center px-3 py-3 rounded-xl"
              >
                <Skeleton className="w-5 h-5 rounded-md" />
              </div>
            ))}
          </nav>

          {/* Footer Skeleton - centré */}
          <div className="p-4 border-t border-gray-200 dark:border-zinc-800">
            <div className="flex items-center justify-center p-2">
              <Skeleton className="w-8 h-8 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Mobile Skeleton - toujours fermée (masquée) */}
      <div className="md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-zinc-900 z-50 -translate-x-full">
        {/* Le contenu existe mais est masqué car translate-x-full */}
        <div className="flex flex-col h-full">
          {/* Header mobile */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <Skeleton className="w-8 h-8 rounded-lg" />
              <Skeleton className="h-6 w-16 rounded-lg" />
            </div>
            <Skeleton className="w-8 h-8 rounded-lg" />
          </div>

          {/* Navigation mobile */}
          <nav className="flex-1 py-4 px-3 space-y-1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-4 py-3 rounded-xl"
              >
                <Skeleton className="w-5 h-5 rounded-md" />
                <Skeleton className="h-4 w-32 rounded-lg" />
              </div>
            ))}
          </nav>

          {/* Footer mobile */}
          <div className="p-4 border-t border-gray-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 p-2">
              <Skeleton className="w-8 h-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-24 rounded-lg mb-1" />
                <Skeleton className="h-3 w-16 rounded-lg" />
              </div>
              <Skeleton className="w-8 h-8 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SidebarSkeleton;