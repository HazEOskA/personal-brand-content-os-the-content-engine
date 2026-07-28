import React from 'react';
import { ContentItem, ContentStatus } from '../types/content';
import { Calendar, Clock, CheckCircle2, AlertCircle, Send, FileEdit, Plus, Sparkles } from 'lucide-react';

interface PlannerViewProps {
  items: ContentItem[];
  onSelectItem: (item: ContentItem) => void;
  onUpdateStatus: (itemId: string, status: ContentStatus) => void;
  onNewNoteClick: () => void;
}

const DAYS_OF_WEEK = [
  { day: 'Poniedziałek', slot: '08:30 (LinkedIn & X)' },
  { day: 'Wtorek', slot: '12:15 (Karuzela IG)' },
  { day: 'Środa', slot: '17:45 (TikTok/Reels)' },
  { day: 'Czwartek', slot: '08:30 (LinkedIn & X)' },
  { day: 'Piątek', slot: '12:15 (Karuzela PDF)' },
  { day: 'Sobota', slot: '10:00 (Podsumowanie)' },
  { day: 'Niedziela', slot: '19:00 (Strategia)' }
];

export const PlannerView: React.FC<PlannerViewProps> = ({
  items,
  onSelectItem,
  onUpdateStatus,
  onNewNoteClick
}) => {
  const getStatusBadge = (status: ContentStatus) => {
    switch (status) {
      case 'published':
        return (
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Opublikowano
          </span>
        );
      case 'scheduled':
        return (
          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold flex items-center gap-1">
            <Send className="w-3 h-3" /> Zaplanowano
          </span>
        );
      case 'review':
        return (
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> Do Przeglądu
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold flex items-center gap-1">
            <FileEdit className="w-3 h-3" /> Szkic
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold uppercase tracking-wider">
                3. Strategist & Planner
              </span>
              <span className="text-xs text-slate-400">• Harmonogram Publikacji</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              Planer Tygodniowy i Macierz Treści
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Zarządzaj statusem przygotowanych wpisów, przypisuj ich optymalne godziny publikacji i dbaj o właściwy balans filarów tematycznych.
            </p>
          </div>

          <button
            onClick={onNewNoteClick}
            className="flex items-center space-x-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Dodaj Wpis Z Notatki</span>
          </button>
        </div>
      </div>

      {/* Pillar Balance Bar */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          📊 Rozkład Filary Treści (Content Pillars Balance)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950 p-3 rounded-xl border border-cyan-900/40">
            <div className="text-[10px] text-cyan-400 font-bold uppercase">Tech Tip (40%)</div>
            <div className="text-lg font-bold text-white mt-0.5">Praktiyka & Kod</div>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-indigo-900/40">
            <div className="text-[10px] text-indigo-400 font-bold uppercase">Storytelling (30%)</div>
            <div className="text-lg font-bold text-white mt-0.5">Błędy & Lekcje</div>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-purple-900/40">
            <div className="text-[10px] text-purple-400 font-bold uppercase">Education (20%)</div>
            <div className="text-lg font-bold text-white mt-0.5">Karuzele & Cheatsheety</div>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-emerald-900/40">
            <div className="text-[10px] text-emerald-400 font-bold uppercase">Thought Leadership (10%)</div>
            <div className="text-lg font-bold text-white mt-0.5">Wizja & Przyszłość</div>
          </div>
        </div>
      </div>

      {/* Weekly Matrix Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {DAYS_OF_WEEK.map((dayInfo, idx) => {
          const itemForDay = items[idx % items.length];

          return (
            <div
              key={idx}
              className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800 space-y-3 flex flex-col justify-between min-h-[220px]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-xs text-white">{dayInfo.day}</span>
                  <span className="text-[9px] text-cyan-400 font-mono flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {dayInfo.slot.split(' ')[0]}
                  </span>
                </div>

                {itemForDay ? (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      {getStatusBadge(itemForDay.status)}
                    </div>

                    <h4
                      onClick={() => onSelectItem(itemForDay)}
                      className="text-xs font-bold text-slate-200 hover:text-cyan-300 cursor-pointer line-clamp-3 leading-tight"
                    >
                      {itemForDay.title}
                    </h4>

                    <div className="text-[10px] text-slate-400 bg-slate-950 p-1.5 rounded font-mono truncate">
                      filar: {itemForDay.pillar}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 text-center text-[11px] text-slate-600">
                    Brak zaplanowanego posta
                  </div>
                )}
              </div>

              {itemForDay && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                  <select
                    value={itemForDay.status}
                    onChange={e => onUpdateStatus(itemForDay.id, e.target.value as ContentStatus)}
                    className="bg-slate-950 text-slate-300 border border-slate-800 rounded px-1.5 py-1 text-[10px] focus:outline-none"
                  >
                    <option value="draft">Szkic</option>
                    <option value="review">Do Przeglądu</option>
                    <option value="scheduled">Zaplanowany</option>
                    <option value="published">Opublikowany</option>
                  </select>

                  <button
                    onClick={() => onSelectItem(itemForDay)}
                    className="text-cyan-400 hover:underline font-bold"
                  >
                    Otwórz ➔
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
