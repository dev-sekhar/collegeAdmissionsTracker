import { countLabel } from '../lib/model.mjs';

export default function HiddenProgrammes({ universities = [] }) {
  const programmeCount = universities.reduce((count, university) => count + university.programmes.length, 0);
  const universityCount = universities.filter(university => university.fullyHidden).length;
  return <details className="hidden-programmes">
    <summary>View hidden universities and programmes</summary>
    {programmeCount ? <>
      <p className="muted">{countLabel(universityCount, 'hidden university', 'hidden universities')} · {countLabel(programmeCount, 'hidden programme')}</p>
      <ul className="hidden-universities">
        {universities.map(({ country, university, fullyHidden, programmes }) => <li key={JSON.stringify([country, university])}>
          <strong>{university}</strong>
          <p className="muted">{country}{fullyHidden ? ' · All programmes hidden' : ''}</p>
          <ul>{programmes.map(({id,name}) => <li key={id}>{name}</li>)}</ul>
        </li>)}
      </ul>
    </> : <p className="muted">No hidden universities or programmes.</p>}
  </details>;
}
