import {hardware} from "./models/model-tools.js";
import {archiveDisplay} from "./models/displays.js";
import {makeTerminal} from "./models/terminal.js";
import {makeElectronics} from "./models/electronics.js";
import {makeDrafting} from "./models/drafting.js";
import {makeScope,printWallDrawings} from "./models/instruments.js";
import {lightWorkbench} from "./models/lighting.js";

import {makeTaskLamp} from "./models/task-lamp.js";
import {finishInterior} from "./models/interior.js";

export function placeWorkshopObjects(room,scene,config,renderer,veneer) {
  const lights=lightWorkbench(scene,renderer,Boolean(veneer)),materials=hardware();
  const archive=archiveDisplay(config);
  const terminal=makeTerminal(scene,room,materials,archive.map);
  const drawing=makeDrafting(scene,room,materials,config.name);
  const board=makeElectronics(scene,room,materials);
  const scope=makeScope(scene,room,materials);
  const lamp=makeTaskLamp(scene,room,materials);
  finishInterior(scene,room,materials,veneer);printWallDrawings(room);
  scene.updateMatrixWorld(true);
  return {
    screen:terminal.glass,paper:drawing.group,board:board.group,
    pickables:[terminal.group,terminal.keyboard,terminal.mouse,drawing.group,board.group,scope.group,lamp.group],
    writeScreen:archive.draw,markUnit:drawing.draw,setLight:board.setLight,setLamp(on){lights.lamp(on);lamp.set(on);}
  };
}
