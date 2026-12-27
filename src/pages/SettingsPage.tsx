import React, { useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  CloudOff,
  Download,
  Palette,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ThemeId } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

const THEMES: { id: ThemeId; name: string; desc: string; swatches: string[] }[] = [
  {
    id: 'blossom',
    name: 'Blossom Pink',
    desc: 'Soft blush, lavender sky & sage meadows',
    swatches: ['#f7bdd4', '#c4b3f0', '#a9dbf4', '#ade5ce'],
  },
  {
    id: 'lavender-mist',
    name: 'Lavender Mist',
    desc: 'Dreamy twilight lilac & misty baby blue',
    swatches: ['#c1abf0', '#a8c8f5', '#eebee2', '#abe0d4'],
  },
  {
    id: 'mint-horizon',
    name: 'Mint Horizon',
    desc: 'Calm eucalyptus mint, sky & pale cream',
    swatches: ['#9ae0ca', '#a4d5f4', '#e6dfaf', '#cebbeD'],
  },
  {
    id: 'peach-dawn',
    name: 'Peach Dawn',
    desc: 'Warm sunrise apricot, rose & soft sage',
    swatches: ['#f9c3a6', '#f7b6ce', '#d5bff0', '#b0e1ce'],
  },
];

export const SettingsPage: React.FC = () => {
  const {
    state,
    updateProfile,
    setTheme,
    updateNotifications,
    importStateJson,
    resetPlanner,
    pushToast,
    saveState,
    saveError,
    lastSavedAt,
    verifyAndSaveNow,
    supabaseConfigured,
    user,
    syncStatus,
    syncError,
    signIn,
    signUp,
    signOut,
    forceCloudSync,
  } = usePlanner();

  const [name, setName] = useState(state.profile.name);
  const [tagline, setTagline] = useState(state.profile.tagline);
  const [degree, setDegree] = useState(state.profile.degree);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  // Supabase auth form
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      pushToast('Please enter your name.', 'warning');
      return;
    }
    updateProfile({
      name: name.trim(),
      tagline: tagline.trim() || 'A softer year, a stronger me.',
      degree: degree.trim(),
    });
    pushToast('Profile saved.', 'success');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      pushToast('Profile image must be under 1.5 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateProfile({ avatarDataUrl: String(reader.result) });
      pushToast('Profile photo updated.', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bloom-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Backup JSON downloaded!', 'success');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStateJson(String(reader.result));
      if (res.ok) {
        pushToast(`Backup restored! (${res.summary || 'All records verified'})`, 'success');
      } else {
        pushToast(res.error || 'Import failed.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      pushToast('Enter a valid email and 6+ character password.', 'warning');
      return;
    }
    setAuthBusy(true);
    const res =
      authMode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password);
    setAuthBusy(false);
    if (res.error) {
      pushToast(res.error, 'error');
    } else {
      pushToast(
        authMode === 'signin'
          ? 'Signed in! Syncing with Supabase...'
          : 'Account created! Check your email if verification is enabled.',
        'success'
      );
      setPassword('');
    }
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6">
        <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
          Settings &amp; Personalization
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-soft)]">
          Customize your profile, dreamy pastel palette, notifications, backups, and Supabase cloud sync.
        </p>
      </GlassCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Profile */}
        <GlassCard className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">Personal Profile</h2>
          </div>

          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[var(--accent-soft)] text-xl font-semibold text-[var(--accent-strong)] shadow-sm">
              {state.profile.avatarDataUrl ? (
                <img src={state.profile.avatarDataUrl} alt={state.profile.name} className="h-full w-full object-cover" />
              ) : (
                state.profile.name.slice(0, 1).toUpperCase() || 'B'
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-white"
              >
                Upload Photo
              </button>
              {state.profile.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => updateProfile({ avatarDataUrl: null })}
                  className="rounded-full bg-[#fde7ef] px-3 py-1.5 text-xs font-semibold text-[#a53e5f]"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <form onSubmit={saveProfile} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Education / Degree
              </label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
            </div>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2.5 text-xs font-semibold">
              Save Profile
            </button>
          </form>
        </GlassCard>

        {/* Pastel Color Themes */}
        <GlassCard className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              Pastel Colour Themes
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {THEMES.map((t) => {
              const active = state.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    pushToast(`Theme switched to ${t.name}.`, 'info');
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-[var(--accent)] bg-white/85 shadow-sm ring-2 ring-[var(--accent-soft)]'
                      : 'border-white/75 bg-white/55 hover:bg-white/80'
                  }`}
                >
                  <div className="mb-2.5 flex gap-1.5">
                    {t.swatches.map((s) => (
                      <span
                        key={s}
                        className="h-6 w-6 rounded-full border-2 border-white shadow-xs"
                        style={{ backgroundColor: s }}
                      />
                    ))}
                  </div>
                  <p className="font-display text-base font-semibold text-[var(--ink)]">{t.name}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{t.desc}</p>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {/* Notification Preferences */}
        <GlassCard className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <Bell className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              Gentle Preferences
            </h2>
          </div>
          <div className="space-y-3">
            {[
              { key: 'dailyReminder' as const, label: 'Morning daily intention reminder' },
              { key: 'hydrationReminder' as const, label: 'Hydration (8 glasses) nudge' },
              { key: 'sleepReminder' as const, label: 'Wind-down & sleep reminder' },
              { key: 'weeklyResetReminder' as const, label: 'Sunday college-holiday reset reminder' },
              { key: 'celebrateConfetti' as const, label: 'Celebration confetti when all tasks finish' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/55 px-4 py-3 text-xs font-medium text-[var(--ink)]"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={state.notifications[item.key]}
                  onChange={(e) => updateNotifications({ [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        </GlassCard>

        {/* Cloud Sync (Supabase) — Honest Status */}
        <GlassCard className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            {user && supabaseConfigured ? (
              <Cloud className="h-5 w-5 text-[#3c9a7d]" />
            ) : (
              <CloudOff className="h-5 w-5 text-[var(--ink-muted)]" />
            )}
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              Supabase Cloud Sync
            </h2>
          </div>

          {!supabaseConfigured ? (
            <div className="rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/50 p-4 text-xs leading-relaxed text-[var(--ink-soft)]">
              <p className="font-semibold text-[var(--ink)]">
                Status: Local Persistence Only (Not Connected)
              </p>
              <p className="mt-1.5">
                Cloud synchronization is <strong>not active</strong> right now because Supabase
                environment credentials (<code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>) are not configured.
              </p>
              <p className="mt-1.5">
                All your data is safely saved in this browser&apos;s local storage and stays after
                refreshing. To enable cross-device sync, add your Supabase credentials to{' '}
                <code>.env</code> and run <code>supabase/schema.sql</code> in your Supabase SQL editor.
              </p>
            </div>
          ) : user ? (
            <div className="space-y-3 rounded-2xl bg-white/60 p-4 text-xs">
              <p className="font-semibold text-[var(--ink)]">Signed in as {user.email}</p>
              <p className="text-[var(--ink-muted)]">
                Sync status:{' '}
                <span className="font-semibold capitalize text-[var(--accent-strong)]">
                  {syncStatus}
                </span>
                {syncError ? ` — ${syncError}` : ''}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={forceCloudSync}
                  className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sync Now
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <p className="text-xs text-[var(--ink-muted)]">
                Supabase credentials detected! Sign in to sync your 2027 planner across devices.
              </p>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
                  className="text-xs font-medium text-[var(--accent-strong)]"
                >
                  {authMode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
                </button>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  {authBusy ? 'Please wait...' : authMode === 'signin' ? 'Sign In' : 'Create Account'}
                </button>
              </div>
            </form>
          )}
        </GlassCard>

        {/* Data Backup & Reset */}
        <GlassCard className="p-6 lg:col-span-12">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                Data Backup, Verification &amp; Reset
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Status:{' '}
                <strong className={saveState === 'error' ? 'text-[#b54063]' : 'text-[#256b5a]'}>
                  {saveState === 'error'
                    ? `Save error (${saveError})`
                    : saveState === 'saving'
                    ? 'Saving changes…'
                    : `Saved locally${lastSavedAt ? ` at ${new Date(lastSavedAt).toLocaleTimeString('en-IN')}` : ''}`}
                </strong>{' '}
                · {state.tasks.length} tasks · {state.habits.length} habits · {state.goals.length} goals ·{' '}
                {Object.keys(state.xpLedger ?? {}).length} verified XP events
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = verifyAndSaveNow();
                  if (res.ok) {
                    const kb = res.bytes ? (res.bytes / 1024).toFixed(1) : '0';
                    pushToast(`Storage verified & saved (${kb} KB).`, 'success');
                  } else {
                    pushToast(res.error || 'Verification failed.', 'error');
                  }
                }}
                className="press-feedback inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-[#e1f6ee] px-4 py-2 text-xs font-semibold text-[#256b5a] hover:brightness-98"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Save &amp; Verify Now
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="press-feedback inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                Export Backup JSON
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--accent-2)]" />
                Import Backup
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetConfirmText('');
                  setResetModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#fde7ef] px-4 py-2 text-xs font-semibold text-[#a53e5f] transition hover:bg-[#fcd4e2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Planner
              </button>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Reset Confirmation Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset Bloom 2027?"
        subtitle="This clears all saved local tasks, events, journals, vision board items, and transactions."
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
            Export a JSON backup first if you want to keep a copy. To confirm resetting your planner,
            type <strong className="text-[var(--ink)]">RESET</strong> below.
          </p>
          <input
            type="text"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            placeholder="Type RESET to confirm"
            className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={resetConfirmText !== 'RESET'}
              onClick={() => {
                resetPlanner();
                setResetModalOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#c95679] px-5 py-2 text-xs font-semibold text-white transition hover:brightness-105 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Confirm Reset
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
