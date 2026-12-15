import type { WeekMenuSlot } from '../../contracts/weekMenus.ts';
import styles from './MenuSemanal.module.css';
import { formatRuleWarning } from './weekLabels.ts';

export function RuleWarnings({ slot }: { slot: WeekMenuSlot }) {
  if (slot.warnings.length === 0) return null;
  return (
    <span className={styles.warnings}>
      {slot.warnings.map((warning) => (
        <span key={warning} className={styles.warning}>
          <span aria-hidden="true">⚠ </span>
          {formatRuleWarning(warning, slot)}
        </span>
      ))}
    </span>
  );
}
