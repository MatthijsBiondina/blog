const el=id=>document.getElementById(id);
const pages=[
 ['Castle grounds','The castle is the starting point for my project collection. Each room will open a different part of the atlas.'],
 ['The library','A room for campaign notes, maps and the books that hold them.'],
 ['The workshop','A place for pixel-art experiments, from a single inventory sprite to a painted castle scene.']
];

const stage = el('stage');
const screen = document.createElement('canvas');
const display = el('display');
const output = display.getContext('2d', {alpha:false});
let scale=1, left=0, topOffset=0;
const ctx = screen.getContext('2d', {alpha:false});
const controls = Array.from(document.querySelectorAll('button'));
let page = 0;
let glyphs, paper, previous, next, exit;
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function path(points,color){
  for (let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1], [bx,by]=points[i];
    const steps=Math.max(Math.abs(bx-ax), Math.abs(by-ay));
    for(let j=0;j<=steps;j++){
      rect(Math.round(ax+(bx-ax)*j/steps), Math.round(ay+(by-ay)*j/steps),1,1,color);
    }
  }
}
function draw(i){
 const ink='#59451e',shade='#99783b',light='#e6c46f';
 if(i===0){
 for(let j=0;j<3;j++)path([[5,100+j*3],[25,89+j*3],[52,97+j*3],[73,92+j*3],[97,102+j*3],[122,91+j*3],[173,85+j*3]],shade);
 for(const [x,y] of [[18,73],[29,69],[38,78],[143,70],[151,63],[160,72],[134,79]]){for(let k=0;k<3;k++)path([[x-3-k,y+k*3],[x,y-7+k*3],[x+3+k,y+k*3]],ink);rect(x,y+6,1,5,ink)}
 rect(61,62,57,25,ink);rect(64,64,51,21,shade);
 for(const [x,y] of [[55,48],[100,40],[76,30]]){rect(x,y,15,40,ink);rect(x+2,y+2,10,36,shade);for(let a=0;a<3;a++)rect(x+a*6,y-4,3,5,ink);rect(x+6,y+9,3,8,ink)}
 rect(82,72,9,15,ink);path([[84,89],[72,97],[79,103],[60,115]],ink);rect(82,12,1,18,ink);rect(83,12,13,6,'#8f391e');
 }else if(i===1){
 for(let n=0;n<2;n++){const x=27+n*63;rect(x,34,63,57,ink);rect(x+3,30,58,55,light);for(let j=0;j<7;j++)path([[x+7,41+j*5],[x+23,39+j*5],[x+52,42+j*5]],shade)}rect(88,34,3,54,ink);rect(108,80,5,15,'#973d20')
 }else{
 for(let k=0;k<5;k++){rect(47+k*10,73-k*9,12,6,ink);rect(48+k*10,72-k*9,12,3,shade)}
 for(let k=0;k<7;k++){rect(90+k*5,42-k*4,8,13-k,ink);rect(91+k*5,42-k*4,6,7,light)}
 rect(87,80,26,17,ink);rect(92,75,16,6,ink);rect(91,83,6,10,shade)}
}
function measure(text) {
  return Array.from(text).reduce((sum,c)=>sum+(glyphs[c] || glyphs['?'])[0].length+1,0)-1;
}
function lettering(text,x,y,color='#592818') {
  for(const c of text){
    const rows=glyphs[c] || glyphs['?'];
    rows.forEach((row,dy)=>{
      for(let dx=0;dx<row.length;dx++)if(row[dx]==='#')rect(x+dx,y+dy,1,1,color);
    });
    x+=rows[0].length+1;
  }
}
function caption(text,x,y,width){
  lettering(text,x,y,'#211402');
  rect(x,y+8,width,1,'#925134');
}
function paragraph(text,x,y,width){
  let line='';
  for(const word of text.split(' ')){
    const candidate=line?line+' '+word:word;
    if(line && measure(candidate)>width){
      lettering(line,x,y);
      y+=10;
      line=word;
    }else line=candidate;
  }
  lettering(line,x,y);
}
function parchment(w,h){
  ctx.save();
  if(w<h){
    ctx.translate(w,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.drawImage(paper,0,0);
  ctx.restore();
}
function hitArea(button,x,y,w,h){
  // Native buttons supply focus, touch and assistive technology on the painted controls.
  Object.assign(button.style,{left:x/screen.width*100+'%',top:y/screen.height*100+'%',
    width:w/screen.width*100+'%',height:h/screen.height*100+'%'});
  if(button.matches(':focus-visible')){
    const gold='#ffe283';
    rect(x-1,y-1,w+2,1,gold);rect(x-1,y+h,w+2,1,gold);
    rect(x-1,y,1,h,gold);rect(x+w,y,1,h,gold);
  }
}
function paintFrame(){
  if(!glyphs)return;
  const w=screen.width,h=screen.height,portrait=w<h;
  ctx.imageSmoothingEnabled=false;
  parchment(w,h);
  caption(page===-1?'Contents':'Project Atlas',w-93,9,86);
  if(page===-1){
    caption('Matthijs’s Atlas',20,38,110);
    pages.forEach(([name],i)=>{
      const y=60+24*i;
      lettering(name,22,y+6);
      hitArea(el('entry-'+i),20,y,130,20);
    });
    return;
  }
  ctx.save();ctx.translate(portrait?10:0,portrait?34:27);draw(page);ctx.restore();
  const x=portrait?14:181,y=portrait?174:47,width=w-x-12;
  caption(pages[page][0],x,y,width);
  paragraph(pages[page][1],x,y+16,width);
  const positions=[w-89,w-68,w-44];
  [previous,next,exit].forEach((sprite,i)=>{
    const button=controls[i],x=positions[i],y=h-24;
    ctx.drawImage(sprite,x,y);
    if(button.disabled)rect(x,y,sprite.width,sprite.height,'rgba(40,25,12,.14)');
    hitArea(button,x,y,sprite.width,sprite.height);
  });
}
function render(){
  if(!glyphs)return;
  paintFrame();
  output.imageSmoothingEnabled=false;
  output.fillStyle='#000';
  output.fillRect(0,0,display.width,display.height);
  output.drawImage(screen,left,topOffset,screen.width*scale,screen.height*scale);
}
function resize(){
  const dpr=window.devicePixelRatio || 1;
  const vw=Math.round(document.documentElement.clientWidth*dpr),vh=Math.round(innerHeight*dpr);
  const portrait=vh>vw,w=portrait?200:320,h=portrait?320:200;
  scale=Math.max(1,Math.floor(Math.min(vw/w,vh/h)));
  if(screen.width!==w || screen.height!==h){screen.width=w;screen.height=h}
  left=Math.max(0,Math.floor((vw-w*scale)/2));
  topOffset=Math.max(0,Math.floor((vh-h*scale)/2));
  display.width=Math.max(vw,w*scale);
  display.height=Math.max(vh,h*scale);
  display.style.width=display.width/dpr+'px';
  display.style.height=display.height/dpr+'px';
  Object.assign(stage.style,{width:w*scale/dpr+'px',height:h*scale/dpr+'px',
    left:left/dpr+'px',
    top:topOffset/dpr+'px'});
  render();
}
function watchDensity(){
  matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
    watchDensity();resize();
  },{once:true});
}
function show(i){
  page=i;
  el('contents').hidden=i!==-1;el('navigation').hidden=i===-1;
  el('heading').textContent=i===-1?'Contents':'Project Atlas';
  el('title').textContent=i===-1?'Matthijs’s Atlas':pages[i][0];
  el('description').textContent=i===-1?'':pages[i][1];
  el('prev').disabled=i<=0;el('next').disabled=i>=pages.length-1;
  if(i===-1)el('entry-0').focus({preventScroll:true});
  render();
}
pages.forEach(([title],i)=>{
  const button=document.createElement('button');
  button.id='entry-'+i;button.textContent=title;
  button.onclick=()=>{show(i);el('exit').focus({preventScroll:true})};
  el('contents').append(button);
});
el('prev').onclick=()=>show(page-1);
el('next').onclick=()=>show(page+1);
el('exit').onclick=()=>show(-1);
stage.addEventListener('focusin',render);
stage.addEventListener('focusout',()=>requestAnimationFrame(render));
document.addEventListener('keydown',e=>{
  if(page<0||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape')show(-1);
  else if(e.key==='ArrowLeft'&&page>0)show(page-1);
  else if(e.key==='ArrowRight'&&page<pages.length-1)show(page+1);
  else return;
  e.preventDefault();
});
function loadImage(src){
  const image=new Image();image.src=src;
  return image.decode().then(()=>image);
}
async function start(){
  [glyphs,paper,previous,next,exit]=await Promise.all([
    fetch('fonts/atlas-eight.json').then(response=>response.json()),
    ...['parchment.png','previous.png','next.png','exit.png'].map(loadImage)
  ]);
  resize();show(0);watchDensity();
  window.addEventListener('resize',resize);
}
start().catch(()=>{stage.textContent='The atlas could not load. Reload this page to try again.'});
