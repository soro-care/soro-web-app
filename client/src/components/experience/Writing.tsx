'use client';
import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2, Pencil } from 'lucide-react';
import { apiMessage, wellbeingAPI, type Journal } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { usePreferences, Loading, QueryError } from './shared';
const CATEGORIES = [
  ['gratitude', 'Grateful', 'What was one small thing you appreciated?'],
  ['thoughts', 'Thoughts', 'What is on your mind?'],
  ['feelings', 'Feelings', 'What feeling needs some space today?'],
  ['next-step', 'Next step', 'What is one manageable action, or a moment of rest?'],
];
const PAPER_OPTIONS = [
  { id: 'warm', label: 'Warm paper', swatch: '#fff9ed' },
  { id: 'sky', label: 'Soft blue', swatch: '#edf6ff' },
  { id: 'lilac', label: 'Lavender', swatch: '#f6f1ff' },
  { id: 'midnight', label: 'Midnight', swatch: '#222b37' },
] as const;
const FONT_OPTIONS = [
  { id: 'handwriting', label: 'Handwritten' },
  { id: 'serif', label: 'Serif' },
  { id: 'clean', label: 'Simple' },
] as const;
type JournalTheme = (typeof PAPER_OPTIONS)[number]['id'];
type JournalFont = (typeof FONT_OPTIONS)[number]['id'];
type JournalAppearance = { theme: JournalTheme; font: JournalFont; ruled: boolean };
const DEFAULT_JOURNAL_APPEARANCE: JournalAppearance = {
  theme: 'warm',
  font: 'handwriting',
  ruled: true,
};
const JOURNAL_APPEARANCE_KEY = 'soro-journal-appearance:v1';
const DEFAULT_JOURNAL_APPEARANCE_JSON = JSON.stringify(DEFAULT_JOURNAL_APPEARANCE);

function journalAppearanceSnapshot() {
  if (typeof window === 'undefined') return DEFAULT_JOURNAL_APPEARANCE_JSON;
  try {
    return window.localStorage.getItem(JOURNAL_APPEARANCE_KEY) || DEFAULT_JOURNAL_APPEARANCE_JSON;
  } catch {
    return DEFAULT_JOURNAL_APPEARANCE_JSON;
  }
}

function subscribeToJournalAppearance(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('soro-journal-appearance-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('soro-journal-appearance-change', callback);
  };
}

function parseJournalAppearance(value: string): JournalAppearance {
  try {
    const parsed = JSON.parse(value) as Partial<JournalAppearance>;
    return {
      theme: PAPER_OPTIONS.some((option) => option.id === parsed.theme)
        ? (parsed.theme as JournalTheme)
        : DEFAULT_JOURNAL_APPEARANCE.theme,
      font: FONT_OPTIONS.some((option) => option.id === parsed.font)
        ? (parsed.font as JournalFont)
        : DEFAULT_JOURNAL_APPEARANCE.font,
      ruled: typeof parsed.ruled === 'boolean' ? parsed.ruled : DEFAULT_JOURNAL_APPEARANCE.ruled,
    };
  } catch {
    return DEFAULT_JOURNAL_APPEARANCE;
  }
}

function useJournalAppearance() {
  const raw = useSyncExternalStore(
    subscribeToJournalAppearance,
    journalAppearanceSnapshot,
    () => DEFAULT_JOURNAL_APPEARANCE_JSON,
  );
  const appearance = parseJournalAppearance(raw);
  function updateAppearance(patch: Partial<JournalAppearance>) {
    const next = { ...appearance, ...patch };
    try {
      window.localStorage.setItem(JOURNAL_APPEARANCE_KEY, JSON.stringify(next));
    } catch {
      toast.error('Appearance could not be saved in this browser.');
    }
    window.dispatchEvent(new Event('soro-journal-appearance-change'));
  }
  return { appearance, updateAppearance };
}

