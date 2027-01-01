import type { RiskLevel } from '../lib/riskRules';

const LABELS: Record<RiskLevel, string> = {
  high: 'High risk',
  medium: 'Medium risk',
  low: 'Low risk',
  none: 'Nothing found',
};

export const RiskBadge = ({ level }: { level: RiskLevel }) => (
  <p data-risk={level} className="inline-block rounded-full bg-risk px-3.5 py-1 font-semibold text-blue">{LABELS[level]}</p>
);
