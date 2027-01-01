import type { ReactNode } from 'react';
import type { Facts } from '../lib/readMetadata';
import { tellStory, type Line } from '../lib/story';
import { useText } from '../useText';
import { Paper } from './Paper';

interface Props {
  facts: Facts;
  /** The clean copy is on show, so there is nothing to tell. */
  quiet: boolean;
  children?: ReactNode;
}

/** What the details add up to, in plain sentences. */
export function Story({ facts, quiet, children }: Props) {
  const t = useText();
  const { lines, sum } = tellStory(facts, t);
  return (
    <section className="story" data-quiet={quiet}>
      <Paper />
      <h2 className="headline">{t.story.title}</h2>
      {!quiet && <ul>{lines.map((line) => <li key={line.text} data-kind={line.kind}><Sentence {...line} /></li>)}</ul>}
      {(quiet || sum) && <p className="headline story-sum">{quiet ? t.story.quiet : sum}</p>}
      {children}
    </section>
  );
}

/** Picks out the words that came straight from the photo. */
function Sentence({ text, detail = '' }: Line) {
  const at = text.indexOf(detail);
  if (!detail || at < 0) return text;
  const rest = text.slice(at + detail.length);
  return <>{text.slice(0, at)}<mark>{detail}</mark>{rest === '.' ? <span className="story-stop">.</span> : rest}</>;
}
