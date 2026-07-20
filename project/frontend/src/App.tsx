import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { QueryProvider } from "@/components/common/QueryProvider";
import { ThemeProvider } from "@/components/common/ThemeProvider";
import { Navbar } from "@/components/common/Navbar";
import { MapPage } from "@/pages/MapPage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { PredictionsPage } from "@/pages/PredictionsPage";

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-sans antialiased bg-background text-foreground min-h-screen">
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <QueryProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-4rem)] bg-muted/20">
            {children}
          </main>
        </QueryProvider>
      </ThemeProvider>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/map" replace />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/predictions" element={<PredictionsPage />} />
        </Routes>
      </AppLayout>
    </Router>
  );
}

export default App;
