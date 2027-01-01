import type { RawRow } from '../lib/readMetadata';

export function RawTable({ rows }: { rows: RawRow[] }) {
  if (!rows.length) return null;
  return (
    <details className="px-6 py-4 sm:px-8">
      <summary className="min-h-11 content-center cursor-pointer font-semibold">All raw metadata ({rows.length})</summary>
      <div className="mt-3 max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Raw metadata">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-sheet">
            <tr>
              {['Group', 'Name', 'Value'].map((h) => (
                <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-rule align-top">
                <td className="py-2 pr-4 text-soft">{r.group}</td>
                <td className="py-2 pr-4 break-words">{r.name}</td>
                <td className="py-2 break-all">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
