import React, { useState } from 'react';
import { BrandVault, ContentItem, CarouselStyle, TikTokScriptRow } from '../types/content';
import { CarouselRenderer } from './CarouselRenderer';
import { TeleprompterModal } from './TeleprompterModal';
import { toUnicodeBold, toUnicodeItalic, getRealCharCount } from '../utils/unicodeUtils';
import { refineTextWithAI } from '../services/aiService';
import {
  Linkedin,
  Twitter,
  Instagram,
  Video,
  Image as ImageIcon,
  Copy,
  Check,
  Wand2,
  Plus,
  Trash2,
  Sparkles,
  Eye,
  Hash,
  Play,
  RotateCcw,
  AlignLeft,
  Bold,
  Italic
} from 'lucide-react';

interface MultiPlaygroundViewProps {
  item: ContentItem;
  brandVault: BrandVault;
  onUpdateItem: (updated: ContentItem) => void;
}

export type PlaygroundSubTab = 'linkedin' | 'x' | 'carousel' | 'tiktok' | 'visual';

export const MultiPlaygroundView: React.FC<MultiPlaygroundViewProps> = ({
  item,
  brandVault,
  onUpdateItem
}) => {
  const [subTab, setSubTab] = useState<PlaygroundSubTab>('linkedin');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [isRefining, setIsRefining] = useState(false);
  const [showTeleprompter, setShowTeleprompter] = useState(false);

  const handleCopy = (text: string, sectionName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionName);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  // LinkedIn Refiners
  const handleRefineLinkedIn = async (instruction: string) => {
    setIsRefining(true);
    try {
      const fullText = item.linkedIn.hooks[item.linkedIn.selectedHookIndex] + '\n\n' + item.linkedIn.body;
      const refined = await refineTextWithAI(fullText, instruction, brandVault);

      const parts = refined.split('\n\n');
      const newHook = parts[0] || item.linkedIn.hooks[0];
      const newBody = parts.slice(1).join('\n\n') || item.linkedIn.body;

      const newHooks = [...item.linkedIn.hooks];
      newHooks[item.linkedIn.selectedHookIndex] = newHook;

      onUpdateItem({
        ...item,
        linkedIn: {
          ...item.linkedIn,
          hooks: newHooks,
          body: newBody
        }
      });
    } catch (err) {
      console.error('Błąd ulepszania tekstu:', err);
    } finally {
      setIsRefining(false);
    }
  };

  // Apply Unicode Bold to selected text in LinkedIn editor
  const handleApplyUnicodeBold = () => {
    const selected = window.getSelection()?.toString();
    if (!selected) return;
    const bolded = toUnicodeBold(selected);
    const updatedBody = item.linkedIn.body.replace(selected, bolded);
    onUpdateItem({
      ...item,
      linkedIn: { ...item.linkedIn, body: updatedBody }
    });
  };

  // Twitter Thread Handlers
  const handleUpdateTweet = (index: number, newText: string) => {
    const updated = [...item.xThread.tweets];
    updated[index] = newText;
    onUpdateItem({
      ...item,
      xThread: { ...item.xThread, tweets: updated }
    });
  };

  const handleAddTweet = () => {
    const nextNum = item.xThread.tweets.length + 1;
    onUpdateItem({
      ...item,
      xThread: {
        ...item.xThread,
        tweets: [...item.xThread.tweets, `${nextNum}/ Zapisz ten wpis i podaj dalej! 🧵`]
      }
    });
  };

  const handleDeleteTweet = (index: number) => {
    if (item.xThread.tweets.length <= 1) return;
    const updated = item.xThread.tweets.filter((_, i) => i !== index);
    onUpdateItem({
      ...item,
      xThread: { ...item.xThread, tweets: updated }
    });
  };

  // Carousel Handlers
  const handleUpdateSlide = (index: number, headline: string, body: string, visualIdea: string) => {
    const updatedSlides = [...item.igCarousel.slides];
    updatedSlides[index] = {
      ...updatedSlides[index],
      headline,
      body,
      visualIdea
    };
    onUpdateItem({
      ...item,
      igCarousel: { ...item.igCarousel, slides: updatedSlides }
    });
  };

  const handleAddSlide = () => {
    const nextNum = item.igCarousel.slides.length + 1;
    onUpdateItem({
      ...item,
      igCarousel: {
        ...item.igCarousel,
        slides: [
          ...item.igCarousel.slides,
          {
            slideNumber: nextNum,
            headline: `Slajd ${nextNum}: Kluczowy Wniosek`,
            body: 'Opis szczegółowy danego punktu z wycięciem zbędnych słów.',
            visualIdea: 'Ikonka wykrzyknika i podświetlenie kodu'
          }
        ]
      }
    });
  };

  const handleStyleChange = (style: CarouselStyle) => {
    onUpdateItem({
      ...item,
      igCarousel: { ...item.igCarousel, style }
    });
  };

  // TikTok Script Handlers
  const handleUpdateScriptRow = (index: number, field: keyof TikTokScriptRow, val: string) => {
    const updatedRows = [...item.tiktokScript.rows];
    updatedRows[index] = { ...updatedRows[index], [field]: val };
    onUpdateItem({
      ...item,
      tiktokScript: { ...item.tiktokScript, rows: updatedRows }
    });
  };

  const currentLinkedInHook = item.linkedIn.hooks[item.linkedIn.selectedHookIndex] || item.linkedIn.hooks[0] || '';
  const fullLinkedInText = `${currentLinkedInHook}\n\n${item.linkedIn.body}\n\n${item.linkedIn.hashtags.join(' ')}`;

  // Construct script text for Teleprompter
  const fullTeleprompterScript = `${item.tiktokScript.hookOptions[item.tiktokScript.selectedHookIndex] || ''}\n\n` +
    item.tiktokScript.rows.map(r => r.voice).join('\n\n');

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title & Format Switcher Header */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-xs font-bold uppercase">
                Multi-Playground
              </span>
              <span className="text-xs text-slate-400 font-mono">ID: {item.id}</span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-1">
              {item.title}
            </h1>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleCopy(fullLinkedInText, 'Full Post')}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
            >
              {copiedSection === 'Full Post' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Skopiowano Wpis!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-cyan-400" />
                  <span>Kopiuj Gotowy Post</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Tabs Format Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setSubTab('linkedin')}
            className={`flex items-center justify-center space-x-2 p-3 rounded-xl text-xs font-bold transition-all border ${
              subTab === 'linkedin'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Linkedin className="w-4 h-4 text-cyan-400" />
            <span>LinkedIn</span>
          </button>

          <button
            onClick={() => setSubTab('x')}
            className={`flex items-center justify-center space-x-2 p-3 rounded-xl text-xs font-bold transition-all border ${
              subTab === 'x'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Twitter className="w-4 h-4 text-cyan-400" />
            <span>X (Thread)</span>
          </button>

          <button
            onClick={() => setSubTab('carousel')}
            className={`flex items-center justify-center space-x-2 p-3 rounded-xl text-xs font-bold transition-all border ${
              subTab === 'carousel'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Instagram className="w-4 h-4 text-indigo-400" />
            <span>Karuzela PDF/PNG</span>
          </button>

          <button
            onClick={() => setSubTab('tiktok')}
            className={`flex items-center justify-center space-x-2 p-3 rounded-xl text-xs font-bold transition-all border ${
              subTab === 'tiktok'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Video className="w-4 h-4 text-emerald-400" />
            <span>Wideo & Prompter</span>
          </button>

          <button
            onClick={() => setSubTab('visual')}
            className={`flex items-center justify-center space-x-2 p-3 rounded-xl text-xs font-bold transition-all border ${
              subTab === 'visual'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-amber-400" />
            <span>Grafika AI</span>
          </button>
        </div>
      </div>

      {/* 1. LINKEDIN TAB */}
      {subTab === 'linkedin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Editor Side (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Hook A/B Switcher */}
            <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-400" /> Generator Hooków A/B (3-Sekundy na Przynętę)
                </span>
                <span className="text-[10px] text-slate-500">Kliknij, aby wybrać hook</span>
              </div>

              <div className="space-y-2">
                {item.linkedIn.hooks.map((hook, idx) => (
                  <button
                    key={idx}
                    onClick={() =>
                      onUpdateItem({
                        ...item,
                        linkedIn: { ...item.linkedIn, selectedHookIndex: idx }
                      })
                    }
                    className={`w-full p-3 rounded-xl text-left text-xs font-medium transition-all border ${
                      item.linkedIn.selectedHookIndex === idx
                        ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-md font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] text-cyan-400 uppercase">
                        Wariant Hook {String.fromCharCode(65 + idx)}
                      </span>
                      {item.linkedIn.selectedHookIndex === idx && (
                        <span className="text-[10px] bg-cyan-500 text-slate-950 px-1.5 py-0.2 rounded font-bold">
                          WYBRANY
                        </span>
                      )}
                    </div>
                    <div>"{hook}"</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Post Body Editor & Formatting Tools */}
            <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Edytor Treści Posta LinkedIn</span>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleApplyUnicodeBold}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs"
                    title="Pogrub zaznaczony tekst (Unicode)"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <textarea
                rows={10}
                value={item.linkedIn.body}
                onChange={e =>
                  onUpdateItem({
                    ...item,
                    linkedIn: { ...item.linkedIn, body: e.target.value }
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
              />

              {/* AI Quick Refiners */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <Wand2 className="w-3.5 h-3.5 text-indigo-400" /> Szybkie Przeredagowanie z AI:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleRefineLinkedIn('Zrób bardziej kontrowersyjnie i bezpośrednio')}
                    disabled={isRefining}
                    className="px-3 py-1.5 bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-800/50 text-indigo-300 rounded-lg text-xs font-medium disabled:opacity-50"
                  >
                    🔥 Bardziej Kontrowersyjnie
                  </button>

                  <button
                    onClick={() => handleRefineLinkedIn('Uprość język, wyczyść lanie wody, użyj krótszych zdań')}
                    disabled={isRefining}
                    className="px-3 py-1.5 bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-800/50 text-cyan-300 rounded-lg text-xs font-medium disabled:opacity-50"
                  >
                    ✂️ Uprość i Skróć
                  </button>

                  <button
                    onClick={() => handleRefineLinkedIn('Dodaj mocne pytanie rekrutujące komentarze na końcu')}
                    disabled={isRefining}
                    className="px-3 py-1.5 bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-800/50 text-emerald-300 rounded-lg text-xs font-medium disabled:opacity-50"
                  >
                    💬 Zmaksymalizuj Komentarze
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live LinkedIn Preview Side (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Linkedin className="w-4 h-4 text-cyan-400" /> Podgląd na Żywo (Test Truncacji "...zobacz więcej")
                </span>
              </div>

              {/* LinkedIn Post Card Simulation */}
              <div className="bg-white text-slate-900 p-4 rounded-xl border border-slate-200 space-y-3 font-sans shadow-xl text-xs">
                {/* Author Info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <img
                      src={brandVault.creatorAvatar}
                      alt={brandVault.creatorName}
                      className="w-10 h-10 rounded-full object-cover border border-slate-300"
                    />
                    <div>
                      <div className="font-bold text-slate-950 leading-none">{brandVault.creatorName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{brandVault.creatorRole}</div>
                      <div className="text-[10px] text-slate-400">Teraz • 🌐</div>
                    </div>
                  </div>
                  <button className="text-cyan-700 font-bold text-xs hover:bg-cyan-50 px-2 py-1 rounded">
                    + Obserwuj
                  </button>
                </div>

                {/* Hook Line with fold line indicator */}
                <div className="pt-2">
                  <div className="font-bold text-slate-900 leading-snug">
                    {currentLinkedInHook}
                  </div>

                  {/* LinkedIn fold line truncation boundary notice */}
                  <div className="my-2 border-b-2 border-dashed border-red-400/60 relative flex items-center justify-center">
                    <span className="bg-red-100 text-red-700 px-2 py-0.5 text-[9px] font-bold rounded-full border border-red-300 uppercase">
                      ✂️ Linia Ucięcia LinkedIn (...zobacz więcej)
                    </span>
                  </div>

                  <div className="whitespace-pre-line text-slate-800 leading-relaxed pt-1">
                    {item.linkedIn.body}
                  </div>

                  <div className="mt-3 text-cyan-700 font-medium flex flex-wrap gap-1">
                    {item.linkedIn.hashtags.map((tag, i) => (
                      <span key={i}>{tag}</span>
                    ))}
                  </div>
                </div>

                {/* Social Bar */}
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>👍 ❤️ 💡 148</span>
                  <span>24 komentarze • 12 udostępnień</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. X (TWITTER THREAD) TAB */}
      {subTab === 'x' && (
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Twitter className="w-5 h-5 text-cyan-400" />
              Wątek X.com (Twitter Thread Generator)
            </h3>

            <button
              onClick={handleAddTweet}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Dodaj Tweet do Wątku</span>
            </button>
          </div>

          <div className="space-y-4 max-w-2xl mx-auto">
            {item.xThread.tweets.map((tweetText, idx) => {
              const charCount = getRealCharCount(tweetText);
              const isOverLimit = charCount > 280;

              return (
                <div key={idx} className="relative pl-6">
                  {/* Vertical Thread Connecting Line */}
                  {idx < item.xThread.tweets.length - 1 && (
                    <div className="absolute left-2.5 top-10 bottom-0 w-0.5 bg-slate-700" />
                  )}

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 relative shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <img
                          src={brandVault.creatorAvatar}
                          alt={brandVault.creatorName}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                        <span className="text-xs font-bold text-slate-200">{brandVault.creatorName}</span>
                        <span className="text-[10px] text-slate-500">{brandVault.creatorHandle}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span
                          className={`text-xs font-mono font-bold ${
                            isOverLimit ? 'text-red-400 animate-pulse' : 'text-slate-400'
                          }`}
                        >
                          {charCount} / 280
                        </span>

                        {item.xThread.tweets.length > 1 && (
                          <button
                            onClick={() => handleDeleteTweet(idx)}
                            className="text-slate-500 hover:text-red-400 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={tweetText}
                      onChange={e => handleUpdateTweet(idx, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono leading-relaxed"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. INSTAGRAM / LINKEDIN CAROUSEL TAB */}
      {subTab === 'carousel' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Slide Editor List (6 cols) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Wybierz Szablon Graficzny</h3>
                <div className="flex gap-2 text-xs">
                  {(['cyber', 'minimal', 'bold', 'gradient'] as CarouselStyle[]).map(styleKey => (
                    <button
                      key={styleKey}
                      onClick={() => handleStyleChange(styleKey)}
                      className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] border transition-all ${
                        item.igCarousel.style === styleKey
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {styleKey}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {item.igCarousel.slides.map((slide, idx) => (
                  <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-cyan-400">
                      <span>Slajd {slide.slideNumber}</span>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Nagłówek Slajdu
                      </label>
                      <input
                        type="text"
                        value={slide.headline}
                        onChange={e =>
                          handleUpdateSlide(idx, e.target.value, slide.body, slide.visualIdea)
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Treść Slajdu
                      </label>
                      <textarea
                        rows={2}
                        value={slide.body}
                        onChange={e =>
                          handleUpdateSlide(idx, slide.headline, e.target.value, slide.visualIdea)
                        }
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                ))}

                <button
                  onClick={handleAddSlide}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition-all flex items-center justify-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Dodaj Kolejny Slajd</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Renderer Side (6 cols) */}
          <div className="lg:col-span-6">
            <CarouselRenderer
              slides={item.igCarousel.slides}
              style={item.igCarousel.style}
              creatorName={brandVault.creatorName}
              creatorHandle={brandVault.creatorHandle}
              creatorAvatar={brandVault.creatorAvatar}
            />
          </div>
        </div>
      )}

      {/* 4. TIKTOK / REELS SCRIPT & TELEPROMPTER TAB */}
      {subTab === 'tiktok' && (
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" />
                Scenariusz Wideo 3-Szpaltowy & Teleprompter
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Podział na audio, obraz (B-roll) oraz teksty na ekranie. Uruchom wbudowany teleprompter do nagrywania.
              </p>
            </div>

            <button
              onClick={() => setShowTeleprompter(true)}
              className="flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
            >
              <Play className="w-4 h-4" />
              <span>Otwórz Teleprompter Do Nagrywania</span>
            </button>
          </div>

          {/* 3-Column Table Editor */}
          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs text-slate-200">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3 w-1/3">🗣️ Co mówisz (Voice/Audio)</th>
                  <th className="p-3 w-1/3">📹 Co widać (B-Roll / Visual)</th>
                  <th className="p-3 w-1/3">🔤 Tekst na ekranie (Overlay)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/60">
                {item.tiktokScript.rows.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="p-3">
                      <textarea
                        rows={2}
                        value={row.voice}
                        onChange={e => handleUpdateScriptRow(idx, 'voice', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                      />
                    </td>
                    <td className="p-3">
                      <textarea
                        rows={2}
                        value={row.visual}
                        onChange={e => handleUpdateScriptRow(idx, 'visual', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={row.textOnScreen}
                        onChange={e => handleUpdateScriptRow(idx, 'textOnScreen', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. AI VISUAL TAB */}
      {subTab === 'visual' && (
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-amber-400" />
            AI Visual & Prompt Generator
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                Wygenerowany Prompt dla Midjourney / Flux / DALL-E:
              </label>
              <textarea
                rows={4}
                value={item.visualPrompt.prompt}
                onChange={e =>
                  onUpdateItem({
                    ...item,
                    visualPrompt: { ...item.visualPrompt, prompt: e.target.value }
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-amber-300 leading-relaxed focus:outline-none focus:border-amber-500"
              />

              <button
                onClick={() => handleCopy(item.visualPrompt.prompt, 'Prompt')}
                className="flex items-center space-x-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all"
              >
                <Copy className="w-4 h-4" />
                <span>Kopiuj Prompt Do Schowka</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">Podgląd Wizualizera</label>
              <img
                src={item.visualPrompt.imageUrl || 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80'}
                alt="AI Visual"
                className="w-full h-48 object-cover rounded-xl border border-slate-800 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Teleprompter Modal */}
      <TeleprompterModal
        isOpen={showTeleprompter}
        onClose={() => setShowTeleprompter(false)}
        title={item.title}
        scriptText={fullTeleprompterScript}
      />
    </div>
  );
};
