import React, { useState } from 'react';
import { BrandVault, ContentItem } from '../types/content';
import { runAlgoFeedbackLoop } from '../services/aiService';
import { BarChart3, TrendingUp, Sparkles, CheckCircle2, ArrowUpRight, Cpu, Loader2 } from 'lucide-react';

interface AnalyticsViewProps {
  items: ContentItem[];
  brandVault: BrandVault;
  onUpdateVaultPrompt: (updatedPrompt: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  items,
  brandVault,
  onUpdateVaultPrompt
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<{
    suggestion: string;
    updatedPrompt: string;
    insights: string[];
  } | null>(null);

  const totalImpressions = items.reduce((acc, curr) => acc + curr.stats.impressions, 0);
  const totalLikes = items.reduce((acc, curr) => acc + curr.stats.likes, 0);
  const totalComments = items.reduce((acc, curr) => acc + curr.stats.comments, 0);
  const totalShares = items.reduce((acc, curr) => acc + curr.stats.shares, 0);

  const avgEngagementRate = totalImpressions > 0
    ? (((totalLikes + totalComments + totalShares) / totalImpressions) * 100).toFixed(1)
    : '4.2';

  const handleRunAlgoLoop = async () => {
    setIsAnalyzing(true);
    try {
      const result = await runAlgoFeedbackLoop(items, brandVault);
      setFeedbackResult(result);
    } catch (err) {
      console.error('Błąd pętli algorytmicznej:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyUpdatedPrompt = () => {
    if (feedbackResult?.updatedPrompt) {
      onUpdateVaultPrompt(feedbackResult.updatedPrompt);
      alert('Zaaplikowano nowy ulepszony prompt systemowy do Skarbca Stylu!');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-semibold uppercase tracking-wider">
                4. Analytics & Algo Loop
              </span>
              <span className="text-xs text-slate-400">• Pętla Uczenia Algorytmicznego</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              Analityka & Pętla Feedbacku AI
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              System analizuje Twoje najlepsze wyniki, wyciąga powtarzalne wzorce sukcesu i automatycznie nadpisuje reguły w Skarbcu Stylu dla przyszłych generacji.
            </p>
          </div>

          <button
            onClick={handleRunAlgoLoop}
            disabled={isAnalyzing}
            className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analizuję Metryki & Algorytm...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span>Ucz Algorytm z Wyników</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Overview Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800">
          <div className="text-xs font-bold text-slate-400 uppercase">Łączne Wyświetlenia</div>
          <div className="text-2xl font-bold text-white mt-1">
            {totalImpressions.toLocaleString('pl-PL')}
          </div>
          <div className="text-[10px] text-emerald-400 font-bold mt-1 flex items-center gap-0.5">
            <TrendingUp className="w-3 h-3" /> +18.4% w tym miesiącu
          </div>
        </div>

        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800">
          <div className="text-xs font-bold text-slate-400 uppercase">Średni Engagement Rate</div>
          <div className="text-2xl font-bold text-cyan-400 mt-1">
            {avgEngagementRate}%
          </div>
          <div className="text-[10px] text-cyan-300 font-bold mt-1">
            Ponad przeciętną branżową (2.1%)
          </div>
        </div>

        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800">
          <div className="text-xs font-bold text-slate-400 uppercase">Udostępnienia & Zapisy</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {totalShares}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Główny wskaźnik wiralowości</div>
        </div>

        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800">
          <div className="text-xs font-bold text-slate-400 uppercase">Komentarze & Dyskusje</div>
          <div className="text-2xl font-bold text-indigo-400 mt-1">
            {totalComments}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Sygnał dla algorytmu LinkedIn</div>
        </div>
      </div>

      {/* Algo Feedback Optimization Result */}
      {feedbackResult && (
        <div className="bg-slate-900/95 p-6 rounded-2xl border border-purple-500/50 space-y-5 shadow-2xl animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-xs font-bold uppercase">
                ✓ Wnioski Algorytmiczne Zrobione
              </span>
              <h2 className="text-xl font-bold text-white mt-1">
                Zoptymalizowana Instrukcja dla Gemini AI
              </h2>
            </div>

            <button
              onClick={handleApplyUpdatedPrompt}
              className="flex items-center space-x-2 bg-purple-500 hover:bg-purple-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Nadpisz Prompt w Skarbcu Stylu</span>
            </button>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-purple-900/40 space-y-2">
            <div className="text-xs font-bold text-purple-400 uppercase">💡 Rekomendacja Systemowa</div>
            <p className="text-sm font-semibold text-slate-200">{feedbackResult.suggestion}</p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-400 uppercase">📈 Wykryte Wzorce Sukcesu</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {feedbackResult.insights.map((insight, idx) => (
                <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300">
                  {insight}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Performance Table */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-cyan-400" />
          Wyniki Opublikowanych Postów
        </h3>

        <div className="overflow-x-auto border border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3">Tytuł Wpisu</th>
                <th className="p-3">Filar</th>
                <th className="p-3">Wyświetlenia</th>
                <th className="p-3">Polubienia</th>
                <th className="p-3">Komentarze</th>
                <th className="p-3">Udostępnienia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-950/60 font-mono">
              {items.map(post => (
                <tr key={post.id}>
                  <td className="p-3 font-bold text-slate-200 font-sans">{post.title}</td>
                  <td className="p-3 text-cyan-400">{post.pillar}</td>
                  <td className="p-3 text-slate-300">{post.stats.impressions.toLocaleString('pl-PL')}</td>
                  <td className="p-3 text-emerald-400">{post.stats.likes}</td>
                  <td className="p-3 text-indigo-400">{post.stats.comments}</td>
                  <td className="p-3 text-purple-400">{post.stats.shares}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
