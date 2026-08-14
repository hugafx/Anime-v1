const $=id=>document.getElementById(id);
const canvas=$("stage"),ctx=canvas.getContext("2d");
const state={bg:"#9bdcff",duration:10,caption:"",scale:1,x:0,y:0,char:null,audioUrl:null,mouthKeys:[],playing:false,t0:0,elapsed:0};
let audioCtx, analyser, source, mediaRecorder, chunks=[], recordedBlob=null, installPrompt=null;

window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").classList.remove("hidden")});
$("installBtn").onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null;$("installBtn").classList.add("hidden")}};

function toast(t){$("toast").textContent=t;$("toast").style.display="block";setTimeout(()=>$("toast").style.display="none",1800)}
function draw(t=0){
  ctx.fillStyle=state.bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  // simple ground
  ctx.fillStyle="#ffffff55";ctx.fillRect(0,canvas.height*.78,canvas.width,canvas.height*.22);
  if(state.char){
    const im=state.char, base=Math.min(canvas.width/im.width, canvas.height/im.height)*.72*state.scale;
    const w=im.width*base,h=im.height*base;
    ctx.drawImage(im,canvas.width/2-w/2+state.x,canvas.height*.72-h+state.y,w,h);
    // generic mouth overlay for transparent/cartoon character images
    const open=mouthAt(t);
    const mx=canvas.width/2+state.x, my=canvas.height*.72-h*.34+state.y;
    ctx.fillStyle="#111827";
    ctx.beginPath();ctx.ellipse(mx,my,22,5+open*16,0,0,Math.PI*2);ctx.fill();
    if(open>.65){ctx.fillStyle="#fff";ctx.fillRect(mx-13,my-3,26,5)}
  }else{
    const bob=Math.sin(t*4)*4;
    ctx.fillStyle="#f6c7a7";ctx.beginPath();ctx.arc(canvas.width/2,canvas.height*.38+bob,120,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#20263a";ctx.beginPath();ctx.arc(canvas.width/2,canvas.height*.30+bob,125,Math.PI,2*Math.PI);ctx.fill();
    ctx.fillStyle="#111827";ctx.beginPath();ctx.arc(canvas.width/2-42,canvas.height*.38+bob,7,0,Math.PI*2);ctx.arc(canvas.width/2+42,canvas.height*.38+bob,7,0,Math.PI*2);ctx.fill();
    const open=mouthAt(t);ctx.beginPath();ctx.ellipse(canvas.width/2,canvas.height*.47+bob,30,6+open*18,0,0,Math.PI*2);ctx.fill();
  }
  if(state.caption){ctx.fillStyle="#000b";ctx.fillRect(35,canvas.height-125,canvas.width-70,70);ctx.fillStyle="#fff";ctx.font="bold 28px system-ui";ctx.textAlign="center";ctx.fillText(state.caption,canvas.width/2,canvas.height-82)}
}
function mouthAt(t){
  if(!state.mouthKeys.length)return .08;
  let k=state.mouthKeys.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a,state.mouthKeys[0]);
  return k.v;
}
function renderTimeline(){
  const tl=$("timeline");tl.innerHTML="";
  const n=Math.max(1,Math.ceil(state.duration));
  for(let i=0;i<n;i++){const d=document.createElement("div");d.className="tick";d.textContent=i+"s";d.onclick=()=>{state.elapsed=i;draw(i)};tl.appendChild(d)}
}
function animate(now){
  if(!state.playing)return;
  const t=(now-state.t0)/1000;state.elapsed=t;
  if(t>=state.duration){state.playing=false;$("playBtn").textContent="▶ Play";return}
  const a=$("audio");if(a.src && Math.abs(a.currentTime-t)>.3)a.currentTime=t;
  draw(t);requestAnimationFrame(animate);
}
$("playBtn").onclick=()=>{state.playing=!state.playing;if(state.playing){state.t0=performance.now()-state.elapsed*1000;const a=$("audio");if(a.src)a.play().catch(()=>{});$("playBtn").textContent="❚❚ Pause";requestAnimationFrame(animate)}else{$("playBtn").textContent="▶ Play";$("audio").pause()}};
$("stopBtn").onclick=()=>{state.playing=false;state.elapsed=0;$("playBtn").textContent="▶ Play";$("audio").pause();$("audio").currentTime=0;draw(0)};
$("charInput").onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{state.char=im;draw(state.elapsed)};im.src=URL.createObjectURL(f)};
$("clearChar").onclick=()=>{state.char=null;draw()};
$("scale").oninput=e=>{state.scale=+e.target.value;draw(state.elapsed)};
$("posX").oninput=e=>{state.x=+e.target.value;draw(state.elapsed)};
$("posY").oninput=e=>{state.y=+e.target.value;draw(state.elapsed)};
$("bgColor").oninput=e=>{state.bg=e.target.value;draw(state.elapsed)};
$("duration").oninput=e=>{state.duration=Math.max(1,+e.target.value||10);renderTimeline()};
$("caption").oninput=e=>{state.caption=e.target.value;draw(state.elapsed)};

