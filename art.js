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

// Three original research illustrations. All geometry is illustrative.
window.drawQuantum=function(cv,scene=0){
 const w=1000,h=654,X=536,Y=317,{c,rand,norm,dot,stroke,cloud,axis}=pen(cv,w,h)
 const ice='113,222,255',blue='30,136,249',aqua='45,216,207',amber='255,185,95',white='222,249,255'
 const rgba=(tone,opacity)=>'rgba('+tone+','+opacity+')'
 function light(x,y,r,t=ice){
  cloud(x,y,r*14,t,.17);cloud(x,y,r*6,t,.45);cloud(x,y,r*2,t,.83)
  dot(x,y,r*.8,'#fffdf1')
  stroke([[x-5*r,y],[x+5*r,y]],rgba(t,.48),.5);stroke([[x,y-3*r],[x,y+3*r]],rgba(t,.42),.5)
 }
 function path(n,fn,color,width=.8,dash){stroke(Array.from({length:n+1},(_,i)=>fn(i/n)),color,width,dash)}
 
 c.globalCompositeOperation='lighter'
 cloud(X,Y,340,blue,.14);cloud(X+110,Y,260,aqua,.10)
 for(let i=0;i<1480;i++){
  const x=rand()*w,y=rand()*h,r=rand()**4
  const t=rand()>.9?amber:ice
  dot(x,y,.23+r*.84,rgba(t,.09+rand()*.34))
  if(i%96===0)light(x,y,.72,t)
 }
 function wave(mid,amp,phase){
  const points=(u,v)=>[w*u,mid+amp*Math.sin(10.6*u+v*.97+phase)*(.64+.28*Math.cos(7*u+1)) + v*43*Math.cos(8*u+v*.8+1)+Math.sin(6.2*u+1)*18]
  for(let j=0;j<69;j++){
   const v=j/34-1
   path(350,u=>points(u,v),rgba(j>57?amber:ice,.074+.21*Math.abs(v)**2),j%9===0?1.12:.66)
  }
  for(let j=0;j<2700;j++){
   const [x,y]=points(rand(),norm()*.74)
   dot(x,y+norm()*7,rand()*.84,rgba(rand()>.87?amber:ice,.23+rand()*.51))
  }
 }
 function ring(r,tone,dashed,start=0,end=T,alpha=.26){
  path(360,t=>axis(X,Y,r,r,0,start+t*(end-start)),rgba(tone,alpha),.95,dashed?[2,5]:[])
 }
 if(scene===0){
  wave(324,107,2.22)
  for(const rad of [217,260,267,307])ring(rad,ice,rad!==260,-1.3,5.4,.105)
  for(let i=0;i<240;i++){
   const a=i*T/240
   const major=i%20===0
   stroke([axis(X,Y,260,260,0,a),axis(X,Y,major?276:264,major?276:264,0,a)],rgba(ice,major?.64:.19),major?1.2:.7)
  }
  for(const [r,a] of [[217,2.02],[260,-1.83],[267,.25],[260,-.7]]){
   const [x,y]=axis(X,Y,r,r,0,a);light(x,y,1.8,amber);ring(r,amber,false,a,a+.39,.57)
  }
  // The point clouds have a depth-dependent falloff and a slightly tilted main axis.
  for(let i=0;i<20500;i++){
   const ang=rand()*T,theta=Math.acos(2*rand()-1)
   const r=i<8000?30+Math.abs(norm())*29:i<14400?117+norm()*13:177+norm()*22
   const a=r*Math.sin(theta),z=r*Math.cos(theta),b=ang+.2
   const squash=i<8000?1:.73+.21*Math.sin(3*b)
   const [x,y]=axis(X,Y,a,a*squash,-.57,b)
   dot(x,y,.22+rand()**3*1.05,rgba((i%7===0||i<4250)?amber:ice,(.07+.49*rand())*(1+z/350)))
  }
  for(const [tilt,ra,rb,hot,tone] of [[-.47,291,92,3.42,ice],[.76,233,81,6.05,amber],[1.89,238,81,2.74,aqua],[-.91,246,136,2.05,ice]]){
   const xy=(t,delta=0)=>axis(X,Y,ra+delta,rb+delta,tilt,t)
   for(let k=0;k<3;k++)path(300,t=>xy(T*t,k*4.4),rgba(tone,k?.14:.61),k?.66:1.03,k===2?[1,6]:[])
   for(let j=0;j<19;j++)path(114,t=>xy(hot-t*(j/24+.02)),rgba(tone,.075),.5+j*.14)
   for(let j=0;j<720;j++){
    const p=rand(),[x,y]=xy(hot-p*2.1,norm()*(1+p*5));dot(x,y,.35+rand()*.75,rgba(tone,.76*(1-p)))
   }
   light(...xy(hot),4.8,tone)
  }
  cloud(X,Y,159,blue,.34);cloud(X,Y,96,amber,.39);cloud(X,Y,46,amber,.54)
  for(let i=0;i<88;i++){let a=i*2.399,r=21*Math.sqrt(i/88);let x=X+r*Math.cos(a),y=Y+r*Math.sin(a);dot(x,y,rand()*2+.55,'#fdf1c4')}
  light(X,Y,8,amber)
  for(let j=0;j<8;j++){const x=rand()*66-33;path(72,t=>[X+260*(t-.5),Y+.16*(t-.5)*24+x*.087],rgba(amber,.09),.75)}
 }else if(scene===1){
  // A network of spatially distributed arrays on a curved surface.
  cloud(X,Y+115,395,aqua,.18)
  const gr=(u,v)=>[X+u*50*Math.cos(v*.048)+v*16,Y+42+v*24-u*6+u*u*1.95+v*v*1.09]
  for(let k=-18;k<=18;k++){
   path(130,t=>gr(k/2,18*t-9),rgba(ice,.21),.86)
   path(130,t=>gr(18*t-9,k/2),rgba(ice,.21),.86)
  }
  const nodes=[[-6,0],[-4,-4],[-4,2],[-1,-6],[1,2],[0,-1],[5,-3],[4,5],[6,1],[-3,5]]
  const tower=([u,v],i)=>{
   const [x,y]=gr(u,v),height=52+(i%3)*12
   stroke([[x,y],[x,y-height]],'#79cce7',2.3)
   for(let k=1;k<=4;k++)path(65,t=>axis(x,y,k*9,k*3.9,-.13,t*T),rgba(ice,.45-k*.075),1.2)
   light(x,y-height,4.4,i%3?ice:amber)
   return [x,y-height]
  }
  const pts=nodes.map(tower)
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
   const [x,y]=pts[i],[z,a]=pts[j]
   if(Math.hypot(z-x,a-y)>348)continue
   const line=t=>[x+(z-x)*t,y+(a-y)*t-4*t*(1-t)*(32+Math.abs(z-x)*.28)]
   path(111,line,rgba((i+j)%4?ice:amber,.57),1.2)
   light(...line(rand()),1.8,amber)
  }
 }else{
  // An illustrative range–Doppler surface with multiple echoes.
  const height=(x,z)=>[[.48,.54,198,.005],[.17,.23,106,.003],[.74,.36,127,.003],[.76,.72,86,.004]].reduce((a,[u,v,h,r])=>a+h*Math.exp(-((x-u)**2+(z-v)**2)/r),0)+4*Math.cos(x*42-z*21)
  const pos=(x,z)=>[X+(x-.5)*580+(z-.5)*265,Y+52-(x-.5)*157+(z-.5)*208-height(x,z)]
  for(let n=0;n<=89;n++){
   const u=n/89;path(141,v=>pos(u,v),rgba(ice,.27),.78)
   path(141,v=>pos(v,u),rgba(aqua,.3),.72)
   for(let i=0;i<=85;i++){const v=i/85,r=height(u,v);dot(...pos(u,v),r>45?1.26:.62,rgba(r>54?amber:ice,.32+rand()*.45))}
  }
  for(const [u,v] of [[.48,.54],[.17,.23],[.74,.36],[.76,.72]]){
   light(...pos(u,v),4.5,amber)
   const [x,y]=pos(u,v)
   for(let k=1;k<4;k++)path(77,t=>axis(x,y,k*19,k*9,-.22,t*T),rgba(amber,.63-k*.14),1.16)
  }
 }
 c.globalCompositeOperation='destination-in'
 for(const [x,y,fade] of [[w,0,.15],[0,h,.1]]){
  const m=c.createLinearGradient(0,0,x,y);m.addColorStop(0,'#0000');m.addColorStop(fade,'#000');m.addColorStop(1-fade,'#000');m.addColorStop(1,'#0000');c.fillStyle=m;c.fillRect(0,0,w,h)
 }
 c.globalCompositeOperation='source-over'
}

