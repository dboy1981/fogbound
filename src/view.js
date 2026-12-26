const tau=Math.PI*2, {sin,cos}=Math;
export function makeView(canvas){
  const c=canvas.getContext('2d'),sea=document.createElement('canvas');
  let w,h,scale,dpr,islands,seed=1;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function fill(color){c.fillStyle=color;c.fill()}
  function line(color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  function circle(x,y,r,paint,edge,width){c.beginPath();c.arc(x,y,r,0,tau);if(paint)fill(paint);if(edge)line(edge,width)}
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function poly(pts,paint,edge,width){
    c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    if(paint){c.closePath();fill(paint)}if(edge)line(edge,width);
  }
  function label(str,x,y,size,col){
    c.textAlign='center';c.font='bold '+size+'px system-ui';c.fillStyle=col;c.fillText(str,x,y);
  }
  function island(a){
    c.save();c.translate(a.x,a.y);c.scale(a.r/70,a.r/70);
    const pts=Array.from({length:24},(_,i)=>[i*tau/24,48+rand()*22]);
    const layer=(off,col,y=0)=>poly(pts.flatMap(([t,r])=>[cos(t)*(r+off),sin(t)*(r+off)*.9+y]),col);
    for(let n=45;n>12;n-=4)layer(n,'#3dffdb09');
    layer(14,'#9af2da66');layer(11,'#85f0d5');layer(9,'#25a9a8');layer(6,'#fff2c1');layer(0,'#c4ab6c');
    layer(-4,'#334c40',2);layer(-6,'#518346',-3);
    for(let i=0;i<36;i++){
      const t=rand()*tau,r=rand()*43,x=cos(t)*r,y=sin(t)*r*.85,b=6+rand()*11;
      circle(x+4,y+6,b,'#162f32a0');circle(x,y,b,['#30694b','#427c4d','#699849'][i%3]);
      circle(x-2,y-3,b*.75,['#65964b','#87a848','#427c45'][i%3]);
    }
    for(let i=0;i<9;i++){
      const x=rand()*72-36,y=rand()*50-25;
      poly([x-8,y+5,x-5,y-8,x+2,y-11,x+11,y+2,x+6,y+9],'#395556');
      poly([x-8,y+5,x-5,y-8,x+2,y-11,x+4,y-3],'#afbb9c');
    }
    c.restore();
  }
  function resize(){
    const width=canvas.parentNode.clientWidth,height=canvas.parentNode.clientHeight;
    dpr=Math.min(2,devicePixelRatio||1);scale=Math.min(width/575,height/670,1.65);
    w=width/scale;h=height/scale;
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    c.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    seed=17;
    const g=c.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,'#177b89');g.addColorStop(.52,'#07516b');g.addColorStop(1,'#072c4a');box(0,0,w,h,g);
    for(let i=0;i<155;i++){
      const x=rand()*w,y=rand()*h,r=rand()*170+65;
      const b=c.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,i%2?'#42cdb91c':'#001d452a');b.addColorStop(1,'#00686800');box(x-r,y-r,r*2,r*2,b);
    }
    for(let i=0;i<w*h/87;i++){
      const x=rand()*w,y=rand()*h,r=rand()*17+3;
      poly([x-r,y+2,x,y,x+r*.56,y+1,x+r,y-.5],null,i%2?'#a4f7e21a':'#00193920',rand()*1.6);
    }
    for(let i=0;i<w;i+=100)poly([i,0,i,h],null,'#b0f7ed11');
    for(let i=0;i<h;i+=100)poly([0,i,w,i],null,'#b0f7ed11');
    islands=[[.045,.49,69],[.44,.46,53],[.96,.33,69],[.63,.93,64],[.43,.02,69],[.05,.94,85]].map(([x,y,r])=>({x:x*w,y:y*h,r}));
    for(const a of islands)island(a);
    sea.width=canvas.width;sea.height=canvas.height;sea.getContext('2d').drawImage(canvas,0,0);
  }
  function ship(a,t,locked){
    if(!a.hp)return;
    const ally=a.id===0,boss=a.id===3,k=boss?1.38:ally?1.14:.96;
    const trim=ally?'#58ffdd':'#ff5546',ink='#061d2d';
    for(const p of a.wake){
      const age=t-p.t;
      c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=Math.max(0,.42-age*.34);
      for(const i of [-1,1]){
        circle(-30-age*16,(10+age*13)*i,3.6+age*3,'#b7fff2');
        circle(-29-age*14,(6+age*5)*i,3+age*4,'#78cdd2');
      }
      c.restore();
    }
    c.save();c.translate(a.x,a.y);
    if(locked){
      for(let i=0;i<4;i++){
        c.rotate(tau/4);poly([-10,-48*k,0,-43*k,10,-48*k],null,'#ffce5c',3);
      }
    }
    c.scale(k,k);c.rotate(a.angle);
    const hull=[-38,-10,-17,-14,17,-13,31,-9,46,0,31,9,17,13,-17,14,-38,10];
    c.save();c.translate(5,5);poly(hull,'#00152080',ink,2);c.restore();
    poly(hull,ally?'#d4f8f6':'#c4c9bf',ink,2.5);
    poly([-34,-8,18,-10,39,0,18,10,-34,8],ally?'#608d9b':'#807d79');
    box(-35,-9,6,18,trim);poly([27,-8,43,0,27,8,31,0],trim);
    box(-16,-10,22,20,ink);box(-16,-10,19,18,'#94a8ae');box(-14,-7,10,14,'#2e4652');
    box(-4,-12,7,24,'#dde1cb');box(0,-10,4,20,ink);box(-3,-5,7,10,trim);
    if(boss){box(7,-13,3,26,trim);box(-21,-13,3,26,trim)}
    for(const x of boss?[-26,-13,15,26]:[-22,17]){
      c.save();c.translate(x,0);c.rotate(a.gun-a.angle);
      for(const y of [-3,2]){box(2,y-1,19,3,ink);box(3,y-1,16,1.5,'#eef4d8')}
      circle(0,0,7,ink);circle(-1,-1,5.5,'#b2c9ce');box(-3,-4,6,7,'#536a76');c.restore();
    }
    if(a.flash>0)poly(hull,'#fff9bbaa');
    c.restore();
    const y=a.y-36*k,bar=boss?86:62;
    box(a.x-bar/2-2,y-2,bar+4,9,'#021924');box(a.x-bar/2,y,bar*a.hp/a.max,5,trim);
    if(boss||ally)label(boss?'旗舰':'我方',a.x,y-7,Math.max(14,11/scale),boss?'#ffe6c2':'#abffec');
    if(a.hp<a.max*.48)for(let i=0;i<6;i++){
      const v=(t*1.2+i/6)%1;c.globalAlpha=(1-v)*.64;circle(a.x+v*20,a.y-v*40,5+v*10,'#172631');
    }c.globalAlpha=1;
  }
  function shell(r){
    const p=r.t/r.dur,x=r.x+(r.tx-r.x)*p,y=r.y+(r.ty-r.y)*p,alt=sin(p*Math.PI)*55;
    if(!r.ally){
      circle(r.tx,r.ty,r.r,'#ff3e263b','#ff7e5c',2.5);
      circle(r.tx,r.ty,r.r*(1-p),null,'#ffc7a0',2);
      for(let i=0;i<4;i++){
        const dx=cos(i*tau/4),dy=sin(i*tau/4);
        poly([r.tx+dx*9,r.ty+dy*9,r.tx+dx*21,r.ty+dy*21],null,'#ffb08d',3);
      }
    }
    circle(x,y,5,'#00121e77');
    const trail=Math.max(0,p-.09);
    poly([r.x+(r.tx-r.x)*trail,r.y+(r.ty-r.y)*trail-sin(trail*Math.PI)*55,x,y-alt],null,r.ally?'#ffe38caa':'#ff8e6da8',3);
    circle(x,y-alt,7,r.ally?'#ffd65255':'#ff471688');circle(x,y-alt,3.8,'#fff9cd',r.ally?'#ffbe30':'#f44',1.5);
  }
  function effect(e){
    const water=e.type==='splash',large=e.type==='sink',p=e.t/(large?1.24:e.type==='flash'?.22:.52);
    if(p>1)return;
    const r=(large?82:water?40:26)*Math.sqrt(p);
    c.globalAlpha=1-p;circle(e.x,e.y,r,null,water?'#b2f6fa':'#ffb143',3);
    for(let i=0;i<(large?23:10);i++){
      const t=e.seed+i*2.4,d=r*(.4+.6*sin(i*8)**2),x=e.x+cos(t)*d,y=e.y+sin(t)*d-p*14;
      circle(x,y,(large?17:8)*(1-p)+1,water?'#cafbff':p>.55?'#354451':i%2?'#ff7e2c':'#fff7b8');
    }c.globalAlpha=1;
  }
  function draw(s,f){
    c.save();const j=s.shake;
    c.drawImage(sea,0,0,w,h);c.translate(j*sin(s.t*79),j*cos(s.t*63));
    for(let i=0;i<155;i++){
      const x=(i*173.8+s.t*7)%w,y=(i*71.23)%h;
      c.globalAlpha=.36*Math.max(0,sin(s.t*1.6+i));box(x,y,5+(i%10),1.3,'#cafff5');
    }c.globalAlpha=1;
    for(const a of s.foes)ship(a,s.t,a.id===s.aim);
    ship(s.me,s.t,false);
    if(!s.result)for(const r of s.rounds)shell(r);
    for(const e of s.effects)effect(e);
    if(f&&Math.hypot(f.x-f.startX,f.y-f.startY)>10){
      circle(f.startX/scale,f.startY/scale,40/scale,'#001c314d','#e4ffff99',2);
      circle(f.x/scale,f.y/scale,15/scale,'#fff9dcaa');
    }c.restore();
  }
  return {resize,draw,get w(){return w},get h(){return h},get islands(){return islands},get scale(){return scale}};
}
