import * as THREE from "three";
import {fitWorkstations} from "./models/workstations.js";
import {completeStudio} from "./models/studio.js";
import {hardware} from "./models/model-tools.js";
import {personalDisplay} from "./models/displays.js";
import {makeTerminal} from "./models/terminal.js";
import {makeElectronics} from "./models/electronics.js";
import {makeDrafting} from "./models/drafting.js";
import {makeScope} from "./models/instruments.js";
import {lightWorkbench} from "./models/lighting.js";

import {makeTaskLamp} from "./models/task-lamp.js";
import {finishInterior} from "./models/interior.js";

export async function placeWorkshopObjects(room,scene,config,renderer,veneer) {
  const lights=lightWorkbench(scene,renderer,Boolean(veneer)),materials=hardware();
  const display=await personalDisplay(config);
  const laptop=makeTerminal(scene,room,display);
  const drawing=makeDrafting(scene,room,materials,config.name);
  const board=makeElectronics(scene,room,materials);
  const scope=makeScope(scene,room,materials);
  const lamp=makeTaskLamp(scene,room,materials);
  const {rainGlass,books}=finishInterior(scene,room,materials,veneer);
  const studioRoot=new THREE.Group();scene.add(studioRoot);
  const studio=completeStudio(studioRoot,materials,veneer);
  const stations=fitWorkstations(scene,room,materials,{scope,board,drawing,studio});
  rainGlass.userData.projectId="window";
  scene.updateMatrixWorld(true);
  return {
    studio,rainGlass,stations,scope,screen:laptop.screen,paper:drawing.group,board:board.group,
    pickables:[laptop.group,drawing.group,board.group,scope.group,lamp.group,studioRoot,stations.root,books,rainGlass],
    boardControls:board.controls,paperTargets:drawing.targets,
    markUnit:drawing.draw,setBoard:board.setControls,setLamp(on){lights.lamp(on);lamp.set(on);}
  };
}