export function JournalPanel() {
  const user = useAuthStore((s) => s.user?.id),
    cache = useQueryClient();
  const { appearance, updateAppearance } = useJournalAppearance();
  const [category, setCategory] = useState('gratitude'),
    [text, setText] = useState(''),
    [edit, setEdit] = useState(''),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['journals', user, page],
    queryFn: () => wellbeingAPI.journals(page),
  });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (edit) await wellbeingAPI.editJournal(edit, category, text);
      else await wellbeingAPI.saveJournal(category, text);
      setText('');
      setEdit('');
      await cache.invalidateQueries({ queryKey: ['journals', user] });
      await cache.invalidateQueries({ queryKey: ['garden'] });
      toast.success('Page saved.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    setBusy(true);
    try {
      await wellbeingAPI.deleteJournal(id);
      await cache.invalidateQueries({ queryKey: ['journals', user] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function editing(entry: Journal) {
    setEdit(entry.id);
    setText(entry.content);
    setCategory(entry.category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const date = new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <div className="journal-page mx-auto max-w-3xl space-y-4">
      <div className="journal-page-heading">
        <div>
          <h2 className="text-2xl font-bold">Journal</h2>
          <p className="mt-1 text-sm text-muted-foreground">Private · not shared with AI</p>
        </div>
        <time className="text-sm text-muted-foreground">{date}</time>
      </div>

      <nav className="journal-categories" aria-label="Journal categories">
        {CATEGORIES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="journal-category-chip"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
          >
            {label}
          </button>
        ))}
      </nav>

      <form className="journal-composer" onSubmit={save}>
        <label className="sr-only" htmlFor="journal-entry">
          Journal entry
        </label>
        <textarea
          id="journal-entry"
          rows={8}
          className="journal-paper journal-writing-area"
          data-theme={appearance.theme}
          data-font={appearance.font}
          data-ruled={appearance.ruled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={3000}
          placeholder={CATEGORIES.find((c) => c[0] === category)?.[2] || 'Write a note…'}
          required
        />
        <div className="journal-customize">
          <fieldset className="journal-palette" aria-label="Paper colour">
            {PAPER_OPTIONS.map((paper) => (
              <button
                key={paper.id}
                type="button"
                className="journal-color-dot"
                aria-label={paper.label}
                aria-pressed={appearance.theme === paper.id}
                style={{ '--swatch': paper.swatch } as CSSProperties}
                onClick={() => updateAppearance({ theme: paper.id })}
              />
            ))}
          </fieldset>
          <div className="journal-writing-options">
            {FONT_OPTIONS.map((font) => (
              <button
                key={font.id}
                type="button"
                className="journal-font-choice"
                aria-pressed={appearance.font === font.id}
                onClick={() => updateAppearance({ font: font.id })}
              >
                <span aria-hidden="true">Aa</span> {font.label}
              </button>
            ))}
            <button
              type="button"
              className="journal-font-choice"
              aria-pressed={appearance.ruled}
              onClick={() => updateAppearance({ ruled: !appearance.ruled })}
            >
              {appearance.ruled ? 'Ruled' : 'Plain'}
            </button>
          </div>
          <span className="journal-word-count">{text.length}/3000</span>
        </div>
        <div className="journal-save-row">
          {edit ? (
            <button
              type="button"
              className="journal-cancel-edit"
              onClick={() => {
                setEdit('');
                setText('');
              }}
            >
              Cancel
            </button>
          ) : (
            <span className="text-xs text-muted-foreground">Saved to your account</span>
          )}
          <button className="experience-button" disabled={busy || !text.trim()} type="submit">
            {busy ? 'Saving…' : edit ? 'Save changes' : 'Save page'}
          </button>
        </div>
      </form>

      {q.isPending && <Loading />}
      {q.isError && <QueryError retry={q.refetch} />}
      <details className="journal-pages">
        <summary>
          Saved pages <span>{q.data?.pagination.total ?? 0}</span>
        </summary>
        <div className="mt-3 space-y-3">
          {q.data?.entries.map((entry) => (
            <article
              key={entry.id}
              className="journal-saved-entry journal-paper"
              data-theme={appearance.theme}
              data-font={appearance.font}
              data-ruled={appearance.ruled}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {CATEGORIES.find((item) => item[0] === entry.category)?.[1]} ·{' '}
                  {new Date(entry.createdAt).toLocaleDateString('en-NG')}
                </p>
                <div className="flex gap-1">
                  <button
                    className="experience-tab"
                    aria-label="Edit journal entry"
                    onClick={() => editing(entry)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="experience-tab text-destructive"
                    aria-label="Delete journal entry"
                    disabled={busy}
                    onClick={() => remove(entry.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <p className="journal-entry-copy mt-3 whitespace-pre-wrap break-words">
                {entry.content}
              </p>
            </article>
          ))}
          {q.data && q.data.entries.length === 0 && (
            <p className="text-sm text-muted-foreground">No pages yet.</p>
          )}
          {q.data && q.data.entries.length > 0 && q.data.pagination.total > 20 && (
            <div className="flex items-center justify-between">
              {page > 1 && (
                <button className="experience-tab" onClick={() => setPage((n) => n - 1)}>
                  Previous
                </button>
              )}
              <span className="text-xs">Page {page}</span>
              {page * 20 < q.data.pagination.total && (
                <button className="experience-tab" onClick={() => setPage((n) => n + 1)}>
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
export function MemoryPanel() {
  const prefs = usePreferences(),
    user = useAuthStore((s) => s.user?.id),
    cache = useQueryClient();
  const q = useQuery({ queryKey: ['ai-memory', user], queryFn: wellbeingAPI.memory });
  const [text, setText] = useState(''),
    [edit, setEdit] = useState(''),
    [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await wellbeingAPI.updatePreferences({ memoryEnabled: !prefs.data?.memoryEnabled });
      await cache.invalidateQueries({ queryKey: ['preferences'] });
      await cache.invalidateQueries({ queryKey: ['ai-memory'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (edit) await wellbeingAPI.editMemory(edit, text);
      else await wellbeingAPI.saveMemory(text);
      setText('');
      setEdit('');
      await cache.invalidateQueries({ queryKey: ['ai-memory'] });
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function forget(id: string) {
    setBusy(true);
    try {
      await wellbeingAPI.deleteMemory(id);
      await cache.invalidateQueries({ queryKey: ['ai-memory'] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="experience-card mx-auto max-w-3xl">
      <h2 className="text-xl font-bold">You decide what the buddy remembers.</h2>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Off by default. Only facts you explicitly save appear here; the buddy does not silently
        extract them. When enabled, these memories accompany consented AI requests. Turning memory
        off deletes the saved memories and revokes this consent. Earlier conversations can be
        deleted separately.
      </p>
      <button
        className="experience-button mt-5"
        disabled={busy || prefs.isPending}
        onClick={toggle}
      >
        {prefs.data?.memoryEnabled ? 'Turn off & delete all memory' : 'Enable optional memory'}
      </button>
      {prefs.data?.memoryEnabled && (
        <form className="mt-6" onSubmit={save}>
          <label htmlFor="buddy-memory" className="text-sm font-semibold">
            A preference you want the buddy to know
          </label>
          <textarea
            id="buddy-memory"
            className="experience-input mt-2"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="For example: I prefer small, practical steps."
          />
          <div className="mt-3 flex gap-3">
            <button className="experience-button" disabled={busy || !text.trim()}>
              {edit ? 'Update memory' : 'Save this memory'}
            </button>
            {edit && (
              <button
                type="button"
                className="experience-tab"
                onClick={() => {
                  setEdit('');
                  setText('');
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      <ul className="mt-6 space-y-3">
        {q.data?.entries.map((m) => (
          <li className="rounded-2xl border p-4" key={m.id}>
            <p className="whitespace-pre-wrap text-sm leading-6">{m.content}</p>
            <div className="mt-3 flex gap-2">
              <button
                className="experience-tab"
                onClick={() => {
                  setText(m.content);
                  setEdit(m.id);
                }}
              >
                Edit
              </button>
              <button
                className="experience-tab text-destructive"
                disabled={busy}
                onClick={() => forget(m.id)}
              >
                Forget
              </button>
            </div>
          </li>
        ))}
      </ul>
      {q.isError && <QueryError retry={q.refetch} />}
    </section>
  );
}
