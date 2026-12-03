export interface WalkoutCardDetails {
  subject:string;
  description:string;
  date:string;
  weight:string;
  rank:string;
}

function lines(ctx:CanvasRenderingContext2D,text:string,width:number,limit:number){
  const words=text.trim().split(/\s+/);
  const result:string[]=[];
  let line='';
  for(const word of words){
    const next=line?`${line} ${word}`:word;
    if(!line||ctx.measureText(next).width<=width){line=next;continue;}
    result.push(line);line=word;
    if(result.length===limit)break;
  }
  if(line&&result.length<limit)result.push(line);
  else if(line)result[limit-1]+='…';
  return result.map(value=>{
    if(ctx.measureText(value).width<=width)return value;
    const chars=Array.from(value.replace(/…$/,''));
    while(chars.length&&ctx.measureText(`${chars.join('')}…`).width>width)chars.pop();
    return `${chars.join('')}…`;
  });
}

export function paintWalkoutCard(ctx:CanvasRenderingContext2D,crest:string,foil:string,details?:WalkoutCardDetails,artwork?:CanvasImageSource){
  const width=ctx.canvas.width,height=ctx.canvas.height;
  ctx.setTransform(width/400,0,0,height/600,0,0);
  const ink=ctx.createLinearGradient(0,0,400,600);
  ink.addColorStop(0,'#233340');ink.addColorStop(.56,'#101a23');ink.addColorStop(1,'#182a35');
  ctx.fillStyle=ink;ctx.fillRect(0,0,400,600);
  ctx.strokeStyle=foil;ctx.lineWidth=2;
  if(artwork)ctx.drawImage(artwork,0,0,400,600);
  else ctx.strokeRect(19,19,362,562);
  ctx.textAlign='center';ctx.textBaseline='middle';
  const contentWidth=artwork?280:318;
  const text=(value:string,y:number,font:string,color:string,max=contentWidth)=>{
    ctx.font=font;ctx.fillStyle=color;ctx.fillText(value,200,y,max);
  };
  const crestY=details?88:245, radius=details?35:72;
  ctx.beginPath();ctx.moveTo(200,crestY-radius);ctx.lineTo(200+radius,crestY);
  ctx.lineTo(200,crestY+radius);ctx.lineTo(200-radius,crestY);ctx.closePath();ctx.stroke();
  text(crest,crestY,details?'700 24px Arial':'700 52px Arial','#f4e9d6',radius*1.45);
  if(!details){text('CIJFERREVEAL',498,'700 17px Arial',foil);return;}

  text(details.rank.toLocaleUpperCase('nl-NL'),148,'700 18px Arial',foil);
  ctx.font='700 30px Arial';
  lines(ctx,details.subject,contentWidth,2).forEach((line,i)=>text(line,343+i*34,'700 30px Arial','#fff7e8'));
  ctx.font='500 23px Arial';
  lines(ctx,details.description,contentWidth,2).forEach((line,i)=>text(line,424+i*27,'500 23px Arial','#d4e2ea'));
  ctx.beginPath();ctx.moveTo(60,491);ctx.lineTo(340,491);ctx.stroke();
  text([details.date,details.weight&&`Weging ${details.weight}`].filter(Boolean).join('  ·  '),532,'600 21px Arial','#e0e8ed');
}
