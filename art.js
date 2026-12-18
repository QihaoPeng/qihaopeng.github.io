/* Original illustrations. These are schematic, not plots of measured data. */
(function(){
const PI=Math.PI,T=PI*2;
function pen(cv,w,h){
 let s=24;
 const rand=()=>((s=(1664525*s+1013904223)>>>0)/4294967296);
 function norm(){return Math.sqrt(-2*Math.log(rand()||.0001))*Math.sin(T*rand())}
 const k=2;
 cv.width=w*k;cv.height=h*k;
 const c=cv.getContext('2d');c.scale(k,k);
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,T);c.fill()}
 function stroke(points,color,width=1,dash=[]){
  c.beginPath();c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])
 }
 function cloud(x,y,r,rgb,max){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba('+rgb+','+max+')');g.addColorStop(1,'rgba('+rgb+',0)');dot(x,y,r,g)
 }
 function orb(x,y,r,rgb){
  cloud(x,y,r*3.9,rgb,.46);
  let g=c.createRadialGradient(x-r*.27,y-r*.42,0,x,y,r);
  g.addColorStop(0,'white');g.addColorStop(.3,'rgba('+rgb+',.66)');g.addColorStop(.92,'rgb('+rgb+')');g.addColorStop(1,'rgba('+rgb+',.85)');dot(x,y,r,g)
 }
 function axis(x,y,a,b,theta,t){
  const u=a*Math.cos(t),v=b*Math.sin(t);
  return [x+u*Math.cos(theta)-v*Math.sin(theta),y+u*Math.sin(theta)+v*Math.cos(theta)]
 }
 return {c,rand,norm,dot,stroke,cloud,orb,axis}
}
window.drawQuantum=function(cv){
 const w=795,h=536,{c,rand,norm,dot,stroke,cloud,orb,axis}=pen(cv,w,h),X=385,Y=257;
 const blue='24,80,206',indigo='51,67,188',sea='13,159,177';
 cloud(X+60,Y,257,'74,159,255',.1);cloud(X-52,Y+12,230,'75,103,230',.09)
 for(let x=56;x<w;x+=18)for(let y=18;y<h;y+=18){
   const a=Math.max(0,1-Math.hypot((x-X)/400,(y-Y)/258));
   dot(x,y,.82,'rgba(26,88,175,'+.32*a+')')
 }
 const rings=[[189,189,0],[227,227,0],[260,260,0]];
 for(const [i,[a,b,r]]of rings.entries()){
  stroke(Array.from({length:401},(_,j)=>axis(X,Y,a,b,r,T*j/400)),i===0?'#ccd9f1':'#b4ccee',.68,i===1?[3,6]:[1,4]);
 }
 for(let j=0;j<60;j++){
  const [x,y]=axis(X,Y,227,227,0,j*T/60);
  const [xx,yy]=axis(X,Y,(j%5?230:235),(j%5?230:235),0,j*T/60);
  stroke([[x,y],[xx,yy]],'#a2bfea',.8)
 }
 for(let [x,y] of [[124,113],[677,350],[547,67],[250,450],[80,341],[626,156]]){
  stroke([[x-4,y],[x+4,y]],'#83a7dc',1);stroke([[x,y-4],[x,y+4]],'#83a7dc',1)
 }
 // Wavefronts travel through an atomic ensemble.
 for(let j=0;j<41;j++){
  const u=j/40,pts=[];
  for(let x=0;x<=w;x+=1.7){
   const t=(x-X)/115;
   const phase=2.01*t+.9*Math.sin(t*1.56)+u*1.48-.82;
   const y=Y+Math.sin(phase)*(67+u*32)*(1-Math.exp(-t*t*1.4)) + (u-.5)*76*Math.sin(t*1.65+.1) + 8*Math.sin(3*t);
   pts.push([x,y])
  }
  const grad=c.createLinearGradient(0,0,w,0)
  for(const [p,rgb,alpha]of [[0,blue,0],[.15,blue,.28],[.35,indigo,.49],[.5,blue,.8],[.66,blue,.53],[.85,sea,.49],[1,sea,0]])
   grad.addColorStop(p,'rgba('+rgb+','+alpha+')')
  stroke(pts,grad,j%8===0?1.24:.65)
 }
 // Blue and cyan probability clouds together with narrow orbital traces.
 for(let i=0;i<12400;i++){
  const t=T*rand(),rad=22+Math.abs(norm())*81;
  const [x,y]=axis(X,Y,rad,rad*(.73+.19*rand()),-.52,t);
  const opacity=Math.max(.035,.67-rad*.0024)*rand()
  if(rad>240)continue;
  dot(x,y,.25+rand()**4*1.05,'rgba('+(x>X+25&&rand()<.62?sea:blue)+','+opacity+')')
 }
 const orbits=[[214,76,-.71,blue,3.69],[195,55,1.05,indigo,1.38],[185,84,.31,sea,5.91],[204,47,-1.49,blue,4.33],[161,65,-.54,blue,1.1]];
 orbits.forEach(([a,b,r,color,spin],i)=>{
   for(let j=0;j<8;j++){
    let q=j-4;
    const pts=Array.from({length:391},(_,u)=>axis(X,Y,a+q*1.48,b+q*.82,r+q*.008,T*u/390));
    stroke(pts,'rgba('+color+','+(q===0?.85:.13)+')',q===0?1.18:.5,i===4?[2,5]:[])
   }
   for(let l=0;l<930;l++){
    const t=T*rand(),[x,y]=axis(X,Y,a+norm()*3,b+norm()*3,r+norm()*.017,t)
    dot(x,y,.26+.8*rand()**4,'rgba('+color+','+(.12+rand()*.47)+')')
   }
   let [cx,cy]=axis(X,Y,a,b,r,spin);
   orb(cx,cy,[8.1,6.4,7.4,5.5,4.8][i],color)
   ;[cx,cy]=axis(X,Y,a,b,r,spin+2.73);orb(cx,cy,3.4,color)
 })
 for(let i=0;i<5800;i++){
  let t=rand()*T,rd=24+Math.abs(norm())*23,[x,y]=axis(X,Y,rd,rd*.94,-.5,t)
  dot(x,y,.26+1.3*rand()**2,'rgba('+(rand()>.38?blue:sea)+','+rand()*.71+')')
 }
 cloud(X,Y,51,blue,.9);orb(X,Y,22,blue)
 cloud(X-5,Y-4,22,'255,255,255',.88)
 const mask=c.createLinearGradient(0,0,0,h);mask.addColorStop(0,'#0000');mask.addColorStop(.13,'#000');mask.addColorStop(.86,'#000');mask.addColorStop(1,'#0000');
 c.globalCompositeOperation='destination-in';c.fillStyle=mask;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
};
window.drawCover=function(cv,kind){
 const w=640,h=340,{c,rand,dot,stroke,cloud,axis}=pen(cv,w,h)
 const colors={wideband:['#081b4c','#154ca7'],ofdm:['#062d42','#097f90'],afdm:['#201951','#5144b2']};
 let g=c.createLinearGradient(0,0,w,h);(colors[kind]||colors.ofdm).forEach((v,i)=>g.addColorStop(i,v))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=1;i<=25;i++)for(let j=1;j<=14;j++)dot(i*25,j*25,.95,'#b6d5ff48')
 for(let j=0;j<58;j++){
  const points=[],t=j/57;
  for(let x=0;x<=w;x+=1.6){
   const u=x/w,a=kind==='afdm'?Math.sin(u*u*34+2*t):kind==='ofdm'?Math.cos(2*PI*(u*5+t*.35))*Math.exp(-((u-.66)**2)*1.9):Math.sin((u*1.65+t*.22)*T)
   let y=h*(.66+.22*a+.18*(t-.5)*Math.cos(13*u+t*6))
   points.push([x,y])
  }
  stroke(points,'rgba(150,222,255,'+(.19+Math.abs(.4-t)*.45)+')',.8)
 }
 for(let i=0;i<450;i++)dot(rand()*w,rand()*h,rand()*1.1,'#e7f5ff81')
 let X=485,Y=151;
 if(kind==='wideband'){
  for(const r of [.25,1.21,2.25])stroke(Array.from({length:220},(_,i)=>axis(X,Y,142,51,r,T*i/219)),'#ceebffce',1.8)
  cloud(X,Y,72,'74,226,255',.75);dot(X,Y,7,'#e7feff')
 }
}
})();
