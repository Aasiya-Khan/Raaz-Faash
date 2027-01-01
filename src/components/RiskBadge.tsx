import type { RiskLevel } from '../lib/riskRules';
import { useText } from '../useText';

export type Level = RiskLevel | 'failed' | 'working';

export const RiskBadge = ({ level }: { level: Level }) => (
  <span data-risk={level} className="risk">{useText().risk[level]}</span>
);
