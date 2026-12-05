// Profiles follow the inner and outer surfaces used by K3.vessel.
const Contact = (() => {
  function profile(radius, pairs) {
    if(radius<=pairs[0][0])return pairs[0][1];
    for(let i=1;i<pairs.length;i++){
      const [b,h]=pairs[i],[a,v]=pairs[i-1];
      if(radius<=b)return v+(h-v)*(radius-a)/(b-a);
    }
    return pairs[pairs.length-1][1];
  }
  const panHeight=r=>profile(r,[[0,.20],[.8,.22],[1.42,.48],[1.75,.88],[1.84,.94]]);
  const plateHeight=r=>profile(r,[[0,.12],[.816,.13],[1.326,.211],[1.666,.375],[1.7,.394]]);
  const bowlHeight=r=>profile(r,[[0,.12],[.653,.13],[1.061,.546],[1.333,.915],[1.36,.945]]);
  function sweep(from,to,visit){
    const steps=Math.max(1,Math.ceil(from.distanceTo(to)/.045));
    const sample=from.clone();
    for(let n=1;n<=steps;n++){sample.lerpVectors(from,to,n/steps);if(visit(sample)===false)return;}
  }
  function eggContact(p,center,scale){
    const dx=p.x-center.x,dz=p.z-center.z,r=Math.hypot(dx,dz);
    const rimR=1.36*scale,rimY=.898*scale,lip=.047*scale;
    const gap=((r-rimR)/(.57+lip))**2+((p.y-rimY)/(.77+lip))**2;
    if(gap<=1&&p.y<rimY-.16*scale)return {rim:false};
    if(gap<=1)return {rim:true,point:new THREE.Vector3(center.x+dx/(r||1)*rimR,rimY,center.z+dz/(r||1)*rimR)};
    for(let j=0;j<=28;j++){
      const h=.03+.84*j/28,outer=profile(h,[[.03,0],[.05,.707],[.563,1.17],[.88,1.36]])*scale;
      if(((r-outer)/.57)**2+((p.y-h*scale)/.77)**2<=1)return {rim:false};
    }
    return null;
  }
  // Minimum origin height for the actual rotated vertices on a surface of revolution.
  function restingY(object,centre,profileFn,scale=1){
    object.updateWorldMatrix(true,true);
    let required=-Infinity;const v=new THREE.Vector3();
    object.traverse(child=>{
      const points=child.geometry?.attributes.position;if(!points)return;
      for(let i=0;i<points.count;i++){
        v.fromBufferAttribute(points,i).applyMatrix4(child.matrixWorld);
        const r=Math.hypot(v.x-centre.x,v.z-centre.z);
        required=Math.max(required,profileFn(r/scale)*scale-(v.y-object.position.y));
      }
    });
    return required+.008;
  }
  // The visible mesh is the collider. Contain the rotated silhouette before seating it.
  function containInPan(object, centre){
    object.updateWorldMatrix(true,true);
    let reach=0;
    const vertex=new THREE.Vector3();
    object.traverse(child=>{
      const points=child.geometry?.attributes.position;if(!points)return;
      for(let i=0;i<points.count;i++){
        vertex.fromBufferAttribute(points,i).applyMatrix4(child.matrixWorld);
        reach=Math.max(reach,Math.hypot(vertex.x-object.position.x,vertex.z-object.position.z));
      }
    });
    const dx=object.position.x-centre.x,dz=object.position.z-centre.z;
    const radius=Math.hypot(dx,dz),allowed=Math.max(0,1.72-reach);
    if(radius>allowed){
      object.position.x=centre.x+dx*allowed/radius;
      object.position.z=centre.z+dz*allowed/radius;
    }
    object.position.y=Math.max(object.position.y,restingY(object,centre,panHeight));
  }
  return {containInPan,panHeight,plateHeight,bowlHeight,restingY,sweep,eggContact};
})();
