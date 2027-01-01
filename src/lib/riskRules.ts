import type { Facts } from './readMetadata';

export type RiskLevel = 'high' | 'medium' | 'low' | 'none';

interface Rule {
  id: string;
  level: Exclude<RiskLevel, 'none'>;
  applies: (f: Facts) => boolean;
  reason: string;
}

/** Every rating rule lives here. The highest matching level wins. */
export const RULES: Rule[] = [
  {
    id: 'gps',
    level: 'high',
    applies: (f) => !!f.coordinates,
    reason: 'It contains GPS coordinates, which can point to a home, school or workplace.',
  },
  {
    id: 'gps-partial',
    level: 'high',
    applies: (f) => f.hasGpsSection && !f.coordinates,
    reason: 'It contains GPS data, although no usable coordinates could be read from it.',
  },
  {
    id: 'place',
    level: 'medium',
    applies: (f) => !!f.place,
    reason: 'It names a place.',
  },
  {
    id: 'serial',
    level: 'medium',
    applies: (f) => f.serials.length > 0,
    reason: 'It contains a serial number, which can link your photos to each other.',
  },
  {
    id: 'person',
    level: 'medium',
    applies: (f) => f.people.length > 0,
    reason: 'It names a person as the author or owner.',
  },
  {
    id: 'thumbnail',
    level: 'medium',
    applies: (f) => f.hasThumbnail,
    reason: 'It contains a small hidden copy of the picture, which may show things you later cropped out.',
  },
  {
    id: 'video',
    level: 'medium',
    applies: (f) => f.hasVideo,
    reason: 'A short video clip is attached to the photo, possibly with sound.',
  },
  {
    id: 'time-and-device',
    level: 'medium',
    applies: (f) => !!f.takenAt && !!f.device,
    reason: 'It shows both when the photo was taken and which device took it.',
  },
  {
    id: 'unreadable',
    level: 'medium',
    applies: (f) => f.unreadable,
    reason: 'Some of its hidden data is damaged, so there may be more than we can show.',
  },
];

export interface Risk {
  level: RiskLevel;
  reasons: string[];
  ruleIds: string[];
}

export function rateRisk(facts: Facts, hasMetadata: boolean): Risk {
  if (!hasMetadata) return { level: 'none', reasons: ['There is no location, date or device information stored in this file.'], ruleIds: [] };
  const matched = RULES.filter((r) => r.applies(facts));
  const level = (['high', 'medium'] as const).find((l) => matched.some((r) => r.level === l));
  if (!level) {
    return { level: 'low', reasons: ['It has a few technical details, but nothing that clearly points to you.'], ruleIds: [] };
  }
  const top = matched.filter((r) => r.level === level);
  return { level, reasons: top.map((r) => r.reason), ruleIds: top.map((r) => r.id) };
}
