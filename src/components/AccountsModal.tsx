import React, { useEffect, useState } from 'react';
import {
  X,
  Linkedin,
  Twitter,
  Github,
  Globe,
  Instagram,
  Link,
  Unlink,
  KeyRound,
  Check,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Ban,
  Clock,
  HelpCircle
} from 'lucide-react';
import {
  AccountsSummary,
  AIProvider,
  AI_PROVIDERS,
  fetchAccountsSummary,
  saveAIKey,
  removeAIKey,
  disconnectSocial,
  getSocialAuthUrl,
  ValidationStatus
} from '../services/accountsService';

interface AccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SOCIAL_PROVIDERS: { id: string; label: string; icon: React.ReactNode }[] = [
  { id: 'linkedin', label: 'LinkedIn', icon: <Linkedin className="w-4 h-4" /> },
  { id: 'x', label: 'X / Twitter', icon: <Twitter className="w-4 h-4" /> },
  { id: 'instagram', label: 'Instagram', icon: <Instagram className="w-4 h-4" /> },
  { id: 'github', label: 'GitHub', icon: <Github className="w-4 h-4" /> },
  { id: 'google', label: 'Google', icon: <Globe className="w-4 h-4" /> }
];

const AI_PROVIDER_LABELS: Record<AIProvider, string> = {
  gemini: 'Gemini',
  openai: 'OpenAI',
  anthropic: 'Anthropic'
};

