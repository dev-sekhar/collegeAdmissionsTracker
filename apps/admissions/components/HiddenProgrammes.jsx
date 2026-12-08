'use client';
import { useRef } from 'react';
import { countLabel } from '../lib/model.mjs';

export default function HiddenProgrammes({ universities = [], selected, onSelect }) {
  const groups = useRef(null);
  const programmeCount = universities.reduce((count, university) => count + university.programmes.length, 0);
  const universityCount = universities.filter(university => university.fullyHidden).length;
  const countries = new Map();
  for (const university of universities) {
    if (!countries.has(university.country)) countries.set(university.country, []);
    countries.get(university.country).push(university);
  }
  return <details className="hidden-programmes">
    <summary>View hidden universities and programmes</summary>
    {programmeCount ? <>
      <p className="muted">{countLabel(universityCount, 'hidden university', 'hidden universities')} · {countLabel(programmeCount, 'hidden programme')}</p>
      <button type="button" className="collapse-hidden-programmes" onClick={() => {
        for (const group of groups.current.querySelectorAll('details[open]')) group.open = false;
        onSelect(null);
      }}>Collapse all hidden programmes</button>
      <div className="hidden-countries" ref={groups}>
        {[...countries].map(([country, group]) => <details key={country} className="hidden-country">
          <summary><span>{country}</span><span className="hidden-count">{countLabel(group.length,'university','universities')}</span></summary>
          {group.map(({ university, fullyHidden, programmes }) => <details key={university} className="hidden-university">
            <summary><span>{university}</span><span className="hidden-count">{countLabel(programmes.length,'programme')}</span></summary>
            {fullyHidden && <p>All programmes hidden</p>}
            <ul className="hidden-programme-list">{programmes.map(({id,name}) => <li key={id}>
              <button type="button" aria-expanded={id === selected} onClick={() => onSelect(id === selected ? null : id)}>{name}</button>
            </li>)}</ul>
          </details>)}
        </details>)}
      </div>
    </> : <p className="muted">No hidden universities or programmes.</p>}
  </details>;
}
