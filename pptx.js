(function(root){
"use strict";
const X='http://schemas.openxmlformats.org', rel=X+'/officeDocument/2006/relationships';
const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const encode=s=>new TextEncoder().encode(s);
const decode=s=>new TextDecoder().decode(s);
const base64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hex=s=>s.slice(1);
function zip(entries){
 const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc=bytes=>{let c=0xffffffff;for(const v of bytes)c=table[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
 const parts=[],central=[];let offset=0,total=0;
 for(const [name,data0] of Object.entries(entries)){const data=typeof data0==='string'?encode(data0):data0,n=encode(name),sum=crc(data);
  const h=new Uint8Array(30+n.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);h.set(n,30);
  const ch=new Uint8Array(46+n.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,sum,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);ch.set(n,46);
  parts.push(h,data);central.push(ch);offset+=h.length+data.length;total+=ch.length;
 }
 const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,total,true);ev.setUint32(16,offset,true);
 const out=new Uint8Array(offset+total+22);let o=0;for(const p of [...parts,...central,end]){out.set(p,o);o+=p.length}return out;
}
function build(graphs,{mono=false,project='Code to Flow'}={}){
 if(!graphs.length)throw Error('No charts to export.');
 const engine=root.FlowEngine||require('./engine.js');
 const base=root.PPTX_BASE; if(!base)throw Error('Presentation template missing.');
 let entries=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,base64(v)]));
 const maxW=Math.max(560,...graphs.map(g=>g.width+80)),maxH=Math.max(650,...graphs.map(g=>g.height+100));
 // Portrait or landscape custom canvases preserve readability of entire event stacks.
 // Scale only when necessary to keep slides within the PowerPoint 56-inch limit.
 const factor=Math.min(1,5200/maxW,5200/maxH);
 const unit=9525*factor,emu=v=>Math.round(v*unit),width=emu(maxW),height=emu(maxH);
 const color=v=>'<a:srgbClr val="'+hex(v)+'"/>';
 const solid=v=>'<a:solidFill>'+color(v)+'</a:solidFill>';
 const geom=k=>({oval:"ellipse",terminal:'roundRect',decision:'flowChartDecision',io:'flowChartInputOutput',function:'flowChartPredefinedProcess',preparation:'flowChartPreparation',connector:'ellipse'})[k]||'rect';
 const xfrm=(x,y,w,h,flip='')=>'<a:xfrm'+flip+'><a:off x="'+emu(x)+'" y="'+emu(y)+'"/><a:ext cx="'+Math.max(0,emu(w))+'" cy="'+Math.max(0,emu(h))+'"/></a:xfrm>';
 const body=(lines,size,fill,bold=false,align='ctr')=>'<p:txBody><a:bodyPr wrap="none" anchor="ctr" lIns="0" rIns="0" tIns="0" bIns="0"/><a:lstStyle/>'+lines.map(l=>'<a:p><a:pPr algn="'+align+'"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr><a:r><a:rPr lang="en-US" sz="'+Math.max(100,Math.round(size*75*factor))+'"'+(bold?' b="1"':'')+'>'+solid(fill)+'<a:latin typeface="Arial"/></a:rPr><a:t>'+esc(l)+'</a:t></a:r><a:endParaRPr lang="en-US"/></a:p>').join('')+'</p:txBody>';
 let ids=[],rels=[],overrides=[];
 graphs.forEach((g,index)=>{
  let sid=2;const nodeIds=Object.fromEntries(g.nodes.map(n=>[n.id,sid++]));
  const offsetX=(maxW-g.width)/2,offsetY=g.classroom?50:70;
  const box=(id,name,x,y,w,h,kind,lines,style,size=16,bold=false,noFill=false)=>'<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr'+(noFill?' txBox="1"':'')+'/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="'+geom(kind)+'"><a:avLst>'+(kind==='terminal'?'<a:gd name="adj" fmla="val '+Math.round(engine.TERMINAL_ROUNDING*100000)+'"/>':'')+'</a:avLst></a:prstGeom>'+(noFill?'<a:noFill/><a:ln><a:noFill/></a:ln>':solid(style.fill)+'<a:ln w="'+Math.max(12700,emu(1.5))+'">'+solid(style.stroke)+(style.dashed?'<a:prstDash val="dash"/>':'')+'</a:ln>')+'</p:spPr>'+body(lines,size,style.text,bold)+'</p:sp>';
  const label=(name,x,y,w,h,lines,size,bold=false,textColor='#222222')=>box(sid++,name,x,y,w,h,'process',lines,{text:textColor},size,bold,true);
  const lines=[];
  for(const edge of g.edges){
   const ps=engine.displayPoints(g,edge);
   for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i],first=i===1,last=i===ps.length-1;
    const xa=a.x+offsetX,ya=a.y+offsetY,xb=b.x+offsetX,yb=b.y+offsetY;
    const flip=(xb<xa?' flipH="1"':'')+(yb<ya?' flipV="1"':'');
    const anchor=(q,which)=>{if(!q.node)return '';const n=g.nodes.find(n=>n.id===q.node);const idx=((n.kind==='connector')?{top:0,left:2,bottom:4,right:6}:{top:0,left:1,bottom:2,right:3})[q.side]??0;return '<a:'+which+'Cxn id="'+nodeIds[q.node]+'" idx="'+idx+'"/>';};
    lines.push('<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="'+sid+++'" name="Flow connector"/><p:cNvCxnSpPr>'+(first?anchor(edge.points[0],'st'):'')+(last?anchor(edge.points[edge.points.length-1],'end'):'')+'</p:cNvCxnSpPr><p:nvPr/></p:nvCxnSpPr><p:spPr>'+xfrm(Math.min(xa,xb),Math.min(ya,yb),Math.abs(xb-xa),Math.abs(yb-ya),flip)+'<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="'+Math.max(12700,emu(edge.style==='loop'?2.6:1.5))+'">'+solid(engine.edgeColor(edge,mono))+(edge.style==='listener'||edge.style==='call'||edge.unreachable?'<a:prstDash val="dash"/>':'')+(last&&engine.arrowEnd(g,edge)?'<a:tailEnd type="'+(g.technical?'arrow':'triangle')+'" w="med" len="med"/>':'')+'</a:ln></p:spPr></p:cxnSp>');
   }
   for(const l of engine.edgeLabels(g,edge)){const p=l.position,w=Math.max(80,l.text.length*8+12);lines.push(label(l.kind==='loop'?'Loop back label':'Branch label',p.x+offsetX-w/2,p.y+offsetY-10,w,22,[l.text],13,true,engine.edgeColor(edge,mono)))}
  }
  for(const j of g.junctions||[])lines.push(box(sid++,'Flow merge',j.x+offsetX-3,j.y+offsetY-3,6,6,'oval',[],{fill:'#222222',stroke:'#222222',text:'#222222'},10));
  const shapes=g.nodes.map(n=>{const style={...engine.nodePalette(n,mono),dashed:!!n.unreachable};const {lines:ls,size}=engine.textLayout(n);return box(nodeIds[n.id],n.kind+': '+n.label,n.x+offsetX,n.y+offsetY,n.w,n.h,n.kind,ls,style,size,!g.classroom&&n.kind==='terminal')});
  const header=g.classroom?'':label('Script title',25,14,maxW-50,45,[g.title],23,true);
  const slide=index+1;
  entries['ppt/slides/slide'+slide+'.xml']=xml('<p:sld xmlns:a="'+X+'/drawingml/2006/main" xmlns:p="'+X+'/presentationml/2006/main" xmlns:r="'+rel+'"><p:cSld name="'+esc(g.title)+'"><p:bg><p:bgPr>'+solid('#ffffff')+'<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'+lines.join('')+shapes.join('')+header+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>');
  entries['ppt/slides/_rels/slide'+slide+'.xml.rels']=xml('<Relationships xmlns="'+X+'/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/slideLayout" Target="../slideLayouts/slideLayout7.xml"/></Relationships>');
  ids.push('<p:sldId id="'+(255+slide)+'" r:id="rId'+(6+slide)+'"/>');
  rels.push('<Relationship Id="rId'+(6+slide)+'" Type="'+rel+'/slide" Target="slides/slide'+slide+'.xml"/>');
  overrides.push('<Override PartName="/ppt/slides/slide'+slide+'.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
 });
 const replace=(path,re,val)=>{entries[path]=(typeof entries[path]==="string"?entries[path]:decode(entries[path])).replace(re,val)};
 replace('ppt/presentation.xml',/<p:sldIdLst>[\s\S]*?<\/p:sldIdLst>/,'<p:sldIdLst>'+ids.join('')+'</p:sldIdLst>');
 replace('ppt/presentation.xml',/<p:sldSz[^>]*\/>/,'<p:sldSz cx="'+width+'" cy="'+height+'" type="custom"/>');
 replace('ppt/_rels/presentation.xml.rels',/<Relationship Id="rId7"[^>]*\/>/,rels.join(''));
 replace('[Content_Types].xml',/<Override PartName="\/ppt\/slides\/slide1.xml"[^>]*\/>/,overrides.join(''));
 replace('docProps/core.xml',/<dc:title\s*\/>|<dc:title>[^<]*<\/dc:title>/,'<dc:title>'+esc(project)+'</dc:title>');
 replace('docProps/app.xml',/<Slides>\d+<\/Slides>/,'<Slides>'+graphs.length+'</Slides>');
 return zip(entries);
}
root.FlowPptx={build};
if(typeof module!=='undefined')module.exports={build};
})(typeof window!=='undefined'?window:globalThis);
