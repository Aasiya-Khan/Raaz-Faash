import { en, type Text } from '../text';
import type { Coordinates, Facts, PhotoMetadata } from './readMetadata';
import { rateRisk, type Risk } from './riskRules';

export type SecretKind = 'where' | 'when' | 'who' | 'device' | 'extra';

export interface Finding {
  label: string;
  value: string;
}
export interface Section {
  kind: SecretKind;
  findings: Finding[];
}
export interface Report {
  headline: string;
  risk: Risk;
  sections: Section[];
}

export function formatCoordinates({ lat, lon }: Coordinates): string {
  return `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? 'W' : 'E'}`;
}

/** "2026-05-03 14:22" to "3 May 2026 at 14:22" */
export function formatTaken(value: string, text: Text = en): string {
  const [day = '', time] = value.split(' ');
  const [y, m, d] = day.split('-').map(Number);
  const date = `${d} ${text.format.months[m! - 1] ?? ''} ${y}`;
  return time ? text.format.dateAndTime(date, time) : date;
}

export function mapUrl({ lat, lon }: Coordinates): string {
  const [a, b] = [lat.toFixed(6), lon.toFixed(6)];
  return `https://www.openstreetmap.org/?mlat=${a}&mlon=${b}#map=17/${a}/${b}`;
}

function headline(f: Facts, risk: Risk, { headline: say }: Text): string {
  if (risk.level === 'none') return say.none;
  if (f.coordinates) return say.coordinates;
  if (f.hasGpsSection) return say.gps;
  if (f.place) return say.place;
  if (f.people.length) return say.person;
  if (f.serials.length) return say.serial;
  if (f.hasVideo) return say.video;
  if (f.hasThumbnail) return say.thumbnail;
  if (f.takenAt && f.device) return say.timeAndDevice;
  if (f.unreadable) return say.unreadable;
  return say.little;
}

export function buildReport({ facts: f, hasMetadata }: PhotoMetadata, text: Text = en): Report {
  const risk = rateRisk(f, hasMetadata, text);
  const say = text.findings;
  const list = (...rows: [string, string | undefined][]): Finding[] =>
    rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
  const sections: Section[] = [
    {
      kind: 'where',
      findings: list(
        [say.coordinates, f.coordinates && formatCoordinates(f.coordinates)],
        [say.gps, f.hasGpsSection && !f.coordinates ? say.gpsValue : undefined],
        [say.place, f.place],
      ),
    },
    { kind: 'when', findings: list([say.date, f.takenAt && formatTaken(f.takenAt, text)]) },
    { kind: 'who', findings: list([say.person, f.people.join(', ')], [say.copyright, f.copyright]) },
    {
      kind: 'device',
      findings: list([say.device, f.device], [say.lens, f.lens], [say.serial(f.serials.length), f.serials.join(', ')]),
    },
    {
      kind: 'extra',
      findings: list(
        [say.caption, f.captions.join(' / ')],
        [say.software, f.software],
        [say.thumbnail, f.hasThumbnail ? say.thumbnailValue : undefined],
        [say.video, f.hasVideo ? say.videoValue : undefined],
        [say.damaged, f.unreadable ? say.damagedValue : undefined],
      ),
    },
  ];
  return { headline: headline(f, risk, text), risk, sections };
}

export interface Sticker {
  kind: SecretKind;
  text: string;
}

/** The few details worth sticking on the photo itself, most revealing first. */
export function stickers(f: Facts, text: Text = en): Sticker[] {
  const list: (Sticker | undefined)[] = [
    f.coordinates
      ? { kind: 'where', text: formatCoordinates(f.coordinates) }
      : f.place ? { kind: 'where', text: f.place } : undefined,
    f.people[0] ? { kind: 'who', text: f.people[0] } : undefined,
    f.takenAt ? { kind: 'when', text: formatTaken(f.takenAt, text) } : undefined,
    f.device ? { kind: 'device', text: f.device } : undefined,
    f.serials[0] ? { kind: 'device', text: text.stickers.serial(f.serials[0]) } : undefined,
    f.hasVideo ? { kind: 'extra', text: text.stickers.video } : undefined,
    f.hasThumbnail ? { kind: 'extra', text: text.stickers.thumbnail } : undefined,
  ];
  return list.filter((s): s is Sticker => !!s).slice(0, 5);
}
