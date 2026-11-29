export function drawIllustration(rect, page) {
  function path(points,color){
    for (let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      const steps=Math.max(Math.abs(bx-ax), Math.abs(by-ay));
      for(let j=0;j<=steps;j++){
        rect(Math.round(ax+(bx-ax)*j/steps), Math.round(ay+(by-ay)*j/steps),1,1,color);
      }
    }
  }
   const ink='#59451e',shade='#99783b',light='#e6c46f';
   if(page===0){
   for(let j=0;j<3;j++)path([[5,100+j*3],[25,89+j*3],[52,97+j*3],[73,92+j*3],[97,102+j*3],[122,91+j*3],[173,85+j*3]],shade);
   for(const [x,y] of [[18,73],[29,69],[38,78],[143,70],[151,63],[160,72],[134,79]]){for(let k=0;k<3;k++)path([[x-3-k,y+k*3],[x,y-7+k*3],[x+3+k,y+k*3]],ink);rect(x,y+6,1,5,ink)}
   rect(61,62,57,25,ink);rect(64,64,51,21,shade);
   for(const [x,y] of [[55,48],[100,40],[76,30]]){rect(x,y,15,40,ink);rect(x+2,y+2,10,36,shade);for(let a=0;a<3;a++)rect(x+a*6,y-4,3,5,ink);rect(x+6,y+9,3,8,ink)}
   rect(82,72,9,15,ink);path([[84,89],[72,97],[79,103],[60,115]],ink);rect(82,12,1,18,ink);rect(83,12,13,6,'#8f391e');
   }else if(page===1){
   for(let n=0;n<2;n++){const x=27+n*63;rect(x,34,63,57,ink);rect(x+3,30,58,55,light);for(let j=0;j<7;j++)path([[x+7,41+j*5],[x+23,39+j*5],[x+52,42+j*5]],shade)}rect(88,34,3,54,ink);rect(108,80,5,15,'#973d20')
   }else{
   for(let k=0;k<5;k++){rect(47+k*10,73-k*9,12,6,ink);rect(48+k*10,72-k*9,12,3,shade)}
   for(let k=0;k<7;k++){rect(90+k*5,42-k*4,8,13-k,ink);rect(91+k*5,42-k*4,6,7,light)}
   rect(87,80,26,17,ink);rect(92,75,16,6,ink);rect(91,83,6,10,shade)}
}
