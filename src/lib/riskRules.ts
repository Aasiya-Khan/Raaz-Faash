import { en, type Text } from '../text';
import type { Facts } from './readMetadata';

export type RiskLevel = 'high' | 'medium' | 'low' | 'none';
export type RuleId =
  | 'gps' | 'gps-partial' | 'place' | 'serial' | 'person' | 'thumbnail' | 'video' | 'time-and-device' | 'unreadable';

interface Rule {
  id: RuleId;
  level: Exclude<RiskLevel, 'none'>;
  applies: (f: Facts) => boolean;
}

/** Every rating rule lives here. The highest matching level wins. The reasons are in text.ts, under the same ids. */
export const RULES: Rule[] = [
  { id: 'gps', level: 'high', applies: (f) => !!f.coordinates },
  { id: 'gps-partial', level: 'high', applies: (f) => f.hasGpsSection && !f.coordinates },
  { id: 'place', level: 'medium', applies: (f) => !!f.place },
  { id: 'serial', level: 'medium', applies: (f) => f.serials.length > 0 },
  { id: 'person', level: 'medium', applies: (f) => f.people.length > 0 },
  { id: 'thumbnail', level: 'medium', applies: (f) => f.hasThumbnail },
  { id: 'video', level: 'medium', applies: (f) => f.hasVideo },
  { id: 'time-and-device', level: 'medium', applies: (f) => !!f.takenAt && !!f.device },
  { id: 'unreadable', level: 'medium', applies: (f) => f.unreadable },
];

export interface Risk {
  level: RiskLevel;
  reasons: string[];
  ruleIds: RuleId[];
}

export function rateRisk(facts: Facts, hasMetadata: boolean, text: Text = en): Risk {
  if (!hasMetadata) return { level: 'none', reasons: [text.reasons.none], ruleIds: [] };
  const matched = RULES.filter((r) => r.applies(facts));
  const level = (['high', 'medium'] as const).find((l) => matched.some((r) => r.level === l));
  if (!level) return { level: 'low', reasons: [text.reasons.low], ruleIds: [] };
  const top = matched.filter((r) => r.level === level);
  return { level, reasons: top.map((r) => text.reasons[r.id]), ruleIds: top.map((r) => r.id) };
}
