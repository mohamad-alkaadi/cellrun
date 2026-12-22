import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { THEME_COOKIE, parseTheme } from "@/lib/theme/theme";
import "./globals.css";

export const metadata: Metadata = { title: "CellRun", description: "Local multi-language notebook runner" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" data-theme={theme}>
      <body className="bg-canvas text-ink antialiased">
        <ThemeProvider initial={theme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
