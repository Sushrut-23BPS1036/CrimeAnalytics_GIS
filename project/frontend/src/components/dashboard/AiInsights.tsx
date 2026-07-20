import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Search, ArrowRight, Activity, ShieldAlert, TrendingUp, X, Bot, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface InsightResult {
  title: string;
  explanation: string;
  modelsUsed: string[];
  supportingData: string[];
  recommendations: string[];
}

export function AiInsights() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [overallInsight, setOverallInsight] = useState<InsightResult | null>(null);
  const [specificInsight, setSpecificInsight] = useState<InsightResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasFetchedOverall, setHasFetchedOverall] = useState(false);

  useEffect(() => {
    async function fetchOverall() {
      if (!isOpen || hasFetchedOverall) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const apiUrl = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api/insights/generate` : "http://localhost:8000/api/insights/generate";
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "overall" })
        });
        
        if (!response.ok) {
          throw new Error("Failed to generate insights from Gemini API");
        }
        
        const data = await response.json();
        setOverallInsight(data);
        setHasFetchedOverall(true);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "An unknown error occurred while generating insights.");
      } finally {
        setLoading(false);
      }
    }

    fetchOverall();
  }, [isOpen, hasFetchedOverall]);

  const handleGenerateSpecific = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      setAnalyzing(true);
      setError(null);
      
      const apiUrl = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api/insights/generate` : "http://localhost:8000/api/insights/generate";
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "specific", query: searchQuery })
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate specific insights from Gemini API");
      }
      
      const data = await response.json();
      setSpecificInsight(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during specific analysis.");
    } finally {
      setAnalyzing(false);
    }
  };

  const InsightCard = ({ insight }: { insight: InsightResult }) => (
    <div className="flex flex-col gap-6 text-sm text-card-foreground animate-in fade-in slide-in-from-bottom-2 duration-300">
      <p className="text-base text-muted-foreground leading-relaxed">
        <strong className="text-foreground">Analysis:</strong> {insight.explanation}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-muted/30 p-5 rounded-xl border border-border/50 shadow-sm">
          <h4 className="font-semibold text-primary mb-4 flex items-center gap-2 text-base">
            <Activity className="h-5 w-5" /> Supporting Data
          </h4>
          <ul className="space-y-3">
            {insight.supportingData.map((data, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-primary/60 mt-1">•</span>
                <span className="leading-relaxed text-sm">{data}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-muted/30 p-5 rounded-xl border border-border/50 shadow-sm">
          <h4 className="font-semibold text-primary mb-4 flex items-center gap-2 text-base">
            <ShieldAlert className="h-5 w-5" /> Actionable Recommendations
          </h4>
          <ul className="space-y-3">
            {insight.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-primary/60 mt-1">•</span>
                <span className="leading-relaxed text-sm">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="text-sm text-muted-foreground border-t border-border pt-4 flex items-center gap-2 mt-2">
        <TrendingUp className="h-4 w-4" />
        <strong>Models driving this insight:</strong> {insight.modelsUsed.join(", ")}
      </div>
    </div>
  );

  return (
    <>
      <Button 
        onClick={() => setIsOpen(true)} 
        className="w-full gap-2 shadow-sm border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary"
        variant="outline"
      >
        <Bot className="h-4 w-4" />
        Open AI Intelligence Assistant
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
          <Card className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-card border-border shadow-2xl overflow-hidden rounded-xl ring-1 ring-border">
            <CardHeader className="pb-4 border-b border-border bg-muted/30 flex flex-row items-center justify-between shrink-0 px-6 py-4">
              <CardTitle className="text-xl font-semibold flex items-center gap-2 m-0">
                <Sparkles className="h-5 w-5 text-primary" />
                AI Intelligence Assistant
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="rounded-full h-8 w-8 hover:bg-muted">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="p-0 overflow-y-auto flex-1 custom-scrollbar">
              {loading ? (
                <div className="flex h-[400px] flex-col items-center justify-center text-base text-muted-foreground gap-4">
                  <Activity className="h-8 w-8 animate-spin text-primary" />
                  <p className="animate-pulse">Gemini is analyzing the latest ML outputs...</p>
                </div>
              ) : error ? (
                <div className="flex h-[400px] flex-col items-center justify-center text-destructive p-8 text-center gap-4">
                  <AlertTriangle className="h-12 w-12" />
                  <h3 className="font-semibold text-lg">Analysis Failed</h3>
                  <p className="text-muted-foreground max-w-md">{error}</p>
                </div>
              ) : (
                <Tabs defaultValue="overall" className="w-full h-full flex flex-col">
                  <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent h-auto p-0 shrink-0 px-2">
                    <TabsTrigger 
                      value="overall"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-4 text-sm font-medium"
                    >
                      Overall Outlook
                    </TabsTrigger>
                    <TabsTrigger 
                      value="specific"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-4 text-sm font-medium"
                    >
                      Targeted Insights
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="overall" className="p-6 sm:p-8 m-0 outline-none">
                    {overallInsight ? <InsightCard insight={overallInsight} /> : null}
                  </TabsContent>
                  
                  <TabsContent value="specific" className="p-6 sm:p-8 m-0 outline-none flex flex-col gap-6">
                    <div className="flex gap-3 max-w-3xl">
                      <div className="relative flex-1 shadow-sm">
                        <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <input 
                          placeholder="e.g., Ward 12, Adyar, Compare Ward 15 vs 20..." 
                          className="flex h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 pl-11"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleGenerateSpecific()}
                        />
                      </div>
                      <Button onClick={handleGenerateSpecific} disabled={analyzing || !searchQuery.trim()} className="h-12 px-6 text-base shadow-sm">
                        {analyzing ? (
                          <><Activity className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                        ) : (
                          <>Generate <ArrowRight className="ml-2 h-4 w-4" /></>
                        )}
                      </Button>
                    </div>
                    
                    <div className="min-h-[350px] bg-background rounded-lg border border-border/50 p-6 shadow-sm">
                      {specificInsight ? (
                        <div className="pt-2 animate-in fade-in">
                          <h3 className="font-semibold text-2xl mb-6 text-foreground border-b border-border pb-4">{specificInsight.title}</h3>
                          <InsightCard insight={specificInsight} />
                        </div>
                      ) : (
                        <div className="flex flex-col h-full items-center justify-center text-center text-muted-foreground mt-12 p-8 gap-4">
                          <Bot className="h-12 w-12 text-muted-foreground/50 mb-2" />
                          <p className="text-base max-w-md">
                            Ask Gemini about a specific location, ward number, or anomaly type to generate targeted intelligence.
                          </p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
