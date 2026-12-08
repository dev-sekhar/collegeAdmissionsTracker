import { intakeLabel, optionalStageTypes, stageTypes, statusLabels } from '../../../src/catalogue-model.js';

const labels = Object.fromEntries([...stageTypes, ...optionalStageTypes]);
const stagesInOverview = ['opening', 'application', 'documents', 'tests', 'interview', 'acceptance', 'deposit', 'enrolment', 'decision'];
const row = (id, title, value = '', status = '') => ({ id, title, value, status });
export const agentDirectory = 'https://adelaide.edu.au/study/international-students/find-an-education-agent/';
export const adelaideInstructions = 'https://adelaide.edu.au/study/international-students/how-to-apply/';
export const sydneyPortal = 'https://sydneystudent.sydney.edu.au/sitsvision/courses/dbpeconom6000-0.htm';

export function buildOverview(programme, details, cycles, sourceCourse) {
  const requirements = details?.requirements ?? [];
  const find = label => requirements.find(item => item.label === label);
  const knownAdelaideAgentRoute = programme.id === 'programme-2' && /citizens of India/i.test(find('Application route')?.text ?? '');
  const knownSydneyDirectRoute = programme.id === 'programme-3' && /Sydney Student/i.test(find('Application route')?.text ?? '');
  const teachingStarts = find('Teaching starts')?.text ?? '';
  const archive = [];
  if (knownAdelaideAgentRoute && /February \/ July/i.test(teachingStarts)) {
    archive.push({ id:'2027-02', label:'February 2027' }, { id:'2027-07', label:'July 2027' });
  }
  const intakes = archive.length ? archive : cycles.map(cycle => ({
    id: cycle.intake.year + '-' + (cycle.intake.month ? String(cycle.intake.month).padStart(2,'0') : 'unknown'),
    label: knownSydneyDirectRoute && [2,8].includes(cycle.intake.month)
      ? 'Semester ' + (cycle.intake.month === 2 ? 1 : 2) + ' \u00b7 ' + intakeLabel(cycle.intake)
      : intakeLabel(cycle.intake), cycle,
  }));
  const preferences = requirements.filter(item => /^(minimum IBDP score|mathematics|prerequisites(?: \(.+\))?)$/i.test(item.label) &&
    !/^(to be verified|not extracted)$/i.test(item.text.trim()));
  const prerequisites = preferences.map((item,index) => row('prerequisite-' + index,
    item.label === 'Minimum IBDP score' && /indicative|reference/i.test(item.text) ? 'IB Diploma entry score' : item.label,
    item.text, item.status === 'extracted' ? '' : 'Needs review'));
  if (!prerequisites.some(item => /IBDP|IB Diploma/i.test(item.title))) {
    const score = sourceCourse.summary?.ib;
    prerequisites.unshift(row('ib', 'IB Diploma entry score', score && score !== 'To be verified' ? score : '',
      score && score !== 'To be verified' ? 'Needs review' : ''));
  }
  const requirementSource = item => details?.sources.find(source => item?.sourceIds.includes(source.id))?.url;
  const exams = requirements.find(item => /^(admissions tests|entrance exams?)$/i.test(item.label));
  if (exams && !/^(to be verified|not extracted|not inspected|not stated)$/i.test(exams.text.trim())) {
    prerequisites.push(row('entrance-exams','Entrance exams',exams.text,exams.status === 'extracted' ? '' : 'Needs review'));
  }
  return {
    ...(knownSydneyDirectRoute ? { schooling:'India' } : {}),
    routes: [{ id:'ibdp', label:'IBDP' }],
    intakes: intakes.map(({id,label}) => ({id,label})),
    language: programme.teachingLanguages?.join(', ') ?? '',
    ...(knownAdelaideAgentRoute ? {
      applicationRule: {type:'agent', url:agentDirectory, instructions:adelaideInstructions},
    } : {}),
    scopes: intakes.map(intake => {
      const routes = intake.cycle?.routes ?? [];
      const evidence = {};
      const addEvidence = (id, item) => {
        const url = requirementSource(item);
        if (url) evidence[id] = url;
      };
      const ibRoutes = routes.filter(route => !/(?:non-ib|excluding ib|ib exemptions)/i.test(route.id + ' ' + route.label)
        && /\b(?:ib|ibdp|international baccalaureate)\b/i.test(route.id + ' ' + route.label));
      const sourceRoute = ibRoutes.length === 1 ? ibRoutes[0] : routes.length === 1 && /^(?:all applicants|international applicants)\b/i.test(routes[0].label) ? routes[0] : null;
      const stageRows = (sourceRoute?.stages ?? []).filter(stage => stagesInOverview.includes(stage.type) &&
        (stage.deadline || ['opening','application'].includes(stage.type)));
      const dates = stageRows.map(stage => {
        const deadline = stage.deadline;
        const source = intake.cycle?.sources.find(item => stage.sourceIds.includes(item.id));
        if (source) evidence[stage.type] = source.url;
        const ucasDate = stage.type === 'application' && stage.sourceIds.includes('ucas-key-date');
        const title = ucasDate
          ? (deadline.date.endsWith('-10-15') ? 'UCAS early deadline · 18:00 UK time' : 'UCAS equal consideration · 18:00 UK time')
          : labels[stage.type];
        return row(stage.type, title, deadline?.date ?? (deadline?.start ? deadline.start + ' \u2013 ' + deadline.end : deadline?.rule ?? ''),
          deadline && stage.status !== 'verified' ? statusLabels[stage.status] : '');
      });
      for (const stage of ['opening','application']) {
        if (!dates.some(item => item.id === stage)) dates.push(row(stage, labels[stage]));
      }
      const apply = { type:'unknown', url:programme.url };
      const steps = [];
      if (knownAdelaideAgentRoute) {
        Object.assign(apply, {type:'agent', url:agentDirectory, instructions:adelaideInstructions});
        dates.find(item => item.id === 'application').title = 'Apply through agent by';
        steps.push(row('agent','Find an authorised agent','Choose one from Adelaide University\u2019s directory.'),
          row('intake','Confirm the ' + intake.label + ' intake','Ask the agent about the deadline and acceptance of predicted grades.'),
          row('documents','Send your documents to the agent','Prepare school records, English-language evidence, and your passport.'));
      } else if (knownSydneyDirectRoute) {
        Object.assign(apply, {type:'direct', url:sydneyPortal});
        Object.assign(apply, { instructions:requirementSource(find('Application route')) });
        const deadline = dates.find(item => item.id === 'application');
        deadline.title = 'Standard direct deadline';
        if (deadline.value && !deadline.status) deadline.status = 'May close earlier';
        steps.push(row('category','Choose your international applicant category','Apply directly through Sydney Student or via an authorised agent.'),
          row('intake','Select ' + intake.label,'Continue if the intake is available in Sydney Student.'),
          row('predicted','Predicted IB grades',find('Predicted grades')?.text ?? 'Acceptance is unconfirmed.','Needs review'),
          row('final-results','Final IB results',find('Final IB results')?.text ?? 'Deadline unconfirmed.'));
        addEvidence('category',find('Application route'));
        addEvidence('predicted',find('Predicted grades'));
        addEvidence('final-results',find('Final IB results'));
      } else if (find('Application process')) {
        steps.push(row('application','Review application instructions',find('Application process').text,'Needs review'));
      }
      const prerequisitesForIntake = knownAdelaideAgentRoute ? prerequisites.map(item => {
        const score = item.value.match(/^Published minimum score: (\d+)$/i);
        if (item.title === 'Minimum IBDP score' && score) {
          return { ...item, title:'Diploma entry score', value:score[1] + ' / 45 \u00b7 catalogue value' };
        }
        if (item.title === 'Prerequisites' && /mathematics preparation/i.test(item.value)) {
          return { ...item, title:'Grade 12 subject prerequisites', value:'Mathematics preparation guidance \u00b7 needs review' };
        }
        return item;
      }) : prerequisites;
      const teachingMonth = intake.label.split(' \u00b7 ').at(-1);
      const teaching = knownSydneyDirectRoute ? find('Teaching starts (' + teachingMonth + ')') : null;
      if (teaching) {
        dates.push(row('teaching','Teaching starts',teaching.text,'Standard start date'));
        addEvidence('teaching',teaching);
      } else {
        dates.push(row('teaching','Teaching starts',archive.length ? teachingMonth : '',archive.length ? 'Exact date unverified' : ''));
      }
      preferences.forEach((item,index) => addEvidence('prerequisite-' + index,item));
      addEvidence('entrance-exams',exams);
      return { route:'ibdp', intake:intake.id, dates, prerequisites:prerequisitesForIntake, steps, apply, evidence,
        ...(knownAdelaideAgentRoute ? { prerequisiteNote:'2027 applicability needs review' } : {}) };
    }),
  };
}
