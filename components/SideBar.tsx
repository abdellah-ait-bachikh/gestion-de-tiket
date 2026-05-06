// components/SideBar.tsx - Version corrigée
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, Variants } from "framer-motion";
import { X } from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";
import { NAV_ITEMS } from "@/lib/const";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "@heroui/react";
import LogoutButton from "./LogoutButton";
import SidebarSkeleton from "./SidebarSkeleton";

const SideBar = () => {
  const { isOpen, isMobile, closeSidebar } = useSidebar();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (isLoading || !mounted) {
    return <SidebarSkeleton />;
  }

  const filteredNavItems = NAV_ITEMS.filter((item) => {
    if (!user?.role) return true;
    return !item.roles || item.roles.includes(user.role);
  });

  const sidebarWidth = isOpen ? "w-64" : "w-[68px]";
  const sidebarTranslate = isOpen ? "translate-x-0" : "-translate-x-full";

  const desktopClasses = `fixed left-0 top-0 h-full 
    transition-[width] duration-500 ease-in-out z-30 ${sidebarWidth}`;

  const mobileClasses = `fixed left-0 top-0 h-full bg-white dark:bg-zinc-900
    transition-transform duration-500 ease-in-out z-50 w-64 ${sidebarTranslate}`;

  const getUserInitials = () => {
    const name = user?.name || "John Doe";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getTextVariants = (): Variants => ({
    closed: {
      opacity: 0,
      x: 300,
      transition: {
        duration: 0.5,
      },
    },
    open: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.5,
      },
    },
  });

  const iconVariants: Variants = {
    collapsed: { scale: 1 },
    expanded: { scale: 1.1 },
  };

  const transitionStyle = {
    transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
  };

  return (
    <>
      {isMobile && isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar Desktop */}
      <div
        className={`hidden md:block ${desktopClasses} bg-white dark:bg-zinc-900`}
        style={transitionStyle}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Logo Section */}
          <div
            className={`flex items-center ${
              isOpen ? "justify-start px-6" : " pl-5"
            } py-6 transition-[padding,justify-content] duration-500 ease-in-out`}
            style={transitionStyle}
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <motion.div
                className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-lg flex-shrink-0"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <span className="text-white font-bold text-lg">D</span>
              </motion.div>
              <motion.span
                initial={false}
                animate={isOpen ? "open" : "closed"}
                variants={{
                  open: {
                    opacity: 1,
                    x: 0,
                    width: "auto",
                    transition: {
                      duration: 0.4,
                      delay: 0.03,
                      ease: [0.4, 0, 0.2, 1],
                    },
                  },
                  closed: {
                    opacity: 0,
                    x: -50,
                    width: 0,
                    transition: {
                      duration: 0.4,
                      ease: [0.4, 0, 0.2, 1],
                    },
                  },
                }}
                className="text-xl font-bold text-gray-900 dark:text-white whitespace-nowrap overflow-hidden"
              >
                Dashboard
              </motion.span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 py-6 px-3">
            <div className="space-y-2">
              {filteredNavItems.map((item, index) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                const textVariants = getTextVariants();

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`
                      group relative flex items-center 
                      transition-all duration-200 ease-in-out 
                      ${isOpen ? "px-3 py-3 rounded-xl " : `py-3 pl-3  ${isActive && "rounded-full "}`}
                      ${
                        isActive
                          ? "bg-accent-soft text-accent "
                          : "hover:bg-zinc-100 hover:rounded-full"
                      }
                    `}
                    style={{
                      transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
                      transitionProperty: "all",
                    }}
                  >
                    <motion.div
                      animate={isActive ? "expanded" : "collapsed"}
                      variants={iconVariants}
                      transition={{ duration: 0.2 }}
                      className="flex-shrink-0"
                    >
                      <Icon
                        className={`
                          w-5 h-5 transition-colors duration-200
                          ${isActive ? "text-cyan-600 dark:text-cyan-400" : ""}
                        `}
                      />
                    </motion.div>

                    <motion.span
                      initial={false}
                      animate={isOpen ? "open" : "closed"}
                      variants={textVariants}
                      className={`
                        text-sm ml-2 font-medium whitespace-nowrap overflow-hidden
                        ${
                          isActive
                            ? "font-semibold text-cyan-600 dark:text-cyan-400"
                            : "text-gray-700 dark:text-gray-300"
                        }
                      `}
                    >
                      {item.name}
                    </motion.span>
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Footer avec user info */}
          <div className="p-4 border-t border-gray-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm">
            <div
              className={`
                flex items-center rounded-xl transition-[gap,padding] duration-500 ease-in-out
                ${
                  isOpen
                    ? "gap-3 p-2 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    : "justify-center"
                }
              `}
              style={transitionStyle}
            >
              <Avatar
                size="sm"
                className="flex-shrink-0 ring-2 ring-cyan-500/20"
              >
                <Avatar.Fallback>{getUserInitials()}</Avatar.Fallback>
              </Avatar>

              <motion.div
                initial={false}
                animate={isOpen ? "open" : "closed"}
                variants={{
                  open: {
                    opacity: 1,
                    x: 0,
                    width: "auto",
                    transition: {
                      duration: 0.4,
                      delay: 0.1,
                      ease: [0.4, 0, 0.2, 1],
                    },
                  },
                  closed: {
                    opacity: 0,
                    x: -50,
                    width: 0,
                    transition: {
                      duration: 0.4,
                      ease: [0.4, 0, 0.2, 1],
                    },
                  },
                }}
                className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden"
              >
                <Link href={"/profile"} className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    {user?.name || "John Doe"}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate capitalize">
                    {user?.role || "Employé"}
                  </p>
                </Link>
                <LogoutButton isIconOnly variant="danger-soft" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Mobile */}
      <div
        className={`md:hidden ${mobileClasses} overflow-hidden bg-white dark:bg-zinc-900 shadow-2xl`}
        style={transitionStyle}
      >
        {/* ... reste du contenu mobile identique ... */}
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-zinc-800 bg-gradient-to-r from-cyan-50 to-transparent dark:from-cyan-950/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">D</span>
              </div>
              <span className="text-xl font-bold text-gray-900 dark:text-white">
                Menu
              </span>
            </div>
            <button
              onClick={closeSidebar}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all duration-200 active:scale-95"
            >
              <X className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
          </div>

          <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                    ${
                      isActive
                        ? "bg-gradient-to-r from-cyan-50 to-transparent dark:from-cyan-950/30 text-cyan-600 dark:text-cyan-400"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }
                  `}
                >
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 ${
                      isActive ? "scale-110" : ""
                    }`}
                  />
                  <span
                    className={`text-sm font-medium ${
                      isActive ? "font-semibold" : ""
                    }`}
                  >
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-gray-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm">
            <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all duration-200">
              <Avatar
                size="sm"
                className="flex-shrink-0 ring-2 ring-cyan-500/20"
              >
                <Avatar.Fallback>{getUserInitials()}</Avatar.Fallback>
              </Avatar>
              <div className="flex-1">
                <Link
                  href={"/profile"}
                  className="text-sm font-semibold text-gray-900 dark:text-white"
                >
                  {user?.name || "John Doe"}
                </Link>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                  {user?.role || "Employé"}
                </p>
              </div>
              <LogoutButton isIconOnly variant="ghost" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SideBar;
