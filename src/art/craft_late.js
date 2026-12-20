// 立体近景：车削轮廓、铆接、螺旋纹及宝石切面。
import * as T from 'three';
import {workshop,tau} from './workshop.js';
const hoop=[tau/4,0,0], along=[0,tau/4,0], axis=[0,0,-tau/4];
const bronze='#986734', brass='#d2a359', pale='#f1d49b', shadow='#593f30';

export function pail(full){
  const {piece,turn,ring,wire,bead,build}=workshop('milk_pail');
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    const stave=new T.LatheGeometry([[.204,.023],[.227,.005],[.281,.396],[.274,.404],[.256,.401],[.201,.023]].map(p=>new T.Vector2(...p)),3,a,.387);
    piece(stave,['#a87a50','#b38656','#956542','#b08350'][i%4]);
    const at=(r,y,angle)=>[Math.sin(angle)*r,y,Math.cos(angle)*r];
    wire([at(.24,.08,a+.12),at(.253,.18,a+.14),at(.271,.305,a+.115)],.0019,'#815436',6);
    for(const y of [.061,.333])bead(at(.241+.14*y,y,a+.197),[.007,.007,.007],brass);
  }
  turn([[0,.007],[.219,.007],[.219,.027],[0,.027]],shadow);
  for(const y of [.061,.333]){
    const r=.231+y*.14;
    turn([[r-.006,y-.02],[r+.005,y-.02],[r+.008,y+.02],[r-.003,y+.02]],'#564e42');
    ring([0,y+.02,0],r+.006,.003,'#968571',hoop);
  }
  wire([[-.272,.34,0],[-.292,.408,0],[-.184,.563,0],[0,.607,0],[.184,.563,0],[.292,.408,0],[.272,.34,0]],.01,'#61594c',36);
  for(const s of [-1,1])ring([s*.277,.349,0],.022,.007,bronze,along);
  turn([[.009,-.085],[.02,-.08],[.022,0],[.02,.08],[.009,.085]],shadow,[0,.606,0],axis);
  if(full){
    turn([[0,.33],[.252,.33],[.252,.353],[.238,.35],[0,.35]],'#fff2d4');
    for(let i=0;i<14;i++){
      const a=i*2.4;ring([.21*Math.sin(a),.351,.21*Math.cos(a)],.005+.002*(i%4),.0015,'#d5c6a4',hoop);
    }
  }
  return build();
}

export function memoryWheel(){
  const {turn,ring,box,bead,build}=workshop('memory_wheel');
  turn([[0,-.048],[.42,-.048],[.48,-.021],[.482,.021],[.443,.052],[0,.052]],bronze,undefined,hoop);
  for(const r of [.17,.216,.365,.431,.465])ring([0,0,.054],r,.009,r===.365?shadow:pale);
  for(let j=0;j<36;j++){
    const a=j*tau/36, point=(r,z)=>[r*Math.sin(a),r*Math.cos(a),z];
    box(point(.401,.057),[.009,.028,.009],brass,0,[0,0,-a]);
    if(j%4)continue;
    ring(point(.289,.06),.051,.008,brass);
    bead(point(.289,.052),[.044,.044,.009],'#302923');
    bead(point(.143,.058),[.012,.012,.01],pale);
  }
  box([0,0,.056],[.179,.179,.021],brass,.008);
  box([0,0,.066],[.154,.154,.012],'#28271f',.004);
  return build();
}

export function jewel(green=false){
  const {piece,ring,bead,build}=workshop(green?'gem':'diamond');
  const colors=green?['#709558','#acd88c','#426749','#ccedb0']:['#93c1ce','#d2f6f7','#6697a7','#f2ffff'];
  const radius=green?.117:.033;
  const levels=[[0,-1.05,0],[1,0,0],[.97,.11,0],[.61,.57,.5],[0,.57,0]];
  const pt=(i,j)=>{const [r,y,k]=levels[i],a=(j+k)*tau/10;return [r*Math.cos(a),y,r*Math.sin(a)]};
  for(let i=0;i<4;i++)for(let j=0;j<10;j++){
    for(let side=0;side<2;side++){
      if(i===0&&side===0||i===3&&side===1)continue;
      const pts=side?[pt(i,j),pt(i+1,j),pt(i+1,j+1)]:[pt(i,j),pt(i+1,j+1),pt(i,j+1)];
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
      g.computeVertexNormals();piece(g,colors[(3*j+i+side)%4]);
    }
  }
  if(green){
    ring([0,0,-.23],.999,.091,bronze);
    ring([0,0,-.2],.942,.057,pale);
    for(let i=0;i<8;i++)bead([Math.cos(tau*i/8),Math.sin(tau*i/8),-.125],[.067,.067,.055],brass);
  }
  const m=build(); m.scale.setScalar(radius);m.position.y=green?.14:.036;return m;
}