$("audioInput").onchange=e=>{const f=e.target.files[0];if(!f)return;state.audioUrl=URL.createObjectURL(f);$("audio").src=state.audioUrl;$("lipStatus").textContent="Voice loaded. Tap Auto Lip Sync.";};
$("micBtn").onclick=async()=>{
  if(mediaRecorder?.state==="recording"){mediaRecorder.stop();$("micBtn").textContent="🎙 Record voice";return}
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  chunks=[];mediaRecorder=new MediaRecorder(stream);mediaRecorder.ondataavailable=e=>chunks.push(e.data);
  mediaRecorder.onstop=()=>{recordedBlob=new Blob(chunks,{type:"audio/webm"});state.audioUrl=URL.createObjectURL(recordedBlob);$("audio").src=state.audioUrl;stream.getTracks().forEach(t=>t.stop());$("lipStatus").textContent="Voice recorded. Tap Auto Lip Sync."};
  mediaRecorder.start();$("micBtn").textContent="■ Stop recording";
};

async function autoLipSync(){
  const a=$("audio");if(!a.src){toast("Add or record a voice first");return}
  $("lipStatus").textContent="Analyzing speech energy…";
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
  if(source)try{source.disconnect()}catch{}
  source=audioCtx.createMediaElementSource(a);analyser=audioCtx.createAnalyser();analyser.fftSize=1024;source.connect(analyser);analyser.connect(audioCtx.destination);
  const data=new Uint8Array(analyser.fftSize), keys=[];
  const dur=isFinite(a.duration)&&a.duration>0?a.duration:state.duration;state.duration=Math.min(120,Math.max(1,dur));$("duration").value=state.duration.toFixed(1);
  // Sample the waveform in real time. This creates a practical automatic mouth-open
  // track without sending the user's voice to a server.
  await new Promise(resolve=>{
    let start=performance.now(), last=-1;
    function sample(){
      const now=performance.now(),t=(now-start)/1000;
      analyser.getByteTimeDomainData(data);let sum=0;
      for(let i=0;i<data.length;i++){const v=(data[i]-128)/128;sum+=v*v}
      const rms=Math.sqrt(sum/data.length), v=Math.max(0,Math.min(1,(rms-.015)*16));
      if(t-last>.09){keys.push({t,v});last=t}
      if(t<Math.min(dur,8) && !a.paused){requestAnimationFrame(sample)}else resolve();
    }
    a.currentTime=0;a.play().then(()=>requestAnimationFrame(sample)).catch(()=>resolve());
  });
  // Continue sampling for longer audio using coarse energy windows during playback.
  if(dur>8){
    keys.length=0; a.currentTime=0;
    await new Promise(resolve=>{
      let start=performance.now();
      function sample(){const t=(performance.now()-start)/1000;if(t>=dur){resolve();return}
        analyser.getByteTimeDomainData(data);let sum=0;for(let i=0;i<data.length;i++){let v=(data[i]-128)/128;sum+=v*v}
        keys.push({t,v:Math.max(0,Math.min(1,(Math.sqrt(sum/data.length)-.015)*16))});
        setTimeout(sample,90)}
      a.play().then(sample).catch(resolve);
    });
  }
  a.pause();a.currentTime=0;
  state.mouthKeys=keys;renderTimeline();draw(0);$("lipStatus").textContent=`Auto lip sync created ${keys.length} mouth keys.`;
}
$("lipBtn").onclick=autoLipSync;
$("addMouth").onclick=()=>{state.mouthKeys.push({t:state.elapsed,v:.8});state.mouthKeys.sort((a,b)=>a.t-b.t);renderTimeline();draw(state.elapsed)};
$("clearMouth").onclick=()=>{state.mouthKeys=[];renderTimeline();draw()};
$("saveBtn").onclick=()=>{
  const out={bg:state.bg,duration:state.duration,caption:state.caption,scale:state.scale,x:state.x,y:state.y,mouthKeys:state.mouthKeys};
  const blob=new Blob([JSON.stringify(out,null,2)],{type:"application/json"});download(blob,"animato-project.json");
};
$("projectInput").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{Object.assign(state,JSON.parse(r.result));$("bgColor").value=state.bg;$("duration").value=state.duration;$("caption").value=state.caption;$("scale").value=state.scale;$("posX").value=state.x;$("posY").value=state.y;renderTimeline();draw()};r.readAsText(f)};
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}

$("recordBtn").onclick=async()=>{
  const stream=canvas.captureStream(30), audio=$("audio");
  if(!audio.src){toast("Add/record voice first");return}
  try{
    const ac=new AudioContext(), dest=ac.createMediaStreamDestination(), src=ac.createMediaElementSource(audio);src.connect(dest);src.connect(ac.destination);
    const combined=new MediaStream([...stream.getVideoTracks(),...dest.stream.getAudioTracks()]);
    const rec=new MediaRecorder(combined,{mimeType:"video/webm"});
    const parts=[];rec.ondataavailable=e=>parts.push(e.data);rec.onstop=()=>download(new Blob(parts,{type:"video/webm"}),"animato-animation.webm");
    rec.start();state.elapsed=0;state.playing=true;state.t0=performance.now();audio.currentTime=0;audio.play().catch(()=>{});$("playBtn").textContent="❚❚ Pause";requestAnimationFrame(animate);
    setTimeout(()=>{rec.stop();state.playing=false;audio.pause()},state.duration*1000+300);
    toast("Recording animation…");
  }catch(e){toast("Video recording is not supported in this browser")}
};
$("exportBtn").onclick=()=>toast("Use ● Record to export a WebM video on supported phones.");
renderTimeline();draw();
