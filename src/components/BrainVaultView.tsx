import React, { useState, useEffect } from 'react';
import { BrandVault } from '../types/content';
import { ShieldAlert, Plus, Trash2, CheckCircle2, UserCheck, Linkedin, Twitter, Github, Globe, Link, Unlink, ExternalLink, KeyRound, Copy, Check, Loader2, Instagram } from 'lucide-react';
import { redirectToInstagramOAuth } from '../services/instagramAuth';
import { openLinkedInOAuthPopup } from '../services/linkedinAuth';

interface BrainVaultViewProps {
  brandVault: BrandVault;
  onUpdateVault: (updated: BrandVault) => void;
}

interface ConnectedAccount {
  provider: 'linkedin' | 'x' | 'github' | 'google' | 'instagram';
  connected: boolean;
  username: string;
  displayName: string;
  avatarUrl: string;
  connectedAt: string;
}

export const BrainVaultView: React.FC<BrainVaultViewProps> = ({
  brandVault,
  onUpdateVault
}) => {
  const [vaultState, setVaultState] = useState<BrandVault>(brandVault);
  const [newBannedWord, setNewBannedWord] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Social Connections State
  const [connections, setConnections] = useState<Record<string, ConnectedAccount>>({});
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [copiedRedirectUri, setCopiedRedirectUri] = useState(false);
  const [customHandleInput, setCustomHandleInput] = useState<{ provider: string; username: string }>({ provider: '', username: '' });

  // Fetch current social connections on mount
  useEffect(() => {
    fetchConnections();

    // Listen for OAuth postMessage from callback popup
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const { provider, user } = event.data;
        if (provider && user) {
          setConnections(prev => ({
            ...prev,
            [provider]: {
              provider,
              connected: true,
              username: user.username,
              displayName: user.displayName,
              avatarUrl: user.avatarUrl,
              connectedAt: new Date().toISOString()
            }
          }));

          // Also update brand handle if connected
          if (user.username && user.username !== '@user_undefined') {
            setVaultState(prev => ({
              ...prev,
              creatorHandle: user.username,
              creatorName: user.displayName || prev.creatorName
            }));
          }
        }
        fetchConnections();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const fetchConnections = async () => {
    try {
      const res = await fetch('/api/social/connections');
      if (res.ok) {
        const data = await res.json();
        const map: Record<string, ConnectedAccount> = {};
        (data.connections || []).forEach((item: ConnectedAccount) => {
          map[item.provider] = item;
        });
        setConnections(map);
      }
    } catch (err) {
      console.error('Błąd pobierania połączeń social media:', err);
    }
  };

  const handleConnectOAuth = async (provider: string) => {
    setLoadingProvider(provider);
    // Open synchronously (same tick as the click) then navigate once the
    // URL is known — opening after an await gets silently popup-blocked
    // in Safari/Chrome because it's no longer a direct user gesture.
    const popup = window.open('about:blank', `oauth_${provider}`, 'width=600,height=750,scrollbars=yes');
    if (!popup) {
      alert('Przeglądarka zablokowała wyskakujące okno OAuth. Zezwól na pop-upy dla tej strony.');
      setLoadingProvider(null);
      return;
    }
    try {
      const res = await fetch(`/api/auth/${provider}/url`);
      const data = await res.json();
      if (data.url) {
        popup.location.href = data.url;
      } else {
        popup.close();
      }
    } catch (err) {
      console.error('Błąd połączenia OAuth:', err);
      popup.close();
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleDisconnect = async (provider: string) => {
    try {
      await fetch('/api/social/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      setConnections(prev => {
        const copy = { ...prev };
        delete copy[provider];
        return copy;
      });
    } catch (err) {
      console.error('Błąd odłączania konta:', err);
    }
  };

  const handleDirectConnect = async (provider: string) => {
    if (!customHandleInput.username.trim()) return;
    try {
      const res = await fetch('/api/social/direct-connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          username: customHandleInput.username,
          displayName: vaultState.creatorName
        })
      });
      if (res.ok) {
        const data = await res.json();
        setConnections(prev => ({ ...prev, [provider]: data.account }));
        setCustomHandleInput({ provider: '', username: '' });
      }
    } catch (err) {
      console.error('Błąd bezpośredniego połączenia:', err);
    }
  };

  const handleCopyRedirectUri = () => {
    const canonicalRedirectUri = `${window.location.origin}/auth/callback`;
    navigator.clipboard.writeText(canonicalRedirectUri);
    setCopiedRedirectUri(true);
    setTimeout(() => setCopiedRedirectUri(false), 2500);
  };

  const handleSave = () => {
    onUpdateVault(vaultState);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const addBannedWord = () => {
    if (!newBannedWord.trim()) return;
    if (!vaultState.bannedWords.includes(newBannedWord.trim().toLowerCase())) {
      setVaultState({
        ...vaultState,
        bannedWords: [...vaultState.bannedWords, newBannedWord.trim().toLowerCase()]
      });
    }
    setNewBannedWord('');
  };

  const removeBannedWord = (word: string) => {
    setVaultState({
      ...vaultState,
      bannedWords: vaultState.bannedWords.filter(w => w !== word)
    });
  };

  const addTopic = () => {
    if (!newTopic.trim()) return;
    if (!vaultState.keyTopics.includes(newTopic.trim())) {
      setVaultState({
        ...vaultState,
        keyTopics: [...vaultState.keyTopics, newTopic.trim()]
      });
    }
    setNewTopic('');
  };

  const removeTopic = (topic: string) => {
    setVaultState({
      ...vaultState,
      keyTopics: vaultState.keyTopics.filter(t => t !== topic)
    });
  };

  const applyPresetPersona = (persona: 'architect' | 'founder' | 'ai_engineer') => {
    if (persona === 'architect') {
      setVaultState({
        ...vaultState,
        creatorRole: 'Senior Software Architect',
        toneOfVoice: 'Głęboki, czysto inżynieryjny, bez lania wody, oparty na metrykach i EXPLAIN ANALYZE',
        targetAudience: 'Senior Developerzy, Tech Leadzi, Architekci Rozwiązań',
        bannedWords: ['supercharge', 'empower', 'rewolucyjny', 'synergia', 'game-changer']
      });
    } else if (persona === 'founder') {
      setVaultState({
        ...vaultState,
        creatorRole: 'B2B SaaS Founder & Bootstrapper',
        toneOfVoice: 'Biznesowy, transparentny, surowe liczby (MRR, Churn), lekcje z porażek',
        targetAudience: 'Założyciele Startupów, Product Managerowie, Solopreneurzy',
        bannedWords: ['dźwignia', 'skalowalny', 'disruptive', 'efekt synergii']
      });
    } else {
      setVaultState({
        ...vaultState,
        creatorRole: 'AI Lead & System Engineer',
        toneOfVoice: 'Nowoczesny, analityczny, zwięzły, praktyczne primery i prompty',
        targetAudience: 'Inżynierowie AI, Programiści Python/TS, Data Scientistzi',
        bannedWords: ['magia', 'rewolucjonizuje', 'przyszłość jest dziś', 'niesamowity']
      });
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-2xl border border-slate-700/80 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold uppercase tracking-wider">
                1. Brain & Style Vault
              </span>
              <span className="text-xs text-slate-400">• Konfiguracja Marki Osobistej</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              Skarbiec Stylu i Osobowości (Brand Voice)
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Tutaj definiujesz swój unikalny głos, zakazane słowa ("AI Slop"), docelową grupę odbiorców oraz przykłady najlepszych wpisów, które AI używa jako wzorce.
            </p>
          </div>

          <button
            onClick={handleSave}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
          >
            {savedSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>Zapisano Zmiany!</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Zapisz Konfigurację</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Preset Personas Selector */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-cyan-400" /> Szybkie Presety Osobowości
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => applyPresetPersona('architect')}
            className="p-3 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
          >
            <div className="text-sm font-bold text-slate-200 group-hover:text-cyan-400">
              🛠️ Senior Software Architect
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Praktyczny, zorientowany na EXPLAIN ANALYZE, wydajność backendu i optymalizację baz.
            </div>
          </button>

          <button
            onClick={() => applyPresetPersona('founder')}
            className="p-3 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
          >
            <div className="text-sm font-bold text-slate-200 group-hover:text-cyan-400">
              🚀 B2B SaaS Founder
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Surowe metryki MRR, Churn, podwyżki cen i lekcje z budowania produktu bez inwestora.
            </div>
          </button>

          <button
            onClick={() => applyPresetPersona('ai_engineer')}
            className="p-3 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
          >
            <div className="text-sm font-bold text-slate-200 group-hover:text-cyan-400">
              🤖 AI Systems Engineer
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Agenty, wywołania funkcji, optymalizacja promptów i wdrażanie modeli na produkcję.
            </div>
          </button>
        </div>
      </div>

      {/* REAL SOCIAL MEDIA CONNECTIONS (OAUTH ENGINE) */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-indigo-900/40 space-y-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
                Real OAuth Integration
              </span>
              <span className="text-xs text-slate-400">• Połączenia z Kontami Social Media</span>
            </div>
            <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
              <Link className="w-5 h-5 text-cyan-400" /> Połączone Konta Społecznościowe (Prawdziwe API / OAuth)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Kliknij "Połącz przez OAuth", aby autoryzować wyskakujące okno lub wpisz swój handle bezpośrednio.
            </p>
          </div>

          <button
            onClick={handleCopyRedirectUri}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            {copiedRedirectUri ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{copiedRedirectUri ? 'Skopiowano URL Callback!' : 'Kopiuj Redirect URI do OAuth'}</span>
          </button>
        </div>

        {/* Platform Connection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* LinkedIn */}
          {(() => {
            const isConnected = !!connections['linkedin']?.connected;
            const conn = connections['linkedin'];
            return (
              <div className={`p-4 rounded-xl border transition-all ${isConnected ? 'bg-indigo-950/30 border-indigo-500/40' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
                    <Linkedin className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {isConnected ? 'Połączono' : 'Niepołączono'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">LinkedIn</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isConnected ? (conn?.displayName || conn?.username) : 'Publikacja postów i karuzeli PDF'}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  {isConnected ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-indigo-300 font-mono font-semibold truncate max-w-[110px]">{conn.username}</span>
                      <button
                        onClick={() => handleDisconnect('linkedin')}
                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Odłącz konto LinkedIn"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={async () => {
                        setLoadingProvider('linkedin');
                        try {
                          await openLinkedInOAuthPopup();
                        } finally {
                          setLoadingProvider(null);
                        }
                      }}
                      disabled={loadingProvider === 'linkedin'}
                      className="w-full flex items-center justify-center gap-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {loadingProvider === 'linkedin' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                      <span>Connect LinkedIn</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Instagram */}
          {(() => {
            const isConnected = !!connections['instagram']?.connected;
            const conn = connections['instagram'];
            return (
              <div className={`p-4 rounded-xl border transition-all ${isConnected ? 'bg-pink-950/30 border-pink-500/40' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-pink-500/20 text-pink-400 border border-pink-500/30">
                    <Instagram className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {isConnected ? 'Połączono' : 'Niepołączono'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">Instagram</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isConnected ? (conn?.displayName || conn?.username) : 'Publikacja rolek i postów'}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  {isConnected ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-pink-300 font-mono font-semibold truncate max-w-[110px]">{conn.username}</span>
                      <button
                        onClick={() => handleDisconnect('instagram')}
                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Odłącz konto Instagram"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => redirectToInstagramOAuth()}
                      disabled={loadingProvider === 'instagram'}
                      className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-500/20 to-purple-500/20 hover:from-pink-500/30 hover:to-purple-500/30 text-pink-300 border border-pink-500/30 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {loadingProvider === 'instagram' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                      <span>Connect Instagram</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* X / Twitter */}
          {(() => {
            const isConnected = !!connections['x']?.connected;
            const conn = connections['x'];
            return (
              <div className={`p-4 rounded-xl border transition-all ${isConnected ? 'bg-sky-950/30 border-sky-500/40' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
                    <Twitter className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {isConnected ? 'Połączono' : 'Niepołączono'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">X / Twitter</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isConnected ? (conn?.displayName || conn?.username) : 'Publikacja wątków (Threads)'}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  {isConnected ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-sky-300 font-mono font-semibold truncate max-w-[110px]">{conn.username}</span>
                      <button
                        onClick={() => handleDisconnect('x')}
                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Odłącz konto X"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleConnectOAuth('x')}
                      disabled={loadingProvider === 'x'}
                      className="w-full flex items-center justify-center gap-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {loadingProvider === 'x' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                      <span>Połącz przez OAuth</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* GitHub */}
          {(() => {
            const isConnected = !!connections['github']?.connected;
            const conn = connections['github'];
            return (
              <div className={`p-4 rounded-xl border transition-all ${isConnected ? 'bg-purple-950/30 border-purple-500/40' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <Github className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {isConnected ? 'Połączono' : 'Niepołączono'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">GitHub</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isConnected ? (conn?.displayName || conn?.username) : 'Pobieranie commits & repo notes'}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  {isConnected ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-purple-300 font-mono font-semibold truncate max-w-[110px]">{conn.username}</span>
                      <button
                        onClick={() => handleDisconnect('github')}
                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Odłącz konto GitHub"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleConnectOAuth('github')}
                      disabled={loadingProvider === 'github'}
                      className="w-full flex items-center justify-center gap-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {loadingProvider === 'github' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                      <span>Połącz przez OAuth</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Google / YouTube */}
          {(() => {
            const isConnected = !!connections['google']?.connected;
            const conn = connections['google'];
            return (
              <div className={`p-4 rounded-xl border transition-all ${isConnected ? 'bg-red-950/30 border-red-500/40' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30">
                    <Globe className="w-5 h-5" />
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {isConnected ? 'Połączono' : 'Niepołączono'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">Google / YouTube</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isConnected ? (conn?.displayName || conn?.username) : 'Analiza statystyk wideo i Shorts'}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  {isConnected ? (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-red-300 font-mono font-semibold truncate max-w-[110px]">{conn.username}</span>
                      <button
                        onClick={() => handleDisconnect('google')}
                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Odłącz konto Google"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleConnectOAuth('google')}
                      disabled={loadingProvider === 'google'}
                      className="w-full flex items-center justify-center gap-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {loadingProvider === 'google' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link className="w-3.5 h-3.5" />}
                      <span>Połącz przez OAuth</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Direct Connect Form (Szybkie Połączenie Ręczne) */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-300 font-medium">Lokalne Szybkie Łączenie Konta (Direct Handle):</span>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={customHandleInput.provider}
              onChange={e => setCustomHandleInput({ ...customHandleInput, provider: e.target.value })}
              className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-cyan-500"
            >
              <option value="">Wybierz sieć...</option>
              <option value="linkedin">LinkedIn</option>
              <option value="instagram">Instagram</option>
              <option value="x">X / Twitter</option>
              <option value="github">GitHub</option>
              <option value="google">Google</option>
            </select>

            <input
              type="text"
              placeholder="@twoj_handle (np. @osapro)"
              value={customHandleInput.username}
              onChange={e => setCustomHandleInput({ ...customHandleInput, username: e.target.value })}
              className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-cyan-500 w-44"
            />

            <button
              onClick={() => handleDirectConnect(customHandleInput.provider || 'linkedin')}
              disabled={!customHandleInput.username.trim() || !customHandleInput.provider}
              className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 font-semibold px-3 py-1.5 rounded-lg transition-all disabled:opacity-40"
            >
              Zapisz Handle
            </button>
          </div>
        </div>
      </div>


      {/* Profile & Audience Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Info */}
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            👤 Profil Twórcy i Rola
          </h3>

          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Imię i Nazwisko / Nazwa Marki
              </label>
              <input
                type="text"
                value={vaultState.creatorName}
                onChange={e => setVaultState({ ...vaultState, creatorName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Handle (X / LinkedIn)
              </label>
              <input
                type="text"
                value={vaultState.creatorHandle}
                onChange={e => setVaultState({ ...vaultState, creatorHandle: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Rola / Tytuł Zawodowy
              </label>
              <input
                type="text"
                value={vaultState.creatorRole}
                onChange={e => setVaultState({ ...vaultState, creatorRole: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                URL Awatara
              </label>
              <input
                type="text"
                value={vaultState.creatorAvatar}
                onChange={e => setVaultState({ ...vaultState, creatorAvatar: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        {/* Tone & Audience */}
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            🎯 Odbiorcy i Ton Głosu (Tone of Voice)
          </h3>

          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Docelowa Grupa Odbiorców
              </label>
              <textarea
                rows={2}
                value={vaultState.targetAudience}
                onChange={e => setVaultState({ ...vaultState, targetAudience: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Opis Tonu Wypowiedzi (Tone of Voice)
              </label>
              <textarea
                rows={3}
                value={vaultState.toneOfVoice}
                onChange={e => setVaultState({ ...vaultState, toneOfVoice: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* AI Slop Ban Filter & Key Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Banned Words (Anti AI-Slop) */}
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-red-900/30 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Filtr Słów Zakazanych ("AI Slop")
            </h3>
            <span className="text-xs text-red-400 font-mono">Banned Words</span>
          </div>
          <p className="text-xs text-slate-400">
            Te słowa zostaną bezwzględnie usunięte lub zastąpione naturalnymi sformułowaniami w każdym wpisie.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Dodaj zakazane słowo (np. supercharge)..."
              value={newBannedWord}
              onChange={e => setNewBannedWord(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addBannedWord()}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-red-500"
            />
            <button
              onClick={addBannedWord}
              className="px-3.5 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 rounded-xl text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {vaultState.bannedWords.map(word => (
              <span
                key={word}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/60 border border-red-800/50 text-red-300 rounded-lg text-xs"
              >
                <span>🚫 {word}</span>
                <button
                  onClick={() => removeBannedWord(word)}
                  className="hover:text-red-100 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Key Pillars / Topics */}
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-cyan-900/30 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            🏷️ Główne Filary i Tematyki
          </h3>
          <p className="text-xs text-slate-400">
            Obszary, na których budujesz swój autorytet i rozpoznawalność branżową.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Dodaj temat (np. Architektura Microservices)..."
              value={newTopic}
              onChange={e => setNewTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTopic()}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <button
              onClick={addTopic}
              className="px-3.5 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {vaultState.keyTopics.map(topic => (
              <span
                key={topic}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-950/60 border border-cyan-800/50 text-cyan-300 rounded-lg text-xs"
              >
                <span># {topic}</span>
                <button
                  onClick={() => removeTopic(topic)}
                  className="hover:text-cyan-100 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Few-Shot Examples Bank */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          📚 Bank Wzorców (Few-Shot Examples for Gemini AI)
        </h3>
        <p className="text-xs text-slate-400">
          Twoje najlepsze wpisy z przeszłości. AI analizuje ich strukturę, rytm i długość zdań, aby generować nowe treści w identycznym stylu.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vaultState.topExamples.map(example => (
            <div
              key={example.id}
              className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 relative"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] uppercase font-bold">
                  {example.platform}
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">TOP PERFORMER</span>
              </div>
              <h4 className="text-xs font-bold text-slate-200">{example.title}</h4>
              <p className="text-xs text-slate-400 line-clamp-3 bg-slate-900/50 p-2 rounded border border-slate-850 font-mono">
                {example.content}
              </p>
              <div className="text-[11px] text-cyan-300 bg-cyan-950/40 p-2 rounded border border-cyan-900/40">
                💡 {example.performanceNote}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Prompt Live Editor */}
      <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            ⚙️ Glówny Prompt Systemowy (System Instruction)
          </h3>
          <span className="text-xs text-slate-400">Pojawia się w wywołaniach Gemini API</span>
        </div>
        <textarea
          rows={5}
          value={vaultState.customSystemPrompt}
          onChange={e => setVaultState({ ...vaultState, customSystemPrompt: e.target.value })}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
        />
      </div>
    </div>
  );
};
