// Local Three.js models. X runs along the counter, Z points towards the cook.
const K3 = (() => {
  const T = THREE, group = () => new T.Group();
  function material(color, roughness=.55, metalness=0) {
    return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
  }
  function mesh(geo, mat, parent, x=0,y=0,z=0) {
    const o=new T.Mesh(geo,typeof mat==='object'?mat:material(mat));
    o.position.set(x,y,z); o.castShadow=o.receiveShadow=true;parent.add(o);return o;
  }
  function box(p,x,y,z,w,h,d,c){return mesh(new T.BoxGeometry(w,h,d),c,p,x,y,z)}
  function oval(p,x,y,z,a,b,d,c){
    const o=mesh(new T.SphereGeometry(1,28,18),c,p,x,y,z);o.scale.set(a,b,d);return o;
  }
  function lathe(p,profile,c){
    return mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(Math.max(.001,r),y)),64),c,p);
  }
  function rim(p,x,y,z,r,d,c){const o=mesh(new T.TorusGeometry(r,d,9,64),c,p,x,y,z);o.rotation.x=Math.PI/2;return o}
  function rod(p,a,b,r,c){
    const v=new T.Vector3(...a),w=new T.Vector3(...b),delta=w.clone().sub(v);
    const o=mesh(new T.CylinderGeometry(r,r,delta.length(),12),c,p);o.position.copy(v.add(w).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
  }
  function wood(){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#c3925b';ctx.fillRect(0,0,768,256);let seed=41;
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
    for(let i=0;i<1200;i++){const x=rand()*768,y=rand()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+15,y-2,x+50,y+3,x+100*rand(),y+1);ctx.strokeStyle=i%4?'rgba(84,48,26,.14)':'rgba(255,228,168,.38)';ctx.lineWidth=.3+rand()*1.4;ctx.stroke()}
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:tex,roughness:.72});
  }
  const cream=material(0xffebc1,.27),blue=material(0x285675,.25),iron=material(0x393d38,.62,.45),steel=material(0xb6bab0,.3,.65),grain=wood();
  function board(p){box(p,0,-.07,0,6.2,.17,3.8,grain);for(const x of [-2.88,2.88])box(p,x,.021,0,.028,.004,3.72,0x96714f)}
  function vessel(p,type){
    const dish=group();p.add(dish);
    if(type==='pan'){
      lathe(dish,[[0,.08],[.85,.1],[1.5,.39],[1.82,.82],[1.84,.91],[1.75,.88],[1.42,.48],[.8,.22],[0,.2]],iron);
      rod(dish,[1.7,.72,0],[2.8,1.03,.08],.12,grain);
      rim(dish,0,.89,0,1.81,.035,steel)
    }else{
      const flat=type==='plate',r=flat?1.7:1.36,h=flat?.34:.88;
      lathe(dish,[[0,.03],[r*.52,.05],[r*.86,h*.64],[r,h],[r*.98,h+.035],[r*.78,h*.62],[r*.48,.13],[0,.12]],cream);
      rim(dish,0,h+.018,0,r,flat?.045:.047,blue);
    }return dish;
  }
  // A closed spherical segment, with an independent flesh face at each cut plane.
  function segment(p,lo,hi){
    const g=group();p.add(g);const R=1.02;
    const points=[];for(let i=0;i<=16;i++){const u=lo+(hi-lo)*i/16;points.push([Math.sqrt(Math.max(0,1-u*u))*R,u*R]);}
    const skin=lathe(g,points,material(0xe54425,.31));skin.rotation.z=-Math.PI/2;
    // Colour in fruit coordinates so highlights and mottling span adjoining pieces.
    const verts=skin.geometry.attributes.position,colors=[];
    for(let i=0;i<verts.count;i++){
      const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
      const mottling=.5+.5*Math.sin(x*14+y*7)*Math.cos(z*11-y*5);
      colors.push(.90+.10*mottling,.70+.27*mottling,.68+.21*mottling);
    }
    skin.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));skin.material.vertexColors=true;
    for(const u of [lo,hi]){
      const r=Math.sqrt(Math.max(0,1-u*u))*R;if(r<.02)continue;
      const cut=mesh(new T.CircleGeometry(r,48),material(0xf86543,.32),g,u*R,0,0);cut.rotation.y=u===lo?-Math.PI/2:Math.PI/2;
      const side=u===lo?-1:1;
      for(let j=0;j<3;j++){const a=j*Math.PI*2/3;
        oval(g,u*R+side*.008,Math.cos(a)*r*.43,Math.sin(a)*r*.43,.012,r*.23,r*.26,0xc53d23);
        for(let k=0;k<3;k++)oval(g,u*R+side*.022,Math.cos(a)*r*.43+(k-1)*r*.085,Math.sin(a)*r*.44+Math.sin(k*3)*r*.1,.012,.035,.055,0xffc76c);
      }
    }g.scale.set(1,.86,1);return g;
  }
  function calyx(p){const g=group();p.add(g);g.position.y=.18;for(let i=0;i<5;i++){const a=2*Math.PI*i/5;const o=oval(g,Math.cos(a)*.20,.866,Math.sin(a)*.2,.32,.032,.087,0x506333);o.rotation.y=-a}rod(g,[0,.84,0],[.08,1.10,-.05],.053,0x59683a);return g}
  function knife(p){const g=group();p.add(g);box(g,-.14,.2,0,.12,.64,1.14,steel);box(g,-.14,.43,.96,.16,.19,.85,grain);return g}
  function paddle(p){const g=group();p.add(g);oval(g,0,.05,0,.44,.055,.5,steel);rod(g,[0,.09,.28],[.55,.65,1.15],.065,steel);rod(g,[.53,.63,1.1],[.84,.98,1.66],.105,grain);return g}
  function sticks(p){const g=group();p.add(g);for(const x of [-.09,.09])rod(g,[x,0,0],[x+.45,1.38,.42],.038,grain);return g}
  const {width:photoWidth,height:photoHeight,pad,plate:[plateX,plateY,plateRX,plateRY]}=plateArt;
  const servingScale=1.48;
  const cells=Uint8Array.from(atob(plateArt.labels),v=>v.charCodeAt(0));
  const herbs=Uint8Array.from(atob(plateArt.greens),v=>v.charCodeAt(0));
  const textures=new Map();
  function surfaceMaterial(name,cutout=false){
    if(!textures.has(name)){
      const map=new T.TextureLoader().load(plateArt[name]);
      map.colorSpace=T.SRGBColorSpace;
      textures.set(name,map);
    }
    return new T.MeshBasicMaterial({map:textures.get(name),side:T.DoubleSide,toneMapped:false,alphaTest:cutout?.15:0});
  }

  // The portrait camera and material coordinates share one calibration. Moving the
  // stove camera still reveals the thickness and curved surfaces of the individual meshes.
  function setServingCamera(camera,aspect){
    camera.aspect=aspect;camera.position.set(0,12.5,5.1);camera.lookAt(0,.36,0);
    const distance=camera.position.distanceTo(new T.Vector3(0,.36,0));
    camera.fov=2*Math.atan(2.59/distance)*180/Math.PI;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  const servingCamera=new T.PerspectiveCamera(30,photoWidth/photoHeight,.1,80);
  setServingCamera(servingCamera,photoWidth/photoHeight);
  const platingRay=new T.Raycaster(),level=new T.Plane(new T.Vector3(0,1,0),0);
  const ndc=new T.Vector2(),samplePoint=new T.Vector3();
  function pointOnDish(px,py,height){
    ndc.set(2*px/photoWidth-1,1-2*py/photoHeight);
    platingRay.setFromCamera(ndc,servingCamera);level.constant=-height*servingScale;
    return platingRay.ray.intersectPlane(level,samplePoint).divideScalar(servingScale);
  }
  function servingCounter(){
    const surface=new T.PlaneGeometry(18,12,40,30);surface.rotateX(-Math.PI/2);surface.translate(0,-.175,0);
    const uv=[],positions=surface.attributes.position;
    for(let i=0;i<positions.count;i++){
      const v=samplePoint.fromBufferAttribute(positions,i).project(servingCamera);
      uv.push((v.x+1)/2,(v.y+1)/2);
    }
    surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const table=group();mesh(surface,surfaceMaterial('wood'),table).castShadow=false;
    return table;
  }
  function ceramicSurface(parent,isGlaze){
    const coords=[],uv=[],indices=[],sides=plateArt.lip.length;
    const profile=[.001,.09,.18,.27,.36,.45,.54,.63,.72,.80,.87,.92,.96,.985,1];
    const rimIndex=profile.length-1;
    if(!isGlaze)profile.push(.996,.86,.52,.001);
    profile.forEach((t,i)=>{
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides-Math.PI,edge=t*plateArt.lip[j];
        const px=plateX+plateRX*edge*Math.cos(a),py=plateY+plateRY*edge*Math.sin(a);
        const height=i<=rimIndex?Contact.plateHeight(1.7*t):Math.max(.015,.29*t*t);
        coords.push(...pointOnDish(px,py,height+(isGlaze?.008:0)).toArray());
        uv.push((px+pad)/(photoWidth+2*pad),1-py/photoHeight);
        if(i){const n=(i-1)*sides+j,k=(i-1)*sides+(j+1)%sides;indices.push(n,k+sides,k,n,n+sides,k+sides)}
      }
    });
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    return mesh(geometry,surfaceMaterial(isGlaze?'sauce':'enamel',isGlaze),parent);
  }
  function presentationPlate(parent){const plate=group();parent.add(plate);ceramicSurface(plate,false);return plate}
  function glazeOnPlate(parent){return ceramicSurface(parent,true)}

  // A shared relief field preserves contact between food pieces at rest. Each
  // tomato wedge and egg fold also has its own closed underside and silhouette.
  function foodHeight(x,y){
    const dome=Math.max(0,1-((x-plateX)/280)**2-((y-plateY)/248)**2);
    return .40+.29*dome+.033*Math.sin(x*.065+y*.048)+.022*Math.cos(y*.093-x*.024);
  }
  function cookedPiece(parent,index,unmixed){
    const {w,h,cell}=plateArt,id=index+1,coords=[],uv=[],tri=[],herbTri=[],verts=new Map();
    function vertex(x,y,layer){
      const key=(y*(w+1)+x)*3+layer;
      if(verts.has(key))return verts.get(key);
      const px=plateArt.x+x*cell,py=plateArt.y+y*cell;
      let height=foodHeight(px,py);
      if(layer===1)height-=index%2?.105:.18;
      if(layer===2)height+=.021+.006*Math.sin(x*1.4+y);
      const n=coords.length/3;coords.push(...pointOnDish(px,py,height).toArray());
      uv.push(x/w,1-y/h);verts.set(key,n);return n;
    }
    const own=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&cells[y*w+x]===id;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!own(x,y))continue;
      const face=layer=>[vertex(x,y,layer),vertex(x+1,y,layer),vertex(x+1,y+1,layer),vertex(x,y+1,layer)];
      const top=face(0),bot=face(1);
      tri.push(top[0],top[2],top[1],top[0],top[3],top[2],bot[0],bot[1],bot[2],bot[0],bot[2],bot[3]);
      const adjacent=[own(x,y-1),own(x+1,y),own(x,y+1),own(x-1,y)];
      for(let j=0;j<4;j++)if(!adjacent[j]){const k=(j+1)%4;tri.push(top[j],top[k],bot[k],top[j],bot[k],bot[j])}
      const bit=y*w+x;
      if(herbs[bit>>3]&(1<<(bit%8))){
        const g=face(2);herbTri.push(g[0],g[2],g[1],g[0],g[3],g[2]);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(tri.concat(herbTri));geo.addGroup(0,tri.length,0);geo.addGroup(tri.length,herbTri.length,1);
    geo.computeVertexNormals();geo.computeBoundingBox();
    const home=geo.boundingBox.getCenter(new T.Vector3());geo.translate(-home.x,-home.y,-home.z);
    const g=group();parent.add(g);
    const ingredient=mesh(geo,[surfaceMaterial(unmixed?'unmixed':'atlas',true),surfaceMaterial('garnish',true)],g);
    g.userData.plated=home;g.userData.garnish=ingredient.material[1];return g;
  }
  return {T,group,mesh,box,oval,lathe,rim,rod,grain,cream,blue,iron,steel,board,vessel,segment,calyx,knife,paddle,sticks,cookedPiece,presentationPlate,servingCounter,glazeOnPlate,setServingCamera,material};
})();
