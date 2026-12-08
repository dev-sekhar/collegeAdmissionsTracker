'use client';
import { useId, useLayoutEffect, useRef, useState } from 'react';

const tabs = [
  { id:'overview', label:'Overview' },
  { id:'details', label:'Further details' },
];

export default function ProgrammeTabs({ programme, children }) {
  const id = useId();
  const [active,setActive] = useState('overview');
  const buttons = useRef([]);
  const focusOnChange = useRef(null);
  const panelId = tab => id + '-' + tab + '-panel';
  const tabId = tab => id + '-' + tab + '-tab';
  const panelProps = tab => ({ id:panelId(tab), role:'tabpanel', 'aria-labelledby':tabId(tab), tabIndex:0 });

  useLayoutEffect(() => {
    if (focusOnChange.current === null) return;
    buttons.current[focusOnChange.current]?.focus({preventScroll:true});
    focusOnChange.current = null;
  }, [active]);

  function select(index) {
    if (tabs[index].id === active) return;
    focusOnChange.current = index;
    setActive(tabs[index].id);
  }

  function navigate(event, index) {
    const next = { ArrowLeft:(index + 1) % 2, ArrowRight:(index + 1) % 2, Home:0, End:1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  }

  const navigation = <>
    <div className="programme-tabs" role="tablist" aria-label={programme + ' views'}>
      {tabs.map(({id:tab,label},index) => <button key={tab} type="button" ref={node => { buttons.current[index] = node; }}
        role="tab" id={tabId(tab)} aria-controls={panelId(tab)} aria-selected={active === tab} tabIndex={active === tab ? 0 : -1}
        onClick={() => select(index)} onKeyDown={event => navigate(event,index)}>{label}</button>)}
    </div>
    {tabs.filter(tab => tab.id !== active).map(tab => <div key={tab.id} {...panelProps(tab.id)} hidden/>)}
  </>;

  return children({ active, navigation, panel:panelProps(active) });
}
