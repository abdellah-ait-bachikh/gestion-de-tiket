// components/ModeToggle.tsx (version compacte)
"use client";

import { Monitor, Moon, Sun, Check } from "lucide-react";
import { Button, Tooltip } from "@heroui/react";
import { useTheme } from "next-themes";
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function ModeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        buttonRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!mounted) return null;

  const currentIcon =
    theme === "system" ? (
      <Monitor className="size-4" />
    ) : resolvedTheme === "dark" ? (
      <Moon className="size-4" />
    ) : (
      <Sun className="size-4" />
    );

  const themes = [
    { id: "light", label: "Clair", icon: Sun },
    { id: "dark", label: "Sombre", icon: Moon },
    { id: "system", label: "Système", icon: Monitor },
  ];

  return (
    <div className="relative">
      <Tooltip delay={0}>
        <Button
          ref={buttonRef}
          isIconOnly
          aria-label="Theme menu"
          variant="secondary"
          onPress={() => setIsOpen(!isOpen)}
          className="transition-all duration-200 hover:scale-105 active:scale-95 text-gray-900 dark:text-white"
        >
          {currentIcon}
        </Button>
        <Tooltip.Content offset={10}>
          <p className="capitalize">{theme}</p>
        </Tooltip.Content>
      </Tooltip>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-border overflow-hidden z-50"
          >
            <div className="py-2">
              {themes.map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;

                return (
                  <div
                    key={item.id}
                    className={`px-4 py-2 hover:bg-muted/50 transition-colors cursor-pointer flex items-center justify-between ${
                      active ? "bg-accent-soft/10" : ""
                    }`}
                    onClick={() => {
                      setTheme(item.id);
                      setIsOpen(false);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`size-4 ${active ? "text-accent" : "text-muted"}`}
                      />
                      <span
                        className={`text-sm ${active ? "text-accent font-medium" : "text-foreground"}`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {active && <Check className="w-4 h-4 text-success" />}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
