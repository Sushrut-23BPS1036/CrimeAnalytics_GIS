import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/components/common/QueryProvider";
import { Navbar } from "@/components/common/Navbar";
import { ThemeProvider } from "@/components/common/ThemeProvider";

export const metadata: Metadata = {
  title: "Chennai Crime Analytics",
  description: "GIS-driven crime analytics dashboard for the Chennai Metropolitan Area",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <Navbar />
            <main className="min-h-[calc(100vh-4rem)] bg-muted/20">{children}</main>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
