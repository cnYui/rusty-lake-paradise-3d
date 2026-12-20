// 探索道具使用独立立体网格。文字纹理仅用于浮雕表面的刻字。
import * as T from 'three';
import { workshop,tau } from './workshop.js';
const gold='#ca9b58', ivory='#efd9a4', ink='#241e1d', bronze='#6b4831';
export function relief(key,letter) {
  const {box,ring,turn,wire,plate,piece,bead,build}=workshop(key);
  const front=[Math.PI/2,0,0];
  if(key==='hatch'){
    box([0,0,-.046],[.92,.86,.09],bronze,.024);
    for(const s of [-1,1]){
      box([.41*s,0,.01],[.074,.87,.12],'#a3754f',.01);
      box([0,.39*s,.01],[.78,.075,.12],'#996642',.01);
      for(const t of [-1,1]){
        box([.177*s,.174*t,.012],[.327,.306,.04],'#324548',.01);
        wire([[.17*s-.07,.17*t-.06,.035],[.17*s+.05,.17*t+.06,.035]],.01,'#839b94',3);
        bead([.411*s,.385*t,.08],[.029,.029,.012],gold);
      }
    }
    box([0,0,.036],[.046,.74,.074],bronze);
    box([0,0,.036],[.74,.046,.075],bronze);
    ring([0,-.26,.108],.057,.013,gold);
    bead([0,-.19,.092],[.03,.03,.04],ivory);
  }else if(key==='leaf'){
    for(let k=0;k<3;k++){
      const a=[-.66,.05,.79][k],s=.85-k*.07;
      const pt=(x,y,z=0)=>[s*(x*Math.cos(a)-y*Math.sin(a)),s*(x*Math.sin(a)+y*Math.cos(a))-.03,k*.05+z];
      const edge=[];
      for(const side of [1,-1])for(let j=0;j<=14;j++){
        const t=side>0?j/14:1-j/14;
        edge.push(pt(side*Math.sin(Math.PI*t)*(.189+.023*(j%2)),t*.79-.31));
      }
      plate(edge,k*.05,.018,['#87482b','#ad6534','#cf903d'][k]);
      wire([pt(0,-.46,.03),pt(.01,.02,.037),pt(0,.425,.03)],.012,bronze);
      for(let j=0;j<5;j++)for(const side of [-1,1]){
        const y=-.22+j*.112;
        wire([pt(0,y,.03),pt(side*.09,y+.077,.032),pt(side*(j===4?.082:.142),y+.147,.03)],.006,ivory,5);
      }
    }
  }else if(key==='stone'){
    for(let j=0;j<10;j++){
      const a=j*2.4,r=.31*Math.sqrt(j/10);
      const g=new T.DodecahedronGeometry(.21-j*.008,0);
      g.rotateY(a).rotateZ(a*.3).scale(1,.69,.82).computeVertexNormals();
      piece(g,['#978776','#746d66','#b6a18a'][j%3],[r*Math.sin(a),r*Math.cos(a)*.68,.15-j*.026]);
    }
  }else if(key==='ice'){
    turn([[0,-.08],[.39,-.08],[.445,-.031],[.44,.032],[.4,.06],[0,.06]],'#8cb6c3',undefined,front,14);
    ring([0,0,.047],.407,.018,'#d7f2f5');
    for(let j=0;j<7;j++){
      const a=j*.93,pt=(r,b)=>[r*Math.cos(a+b),r*Math.sin(a+b),.064];
      wire([pt(.035,0),pt(.19,.13),pt(.235,-.09),pt(.39,.04)],.009,'#496f7d',6);
      wire([pt(.19,.13),pt(.29,.26),pt(.33,.38)],.006,'#ecfaf7',4);
    }
  }else if(key==='mask'){
    plate([[-.41,.33],[-.19,.24],[0,.3],[.19,.24],[.41,.33],[.32,-.12],[0,-.39],[-.32,-.12]],-.035,.1,'#865335',.022);
    for(const s of [-1,1]){
      bead([s*.168,.046,.09],[.149,.171,.044],ivory);
      bead([s*.168,.046,.132],[.103,.113,.026],ink);
      ring([s*.168,.046,.136],.112,.012,gold);
      for(let i=0;i<4;i++)wire([[s*.08,-.17-i*.045,.1],[s*(.275-.05*i),-.11-i*.05,.092]],.012,bronze,3);
    }
    piece(new T.ConeGeometry(.078,.267,5),gold,[0,-.133,.162],[2.58,0,0]);
  }else if(key==='card'){
    box([0,0,0],[.56,.83,.042],'#f8e6bc',.02);
    const heart=[[-.19,.088],[-.15,.16],[-.07,.168],[0,.11],[.07,.168],[.15,.16],[.19,.088],[.17,.012],[0,-.18],[-.17,.012]];
    plate(heart,.022,.01,'#ac3527');
    for(const s of [-1,1])plate(heart.map(([x,y])=>[s*(.18+.27*x),s*(.303+.27*y)]),.023,.008,'#ac3527',.003);
  }else if(key==='fish'){
    bead([.063,0,0],[.327,.145,.109],'#577f81');
    plate([[-.216,.018],[-.435,.148],[-.382,0],[-.435,-.148],[-.216,-.018]],-.018,.036,'#3e5a61');
    plate([[-.105,.097],[-.058,.198],[.113,.103]],-.016,.032,'#30555e');
    for(const s of [-1,1]){
      bead([.259,.028,s*.071],[.036,.036,.017],gold);
      bead([.26,.028,s*.087],[.018,.018,.007],ink);
      wire([[.172,.097,s*.056],[.138,0,s*.108],[.172,-.09,s*.055]],.011,'#accbc5');
    }
    for(let j=0;j<5;j++)wire([[-.14+j*.052,.048,.087],[-.11+j*.052,0,.108],[-.14+j*.052,-.048,.087]],.006,'#b0d0c1',6);
  }else if(key==='ghost'){
    turn([[0,-.48],[.23,-.48],[.192,-.31],[.167,.054],[.148,.15],[.075,.217],[0,.213]],'#282429');
    bead([0,.302,0],[.134,.167,.145],'#16161b');
    for(const s of [-1,1]){
      bead([.053*s,.328,.133],[.019,.012,.009],'#ffebaf');
      wire([[s*.087,.14,.102],[s*.112,-.14,.14],[s*.142,-.46,.17]],.012,'#463d3c');
    }
  }else if(key==='butterfly'||key==='bird'){
    const butterfly=key==='butterfly';
    for(const s of [-1,1]){
      if(butterfly){
        plate([[0,.011],[.22,.252],[.407,.33],[.43,.201],[.34,.04],[.22,-.012],[.293,-.149],[.22,-.288],[.102,-.239],[0,-.035]].map(([x,y])=>[s*x,y]),0,.024,ink);
        for(let i=0;i<6;i++){
          const a=i*.397-.93;
          bead([s*.203*Math.cos(a),.011+.18*Math.sin(a),.036],[.18-(i>3?.06:0),.039,.02],i%2?'#d18a36':'#edb757',[0,0,s*a]);
        }
        for(let i=0;i<5;i++)bead([s*(.367-.021*i),.241-i*.052,.04],[.018,.014,.012],ivory);
        wire([[0,.13,.045],[s*.027,.186,.06],[s*.079,.236,.066]],.006,ink);
      }else{
        for(let j=0;j<8;j++)bead([s*(.219-j*.013),.177-j*.025,-j*.009],[.302-j*.024,.039,.023],j%2?ink:'#473d36',[0,0,s*(.58-j*.1)]);
      }
    }
    bead([0,0,.042],butterfly?[.03,.161,.031]:[.075,.177,.069],ink);
    bead([0,.145,.052],butterfly?[.035,.04,.033]:[.062,.061,.064],ink);
  }else if(key==='boar'){
    bead([-.06,-.015,0],[.328,.214,.155],'#604536');
    bead([.207,.053,0],[.173,.17,.146],'#47332b');
    bead([.36,-.005,0],[.093,.073,.108],'#98705d');
    for(const s of [-1,1]){
      for(const x of [-.24,.118]){
        bead([x,-.212,s*.076],[.05,.135,.05],bronze);
        bead([x+.008,-.324,s*.076],[.053,.036,.052],ink);
      }
      bead([.278,.088,s*.127],[.018,.019,.009],ivory);
      piece(new T.ConeGeometry(.077,.142,5),bronze,[.134,.211,s*.083],[s*.3,0,.28]);
      wire([[.284,-.071,s*.086],[.35,-.052,s*.123],[.384,.032,s*.135]],.015,ivory);
    }
    for(let i=0;i<10;i++)piece(new T.ConeGeometry(.034,.112,4),ink,[-.25+i*.044,.174+.037*Math.sin(i*.34),0],[0,0,.58]);
    wire([[-.36,.035,0],[-.432,.083,0],[-.437,.149,.026],[-.39,.132,.052]],.014,bronze);
  }else{
    turn([[0,-.062],[.371,-.062],[.423,-.036],[.435,.022],[.405,.056],[0,.056]],bronze,undefined,front,32);
    ring([0,0,.063],.389,.022,gold);
    ring([0,0,.063],.343,.008,ivory);
    for(let i=0;i<8;i++)bead([.369*Math.sin(i*tau/8),.369*Math.cos(i*tau/8),.069],[.013,.013,.009],ivory);
    const m=build();
    const face=new T.Mesh(new T.CircleGeometry(.337,40),new T.MeshBasicMaterial({map:letter(),transparent:true,depthWrite:false,toneMapped:false}));
    face.position.z=.063;
    m.add(face);
    return m;
  }
  return build();
}
