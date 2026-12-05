// Low-resolution depth-buffered renderer for browsers without a WebGL context.
// It draws the same meshes, textures, camera and gesture targets as the GPU renderer.
class CounterCanvasRenderer {
  constructor(canvas){
    this.canvas=canvas;
    this.context=canvas.getContext('2d',{alpha:true});
    this.textures=new WeakMap();
    this.shadowMap={};
    this.matrix=new THREE.Matrix4();
    this.last=-Infinity;
  }
  setPixelRatio(){}
  setSize(width,height){
    const serving=this.canvas.parentElement.classList.contains('meal-served');
    const scale=Math.min(1,480/width,(serving?640:310)/height);
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(this.pixels&&this.canvas.width===w&&this.canvas.height===h)return;
    this.canvas.width=w;this.canvas.height=h;
    this.pixels=this.context.createImageData(w,h);this.depth=new Float32Array(w*h);
  }
  texture(map){
    const img=map?.image;if(!img?.width)return null;
    if(!this.textures.has(img)){
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const g=c.getContext('2d');g.drawImage(img,0,0);this.textures.set(img,g.getImageData(0,0,c.width,c.height));
    }
    return this.textures.get(img);
  }
  render(scene,camera){
    if(!this.canvas.offsetWidth||!this.pixels||performance.now()-this.last<42)return;
    this.last=performance.now();this.depth.fill(Infinity);this.pixels.data.fill(0);
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    scene.traverseVisible(m=>{
      const geo=m.geometry;if(!m.isMesh||m.material.isShadowMaterial||!geo?.attributes.position)return;
      this.matrix.multiplyMatrices(vp,m.matrixWorld);
      if(Array.isArray(m.material)){
        for(const group of geo.groups){
          const mat=m.material[group.materialIndex];
          if(mat.visible&&group.count)this.drawMesh(geo,mat,group.start,group.count);
        }
      }else if(m.material.visible)this.drawMesh(geo,m.material);
    });
    this.context.putImageData(this.pixels,0,0);
  }
  drawMesh(geo,mat,start=0,count=Infinity){
    const pos=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index?.array;
    const s=this.matrix.elements,W=this.canvas.width,H=this.canvas.height,out=this.pixels.data;
    const verts=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),q=s[3]*x+s[7]*y+s[11]*z+s[15],k=i*3;
      verts[k]=(1+(s[0]*x+s[4]*y+s[8]*z+s[12])/q)*W*.5;
      verts[k+1]=(1-(s[1]*x+s[5]*y+s[9]*z+s[13])/q)*H*.5;verts[k+2]=q;
    }
    const col=mat.color.clone().convertLinearToSRGB(),tex=this.texture(mat.map),opacity=mat.transparent?mat.opacity:1;
    for(let j=start,n=Math.min(start+count,idx?.length||pos.count);j<n;j+=3){
      const a=idx?idx[j]:j,b=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2;
      const ax=verts[3*a],ay=verts[3*a+1],az=verts[3*a+2];
      const bx=verts[3*b],by=verts[3*b+1],bz=verts[3*b+2];
      const cx=verts[3*c],cy=verts[3*c+1],cz=verts[3*c+2];
      const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(Math.abs(area)<.04||Math.min(az,bz,cz)<.1)continue;
      const l=Math.max(0,Math.floor(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
      const t=Math.max(0,Math.floor(Math.min(ay,by,cy))),d=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
      const shade=mat.isMeshBasicMaterial?1:.88+.12*Math.tanh(((bz-az)*(cy-ay)-(cz-az)*(by-ay))*18/area);
      let red=col.r*shade,green=col.g*shade,blue=col.b*shade;
      const vc=geo.attributes.color;if(vc){red*=Math.sqrt(vc.getX(a));green*=Math.sqrt(vc.getY(a));blue*=Math.sqrt(vc.getZ(a))}
      for(let y=t;y<=d;y++)for(let x=l;x<=r;x++){
        const dx=x+.5-ax,dy=y+.5-ay;
        const u=(dx*(cy-ay)-dy*(cx-ax))/area,v=((bx-ax)*dy-(by-ay)*dx)/area,w=1-u-v;
        if(u<0||v<0||w<0)continue;const pixel=y*W+x,z=w*az+u*bz+v*cz;
        if(z>=this.depth[pixel])continue;
        let rr=255,gg=255,bb=255;
        if(tex&&uv){
          const xx=Math.max(0,Math.min(tex.width-1,Math.floor(tex.width*(w*uv.getX(a)+u*uv.getX(b)+v*uv.getX(c)))));
          const yy=Math.max(0,Math.min(tex.height-1,Math.floor(tex.height*(1-w*uv.getY(a)-u*uv.getY(b)-v*uv.getY(c)))));
          const k=(yy*tex.width+xx)*4;
          if(tex.data[k+3]<mat.alphaTest*255)continue;
          rr=tex.data[k];gg=tex.data[k+1];bb=tex.data[k+2];
        }
        this.depth[pixel]=z;const k=pixel*4;out[k]=red*rr*opacity+out[k]*(1-opacity);out[k+1]=green*gg*opacity+out[k+1]*(1-opacity);out[k+2]=blue*bb*opacity+out[k+2]*(1-opacity);out[k+3]=Math.max(out[k+3],opacity*255);
      }
    }
  }
}
