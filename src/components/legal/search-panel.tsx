"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Loader2, FileText } from "lucide-react";
import type { SearchResult } from "@/types/legal";

interface SearchPanelProps {
  results: SearchResult[];
  onSearch: (results: SearchResult[]) => void;
}

export function LegalSearchPanel({ results, onSearch }: SearchPanelProps) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/legal/search?q=${encodeURIComponent(query)}&limit=20`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      onSearch(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <Card className="glass-card border-primary/10">
        <CardContent className="pt-4">
          <div className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search evidence index… e.g. "contract termination"'
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="bg-background/50"
            />
            <Button onClick={handleSearch} disabled={isSearching || !query.trim()}>
              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>
          {error && <p className="text-xs text-red-400 mt-2">❌ {error}</p>}
        </CardContent>
      </Card>

      {/* Results */}
      {results.length === 0 ? (
        <Card className="glass-card border-primary/10">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
            <Search className="h-12 w-12 opacity-30" />
            <p>No results yet. Enter a search query above.</p>
            <p className="text-xs">The index must be built first (run <code className="text-primary">index</code> command).</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{results.length} result(s) found</p>
          {results.map((result) => (
            <Card key={result.id} className="glass-card border-primary/10 hover:border-primary/30 transition-colors">
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-medium text-sm truncate">{result.fileName}</span>
                      <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20 shrink-0">
                        chunk {result.chunkIndex}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mb-2 truncate">{result.relativePath}</p>
                    <blockquote className="text-sm text-muted-foreground border-l-2 border-primary/30 pl-3 italic leading-relaxed">
                      {result.snippet}
                    </blockquote>
                    {result.matchedTerms.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {result.matchedTerms.map((term) => (
                          <Badge key={term} variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-500/20">
                            {term}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold text-primary">{result.score}</div>
                    <div className="text-xs text-muted-foreground">score</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
