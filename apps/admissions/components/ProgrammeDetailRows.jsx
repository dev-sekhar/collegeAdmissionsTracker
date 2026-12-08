import { detailKey } from '../lib/editorial.mjs';
import { displayValue } from '../lib/model.mjs';

const migrationPlaceholder = 'See the preserved explorer research and sources. No structured deadline was verified during migration.';
const stageNames = {
  opening: 'Applications open', application: 'Submit application', documents: 'Supporting documents',
  tests: 'Tests or scores', interview: 'Interview', acceptance: 'Accept offer', deposit: 'Pay deposit',
  enrolment: 'Enrolment', decision: 'Admission decision', appeal: 'Appeal',
};

export default function ProgrammeDetailRows({ course, section, field }) {
  const entries = course.groups[section].map(([label, value], index) => ({
    label, value, key: detailKey(section, index, label),
  }));
  const groups = new Map();
  const rows = [];
  for (const entry of entries) {
    const parts = entry.label.split(' \u00b7 ');
    if (section !== 1 || !stageNames[parts.at(-1)] ||
      entry.value !== 'Not verified \u00b7 ' + migrationPlaceholder ||
      course.editorialFields?.includes(entry.key)) {
      rows.push(entry);
      continue;
    }
    const stage = stageNames[parts.pop()];
    const context = parts.join(' \u00b7 ');
    if (!groups.has(context)) {
      const group = { key: context, stages: [] };
      groups.set(context, group);
      rows.push(group);
    }
    groups.get(context).stages.push({ ...entry, label: stage });
  }

  const row = ({ key, label, value }) => <tr key={key}>
    <th scope="row">{label}</th>
    <td>{field(key, label, displayValue(value), true)}
      {course.editorialFields?.includes(key) && <span className="saved-note"> {'\u00b7'} Manual {'\u00b7'} unverified</span>}
    </td>
  </tr>;

  return <table className="details-table">
    <thead><tr><th scope="col">Detail</th><th scope="col">Published information</th></tr></thead>
    <tbody>{rows.map(entry => entry.stages ? <tr key={entry.key}>
      <th scope="row">{entry.key}</th>
      <td><details>
        <summary>Deadlines unverified ({entry.stages.length} stages)</summary>
        <dl>{entry.stages.map(({ key, label }) => <div key={key}>
          <dt>{label}</dt><dd>{field(key, label, 'To be verified')}</dd>
        </div>)}</dl>
      </details></td>
    </tr> : row(entry))}</tbody>
  </table>;
}