export function chamberstick(){
  const {turn,ring,wire,bead,build}=workshop('candle');
  turn([[0,0],[.078,0],[.098,.009],[.12,.032],[.12,.039],[.114,.042],[.085,.023],[.053,.022],[.05,.046],[.04,.048],[0,.039]],bronze);
  for(const [r,y] of [[.117,.04],[.09,.012],[.049,.046]])ring([0,y,0],r,.003,brass,hoop);
  wire([[.104,.028,0],[.142,.019,0],[.197,.035,0],[.192,.093,0],[.147,.089,0],[.119,.038,0]],.01,brass,32);
  turn([[.039,.036],[.042,.048],[.038,.19],[.04,.223],[.028,.23],[.012,.216],[0,.216]],'#e9d9ad');
  for(let i=0;i<10;i++){
    const a=tau*i/10,h=.024+.011*(i%4);
    bead([.037*Math.sin(a),.219-h/2,.037*Math.cos(a)],[.006,h*.58,.006],'#fff0c6');
  }
  wire([[0,.218,0],[.002,.239,0],[0,.255,0]],.003,'#38281b');
  return build();
}
export function fogHorn(){
  const {turn,ring,wire,build}=workshop('fog_horn');
  wire([[0,0,0],[.057,.042,0],[.13,.077,0],[.219,.081,0],[.275,.07,0]],.019,'#d7bc89',30);
  turn([[.006,-.04],[.014,-.04],[.014,-.03],[.01,-.024],[.012,0],[.019,.008],[.019,.017]],brass,[0,0,0],axis);
  turn([[.018,0],[.023,.035],[.035,.077],[.052,.11],[.068,.127],[.067,.134],[.061,.135],[.045,.117],[.027,.079],[.012,.032],[.011,0]],'#e0c490',[.27,.071,0],axis);
  for(const x of [.148,.157,.258,.27,.288,.305])ring([x,x<.2?.08:.071,0],.021,.003,bronze,along);
  ring([.403,.071,0],.067,.0045,brass,along);
  turn([[0,.022],[.016,.023],[.012,.028],[0,.028]],shadow,[.27,.071,0],axis);
  wire([[.116,.063,-.01],[.155,.003,0],[.247,-.004,0],[.318,.041,0]],.004,shadow);
  return build();
}
export function conch(){
  const {turn,wire,ring,build}=workshop('shell');
  turn([[.026,-.06],[.043,-.042],[.044,-.031],[.039,-.021],[.028,.014],[.018,.035],[.007,.057],[0,.067]],'#e8cda3',undefined,axis);
  const helix=[];
  for(let j=0;j<=144;j++){
    const t=j/144,a=t*5.5*tau,r=(1-t)*.044+.003;
    helix.push([-.042+.104*t,r*Math.sin(a),r*Math.cos(a)]);
  }
  wire(helix,.0036,'#b58061',144);
  for(let j=0;j<16;j++){
    const a=j*tau/16,pt=(x,r)=>[x,r*Math.sin(a),r*Math.cos(a)];
    wire([pt(-.059,.027),pt(-.039,.044),pt(-.02,.039),pt(.004,.032)],.0013,'#fff0cb',8);
  }
  ring([-.058,0,0],.027,.004,'#e7b194',along);
  turn([[.027,-.058],[.018,-.038],[0,-.025]],'#995d4d',undefined,axis);
  const m=build();m.rotation.set(0,.46,.32);m.position.y=.049;return m;
}
export function brush(){
  const {turn,ring,wire,build}=workshop('brush');
  turn([[0,-.112],[.004,-.111],[.006,-.102],[.005,-.07],[.007,.04],[0,.04]],'#825033',undefined,axis);
  turn([[.007,.036],[.009,.041],[.008,.064],[.006,.067]],brass,undefined,axis);
  for(const x of [-.095,-.088,.039,.046,.059,.064])ring([x,0,0],x<0?.006:.008,.0011,x<0?brass:shadow,along);
  turn([[0,.064],[.007,.064],[.009,.075],[.006,.087],[0,.107]],'#36241c',undefined,axis);
  for(let j=0;j<12;j++){
    const a=j*tau/12,pt=(x,r)=>[x,r*Math.sin(a),r*Math.cos(a)];
    wire([pt(.065,.007),pt(.075,.009),pt(.086,.006),pt(.104,.0005)],.00065,j%3?'#553527':'#9a6946',8);
  }
  const m=build();m.position.y=.009;return m;
}
