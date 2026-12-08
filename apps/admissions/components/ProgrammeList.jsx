'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import ProgrammeDetails from './ProgrammeDetails';
import ProgrammeEditor from './ProgrammeEditor';
import ProgrammeOverview from './ProgrammeOverview';
import ProgrammeTabs from './ProgrammeTabs';

export default function ProgrammeList({ programmes, sectionTitles, pathwayLabels, editable, onStatus }) {
  const [expandedOverrides,setExpandedOverrides] = useState(() => new Map());
  const list = useRef(null);
  const focusAfterToggle = useRef(null);
  const isExpanded = id => expandedOverrides.get(id) ?? false;
  const anyExpanded = programmes.some(course => isExpanded(course.id));
  const anyCollapsed = programmes.some(course => !isExpanded(course.id));

  function setCards(ids, collapse) {
    setExpandedOverrides(previous => {
      const next = new Map(previous);
      for (const id of ids) next.set(id,!collapse);
      return next;
    });
  }

  function toggleCard(id, collapse) {
    focusAfterToggle.current = id;
    setCards([id], collapse);
  }

  useLayoutEffect(() => {
    const id = focusAfterToggle.current;
    if (!id) return;
    focusAfterToggle.current = null;
    list.current?.querySelector(`[data-programme-disclosure="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
  }, [expandedOverrides]);

  return <>
    <div className="programme-list-controls" role="group" aria-label="Programme cards">
      <button type="button" disabled={!anyExpanded} onClick={() => setCards(programmes.map(course => course.id),true)}>Collapse all programmes</button>
      <button type="button" disabled={!anyCollapsed} onClick={() => setCards(programmes.map(course => course.id),false)}>Expand all programmes</button>
    </div>
    <div className="programmes" ref={list}>{programmes.map(course => {
      const expanded = isExpanded(course.id);
      const collapse = () => toggleCard(course.id,true);
      return <ProgrammeTabs key={course.id} programme={course.n}>{({active,navigation,panel}) =>
      <ProgrammeEditor course={course} pathwayLabels={pathwayLabels} editable={editable}
        overviewVisible={active === 'overview'} cardExpanded={expanded} onStatus={onStatus}>
        {(field, actions, editor, hideControl) => !expanded
          ? <article className="programme-overview programme-collapsed">
            <div className="programme-title-row">
              <h3><button type="button" className="programme-disclosure" aria-expanded="false"
                data-programme-disclosure={course.id} onClick={() => toggleCard(course.id,false)}>{course.n}</button></h3>
              {hideControl}
            </div>
            {actions}
          </article>
          : active === 'overview'
            ? <ProgrammeOverview course={course} editor={editor} actions={actions} hideControl={hideControl}
              onCollapse={collapse} navigation={navigation} panel={panel}/>
            : <ProgrammeDetails course={course} sectionTitles={sectionTitles} field={field} actions={actions}
              hideControl={hideControl} onCollapse={collapse} navigation={navigation} panel={panel}/>}
      </ProgrammeEditor>
      }</ProgrammeTabs>;
    })}</div>
  </>;
}
