import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "../components/layout/app-shell";
import { ThemeProvider } from "../components/providers/theme-provider";

export const metadata: Metadata = {
  title: "UpdatePilot | Overview",
  description: "Monitor applications and manage software updates across your deployment rings.",
  icons: { icon: "/logo-light.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
