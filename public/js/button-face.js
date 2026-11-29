// Keep one sample per source pixel: a colour that occurs twice is twice as likely.
export function createButtonFaceGenerator(sprite){
  const source=document.createElement('canvas');
  const {width,height}=sprite;
  source.width=width;
  source.height=height;
  const context=source.getContext('2d');
  context.drawImage(sprite,0,0);
  const data=context.getImageData(0,0,width,height).data;
  const pixels=new Uint32Array(data.buffer);
  const shadow=[],highlight=[],face=[],behindText=[];
  const isLetter=i=>{
    const rgb=(data[i*4]<<16)|(data[i*4+1]<<8)|data[i*4+2];
    return rgb===0xe3a234 || rgb===0x000000; // Gold lettering and its black shadow.
  };
  let left=width,right=-1,top=height,bottom=-1;
  for(let i=0;i<pixels.length;i++){
    if(!isLetter(i))continue;
    const x=i%width,y=Math.floor(i/width);
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  function region(x,y,targetWidth){
    // The top-left and bottom-right corners belong to the shadow in EXIT.
    if(x===0 || y===height-1)return shadow;
    if(y===0 || x===targetWidth-1)return highlight;
    if(x>=left && x<=targetWidth-(width-right) && y>=top && y<=bottom)return behindText;
    return face;
  }
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const i=y*width+x;
      if(isLetter(i))continue;
      region(x,y,width).push(pixels[i]);
    }
  }

  const cache=new Map();
  return function buttonFace(targetWidth){
    if(cache.has(targetWidth))return cache.get(targetWidth);
    const canvas=document.createElement('canvas');
    canvas.width=targetWidth;canvas.height=height;
    const brush=canvas.getContext('2d');
    const image=brush.createImageData(targetWidth,height);
    const output=new Uint32Array(image.data.buffer);
    // Fixed seed per width. Resizing, repainting, and navigation give the same face.
    let seed=(0x41544c53 ^ targetWidth)>>>0;
    for(let y=0;y<height;y++){
      for(let x=0;x<targetWidth;x++){
        const samples=region(x,y,targetWidth);
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        output[y*targetWidth+x]=samples[Math.floor(seed/4294967296*samples.length)];
      }
    }
    brush.putImageData(image,0,0);
    cache.set(targetWidth,canvas);
    return canvas;
  };
}
