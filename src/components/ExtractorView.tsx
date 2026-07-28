import React, { useState, useRef, useEffect } from 'react';
import { BrandVault, ContentItem, RawNoteSample } from '../types/content';
import { SAMPLE_RAW_NOTES } from '../services/mockData';
import { extractNoteContent } from '../services/aiService';
import { Sparkles, Mic, MicOff, ArrowRight, Loader2, Lightbulb, Flame, FileText, CheckCircle2 } from 'lucide-react';

interface ExtractorViewProps {
  brandVault: BrandVault;
  onContentGenerated: (item: ContentItem) => void;
  onNavigateToPlayground: () => void;
}

export const ExtractorView: React.FC<ExtractorViewProps> = ({
  brandVault,
  onContentGenerated,
  onNavigateToPlayground
}) => {
  const [noteText, setNoteText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [latestGeneratedItem, setLatestGeneratedItem] = useState<ContentItem | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Toggle Dictation / Voice Recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      // Audio visualizer simulation
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 32;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((p, c) => p + c, 0) / dataArray.length;
        setAudioLevel(avg);
        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();

      // Speech Recognition simulation / dictation text append
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'pl-PL';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event: any) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          if (transcript) {
            setNoteText(prev => (prev ? prev + ' ' + transcript : transcript));
          }
        };

        recognition.start();
        (mediaRecorder as any).speechRec = recognition;
      } else {
        // Dictation fallback mock append
        setNoteText(prev => prev + '\n[Głosówka 13:42]: Dzisiaj podczas testów wydajności zauważyłem, że usuwanie starych wpisów w cronie blokowało całą tabelę zamówień...');
      }

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.warn('Mikrofon niedostępny:', err);
      alert('Nie udało się uzyskać dostępu do mikrofonu. Możesz wkleić notatkę tekstową.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      if ((mediaRecorderRef.current as any).speechRec) {
        (mediaRecorderRef.current as any).speechRec.stop();
      }
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      mediaRecorderRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setIsRecording(false);
    setAudioLevel(0);
  };

  const handleSampleClick = (sample: RawNoteSample) => {
    setNoteText(sample.content);
  };

  const handleExtract = async () => {
    if (!noteText.trim()) return;
    setIsExtracting(true);

    try {
      const extracted = await extractNoteContent(noteText, brandVault);

      const newItem: ContentItem = {
        id: 'content-' + Date.now(),
        rawNoteId: 'note-' + Date.now(),
        rawNoteText: noteText,
        title: extracted.title,
        status: 'draft',
        scheduledAt: null,
        pillar: extracted.pillar || 'Tech Tip',
        extractedInsight: extracted.extractedInsight,
        linkedIn: extracted.linkedIn,
        xThread: extracted.xThread,
        igCarousel: extracted.igCarousel,
        tiktokScript: extracted.tiktokScript,
        visualPrompt: extracted.visualPrompt,
        stats: {
          impressions: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          clicks: 0
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setLatestGeneratedItem(newItem);
      onContentGenerated(newItem);
    } catch (err) {
      console.error('Błąd ekstrakcji:', err);
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold uppercase tracking-wider">
              2. "Mięso" Extractor
            </span>
            <span className="text-xs text-slate-400">• Konwersja Notatek w Koncepty Marketingowe</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
            Wyciągnij Mięso z Surowej Notatki
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Wklej nieuporządkowane myśli, fragmenty kodu lub nagraj głosówkę. AI przeprowadzi dekompozycję na problem, wniosek i wartość, wycinając lanie wody.
          </p>
        </div>
      </div>

      {/* Preset Sample Notes Drawer */}
      <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-cyan-400" /> Przykładowe Notatki do Przetestowania:
          </span>
          <span className="text-[10px] text-slate-500">Kliknij, aby wkleić</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SAMPLE_RAW_NOTES.map(sample => (
            <button
              key={sample.id}
              onClick={() => handleSampleClick(sample)}
              className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800/80 rounded-lg text-left transition-all text-xs group"
            >
              <div className="font-semibold text-slate-300 group-hover:text-cyan-300 truncate">
                📝 {sample.title}
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                {sample.category}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Note Input Card */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <span>💡 Surowa Notatka / Przemyślenie / Głosówka</span>
          </label>

          {/* Microphone Dictation Trigger */}
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              isRecording
                ? 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            {isRecording ? (
              <>
                <MicOff className="w-4 h-4 text-red-400" />
                <span>Zatrzymaj Dyktowanie ({Math.round(audioLevel)}dB)</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-cyan-400" />
                <span>Dyktuj Głosówkę</span>
              </>
            )}
          </button>
        </div>

        {/* Text Area */}
        <div className="relative">
          <textarea
            rows={7}
            placeholder="Wklej chaotyczną notatkę, przemyślenia z dzisiejszego dnia lub kliknij 'Dyktuj Głosówkę'..."
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 focus:outline-none focus:border-cyan-500 placeholder:text-slate-600 leading-relaxed font-mono"
          />

          {isRecording && (
            <div className="absolute bottom-4 right-4 flex items-center space-x-2 bg-red-950/90 border border-red-800 px-3 py-1.5 rounded-lg text-xs text-red-300 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>Nagrywanie głosu w toku...</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500">
            Długośćnotatki: {noteText.length} znaków
          </span>

          <button
            onClick={handleExtract}
            disabled={isExtracting || !noteText.trim()}
            className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-lg shadow-indigo-500/20 active:scale-95 cursor-pointer"
          >
            {isExtracting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Ekstrahuję Mięso & Generuję Formaty...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Wyciągnij Mięso & Stwórz Formaty</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Extraction Results (Mięso) Display */}
      {latestGeneratedItem && latestGeneratedItem.extractedInsight && (
        <div className="bg-slate-900/95 p-6 rounded-2xl border border-emerald-900/50 space-y-6 shadow-2xl animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase">
                  ✓ Dekompozycja Zakończona
                </span>
                <span className="text-xs text-slate-400">Tytuł: {latestGeneratedItem.title}</span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">
                Wycięte Mięso (Core Insight Architecture)
              </h2>
            </div>

            <button
              onClick={onNavigateToPlayground}
              className="flex items-center space-x-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-emerald-500/20"
            >
              <span>Edytuj w Multi-Playgroundzie</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Core Insight */}
            <div className="bg-slate-950 p-4 rounded-xl border border-cyan-900/40 space-y-2">
              <div className="text-xs font-bold text-cyan-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Lightbulb className="w-4 h-4" /> Core Insight (1 zdanie)
              </div>
              <p className="text-sm font-semibold text-slate-200 leading-snug">
                "{latestGeneratedItem.extractedInsight.coreInsight}"
              </p>
            </div>

            {/* Problem / Story */}
            <div className="bg-slate-950 p-4 rounded-xl border border-amber-900/40 space-y-2">
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Flame className="w-4 h-4" /> Problem & Story
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {latestGeneratedItem.extractedInsight.problemStory}
              </p>
            </div>

            {/* Value / Lesson */}
            <div className="bg-slate-950 p-4 rounded-xl border border-emerald-900/40 space-y-2">
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" /> Lekcja & Wartość
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {latestGeneratedItem.extractedInsight.valueLesson}
              </p>
            </div>
          </div>

          {/* Key Takeaways */}
          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              📌 Konkretne Wnioski Wypunktowane
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {latestGeneratedItem.extractedInsight.keyTakeaways.map((takeaway, idx) => (
                <li key={idx} className="text-xs text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-850 flex items-start gap-2">
                  <span className="text-cyan-400 font-bold">{idx + 1}.</span>
                  <span>{takeaway}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
