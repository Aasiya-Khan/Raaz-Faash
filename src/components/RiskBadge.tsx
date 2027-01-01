import type { RiskLevel } from '../lib/riskRules';

const LABELS: Record<RiskLevel, string> = {
  high: 'High risk',
  medium: 'Medium risk',
  low: 'Low risk',
  none: 'Nothing found',
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <p className="inline-block rounded-sm bg-risk px-2.5 py-1 font-display text-lg leading-none font-bold text-tag">
      {LABELS[level]}
    </p>
  );
}
