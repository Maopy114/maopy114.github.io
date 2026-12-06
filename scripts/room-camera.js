import * as T from "three";

const {clamp,lerp,smoothstep,radToDeg,degToRad}=T.MathUtils;
const vector=(x,y,z)=>new T.Vector3(x,y,z);
const deskYaw=-.26,deskPitch=-.29;
const entryAngle=2.21;
const centre=vector(-.15,1.17,-.5);
const corners=[];
for(const x of [-1.86,1.56])for(const y of [-.15,2.71])for(const z of [-2.16,1.06])corners.push(vector(x,y,z).sub(centre));

export function studioCamera() {
  let centred=false,overview=false,yaw=deskYaw,pitch=deskPitch,travel=0;
  let azimuth=entryAngle,elevation=.55,scale=1;
  function reset() {
    centred=false;overview=false;yaw=deskYaw;pitch=deskPitch;travel=0;azimuth=entryAngle;elevation=.55;scale=1;
  }
  function turn(horizontal,vertical) {
    if(overview){
      azimuth-=horizontal;elevation=clamp(elevation+vertical,.15,1.28);
    }else{
      yaw+=horizontal;pitch=clamp(pitch+vertical,-1.20,1.19);
    }
  }
  function zoom(delta) {
    if(overview)scale=clamp(scale*Math.exp(delta),.63,1.44);
    else travel=clamp(travel+delta,-.65,.7);
  }
  function pose(aspect) {
    if(overview){
      const dir=vector(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation));
      const right=vector(Math.cos(azimuth),0,-Math.sin(azimuth)),up=dir.clone().cross(right);
      const fov=38,tan=Math.tan(degToRad(fov)/2);
      // Project the eight architectural corners to fit the cutaway in landscape and portrait.
      let distance=0;
      for(const corner of corners){
        const projected=Math.max(Math.abs(corner.dot(right))/(tan*aspect*.91),Math.abs(corner.dot(up))/(tan*.81));
        distance=Math.max(distance,corner.dot(dir)+projected);
      }
      return {pos:centre.clone().addScaledVector(dir,distance*scale),at:centre.clone(),fov};
    }
    const at=vector(.055+.20*Math.sin(deskYaw),aspect<.95?.955:.982,-1.49);
    const direction=(a,p)=>vector(Math.sin(a)*Math.cos(p),-Math.sin(p),Math.cos(a)*Math.cos(p));
    const pos=at.clone().addScaledVector(direction(deskYaw,deskPitch),1.74);
    const away=centred?1:smoothstep(1-Math.cos(yaw-deskYaw),0,.76);
    pos.lerp(vector(-.11,1.51,-.26),away);
    const dir=direction(yaw,pitch);
    pos.addScaledVector(dir,travel);pos.x=clamp(pos.x,-1,.80);pos.z=clamp(pos.z,-.74,.53);pos.y=clamp(pos.y,.83,2.22);
    const halfWidth=lerp(.38,.526,smoothstep(aspect,.67,1.48));
    const homeFov=clamp(radToDeg(2*Math.atan(halfWidth/aspect)),36,84);
    const fov=clamp(lerp(homeFov,aspect<.95?83:69,away)+travel*18,32,94);
    return {pos,at:pos.clone().addScaledVector(dir,-1.74),fov};
  }
  return {pose,turn,zoom,reset,centre(){reset();centred=true;pitch=-.09;},toggle(){overview=!overview;},get overview(){return overview;}};
}
