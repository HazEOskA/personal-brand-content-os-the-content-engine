import React, { useRef, useState } from 'react';
import { CarouselSlide, CarouselStyle } from '../types/content';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import { Download, FileSpreadsheet, Eye, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

interface CarouselRendererProps {
  slides: CarouselSlide[];
  style: CarouselStyle;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
}

export const CarouselRenderer: React.FC<CarouselRendererProps> = ({
  slides,
  style,
  creatorName,
  creatorHandle,
  creatorAvatar
}) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);

  const activeSlide = slides[activeSlideIndex] || slides[0];

  // Theme style mappings
  const getStyleClasses = (themeStyle: CarouselStyle) => {
    switch (themeStyle) {
      case 'cyber':
        return {
          bg: 'bg-slate-950 text-slate-100 border-cyan-500/30',
          accent: 'text-cyan-400 font-mono',
          badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
          titleFont: 'font-bold tracking-tight text-white',
          cardBg: 'bg-slate-900/90 border-slate-800'
        };
      case 'minimal':
        return {
          bg: 'bg-stone-100 text-stone-900 border-stone-300',
          accent: 'text-stone-700 font-serif',
          badge: 'bg-stone-300/60 text-stone-900 border-stone-400',
          titleFont: 'font-serif font-extrabold text-stone-950 tracking-wide',
          cardBg: 'bg-white/90 border-stone-200'
        };
      case 'bold':
        return {
          bg: 'bg-zinc-950 text-yellow-400 border-yellow-500/50',
          accent: 'text-yellow-300 font-black uppercase',
          badge: 'bg-yellow-400 text-slate-950 font-black',
          titleFont: 'font-black uppercase tracking-wider text-yellow-400',
          cardBg: 'bg-zinc-900 border-yellow-500/30'
        };
      case 'gradient':
      default:
        return {
          bg: 'bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 text-slate-100 border-indigo-500/30',
          accent: 'text-indigo-300 font-sans',
          badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          titleFont: 'font-extrabold text-white tracking-tight',
          cardBg: 'bg-slate-900/80 border-indigo-500/20 backdrop-blur-md'
        };
    }
  };

  const currentTheme = getStyleClasses(style);

  // Export to Multi-page PDF for LinkedIn Carousel
  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [1080, 1080]
      });

      for (let i = 0; i < slides.length; i++) {
        const slideEl = slideRefs.current[i];
        if (slideEl) {
          const dataUrl = await toPng(slideEl, { width: 1080, height: 1080, pixelRatio: 1.5 });
          if (i > 0) pdf.addPage([1080, 1080], 'portrait');
          pdf.addImage(dataUrl, 'PNG', 0, 0, 1080, 1080);
        }
      }

      pdf.save(`Carousel-${creatorHandle.replace('@', '')}-LinkedIn.pdf`);
    } catch (err) {
      console.error('Błąd eksportu PDF:', err);
      alert('Nie udało się wygenerować pliku PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  // Download all slides as PNG images
  const exportToPNG = async () => {
    setIsExporting(true);
    try {
      for (let i = 0; i < slides.length; i++) {
        const slideEl = slideRefs.current[i];
        if (slideEl) {
          const dataUrl = await toPng(slideEl, { width: 1080, height: 1080, pixelRatio: 1.5 });
          const link = document.createElement('a');
          link.download = `Slide-${i + 1}-Carousel.png`;
          link.href = dataUrl;
          link.click();
        }
      }
    } catch (err) {
      console.error('Błąd eksportu PNG:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
          <Eye className="w-4 h-4 text-cyan-400" />
          <span>Podgląd Slajdu {activeSlideIndex + 1} z {slides.length}</span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={exportToPDF}
            disabled={isExporting}
            className="flex items-center space-x-2 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md active:scale-95 disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            <span>Pobierz PDF dla LinkedIn</span>
          </button>

          <button
            onClick={exportToPNG}
            disabled={isExporting}
            className="flex items-center space-x-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>Pobierz Paczkę PNG (IG)</span>
          </button>
        </div>
      </div>

      {/* Slide Navigation Controls */}
      <div className="flex items-center justify-center space-x-4">
        <button
          onClick={() => setActiveSlideIndex(Math.max(0, activeSlideIndex - 1))}
          disabled={activeSlideIndex === 0}
          className="p-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl transition-all"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-1">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlideIndex(idx)}
              className={`w-3 h-3 rounded-full transition-all ${
                activeSlideIndex === idx ? 'bg-cyan-400 w-6' : 'bg-slate-700 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <button
          onClick={() => setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1))}
          disabled={activeSlideIndex === slides.length - 1}
          className="p-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl transition-all"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Main Visible Preview Stage */}
      <div className="flex justify-center">
        <div
          className={`w-[400px] h-[400px] rounded-2xl border p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden transition-all duration-300 ${currentTheme.bg}`}
        >
          {/* Header Identity */}
          <div className="flex items-center justify-between border-b border-current/10 pb-3">
            <div className="flex items-center space-x-2.5">
              <img
                src={creatorAvatar}
                alt={creatorName}
                className="w-8 h-8 rounded-full object-cover border border-current/20"
              />
              <div>
                <div className="text-xs font-bold leading-none">{creatorName}</div>
                <div className="text-[10px] opacity-70 mt-0.5">{creatorHandle}</div>
              </div>
            </div>

            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${currentTheme.badge}`}>
              Slajd {activeSlide.slideNumber} / {slides.length}
            </span>
          </div>

          {/* Slide Main Body */}
          <div className="my-auto space-y-3 text-center px-2">
            <h3 className={`text-xl leading-tight ${currentTheme.titleFont}`}>
              {activeSlide.headline}
            </h3>

            <p className="text-xs leading-relaxed opacity-90 font-medium">
              {activeSlide.body}
            </p>

            {activeSlide.visualIdea && (
              <div className={`mt-3 p-2 rounded-lg text-[10px] border ${currentTheme.cardBg}`}>
                💡 Sugestia oprawy: {activeSlide.visualIdea}
              </div>
            )}
          </div>

          {/* Footer Swipe Call */}
          <div className="flex items-center justify-between pt-3 border-t border-current/10 text-[10px] opacity-75">
            <span>Zapisz ten post 📌</span>
            <span className="font-mono">Przesuń w lewo ➔</span>
          </div>
        </div>
      </div>

      {/* Off-Screen Full 1080x1080 Elements for High-Res PDF/PNG Generation */}
      <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none opacity-0">
        {slides.map((slide, idx) => (
          <div
            key={idx}
            ref={el => (slideRefs.current[idx] = el)}
            style={{ width: '1080px', height: '1080px' }}
            className={`p-16 flex flex-col justify-between select-none ${currentTheme.bg}`}
          >
            {/* Top Identity */}
            <div className="flex items-center justify-between border-b-2 border-current/15 pb-8">
              <div className="flex items-center space-x-6">
                <img
                  src={creatorAvatar}
                  alt={creatorName}
                  className="w-20 h-20 rounded-full object-cover border-2 border-current/30"
                />
                <div>
                  <div className="text-3xl font-extrabold">{creatorName}</div>
                  <div className="text-xl opacity-75">{creatorHandle}</div>
                </div>
              </div>

              <div className={`px-6 py-2 rounded-xl text-xl font-bold border ${currentTheme.badge}`}>
                Slajd {slide.slideNumber} / {slides.length}
              </div>
            </div>

            {/* Middle Main Content */}
            <div className="my-auto space-y-8 text-center px-12">
              <h2 className={`text-5xl leading-tight ${currentTheme.titleFont}`}>
                {slide.headline}
              </h2>

              <p className="text-2xl leading-relaxed opacity-90">
                {slide.body}
              </p>
            </div>

            {/* Bottom Footer */}
            <div className="flex items-center justify-between pt-8 border-t-2 border-current/15 text-xl font-semibold opacity-80">
              <span>📌 Zapisz do przejrzenia w zespole</span>
              <span>Przesuń w lewo ➔</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
