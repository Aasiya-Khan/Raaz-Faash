import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';
import { fold, type Point } from './fold';
import { useTheme } from './settings';

const polygon = (points: Point[]) => (points.length < 3 ? 'inset(50%)' : `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`);
const mix = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** How much has to be loose for the rest to follow. A quarter is a pull across half the sticker. */
const ENOUGH = 0.25;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Draws one sticker being peeled, and moves it between stuck down and gone. */
function peeler(el: HTMLElement) {
  const front = el.querySelector<HTMLElement>('.sticker-front')!;
  const back = el.querySelector<HTMLElement>('.sticker-back')!;
  const flap = back.firstElementChild as HTMLElement;
  const size = (): Point => [el.offsetWidth, el.offsetHeight];
  let corner: Point = size();
  let at: Point = corner;
  let frame = 0;
  let falling: Animation | undefined;

  function draw(to: Point) {
    at = to;
    const f = fold(...size(), corner, to);
    el.dataset.peeling = '';
    el.style.setProperty('--fold-angle', `${f.angle}deg`);
    el.style.setProperty('--fold-shift', `${f.shift}px`);
    front.style.clipPath = polygon(f.stuck);
    flap.style.clipPath = polygon(f.loose);
    flap.style.transform = `matrix(${f.matrix.join(',')})`;
    return f.progress;
  }
  function reset() {
    cancelAnimationFrame(frame);
    falling?.cancel();
    delete el.dataset.peeling;
    front.style.clipPath = flap.style.clipPath = flap.style.transform = '';
    at = corner = size();
  }
  function animate(ms: number, where: (k: number) => Point, done?: () => void) {
    cancelAnimationFrame(frame);
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, now - start) / ms);
      draw(where(k));
      if (k < 1) frame = requestAnimationFrame(step);
      else done?.();
    };
    frame = requestAnimationFrame(step);
  }

  return {
    reset,
    /** Takes hold of the corner nearest to a point. */
    grab([x, y]: Point) {
      const [w, h] = size();
      corner = [x > w / 2 ? w : 0, y > h / 2 ? h : 0];
      at = corner;
    },
    /** Pulls the corner by a distance. Returns how much has come off. */
    pull: ([dx, dy]: Point) => (cancelAnimationFrame(frame), draw([corner[0] + dx, corner[1] + dy])),
    /** Lifts the bottom corner a little, to show that it can be peeled. */
    hint() {
      const [w, h] = size();
      corner = [w, h];
      const from = at;
      animate(160, (k) => mix(from, [w - 13, h - 10], k));
    },
    /** Lets go. The corner slaps down and bounces. */
    release() {
      const from = at;
      animate(420, (k) => mix(corner, from, Math.abs(Math.cos(k * 9)) * (1 - k) ** 2.2), reset);
    },
    /** Pulls the rest off and lets it flutter down. */
    off(delay: number) {
      const [w, h] = size();
      const from = at;
      const sideways = corner[0] ? -1 : 1;
      const upwards = corner[1] ? -1 : 1;
      const gone: Point = [corner[0] + sideways * w * 2.05, corner[1] + upwards * h * 0.9];
      const begin = () =>
        animate(380, (k) => mix(from, gone, k ** 1.7), () => {
          front.style.clipPath = 'inset(50%)';
          back.style.transformOrigin = `${sideways < 0 ? -w / 2 : w * 1.5}px ${h / 2}px`;
          falling = back.animate(
            [
              { transform: 'none', opacity: 1 },
              { transform: `translate(${sideways * 8}px, -16px) rotate(${sideways * -7}deg)`, opacity: 1, offset: 0.22, easing: 'ease-in' },
              { transform: `translate(${sideways * -14}px, 58px) rotate(${sideways * 16}deg) scaleY(.55)`, opacity: 1, offset: 0.6 },
              { transform: `translate(${sideways * 18}px, 170px) rotate(${sideways * -22}deg)`, opacity: 0 },
            ],
            { duration: 700, easing: 'ease-out' },
          );
          falling.onfinish = reset;
        });
      if (!delay) return begin();
      draw(from);
      const timer = setTimeout(begin, delay);
      return () => clearTimeout(timer);
    },
    /** Slaps it back on. */
    on(delay: number) {
      el.animate([{ scale: 1.5, opacity: 0 }, { scale: 0.94, opacity: 1, offset: 0.7 }, { scale: 1 }], {
        duration: 220,
        delay,
        fill: 'backwards',
        easing: 'ease-in',
      });
    },
  };
}

/** Makes a sticker peel when it comes off. With `onOff`, people can also drag it off by a corner. */
export function usePeel(ref: RefObject<HTMLElement | null>, off: boolean, order: number, onOff?: () => void) {
  const active = useTheme() === 'sticker';
  const peel = useRef<ReturnType<typeof peeler>>(undefined);
  const was = useRef(off);
  const finish = useEffectEvent(() => onOff?.());

  useLayoutEffect(() => {
    if (!active) return;
    peel.current = peeler(ref.current!);
    return () => (peel.current!.reset(), (peel.current = undefined));
  }, [active, ref]);

  useLayoutEffect(() => {
    if (was.current === off) return;
    was.current = off;
    if (!peel.current) return;
    if (still()) return peel.current.reset();
    if (off) return peel.current.off(order * 90);
    peel.current.reset();
    peel.current.on(order * 60);
  }, [off, order]);

  const canPull = active && !!onOff && !off;
  useEffect(() => {
    const el = ref.current!;
    if (!canPull) return;
    let held: { x: number; y: number; turn: number; done: number; moved: boolean } | undefined;
    /** Screen distances, turned to match the sticker's own tilt. */
    const local = (dx: number, dy: number, turn: number): Point => [
      dx * Math.cos(turn) + dy * Math.sin(turn),
      dy * Math.cos(turn) - dx * Math.sin(turn),
    ];
    const enter = (e: PointerEvent) => e.pointerType === 'mouse' && !held && !still() && peel.current!.hint();
    const leave = () => !held && peel.current!.release();
    const down = (e: PointerEvent) => {
      if (e.button || still()) return;
      held = { x: e.clientX, y: e.clientY, turn: (parseFloat(getComputedStyle(el).rotate) || 0) * (Math.PI / 180), done: 0, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const pulled = local(e.clientX - held.x, e.clientY - held.y, held.turn);
      if (!held.moved) {
        if (Math.hypot(...pulled) < 5) return;
        held.moved = true;
        el.setPointerCapture(e.pointerId);
        const box = el.getBoundingClientRect();
        const fromMiddle = local(held.x - box.x - box.width / 2, held.y - box.y - box.height / 2, held.turn);
        peel.current!.grab([fromMiddle[0] + el.offsetWidth / 2, fromMiddle[1] + el.offsetHeight / 2]);
      }
      held.done = peel.current!.pull(pulled);
    };
    const letGo = () => {
      if (!held?.moved) return void (held = undefined);
      // The browser sends a click after this. It was a drag, so that click doesn't count.
      const swallow = (e: MouseEvent) => e.stopImmediatePropagation();
      el.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => el.removeEventListener('click', swallow, { capture: true }));
      if (held.done > ENOUGH) finish();
      else peel.current!.release();
      held = undefined;
    };
    const cancel = () => {
      if (held?.moved) peel.current!.release();
      held = undefined;
    };
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', letGo);
    el.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', letGo);
      el.removeEventListener('pointercancel', cancel);
    };
  }, [canPull, ref]);
}
