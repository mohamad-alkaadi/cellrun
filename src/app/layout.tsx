import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import "./globals.css";

export const metadata: Metadata = { title: "CellRun", description: "Local multi-language notebook runner" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NotebookProvider>
          <ExecutionProvider>
            <ShortcutProvider>{children}</ShortcutProvider>
          </ExecutionProvider>
        </NotebookProvider>
      </body>
    </html>
  );
}
