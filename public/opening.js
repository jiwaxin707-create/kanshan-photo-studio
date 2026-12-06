(function(){
  'use strict';
  var BASE='assets/studio-film/';
  const target=new URL('./studio.html',location.href); target.search=location.search; target.hash=location.hash; if(location.hash && location.hash!=='#home'){location.replace(target);return;}
  var VIDEO=BASE+'scene-full.mp4';
  var POSTER=BASE+'poster1.jpg';

  var stage=document.getElementById('stage');
  var loader=document.getElementById('loader'), lbar=document.getElementById('lbarFill');
  var finale=document.getElementById('finale');
  var fill=document.getElementById('fill'), metaLeft=document.getElementById('metaLeft');
  var soundBtn=document.getElementById('soundBtn');
  var skipBtn=document.getElementById('skipBtn'), enterBtn=document.getElementById('enterBtn');

  var film, video, raf=null, phase='loading', muted=false, started=false, finished=false;

  /* ---------- 构建单一连续影片 ---------- */
  function buildFilm(){
    film=document.createElement('div'); film.className='film';
    var img=document.createElement('img'); img.className='poster'; img.src=POSTER; img.alt='';
    video=document.createElement('video');
    video.muted=true; video.loop=false; video.playsInline=true;
    video.setAttribute('playsinline',''); video.setAttribute('muted','');
    video.preload='auto'; video.poster=POSTER; video.src=VIDEO;
    video.addEventListener('canplay',function(){ video.classList.add('ready'); });
    var shade=document.createElement('div'); shade.className='shade';
    film.appendChild(img); film.appendChild(video); film.appendChild(shade);
    stage.insertBefore(film, stage.firstChild);
  }

  /* ---------- 音乐引擎：Web Audio 合成治愈八音盒（零外部依赖） ---------- */
  var audioCtx=null, musicBus=null, musicTimer=null, step=0, audioOn=false;
  function initAudio(){
    if(audioCtx) return;
    try{
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      audioCtx=new AC();
      musicBus=audioCtx.createGain(); musicBus.gain.value=0; musicBus.connect(audioCtx.destination);
    }catch(e){ audioCtx=null; }
  }
  function tone(freq,t,dur,vol,type){
    if(!audioCtx) return;
    var o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t+dur+0.05);
    var o2=audioCtx.createOscillator(), g2=audioCtx.createGain();
    o2.type='sine'; o2.frequency.setValueAtTime(freq*2,t);
    g2.gain.setValueAtTime(0.0001,t);
    g2.gain.exponentialRampToValueAtTime(vol*0.28,t+0.015);
    g2.gain.exponentialRampToValueAtTime(0.0001,t+dur*0.6);
    o2.connect(g2); g2.connect(musicBus); o2.start(t); o2.stop(t+dur);
  }
  var MELODY=[523.25,659.25,783.99,880.00,783.99,659.25,587.33,523.25,
              659.25,783.99,1046.5,880.00,783.99,659.25,587.33,493.88];
  var BASS=[130.81,174.61,196.00,146.83];
  function scheduleMusic(){
    if(!audioCtx||!audioOn) return;
    var t=audioCtx.currentTime+0.05;
    var n=MELODY[step%MELODY.length];
    tone(n,t,1.1,0.16,'sine');
    if(step%4===0) tone(BASS[Math.floor(step/4)%BASS.length],t,2.2,0.09,'triangle');
    if(step%8===6) tone(n*1.5,t+0.16,0.8,0.05,'sine');
    step++;
  }
  function startMusic(){
    initAudio(); if(!audioCtx) return;
    if(audioCtx.state==='suspended') audioCtx.resume();
    audioOn=true; musicBus.gain.cancelScheduledValues(audioCtx.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value,audioCtx.currentTime);
    musicBus.gain.linearRampToValueAtTime(0.55,audioCtx.currentTime+1.2);
    if(!musicTimer){ scheduleMusic(); musicTimer=setInterval(scheduleMusic,430); }
  }
  function stopMusic(){
    audioOn=false;
    if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
    if(audioCtx&&musicBus){ musicBus.gain.cancelScheduledValues(audioCtx.currentTime); musicBus.gain.linearRampToValueAtTime(0,audioCtx.currentTime+0.4); }
  }

  /* ---------- 进度：逐帧跟随视频，平滑连续 ---------- */
  function tick(){
    if(finished) return;
    if(video && isFinite(video.duration) && video.duration>0){
      var pct=Math.min(100, video.currentTime/video.duration*100);
      fill.style.width=pct+'%';
      metaLeft.textContent='LOADING · '+Math.round(pct)+'%';
    }
    raf=requestAnimationFrame(tick);
  }

  function finish(){
    if(finished)return;
    finished=true;
    video.pause(); cancelAnimationFrame(raf);
    loader.hidden=true; loader.style.display='none';
    fill.style.width='100%'; metaLeft.textContent='COMPLETE · 100%';
    skipBtn.hidden=true; finale.inert=false; finale.classList.add('show');
  }
  enterBtn.href=target.href;
  skipBtn.addEventListener('click',()=>{finish();enterBtn.focus()});
  soundBtn.addEventListener('click',()=>{
    if(audioOn)stopMusic(); else startMusic();
    soundBtn.classList.toggle('off',!audioOn);
    soundBtn.setAttribute('aria-pressed',String(audioOn));
    soundBtn.setAttribute('aria-label',audioOn?'关闭开场音乐':'播放开场音乐');
  });
  window.addEventListener('pagehide',stopMusic);
  buildFilm(); film.classList.add('on'); loader.classList.add('gone');
  setTimeout(()=>loader.style.display='none',600);
  video.addEventListener('ended',finish);video.addEventListener('error',finish);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData){finish();return;}
  video.play().then(()=>{if(!finished)tick()}).catch(finish);
  setTimeout(()=>{if(video.currentTime===0)finish()},3500);
})();