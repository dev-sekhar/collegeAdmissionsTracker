'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProgrammeOverview from './ProgrammeOverview';
import ProgrammeDetails from './ProgrammeDetails';
import ProgrammeVisibilityButton from './ProgrammeVisibilityButton';
import { ViewButton } from './ui';
import { editableFields } from '../lib/editorial.mjs';
import { editRequest } from '../lib/edit-request.mjs';

export default function HiddenProgrammeDetails({ course, sectionTitles, pathwayLabels, onRestore }) {
  const router = useRouter();
  const [overview,setOverview] = useState(true);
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
    <div className="atlas-views" role="group" aria-label="Hidden programme views">
      <ViewButton active={overview} onClick={() => setOverview(true)}>Overview</ViewButton>
      <ViewButton active={!overview} onClick={() => setOverview(false)}>Further details</ViewButton>
    </div>
    {overview ? <ProgrammeOverview course={course} hideControl={control} onDetails={() => setOverview(false)}/>
      : <ProgrammeDetails course={course} sectionTitles={sectionTitles}
        field={(key,label,display = values[key]) => display} hideControl={control}/>}
  </>;
}
