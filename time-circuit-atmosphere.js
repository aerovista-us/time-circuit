(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TimeCircuitAtmosphere=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const modes=['auto','eco','cinema'];
 const budgets=Object.freeze({
  eco:Object.freeze({width:768,height:432,ratio:1,particles:42,rings:8,interval:66}),
  balanced:Object.freeze({width:1280,height:720,ratio:1.5,particles:85,rings:14,interval:32}),
  cinema:Object.freeze({width:1920,height:1080,ratio:1.5,particles:144,rings:20,interval:24})
 });
 function profile(mode,width,reduced=false){
  if(reduced||mode==='eco')return budgets.eco;
  if(mode==='cinema'||mode==='auto'&&width>=1400)return budgets.cinema;
  return width<=500?budgets.eco:budgets.balanced;
 }
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function project(angle,z,w,h,t=0){
  z=clamp(z,.065,1);const scale=.10/z;
  return [w*.5+Math.cos(angle+t)*w*.68*scale,h*.48+Math.sin(angle+t)*h*.85*scale];
 }
 function tunnel(ctx,w,h,t,energy,progress,phase,budget,stars){
  const speed=phase==='breach'?.58:.14,turn=Math.sin(t*.4)*.14;
  const cx=w*.5,cy=h*.48;
  // Perspective division produces rapidly expanding near-field objects.
  for(let i=0;i<budget.particles;i++){
   const s=stars[i],z=1-((s.depth+t*speed*(.75+s.speed))%1);
   const a=s.angle,head=project(a,z,w,h,turn),tail=project(a,Math.min(1,z+.06+energy*.075),w,h,turn);
   ctx.globalAlpha=(1-z)*.72+.1;ctx.strokeStyle=i%4===0?'#f8a9e2':'#91e9ff';ctx.lineWidth=clamp(.6/z,.7,3);
   ctx.beginPath();ctx.moveTo(...tail);ctx.lineTo(...head);ctx.stroke();
  }
  for(let i=0;i<budget.rings;i++){
   const z=Math.max(.065,1-((i/budget.rings+t*speed*.65)%1)),r=Math.min(w,h)*.095/z;
   ctx.strokeStyle=i%2?'#b98af2':'#80dff7';ctx.globalAlpha=.17+(1-z)*.40;ctx.lineWidth=clamp(.6/z,1,3);
   ctx.beginPath();ctx.ellipse(cx,cy,r*1.5,r,turn,0,Math.PI*2);ctx.stroke();
   if(i%3===0&&z>.14){ctx.globalAlpha=.22;for(let j=0;j<8;j++){const a=j*Math.PI/4;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*1.5,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*r*1.65,cy+Math.sin(a)*r*1.1);ctx.stroke();}}
  }
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(w,h)*.3);
  glow.addColorStop(0,'#d5f8ff');glow.addColorStop(.12,'#82d7fa70');glow.addColorStop(1,'#0a153000');
  ctx.globalAlpha=.35+progress*.34;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
 }
 function atmosphere(ctx,id,w,h,t,energy,stars,budget){
  const detail=Math.min(budget.particles,72),x=w/2,y=h*.45;
  ctx.lineWidth=Math.max(1,w/1100);
  if(id==='1985'){
   // Near-field lane lights move towards the viewer along the road.
   for(let i=0;i<18;i++){const z=((i/18+t*.16)%1),p=z*z;ctx.globalAlpha=.14+p*.44;ctx.strokeStyle=i%2?'#f6a1dd':'#ffc99e';const offset=w*(.025+p*.32),yy=h*(.58+p*.42);ctx.beginPath();ctx.moveTo(x-offset,yy);ctx.lineTo(x-offset-w*.018*p,yy+h*.04*p);ctx.moveTo(x+offset,yy);ctx.lineTo(x+offset+w*.018*p,yy+h*.04*p);ctx.stroke();}
  }else if(id==='1955'){
   for(let i=0;i<detail/2;i++){const s=stars[i],p=(s.depth+t*.055)%1;ctx.globalAlpha=(.08+energy*.17)*(1-p);ctx.fillStyle='#f9cd8f';ctx.beginPath();ctx.arc(w*(.12+(i%2)*.76)+Math.sin(s.angle+t*.35)*w*.04,h*(.77-p*.7),1.2+p*2,0,Math.PI*2);ctx.fill();}
   ctx.strokeStyle='#ffd291';ctx.globalAlpha=.28+energy*.24;ctx.beginPath();ctx.moveTo(w*.23,h*.36);ctx.lineTo(w*(.25+energy*.32),h*.36);ctx.stroke();
  }else if(id==='2015'){
   for(let i=0;i<12;i++){const p=(stars[i].depth+t*(.025+i%3*.012))%1,yy=h*(.15+(i%5)*.1),xx=p*w;ctx.globalAlpha=.20+energy*.23;ctx.strokeStyle='#9ff8ff';ctx.beginPath();ctx.moveTo(xx-w*.05,yy);ctx.lineTo(xx,yy);ctx.lineTo(xx+w*.015,yy-h*.009);ctx.stroke();}
  }else if(id==='3026'){
   for(let i=0;i<3;i++){ctx.globalAlpha=.18+energy*.17;ctx.strokeStyle='#d2baff';ctx.beginPath();ctx.ellipse(x,y,w*(.18+i*.07),h*(.07+i*.025),-.35+i*.35,0,Math.PI*2);ctx.stroke();const a=t*(.10+i*.03)+i*2;ctx.beginPath();ctx.arc(x+Math.cos(a)*w*(.18+i*.07),y+Math.sin(a)*h*(.07+i*.025),2.2,0,Math.PI*2);ctx.fillStyle='#d2baff';ctx.fill();}
  }else if(id==='lost'){
   for(let i=0;i<9;i++){const s=stars[i],xx=w*(.08+s.depth*.84),yy=h*(.2+(i%4)*.19);ctx.globalAlpha=.08+energy*.15;ctx.strokeStyle='#b6f0d9';ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+w*.025*Math.sin(t*.35+i),yy+h*.08);ctx.lineTo(xx-w*.015,yy+h*.15);ctx.stroke();}
   ctx.globalAlpha=.09;ctx.fillStyle='#b6f0d9';ctx.fillRect(0,h*((t*.075)%1),w,1);
  }
  ctx.globalAlpha=1;
 }
 return {modes,profile,project,tunnel,atmosphere};
});
