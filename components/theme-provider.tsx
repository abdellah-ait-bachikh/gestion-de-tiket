// components/theme-provider.tsx
"use client";

import { ThemeProvider as NextThemeProvider } from "next-themes";

export function ThemeProviderWrapper({ children, ...props }: React.ComponentProps<typeof NextThemeProvider>) {
  return <NextThemeProvider {...props}>{children}</NextThemeProvider>;
}