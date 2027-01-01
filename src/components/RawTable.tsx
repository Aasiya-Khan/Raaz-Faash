import type { RawRow } from '../lib/readMetadata';
import { useText } from '../useText';
import { Icon } from './Icon';

export function RawTable({ rows }: { rows: RawRow[] }) {
  const t = useText().detail;
  if (!rows.length) return null;
  return (
    <details className="raw">
      <summary>
        <Icon name="next" />
        {t.raw(rows.length)}
      </summary>
      <div className="raw-scroll" tabIndex={0} role="region" aria-label={t.rawRegion} data-no-swipe>
        <table>
          <thead>
            <tr>
              {[t.rawGroup, t.rawName, t.rawValue].map((h) => <th key={h} scope="col">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.group}</td>
                <td>{r.name}</td>
                <td>{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
