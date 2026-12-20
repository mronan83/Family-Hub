import { Icon } from '@familywise/ui';
import type { HelpPart } from './contents';

/** [NFR-15-e] Part A and Part B as groups, each section a row that goes to its heading. */
export function HelpParts({ parts }: { parts: HelpPart[] }) {
  return (
    <>
      {parts.map((p) => (
        <section key={p.id} className="fw-group" aria-labelledby={`toc-${p.id}`}>
          <h2 className="fw-group__title" id={`toc-${p.id}`}>
            <span>{p.title}</span>
          </h2>
          <ul className="fw-group__list" role="list" aria-label={p.title}>
            {p.sections.map((s) => (
              <li key={s.id} className="fw-cell">
                <a className="fw-cell__hit fw-press" href={`#${s.id}`}>
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{s.title}</span>
                  </span>
                  <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
