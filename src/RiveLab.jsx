// Rive's official vehicles example, loaded only when the motion preview opens.
import React from 'react';
import Rive, { RuntimeLoader } from '@rive-app/react-canvas';
import wasmUrl from '@rive-app/canvas/rive.wasm?url';
RuntimeLoader.setWasmUrl(wasmUrl);

export default function RiveLab() {
  return <div className="rive-lab">
    <p>Rive state machine · Official vehicles sample</p>
    <div className="rive-canvas"><Rive src={import.meta.env.BASE_URL+'rive-vehicles.riv'} stateMachine="bumpy" autoplay/></div>
  </div>;
}