function city(cv,singapore){
 const W=640,H=340,{c,rand,dot,stroke}=pen(cv,W,H)
 const sky=c.createLinearGradient(0,0,0,H)
 const colors=singapore?['#113456','#426595','#ce8e89','#143155']:['#163447','#286474','#e1aa71','#10354a']
 for(let i=0;i<4;i++)sky.addColorStop([0,.52,.806,1][i],colors[i])
 c.fillStyle=sky;c.fillRect(0,0,W,H)
 for(let i=0;i<140;i++)dot(rand()*W,rand()*192,.35+rand()*.7,'#e3edee73')
 dot(497,153,74,'#f5d091')
 for(let n=0;n<5;n++){
  const y=145+10*n;stroke([[414,y],[580,y]],'#bd93647a',1+1.3*n)
 }
 for(let n=0;n<4;n++)stroke(Array.from({length:100},(_,i)=>[i*6.5,218+6.7*n+Math.sin(i*.17+n)*16+Math.sin(i*.376)*4+rand()*5]),'#427383',1)
 const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
 const poly=(points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
 for(let row=0;row<2;row++){
  const col=row?'#123349':'#2a5363'
  for(let x=0;x<642;){
   const w=5+rand()*19,y=274-(7+rand()**1.4*97)*(x>280?1:.46)+row*15
   rect(x,y,w,285-y,col)
   if(rand()>.6)rect(x+2,y-6,w-4,8,col)
   for(let j=0;j<(271-y)/5;j++)for(let i=0;i<w/4-1;i++)if(rand()>.63)rect(x+2+4*i,y+2+5*j,2,1.4,rand()>.3?'#eac69b85':'#aaceddab')
   x+=w+rand()*3
  }
 }
 const steel='#0b293e'
 if(!singapore){
  poly([[482,285],[495,131],[500,131],[510,285]],steel)
  rect(495,59,4,97,steel);rect(496,24,2,59,steel)
  poly([[478,110],[485,99],[509,99],[516,110],[509,123],[502,128],[502,144],[492,144],[492,128],[484,123]],steel)
  for(const y of [74,85,94,105,111,116,123,132,146])stroke([[y<100?492:482,y],[y<100?502:512,y]],'#ebcc98',1.2)
  dot(497,24,2,'#ffe1a4')
  for(const x of [392,563]){
   rect(x,227,4,48,steel)
   for(let i=-5;i<=5;i++)stroke([[x+1,226],[x+i*8,264]],'#719eaa',.8)
  }
  stroke([[250,267],[W,264]],steel,6)
 }else{
  for(const x of [416,472,528]){
   poly([[x,264],[x+24,127],[x+51,124],[x+36,275]],steel)
   for(let i=0;i<24;i++)stroke([[x+25-i*.91,133+i*5],[x+48-i*.59,133+i*5]],'#d4c29fa1',1.5)
  }
  poly([[410,127],[438,117],[591,104],[601,108],[588,121],[427,137]],steel)
  stroke([[428,126],[594,112]],'#ecc899',2)
 }
 rect(0,276,W,64,steel)
 for(let i=0;i<970;i++){let x=rand()*W;rect(x,277+rand()*63,1+rand()*20,rand()*1.2,Math.abs(x-490)<rand()*115?'#ffd09491':'#9ddfdf4a')}
 const shade=c.createLinearGradient(0,0,W,0);shade.addColorStop(0,'#071c30f7');shade.addColorStop(.37,'#0c253bdc');shade.addColorStop(.76,'#0c243500')
 c.fillStyle=shade;c.fillRect(0,0,W,H)
}

window.drawCover=function(cv,kind){
 if(['macao','singapore'].includes(kind))return city(cv,kind==='singapore')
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