import { useEffect, useRef } from "react";

const tau = 2 * Math.PI;
const unit = p => p.map(v => v / Math.hypot(...p));
const sum = (a,b) => a.map((v,i) => v+b[i]);
const mix = (a,b,t) => unit(a.map((v,i) => v*(1-t)+b[i]*t));

// Cut each edge of an icosahedron at one third, then curve the seams
// onto a sphere. The original vertices become the twelve dark panels.
function buildPanels() {
  const phi = (1+Math.sqrt(5))/2;
  const vertices = [];
  for (const a of [-1,1]) for (const b of [-phi,phi])
    vertices.push([0,a,b],[a,b,0],[b,0,a]);
  const adjacent = (a,b) => Math.abs(Math.hypot(...a.map((v,i)=>v-b[i]))-2)<0.001;
  const panels = [];
  for (const a of vertices) {
    const around = vertices.filter(b=>adjacent(a,b));
    const ring = [around[0]];
    while (ring.length<5)
      ring.push(around.find(b=>!ring.includes(b) && adjacent(b,ring.at(-1))));
    panels.push(ring.map(b=>mix(a,b,1/3)));
    ring.forEach((b,i)=>{
      const c=ring[(i+1)%5];
      if(vertices.indexOf(a)<Math.min(vertices.indexOf(b),vertices.indexOf(c)))
        panels.push([mix(a,b,1/3),mix(b,a,1/3),mix(b,c,1/3),
          mix(c,b,1/3),mix(c,a,1/3),mix(a,c,1/3)]);
    });
  }
  return panels.map((points,index)=>({
    dark:points.length===5, accent:index%4===0,
    center:unit(points.reduce(sum)),
    edge:points.flatMap((a,i)=>Array.from({length:7},(_,j)=>
      mix(a,points[(i+1)%points.length],j/7))),
  }));
}
const panels=buildPanels();

function paint(ctx,time) {
  ctx.clearRect(0,0,800,520);
  ctx.save();
  ctx.translate(404+13*Math.sin(time*1.2),250-16*Math.sin(time*1.65));
  ctx.rotate(-0.32);
  for(let i=0;i<48;i++){
    const x=((i*157+time*(95+i%5*28))%980)-520;
    const y=(i*83)%460-230;
    ctx.fillStyle=i%4?"#ceff912f":"#e3ffab99";
    ctx.fillRect(x,y,3+i%6*5,i%3+0.7);
  }
  function orbit(front){
    for(let i=0;i<3;i++){
      ctx.beginPath();
      ctx.ellipse(0,0,335+i*19,88+i*7,0,front?0:Math.PI,front?Math.PI:tau);
      ctx.strokeStyle=["#d5ff91","#b6ff6855","#adff652b"][i];
      ctx.lineWidth=i===0?2.5:1;
      ctx.stroke();
    }
    const angle=(time*2.3)%tau;
    if((angle<Math.PI)===front){
      ctx.save();
      ctx.shadowColor="#d1ff77";
      ctx.shadowBlur=18;
      ctx.fillStyle="#f5ffd9";
      ctx.beginPath();
      ctx.arc(335*Math.cos(angle),88*Math.sin(angle),6,0,tau);
      ctx.fill();
      ctx.restore();
    }
  }
  orbit(false);
  ctx.save();
  const radius=169;
  ctx.scale(radius,radius);
  ctx.beginPath();
  ctx.arc(0,0,1,0,tau);
  ctx.fillStyle="#e5efdc";
  ctx.fill();
  ctx.clip();
  const angle=time*.9+.65, c=Math.cos(angle), s=Math.sin(angle);
  const project=([x,y,z])=>{
    const depth=z*c-x*s;
    return [x*c+z*s,y*.96-depth*.28,y*.28+depth*.96];
  };
  // Clamp the far side of each visible panel to the silhouette.
  for(const panel of panels){
    const center=project(panel.center);
    const edge=panel.edge.map(project);
    if(center[2]<0 && edge.every(p=>p[2]<=0))continue;
    ctx.beginPath();
    for(const [x,y,z] of edge){
      const r=z<0?Math.hypot(x,y):1;
      ctx.lineTo(x/r,y/r);
    }
    ctx.closePath();
    ctx.fillStyle=panel.dark?"#102322":panel.accent?"#b7ff4e":"#f3f7e8";
    ctx.fill();
    ctx.strokeStyle="#10221fa6";
    ctx.lineJoin="round";
    ctx.lineWidth=.012;
    ctx.stroke();
    if(panel.dark && center[2]>.45){
      ctx.beginPath();
      for(const point of panel.edge){
        const [x,y]=project(mix(panel.center,point,.83));
        ctx.lineTo(x,y);
      }
      ctx.closePath();
      ctx.strokeStyle="#aaff643d";
      ctx.lineWidth=.009;
      ctx.stroke();
    }
  }
  const shade=ctx.createRadialGradient(-.43,-.48,.01,-.22,-.25,1.28);
  for(const [stop,color] of [[0,"#ffffff70"],[.38,"#ffffff00"],[.65,"#002e2922"],[.9,"#001812be"],[1,"#3e723f"]])
    shade.addColorStop(stop,color);
  ctx.fillStyle=shade;
  ctx.fillRect(-1,-1,2,2);
  const rim=ctx.createRadialGradient(0,0,.91,0,0,1);
  rim.addColorStop(0,"#cbff6900");
  rim.addColorStop(1,"#d5ff8fa8");
  ctx.fillStyle=rim;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  orbit(true);
  ctx.restore();
}

export default function MatchBall({paused}) {
  const canvas=useRef(null);
  const elapsed=useRef(0);
  useEffect(()=>{
    const el=canvas.current;
    const ctx=el.getContext("2d");
    if(!ctx)return;
    ctx.setTransform(1.5,0,0,1.5,0,0);
    let frame, previous;
    function draw(now){
      if(previous) elapsed.current+=Math.min(now-previous,64)/1000;
      previous=now;
      paint(ctx,elapsed.current);
      if(!paused) frame=requestAnimationFrame(draw);
    }
    draw(performance.now());
    return ()=>cancelAnimationFrame(frame);
  },[paused]);
  return <canvas ref={canvas} className="matchBall" width="1200" height="780"/>;
}
