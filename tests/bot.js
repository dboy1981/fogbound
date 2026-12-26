// 只读公开状态，模拟玩家按住主炮、转向和齐射。
export const play=(touch)=>{
 const game=window.__GAME__,el=document.querySelector('#game'),keys=new Set();
 function key(code,on){if(keys.has(code)===on)return;dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));if(on)keys.add(code);else keys.delete(code)}
 const pointer=(type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:10,pointerType:'touch',clientX:x,clientY:y}));
 let last=0,step=0;
 const timer=setInterval(()=>{
  const s=game.state();
  if(s.phase!=='playing'){clearInterval(timer);for(const k of keys)key(k,false);pointer('pointerup',0,0);return}
  if(s.time-last>1.4||!step){
    step++;last=s.time;
    const {x,y}=s.player,dx=x>innerWidth*.51?-1:1,dy=y>innerHeight*.53?-1:1;
    if(touch){
      if(step>1)pointer('pointerup',0,0);
      if(!s.auto){const a=s.enemies[0];pointer('pointerdown',a.x,a.y);pointer('pointerup',a.x,a.y)}
      pointer('pointerdown',155,250);pointer('pointermove',155+dx*62,250+dy*62);
    }else{
      key('Space',true);key('KeyD',dx>0);key('KeyA',dx<0);key('KeyW',dy<0);key('KeyS',dy>0)
    }
  }
  if(!s.reload){if(touch)document.querySelector('#heavy').click();else{key('KeyF',true);key('KeyF',false)}}
 },80);
};
