import { relief } from '../art/relief.js';
// 探索支线。室外目标有固定世界坐标，特写用该镜头的高度为单位放置印记。
// 只通过热点系统交互，读档、返回和重开时从章节旗标恢复。
export const marks = ['◇','⊙','△','✧','⊕','⋈','☽','♢','⊗','✶'];
const tiles = [6, 2, 9, 1, 4, 10, 5, 8, 3, 7];
function texture(T,key){
  const c=document.createElement('canvas'); c.width=c.height=192;
  const g=c.getContext('2d');
  g.fillStyle='#302724'; g.fillRect(0,0,192,192);
  g.fillStyle=key==='●'?'#ed7051':'#f9e6b8';
  g.font='132px "Segoe UI Symbol","Noto Sans Symbols",serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(key,96,96,150);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

export function addSecrets(ctx, chapter) {
  if (![2,4,5,6,7,8,9,10].includes(chapter)) return;
  const T = ctx.THREE, flag = ctx.flag, set = ctx.setFlag;
  const visible = [], maps = new Map();
  const count = k => Number(flag(k)) || 0;
  const got = id => ctx.state.achievements.includes(id);
  function add(id, view, xy, size, key, when, act, item) {
    const spec = ctx.views.get(view), open = ctx.views.isOpen(spec);
    // 透明精灵只保留点击范围，模型与拾取区共用位置、尺寸和可见性。
    const sprite=new T.Sprite(new T.SpriteMaterial({opacity:0,depthWrite:false,colorWrite:false}));
    sprite.name=id;
    const mesh=key==='hit'?null:relief(key,()=>{
      if(!maps.has(key))maps.set(key,texture(T,key));
      return maps.get(key);
    });
    if(mesh)sprite.add(mesh);
    if (open) sprite.position.fromArray(xy);
    else {
      const cam = typeof spec.cam === 'function' ? spec.cam(ctx.world,ctx) : spec.cam;
      const vec = v => v.isVector3 ? v.clone() : new T.Vector3(...v);
      const eye = vec(cam.pos), fwd = vec(cam.target).sub(eye);
      const distance = fwd.length() * (key === 'hit' ? 0.35 : 0.54), height = 2 * distance * Math.tan((cam.fov || 45) * Math.PI / 360);
      const right = fwd.clone().cross(new T.Vector3(0,1,0)).normalize();
      sprite.position.copy(eye).addScaledVector(fwd.normalize(),distance)
        .addScaledVector(right, xy[0]*height).addScaledVector(right.cross(fwd),-xy[1]*height);
      if(mesh)mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),fwd.clone().negate());
      size *= height;
    }
    sprite.scale.setScalar(size);
    ctx.world.root.add(sprite);
    visible.push(() => { sprite.visible = ctx.state.chapter === 'plague'+chapter && (open ? ctx.views.isOpen(ctx.state.view) : ctx.state.view === view) && !!when(); });
    if (!act) return;
    const run = () => {
      if (item) ctx.state.select(null);
      return act(sprite);
    };
    ctx.hotspots.define({ id, views: [view], object: sprite, cursor: item ? 'use' : 'pointer', when,
      ...(item ? { onItem: { [item]: run }, onClick: () => ctx.thought(sprite, item) } : { onClick: run }) });
  }
  function award(id, sound = 'click') {
    return anchor => { ctx.sfx(sound); ctx.achieve(id, { anchor }); };
  }
  function reveal(k, sound = 'rustle') { return () => { ctx.sfx(sound); set(k); }; }
  function mark(view, pos, condition) {
    const id = 'p'+chapter+'_sign';
    add('p'+chapter+'_mark',view,pos,pos.length === 3 ? 0.52 : 0.105,marks[chapter-1],() => condition() && !got(id),award(id));
  }
  function repeat(k, times, sound, done) {
    return sprite => {
      ctx.sfx(sound); set(k, count(k)+1);
      if (count(k) === times) done(sprite);
    };
  }
  function trail(prefix, points, key, id) {
    const step = prefix+'step';
    points.forEach(([view, pos], i) => add(prefix+i,view,pos,key === 'ghost' ? 1.65 : 0.93,key,() => count(step) === i, sprite => {
      ctx.sfx(key === 'butterfly' ? 'wing' : 'rustle'); set(step,i+1);
      if (i+1 === points.length) ctx.achieve(id,{anchor:sprite});
    }));
  }
  if (chapter === 2) {
    add('p2_eye','ida',[-.031,-.197],.062,'hit',()=>flag('p2_return') && !flag('eye_seen'),reveal('eye_seen','hum'));
    mark('ida',[-.031,-.197],()=>flag('eye_seen'));
  }
  if (chapter === 4) {
    add('p4_pane','temple_int',[.38,-.11],.11,'hatch',()=>!flag('p4_glass'),reveal('p4_glass','creak'));
    add('p4_shadow','temple_int',[.38,-.09],.19,'ghost',()=>flag('p4_glass') && !got('p4_ghost'),award('p4_ghost','hum'));
    add('p4_corner','book',[-.31,-.23],.07,'◩',()=>flag('p4_book_spread')===3 && !flag('p4_fold'),reveal('p4_fold','page'));
    mark('book',[-.31,-.23],()=>flag('p4_fold') && flag('p4_book_spread')===3);
    add('p4_card_hand','rabbit',[0,.08],.16,'card',()=>flag('p4_hand'));
  }
  if (chapter === 5) {
    trail('p5_boar_', [['p5_forest',[-1.7,1.05,18.3]],['p5_temple',[25.9,1.1,-29.4]]],'boar','p5_boar');
    mark('p5_memory',[.15,.1],()=>flag('memory_seen') && !flag('cube_taken'));
  }
  if (chapter === 6) {
    add('p6_hatch','p6_gate',[-.55,2.37,40.48],.45,'hatch',()=>!flag('gate_open') && !flag('p6_open'),reveal('p6_open','creak'));
    add('p6_mask','p6_gate',[-.55,2.37,40.48],.52,'mask',()=>flag('p6_open') && !flag('gate_open') && !got('p6_doctor'),award('p6_doctor','hum'));
    add('p6_leaf','p6_doctor',[.22,.355],.14,'leaf',()=>!flag('p6_swept'),reveal('p6_swept'));
    mark('p6_doctor',[.22,.355],()=>flag('p6_swept'));
    add('p6_spot','p6_chest',[.18,-.11],.068,'●',()=>flag('heart_taken') && !flag('clock_heart_placed') && !got('p6_pulse'),repeat('pulse',4,'heartbeat',award('p6_pulse')));
  }
  if (chapter === 7) {
    add('p7_fish','p7_skate',[.28,-.27],.16,'fish',()=>flag('skate_done') && !got('p7_deep'),award('p7_deep','splash'));
    add('p7_ice_cap','p7_temple_int',[0,.2],.16,'ice',()=>flag('hammer_taken') && !got('p7_hand'),award('p7_hand','ice_crack'),'hammer');
    for (const side of ['L','R']) add('p7_hand_'+side,'p7_snowman',[side==='L'?-.23:.23,.02],.1,side==='L'?'☜':'☞',
      ()=>flag('snowman_alive') && !got('p7_thaw'), sprite => {
        const step = count('p7_hand_step'), ok = side === 'LRRL'[step];
        set('p7_hand_step',ok ? step+1 : 0); ctx.sfx(ok?'click':'wrong');
        if (step===3 && ok) ctx.achieve('p7_thaw',{anchor:sprite});
      });
    const pile = [26, .98, -29.6];
    add('p7_rubble','p7_temple',pile,.73,'stone',()=>flag('cage_seen') && !flag('p7_dug'),reveal('p7_dug','grind'));
    mark('p7_temple',pile,()=>flag('p7_dug'));
  }
  if (chapter === 8) {
    trail('p8_wing_', [['p8_forest',[.6,1.66,29]],['p8_grove',[16,1.6,7.2]],['p8_house',[4.4,1.54,-7]]],'butterfly','p8_wings');
    trail('p8_spirit_', [['p8_temple',[26,1.35,-29.6]],['p8_forest',[-1.6,1.36,27]],['p8_grove',[17.5,1.33,6]],['p8_house',[1,1.4,-8]]],'ghost','p8_follow');
    add('p8_eye','p8_seer',[-.045,-.004],.062,'hit',()=>flag('sight_on') && !flag('eye_seen'),reveal('eye_seen','hum'));
    add('p8_dot','p8_seer',[-.045,-.004],.085,'•',()=>flag('eye_seen') && !flag('dot_seen'),reveal('dot_seen','hum'));
    mark('p8_seer',[-.045,-.004],()=>flag('dot_seen'));
  }
  if (chapter === 9) {
    add('p9_red_moon','p9_window',[0,-.18],.248,'hit',()=>flag('blood_moon') && !got('p9_moon'),award('p9_moon','hum'));
    add('p9_flight','p9_temple',[25.2,3.35,-30.8],1.35,'bird',()=>flag('beacon_lit') && !got('p9_bird'),award('p9_bird','wing'));
    const order = [4,1,11,10,6];
    Array.from('♈♉♊♋♌♍♎♏♐♑♒♓').forEach((key,i) => {
      const a = i*Math.PI/6;
      add('p9_z_'+i,'p9_dial',[.342*Math.sin(a),-.342*Math.cos(a)],.093,key,()=>flag('copper_key_taken') && count('zodiac')<5,()=>{
        const step = count('zodiac'), ok = order[step] === i;
        ctx.sfx(ok?'dial_click':'wrong'); set('zodiac',ok ? step+1 : 0);
        if (!ok) ctx.say('狮、牛、双鱼、水瓶、天秤。');
      });
    });
    mark('p9_dial',[0,0],()=>count('zodiac')===5);
  }
  if (chapter === 10) {
    add('p10_sleeve','p10_tell',[.26,-.04],.083,'◈',()=>!flag('apple_shot') && count('sleeve')<4,repeat('sleeve',4,'rustle',reveal('embroidered')));
    mark('p10_tell',[.26,-.04],()=>flag('embroidered'));
    const view = 'p10_eagle';
    for(let i=0;i<4;i++) {
      const bit = 1<<i, pos = [i%2 ? .31 : -.31, i<2 ? -.25 : .25];
      add('p10_cross_'+i,view,pos,.096,'+',()=>flag('hex_done') && !(count('corners') & bit),()=>{
        set('corners',count('corners') | bit); ctx.sfx('rustle');
        if (count('corners')===15) ctx.say('依照十灾的顺序，点亮石板上的记号。');
      },'brush');
      add('p10_x_'+i,view,pos,.096,'×',()=>count('corners')!==15 && (count('corners') & bit));
    }
    tiles.forEach((n,i)=>add('p10_seal_'+n,view,[(i%5-2)*.16,i<5?-.1:.1],.133,marks[n-1],()=>count('corners')===15 && count('seals')<n,()=>{
      if (n!==count('seals')+1) { ctx.sfx('wrong'); return; }
      ctx.sfx('dial_click'); set('seals',n);
    }));
    add('p10_prize',view,[0,0],.28,'mask',()=>count('seals')===10 && !got('p10_mask'),async sprite=>{
      if (await ctx.give('owl_mask',{from:sprite})) ctx.achieve('p10_mask');
    });
    add('p10_silhouette','p10_altar',[.22,-.04],.31,'ghost',()=>flag('holder_closed') && ctx.state.has('owl_mask'),()=>{
      ctx.take('owl_mask'); ctx.sfx('owl'); ctx.achieve('p10_rise');
    },'owl_mask');
  }
  const sync = () => { for (const update of visible) update(); };
  for (const event of ['view','load','reset','flag','achievement','inventory']) ctx.state.on(event,sync);
  sync();
}
