'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProgrammeOverview from './ProgrammeOverview';
import ProgrammeDetails from './ProgrammeDetails';
import ProgrammeVisibilityButton from './ProgrammeVisibilityButton';
import ProgrammeTabs from './ProgrammeTabs';
import { FormattedValue } from './FormattedField';
import { editableFields } from '../lib/editorial.mjs';
import { editRequest } from '../lib/edit-request.mjs';

export default function HiddenProgrammeDetails({ course, sectionTitles, pathwayLabels, onRestore }) {
  const router = useRouter();
  const [pending,setPending] = useState(false);
  const [error,setError] = useState('');
  const values = editableFields(course,pathwayLabels);

  async function unhide() {
    setPending(true);
    setError('');
    try {
      await editRequest(course.id,'unhide');
      onRestore();
      router.refresh();
    } catch (failure) {
      setError(failure.message);
      setPending(false);
    }
  }

  const control = <ProgrammeVisibilityButton hidden disabled={pending} onClick={unhide}/>;
  return <>
    <h2>{course.u}</h2>
    <section className="hidden-view-status" aria-label="Visibility">
      <strong>Hidden programme</strong>
      <p><strong>Reason for hiding</strong><br/>{course.hiddenReason}</p>
    </section>
    {error && <p className="hidden-view-status" role="alert">{error}</p>}
    <ProgrammeTabs programme={course.n}>{({active,navigation,panel}) => active === 'overview'
      ? <ProgrammeOverview course={course} hideControl={control} navigation={navigation} panel={panel}/>
      : <ProgrammeDetails course={course} sectionTitles={sectionTitles}
        field={(key,label,display = values[key], formatted) => formatted ? <FormattedValue value={display} label={label}/> : display} hideControl={control} navigation={navigation} panel={panel}/>}
    </ProgrammeTabs>
  </>;
}
