import { useState } from 'react';
import scene from '../assets/scene.svg';

const STICKERS = [
  { kind: 'where', text: '51.47790° N, 0.00150° W' },
  { kind: 'when', text: '3 May 2026 at 14:22' },
  { kind: 'what', text: 'Example Phone 12' },
  { kind: 'who', text: 'Sam Sample' },
];

/** The idea in one picture: peel the details off a made-up photo. */
export function Hero() {
  const [peeled, setPeeled] = useState<number[]>([]);
  const done = peeled.length === STICKERS.length;
  return (
    <div className="grid items-center gap-8 pt-4 pb-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-10">
      <div>
        <h1 className="shout">
          <span>Your photos </span>
          <span>are telling </span>
          <span>on you</span>
        </h1>
        <p className="mt-6 max-w-md text-lg">
          Photos can store where you were, when, and on which phone. See what yours give away, then get a copy that keeps quiet.
        </p>
      </div>
      <figure>
        <div className="relative">
          <img src={scene} alt="Illustration of a lighthouse by the sea" className="w-full rotate-1 rounded-lg" />
          <div className="on-bright absolute inset-x-4 bottom-5 flex flex-col items-start gap-2 sm:inset-x-6">
            {STICKERS.map(({ kind, text }, i) => (
              <button
                key={text}
                type="button"
                data-kind={kind}
                disabled={peeled.includes(i)}
                className={`sticker cursor-pointer sm:text-xl ${peeled.includes(i) ? 'peeled' : ''}`}
                onClick={() => setPeeled((all) => [...all, i])}
              >
                <span className="sr-only">Peel off: </span>
                {text}
              </button>
            ))}
          </div>
        </div>
        <figcaption className="mt-5 min-h-12 text-soft" aria-live="polite">
          {done ? (
            <>
              Nothing left to tell. That’s a clean copy.{' '}
              <button type="button" className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setPeeled([])}>
                Stick them back
              </button>
            </>
          ) : (
            'A made-up example. Tap the stickers to peel them off.'
          )}
        </figcaption>
      </figure>
    </div>
  );
}
