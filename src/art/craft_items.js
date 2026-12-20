import {workshop,tau} from './workshop.js';
const brass='#ae7738', light='#ecc481', dark='#503520', hoop=[Math.PI/2,0,0], along=[0,Math.PI/2,0], xAxis=[0,0,-Math.PI/2];

// 两端做出木制挡片的凹槽和穿孔，线身采用连续螺旋。
export function spool(){
  const {turn,ring,wire,build}=workshop('line');
  turn([[.005,-.036],[.024,-.036],[.03,-.033],[.03,-.028],[.023,-.026],[.021,-.025],[.021,.025],[.023,.026],[.03,.028],[.03,.033],[.024,.036],[.005,.036],[.005,-.036]],'#936442',undefined,xAxis);
  for(const sign of [-1,1]){
    ring([sign*.036,0,0],.009,.0018,brass,along);
    ring([sign*.0355,0,0],.021,.001,dark,along);
    ring([sign*.031,0,0],.0296,.0009,light,along);
  }
  const winding=[];
  for(let i=0;i<=360;i++){
    const a=tau*i/18;
    winding.push([-.024+i*.048/360,.0213*Math.cos(a),.0213*Math.sin(a)]);
  }
  wire(winding,.00155,'#433d3b',360);
  for(let i=0;i<4;i++)ring([-.017+i*.011,0,0],.0224,.00055,'#94866d',along);
  return build();
}
export function wardKey(){
  const {turn,ring,bead,box,build}=workshop('key');
  turn([[0,-.03],[.006,-.03],[.007,-.022],[.0042,-.018],[.0042,.067],[.005,.069],[.003,.073],[0,.074]],brass,undefined,xAxis);
  for(const x of [-.026,-.019,.029,.036,.067])ring([x,0,0],.0058,.0017,light,along);
  ring([-.046,0,0],.018,.0036,brass);
  ring([-.046,0,.002],.018,.0012,light);
  for(const s of [-1,1]){
    ring([-.046,s*.008,0],.007,.0018,brass);
    bead([-.046,s*.018,0],[.0038,.0038,.004],light);
  }
  bead([-.046,0,.001],[.004,.004,.004],'#467267');
  for(const [x,h] of [[.045,.022],[.054,.014],[.064,.029]]){
    box([x,h/2,0],[.006,h,.006],brass,.001);
    box([x,h,.0002],[.008,.004,.007],light,.001);
  }
  return build();
}
export function flute(){
  const {turn,ring,box,bead,build}=workshop('frog_flute');
  turn([[.005,-.109],[.01,-.108],[.012,-.081],[.014,-.075],[.013,.049],[.015,.064],[.021,.087],[.027,.099],[.026,.103],[.021,.103],[.012,.072],[.007,.04],[.005,-.109]],'#89ac45',undefined,xAxis);
  box([-.101,.003,0],[.026,.013,.02],'#aec962',.003);
  for(const [x,r] of [[-.078,.013],[-.069,.014],[.052,.014],[.059,.014],[.097,.026]]){
    ring([x,0,0],r,.0018,brass,along);ring([x+.001,0,0],r+.001,.0009,light,along);
  }
  for(const x of [-.048,-.024,0,.024]){
    ring([x,0,.013],.0048,.0012,'#c9d976');
    bead([x,0,.013],[.0043,.0043,.001],'#192816');
  }
  for(const s of [-1,1]) {
    bead([.078,.014,s*.009],[.008,.007,.006],'#b2c951');
    bead([.08,.016,s*.013],[.004,.004,.003],'#30281b');
  }
  return build();
}
export function porcelain(bowl=false){
  const {turn,ring,bead,build}=workshop(bowl?'soup_rim':'flower_saucer');
  const y=bowl ? .062 : .043, r=bowl ? .0627 : .089;
  ring([0,y,0],r,.0016,'#416568',hoop);
  ring([0,y+.0016,0],r,.00065,light,hoop);
  turn([[.028,0],[.03,0],[.032,.003],[.033,.006],[.027,.006],[.028,0]],'#456368');
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    bead([r*Math.sin(a),y+.001,r*Math.cos(a)],[.0017,.0012,.0017],i%2?light:'#243f43');
  }
  if(bowl){
    for(const [radius,h] of [[.052,.02],[.0534,.023],[.0655,.054]])ring([0,h,0],radius,.0009,'#44666b',hoop);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      bead([.0597*Math.sin(a),.036,.0597*Math.cos(a)],[.0031,.007,.00125],i%2?'#486f71':'#976940',[0,a,0]);
    }
  }else{
    for(const r of [.045,.047])ring([0,.0175,0],r,.0008,'#5b8182',hoop);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      bead([.029*Math.sin(a),.0158,.029*Math.cos(a)],[.003,.001,.011],'#587579',[0,a,0]);
    }
  }
  const ceramic=build();
  if(bowl)ceramic.position.y=-.03;
  return ceramic;
}
