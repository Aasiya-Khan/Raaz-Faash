import { en, type Text } from '../text';
import type { Facts } from './readMetadata';
import { formatCoordinates, formatTaken, type SecretKind } from './report';

export interface Line {
  kind: SecretKind;
  text: string;
  /** The part of the text that comes straight from the photo, so it can be picked out. */
  detail?: string;
}
export interface Story {
  lines: Line[];
  /** What it adds up to, when there is more than one thing to add up. */
  sum?: string;
}

/** "2026-05-03 14:22" to "Sunday 3 May 2026 at 14:22". A date that doesn't exist gets no weekday. */
export function formatDay(value: string, text: Text = en): string {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number) as [number, number, number];
  const day = new Date(Date.UTC(y, m - 1, d));
  const exists = day.getUTCMonth() === m - 1 && day.getUTCDate() === d;
  const taken = formatTaken(value, text);
  return exists ? text.format.weekday(text.format.weekdays[day.getUTCDay()]!, taken) : taken;
}

/**
 * What someone could work out from the metadata, in order. Each line comes from one fixed rule about something
 * that is in the file, and says no more than that. Nothing is guessed from the picture.
 */
export function tellStory(f: Facts, text: Text = en): Story {
  const say = text.story;
  const lines: Line[] = [];
  const add = (kind: SecretKind, line: string, detail?: string) => lines.push({ kind, text: line, detail });
  const [name] = f.people;
  const spot = f.coordinates && formatCoordinates(f.coordinates);

  if (spot) add('where', say.spot(spot), spot);
  else if (f.place) add('where', say.place(f.place), f.place);
  else if (f.hasGpsSection) add('where', say.gps);
  const where = spot || f.place;
  if (f.takenAt) {
    const when = formatDay(f.takenAt, text);
    add('when', where ? say.whenThere(when) : say.when(when), when);
  }
  if (name) add('who', say.who(name), name);
  else if (f.copyright) add('who', say.copyright(f.copyright), f.copyright);
  if (f.device) add('device', say.device(f.device), f.device);
  if (f.serials.length) add('device', say.serial);
  if (f.hasThumbnail) add('extra', say.thumbnail);
  if (f.hasVideo) add('extra', say.video);
  if (f.captions.length) add('extra', say.caption);
  if (f.unreadable) add('extra', say.unreadable);
  if (!lines.length) {
    if (f.software) add('extra', say.software(f.software), f.software);
    else add('extra', say.little);
  }

  const parts = [name && say.parts.who, where && say.parts.where, f.takenAt && say.parts.when].filter((p) => !!p) as string[];
  return { lines, sum: parts.length > 1 ? say.sum(parts) : undefined };
}
