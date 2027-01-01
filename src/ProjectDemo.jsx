import React, { useState } from 'react';

export default function ProjectDemo({ project }) {
  const [value, setValue] = useState(50);
  const [count, setCount] = useState(0);
  const [station, setStation] = useState('Central');
  const [present, setPresent] = useState([]);
  let content;
  if (project.theme === 'nexus') {
    const demand = Math.round(20 + value * .8);
    content = <>
      <label>Sample demand <input type="range" min="0" max="100" value={value} onChange={e=>setValue(+e.target.value)}/></label>
      <label>Station <select value={station} onChange={e=>setStation(e.target.value)}><option>Central</option><option>East</option><option>North</option></select></label>
      <output>{station} · {demand} predicted swaps · {demand > 65 ? 'Increase battery stock' : 'Stock within range'}</output>
    </>;
  } else if (project.theme === 'attend') {
    content = <>
      <p>Sample attendance register</p>
      {['Student A','Student B','Student C'].map(name=><button key={name} aria-pressed={present.includes(name)} onClick={()=>setPresent(p=>p.includes(name)?p.filter(n=>n!==name):[...p,name])}>{name} · {present.includes(name)?'Present':'Mark present'}</button>)}
      <output>{present.length} of 3 present</output>
    </>;
  } else if (project.theme === 'cart') {
    content = <>
      <p>Sample storefront cart · Headphones $40</p>
      <button disabled={!count} onClick={()=>setCount(c=>Math.max(0,c-1))}>−</button>
      <button onClick={()=>setCount(c=>c+1)}>Add to cart +</button>
      <output>Quantity {count} · Total ${count*40}</output>
    </>;
  } else return null;
  return <div className="interactive-demo"><div className="panel-label">INTERACTIVE PREVIEW · SAMPLE DATA</div>{content}</div>;
}
