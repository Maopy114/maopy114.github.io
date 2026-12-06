import {hardware} from "./models/model-tools.js";
import {personalDisplay} from "./models/displays.js";
import {makeTerminal} from "./models/terminal.js";
import {makeElectronics} from "./models/electronics.js";
import {makeDrafting} from "./models/drafting.js";
import {makeScope,printWallDrawings} from "./models/instruments.js";
import {lightWorkbench} from "./models/lighting.js";

import {makeTaskLamp} from "./models/task-lamp.js";
import {finishInterior} from "./models/interior.js";

export function placeWorkshopObjects(room,scene,config,renderer,veneer) {
  const lights=lightWorkbench(scene,renderer,Boolean(veneer)),materials=hardware();
  const display=personalDisplay(config);
  const terminal=makeTerminal(scene,room,materials,display.map);
  const drawing=makeDrafting(scene,room,materials,config.name);
  const board=makeElectronics(scene,room,materials);
  const scope=makeScope(scene,room,materials);
  const lamp=makeTaskLamp(scene,room,materials);
  finishInterior(scene,room,materials,veneer);printWallDrawings(room);
  scene.updateMatrixWorld(true);
  return {
    screen:terminal.glass,paper:drawing.group,board:board.group,
    pickables:[terminal.group,terminal.keyboard,terminal.mouse,drawing.group,board.group,scope.group,lamp.group],
    boardControls:board.controls,paperTargets:drawing.targets,
    writeScreen:display.draw,markUnit:drawing.draw,setBoard:board.setControls,setLamp(on){lights.lamp(on);lamp.set(on);}
  };
}
