import { pixelViewport } from './pixel-viewport.js';
import { pages } from './pages.js';
import { drawIllustration } from './illustrations.js';

import { createButtonFaceGenerator } from './button-face.js';
import { mountBook } from './book-shell.js';
import { turnDiagram } from './turn-diagram.js';

const book=document.getElementById('book');
if(book)mountBook(book);
const libraryBooks=document.querySelectorAll('#sources a');
const el=id=>document.getElementById(id);
const stage = el('stage');
const screen = document.createElement('canvas');
const display = el('display');
const viewport = pixelViewport(display, stage, screen);
const ctx = screen.getContext('2d', {alpha:false});
const controls = Array.from(document.querySelectorAll('#navigation button'));
const sections = Array.from(document.querySelectorAll('#book section'));
const sectionTitles=sections.map(section=>section.querySelector('h2,h3')?.textContent);
const isBook = sections.length > 0;
const pageCount = isBook ? sections.length : pages.length;
const bookLinks = new Map();
const illustrations = new Map();
for (const section of sections) {
  for (const source of section.querySelectorAll('a')) {
    const link = source.cloneNode(false);
    link.textContent = source.textContent;
    source.hidden = true;
    link.hidden = true;
    el('sources').append(link);
    bookLinks.set(source, link);
  }
}
const diagrams=new Map();
for(const figure of document.querySelectorAll('figure[data-turn-diagram]')){
  diagrams.set(figure,turnDiagram(figure,el('sources'),render,matchMedia('(prefers-reduced-motion: reduce)')));
}
let page = 0;
let pressedControl=null, releaseTimer, exiting=false;
let glyphs, linkGlyphs, paper, previous, next, exit, buttonFace;
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function measure(text,font=glyphs) {
  return Array.from(text).reduce((sum,c)=>sum+(font[c] || font['?'])[0].length+1,0)-1;
}
function lettering(text,x,y,color='#592818',font=glyphs) {
  for(const c of text){
    const rows=font[c] || font['?'];
    rows.forEach((row,dy)=>{
      for(let dx=0;dx<row.length;dx++)if(row[dx]==='#')rect(x+dx,y+dy,1,1,color);
    });
    x+=rows[0].length+1;
  }
  return x;
}
function caption(text,x,y,width){
  lettering(text,x,y,'#211402');
  rect(x,y+8,width,1,'#925134');
}
function wrapLines(text,width){
  const lines=[];
  let line='';
  for(const word of text.split(' ')){
    const candidate=line?line+' '+word:word;
    if(line && measure(candidate)>width){
      lines.push(line);
      line=word;
    }else line=candidate;
  }
  lines.push(line);
  return lines;
}
function paragraph(text,x,y,width,color){
  for(const line of wrapLines(text,width)){
    lettering(line,x,y,color);
    y+=10;
  }
  return y;
}
function paragraphDrawing(block,lines){
  const mutedInk='#592818b3';
  const inks=[];
  for(const node of block.childNodes){
    const muted=block.classList.contains('muted') || node.matches?.('.muted');
    for(const char of node.textContent)inks.push(muted?mutedInk:undefined);
  }
  return (left,top)=>{
    let index=0;
    for(const line of lines){
      let x=left;
      for(const char of line){
        x=lettering(char,x,top,inks[index++]);
      }
      index++; // wrapLines omits the space at each line break.
      top+=10;
    }
  };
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
  viewport.place(button,x,y,w,h);
  if(button.matches(':focus-visible')){
    const gold='#ffe283';
    rect(x-1,y-1,w+2,1,gold);rect(x-1,y+h,w+2,1,gold);
    rect(x-1,y,1,h,gold);rect(x+w,y,1,h,gold);
  }
}
// One slow, eased cycle from warm brown to terracotta and back.
const linkPalette=Array.from({length:120},(_,step)=>{
  const light=(1-Math.cos(2*Math.PI*step/120))/2;
  const channel=(dark,bright)=>Math.round(dark+(bright-dark)*light);
  return 'rgb('+[channel(123,173),channel(63,96),channel(41,79)].join(',')+')';
});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let linkShade=0, linkTimer;
function syncLinkAnimation(){
  clearInterval(linkTimer);
  linkShade=0;
  const hasLinks=isBook ? sections[page]?.querySelector('a:not(:has(img))') : page===1;
  if(hasLinks && !document.hidden && !reducedMotion.matches){
    linkTimer=setInterval(()=>{
      linkShade=(linkShade+1)%linkPalette.length;
      render();
    },64000/linkPalette.length);
  }
  render();
}
function drawLink(link,x,y){
  const label=link.textContent.toUpperCase();
  const width=measure(label,linkGlyphs);
  const ink=linkPalette[linkShade];
  lettering(label,x,y+1,ink,linkGlyphs);
  hitArea(link,x,y-2,width,13);
}
function finishButton(button,x,y,width,height,disabled=false){
  if(disabled || button===pressedControl)rect(x,y,width,height,'rgba(40,25,12,.14)');
  hitArea(button,x,y,width,height);
}
function drawActionButton(button,label,x,y){
  const text=label.toUpperCase();
  const width=measure(text)+17, height=exit.height;
  ctx.drawImage(buttonFace(width),x,y);
  const labelY=y+Math.floor((height-8)/2);
  lettering(text,x+7,labelY,'#000000');
  lettering(text,x+8,labelY+1,'#000000');
  lettering(text,x+8,labelY,'#e3a234');
  finishButton(button,x,y,width,height);
}
function drawBook(w,h,index){
  const section=sections[index];
  const margin=12, gutter=12, fullWidth=w-2*margin;
  const columns=w>h && section.querySelector('[data-column-start]');
  const width=columns?(fullWidth-gutter)/2:fullWidth;
  const title=section.querySelector('h2:not([data-column-heading])');
  if(title){
    const titleWidth=measure(title.textContent);
    caption(title.textContent,w-margin-titleWidth,9,titleWidth);
  }
  const citation=section.querySelector(':scope > a.citation');
  const citationY=h-38;
  const bodyTop=title?26:9, bodyBottom=citation?citationY-4:h-28;
  const items=[];
  let x=margin,y=0,bodyHeight=0;
  for(const block of section.children){
    if(block===title || block===citation)continue;
    if(columns && block.hasAttribute('data-column-start')){
      x=margin+width+gutter;
      y=0;
    }
    let height,gap,draw;
    const art=block.tagName==='IMG'?block:block.querySelector('img');
    if(diagrams.has(block)){
      const layout=diagrams.get(block).layout(width,{
        rect,lettering,wrapLines,drawActionButton,
        small:(text,x,y,ink)=>lettering(text,x,y,ink,linkGlyphs),
        smallWidth:text=>measure(text,linkGlyphs)
      });
      ({height,gap,draw}=layout);
    }else if(art){
      const image=w<h?art:illustrations.get(art);
      height=image.height;
      gap=Number(art.dataset.gapAfter ?? 4);
      draw=(left,top)=>{
        const imageX=left+Math.floor((width-image.width)/2);
        ctx.drawImage(image,imageX,top);
        if(bookLinks.has(block))hitArea(bookLinks.get(block),imageX,top,image.width,image.height);
      };
    }else if(block.tagName==='H3' || block.hasAttribute('data-column-heading')){
      height=9;
      gap=5;
      draw=(left,top)=>caption(block.textContent,left,top,width);
    }else if(block.tagName==='P'){
      const lines=wrapLines(block.textContent,width);
      height=(lines.length-1)*10+8;
      gap=block.classList.contains('card-line')?3:6;
      draw=paragraphDrawing(block,lines);
    }else if(block.tagName==='A'){
      height=9;
      gap=12;
      draw=(left,top)=>drawLink(bookLinks.get(block),left,top);
    }else continue;
    items.push({x,y,draw});
    bodyHeight=Math.max(bodyHeight,y+height);
    y+=height+gap;
  }
  const offset=bodyTop+Math.floor((bodyBottom-bodyTop-bodyHeight)/2);
  for(const item of items)item.draw(item.x,item.y+offset);
  if(citation){
    const labelWidth=measure(citation.textContent.toUpperCase(),linkGlyphs);
    drawLink(bookLinks.get(citation),Math.floor((w-labelWidth)/2),citationY);
  }
  lettering('Page '+(index+1)+' of '+pageCount,margin,h-18);
}
function paintFrame(index=page){
  if(!glyphs)return;
  const w=screen.width,h=screen.height,portrait=w<h;
  ctx.imageSmoothingEnabled=false;
  parchment(w,h);
  if(isBook){
    drawBook(w,h,index);
  }else{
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
    ctx.save();ctx.translate(portrait?10:0,portrait?34:27);drawIllustration(rect,page);ctx.restore();
    const x=portrait?14:181,y=portrait?174:47,width=w-x-12;
    caption(pages[page][0],x,y,width);
    paragraph(pages[page][1],x,y+16,width);
    if(page===1)libraryBooks.forEach((link,i)=>drawLink(link,x,(portrait?240:133)+i*16));
  }
  const positions=[w-89,w-68,w-44];
  [previous,next,exit].forEach((sprite,i)=>{
    const button=controls[i],x=positions[i],y=h-24;
    ctx.drawImage(sprite,x,y);
    const disabled=isBook ? (i===0 && index===0) || (i===1 && index===pageCount-1) : button.disabled;
    finishButton(button,x,y,sprite.width,sprite.height,disabled);
  });
}
let slide=null, slideFrame=0;
function pageSnapshot(index){
  paintFrame(index);
  const snapshot=document.createElement('canvas');
  snapshot.width=screen.width;
  snapshot.height=screen.height;
  snapshot.getContext('2d').drawImage(screen,0,0);
  return snapshot;
}
function render(){
  if(!glyphs || !display.width)return;
  if(slide){
    const offset=Math.round(-slide.direction*slide.progress*screen.width);
    ctx.drawImage(slide.current,offset,0);
    ctx.drawImage(slide.neighbor,offset+slide.direction*screen.width,0);
  }else paintFrame();
  viewport.present();
}
function resize(){
  cancelSwipe();
  viewport.fit();
  render();
}
function show(i){
  page=i;
  const title=sectionTitles[i];
  const occurrence=sectionTitles.slice(0,i).filter(value=>value===title).length;
  history.replaceState({...history.state, atlasPage:i, atlasTitle:title, occurrence},'');
  if(isBook){
    sections.forEach((section,index)=>{section.hidden=index!==i});
    for(const [source,link] of bookLinks)link.hidden=source.closest('section')!==sections[i];
    for(const [figure,diagram] of diagrams)diagram.refresh(figure.closest('section')===sections[i]);
  }else{
    for(const link of libraryBooks)link.hidden=i!==1;
    el('contents').hidden=i!==-1;el('navigation').hidden=i===-1;
    el('heading').textContent=i===-1?'Contents':'Project Atlas';
    el('title').textContent=i===-1?'Matthijs’s Atlas':pages[i][0];
    el('description').textContent=i===-1?'':pages[i][1];
  }
  el('prev').disabled=i<=0;el('next').disabled=i>=pageCount-1;
  if(i===-1)el('entry-0').focus({preventScroll:true});
  syncLinkAnimation();
}
if(!isBook)pages.forEach(([title],i)=>{
  const button=document.createElement('button');
  button.id='entry-'+i;button.textContent=title;
  button.onclick=()=>{show(i);el('exit').focus({preventScroll:true})};
  el('contents').append(button);
});
function pressControl(button){
  clearTimeout(releaseTimer);
  pressedControl=button;
  render();
}
function releaseControl(){
  if(exiting)return;
  pressedControl=null;
  render();
}
for(const button of [...controls,...el('sources').querySelectorAll('button')]){
  button.addEventListener('pointerdown',event=>{
    if(event.button===0 && !exiting)pressControl(button);
  });
  button.addEventListener('keydown',event=>{
    if(event.key===' ' && !exiting)pressControl(button);
  });
}
window.addEventListener('keyup',event=>{
  if(event.key===' ' && pressedControl)releaseControl();
});
for(const button of controls){
  button.addEventListener('click',()=>{
    if(exiting || !glyphs)return;
    pressControl(button);
    if(button.id==='exit'){
      exiting=true;
      releaseTimer=setTimeout(()=>{
        exiting=false;
        releaseControl();
        if(isBook)location.href='../../#library';
        else show(-1);
      },110);
    }else{
      show(page+(button.id==='next'?1:-1));
      releaseTimer=setTimeout(releaseControl,110);
    }
  });
}
for(const event of ['pointerup','pointercancel','blur']){
  window.addEventListener(event,()=>{if(pressedControl)releaseControl()});
}
let swipeStart=null, suppressSwipeClick=false;
function cancelSwipe(){
  swipeStart=null;
  cancelAnimationFrame(slideFrame);
  slideFrame=0;
  if(slide){
    slide=null;
    render();
  }
}
function updateSlide(dx){
  const direction=dx<0?1:-1;
  const neighbor=page+direction;
  if(neighbor<0 || neighbor>=pageCount){
    slide=null;
  }else{
    if(slide?.direction!==direction){
      slide={direction,current:pageSnapshot(page),neighbor:pageSnapshot(neighbor),progress:0};
    }
    slide.progress=Math.min(1,Math.abs(dx)/stage.getBoundingClientRect().width);
  }
  render();
}
function finishSlide(commit){
  const from=slide.progress, to=commit?1:0;
  const destination=commit?page+slide.direction:page;
  const start=performance.now(),duration=Math.max(80,220*Math.abs(to-from));
  function tick(now){
    const t=Math.min(1,(now-start)/duration);
    slide.progress=to+(from-to)*(1-t)**3;
    if(t<1){
      render();
      slideFrame=requestAnimationFrame(tick);
    }else{
      slideFrame=0;
      slide=null;
      show(destination);
    }
  }
  slideFrame=requestAnimationFrame(tick);
}
document.addEventListener('pointerdown',event=>{
  if(slideFrame)return;
  cancelSwipe();
  suppressSwipeClick=false;
  if(event.pointerType==='touch' && event.isPrimary && stage.contains(event.target) && page>=0 && !exiting && glyphs){
    swipeStart={id:event.pointerId,x:event.clientX,y:event.clientY,dragging:false};
  }
});
window.addEventListener('pointermove',event=>{
  if(!isBook || swipeStart?.id!==event.pointerId)return;
  const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;
  if(!swipeStart.dragging){
    if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
    if(Math.abs(dx)<Math.abs(dy)){
      swipeStart=null;
      suppressSwipeClick=true;
      return;
    }
    swipeStart.dragging=true;
    suppressSwipeClick=true;
  }
  if(!reducedMotion.matches)updateSlide(dx);
});
window.addEventListener('pointercancel',cancelSwipe);
window.addEventListener('blur',cancelSwipe);
window.addEventListener('pointerup',event=>{
  const start=swipeStart;
  swipeStart=null;
  if(start?.id!==event.pointerId || exiting)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  const commit=Math.abs(dx)>=40 && (start.dragging || Math.abs(dx)>=Math.abs(dy));
  if(!commit && !start.dragging)return;
  suppressSwipeClick=true;
  if(isBook && !reducedMotion.matches){
    updateSlide(dx);
    if(slide)finishSlide(commit);
  }else if(commit)el(dx<0?'next':'prev').click();
});
stage.addEventListener('click',event=>{
  if(slide || (suppressSwipeClick && event.detail>0)){
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
stage.addEventListener('focusin',render);
stage.addEventListener('focusout',()=>requestAnimationFrame(render));
document.addEventListener('keydown',e=>{
  if(page<0||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape')el('exit').click();
  else if(e.key==='ArrowLeft'&&page>0)el('prev').click();
  else if(e.key==='ArrowRight'&&page<pageCount-1)el('next').click();
  else return;
  e.preventDefault();
});
function loadImage(src){
  const image=new Image();image.src=new URL('../assets/images/'+src,import.meta.url);
  return image.decode().then(()=>image);
}
async function start(){
  [glyphs,linkGlyphs,paper,previous,next,exit]=await Promise.all([
    fetch(new URL('../assets/fonts/atlas-eight.json',import.meta.url), {cache:'no-cache'}).then(response=>response.json()),
    fetch(new URL('../assets/fonts/atlas-five.json',import.meta.url), {cache:'no-cache'}).then(response=>response.json()),
    ...['parchment.png','previous.png','next.png','exit.png'].map(loadImage)
  ]);
  buttonFace=createButtonFaceGenerator(exit);
  if(isBook){
    await Promise.all(Array.from(document.querySelectorAll('#book img'),async portrait=>{
      const landscape=new Image();
      landscape.src=portrait.dataset.landscape || portrait.src;
      await Promise.all([portrait.decode(),landscape.decode()]);
      illustrations.set(portrait,landscape);
    }));
  }
  const saved=history.state?.atlasPage;
  const first=!isBook && location.hash==='#library'?1:0;
  const matches=sections.filter((_,i)=>sectionTitles[i]===history.state?.atlasTitle);
  const section=matches[history.state?.occurrence];
  const fallback=Number.isInteger(saved)?Math.max(isBook?0:-1,Math.min(saved,pageCount-1)):first;
  show(section?sections.indexOf(section):fallback);
  resize();viewport.observe(resize);
  document.addEventListener('visibilitychange',syncLinkAnimation);
  reducedMotion.addEventListener('change',syncLinkAnimation);
}
start().catch(()=>{stage.textContent='The atlas could not load. Reload this page to try again.'});
