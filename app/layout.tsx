// app/layout.tsx
import { Rubik } from "next/font/google";
import "./globals.css";
import { ThemeProviderWrapper } from "@/components/theme-provider";
import { SessionProvider } from "next-auth/react";
import { ToastProvider } from "@heroui/react"; // Correction: ToastProvider au lieu de Toast.Provider

const rubik = Rubik({
  variable: "--font-rubik",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${rubik.variable}`} suppressHydrationWarning>
      <body className="min-h-full" suppressHydrationWarning>
        <ThemeProviderWrapper
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <SessionProvider>
            <ToastProvider placement="top" maxVisibleToasts={1} />
            {children}
          </SessionProvider>
        </ThemeProviderWrapper>
      </body>
    </html>
  );
}
