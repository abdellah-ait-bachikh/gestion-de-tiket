// context/SidebarContext.tsx
"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

interface SidebarContextType {
  isOpen: boolean;
  toggleSidebar: () => void;
  isMobile: boolean;
  closeSidebar: () => void;
  openSidebar: () => void;
  isHovered: boolean;
  setHovered: (hovered: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      
      // Sur mobile, toujours fermé
      if (mobile) {
        setIsOpen(false);
      } else {
        // Sur desktop, TOUJOURS fermé au chargement initial
        // Ne pas restaurer depuis localStorage
        setIsOpen(false);
      }
    };

    checkScreenSize();
    setIsInitialized(true);
    
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Optionnel: Sauvegarder l'état dans localStorage (si vous voulez persister)
  // Décommentez cette partie si vous voulez que l'utilisateur garde sa préférence
  /*
  useEffect(() => {
    if (!isMobile && isInitialized) {
      localStorage.setItem('sidebar-open', String(isOpen));
    }
  }, [isOpen, isMobile, isInitialized]);
  */

  const toggleSidebar = () => setIsOpen(!isOpen);
  const closeSidebar = () => setIsOpen(false);
  const openSidebar = () => setIsOpen(true);
  const setHovered = (hovered: boolean) => setIsHovered(hovered);

  return (
    <SidebarContext.Provider 
      value={{ 
        isOpen, 
        toggleSidebar, 
        isMobile, 
        closeSidebar, 
        openSidebar,
        isHovered,
        setHovered
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}