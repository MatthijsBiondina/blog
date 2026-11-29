// Rows describe successive moments on the same page. The stack is listed top first.
export function turnDiagram(figure,actions,render,reducedMotion){
  const rows=Array.from(figure.querySelectorAll('li'));
  const status=document.createElement('figcaption');
  const button=document.createElement('button');
  figure.append(status);
  actions.append(button);
  let step=0,started=0,frame=0;
  function state(row){
    return {stack:(row.dataset.stack||'').split(' ').filter(Boolean),extras:Array.from(row.dataset.extra||'')};
  }
  function stackLabel(id){
    if(id==='H')return 'Hive Mind trigger';
    return id==='A'?'A original':id+' copy';
  }
  function update(){
    const row=rows[step],{stack,extras}=state(row);
    rows.forEach((item,i)=>{item.hidden=i!==step});
    status.textContent='Spell stack, top first: '+(stack.map(stackLabel).join(', ')||'empty')+
      '. Turn timeline: '+['A current',...extras.map(id=>id+' extra'),'B regular'].join(', ')+'.';
    button.textContent=row.dataset.action||'';
    button.hidden=!row.dataset.action || figure.closest('section').hidden;
  }
  button.onclick=()=>{
    if(step>=rows.length-1)return;
    step++;
    started=performance.now();
    update();
    if(button.hidden)document.getElementById('next').focus({preventScroll:true});
    cancelAnimationFrame(frame);
    function animate(){
      render();
      if(!reducedMotion.matches && performance.now()-started<360)frame=requestAnimationFrame(animate);
    }
    animate();
  };
  function layout(width,tools){
    const {rect,lettering,small,wrapLines,drawActionButton}=tools;
    const row=rows[step],{stack,extras}=state(row);
    const leftWidth=width<200?60:86;
    const split=leftWidth+7;
    const tile=Math.floor((width-split)/6);
    const lines=wrapLines(row.textContent,width);
    // Keep the panels in place while the question changes to its answer.
    const lineCount=Math.max(...rows.map(item=>wrapLines(item.textContent,width).length));
    const ink='#592818',dark='#382015',gold='#ffe19a',rule='#925134';
    return {height:77+lineCount*10+20,gap:4,draw(x,y){
      small('SPELL STACK',x,y,dark);
      small('TURN TIMELINE',x+split,y,dark);
      rect(x,y+8,leftWidth,1,rule);rect(x+split,y+8,width-split,1,rule);
      small('RESOLVES NEXT',x,y+12,ink);
      small('NOW  + EXTRA  REG',x+split,y+12,ink);
      const end=x+width-1;
      rect(end-6,y+2,6,1,ink);rect(end-2,y+1,1,3,ink);
      const phase=reducedMotion.matches?1:Math.min(1,(performance.now()-started)/360);
      const motion=started?1-(1-phase)**3:1;
      stack.forEach((id,i)=>{
        const top=y+21+i*12;
        rect(x,top,leftWidth,11,i===0?'#674027':'#b58c48');
        small(id==='H'?'HIVE TRIGGER':stackLabel(id).toUpperCase(),x+2,top+3,i===0?gold:dark);
      });
      if(!stack.length)small('EMPTY',x+2,y+24,ink);
      const previous=step?state(rows[step-1]).extras:[];
      const inserting=extras.length>previous.length;
      const turns=['now',...extras,'regular'];
      // Draw the inserted turn last; older turns slide one slot to the right.
      function token(id,i){
        let slot=i;
        if(inserting && i>=2)slot-=1-motion;
        const tx=x+split+Math.round(slot*tile);
        const ty=y+22+(inserting && i===1?Math.round((1-motion)*14):0);
        const current=id==='now',regular=id==='regular';
        const name=current?'A':regular?'B':id;
        rect(tx,ty,tile-2,23,current?'#592818':i===1&&!regular?'#925134':'#b58c48');
        const color=current||i===1&&!regular?gold:dark;
        lettering(name,tx+Math.floor((tile-6)/2),ty+3,color);
        const full=current?'CURRENT':regular?'REGULAR':'EXTRA';
        const compact=current?'NOW':regular?'REG':'+';
        const label=tools.smallWidth(full)<=tile-4?full:compact;
        small(label,tx+Math.floor((tile-2-tools.smallWidth(label))/2),ty+14,color);
      }
      turns.forEach((id,i)=>{if(i!==1)token(id,i)});
      token(turns[1],1);
      if(row.dataset.rule)small('RULE '+row.dataset.rule,x+split+tile,y+49,ink);
      const textTop=y+74;
      const emphasis=row.querySelector('strong')?.textContent;
      const markStart=emphasis?row.textContent.indexOf(emphasis):-1;
      let offset=0;
      for(const [i,line] of lines.entries()){
        let cursor=x;
        for(const char of line){
          const marked=emphasis && offset>=markStart && offset<markStart+emphasis.length;
          cursor=lettering(char,cursor,textTop+i*10,marked?'#211402':ink);
          offset++;
        }
        offset++;
      }
      if(row.dataset.action){
        const by=textTop+lineCount*10+3;
        drawActionButton(button,row.dataset.action,x,by);
      }
    }};
  }
  return {layout,refresh(active){
    if(!active){step=0;started=0;cancelAnimationFrame(frame)}
    update();
  }};
}