function StatusBadge({ status, configured }: { status: ValidationStatus; configured: boolean }) {
  if (!configured && status === 'NOT_CONFIGURED') {
    return (
      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-bold uppercase">
        Nieskonfigurowany
      </span>
    );
  }
  const map: Record<ValidationStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    CONNECTED: {
      label: 'Połączono',
      cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      icon: <ShieldCheck className="w-3 h-3" />
    },
    INVALID_KEY: {
      label: 'Nieprawidłowy klucz',
      cls: 'bg-red-500/20 text-red-300 border-red-500/30',
      icon: <Ban className="w-3 h-3" />
    },
    NOT_CONFIGURED: {
      label: 'Nieskonfigurowany',
      cls: 'bg-slate-800 text-slate-400 border-slate-700',
      icon: <HelpCircle className="w-3 h-3" />
    },
    RATE_LIMITED: {
      label: 'Limit zapytań',
      cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      icon: <Clock className="w-3 h-3" />
    },
    PROVIDER_UNAVAILABLE: {
      label: 'Dostawca niedostępny',
      cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      icon: <AlertTriangle className="w-3 h-3" />
    },
    VALIDATION_UNKNOWN: {
      label: 'Status nieznany',
      cls: 'bg-slate-800 text-slate-400 border-slate-700',
      icon: <HelpCircle className="w-3 h-3" />
    }
  };
  const entry = map[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${entry.cls}`}>
      {entry.icon}
      {entry.label}
    </span>
  );
}

export const AccountsModal: React.FC<AccountsModalProps> = ({ isOpen, onClose }) => {
  const [summary, setSummary] = useState<AccountsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAccountsSummary();
      setSummary(data);
    } catch (err) {
      console.error('Błąd pobierania stanu kont:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    load();

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        load();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isOpen]);

  if (!isOpen) return null;

  const isSocialConnected = (providerId: string) =>
    !!summary?.social.find(s => s.provider === providerId)?.connected;

  const socialAccount = (providerId: string) => summary?.social.find(s => s.provider === providerId);

  const handleConnectSocial = async (providerId: string) => {
    setConnectingProvider(providerId);
    // Open the popup synchronously, in the same tick as the click, then
    // navigate it once we have the URL. Opening it after an `await` loses
    // the "direct user gesture" that Safari/Chrome require and gets
    // silently blocked — no error, the popup just never appears.
    const popup = window.open('about:blank', `oauth_${providerId}`, 'width=600,height=750,scrollbars=yes');
    if (!popup) {
      alert('Przeglądarka zablokowała wyskakujące okno OAuth. Zezwól na pop-upy dla tej strony.');
      setConnectingProvider(null);
      return;
    }
    try {
      const { url } = await getSocialAuthUrl(providerId);
      if (url) {
        popup.location.href = url;
      } else {
        popup.close();
      }
    } catch (err) {
      console.error('Błąd łączenia konta społecznościowego:', err);
      popup.close();
    } finally {
      setConnectingProvider(null);
    }
  };

  const handleDisconnectSocial = async (providerId: string) => {
    await disconnectSocial(providerId);
    load();
  };

  const aiStatus = (provider: AIProvider) =>
    summary?.aiProviders.find(p => p.provider === provider) ?? {
      provider,
      configured: false,
      fingerprint: null,
      validationStatus: 'NOT_CONFIGURED' as ValidationStatus,
      lastValidatedAt: null,
      updatedAt: null
    };

  const handleSaveKey = async (provider: AIProvider) => {
    if (!keyInput.trim()) return;
    setSavingKey(true);
    try {
      await saveAIKey(provider, keyInput.trim());
      setKeyInput('');
      setEditingProvider(null);
      await load();
    } finally {
      setSavingKey(false);
    }
  };

  const handleRemoveKey = async (provider: AIProvider) => {
    await removeAIKey(provider);
    load();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div
        className="w-full sm:max-w-md h-full bg-slate-950 border-l border-slate-800 shadow-2xl overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-5 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            Konta
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-8">
          {loading && !summary && (
            <div className="flex items-center justify-center py-10 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          )}

          {/* Social Media */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Social Media</h3>
            <div className="space-y-2">
              {SOCIAL_PROVIDERS.map(sp => {
                const connected = isSocialConnected(sp.id);
                const account = socialAccount(sp.id);
                return (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between p-3 bg-slate-900/90 border border-slate-800 rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-slate-800 text-cyan-400">{sp.icon}</div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">{sp.label}</div>
                        <div className="text-xs text-slate-400 truncate">
                          {connected ? account?.displayName || account?.username : 'Niepołączono'}
                        </div>
                      </div>
                    </div>

                    {connected ? (
                      <button
                        onClick={() => handleDisconnectSocial(sp.id)}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors shrink-0"
                        title={`Odłącz ${sp.label}`}
                      >
                        <Unlink className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleConnectSocial(sp.id)}
                        disabled={connectingProvider === sp.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 rounded-lg text-xs font-semibold transition-all shrink-0"
                      >
                        {connectingProvider === sp.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Link className="w-3.5 h-3.5" />
                        )}
                        <span>Połącz</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* AI Providers (BYOK) */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">AI Providers</h3>
            <p className="text-[11px] text-slate-500 -mt-1">
              Twój klucz jest szyfrowany i nigdy nie jest ponownie wyświetlany w całości.
            </p>
            <div className="space-y-2">
              {AI_PROVIDERS.map(provider => {
                const status = aiStatus(provider);
                const isEditing = editingProvider === provider;
                return (
                  <div key={provider} className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-slate-800 text-indigo-400">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white">{AI_PROVIDER_LABELS[provider]}</div>
                          <div className="text-xs text-slate-500 font-mono truncate">
                            {status.configured ? status.fingerprint : 'Brak klucza'}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={status.validationStatus} configured={status.configured} />
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="password"
                          autoFocus
                          placeholder={`Wklej klucz API ${AI_PROVIDER_LABELS[provider]}...`}
                          value={keyInput}
                          onChange={e => setKeyInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleSaveKey(provider)}
                          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                        <button
                          onClick={() => handleSaveKey(provider)}
                          disabled={savingKey || !keyInput.trim()}
                          className="p-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg disabled:opacity-40 shrink-0"
                        >
                          {savingKey ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => {
                            setEditingProvider(null);
                            setKeyInput('');
                          }}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => {
                            setEditingProvider(provider);
                            setKeyInput('');
                          }}
                          className="flex-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-all"
                        >
                          {status.configured ? 'Zamień klucz' : 'Dodaj klucz API'}
                        </button>
                        {status.configured && (
                          <button
                            onClick={() => handleRemoveKey(provider)}
                            className="px-3 py-1.5 bg-red-950/40 hover:bg-red-950/60 text-red-300 border border-red-900/50 rounded-lg text-xs font-semibold transition-all"
                          >
                            Usuń
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
