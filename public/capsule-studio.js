(() => {
  "use strict";
  const tau = Math.PI * 2;
  const clamp = (value,min=0,max=1) => Math.min(max, Math.max(min,value));
  const chrome = [[0,"#435b5b"],[.07,"#ecf0e4"],[.14,"#889795"],[.25,"#fffef0"],[.4,"#cfd5c7"],[.52,"#78877b"],[.55,"#364e46"],[.66,"#c2cec6"],[.82,"#f8f5e5"],[1,"#5f7771"]];
  function gradient(ctx,x,y,x2,y2,stops) {
    const fill=ctx.createLinearGradient(x,y,x2,y2);
    for(const [offset,color] of stops) fill.addColorStop(offset,color);
    return fill;
  }
  function ellipse(ctx,x,y,rx,ry,fill,stroke,width=1) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function box(ctx,x,y,w,h,r,fill,stroke,width=1) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function path(ctx,commands,fill,stroke,width=1) {
    const shape=new Path2D(commands);
    if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(shape);}
  }
  function radial(ctx,x,y,r,colors) {
    const fill=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [offset,color] of colors)fill.addColorStop(offset,color);
    return fill;
  }
  const capsules=[
    [152,119,29,-.34,"coat","#d29256"],[206,110,31,.25,"camera","#e67463"],
    [249,143,28,.35,"bag","#73a08b"],[119,169,29,-.39,"camera","#659c96"],
    [174,163,29,.18,"shirt","#efbe75"],[225,187,29,-.32,"coat","#83909e"],
    [153,210,28,.31,"bag","#e2998a"],[198,220,28,-.15,"camera","#5b9b88"]
  ];
  function buildTumble() {
    const balls=capsules.map(([x,y,r,a],i)=>({x,y,r,a,vx:Math.cos(i*2.6)*2,vy:-2-(i%3)}));
    const frames=[];
    for(let n=0;n<=60;n++){
      frames.push(balls.map(({x,y,a})=>({x,y,a})));
      const drive=Math.sin(Math.PI*n/60);
      for(const b of balls){
        b.vx+=(-(b.y-151)*.005+Math.sin(n*.14)*.33)*drive;
        b.vy+=.32+(b.x-190)*.011*drive;
        b.vx*=.979;b.vy*=.982;b.x+=b.vx;b.y+=b.vy;b.a+=b.vx*.018;
      }
      for(let sweep=0;sweep<3;sweep++){
        for(let i=0;i<balls.length;i++){
          const a=balls[i];
          for(let j=i+1;j<balls.length;j++){
            const b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.1,Math.hypot(dx,dy));
            const overlap=(a.r+b.r)*.93-d;
            if(overlap<=0)continue;
            const nx=dx/d,ny=dy/d,push=overlap*.5;
            a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
            const impact=Math.min(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny)*.71;
            a.vx+=nx*impact;a.vy+=ny*impact;b.vx-=nx*impact;b.vy-=ny*impact;
          }
          const dx=a.x-190,dy=a.y-151,d=Math.max(.1,Math.hypot(dx,dy));
          const overshoot=d-(106-a.r*.93);
          if(overshoot>0){
            const nx=dx/d,ny=dy/d,bounce=Math.max(0,nx*a.vx+ny*a.vy)*1.4;
            a.x-=nx*overshoot;a.y-=ny*overshoot;a.vx-=nx*bounce;a.vy-=ny*bounce;
          }
        }
      }
    }
    return frames;
  }
  const tumble=buildTumble();
  function miniature(c,kind,color) {
    const paint=gradient(c,-17,-12,17,15,[[0,"#fff7dc"],[.25,color],[.76,color],[1,"#655a49"]]);
    if(kind==="camera"){
      box(c,-16,-6,35,21,4,"#42534c");
      box(c,-17,-9,34,22,4,paint,"#4a554b",1.2);
      box(c,-15,-6,30,5,1,"#d9ded2");box(c,-13,-12,8,4,1,"#3a4843");
      box(c,7,-8,6,4,1,"#efebab","#646b5e");box(c,-12,0,3,7,1,"#394b43");
      ellipse(c,-1,4,8,8,"#f1e7c9","#6f776b",1.2);ellipse(c,-1,4,6,6,"#2d4942");
      ellipse(c,-1,4,3.8,3.8,"#172f31");ellipse(c,-2,2,1.8,1.5,"#98bcaf");
      return;
    }
    if(kind==="bag"){
      path(c,"M -8 -4 Q -9 -24 0 -24 Q 8 -24 8 -4",null,"#625b4a",2.2);
      path(c,"M -13 -7 L 13 -7 L 17 13 Q 3 17 -16 14 Z",paint,"#6c6757");
      path(c,"M -10 -5 L -11 11 Q 0 14 12 11 L 11 -4",null,"#fff5ce",.9);
      box(c,-4,-1,8,6,1,"#9e754d","#e6d5a0",.7);
      return;
    }
    path(c,"M -5 -17 Q 0 -13 5 -17 L 12 -14 L 19 0 L 13 4 L 10 -1 L 12 15 Q 0 18 -12 15 L -10 -1 L -14 5 L -20 0 L -13 -13 Z",paint,"#747264",1);
    path(c,"M -11 -11 L -14 -1 L -12 -1 L -8 -8 Z M 8 -9 Q 5 0 7 13 L 11 13 L 9 0 L 11 -3 Z","#5f60422c");
    path(c,"M -8 -11 L -10 12 M 3 -8 L 4 11",null,"#fff7d581",.9);
    path(c,"M -4 -17 L -7 -12 L -2 -7 L 0 -12 L 3 -7 L 7 -12 L 5 -17",kind==="shirt"?"#fbefd0":"#7e8270","#777566",.65);
    path(c,"M 0 -11 L 1 15 M -10 3 L -7 13 M 9 3 L 8 13",null,"#897f6a",.8);
    for(const y of [-5,0,5,10])ellipse(c,1.5,y,.65,.65,"#555947");
  }
  function orb(c,x,y,r,rotation,kind,color) {
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(r/28,r/28);
    ellipse(c,1.6,3,27.8,27.8,"#385b4f4d");
    const shell = c.createRadialGradient(-9,-12,1,2,3,31);
    for (const [stop,paint] of [[0,"#fbfff0f2"],[.55,"#dfe8d5b9"],[.78,"#afc1b499"],[.91,"#778f8578"],[1,"#effce3"]]) shell.addColorStop(stop,paint);
    ellipse(c,0,0,27.3,27.3,shell,"#77958a",1.2);
    ellipse(c,0,0,25.6,25.6,null,"#ffffedc2",1.25);
    miniature(c,kind,color);
    path(c,"M -26 5 Q -4 19 25 8 Q 14 30 -6 26 Q -22 22 -26 5 Z",gradient(c,0,5,0,29,[[0,"#ffffff29"],[.67,color],[1,"#6a867452"]]),"#f7ffea80",.8);
    path(c,"M -26 3 Q -2 18 26 6",null,"#fbfff4b0",1.4);
    path(c,"M -21 -9 Q -18 -19 -9 -22",null,"#ffffffd5",3.1);
    path(c,"M 18 17 Q 23 12 24 8",null,"#faffddab",1.5);c.restore();
  }
  function model(c,state,t,drag=0) {
    const shadow=radial(c,0,0,1,[[0,"#2e504384"],[.48,"#41685454"],[1,"#456b5500"]]);
    c.save();c.translate(210,390);c.scale(140,13);ellipse(c,0,0,1,1,shadow);c.restore();
    // The glass is painted behind and in front of the miniatures.
    ellipse(c,190,151,104,108,gradient(c,88,60,281,230,[[0,"#9dbeb38c"],[.21,"#ffffffb0"],[.48,"#dbefdf64"],[.83,"#8caea18e"],[1,"#eff9e5cc"]]),"#748d86",2.8);
    c.save();c.clip();
    const dome = c.createRadialGradient(164,109,20,183,154,116);
    for(const [stop,paint] of [[0,"#fffef118"],[.66,"#ffe5c612"],[.84,"#74978522"],[.95,"#5b898194"],[1,"#e6f2d29c"]])dome.addColorStop(stop,paint);
    ellipse(c,190,151,103,107,dome);
    capsules.forEach(([x,y,r,a,kind,color],i)=>{
      if(i===7 && (state==="drop"||state==="open"||state==="crack"))return;
      const progress=state==="idle"||state==="peek"?0:state==="turn"?t:1;
      const p=progress*(tumble.length-1),index=Math.floor(p);
      const b=tumble[index][i],next=tumble[Math.min(tumble.length-1,index+1)][i],fraction=p-index;
      let cx=b.x+(next.x-b.x)*fraction,cy=b.y+(next.y-b.y)*fraction;
      if(i===7&&state==="turn"){
        const funnel=clamp((t-.76)/.24);
        cx+=(190-cx)*funnel;cy+=(271-cy)*funnel;
      }
      orb(c,cx,cy,r,b.a+(next.a-b.a)*fraction,kind,color);
    });
    c.restore();
    ellipse(c,190,151,100.7,104.5,null,"#fafdeb9c",2.3);
    path(c,"M 101 128 C 108 96 123 76 150 63 Q 143 72 142 77 Q 119 100 112 134 Q 105 140 101 138 Z",gradient(c,99,70,137,130,[[0,"#fffef4e8"],[.55,"#ffffff8a"],[1,"#fffef323"]]));
    path(c,"M 165 61 Q 196 49 222 64 L 216 68 Q 192 61 164 67 Z","#fffef6aa");
    path(c,"M 270 103 C 287 144 276 196 258 212 L 251 212 Q 274 177 267 122 Z","#e9f8e978");
    path(c,"M 91 151 Q 94 190 115 211",null,"#75948a88",2);
    if(state==="peek"){
      c.save();c.beginPath();c.ellipse(190,151,101,104,0,0,tau);c.clip();
      const x=50+t*295;
      path(c,`M ${x} 43 L ${x+23} 43 L ${x-18} 250 L ${x-47} 250 Z`,
        gradient(c,x-34,150,x+22,160,[[0,"#ffffff00"],[.6,"#fffde92a"],[1,"#ffffff00"]]));
      c.restore();
    }
    path(c,"M 268 94 Q 285 135 273 165",null,"#fffdf39a",2.6);
    path(c,"M 101 173 Q 101 198 123 216",null,"#e9fae29e",2);
    const cap=gradient(c,151,40,230,50,chrome);
    ellipse(c,190,51,40,7,"#55655c");ellipse(c,190,48,39,6,cap,"#75817a");
    ellipse(c,190,45.4,34,4.6,"#f0e9cc","#8a9787",1);
    const metal=gradient(c,92,245,291,247,chrome);
    path(c,"M 110 242 Q 190 250 270 242 L 279 368 Q 281 384 271 387 Q 189 395 105 386 Q 99 384 100 374 Z",
      gradient(c,97,240,286,255,[[0,"#316868"],[.06,"#73a8a0"],[.12,"#c6e5d8"],[.18,"#b9dfd1"],[.3,"#90cfc3"],[.55,"#75c1b5"],[.77,"#5ba899"],[.92,"#458e84"],[.97,"#88b7a8"],[1,"#366c66"]]),"#416e67",1.4);
    path(c,"M 110 239 Q 185 247 270 239 L 271 248 Q 190 256 108 248 Z",metal,"#70877a",.9);
    path(c,"M 102 373 Q 190 383 279 374 L 279 384 Q 193 397 101 387 Z",metal,"#648074",1.2);
    path(c,"M 115 252 Q 110 290 109 365",null,"#e9f7e4a8",2);
    path(c,"M 263 252 L 269 365",null,"#ddedda66",1);
    path(c,"M 132 254 L 144 254 L 120 369 L 109 369 Z","#fffbe315");
    for(const [x,y] of [[118,259],[260,259],[111,365],[267,365]]){
      ellipse(c,x,y,.95,.95,"#658d7f");ellipse(c,x-.2,y-.4,.5,.35,"#edecd3");
    }
    box(c,148,255,84,13,4,"#467870","#cbe9d6",1);
    c.fillStyle="#fff1d7";c.textAlign="center";c.font="bold 8px sans-serif";c.fillText("看 山 照 相 馆",190,264.5);
    ellipse(c,192,306,33,31,"#47776b3e");
    ellipse(c,191,302,29.5,30,"#3c6761");ellipse(c,190,299,29.5,29.5,metal,"#6c8276",1.6);
    ellipse(c,190,299,25.8,25.8,gradient(c,168,278,209,322,chrome),"#f4f0d5",1.1);
    const dial=state==="peek"?Math.sin(t*Math.PI*2)*.055:state==="turn"?t:state==="idle"?0:1;
    c.save();c.translate(190,299);c.rotate(-.62+drag+dial*Math.PI*1.7);
    box(c,-5.7,-23,13,46,4,"#4b625a");box(c,-7,-24,12,46,4,gradient(c,-8,0,7,0,chrome),"#586b5d",1.2);c.restore();
    box(c,151,335,78,36,9,"#57877d","#cee2cc",1.4);
    box(c,154,337,72,31,8,gradient(c,0,337,0,368,[[0,"#233d38"],[.4,"#142e29"],[1,"#52685a"]]),"#344e44");
    path(c,"M 156 365 Q 189 368 224 364",null,"#c3d1b6",2);
    if(state==="drop"||state==="open"||state==="crack"){
      const p=state==="drop"?t:1;
      const travel=1-Math.pow(1-p,2), b=Math.abs(Math.sin(p*Math.PI*2.5))*Math.pow(1-p,1.1);
      const x=190+62*travel, y=352+30*travel-10*b, r=13+12*travel;
      if(state==="crack"){
        for(const dir of [-1,1]){
          c.save();c.translate(x+dir*t*36,y-18*Math.sin(t*Math.PI));c.rotate(dir*t*1.4);
          c.beginPath();c.rect(dir<0?-30:0,-31,30,62);c.clip();orb(c,0,0,r,.17,"camera","#df9071");c.restore();
        }
      } else orb(c,x,y,r,.17+tau*p,"camera","#df9071");
    }
  }
  function element(tag,cls,text) {
    const node=document.createElement(tag);node.className=cls;
    if(text)node.textContent=text;
    return node;
  }
  function scene(host) {
    const frame=element("div","ks-studio-frame"), canvas=element("canvas","ks-studio-canvas");
    canvas.setAttribute("aria-hidden","true");frame.append(canvas);host.append(frame);
    const ctx=canvas.getContext("2d");
    let transform={scale:1,x:0,y:0}, phase="idle", progress=0, drag=0, reposition;
    function render() {
      const width=frame.clientWidth,height=frame.clientHeight;
      if(!width||!height||!ctx)return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
        canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
      const scale=Math.min(width/255,height/393);
      transform={scale,x:width/2-190*scale,y:height/2-215*scale};
      ctx.translate(transform.x,transform.y);ctx.scale(scale,scale);
      model(ctx,phase,progress,drag);reposition?.(transform);
    }
    const resize=typeof ResizeObserver==="function"?new ResizeObserver(render):null;
    resize?.observe(frame);window.addEventListener("resize",render);
    render();
    return {frame,render,state(p,t=0,d=0){phase=p;progress=t;drag=d;render();},
      position(fn){reposition=fn;render();},
      dispose(){resize?.disconnect();window.removeEventListener("resize",render);}};
  }
  function hero(host) {
    if(!host)return;
    host._ksDispose?.();host.replaceChildren();host.classList.add("ks-studio-home");
    const view=scene(host);
    view.frame.append(element("span","ks-start-label","点机身 · 开始扭蛋"));
    let animation=0;
    function peek() {
      if(animation||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
      const start=performance.now();
      function frame(now){
        const t=clamp((now-start)/920);
        view.state("peek",t);
        if(t<1)animation=requestAnimationFrame(frame);
        else{animation=0;view.state("idle");}
      }
      animation=requestAnimationFrame(frame);
    }
    const visible=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){peek();visible.disconnect();}
    },{threshold:.5}):null;
    visible?.observe(host);host.addEventListener("pointerenter",peek);host.addEventListener("focus",peek);
    host._ksDispose=()=>{
      cancelAnimationFrame(animation);visible?.disconnect();host.removeEventListener("pointerenter",peek);
      host.removeEventListener("focus",peek);view.dispose();
    };
    return host._ksDispose;
  }
  function play(host,{onStage=()=>{},onReveal=()=>{},preview={},city=""}={}) {
    host.replaceChildren();
    const wrap=element("div","ks-draw");host.append(wrap);
    const view=scene(wrap), frame=view.frame;
    const sound=element("button","ks-studio-sound"), target=element("button","ks-studio-target");
    const turn=element("button","ks-studio-action","转动旋钮"), open=element("button","ks-studio-open","戳开这颗扭蛋");
    const status=element("p","ks-draw-status","转动机身上的旋钮，也可以点下方按钮。");
    turn.dataset.capsuleTurn="";open.dataset.capsuleOpen="";open.hidden=true;
    status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    [sound,target,turn,open].forEach(b=>{b.type="button";});
    target.tabIndex=-1;target.setAttribute("aria-hidden","true");
    frame.append(target,sound);wrap.append(status,turn,open);
    let phase="idle", animation=0, dead=false, audio, pointer, muted=true;
    try{muted=localStorage.getItem("ks-machine-sound")!=="on";}catch{}
    function updateAudio(){sound.textContent=muted?"音效关":"音效开";sound.setAttribute("aria-label",muted?"打开扭蛋音效":"关闭扭蛋音效");sound.setAttribute("aria-pressed",String(!muted));}
    updateAudio();
    function note(frequency,seconds,delay=0,type="sine",endFreq=frequency) {
      if(muted)return;
      try{
        const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
        audio ||= new A();audio.resume()?.catch(()=>{});
        const oscillator=audio.createOscillator(), gain=audio.createGain(), at=audio.currentTime+delay;
        oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,at);oscillator.frequency.exponentialRampToValueAtTime(endFreq,at+seconds);
        gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.064,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+seconds);
        oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(at);oscillator.stop(at+seconds+.01);
      }catch{}
    }
    sound.onclick=()=>{muted=!muted;try{localStorage.setItem("ks-machine-sound",muted?"off":"on");}catch{}updateAudio();if(muted&&audio)audio.suspend()?.catch(()=>{});else note(520,.06);};
    function animate(stage,duration,complete) {
      phase=stage;
      const start=performance.now();
      if(matchMedia("(prefers-reduced-motion: reduce)").matches) duration=40;
      function tick(now){
        if(dead)return;
        const t=clamp((now-start)/duration);view.state(stage,t);
        if(t<1)animation=requestAnimationFrame(tick);else complete();
      }
      animation=requestAnimationFrame(tick);
    }
    view.position(({x,y,scale})=>{
      const ready=phase==="open", size=Math.max(44,(ready?55:62)*scale);
      target.style.cssText=`width:${size}px;height:${size}px;left:${x+(ready?252:190)*scale-size/2}px;top:${y+(ready?382:299)*scale-size/2}px`;
    });
    function spin(){
      if(phase!=="idle"||dead)return;
      turn.disabled=true;target.hidden=true;status.textContent="旋钮转动，机舱里的灵感滚起来了。";
      onStage("turn");for(let i=0;i<5;i++)note(490+i*38,.035,i*.085,"triangle",110);
      animate("turn",940,()=>{
        onStage("drop");note(230,.12,.1,"sine",72);note(305,.10,.4,"sine",115);
        animate("drop",680,()=>{
          phase="open";view.state("open");target.hidden=false;turn.hidden=true;open.hidden=false;
          status.textContent="蛋落好了，戳一下看看你的拍摄地点。";open.focus({preventScroll:true});
        });
      });
    }
    function crack(){
      if(phase!=="open"||dead)return;
      open.disabled=true;target.hidden=true;onStage("crack");
      note(1250,.045,0,"triangle",130);note(745,.135,.035);note(1000,.19,.115);
      status.textContent="拍立得正在显影。";
      const card=element("figure","ks-scene-card"), title=preview.title||city;
      if(preview.image){const photo=element("img","");photo.src=preview.image;photo.alt=preview.alt||title;card.append(photo);}
      if(title)card.append(element("figcaption","",title));frame.append(card);
      animate("crack",720,()=>{if(!dead){phase="done";onReveal();}});
    }
    target.onpointerdown=e=>{
      if(phase!=="idle")return;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY};target.setPointerCapture?.(e.pointerId);
    };
    target.onpointermove=e=>{
      if(!pointer||e.pointerId!==pointer.id||phase!=="idle")return;
      const amount=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);
      view.state("idle",0,clamp(amount/40)*.9);
      if(amount>28){pointer=null;spin();}
    };
    target.onpointerup=()=>{pointer=null;if(phase==="idle")spin();};
    target.onpointercancel=()=>{pointer=null;if(phase==="idle")view.state("idle");};
    target.onclick=()=>{if(phase==="open")crack();else spin();};turn.onclick=spin;open.onclick=crack;
    return ()=>{dead=true;cancelAnimationFrame(animation);view.dispose();if(audio&&audio.state!=="closed")audio.close().catch(()=>{});};
  }
  let stopPostcardUpgrade;
  function cityPortrait(city, spots) {
    const card=document.getElementById("cityPostcard");
    if(!card)return;
    const featured={广州:"huacheng",深圳:"talent",上海:"bund",北京:"tiantan"};
    const spot=spots.find(item=>item.id===featured[city])||spots[0];
    if(!spot||card.dataset.rendered===spot.id)return;
    stopPostcardUpgrade?.();
    card.dataset.rendered=spot.id;
    let image=document.getElementById("cityPostcardImage");
    const source=document.getElementById("cityPostcardSource");
    const license=document.getElementById("cityPostcardLicense");
    if(image.dataset.spot!==spot.id||!image.getAttribute("src")){
      const preview=new Image();
      preview.id=image.id;
      preview.dataset.spot=spot.id;
      preview.src=window.POSTCARD_PREVIEWS?.[spot.id] || `assets/home-thumbs/${spot.id}.webp`;
      image.replaceWith(preview);
      image=preview;
    }
    image.alt=city+" · "+spot.name+"地标实景";
    card.dataset.spot=spot.id;
    card.setAttribute("aria-label","查看"+spot.name+"机位");
    document.getElementById("cityPostcardName").textContent=spot.name;
    source.textContent="摄影 "+spot.credit;source.href=spot.source;
    license.textContent=spot.license;license.href=spot.licenseUrl;
    card.classList.remove("ks-change");
    void card.offsetWidth;
    card.classList.add("ks-change");
    // Keep the landmark visible as the larger version loads. Late replies from a
    // previous city must never overwrite the user's current postcard.
    const sharp=new Image();
    const timer=setTimeout(()=>stop(),6500);
    function stop(){
      clearTimeout(timer);
      sharp.onload=sharp.onerror=null;
      sharp.removeAttribute("src");
    }
    stopPostcardUpgrade=stop;
    sharp.decoding="async";
    sharp.fetchPriority="low";
    sharp.onload=()=>{
      clearTimeout(timer);
      if(!image.isConnected||card.dataset.spot!==spot.id)return;
      sharp.id=image.id;
      sharp.dataset.spot=spot.id;
      sharp.alt=image.alt;
      image.replaceWith(sharp);
      stopPostcardUpgrade=undefined;
    };
    sharp.onerror=stop;
    sharp.src=`assets/home-thumbs/${spot.id}.webp`;
  }
  window.CapsuleStudio={hero,play,cityPortrait};
})();
