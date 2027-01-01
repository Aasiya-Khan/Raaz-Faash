import type { Coordinates, Facts, PhotoMetadata } from './readMetadata';
import { rateRisk, type Risk } from './riskRules';

export interface Finding {
  label: string;
  value: string;
}
export interface Section {
  title: 'Location' | 'Time' | 'Device' | 'Other';
  findings: Finding[];
}
export interface Report {
  headline: string;
  risk: Risk;
  sections: Section[];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

export function formatCoordinates({ lat, lon }: Coordinates): string {
  return `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? 'W' : 'E'}`;
}

/** "2026-05-03 14:22" to "3 May 2026 at 14:22" */
export function formatTaken(value: string): string {
  const [date = '', time] = value.split(' ');
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m! - 1] ?? ''} ${y}${time ? ` at ${time}` : ''}`;
}

export function mapUrl({ lat, lon }: Coordinates): string {
  const [a, b] = [lat.toFixed(6), lon.toFixed(6)];
  return `https://www.openstreetmap.org/?mlat=${a}&mlon=${b}#map=17/${a}/${b}`;
}

function headline(f: Facts, risk: Risk): string {
  if (risk.level === 'none') return 'No hidden details found.';
  if (f.coordinates) return 'This photo shows where you were.';
  if (f.hasGpsSection) return 'This photo has location data.';
  if (f.place) return 'This photo names a place.';
  if (f.people.length) return 'This photo names someone.';
  if (f.serials.length) return 'This photo can be traced to one camera.';
  if (f.hasVideo) return 'This photo has a video hidden in it.';
  if (f.hasThumbnail) return 'This photo has a hidden copy inside.';
  if (f.takenAt && f.device) return 'This photo shows when and how it was taken.';
  if (f.unreadable) return 'This photo has hidden data we can’t fully read.';
  return 'This photo gives away very little.';
}

export function buildReport({ facts: f, hasMetadata }: PhotoMetadata): Report {
  const risk = rateRisk(f, hasMetadata);
  const list = (...rows: [string, string | undefined][]): Finding[] =>
    rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
  const sections: Section[] = [
    {
      title: 'Location',
      findings: list(
        ['GPS coordinates', f.coordinates && formatCoordinates(f.coordinates)],
        ['GPS data', f.hasGpsSection && !f.coordinates ? 'Present, but no usable coordinates' : undefined],
        ['Named place', f.place],
      ),
    },
    { title: 'Time', findings: list(['Date', f.takenAt && formatTaken(f.takenAt)]) },
    {
      title: 'Device',
      findings: list(
        ['Phone or camera', f.device],
        ['Lens', f.lens],
        [f.serials.length > 1 ? 'Serial numbers' : 'Serial number', f.serials.join(', ')],
      ),
    },
    {
      title: 'Other',
      findings: list(
        ['Author or owner', f.people.join(', ')],
        ['Copyright', f.copyright],
        ['Caption or comment', f.captions.join(' / ')],
        ['Software', f.software],
        ['Hidden thumbnail', f.hasThumbnail ? 'A small copy of the picture' : undefined],
        ['Attached video', f.hasVideo ? 'A short clip stored after the picture' : undefined],
        ['Damaged data', f.unreadable ? 'Some details could not be read' : undefined],
      ),
    },
  ];
  return { headline: headline(f, risk), risk, sections };
}

export interface Sticker {
  kind: 'where' | 'who' | 'when' | 'what';
  text: string;
}

/** The few details worth sticking on the photo itself, most revealing first. */
export function stickers(f: Facts): Sticker[] {
  const list: (Sticker | undefined)[] = [
    f.coordinates
      ? { kind: 'where', text: formatCoordinates(f.coordinates) }
      : f.place ? { kind: 'where', text: f.place } : undefined,
    f.people[0] ? { kind: 'who', text: f.people[0] } : undefined,
    f.takenAt ? { kind: 'when', text: formatTaken(f.takenAt) } : undefined,
    f.device ? { kind: 'what', text: f.device } : undefined,
    f.serials[0] ? { kind: 'what', text: `Serial ${f.serials[0]}` } : undefined,
  ];
  return list.filter((s): s is Sticker => !!s).slice(0, 4);
}
