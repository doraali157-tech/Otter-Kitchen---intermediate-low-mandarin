'use strict';
const {T,group,mesh,box,oval,rim,rod,lathe,grain,cream,blue,steel,iron,material}=K3;
const tune={cutTolerance: .45, cutLength:.83, bowlDropRadius:.65, washSeconds:1.1,washTravel:2.7,stirRadians:Math.PI*4, demoSeconds:4.7};
const stirFryStages=['fryEgg','fry'];
const stoveStages=[...stirFryStages,'addTomato','plate','done'];
const cookingStages=['wash','board','cut','collect','crack','open','stir','fryEgg','addTomato','fry','plate','done'];
const $=id=>document.getElementById(id), canvas=$('world'), V=(x,y,z)=>new T.Vector3(x,y,z);
let lang='hans',script='hans',index=0,sound=true,ctx,renderer;
let stage,root,obj,tool,bowl,liquid,yolk,guide,decor,stream;
let cuts,progress,grab,parts,food,drops,effects,stepAge,wait,elapsed=0,previous=0,lastCutSpeed=1,spin=0;
let viewWidth=12, slicePose=null;
let contactSound=null,cap,eggMark,carryEgg,eggOrigin,servingCover,servingSauce,revealStart,platingStart;
let released=[], hintKey='',currentLine,ghostPath,stirLast=null,flips=0,turnTime=-10;
const center=V(-1.1,.89,0),basin=V(-3.1,.9,0),dish=V(3.45,.86,0),pan=V(-1.15,0,0),prep=V(1.6,.9,0);
const bounds=[-1,-.81,-.39,.08,.54,1],scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
cam.position.set(0,10,12);cam.lookAt(0,.30,0);cam.updateMatrixWorld();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function screen(v){const p=v.clone().project(cam);return {x:(p.x+1)*canvas.clientWidth/2,y:(1-p.y)*canvas.clientHeight/2}}
function floorAt(q,height){const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(q.x/r.width*2-1,1-q.y/r.height*2),cam);ground.constant=-height;return ray.ray.intersectPlane(ground,new T.Vector3())}
function at(o,p){o.position.copy(p);return o}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function limit(x,a,b){return Math.max(a,Math.min(b,x))}
function key(k){return rubyWord(k,lang)}
function settings(){
 const buttons=(vals,sel,act)=>'<div class="segments">'+vals.map(([k,label])=>'<button data-'+act+'="'+k+'" aria-pressed="'+(sel===k)+'">'+label+'</button>').join('')+'</div>';
 $('settings').innerHTML=buttons([['en','English'],['hans',rubyWord('hans','hans')],['hant',rubyWord('hant','hant')]],lang,'lang');
 const scriptChoice=$('scriptChoice');
 scriptChoice.hidden=lang!=='en';
 if(scriptChoice.hidden)scriptChoice.open=false;
 $('scriptOptions').innerHTML=buttons([['hans','<ruby>简体<rt>jiǎntǐ</rt></ruby>'],['hant','<ruby>繁體<rt>fántǐ</rt></ruby>']],script,'script');
 document.documentElement.lang=lang==='en'?'en':lang==='hans'?'zh-Hans':'zh-Hant';
 $('brand').innerHTML=key('brand');$('recipeLabel').innerHTML=key('label');$('retry').innerHTML=key('retry');$('restart').innerHTML=key('restart');$('sound').innerHTML=key(sound?'sound':'mute');$('sound').setAttribute('aria-pressed',sound);
 $('dish').innerHTML=lang==='en'?key('tomato')+' <small>'+rubyWord('tomato',script)+'</small>':key('tomato');
}
function setHint(k){hintKey=k;$('hint').innerHTML=key(k)}
function panel(){settings();$('retry').hidden=stage==='done';$('count').textContent=String(index+1).padStart(2,'0')+' / '+String(cookingStages.length).padStart(2,'0');$('action').innerHTML=key(stage);$('stationName').innerHTML=key(stoveStages.includes(stage)?'stove':'station');setHint(hintKey||defaultHint());$('finish').hidden=stage!=='done'||revealStart===null;$('bar').style.width=100*progress+'%';canvas.setAttribute('aria-label',dictionary[stage][lang==='en'?0:lang==='hans'?1:2])}
function defaultHint(){if(stage==='cut'&&cuts===0)return 'capHint';return stage+'Hint'}
function tone(kind,volume=.55){
 if(!sound||!ctx)return;const t=ctx.currentTime;
 const sounds={cut:[310,.065],board:[99,.08],bowl:[850,.23],egg:[420,.09],stir:[220,.05],fry:[180,.26],done:[660,.24],water:[650,.08]};
 const [f,len]=sounds[kind]||sounds.board;
 const noise=['cut','fry','stir','water','egg'].includes(kind), gain=ctx.createGain();let source;
 if(noise){const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;source=ctx.createBufferSource();source.buffer=buf;const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=kind==='fry'?2500:kind==='water'?3300:1400+volume*1500;source.connect(filter);filter.connect(gain)}
 else{source=ctx.createOscillator();source.frequency.setValueAtTime(f,t);source.frequency.exponentialRampToValueAtTime(f*.78,t+len);source.connect(gain)}
 gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.21*volume,t+.007);gain.gain.exponentialRampToValueAtTime(.001,t+len);gain.connect(ctx.destination);source.start(t);source.stop(t+len);
}
function unlock(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
function addGroup(){const g=group();root.add(g);return g}
function disposeTree(tree){const geos=new Set(),mats=new Set();tree.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material||[]))if(!Object.values(K3).includes(m))mats.add(m)});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}
function empty(){contactSound=null;servingCover=servingSauce=null;revealStart=platingStart=null;if(root){scene.remove(root);disposeTree(root)}root=group();scene.add(root);obj=tool=bowl=liquid=yolk=guide=decor=stream=null;food=[];parts=[];drops=[];effects=[];currentLine=null;ghostPath=null}
function marker(p,r,color=0xffe3a3){const o=rim(root,p.x,p.y,p.z,r,.027,material(color));return o}
function setGhost(...pts){ghostPath=pts;stepAge=0}
function tomato(p){
 obj=at(addGroup(),p);
 for(let i=0;i<5;i++){
   const seg=K3.segment(obj,bounds[i],bounds[i+1]);
   if(i===0){cap=seg;const stem=K3.calyx(seg);stem.rotation.z=Math.PI/2;stem.position.set(-.07,0,0)}
   else parts.push(seg);
 }
 if(stage==='wash'||stage==='board')obj.rotation.z=-Math.PI/2;
 return obj;
}
function sinkScene(){
 const sink=addGroup();at(sink,V(basin.x,-.2,0));
 lathe(sink,[[0,0],[1.34,.05],[1.70,.39],[1.77,.42],[1.78,.48],[1.67,.47],[1.28,.13],[0,.11]],steel);
 rim(sink,0,.26,0,1.49,.03,0x89bac0);
 rod(sink,[0,.1,-1.4],[0,2.47,-1.4],.12,steel);rod(sink,[0,2.47,-1.4],[0,2.47,0],.12,steel);rod(sink,[0,2.47,0],[0,2.13,0],.14,steel);
 stream=mesh(new T.CylinderGeometry(.08,.14,1.85,14),new T.MeshStandardMaterial({color:0xb2edee,transparent:true,opacity:.55}),sink,0,1.18,0);
 for(let i=0;i<15;i++){const d=oval(sink,0,0,0,.031,.072,.031,0xccf6ee);drops.push(d)}
 const board=addGroup();at(board,V(2.25,0,.12));board.scale.set(.92,1,.95);K3.board(board);
}
function makeLine(){
 if(guide){root.remove(guide);disposeTree(guide)}guide=addGroup();
 const x=bounds[cuts+1],r=Math.sqrt(1-x*x)*1.02;
 const path=[];for(let i=0;i<=18;i++){let a=-.44+2.03*i/18;path.push(V(center.x+x*1.02,center.y+.86*r*Math.cos(a)+.035,r*Math.sin(a)))}
 for(let i=0;i<18;i+=2)rod(guide,path[i],path[i+1],.023,0xffe8a6);oval(guide,path[0].x,path[0].y,path[0].z,.09,.06,.09,0xfff1bd);
 currentLine=[path[0],path[18]];setGhost(...currentLine);
}
function prepPieces(){
 const board=addGroup();at(board,V(center.x,0,0));K3.board(board);
 tomato(center);bowl=at(K3.vessel(root,'bowl'),V(dish.x,0,0));
 bowl.scale.setScalar(1.38);
 if(stage==='cut'){tool=K3.knife(root);makeLine();at(tool,currentLine[0].clone().add(V(-.35,.2,0)))}
 else{
 cap.position.set(-1.18,-.41,-.20);cap.rotation.z=.14;
 for(let i=0;i<parts.length;i++){const piece=parts[i];root.attach(piece);piece.position.copy(center);piece.position.x+=slicePose?slicePose[i].x:(i-1.5)*.52;piece.rotation.z=slicePose?slicePose[i].tilt:(i-1.5)*-.18;piece.rotation.y=slicePose?slicePose[i].yaw:0;piece.userData.center=(bounds[i+1]+bounds[i+2])*.51;piece.position.y=.84;piece.userData.collected=false}
 setGhost(piecePoint(parts[0]),dish)
 }
}
function piecePoint(m){return m.localToWorld(V(m.userData.center||0,0,0))}
function eggScene(){
 const mid=stage==='stir'?V(0,0,0):V(1.7,0,0);
 bowl=at(K3.vessel(root,'bowl'),mid);bowl.scale.setScalar(stage==='stir'?1.42:1.15);
 if(stage==='stir'){
 liquid=oval(root,0,.84,0,1.38,.12,1.38,material(0xebcf88,.22));yolk=oval(root,-.22,1.01,-.1,.63,.21,.55,0xff9912);
 for(let i=0;i<14;i++){const a=i*2.4,r=.3+(i%4)*.24;const b=oval(root,Math.cos(a)*r,1.01,Math.sin(a)*r,.055,.024,.055,0xffe5a0);b.visible=false;food.push(b)}
 tool=at(K3.sticks(root),V(1.02,1,0));setGhost(...Array.from({length:17},(_,i)=>V(Math.cos(i*Math.PI/8)*1.05,1,Math.sin(i*Math.PI/8)*1.05)));return
 }
 obj=addGroup();at(obj,stage==='crack'?V(-2.1,1.30,0):V(mid.x,2.13,0));
 for(let i=0;i<2;i++){const geo=new T.SphereGeometry(1,32,22,i*Math.PI,Math.PI),verts=geo.attributes.position;
 for(let j=0;j<verts.count;j++){const x=verts.getX(j),y=verts.getY(j),z=verts.getZ(j);
 const jag=.067*Math.sin(Math.atan2(y,x)*19)*Math.max(0,1-Math.abs(z)*4);
 verts.setZ(j,z+jag)}
 geo.computeVertexNormals();
 const shell=mesh(geo,material(0xd6a47d,.72),obj);
 const inside=mesh(geo,material(0xffe7bd,.76),shell);inside.material.side=T.BackSide;inside.scale.setScalar(.975);
 shell.scale.set(.57,.77,.56);shell.rotation.y=-Math.PI/2;parts.push(shell)}
 eggMark=null;
 if(stage==='crack')setGhost(obj.position.clone(),V(mid.x-1.9,1.35,0));
 else{
   markShell(carryEgg||V(-.51,-.24,.03));
   setGhost(obj.position.clone(),obj.position.clone().add(V(1.45,0,0)));
 }

}
function markShell(local){
 eggMark=group();obj.add(eggMark);
 const normal=local.clone().normalize(),tangent=V(0,1,0).cross(normal).normalize();
 for(let j=0;j<3;j++){
   const points=[local.clone()];
   for(let k=1;k<=4;k++){
     const d=local.clone().addScaledVector(tangent,(j-1)*.074*k+.027*Math.sin(k*2+j));d.y+=k*(j===1?.087:-.055);
     const len=Math.hypot(d.x/.57,d.y/.77,d.z/.56);d.multiplyScalar(1.012/len);points.push(d)
   }
   for(let k=1;k<points.length;k++)rod(eggMark,points[k-1].toArray(),points[k].toArray(),.014,0x654431)
 }
}
function eggMove(q,g){
 const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(q.x/rect.width*2-1,1-q.y/rect.height*2),cam);
 const hit=ray.ray.intersectPlane(new T.Plane(V(0,0,1),0),V(0,0,0));
 if(!hit)return;
 if(!g.eggOffset)return;
 const dest=hit.add(g.eggOffset);dest.y=limit(dest.y,.63,3.0);dest.x=limit(dest.x,-4.5,4.5);
 Contact.sweep(obj.position.clone(),dest,p=>{
   const contact=Contact.eggContact(p,bowl.position,1.15);
   if(!contact){obj.position.copy(p);return}
   if(contact.rim){
     carryEgg=contact.point.clone().sub(obj.position);
     markShell(carryEgg);eggOrigin=obj.position.clone();contactSound='egg';advance(1.05);
   }else setHint('rimOnly');
   return false;
 });
}
function dishCover(position){
 const cover=at(addGroup(),position);
 lathe(cover,[[0,1.08],[.52,1.03],[1.03,.88],[1.40,.62],[1.58,.40],[1.63,.38],[1.61,.47],[1.44,.71],[1.05,.96],[.52,1.10],[0,1.15]],cream);
 rim(cover,0,.40,0,1.61,.035,blue);
 oval(cover,0,1.19,0,.21,.15,.18,blue);
 return cover;
}
function stoveScene(){
 const plating=stage==='plate',done=stage==='done',v=done?V(0,0,0):pan;
 const burner=addGroup();at(burner,V(v.x,-.15,0));box(burner,0,0,0,4.45,.27,3.9,0x59786b);rim(burner,0,.16,0,1.36,.11,iron);
 bowl=at(done?K3.presentationPlate(root):K3.vessel(root,'pan'),v);
 if(stirFryStages.includes(stage)){
   for(let i=0;i<8;i++){const a=i*Math.PI/4;oval(root,v.x+Math.cos(a)*1.14,.22,Math.sin(a)*1.14,.10,.17,.10,0xf3a34a)}
 }
 if(stirFryStages.includes(stage)){
   liquid=oval(root,v.x,.39,0,1.2,.095,1.2,material(stage==='fryEgg'?0xf7c24c:0xda552a,.22));
   liquid.scale.set(.94,.12,.94);
 }
 if(plating)at(K3.presentationPlate(root),V(dish.x,0,0));
 if(stage==='addTomato'){
   obj=at(K3.vessel(root,'bowl'),V(2.65,0,0));
   obj.userData.home=obj.position.clone();
 }
 for(let i=0,n=24;i<n;i++){
 const eggPiece=i%2===1;
 if(stage==='fryEgg'&&!eggPiece)continue;
 const a=i*2.399,r=1.16*Math.sqrt((i+.5)/n),m=K3.cookedPiece(root,i,stage==='fryEgg'||stage==='addTomato');
 const support=done?Contact.plateHeight(r)+.055+.25*(1-r/1.35):Contact.panHeight(r)+.065;
 at(m,V(v.x+Math.cos(a)*r,support,Math.sin(a)*r));m.rotation.y=a;
 m.rotation.y=done?0:.24*Math.sin(a);m.rotation.x=done?0:.08*Math.cos(a);
 m.userData.garnish.visible=done;
 if(done)m.position.copy(m.userData.plated);
 if(!done)Contact.containInPan(m,pan);
 m.userData.home=m.position.clone();
 if(stage==='addTomato'&&!eggPiece){
   m.position.set(obj.position.x+Math.cos(a)*r*.63,.4,Math.sin(a)*r*.63);
   m.position.y=Contact.restingY(m,obj.position,Contact.bowlHeight)+(i%3)*.07;
   obj.attach(m);parts.push(m);
 }else food.push(m)}
 if(stage==='addTomato'){setGhost(obj.position.clone().setY(.72),V(pan.x+1.7,.72,0));return}

 if(done){
 burner.visible=false;
 servingSauce=K3.glazeOnPlate(root);
 servingCover=dishCover(V(0,0,0));
 food.forEach(m=>m.visible=false);servingSauce.visible=false;
 root.scale.setScalar(1.48);return}
 tool=at(K3.paddle(root),plating?V(v.x-1.15,.56,0):V(v.x,.58,1.32));
 setGhost(tool.position.clone(),plating?dish:V(v.x,.6,-1.05));
}
function uncoverDish(){
 if(!servingCover||revealStart!==null)return;
 servingTable.visible=true;workbench.visible=false;tableLinen.visible=false;$('station').classList.add('meal-served');revealStart=elapsed;food.forEach(m=>m.visible=true);servingSauce.visible=true;tone('done');
 setHint('doneHint');$('finish').hidden=false;
}
function begin(){
 servingTable.visible=false;workbench.visible=true;tableLinen.visible=true;$('station').classList.remove('meal-served');
 const keepSlices=stage==='cut'&&cookingStages[index]==='collect'&&cuts===4;
 if(keepSlices){slicePose=parts.map(p=>({x:p.position.x,tilt:p.rotation.z,yaw:p.rotation.y}))}
 else if(cookingStages[index]!=='collect')slicePose=null;
 endGrab();empty();stage=cookingStages[index];cuts=progress=spin=flips=stepAge=0;turnTime=-10;wait=0;released=[];hintKey='';stirLast=null;
 if(stage==='wash'||stage==='board'){sinkScene();tomato(stage==='wash'?prep:basin);if(stage==='board')marker(V(prep.x,.03,0),1.12);setGhost(obj.position.clone(),stage==='wash'?basin:prep)}
 else if(stage==='cut'||stage==='collect')prepPieces();
 else if(['crack','open','stir'].includes(stage))eggScene();
 else stoveScene();
 if(stage==='done'){progress=1;hintKey='coveredHint'}
 resize();panel();Lesson.gate();
}
function advance(delay=.32){if(wait)return;progress=1;wait=delay;setHint('complete');endGrab()}
function endGrab(){if(grab&&canvas.hasPointerCapture(grab.id))canvas.releasePointerCapture(grab.id);grab=null;stirLast=null}
function projectPick(q,world,r){const size=canvas.clientWidth/viewWidth;return distance(q,screen(world))<Math.max(21,r*size)}
function position(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function audioClick(){unlock();tone('board',.18)}
function start(e){
 if(Lesson.blocked()||grab||wait||stage==='done'||!e.isPrimary||e.button!==0)return;
 const q=position(e);let target=obj,height=.9,radius=1.15,origin=obj?.position.clone(),sweeping=false;
 if(stage==='cut'){
 const a=screen(currentLine[0]),tol=Math.max(18,tune.cutTolerance*canvas.clientWidth/viewWidth);
 if(distance(q,a)>tol*1.65){setHint('aim');return}target=tool;origin=currentLine[0];height=origin.y;
 }else if(stage==='collect'){
 const cand=parts.filter(p=>!p.userData.collected).sort((a,b)=>distance(q,screen(piecePoint(a)))-distance(q,screen(piecePoint(b))));target=cand[0];if(!target)return;origin=piecePoint(target);height=target.position.y;radius=.78;
 if(!projectPick(q,origin,radius)){
   const surface=floorAt(q,.12);
   if(Math.abs(surface.x-center.x)>3.1||Math.abs(surface.z)>1.9)return;
   sweeping=true;origin=floorAt(q,height);
 }
 }else if(stirFryStages.includes(stage)||stage==='stir'||stage==='plate'){target=tool;origin=tool.position;height=origin.y;radius=stage==='stir'?1.1:1.45}
 else if(stage==='addTomato'){origin=obj.position.clone().add(V(0,.54,0));height=origin.y;radius=1.24}
 else if(stage==='open')height=obj.position.y;
 if(stage!=='cut'&&!projectPick(q,origin,radius))return;
 unlock();grab={sweeping,id:e.pointerId,start:q,last:q,world:floorAt(q,height),height,target,offset:target.position.clone().sub(floorAt(q,height)),time:performance.now(),water:false,travel:0,over:0,under:false,served:false,pressure:e.pressure||.5,valid:true};canvas.setPointerCapture(e.pointerId);stepAge=tune.demoSeconds+1;$('gesture').hidden=true;setHint(defaultHint());
 if(stage==='crack'){
   const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(q.x/rect.width*2-1,1-q.y/rect.height*2),cam);
   const hit=ray.ray.intersectPlane(new T.Plane(V(0,0,1),0),V(0,0,0));
   grab.eggOffset=obj.position.clone().sub(hit);
 }
 if(stage==='wash'&&obj.position.distanceTo(basin)<.9){grab.water=true;setHint('hold')}
}
function splash(world,n,color){for(let i=0;i<n;i++){const size=.025+Math.random()*.038;const p=oval(root,world.x,world.y,world.z,size,size*1.5,size,color);effects.push({p,life:.40,ttl:.4,v:V((Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2)})}}
function settleCut(speed){
 const i=cuts++;lastCutSpeed=limit(speed,.2,2);released=(i===0?[cap]:parts.slice(0,i)).map(p=>({p,start:elapsed,travel:.30+lastCutSpeed*.19,base:p.position.x}));
 tone('cut',.36+lastCutSpeed*.2+grab.pressure*.08);tone('board',.38);splash(currentLine[1],5,0xfa6035);progress=cuts/4;endGrab();
 if(cuts===4){guide.visible=false;advance(.65)}else {makeLine();at(tool,currentLine[0].clone().add(V(-.32,.24,0)));setHint('cutHint')}
}
function putInBowl(piece){
 piece.userData.collected=true;const slot=parts.filter(p=>p.userData.collected).length;
 // Lay the slab flat. Centre its mesh over the mouth, then support it on the inner profile.
 const offset=piecePoint(piece).sub(piece.position);piece.rotation.set(0,0,-Math.PI/2);
 const rotated=piecePoint(piece).sub(piece.position);piece.position.add(offset.sub(rotated));
 const from=piece.position.clone();
 piece.position.x=dish.x-rotated.x;piece.position.z=-rotated.z;
 const y=Contact.restingY(piece,dish,Contact.bowlHeight,1.38);
 const bbox=new T.Box3().setFromObject(piece);
 const stack=parts.filter(p=>p!==piece&&p.userData.stackTop).map(p=>p.userData.stackTop);
 const dest=V(piece.position.x,Math.max(y,...stack.map(h=>h+piece.position.y-bbox.min.y)),piece.position.z);
 piece.userData.stackTop=dest.y+bbox.max.y-piece.position.y;
 piece.position.copy(from);
 effects.push({p:piece,drop:true,from:piece.position.clone(),to:dest,life:.40,ttl:.40});
 progress=slot/4;endGrab();if(slot===4)advance(.58);else setGhost(piecePoint(parts.find(p=>!p.userData.collected)),dish);
}
function move(e){
 if(!grab||e.pointerId!==grab.id)return;
 const q=position(e),g=grab,old=g.last;g.last=q;const r=canvas.getBoundingClientRect();
 if(q.x<0||q.y<0||q.x>r.width||q.y>r.height){interrupt();return}
 const pos=floorAt(q,g.height),delta=pos.clone().sub(g.world);g.world.copy(pos);const dest=pos.clone().add(g.offset);dest.x=limit(dest.x,-5.3,5.3);dest.z=limit(dest.z,-1.75,1.75);
 if(stage==='cut'){
 const a=screen(currentLine[0]),b=screen(currentLine[1]),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 const along=((q.x-a.x)*dx+(q.y-a.y)*dy)/(len*len);
 const err=Math.abs((q.x-a.x)*dy-(q.y-a.y)*dx)/len;
 const tol=Math.max(15,tune.cutTolerance*canvas.clientWidth/viewWidth);
 if(err>tol*1.35)g.valid=false;
 tool.position.lerpVectors(currentLine[0],currentLine[1],limit(along,0,1));tool.position.x-=.15;tool.position.y+=.14-.10*g.pressure;
 progress=(cuts+limit(along,0,.94))/4;
 if(g.valid&&err<=tol&&along>=tune.cutLength&&(q.y-g.start.y)>len*.64)settleCut(len/Math.max(35,performance.now()-g.time));
 return
 }
 if(stage==='wash'){
 if(!g.water){obj.position.copy(dest);if(Math.hypot(dest.x-basin.x,dest.z)<.82){g.water=true;obj.position.copy(basin);setHint('hold')}}
 else{const travel=Math.min(.38,delta.length());g.travel+=travel;obj.rotation.y+=delta.x*1.6;obj.rotation.x+=delta.z;spin+=travel;if(travel>.04)splash(obj.position.clone().add(V(.32,.54,.36)),1,0xc4f5ff)}
 }else if(stage==='board'){obj.position.copy(dest);if(Math.hypot(dest.x-prep.x,dest.z)<.78){tone('board');advance()}}
 else if(stage==='collect'){
 if(g.sweeping){
   const candidate=parts.filter(p=>!p.userData.collected).map(p=>({p,d:distance(q,screen(piecePoint(p)))})).sort((a,b)=>a.d-b.d)[0];
   if(!candidate||!projectPick(q,piecePoint(candidate.p),.66))return;
   g.target=candidate.p;g.offset=g.target.position.clone().sub(pos);g.sweeping=false;g.pushOnly=true;return;
 }
 const piece=g.target,start=piece.position.clone(),cx=piecePoint(piece).x-piece.position.x;
 const lift=!g.sweeping&&!g.pushOnly;
 Contact.sweep(start,dest,p=>{
   const d=Math.hypot(p.x+cx-dish.x,p.z);
   const bottom=piece.userData.bottom??(piece.userData.bottom=piece.position.y-new T.Box3().setFromObject(piece).min.y);
   const stackTop=Math.max(0,...parts.map(m=>m.userData.stackTop||0));
   const clearance=Math.max(1.38*.945,stackTop)+bottom+.14;
   if(lift)p.y=Math.max(.84,.84+(clearance-.84)*limit((3.25-d)/.83,0,1));
   if(d<2.38&&p.y<clearance-.035){setHint('lift');return false}
   piece.position.copy(p);
   if(d<tune.bowlDropRadius&&p.y>=clearance-.035){putInBowl(piece);return false}
 })}
 else if(stage==='crack')eggMove(q,g);
 else if(stage==='open'){progress=limit((pos.x-floorAt(g.start,g.height).x)/1.28,0,1);
 parts[0].position.x=-progress*.68;parts[1].position.x=progress*.68;parts[0].rotation.z=progress*.65;parts[1].rotation.z=-progress*.65;if(eggMark)eggMark.visible=progress<.23;
 if(progress>=1){
 const white=oval(root,bowl.position.x,1.80,0,.25,.53,.23,material(0xeedc9f,.18));
 effects.push({p:white,drop:true,from:white.position.clone(),to:V(bowl.position.x,.68,0),life:.34,ttl:.34});
 yolk=oval(root,bowl.position.x,1.97,0,.29,.34,.26,0xffa21c);effects.push({p:yolk,drop:true,from:yolk.position.clone(),to:V(bowl.position.x,.56,0),life:.38,ttl:.38});advance(.90)}}
 else if(stage==='stir'){
 const a=Math.atan2(pos.z,pos.x);const rr=Math.hypot(pos.x,pos.z);
 if(rr>.48&&rr<1.78){if(stirLast!==null){const d=Math.atan2(Math.sin(a-stirLast),Math.cos(a-stirLast));if(Math.abs(d)<.94){const before=Math.floor(progress*8);progress=limit(progress+Math.abs(d)/tune.stirRadians,0,1);if(Math.floor(progress*8)>before)tone('stir')}}stirLast=a;tool.position.set(Math.cos(a)*Math.min(rr,1.38),1,Math.sin(a)*Math.min(rr,1.38))}
 else stirLast=null;
 liquid.material.color.set(0xebcf88).lerp(new T.Color(0xffb729),progress);yolk.scale.set(.63*(1-progress),.21*(1-progress),.55*(1-progress));food.forEach((o,i)=>o.visible=i<progress*14);if(progress>=1)advance();
 }else cookMove(dest,delta,g);
}
function interrupt(){if(!grab)return;if(stage==='cut'){progress=cuts/4;at(tool,currentLine[0].clone().add(V(-.32,.2,0)));setHint(grab.valid?'longer':'aim')}
 if(stage==='open'){progress=0;for(const p of parts){p.position.x=0;p.rotation.z=0}if(eggMark)eggMark.visible=true}
 if(stage==='collect'){
   const piece=grab.target;if(!piece.userData.collected){
     const c=piecePoint(piece),dx=c.x-dish.x,dz=c.z-dish.z,d=Math.hypot(dx,dz);
     if(d<2.48){piece.position.x+=(2.48-d)*dx/(d||1);piece.position.z+=(2.48-d)*dz/(d||1)}
     piece.position.y=.84;
   }setHint('near');
 }
 if(stoveStages.includes(stage)||stage==='stir')setHint(defaultHint());
 endGrab()}
function finishPointer(e){if(grab&&e.pointerId===grab.id){if(e.type==='pointerup')move(e);if(grab)interrupt()}}
function cookMove(dest,delta,g){
 if(stirFryStages.includes(stage)){
 const target=dest.clone(),from=tool.position.clone();
 if(!g.substep&&target.distanceTo(from)>.20){g.substep=true;Contact.sweep(from,target,p=>{if(wait)return false;cookMove(p,delta,g)});g.substep=false;return}
 const z=limit(dest.z,-1.35,1.46);tool.position.set(limit(dest.x,pan.x-1.4,pan.x+1.4),.55+Math.max(0,-z)*.34,z);
 const r=Math.hypot(tool.position.x-pan.x,z);if(r>1.40){tool.position.x=pan.x+(tool.position.x-pan.x)*1.40/r;tool.position.z=z*1.40/r}
 tool.position.y=Math.max(.32+Math.max(0,-z)*.48,Contact.panHeight(Math.hypot(tool.position.x-pan.x,tool.position.z)+.45)+.04);
 if(z>.64){g.under=true;g.scooped=false}if(g.under&&Math.abs(z)<.48&&Math.abs(tool.position.x-pan.x)<1.15)g.scooped=true;
 if(g.under&&z<.45){
   for(const m of food){
     if(!m.visible)continue;
     m.position.z=m.userData.home.z+Math.min(.24,(.45-z)*.35);
     Contact.containInPan(m,pan);
   }
 }
 if(g.under&&g.scooped&&z<-.63&&Math.abs(tool.position.x-pan.x)<1.25){g.under=false;flips++;turnTime=elapsed;tone('fry');progress=flips/(stage==='fryEgg'?2:3);if(progress>=1)advance(.68)}
 }else if(stage==='plate'){
 const from=tool.position.clone();
 if(!g.substep&&from.distanceTo(dest)>.18){g.substep=true;Contact.sweep(from,dest,p=>{if(wait)return false;cookMove(p,delta,g)});g.substep=false;return}
 tool.position.copy(dest);
 const pr=Math.hypot(dest.x-pan.x,dest.z);
 tool.position.y=Contact.panHeight(pr+.45)+.065;
 if(tool.userData.scoopX===undefined&&Math.abs(tool.position.x-pan.x)<.86&&Math.abs(tool.position.z)<1.0){
   tool.userData.scoopX=tool.position.x;
 }
 if(tool.userData.scoopX===undefined)return;
 const travel=limit((tool.position.x-tool.userData.scoopX)/(dish.x-.69-tool.userData.scoopX),0,1);
 progress=Math.min(.99,travel);
 for(const m of food){
   const home=m.userData.home;
   m.position.set(T.MathUtils.lerp(home.x,dish.x+m.userData.plated.x,travel),home.y,
     T.MathUtils.lerp(home.z,m.userData.plated.z,travel));
   m.position.y=Math.max(home.y,Contact.restingY(m,pan,Contact.panHeight))+.21*Math.sin(travel*Math.PI);
 }
 if(travel===1&&Math.abs(tool.position.z)<1.15){
   for(const m of food){
     m.userData.garnish.visible=true;
     const to=m.position.clone();
     to.y=Contact.restingY(m,dish,Contact.plateHeight);
     effects.push({p:m,drop:true,from:m.position.clone(),to,life:.38,ttl:.38});
   }
   platingStart=elapsed;
   advance(1.14);
 }
 }else if(stage==='addTomato'){
   const stop=pan.x+1.74,home=obj.userData.home;
   const carry=limit((home.x-dest.x)/(home.x-stop),0,1);
   obj.position.set(T.MathUtils.lerp(home.x,stop,carry),1.72*carry,limit(dest.z,-.75,.75));
   obj.rotation.z=.20*carry;
   progress=.85*carry;
   if(carry<1||Math.abs(obj.position.z)>.58)return;
   for(const piece of parts){
     root.attach(piece);
     const from=piece.position.clone(),to=piece.userData.home.clone();
     piece.position.copy(to);
     to.y=Contact.restingY(piece,pan,Contact.panHeight);
     piece.position.copy(from);
     effects.push({p:piece,drop:true,from,to,life:.54,ttl:.54});
     food.push(piece);
   }
   parts=[];
   obj.rotation.z=.88;
   tone('fry');
   advance(.78);
 }
}
function animateExtras(dt){
 if(stage==='fryEgg'){
   for(const [i,m] of food.entries()){
     m.scale.y=.28+.72*progress;
     m.visible=i<Math.ceil(3+progress*(food.length-3));
   }
   liquid.scale.set(.94*(1-.46*progress),.12,.94*(1-.46*progress));
   liquid.visible=progress<1;
 }
 if(stage==='fry'&&liquid){liquid.scale.set(.94-.22*progress,.12,.94-.22*progress)}
 if(stage==='plate'&&platingStart!==null&&!effects.some(e=>e.drop)&&elapsed-platingStart>=.49){
   const descent=reduced.matches?1:limit((elapsed-platingStart-.49)/.52,0,1);
   if(!servingCover){servingCover=dishCover(V(dish.x,2.6,0));setHint('platingSettled')}
   servingCover.position.y=2.6*(1-descent);
 }
}

function tick(ts){
 const wall=previous?Math.min(.5,(ts-previous)/1000):.016,dt=Math.min(.05,wall);previous=ts;elapsed+=dt;stepAge+=dt;
 if(stage==='crack'&&wait>0&&wait<.68&&eggOrigin){const u=1-wait/.68;obj.position.lerpVectors(eggOrigin,V(bowl.position.x,2.13,0),u);obj.position.y+=.55*Math.sin(u*Math.PI)}
 if(stage==='open'&&wait>0){const u=limit(1-wait/.53,0,1);for(const [i,h] of parts.entries()){const dir=i?1:-1;h.position.x=dir*(.68+1.36*u);h.position.y=-1.65*u*u;h.rotation.z=dir*(.60+.65*u)}}
 if(stage==='wash'&&grab?.water){grab.over+=dt;const time=(obj.userData.waterTime||0)+wall;obj.userData.waterTime=time;progress=Math.min(1,time/tune.washSeconds,spin/tune.washTravel);
 if(progress>=1){tone('water');advance(.45)}}
 for(let i=0;i<drops.length;i++){const a=i*2.4+elapsed;const h=2.13-(elapsed*2+i*.16)%1.85;const onFruit=obj&&Math.hypot(obj.position.x-basin.x,obj.position.z)<.85;const radius=!onFruit||h>1.65?.075:Math.sqrt(Math.max(0,1-((h-.98)/.88)**2))*.98;drops[i].position.set(Math.cos(a)*radius,h,Math.sin(a)*radius)}
 for(const c of released){const t=Math.min(1,(elapsed-c.start)/.32);c.p.position.x=c.base-(1-(1-t)**3)*c.travel;c.p.rotation.z=.22*t;c.p.rotation.y=.27*t;if(c.p===cap){c.p.position.x=-1.18*t;c.p.position.y=-.41*t;c.p.position.z=-.2*t}}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;const t=limit(1-e.life/e.ttl,0,1);
 if(e.drop){e.p.position.lerpVectors(e.from,e.to,t*t);e.p.position.y+=Math.sin(t*Math.PI)*.24;if(e.life<=0&&stage!=='open')contactSound='bowl'}
 else{e.v.y-=dt*9;e.p.position.addScaledVector(e.v,dt);e.p.scale.multiplyScalar(1-dt)}
 if(e.life<=0){if(!e.drop){root.remove(e.p);disposeTree(e.p)}effects.splice(i,1)}}
 if(stirFryStages.includes(stage)){
 const f=limit((elapsed-turnTime)/.50,0,1);for(const [i,m] of food.entries()){
 m.position.y=m.userData.home.y+Math.sin(f*Math.PI)*(.45+.07*(i%3));m.rotation.x=.08+flips*Math.PI-(1-f)*Math.PI*(flips?1:0);
 if(flips&&m.userData.tint!==flips){m.userData.tint=flips;m.traverse(child=>{for(const mat of [].concat(child.material||[]))mat.color.multiplyScalar(.95)})}}
 }
 if(servingCover&&revealStart!==null){
   const lifted=reduced.matches?1:limit((elapsed-revealStart)/.65,0,1);
   servingCover.position.set(1.6*lifted,2.25*lifted,0);
   if(lifted===1&&servingCover.visible)$('servedReview').disabled=false;
   servingCover.visible=lifted<1;
 }
 if((stirFryStages.includes(stage)||(stage==='done'&&revealStart!==null))&&(!reduced.matches)&&Math.floor(elapsed*6)!==Math.floor((elapsed-dt)*6)){
 const p=oval(root,(stage==='done'?0:pan.x)+(Math.random()-.5)*1.6,.9,Math.random()-.5,.05,.13,.05,new T.MeshBasicMaterial({color:0xfff8dc,transparent:true,opacity:.26,depthWrite:false}));
 effects.push({p,life:.72,ttl:.72,v:V(.25,4.5,0)})}
 animateExtras(wall);
 if(stirFryStages.includes(stage)){
   for(const m of food){if(m.visible)Contact.containInPan(m,pan)}
 }

 if(wait>0&&!Lesson.blocked()){wait-=dt;if(wait<=0){Lesson.record(stage);index++;begin()}}
 if(ghostPath&&!grab&&!wait&&stepAge<tune.demoSeconds){const u=reduced.matches?0:(stepAge%1.65)/1.65*(ghostPath.length-1);const n=Math.floor(u);const w=ghostPath[n].clone().lerp(ghostPath[Math.min(n+1,ghostPath.length-1)],u-n);const p=screen(w);$('gesture').hidden=false;$('gesture').style.left=p.x+'px';$('gesture').style.top=p.y+'px'}else $('gesture').hidden=true;
 $('bar').style.width=(100*progress).toFixed(1)+'%';renderer.render(scene,cam);if(contactSound){tone(contactSound,.45);contactSound=null}requestAnimationFrame(tick)
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(stage==='done'){
   K3.setServingCamera(cam,w/h);renderer.setSize(w,h,false);return;
 }
 const focus=(stirFryStages.includes(stage)||stage==='cut')?-1.12:0;
 const close=stirFryStages.includes(stage)||['cut','open','stir'].includes(stage);
 const half=Math.max(close?3.65:6.04,(close?2.1:3.05)*w/h);
 viewWidth=half*2;cam.aspect=w/h;cam.position.set(focus,10,12);cam.lookAt(focus,.36,0);
 cam.fov=2*Math.atan(half/cam.aspect/cam.position.distanceTo(V(focus,.36,0)))*180/Math.PI;
 cam.updateMatrixWorld();cam.updateProjectionMatrix();renderer.setSize(w,h,false);
}
canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',finishPointer);canvas.addEventListener('pointercancel',finishPointer);canvas.addEventListener('lostpointercapture',e=>{if(grab?.id===e.pointerId)interrupt()});window.addEventListener('blur',interrupt);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.lang||b.dataset.script){
   interrupt();
   if(b.dataset.lang){
     lang=b.dataset.lang;
     if(lang!=='en')script=lang;
   }else{
     script=b.dataset.script;
     $('scriptChoice').open=false;
   }
   panel();Lesson.render();
   if(b.dataset.script)$('scriptSummary').focus();
 }
 if(b.id==='retry')begin();if(b.id==='restart'){Lesson.reset();index=0;begin()}if(b.id==='sound'){unlock();sound=!sound;settings()}
});
const graphicsOptions={alpha:true,antialias:true,powerPreference:'high-performance'};
const graphics=canvas.getContext('webgl2',graphicsOptions)||canvas.getContext('webgl',graphicsOptions);
renderer=graphics?new T.WebGLRenderer({canvas,context:graphics,...graphicsOptions}):new CounterCanvasRenderer(canvas);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;
scene.add(new T.HemisphereLight(0xffefcb,0x8a8065,2.0));const sun=new T.DirectionalLight(0xffdeb0,3);sun.position.set(-4,8,-3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:7,bottom:-7});sun.shadow.normalBias=.025;scene.add(sun);
const workbench=box(scene,0,-.42,.05,18,.48,5.2,grain);box(scene,0,-2,2.59,18,2.8,.12,0x567664);
for(let i=-2;i<=2;i++){box(scene,i*3.54,-2,2.69,3.43,2.55,.12,0x76927c);box(scene,i*3.54,-2.03,2.77,2.96,1.98,.06,0x668772);rod(scene,[i*3.54-.3,-1.08,2.85],[i*3.54+.3,-1.08,2.85],.045,material(0xd8b67d,.3,.42))}

const servingTable=K3.servingCounter();scene.add(servingTable);servingTable.visible=false;
const tableLinen=group();scene.add(tableLinen);
const cloth=box(tableLinen,3.48,-.165,.1,3.7,.012,4.5,0xe2c7a0);for(let i=0;i<5;i++)box(tableLinen,4.68+i*.11,-.153,.1,.045,.008,4.5,0x9b594b);
new ResizeObserver(resize).observe(canvas);resize();begin();requestAnimationFrame(tick);
