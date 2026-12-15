import type { WeekMenuSlot } from '../../contracts/weekMenus.ts';
import styles from './MenuSemanal.module.css';
import { formatRuleWarning } from './weekLabels.ts';

interface RuleWarningsProps {
  warnings: WeekMenuSlot['warnings'];
  slot: Pick<WeekMenuSlot, 'date' | 'mealtime'>;
  owner?: string;
}

export function RuleWarnings({ warnings, slot, owner }: RuleWarningsProps) {
  if (warnings.length === 0) return null;
  return (
    <span className={styles.warnings}>
      {warnings.map((warning) => (
        <span key={warning} className={styles.warning}>
          <span aria-hidden="true">⚠ </span>
          {owner && `${owner}: `}
          {formatRuleWarning(warning, slot)}
        </span>
      ))}
    </span>
  );
}
