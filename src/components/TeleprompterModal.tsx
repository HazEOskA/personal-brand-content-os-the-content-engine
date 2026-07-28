import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, X, Type, Gauge, FlipHorizontal } from 'lucide-react';

interface TeleprompterModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  scriptText: string;
}

export const TeleprompterModal: React.FC<TeleprompterModalProps> = ({
  isOpen,
  onClose,
  title,
  scriptText
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(2); // 1-10 scroll speed
  const [fontSize, setFontSize] = useState(36); // 20 - 64px
  const [isMirrored, setIsMirrored] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      return;
    }

    const scrollLoop = () => {
      if (containerRef.current && isPlaying) {
        containerRef.current.scrollTop += speed * 0.8;
        const maxScroll = containerRef.current.scrollHeight - containerRef.current.clientHeight;
        if (maxScroll > 0) {
          setScrollProgress((containerRef.current.scrollTop / maxScroll) * 100);
        }
      }
      animationRef.current = requestAnimationFrame(scrollLoop);
    };

    if (isPlaying) {
      animationRef.current = requestAnimationFrame(scrollLoop);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, speed, isOpen]);

  const resetScroll = () => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
      setScrollProgress(0);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-between p-4 sm:p-8 animate-fadeIn">
      {/* Top Control Bar */}
      <div className="w-full max-w-4xl bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 z-20 backdrop-blur-md shadow-2xl">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-3 rounded-xl font-bold transition-all shadow-lg ${
              isPlaying
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
          </button>

          <button
            onClick={resetScroll}
            className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all"
            title="Resetuj pozycję"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <div className="hidden sm:block text-slate-300 font-bold text-sm truncate max-w-xs">
            🎥 Teleprompter: {title}
          </div>
        </div>

        {/* Adjustments */}
        <div className="flex items-center space-x-4 text-xs text-slate-300">
          {/* Speed Slider */}
          <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <Gauge className="w-4 h-4 text-cyan-400" />
            <span className="font-mono text-[10px]">Prędkość: {speed}x</span>
            <input
              type="range"
              min="1"
              max="8"
              step="0.5"
              value={speed}
              onChange={e => setSpeed(parseFloat(e.target.value))}
              className="w-16 accent-cyan-400"
            />
          </div>

          {/* Font Size Slider */}
          <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <Type className="w-4 h-4 text-indigo-400" />
            <span className="font-mono text-[10px]">{fontSize}px</span>
            <input
              type="range"
              min="20"
              max="56"
              step="2"
              value={fontSize}
              onChange={e => setFontSize(parseInt(e.target.value))}
              className="w-16 accent-indigo-400"
            />
          </div>

          {/* Mirror Toggle */}
          <button
            onClick={() => setIsMirrored(!isMirrored)}
            className={`p-2 rounded-xl border transition-all ${
              isMirrored
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-950 text-slate-400 border-slate-800'
            }`}
            title="Lustrzane odbicie dla szkła promptera"
          >
            <FlipHorizontal className="w-4 h-4" />
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            className="p-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-4xl h-1 bg-slate-900 rounded-full my-2 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Prompter Canvas Area */}
      <div
        ref={containerRef}
        className="w-full max-w-4xl flex-1 overflow-y-auto px-6 py-20 my-2 bg-slate-950 rounded-2xl border border-slate-900 relative shadow-inner select-none cursor-pointer"
        onClick={() => setIsPlaying(!isPlaying)}
      >
        {/* Eye Line Indicator */}
        <div className="sticky top-1/3 left-0 w-full border-b-2 border-cyan-500/40 pointer-events-none z-10 flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase bg-cyan-500 text-slate-950 px-1.5 py-0.5 rounded font-bold">
            EYE-LINE (WZROK)
          </span>
          <span className="text-[10px] font-mono text-cyan-400">kliknij ekran, aby zatrzymać</span>
        </div>

        {/* Script Content */}
        <div
          className={`transition-all duration-200 font-bold leading-relaxed text-slate-100 text-center tracking-wide max-w-3xl mx-auto space-y-12 ${
            isMirrored ? 'scale-x-[-1]' : ''
          }`}
          style={{ fontSize: `${fontSize}px` }}
        >
          <div className="h-40" /> {/* Top spacing */}
          {scriptText.split('\n\n').map((paragraph, idx) => (
            <p key={idx} className="hover:text-cyan-300 transition-colors">
              {paragraph}
            </p>
          ))}
          <div className="h-96" /> {/* Bottom spacing */}
        </div>
      </div>
    </div>
  );
};
