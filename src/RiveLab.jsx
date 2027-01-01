// Official Rive vehicles sample; loaded on demand.
import React, { useState } from 'react';
import { useRive, RuntimeLoader } from '@rive-app/react-canvas';
import { Button } from '@astryxdesign/core/Button';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import wasmUrl from '@rive-app/canvas/rive.wasm?url';
RuntimeLoader.setWasmUrl(wasmUrl);

export default function RiveLab() {
  const [playing,setPlaying]=useState(true);
  const {rive,RiveComponent}=useRive({
    src:import.meta.env.BASE_URL+'rive-vehicles.riv', stateMachines:'bumpy', autoplay:true
  });
  const toggle=()=>{
    if(!rive) return;
    if(playing) rive.pause(); else rive.play();
    setPlaying(v=>!v);
  };
  return <Theme theme={neutralTheme}><div className="rive-lab">
    <p>Rive state machine · Official vehicles sample</p>
    <div className="rive-canvas"><RiveComponent/></div>
    <Button label={playing?'Pause animation':'Play animation'} variant="secondary" isDisabled={!rive} onClick={toggle}/>
  </div></Theme>;
}
