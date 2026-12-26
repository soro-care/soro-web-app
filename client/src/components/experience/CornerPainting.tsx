'use client';

import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eraser, ImagePlus, Palette, Save, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiMessage, wellbeingAPI, type PaintingStroke } from '@/lib/api/wellbeing';
import { useAuthStore } from '@/lib/stores/authStore';
import { Loading, QueryError } from './shared';

const COLORS = [
  '#0b5aa4',
  '#49a9d8',
  '#92bee0',
  '#6d61c9',
  '#e88fa0',
  '#f1c56d',
  '#4f9d83',
  '#1b2634',
];

function svgPath(stroke: PaintingStroke, index: number, title: string) {
  return (
    <path
      key={`${title}-${index}`}
      d={stroke.path}
      fill="none"
      stroke={stroke.color}
      strokeWidth={stroke.width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function CornerPainting() {
  const userId = useAuthStore((state) => state.user?.id);
  const cache = useQueryClient();
  const canvas = useRef<SVGSVGElement>(null);
  const gallery = useQuery({
    queryKey: ['creative-works', userId],
    queryFn: () => wellbeingAPI.paintings(),
    enabled: Boolean(userId),
  });
  const [tab, setTab] = useState<'canvas' | 'gallery'>('canvas');
  const [strokes, setStrokes] = useState<PaintingStroke[]>([]);
  const [active, setActive] = useState<PaintingStroke | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [title, setTitle] = useState('A quiet moment');
  const [busy, setBusy] = useState(false);
  const previewStrokes = useMemo(
    () => (active ? [...strokes, active] : strokes),
    [active, strokes],
  );

  function point(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(Math.max(0, Math.min(1000, ((event.clientX - rect.left) / rect.width) * 1000))),
      y: Math.round(Math.max(0, Math.min(1000, ((event.clientY - rect.top) / rect.height) * 1000))),
    };
  }

  function startStroke(event: React.PointerEvent<SVGSVGElement>) {
    event.preventDefault();
    if (strokes.length >= 40) {
      toast.error('This canvas is full. Save it, then start a new one.');
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    setActive({ path: `M ${p.x} ${p.y}`, color, width: 18 });
  }

  function moveStroke(event: React.PointerEvent<SVGSVGElement>) {
    if (!active) return;
    event.preventDefault();
    const p = point(event);
    setActive((current) =>
      current && current.path.length < 1900
        ? { ...current, path: `${current.path} L ${p.x} ${p.y}` }
        : current,
    );
  }

  function finishStroke() {
    if (active) setStrokes((current) => [...current, active].slice(0, 40));
    setActive(null);
  }

  async function savePainting() {
    if (!strokes.length || busy) return;
    setBusy(true);
    try {
      await wellbeingAPI.savePainting(title.trim() || 'A quiet moment', strokes);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['creative-works', userId] }),
        cache.invalidateQueries({ queryKey: ['garden'] }),
      ]);
      setStrokes([]);
      setTab('gallery');
      toast.success('Painting saved to your gallery.');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function deletePainting(id: string) {
    try {
      await wellbeingAPI.deletePainting(id);
      await cache.invalidateQueries({ queryKey: ['creative-works', userId] });
      toast.success('Painting removed.');
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="paint-tabs" role="tablist" aria-label="Painting workspace">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'canvas'}
          onClick={() => setTab('canvas')}
        >
          <Palette size={17} /> Canvas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'gallery'}
          onClick={() => setTab('gallery')}
        >
          <ImagePlus size={17} /> Gallery <span>{gallery.data?.pagination.total ?? 0}</span>
        </button>
      </div>

      {tab === 'canvas' ? (
        <section className="paint-workspace" aria-label="Drawing canvas">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Painting title</span>
              <input
                className="paint-title-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={60}
                aria-label="Painting title"
              />
            </label>
            <span className="text-xs text-muted-foreground">{strokes.length} strokes</span>
          </div>

          <div className="paint-canvas-wrap mt-4">
            <svg
              ref={canvas}
              viewBox="0 0 1000 1000"
              role="img"
              aria-label="Blank drawing canvas. Draw with touch, mouse, or stylus."
              className="paint-canvas"
              onPointerDown={startStroke}
              onPointerMove={moveStroke}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
            >
              {previewStrokes.map((stroke, index) => svgPath(stroke, index, 'draft'))}
            </svg>
            {!strokes.length && !active && (
              <span className="paint-canvas-hint">Draw what you feel</span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="paint-colors" aria-label="Brush colour">
              {COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={`Use ${item} brush`}
                  aria-pressed={color === item}
                  style={{ backgroundColor: item }}
                  onClick={() => setColor(item)}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="paint-tool-button"
                aria-label="Undo last stroke"
                disabled={!strokes.length}
                onClick={() => setStrokes((current) => current.slice(0, -1))}
              >
                <Undo2 size={18} />
              </button>
              <button
                type="button"
                className="paint-tool-button"
                aria-label="Clear canvas"
                disabled={!strokes.length}
                onClick={() => setStrokes([])}
              >
                <Eraser size={18} />
              </button>
              <button
                type="button"
                className="experience-button"
                disabled={!strokes.length || busy}
                onClick={savePainting}
              >
                <Save size={17} /> {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            A private space to create. No score, no prompt.
          </p>
        </section>
      ) : (
        <section className="paint-gallery" aria-label="Saved paintings">
          {gallery.isPending ? <Loading /> : null}
          {gallery.isError ? <QueryError retry={gallery.refetch} /> : null}
          {gallery.data && !gallery.data.entries.length && (
            <div className="paint-gallery-empty">
              <Palette size={30} />
              <h2 className="mt-3 font-semibold">Your gallery is ready</h2>
              <button
                type="button"
                className="experience-button mt-4"
                onClick={() => setTab('canvas')}
              >
                Start a painting
              </button>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {gallery.data?.entries.map((painting) => (
              <article className="paint-gallery-card" key={painting.id}>
                <svg
                  viewBox="0 0 1000 1000"
                  role="img"
                  aria-label={painting.title}
                  className="paint-gallery-image"
                >
                  <rect width="1000" height="1000" rx="32" fill="#f7f1e4" />
                  {painting.strokes.map((stroke, index) => svgPath(stroke, index, painting.id))}
                </svg>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{painting.title}</h3>
                    <time className="text-xs text-muted-foreground" dateTime={painting.createdAt}>
                      {new Date(painting.createdAt).toLocaleDateString('en-NG', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </time>
                  </div>
                  <button
                    type="button"
                    className="paint-tool-button"
                    aria-label={`Delete ${painting.title}`}
                    onClick={() => deletePainting(painting.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
