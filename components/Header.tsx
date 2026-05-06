"use client";

import React, { useEffect, useState } from 'react';
import { Menu, Sun, Moon } from 'lucide-react';
import { useSidebar } from '@/context/SidebarContext';
import { useTheme } from 'next-themes';
import { Avatar } from '@heroui/react';
import { useAuth } from '@/hooks/useAuth';
import { ModeToggle } from './ModeToggle';
import Link from 'next/link';
import NotificationBell from './NotificationBell';

const Header = () => {
  const { toggleSidebar, isMobile, openSidebar } = useSidebar();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleMenuClick = () => {
    if (isMobile) {
      openSidebar();
    } else {
      toggleSidebar();
    }
  };

  // Obtenir les initiales de l'utilisateur
  const getUserInitials = () => {
    const name = user?.name || user?.fullName || "John Doe";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Formater le rôle pour l'affichage
  const formatRole = (role: string) => {
    const roles: Record<string, string> = {
      super_admin: "Super Admin",
      admin: "Administrateur",
      employe: "Employé",
    };
    return roles[role] || role;
  };

  if (!mounted) return null;

  return (
    <header className="sticky top-0 z-20 bg-white dark:bg-zinc-900 ">
      <div className="flex items-center justify-between px-4 py-3 md:px-6">
        {/* Left section - Menu button */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleMenuClick}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>
        </div>

        {/* Right section - Theme toggle and user info */}
        <div className="flex items-center gap-2">
          <ModeToggle/>


        
          <NotificationBell/>
        </div>
      </div>
    </header>
  );
};

export default Header;