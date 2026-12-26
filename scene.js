import * as THREE from './vendor/build/three.module.js';

// Approximate reconstruction from the supplied video. Coordinates are in metres.
export function createHouse(host, onSelect, onZone) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 600);
  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  host.append(renderer.domElement);
  const solids=[], targets=[], doors=[];
  const mat = (color, roughness=.72, extra={}) => new THREE.MeshStandardMaterial({color,roughness,...extra});
  const wall=mat(0xf0eee5), trim=mat(0xddd8c9), dark=mat(0x26353a,.35),
    wood=mat(0x9b6642), paleWood=mat(0xb88c64), blue=mat(0x126489,.86),
    blue2=mat(0x1d7595,.84), gold=mat(0xc6994d,.48), white=mat(0xf2eee3),
    beige=mat(0xb99a7c), linen=mat(0xc8b59d), glass=mat(0x6a939b,.2,{metalness:.25});
  function mesh(geo, material, x=0,y=0,z=0, parent=scene) {
    const o=new THREE.Mesh(geo,material); o.position.set(x,y,z);
    o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
  }
  function box(x,y,z,w,h,d,m,parent=scene) {
    return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent);
  }
  function solid(x,y,z,w,h,d,m) {
    const o=box(x,y,z,w,h,d,m);
    solids.push(new THREE.Box3().setFromObject(o)); return o;
  }
  function texture(size,paint) {
    const c=document.createElement('canvas');c.width=c.height=size;
    paint(c.getContext('2d'),size);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
  }
  let seed=8341;
  const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
  const marble=texture(512,(c,s)=>{
    c.fillStyle='#e9e6de';c.fillRect(0,0,s,s);
    for(let i=0;i<16000;i++){c.fillStyle=rand()>.5?'#ffffff16':'#a2a2a211';c.fillRect(rand()*s,rand()*s,2,2)}
    for(let i=0;i<16;i++){
      let x=rand()*s,y=-35;
      c.beginPath();c.moveTo(x,y);
      for(let j=0;j<23;j++){x+=(rand()-.36)*25;y+=25;c.lineTo(x,y)}
      c.strokeStyle=i%4===0?'#77767580':'#92929055';c.lineWidth=i%4===0?2.2:.9;c.stroke();
    }
    c.strokeStyle='#b4b0a999';c.lineWidth=2;c.strokeRect(0,0,s,s);
  });
  const floor=mat(0xffffff,.31,{map:marble});
  function tiledFloor(x,z,w,d,y,material,rx,rz) {
    const t=material.map.clone();t.repeat.set(rx,rz);t.needsUpdate=true;
    const m=material.clone();m.map=t;
    const o=mesh(new THREE.PlaneGeometry(w,d),m,x,y,z);
    o.rotation.x=-Math.PI/2;o.castShadow=false;return o;
  }
  tiledFloor(0,.5,12,19,0,floor,8,13);
  const tile=mat(0xc3ad92,.78);
  const terraceTex=texture(256,(c,s)=>{
    c.fillStyle='#aa9680';c.fillRect(0,0,s,s);
    c.strokeStyle='#796954';c.lineWidth=3;c.strokeRect(0,0,s,s);
    c.strokeStyle='#c5b29b';c.lineWidth=1;
    for(let i=0;i<22;i++){let y=rand()*s;c.beginPath();c.moveTo(0,y);c.lineTo(s,y+10);c.stroke()}
  });
  const terraceMat=mat(0xffffff,.78,{map:terraceTex});
  tiledFloor(0,-14,14,10,-.02,terraceMat,12,9);
  // Exterior walls and the wide sliding opening to the terrace.
  solid(-6,1.55,.5,.2,3.1,19,wall);solid(6,1.55,.5,.2,3.1,19,wall);
  solid(0,1.55,10,12,3.1,.2,wall);
  solid(-4.2,1.55,-9,3.6,3.1,.2,wall);solid(4.2,1.55,-9,3.6,3.1,.2,wall);
  solid(0,2.97,-9,4.8,.26,.2,wall);
  box(0,2.82,-9,4.85,.09,.23,dark);
  for(const x of [-2.35,2.35]) box(x,1.42,-9,.12,2.84,.22,dark);
  box(0,.035,-9,4.75,.07,.25,dark);
  // Open sliding glass leaves sit at the sides of the opening.
  for(const x of [-2.02,2.02]){
    const pane=box(x,1.4,-9,.55,2.75,.045,mat(0x86aeb5,.15,{transparent:true,opacity:.24,metalness:.1}));
    pane.castShadow=false;box(x,1.4,-9,.035,2.75,.08,dark);
  }
  for(const x of [-5.87,5.87])box(x,.085,.5,.06,.17,18.8,trim);
  solid(0,.48,-19,14,.96,.22,wall);
  solid(-7,.48,-14,.22,.96,10,wall);solid(7,.48,-14,.22,.96,10,wall);
  box(0,.99,-19,14.25,.09,.29,trim);
  for(const x of [-7,7])box(x,.99,-14,.29,.09,10,trim);
  // Corridor partitions with operable doors.
  function partition(x,z0,z1,openingStart,openingEnd,side,name) {
    const w=.16, h=3.1;
    if(openingStart>z0)solid(x,h/2,(z0+openingStart)/2,w,h,openingStart-z0,wall);
    if(z1>openingEnd)solid(x,h/2,(openingEnd+z1)/2,w,h,z1-openingEnd,wall);
    solid(x,2.85,(openingStart+openingEnd)/2,w,.5,openingEnd-openingStart,wall);
    const group=new THREE.Group();group.position.set(x,0,openingStart);scene.add(group);
    const width=openingEnd-openingStart;
    const leaf=box(0,1.3,width/2,.09,2.6,width-.05,paleWood,group);
    box(side*.07,1.13,width-.2,.12,.09,.2,gold,group);
    const door={group,leaf,width,side,name,angle:0,open:false};
    doors.push(door);leaf.userData.action={type:'door',door};targets.push(leaf);
    box(x,2.63,(openingStart+openingEnd)/2,.22,.09,width+.12,wood);
  }
  partition(-1.4,-.7,10,5.05,6.55,-1,'غرفة النوم');
  partition(1.4,-.7,10,3.1,4.6,1,'المطبخ');
  solid(-3.7,1.55,3,4.6,3.1,.16,wall);
  // Bathroom opens to the corridor through a separate section of the left partition.
  // Replace the left partition's lower section with a second opening.
  const leftLower=solids.findIndex(b=>Math.abs(b.min.x+1.48)<.02&&Math.abs(b.min.z+.7)<.02);
  if(leftLower>=0)solids.splice(leftLower,1);
  const old=scene.children.find(o=>o.isMesh&&Math.abs(o.position.x+1.4)<.01&&Math.abs(o.position.z-2.175)<.02&&o.geometry?.parameters?.depth>5);
  if(old){scene.remove(old);old.geometry.dispose()}
  partition(-1.4,-.7,5.05,.35,1.75,-1,'الحمام');
  // Shared ceilings are omitted for easy rendering, with a ceiling strip above the interior.
  const ceiling=box(0,3.22,.5,12,.16,19,wall);ceiling.castShadow=false;
  // Salon: blue sectional, coffee table, curtains and screen.
  function furniture(x,y,z,w,h,d,m,collide=true){return collide?solid(x,y,z,w,h,d,m):box(x,y,z,w,h,d,m)}
  furniture(4.75,.24,-4.6,1.65,.48,5.1,blue);
  furniture(3.55,.24,-2.65,2.6,.48,1.35,blue);
  box(5.43,.75,-4.6,.28,1.06,5.15,blue);
  for(let i=0;i<4;i++){
    box(4.55,.52,-6.5+i*1.12,1.32,.22,1.03,blue2);
    const p=box(5.05,.88,-6.45+i*1.12,.28,.65,.78,i%2?gold:linen);p.rotation.x=.12;
  }
  box(3.1,.52,-2.65,1.35,.2,1.15,blue2);
  furniture(2.2,.48,-5,1.35,.15,2.1,paleWood);
  for(const x of [1.7,2.7])for(const z of [-5.8,-4.2])box(x,.24,z,.1,.48,.1,wood);
  const rug=box(2.7,.012,-4.9,3.7,.018,4.7,mat(0xbcb3a3));rug.castShadow=false;
  for(let i=0;i<26;i++){
    const x=-2.5-i*.13;
    const curtain=mesh(new THREE.CylinderGeometry(.09,.09,2.75,8),linen,x,1.4,-8.78);
    curtain.scale.z=.65;
  }
  box(-5.78,1.62,-5.1,.1,1.38,2.25,dark);
  const loader=new THREE.TextureLoader();
  function photoMaterial(file) {
    const t=loader.load(new URL('./assets/'+file,import.meta.url).href);
    t.colorSpace=THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});
  }
  const screen=mesh(new THREE.PlaneGeometry(1.9,1.08),photoMaterial('terrace-door.jpg'),-5.71,1.62,-5.1);
  screen.rotation.y=Math.PI/2;screen.userData.action={type:'video'};targets.push(screen);
  furniture(-5.5,.35,-5.1,.65,.7,2.8,wood);
  // Bedroom with upholstered headboard and blue linen.
  furniture(-4.35,.22,6.55,2.55,.44,3.2,wood);
  box(-4.35,.52,6.55,2.5,.3,3.15,white);
  box(-4.35,.72,6.9,2.55,.18,2.45,mat(0x91c2d6,.88));
  box(-4.35,1.05,4.92,2.8,1.65,.22,beige);
  for(let i=0;i<5;i++)box(-5.43+i*.54,1.08,5.05,.49,1.45,.09,linen);
  for(const x of [-5,-3.7])box(x,.79,5.48,1,.24,.63,mat(0xa9cedd));
  furniture(-5.62,.32,4.95,.58,.64,.65,paleWood);
  furniture(-2.94,.32,4.95,.58,.64,.65,paleWood);
  // Kitchen cabinets and worktop.
  furniture(5.45,.47,5.7,.95,.94,6.5,paleWood);
  box(5.43,.98,5.7,1.04,.12,6.55,dark);
  for(let i=0;i<6;i++){
    box(4.96,.48,2.95+i*1.05,.045,.85,1.01,wood);
    box(4.91,.73,2.95+i*1.05,.06,.045,.42,gold);
  }
  box(5.35,1.06,4.1,.66,.03,.8,glass);
  box(5.36,1.06,7.25,.68,.04,.86,dark);
  furniture(4.95,1.02,9.12,1.7,2.04,.95,mat(0xaeb8b6,.4));
  for(let i=0;i<5;i++)box(5.66,2.3,3.1+i*1.1,.62,.9,1.07,mat(0x73685b));
  // Bathroom fittings.
  furniture(-5.35,.44,1.1,1.05,.88,1.35,paleWood);
  box(-5.35,.91,1.1,1.1,.12,1.4,white);box(-5.3,.98,1.1,.72,.06,.85,glass);
  box(-5.85,1.75,1.1,.06,1.3,1.25,glass);
  furniture(-3.45,.32,2.35,.72,.64,1.05,white);
  box(-3.45,.72,2.7,.75,.45,.3,white);
  // Terrace table and chairs.
  furniture(-2,.74,-13.6,1.8,.1,1.3,paleWood);
  box(-2,.36,-13.6,.16,.72,.16,dark);
  function chair(x,z,rot) {
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
    box(0,.46,0,.55,.09,.55,white,g);box(0,.78,.24,.55,.56,.07,white,g);
    for(const a of [-.2,.2])for(const b of [-.2,.2])box(a,.23,b,.055,.46,.055,white,g);
    g.updateMatrixWorld();solids.push(new THREE.Box3().setFromObject(g));
  }
  chair(-3.2,-13.6,-Math.PI/2);chair(-.8,-13.6,Math.PI/2);
  // Sea, promenade and distant land.
  const sea=mesh(new THREE.PlaneGeometry(850,650),mat(0x247ea1,.25,{metalness:.25}),0,-.55,-340);
  sea.rotation.x=-Math.PI/2;sea.castShadow=false;
  for(let i=0;i<105;i++){
    const x=(rand()-.5)*180,z=-28-rand()*115;
    const glint=box(x,-.52,z,1+rand()*5,.006,.035+rand()*.07,mat(0x68a9bd,.4));
    glint.castShadow=false;
  }
  box(0,-.33,-23,110,.35,7,mat(0xb6a08a));
  box(0,.02,-26.2,110,.34,.22,white);
  for(let x=-48;x<=48;x+=3){
    box(x,.45,-26.2,.06,.9,.06,dark);
    if(x%9===0){
      box(x,1.85,-23,.09,3.7,.09,mat(0x75828a));
      box(x+.22,3.68,-23,.6,.12,.28,white);
    }
  }
  box(0,.79,-26.2,100,.045,.055,dark);
  const hillMat=mat(0x827f68);
  for(let i=0;i<9;i++){
    const hill=mesh(new THREE.SphereGeometry(1,16,10),hillMat,-30-i*5,-1,-34-i*3);
    hill.scale.set(8+rand()*8,2+rand()*7,8+rand()*7);
  }
  const sky=new THREE.Mesh(new THREE.SphereGeometry(350,32,16),
    new THREE.ShaderMaterial({
      side:THREE.BackSide,
      uniforms:{top:{value:new THREE.Color(0x579ccd)},bottom:{value:new THREE.Color(0xc8e2ec)}},
      vertexShader:'varying vec3 v; void main(){v=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.0);}',
      fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 v;void main(){float h=normalize(v-cameraPosition).y;gl_FragColor=vec4(mix(bottom,top,smoothstep(-0.03,0.65,h)),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xd9efff,0xffe5c7,2.1));
  const sun=new THREE.DirectionalLight(0xffe4bd,2.5);sun.position.set(-6,15,-15);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:65});
  sun.shadow.bias=-.0005;scene.add(sun);
  scene.fog=new THREE.FogExp2(0xb9dbe8,.008);
  const ray=new THREE.Raycaster(), v=new THREE.Vector3(), dir=new THREE.Vector3();
  let yaw=0,pitch=0,active=true,lastZone='',nearDoor=null;
  const position=new THREE.Vector3(0,1.6,8.5);
  function reset(){position.set(0,1.6,8.5);yaw=0;pitch=0;}
  function look(dx,dy){yaw-=dx*.0035;pitch=Math.max(-1.32,Math.min(1.32,pitch-dy*.0035));}
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function doorBounds(d){d.group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(d.leaf);}
  function blocked(x,z,ignore=null){
    if((z>=-9.3&&Math.abs(x)>5.65)||z>9.65||z<-18.65)return true;
    if(z<-9.3&&(x<-6.65||x>6.65))return true;
    const r=.27;
    const hit=b=>b.max.y>.15&&b.min.y<1.65&&x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z;
    if(solids.some(hit))return true;
    return doors.some(d=>d!==ignore&&hit(doorBounds(d)));
  }
  function toggleDoor(d){
    if(!d)return;
    const next=!d.open;
    // Sample the swing arc before closing so the panel never passes through the visitor.
    if(!next){
      const old=d.group.rotation.y;
      for(let i=0;i<=12;i++){
        d.group.rotation.y=d.side*Math.PI/2*i/12;
        const b=doorBounds(d);
        if(position.x+.3>b.min.x&&position.x-.3<b.max.x&&position.z+.3>b.min.z&&position.z-.3<b.max.z){d.group.rotation.y=old;return;}
      }
      d.group.rotation.y=old;
    }
    d.open=next;
  }
  function select(ndc=null){
    ray.setFromCamera(ndc?new THREE.Vector2(ndc.x,ndc.y):new THREE.Vector2(0,0),camera);
    const hits=ray.intersectObjects(targets,false);
    if(hits.length&&hits[0].distance<6){
      const point=new THREE.Vector3();
      const obstacles=[...solids,...doors.map(doorBounds)];
      if(obstacles.some(b=>{const p=ray.ray.intersectBox(b,point);return p&&p.distanceTo(camera.position)<hits[0].distance-.08}))return false;
      const a=hits[0].object.userData.action;
      if(a.type==='door')toggleDoor(a.door);else onSelect(a.type);
      return true;
    }
    if(!ndc&&nearDoor){toggleDoor(nearDoor);return true;}return false;
  }
  function update(dt,input){
    if(!active)return;
    yaw+=input.turn*dt*1.65;
    const forward=input.forward,right=input.right;
    const len=Math.max(1,Math.hypot(forward,right)),speed=2.35*dt/len;
    const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*right)*speed;
    const dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*right)*speed;
    if(!blocked(position.x+dx,position.z))position.x+=dx;
    if(!blocked(position.x,position.z+dz))position.z+=dz;
    for(const d of doors){
      const target=d.open?d.side*Math.PI/2:0;
      d.group.rotation.y=THREE.MathUtils.lerp(d.group.rotation.y,target,Math.min(1,dt*5));
    }
    camera.position.copy(position);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
    nearDoor=null;let distance=2.1;
    for(const d of doors){
      const p=d.group.position;const dis=Math.hypot(position.x-p.x,position.z-(p.z+d.width/2));
      if(dis<distance){distance=dis;nearDoor=d;}
    }
    const zone=position.z<-9?'الشرفة البحرية':position.z<-.7?'الصالون':position.x<-1.5?(position.z>3?'غرفة النوم':'الحمام'):position.x>1.5?'المطبخ':'الممر';
    const status=zone+(nearDoor?' · اضغط المسافة لفتح أو إغلاق الباب':'');
    if(status!==lastZone){lastZone=status;onZone(status,!!nearDoor);}
    renderer.render(scene,camera);
  }
  function goTo(zone){
    const points={entrance:[0,8.5,0],salon:[0,-2.2,0],terrace:[0,-11,0],bedroom:[-3,6.8,Math.PI/2],kitchen:[3,5.5,-Math.PI/2],bathroom:[-3,1.4,Math.PI/2]};
    const p=points[zone];if(!p)return;
    for(const d of doors){d.open=true;d.group.rotation.y=d.side*Math.PI/2;}
    position.set(p[0],1.6,p[1]);yaw=p[2];pitch=0;
  }
  update(0,{forward:0,right:0,turn:0});
  return {update,look,reset,select,goTo,resize,interact:()=>toggleDoor(nearDoor),enable:v=>{active=v},
    dispose(){observer.disconnect();renderer.dispose();renderer.domElement.remove()}};
}
