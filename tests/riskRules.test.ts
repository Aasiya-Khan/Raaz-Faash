import { describe, expect, it } from 'vitest';
import type { Facts } from '../src/lib/readMetadata';
import { rateRisk, RULES } from '../src/lib/riskRules';

const facts = (f: Partial<Facts> = {}): Facts => ({
  hasGpsSection: false, serials: [], people: [], captions: [],
  hasThumbnail: false, hasVideo: false, unreadable: false, ...f,
});
const level = (f: Partial<Facts>) => rateRisk(facts(f), true).level;

describe('risk rules', () => {
  it('rates GPS as high, whatever else is present', () => {
    const coordinates = { lat: 1, lon: 2 };
    expect(level({ coordinates, hasGpsSection: true })).toBe('high');
    expect(level({ coordinates, serials: ['1'], people: ['A'], unreadable: true })).toBe('high');
    expect(level({ coordinates: { lat: 0, lon: 0 } })).toBe('high');
  });
  it('rates GPS data without usable coordinates as high', () => {
    expect(level({ hasGpsSection: true })).toBe('high');
  });
  it.each<[string, Partial<Facts>]>([
    ['serial', { serials: ['123'] }],
    ['person', { people: ['Jo'] }],
    ['thumbnail', { hasThumbnail: true }],
    ['video', { hasVideo: true }],
    ['place', { place: 'Lisbon' }],
    ['time-and-device', { takenAt: '2026-05-03', device: 'X1' }],
    ['unreadable', { unreadable: true }],
  ])('rates %s as medium', (id, f) => {
    expect(rateRisk(facts(f), true)).toMatchObject({ level: 'medium', ruleIds: [id] });
  });
  it.each<[string, Partial<Facts>]>([
    ['only a date', { takenAt: '2026-05-03' }],
    ['only a device', { device: 'X1' }],
    ['only software', { software: 'Editor' }],
    ['unrecognised metadata', {}],
  ])('rates %s as low', (_, f) => expect(level(f)).toBe('low'));
  it('reports none only when there is no metadata', () => {
    expect(rateRisk(facts(), false).level).toBe('none');
  });
  it('always gives a reason, and lists only reasons for the winning level', () => {
    const risk = rateRisk(facts({ coordinates: { lat: 1, lon: 1 }, serials: ['1'] }), true);
    expect(risk.ruleIds).toEqual(['gps']);
    for (const has of [true, false]) expect(rateRisk(facts(), has).reasons).not.toHaveLength(0);
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  });
});
