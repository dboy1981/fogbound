import {saved,clock} from './shell.js';
import {makeView} from './view.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const direction=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const byId=id=>document.getElementById(id);
export function createGame({stage,input,shell}){
  const view=makeView(stage.querySelector('canvas'));
  const sounds=Object.fromEntries(['gun','impact','sink'].map(k=>[k,new Audio('assets/'+k+'.wav')]));
  let muted=false,frame,last,s,shooting=false,fireId=null;
  function play(k){
    if(muted)return;
    let a=sounds[k];a.currentTime=0;a.play().catch(()=>{});
  }
  function resize(){
    const w=view.w,h=view.h;
    view.resize();
    if(!s)return;
    const rx=view.w/w,ry=view.h/h;
    for(let a of [s.me,...s.foes,...s.rounds,...s.effects]){
      a.x*=rx;a.y*=ry;
      if(a.tx!=null){a.tx*=rx;a.ty*=ry}
      if(a.wake)a.wake=[];
    }
    view.draw(s,input.finger);
  }
  new ResizeObserver(resize).observe(stage);
  function boat(id,x,y,angle,hp,cd){
    return {id,x:x*view.w,y:y*view.h,angle,hp,max:hp,cd,vx:0,vy:0,flash:0,wake:[],gun:angle};
  }
  function start(){
    resize();
    s={t:0,me:boat(0,.31,.69,-.58,100,0),foes:[boat(1,.24,.27,0,48,2.4),boat(2,.81,.62,3.6,48,4),boat(3,.69,.27,2.95,108,5.6)],
      rounds:[],effects:[],lock:0,cd:0,kills:0,shots:0,hits:0,shake:0,result:'',auto:false};
    shell.say('点击敌舰持续开火，驶出红圈避炮',3);
    run();
  }
  function target(){
    return s.foes.find(e=>e.hp&&e.id===s.lock)||s.foes.filter(e=>e.hp).sort((a,b)=>dist(s.me,a)-dist(s.me,b))[0];
  }
  function blast(a,type){
    s.effects.push({x:a.x,y:a.y,type,t:0,seed:Math.random()*6});
  }
  function fire(a,b,heavy=false){
    const ally=!a.id, boss=a.id===3;
    const t=ally?clamp(dist(a,b)/1180,.24,.83):boss?1.75:1.52;
    const lead=ally?t:.28;
    a.gun=direction(a,b);
    const offsets=heavy?[-16,-8,0,8,16]:boss?[-99,0,99]:[0];
    for(const offset of offsets){
      const x=a.x+Math.cos(a.gun)*30,y=a.y+Math.sin(a.gun)*30;
      s.rounds.push({x,y,tx:b.x+b.vx*lead-Math.sin(a.gun)*offset,ty:b.y+b.vy*lead+Math.cos(a.gun)*offset,
        dur:t+Math.abs(offset)*.002,t:0,ally,r:ally?54:boss?62:52,damage:ally?(heavy?7:8):(boss?20:15),heavy});
    }
    blast({x:a.x+Math.cos(a.gun)*33,y:a.y+Math.sin(a.gun)*33},'flash');
    if(ally){s.shots++;play('gun')}
  }
  function barrage(){
    if(shell.phase!=='playing'||s.result||s.cd>0||!target())return;
    fire(s.me,target(),true);s.cd=8;s.shake=4;
  }
  function impact(r){
    const p={x:r.tx,y:r.ty};
    let hit=false;
    for(const a of r.ally?s.foes:[s.me]){
      if(!a.hp||dist(a,p)>r.r)continue;
      hit=true;a.hp=Math.max(0,a.hp-r.damage);a.flash=.16;
      if(r.ally)s.hits++;else s.shake=8;
      if(!a.hp){
        blast(a,'sink');play('sink');s.shake=9;
        if(a.id){
          s.kills++;if(s.lock===a.id)s.lock=0;
          if(s.kills<3)shell.say((a.id===3?'旗舰':'护卫舰')+'已击沉！',1.35);
        }
      }else {blast(a,'hit');if(!r.ally||!r.heavy)play('impact')}
    }
    if(!hit)blast(p,'splash');
  }
  function sail(a,dx,dy,speed,dt){
    const n=Math.hypot(dx,dy),turn=1-Math.exp(-dt*5);
    if(n>.01){
      let d=Math.atan2(dy,dx)-a.angle;
      a.angle+=Math.atan2(Math.sin(d),Math.cos(d))*turn;
    }
    a.vx+=(dx/Math.max(1,n)*speed-a.vx)*turn;
    a.vy+=(dy/Math.max(1,n)*speed-a.vy)*turn;
    a.x+=a.vx*dt;a.y+=a.vy*dt;
    for(const b of [...view.islands,...s.foes,s.me]){
      if(b===a||b.hp===0)continue;
      const d=dist(a,b)||1,limit=b.r?b.r+20:65;
      if(d<limit){a.x+=(a.x-b.x)*(limit-d)/d;a.y+=(a.y-b.y)*(limit-d)/d}
    }
    const top=59/view.scale+(a.id===3?72:55),base=view.h-60/view.scale-38;
    a.x=clamp(a.x,45,view.w-45);a.y=clamp(a.y,top,base);
    a.flash=Math.max(0,a.flash-dt);a.cd-=dt;
    if(Math.hypot(a.vx,a.vy)>10&&(!a.wake.length||s.t-a.wake[0].t>.032))a.wake.unshift({x:a.x,y:a.y,t:s.t,angle:a.angle});
    while(a.wake.length&&s.t-a.wake.at(-1).t>1.2)a.wake.pop();
  }
  function update(dt){
    const {me,foes}=s,f=input.finger,k=input.held;
    s.t+=dt;s.cd=Math.max(0,s.cd-dt);s.shake=Math.max(0,s.shake-dt*28);
    for(const e of s.effects)e.t+=dt;
    s.effects=s.effects.filter(e=>e.t<1.3);
    const axis=(a,b)=>Number(k.has(a)||k.has(b));
    let dx=axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'),dy=axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp');
    if(f&&Math.hypot(f.x-f.startX,f.y-f.startY)>10){dx=(f.x-f.startX)/36;dy=(f.y-f.startY)/36}
    sail(me,dx,dy,202,dt);
    for(const a of foes){
      if(!a.hp)continue;
      const boss=a.id===3,theta=s.t*(boss?.21:.34)+a.id*2;
      const x=view.w*(a.id===1?.28:a.id===2?.75:.59)+Math.cos(theta)*view.w*.16;
      const y=view.h*(a.id===1?.35:a.id===2?.61:.29)+Math.sin(theta)*view.h*.145;
      sail(a,(x-a.x)/62,(y-a.y)/62,boss?42:65,dt);
      a.gun=direction(a,me);
      if(a.cd<=0){fire(a,me);a.cd=boss?4.8:4.15}
    }
    const b=target();
    if(b){
      me.gun=direction(me,b);
      const active=s.auto||shooting||k.has('Space');
      byId('fire').classList.toggle('active',!!active);
      s.aim=active?b.id:0;
      if(active&&me.cd<=0){fire(me,b);me.cd=.97}
    }
    for(const r of s.rounds){r.t+=dt;if(r.t>=r.dur)impact(r)}
    s.rounds=s.rounds.filter(r=>r.t<r.dur);
    shell.show({hp:me.hp,kills:s.kills,time:clock(s.t),burst:s.cd?Math.ceil(s.cd)+'s':'齐射'});
    byId('heavy').classList.toggle('cool',!!s.cd);
    const bar=document.querySelector('.meter i');bar.style.width=me.hp+'%';bar.style.background=me.hp>30?'':'#ff7060';
    if(!me.hp||s.kills===3)s.result=me.hp?'win':'loss';
  }
  function end(){
    const won=s.result==='win';
    let best=saved.get('best');
    if(won&&(!best||s.t<best)){best=s.t;saved.set('best',best)}
    release();
    shell.over('over',{result:won?'突围成功':'战舰沉没',record:'击沉 '+s.kills+'/3　用时 '+clock(s.t)+'　耐久 '+s.me.hp,
      tip:won?'最快纪录 '+best.toFixed(1)+' 秒':'看到红圈就转向，齐射优先打旗舰'});
  }
  function loop(now){
    let elapsed=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
    while(elapsed>0&&!s.result){const dt=Math.min(elapsed,1/60);update(dt);elapsed-=dt}
    view.draw(s,input.finger);
    if(s.result){
      s.finish=(s.finish||0)+Math.min(.1,Math.max(0,elapsed));
      for(const e of s.effects)e.t+=Math.max(0,elapsed);
      s.shake=Math.max(0,s.shake-32*Math.max(0,elapsed));
      if(s.finish>.64){end();return}
    }
    frame=requestAnimationFrame(loop);
  }
  function run(){cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(loop)}
  function release(){shooting=false;fireId=null}
  byId('heavy').addEventListener('click',barrage);
  byId('fire').addEventListener('pointerdown',e=>{
    if(shell.phase!=='playing'||s.result)return;
    fireId=e.pointerId;shooting=true;
    if(s.me.cd<=0&&target()){fire(s.me,target());s.me.cd=.97}
  });
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{if(e.pointerId===fireId)release()});
  addEventListener('blur',release);
  const read=a=>({id:a.id,x:Math.round(a.x*view.scale),y:Math.round(a.y*view.scale),hp:a.hp});
  return {start,pause(){cancelAnimationFrame(frame);release()},resume:run,
    mute(m){muted=m;for(const a of Object.values(sounds))a.muted=m},
    tap({x,y}){
      if(s.result)return;
      const a=s.foes.filter(a=>a.hp).sort((a,b)=>dist(read(a),{x,y})-dist(read(b),{x,y}))[0];
      if(a&&dist(read(a),{x,y})<Math.max(42,58*view.scale)){s.lock=a.id;s.auto=true}
      else if(a){s.lock=0;s.auto=!s.auto;shell.say(s.auto?'自动开火':'停止自动开火',.75)}
    },
    key(code){if(s.result)return;if(code==='KeyF')barrage();if(code==='Space'&&s.me.cd<=0&&target()){fire(s.me,target());s.me.cd=.97}},
    get state(){return s?{time:+s.t.toFixed(2),player:read(s.me),enemies:s.foes.map(read),kills:s.kills,shots:s.shots,hits:s.hits,lock:s.lock,auto:s.auto,
      reload:+s.cd.toFixed(1),result:s.result,threats:s.rounds.filter(r=>!r.ally).map(r=>({x:Math.round(r.tx*view.scale),y:Math.round(r.ty*view.scale),radius:Math.round(r.r*view.scale),in:+(r.dur-r.t).toFixed(2)}))}:{time:0}}
  };
}
