// 交互近景使用的旋压、镶边及曲线工艺。大小单位沿用原场景，静态表面按顶点色合成一个网格。
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const finish = new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide});
export const tau=Math.PI*2;
export function workshop(name){
  const parts=[];
  function piece(g,c,p=[0,0,0],angles=[0,0,0]){
    const geo=g.index?g.toNonIndexed():g;
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles)));
    geo.translate(...p);
    const color=new T.Color(c), colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.deleteAttribute('uv');
    parts.push(geo);
  }
  const box=(p,size,c,r=0,rot)=>piece(r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size),c,p,rot);
  const bead=(p,size,c,rot)=>piece(new T.SphereGeometry(1,14,9).scale(...size),c,p,rot);
  const turn=(profile,c,p,rot,n=36)=>piece(new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),n),c,p,rot);
  const ring=(p,r,w,c,rot,scale=[1,1,1])=>piece(new T.TorusGeometry(r,w,7,32).scale(...scale),c,p,rot);
  const wire=(points,w,c,steps=16)=>piece(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),steps,w,6),c);
  const plate=(points,z,d,c,bevel=.008)=>{
    const shape=new T.Shape(points.map(a=>new T.Vector2(...a)));
    piece(new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),c,[0,0,z]);
  };
  function build(){
    const m=new T.Mesh(mergeGeometries(parts,false),finish);
    m.name='detail_'+name;m.castShadow=m.receiveShadow=true;
    m.userData.crafted=name;
    return m;
  }
  return {box,bead,turn,ring,wire,plate,piece,build};
}
