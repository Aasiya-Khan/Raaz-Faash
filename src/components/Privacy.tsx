import { useOnline } from '../useOnline';
import { useText } from '../useText';
import { Paper } from './Paper';

/** Asks people to test the promise rather than believe it. */
export function Privacy() {
  const t = useText().privacy;
  const online = useOnline();
  return (
    <section className="privacy">
      <Paper />
      <h2 className="headline">{t.title}</h2>
      <p>{t.lead}</p>
      <ol className="steps">{t.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p role="status" className="privacy-offline">{!online && t.offline}</p>
      <div className="privacy-small">
        <p>{t.rule}</p>
        <p>{t.exception}</p>
      </div>
    </section>
  );
}
