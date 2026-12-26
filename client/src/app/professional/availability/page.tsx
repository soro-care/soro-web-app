// app/(professional)/availability/page.tsx
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ChevronUp, Clock3, Copy, Save, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import {
  availabilityAPI,
  type DayAvailability as APIDayAvailability,
} from '@/lib/api/availability';

import { toast } from 'sonner';

// ─────────────────────────────────────────────────────────────
// Design token
// ─────────────────────────────────────────────────────────────

const gc =
  'bg-white/75 dark:bg-white/5 border border-[#C8D5E8] dark:border-white/10 backdrop-blur-sm';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface Slot {
  time: string;
  available: boolean;
}

interface Day {
  name: string;
  enabled: boolean;
  slots: Slot[];
}

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const TIMES = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ─────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────

const initDays = (): Day[] =>
  DAYS.map((name, i) => ({
    name,
    enabled: i < 5,
    slots: TIMES.map((time) => ({
      time,
      available: i < 5 && ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'].includes(time),
    })),
  }));

// ─────────────────────────────────────────────────────────────
// Toggle
// ─────────────────────────────────────────────────────────────

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
        on ? 'bg-primary' : 'bg-[#D0DCE8] dark:bg-white/10'
      }`}
    >
      <div
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
          on ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Slot button
// ─────────────────────────────────────────────────────────────

function SlotBtn({ slot, onToggle }: { slot: Slot; onToggle: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onToggle}
      className={`h-11 rounded-2xl text-[11px] font-bold transition-all ${
        slot.available
          ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
          : `${gc} text-gray-500 dark:text-gray-400`
      }`}
    >
      <div className="flex items-center justify-center gap-1">
        {slot.available && <Check className="w-3 h-3" />}
        {slot.time}
      </div>
    </motion.button>
  );
}

// ─────────────────────────────────────────────────────────────
// Day row
// ─────────────────────────────────────────────────────────────

function DayRow({
  day,
  expanded,
  onToggleExpand,
  onChange,
  onCopy,
  onClear,
}: {
  day: Day;
  expanded: boolean;
  onToggleExpand: () => void;
  onChange: (day: Day) => void;
  onCopy: () => void;
  onClear: () => void;
}) {
  const activeSlots = day.slots.filter((s) => s.available).length;

  const toggleSlot = (idx: number) => {
    const updated = day.slots.map((slot, i) =>
      i === idx ? { ...slot, available: !slot.available } : slot,
    );

    onChange({
      ...day,
      slots: updated,
    });
  };

  const toggleDay = () => {
    if (day.enabled) {
      onChange({
        ...day,
        enabled: false,
        slots: day.slots.map((s) => ({
          ...s,
          available: false,
        })),
      });
    } else {
      onChange({
        ...day,
        enabled: true,
      });
    }
  };

  return (
    <div
      className={`rounded-[24px] overflow-hidden transition-all ${
        gc
      } ${!day.enabled ? 'opacity-70' : ''}`}
    >
      {/* Header */}
      <div className="px-5 py-4 flex items-center gap-3">
        <Toggle on={day.enabled} onChange={toggleDay} />

        <button onClick={onToggleExpand} className="flex-1 text-left">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-foreground">{day.name}</h3>

              <p className="text-[11px] text-gray-400 mt-0.5">
                {!day.enabled
                  ? 'Unavailable'
                  : activeSlots > 0
                    ? `${activeSlots} slots available`
                    : 'No time slots selected'}
              </p>
            </div>

            {day.enabled && activeSlots > 0 && (
              <div className="flex flex-wrap gap-1">
                {day.slots
                  .filter((s) => s.available)
                  .slice(0, 4)
                  .map((slot) => (
                    <span
                      key={slot.time}
                      className="px-2 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold"
                    >
                      {slot.time}
                    </span>
                  ))}

                {activeSlots > 4 && (
                  <span className="text-[10px] text-gray-400 font-semibold">
                    +{activeSlots - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {day.enabled && (
            <>
              <button
                onClick={onCopy}
                className={`w-9 h-9 rounded-xl flex items-center justify-center hover:border-primary/30 transition-all ${gc}`}
              >
                <Copy className="w-4 h-4 text-gray-500" />
              </button>

              <button
                onClick={onClear}
                className={`w-9 h-9 rounded-xl flex items-center justify-center hover:border-red-300 dark:hover:border-red-500/30 transition-all ${gc}`}
              >
                <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
              </button>
            </>
          )}

          <button
            onClick={onToggleExpand}
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${gc}`}
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded */}
      <AnimatePresence>
        {expanded && day.enabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-4 border-t border-[#E4EBF5] dark:border-white/5">
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                {day.slots.map((slot, idx) => (
                  <SlotBtn key={slot.time} slot={slot} onToggle={() => toggleSlot(idx)} />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function AvailabilityPage() {
  const [days, setDays] = useState<Day[]>(initDays());
  const [, setDayIds] = useState<Record<string, string>>({});

  const [expanded, setExpanded] = useState<number | null>(0);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [isInitializing, setIsInitializing] = useState(true);

  // ─────────────────────────────────────────────────────────
  // Load from API
  // ─────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      try {
        const { isInitialized } = await availabilityAPI.checkInitialized();

        if (!isInitialized) {
          await availabilityAPI.initialize();
        }

        const { data: serverDays } = await availabilityAPI.getMyAvailability();

        const ids: Record<string, string> = {};

        const merged = initDays().map((localDay) => {
          const serverDay = serverDays.find((s: APIDayAvailability) => s.day === localDay.name);

          if (serverDay) {
            ids[localDay.name] = serverDay.id;

            return {
              ...localDay,
              enabled: serverDay.available,
              slots: TIMES.map((time) => {
                const exists = (
                  serverDay.slots as Array<{
                    startTime: string;
                    endTime: string;
                  }>
                ).some((sl) => sl.startTime === time);

                return {
                  time,
                  available: exists,
                };
              }),
            };
          }

          return localDay;
        });

        setDays(merged);
        setDayIds(ids);
      } catch {
        toast.error('Could not load availability.');
      } finally {
        setIsInitializing(false);
      }
    };

    load();
  }, []);

  // ─────────────────────────────────────────────────────────
  // Loading state
  // ─────────────────────────────────────────────────────────

  const totalSlots = useMemo(
    () => days.reduce((acc, d) => acc + d.slots.filter((s) => s.available).length, 0),
    [days],
  );

  const activeDays = useMemo(() => days.filter((d) => d.enabled).length, [days]);

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-7 h-7 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────

  const updateDay = (index: number, updated: Day) => {
    setDays((prev) => prev.map((d, i) => (i === index ? updated : d)));

    setHasChanges(true);
    setSaved(false);
  };

  const copyToAll = (index: number) => {
    const source = days[index];

    setDays((prev) =>
      prev.map((d, i) =>
        i === index
          ? d
          : {
              ...d,
              enabled: source.enabled,
              slots: JSON.parse(JSON.stringify(source.slots)),
            },
      ),
    );

    setHasChanges(true);
    setSaved(false);

    toast.success(`Copied ${source.name} schedule.`);
  };

  const clearDay = (index: number) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i === index
          ? {
              ...d,
              slots: d.slots.map((s) => ({
                ...s,
                available: false,
              })),
            }
          : d,
      ),
    );

    setHasChanges(true);
    setSaved(false);
  };

  // ─────────────────────────────────────────────────────────
  // Save
  // ─────────────────────────────────────────────────────────

  const save = async () => {
    setSaving(true);

    try {
      const availabilities = days.map((day) => ({
        day: day.name,
        available: day.enabled,
        slots: day.slots
          .filter((s) => s.available)
          .map((s) => {
            const [h, m] = s.time.split(':').map(Number);

            const endH = h + 1;

            return {
              startTime: s.time,
              endTime: `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
            };
          }),
      }));

      await availabilityAPI.bulkUpdate(availabilities);

      setHasChanges(false);
      setSaved(true);

      toast.success('Availability saved!');

      setTimeout(() => setSaved(false), 3000);
    } catch {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────
  // Stats
  // ─────────────────────────────────────────────────────────

  // ─────────────────────────────────────────────────────────
  // UI
  // ─────────────────────────────────────────────────────────

  return (
    <div className="max-w-3xl space-y-5">
      {/* Header */}
      <div className="hidden lg:flex items-start justify-between gap-6">
        <div>
          <h1 className="text-[28px] font-bold text-foreground font-serif italic">Availability</h1>

          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Configure when clients can book sessions
          </p>
        </div>

        {hasChanges && (
          <button
            onClick={save}
            disabled={saving}
            className="h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-bold shadow-lg shadow-primary/25 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}

            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        )}
      </div>

      {/* Summary */}
      <div className={`rounded-[28px] p-5 flex items-center gap-4 ${gc}`}>
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
          <Clock3 className="w-5 h-5 text-primary" />
        </div>

        <div className="flex-1">
          <p className="text-sm font-bold text-foreground">
            {activeDays} active days · {totalSlots} available slots
          </p>

          <p className="text-[12px] text-gray-400 mt-1">
            Clients can only schedule sessions during active time blocks.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-full bg-primary/5 text-primary text-[11px] font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          Live Schedule
        </div>
      </div>

      {/* Hint */}
      <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3">
        <p className="text-[12px] leading-relaxed text-gray-600 dark:text-gray-300">
          Toggle a day on/off, choose your available hours, then save changes to update your booking
          schedule.
        </p>
      </div>

      {/* Days */}
      <div className="space-y-3">
        {days.map((day, index) => (
          <DayRow
            key={day.name}
            day={day}
            expanded={expanded === index}
            onToggleExpand={() => setExpanded(expanded === index ? null : index)}
            onChange={(updated) => updateDay(index, updated)}
            onCopy={() => copyToAll(index)}
            onClear={() => clearDay(index)}
          />
        ))}
      </div>

      {/* Floating mobile save */}
      <AnimatePresence>
        {hasChanges && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="fixed lg:hidden bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px)+10px)] inset-x-0 z-50 px-4 flex justify-center"
          >
            <button
              onClick={save}
              disabled={saving}
              className="h-14 px-6 rounded-full bg-primary text-primary-foreground text-sm font-bold shadow-2xl shadow-primary/30 flex items-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}

              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved toast */}
      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px)+10px)] inset-x-0 z-50 flex justify-center px-4"
          >
            <div className="px-5 py-3 rounded-full bg-emerald-600 text-white text-sm font-bold shadow-xl flex items-center gap-2">
              <Check className="w-4 h-4" />
              Availability saved!
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
