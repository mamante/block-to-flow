(function(root){
"use strict";
const human=s=>String(s||'').replace(/^v5_/,'').replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
const children=(n,t)=>n?.children?.filter(c=>!t||c.tag===t)||[];
const child=(n,t)=>children(n,t)[0];
const field=(n,k)=>children(n,'field').find(x=>x.attrs.name===k)?.text||'';
const named=(n,t,k)=>children(n,t).find(x=>x.attrs.name===k);
const sub=(n,t,k)=>{const c=named(n,t,k);return child(c,'block')||child(c,'shadow')};
const type=n=>n?.attrs?.type||'';
const next=n=>child(child(n,'next'),'block');
const direction=s=>({fwd:'forward',rev:'reverse',forward:'forward',reverse:'reverse',left:'left',right:'right',brake:'brake',coast:'coast',hold:'hold'})[s]||s;
const cap=s=>String(s||'').replace(/^./,c=>c.toUpperCase());
const norm=e=>({tag:e.localName,attrs:Object.fromEntries(Array.from(e.attributes).map(a=>[a.name,a.value])),text:e.children.length?'':e.textContent,children:Array.from(e.children).map(norm)});
function read(text){
 let data;try{data=JSON.parse(text)}catch{throw Error('This does not appear to be a VEXcode Blocks project (invalid JSON).')}
 if(!data||typeof data.workspace!=='string'||data.mode&&data.mode!=='Blocks'||data.platform&&data.platform!=='V5')throw Error('Choose a VEXcode V5 Blocks (.v5blocks) project.');
 if(/<!DOCTYPE|<!ENTITY/i.test(data.workspace))throw Error('Unsupported workspace XML.');
 const doc=new DOMParser().parseFromString(data.workspace,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.localName!=='xml')throw Error('The project workspace XML could not be read.');
 return parseWorkspace(norm(doc.documentElement),data);
}
function parseWorkspace(tree,data={}){
 const warning=new Set(), variables={};
 for(const v of children(child(tree,'variables'),'variable')) variables[v.attrs.id]=v.text;
 const disabled=n=>n?.attrs?.disabled==='true'||n?.attrs?.enabled==='false';
 const variable=(n,k='VAR')=>{const v=named(n,'field',k);return v?.text||variables[v?.attrs.id]||'variable'};
 function expr(n){
  if(!n)return '…';const t=type(n),f=k=>field(n,k),v=k=>expr(sub(n,'value',k));
  if(/^math_(number|positive_number|whole_number|integer|angle)$/.test(t))return f('NUM')||'0';
  if(t==='text'||t==='comment_text')return t==='text'?'"'+f('TEXT')+'"':f('comment');
  if(t==='variables_get')return variable(n);
  if(t==='logic_boolean')return f('BOOL').toLowerCase();
  if(t==='logic_negate')return 'not ('+v('BOOL')+')';
  if(t==='math_arithmetic'||t==='logic_compare'||t==='logic_operation'){
   const op=({ADD:'+',MINUS:'−',MULTIPLY:'×',DIVIDE:'÷',POWER:'^',EQ:'=',NEQ:'≠',LT:'<',LTE:'≤',GT:'>',GTE:'≥',AND:'and',OR:'or'})[f('OP')]||f('OP');
   return '('+v('A')+' '+op+' '+v('B')+')';
  }
  if(t==='math_random_int')return 'random '+v('FROM')+' to '+v('TO');
  if(/bumper|limit/.test(t)&&/pressed|pressing/.test(t))return (f('BUMPER')||f('LIMIT')||f('SENSOR')||'switch')+' pressed';
  if(t==='argument_reporter_string_number'||t==='argument_reporter_boolean')return f('VALUE');
  const vals=children(n,'value').map(x=>x.attrs.name+': '+expr(child(x,'block')||child(x,'shadow')));
  const fields=children(n,'field').map(x=>x.text);
  if(!/^v5_(sensing|sensor|operator|operators)_/.test(t))warning.add('Expression shown using its original block type: '+t);
  return human(t.replace(/^v5_(sensing|sensor|operator|operators)_/,''))+(fields.concat(vals).length?' ('+fields.concat(vals).join(', ')+')':'');
 }
 function statement(n){
  const t=type(n),f=k=>field(n,k),v=k=>expr(sub(n,'value',k)),body=k=>seq(sub(n,'statement',k)),main=()=>body('SUBSTACK'), vals=()=>children(n,'value').map(x=>human(x.attrs.name).toLowerCase()+': '+expr(child(x,'block')||child(x,'shadow'))), fields=()=>children(n,'field').filter(x=>!x.attrs.name.includes('mutator')).map(x=>x.text);
  const result=(kind,label,extra={})=>({kind,label,source:t,original:n,...extra});
  switch(t){
   case 'v5_other_comment':return result('comment',v('COMMENT'));
   case 'v5_motion_spin':return result('process','Spin '+f('MOTOR')+' '+direction(f('DIRECTION')));
   case 'v5_motion_stop_motor':return result('process','Stop '+f('MOTOR'));
   case 'v5_control_wait':return result('process','Wait '+v('DURATION')+' seconds');
   case 'v5_control_stop_project':return result('stop','Stop project');
   case 'v5_screen_clear_all_rows':return result('io','Clear screen');
   case 'v5_screen_set_cursor':return result('io','Set cursor: row '+v('ROW')+', column '+v('COLUMN'));
   case 'v5_screen_cursor_next_row':return result('io','Move cursor to next row');
   case 'v5_screen_print':return result('io','Print '+v('DATA')+(f('andsetcursortonextrow_mutator')==='true'?' · next row':''));
   case 'v5_control_repeat':return result('repeat','Repeat '+v('TIMES')+' times',{count:v('TIMES'),body:main()});
   case 'v5_control_forever':return result('forever','Forever',{body:main()});
   case 'v5_control_repeat_until':case 'v5_control_repeatUntil':return result('until',v('CONDITION')+'?',{body:main()});
   case 'v5_control_wait_until':case 'v5_control_waitUntil':return result('until',v('CONDITION')+'?',{body:[result('process','Wait and check again')]});
   case 'v5_control_if':case 'v5_control_if_else':case 'v5_control_ifelse':return result('if',v('CONDITION')+'?',{yes:main(),no:body('SUBSTACK2')});
   case 'controls_if':{
    const branches=children(n,'value').filter(x=>/^IF\d+$/.test(x.attrs.name));let no=body('ELSE');
    for(let i=branches.length-1;i>=0;i--){const k=branches[i].attrs.name.slice(2);no=[result('if',v('IF'+k)+'?',{yes:body('DO'+k),no})]}return no[0]||result('unknown','Unrecognized conditional');
   }
   case 'controls_repeat_ext':return result('repeat','Repeat '+v('TIMES')+' times',{count:v('TIMES'),body:body('DO')});
   case 'variables_set':return result('process','Set '+variable(n)+' to '+v('VALUE'));
   case 'math_change':return result('process','Change '+variable(n)+' by '+v('DELTA'));
   case 'v5_variables_set':return result('process','Set '+variable(n)+' to '+v('VALUE'));
  }
  if(/^(v5_)?(procedures_call|myblocks_call|my_block_call)/.test(t))return result('function','Call '+(child(n,'mutation')?.attrs.name||f('NAME')||human(t))+(vals().length?' ('+vals().join(', ')+')':''));
  if(/^v5_(drivetrain|motion|screen|sound|pneumatic)_/.test(t)&&!children(n,'statement').length){
   warning.add('Check automatically formatted command: '+t);return result(t.startsWith('v5_screen')?'io':'process',cap(human(t.replace(/^v5_(drivetrain|motion|screen|sound|pneumatic)_/,'')))+(fields().concat(vals()).length?' · '+fields().concat(vals()).join(' · '):''));
  }
  warning.add('Unsupported block shown for review: '+t);
  return result('unknown','Review: '+human(t)+(fields().concat(vals()).length?' · '+fields().concat(vals()).join(' · '):'')+(children(n,'statement').length?' (nested logic not converted)':''));
 }
 let count=0;
 function seq(n){
  const a=[];while(n){if(++count>2500)throw Error('This project is too large for the first version (2,500 block limit).');if(!disabled(n))a.push(statement(n));n=next(n)}return a;
 }
 const scripts=[];
 for(const n of children(tree,'block')){
  if(disabled(n))continue;
  const t=type(n), f=k=>field(n,k);let title,trigger;
  if(t==='v5_events_when_started'){title='When started';trigger='Start'}
  else if(t==='v5_events_when_bumper'){title='Bumper event';trigger='When '+f('BUMPER')+' '+f('EVENTTYPE')}
  else if(t==='v5_events_when_limit'){title='Limit switch event';trigger='When '+f('LIMIT')+' '+f('EVENTTYPE')}
  else if(t.startsWith('v5_events_')){title=cap(human(t.replace('v5_events_','')));trigger=title+' '+children(n,'field').map(x=>x.text).join(' ');warning.add('Check event label: '+t)}
  else if(/(procedures_def|myblocks_def|my_block_def)/.test(t)){title='My Block: '+(f('NAME')||child(n,'mutation')?.attrs.name||'custom block');trigger=title}
  else {warning.add('Detached top-level block stack ignored: '+t);continue}
  const statements=(next(n)?seq(next(n)):seq(sub(n,'statement','STACK')||sub(n,'statement','SUBSTACK')));
  scripts.push({title,trigger,source:t,statements});
 }
 if(!scripts.length)throw Error('No executable event or custom-block stacks were found.');
 scripts.sort((a,b)=>(b.source==='v5_events_when_started')-(a.source==='v5_events_when_started'));
 return {scripts,warnings:[...warning],version:data.fileFormat||'',devices:data.robotConfig?.map(x=>x.name)||[]};
}
const W=290,GAP=38, joinGap=32;
// Half the shorter side gives a capsule with fully rounded ends.
const TERMINAL_ROUNDING=.5;
const LOOP_LABEL="Loop back";
function wrap(text,max=32){const lines=[];for(const p of String(text).split('\n')){let line='';for(let w of p.split(/\s+/)){while(w.length>max){if(line){lines.push(line);line=''}lines.push(w.slice(0,max));w=w.slice(max)}if(!w)continue;if(line&&line.length+w.length+1>max){lines.push(line);line=w}else line+=(line?' ':'')+w}lines.push(line)}return lines}
// Shared, conservative text metrics for native shapes and SVG. These are not
// font rasterization; they allow predictable fitting without external fonts.
const charWidth=c=>/[\s]/.test(c)?.34:/[ilI1!|.,:;'`]/.test(c)?.36:/[MW@%#&]/.test(c)?.98:/[A-Z0-9]/.test(c)?.71:c.codePointAt(0)>127?.95:.62;
function textWidth(s,size){return Array.from(s).reduce((a,c)=>a+charWidth(c)*size,0)}
const textSpace=k=>({decision:[.58,.42],terminal:[.80,.62],io:[.78,.82],function:[.80,.83],preparation:[.74,.74],connector:[.76,.70]})[k]||[.88,.84];
function wrapWidth(text,max,size){
 const out=[];for(const row of String(text).split('\n')){
  let line='';for(const word of row.trim().split(/\s+/)){
   if(!word)continue;
   if(line&&textWidth(line+' '+word,size)>max){out.push(line);line=''}
   if(textWidth(word,size)<=max){line+=(line?' ':'')+word;continue}
   if(line){out.push(line);line=''}
   let part='';for(const c of Array.from(word)){if(part&&textWidth(part+c,size)>max){out.push(part);part=''}part+=c}line=part;
  }out.push(line)
 }return out.length?out:[''];
}
function shapeMetrics(kind,label,w,minHeight=62,fontSize=15){
 const [wf,hf]=textSpace(kind),lines=wrapWidth(label,Math.max(15,w*wf-8),fontSize);
 return {w,h:Math.max(minHeight,Math.ceil((lines.length*fontSize*1.18+8)/hf))};
}
function textLayout(n,label=n.label){
 const [wf,hf]=textSpace(n.kind),maxW=Math.max(12,n.w*wf-8),maxH=Math.max(12,n.h*hf-6);
 let size=n.fontSize||16,lines=wrapWidth(label,maxW,size);
 while(size>10&&(lines.length*size*1.18>maxH||lines.some(l=>textWidth(l,size)>maxW))){size=Math.max(10,size-.5);lines=wrapWidth(label,maxW,size)}
 const fits=lines.length*size*1.18<=maxH+.01&&lines.every(l=>textWidth(l,size)<=maxW+.01);
 return {lines,size,lineH:size*1.18,fits};
}
function formatSeq(seq,options){
 const out=[];let notes=[];
 for(const b of seq){
  if(b.kind==='comment'){notes.push(b.label);continue}
  if(!options.screen&&b.source?.startsWith('v5_screen_'))continue;
  let q={...b,notes:[...(b.notes||[]),...notes]};notes=[];
  if(q.body)q.body=formatSeq(q.body,options);if(q.yes)q.yes=formatSeq(q.yes,options);if(q.no)q.no=formatSeq(q.no,options);
  out.push(q)
 }return out;
}
function span(seq){let width=W;for(const b of seq){if(b.kind==='if')width=Math.max(width,2*Math.max(span(b.yes),span(b.no))+90);else if(['repeat','until','forever'].includes(b.kind))width=Math.max(width,span(b.body)+150)}return width;}
function layout(script,options={screen:true}){
 const nodes=[],edges=[];let uid=0,loopId=0;const create=(kind,label,x,y,b={})=>{
  const w=kind==='decision'?W+20:kind==='terminal'?W-30:W;
  const {h}=shapeMetrics(kind,label,w,kind==='decision'?106:62,16);
  const n={id:'n'+(++uid),kind,label,x:x-w/2,y,w,h,source:b.source||'',notes:b.notes||[],original:b.original||null};nodes.push(n);return n;
 };
 const port=(node,side)=>({node:node.id,side});
 const point=(x,y)=>({x,y});
 const p=(a)=>{if(!a.node)return a;const n=nodes.find(q=>q.id===a.node);switch(a.side){case 'left':return {x:n.x,y:n.y+n.h/2};case 'right':return {x:n.x+n.w,y:n.y+n.h/2};case 'top':return {x:n.x+n.w/2,y:n.y};default:return {x:n.x+n.w/2,y:n.y+n.h}}};
 const line=(a,b,label='',via=[],arrow=true)=>{if(!a||!b)return;edges.push({points:[a,...via,b].map(q=>({...q})),label,arrow});};
 const chain=(from,n)=>line(from,port(n,'top'));
 function run(seq,cx,y,from){
  let current=from;let live=true;
  for(const b of seq){
   if(!live)break;
   if(b.kind==='if'){
    const dec=create('decision',b.label,cx,y,b);chain(current,dec);
    const wl=span(b.no),wr=span(b.yes),lx=cx-(wl+90)/2,rx=cx+(wr+90)/2;
    // Branch centers reserve both subtree widths; wider branch shifts the overall diagram.
    const by=y+dec.h+GAP+20;
    const startL=point(lx,by-20),startR=point(rx,by-20);
    line(port(dec,'left'),startL,'No',[point(lx,p(port(dec,'left')).y)],false);
    line(port(dec,'right'),startR,'Yes',[point(rx,p(port(dec,'right')).y)],false);
    const left=run(b.no,lx,by,startL),right=run(b.yes,rx,by,startR);
    if(!left.out&&!right.out){live=false;current=null;y=Math.max(left.y,right.y);continue}
    const mergeY=Math.max(left.y,right.y,by)+joinGap;
    const merge=point(cx,mergeY);
    if(left.out)line(left.out,merge,'',[point(lx,mergeY)],false);
    if(right.out)line(right.out,merge,'',[point(rx,mergeY)],false);
    current=merge;y=mergeY+GAP;
   }else if(['repeat','forever','until'].includes(b.kind)){
    const counter='Loop '+(++loopId)+' remaining';
    if(b.kind==='repeat'){const init=create('preparation','Set '+counter+' to '+b.count,cx,y,b);chain(current,init);current=port(init,'bottom');y+=init.h+GAP;}
    const dec=create(b.kind==='forever'?'process':'decision',b.kind==='repeat'?counter+' > 0?':b.kind==='forever'?'Repeat forever':b.label,cx,y,b);if(dec.kind==='decision')dec.variant='loop';chain(current,dec);
    const bodyY=y+dec.h+GAP+16,bodyStart=point(cx,bodyY-18);
    line(port(dec,'bottom'),bodyStart,b.kind==='repeat'?'Yes':b.kind==='until'?'No':'',[],false);
    const inner=run(b.body,cx,bodyY,bodyStart);let out=inner.out,bottom=inner.y;
    if(out&&b.kind==='repeat'){const update=create('process','Subtract 1 from '+counter,cx,bottom,b);chain(out,update);out=port(update,'bottom');bottom+=update.h+GAP;}
    const lane=span(b.body)/2+64,backX=cx-lane,exitX=cx+lane;
    if(out){const backY=Math.max(bottom,p(out).y+GAP);line(out,port(dec,'left'),'',[point(cx,backY),point(backX,backY),point(backX,p(port(dec,'left')).y)]);bottom=backY+16}
    if(b.kind==='forever'){current=null;live=false;y=bottom;continue}
    const exitY=Math.max(bottom,bodyY)+24;const ex=point(cx,exitY);
    line(port(dec,'right'),ex,b.kind==='repeat'?'No':'Yes',[point(exitX,p(port(dec,'right')).y),point(exitX,exitY)],false);
    current=ex;y=exitY+GAP;
   }else{
    const n=create(b.kind==='stop'?'terminal':b.kind,b.label,cx,y,b);chain(current,n);y+=n.h+GAP;current=port(n,'bottom');
    if(b.kind==='stop'){current=null;live=false}
   }
  }return {out:current,y};
 }
 const seq=formatSeq(script.statements,options);
 const start=create('terminal',script.trigger,0,0,{source:script.source});
 const end=run(seq,0,start.h+GAP,port(start,'bottom'));
 if(end.out){const n=create('terminal',script.source==='v5_events_when_started'?'End started script':script.source.startsWith('v5_events_')?'End event handler':'Return',0,end.y);chain(end.out,n)}
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 function bounds(x,y){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 for(const n of nodes){bounds(n.x,n.y);bounds(n.x+n.w,n.y+n.h)}
 for(const edge of edges)for(const q of edge.points){const v=p(q);bounds(v.x,v.y)}
 const dx=40-minX,dy=40-minY;for(const n of nodes){n.x+=dx;n.y+=dy}
 for(const e of edges)for(const q of e.points)if(!q.node){q.x+=dx;q.y+=dy}
 return {title:script.title,nodes,edges,width:maxX-minX+80,height:maxY-minY+80};
}

// Classroom overview: the compact path keeps executable action order, but omits
// display cursor/clear instructions and groups adjacent spin + wait operations.
function classroomSeq(seq,options){
 const out=[];let notes=[];
 for(const b of seq){
  if(b.kind==='comment'){notes.push(b.label);continue}
  if(!options.screen&&b.source?.startsWith('v5_screen_'))continue;
  if(!options.detail&&['v5_screen_clear_all_rows','v5_screen_set_cursor','v5_screen_cursor_next_row'].includes(b.source))continue;
  let q={...b,notes};notes=[];
  if(q.body)q.body=classroomSeq(q.body,options);
  if(q.yes)q.yes=classroomSeq(q.yes,options);if(q.no)q.no=classroomSeq(q.no,options);
  if(!options.detail&&q.source==='v5_screen_print'){
    q.label=q.label.replace(/^Print "(.*)"(?: · next row)?$/s,'Print $1');
  }
  if(q.kind==='stop')q.label='Program end';
  const previous=out[out.length-1];
  if(!options.detail&&previous?.source==='v5_motion_spin'&&q.source==='v5_control_wait'){
    previous.label+='; '+q.label;
    previous.source+=' + '+q.source;previous.notes.push(...q.notes);
    previous.original=[previous.original,q.original];continue;
  }
  out.push(q);
 }
 return out;
}
const CW=175,CDW=205,CH=86,CDH=124,CC=252,CR=139;
const eventLabel=s=>{
 let label=String(s.trigger||s.title).replace(/^When /i,'');
 label=label.replace(/\bBumper([A-Z0-9]+)\b/g,'Bumper Switch $1').replace(/\bLimitSwitch([A-Z0-9]+)\b/g,'Limit Switch $1');
 return label.replace(/[?]+$/,'')+'?';
};
function overview(project,options={screen:true,detail:false}){
 const nodes=[],edges=[],groups=[];let uid=0;
 const scripts=project.scripts, events=scripts.filter(s=>s.source.startsWith('v5_events_')&&s.source!=='v5_events_when_started');
 const addNode=(kind,label,x,y,b={},variant='')=>{
  const wrapAt=kind==='decision'?17:21,w=kind==='decision'?CDW:kind==='terminal'?CW-10:CW;
  const {h}=shapeMetrics(kind,label,w,kind==='decision'?CDH:CH,16);
  const n={id:'n'+(++uid),kind,label,x:x-w/2,y:y+Math.max(0,(CR-h)/2),w,h,source:b.source||'',notes:b.notes||[],original:b.original||null,variant,wrapAt,fontSize:17};
  nodes.push(n);return n;
 };
 const pt=(x,y)=>({x,y}),port=(n,side)=>({node:n.id,side}),find=n=>nodes.find(a=>a.id===n);
 const resolveHere=q=>q.node?resolve({nodes},q):q;
 const wire=(a,b,label='',via=[],arrow=true,style='')=>{if(!a||!b)return;edges.push({points:[a,...via,b].map(q=>({...q})),label,arrow,style});};
 const follow=(from,to,label='')=>{
  if(!from||!to)return;
  const A=resolveHere(from),B=resolveHere(to);
  if(Math.abs(A.x-B.x)<1){wire(from,to,label);return}
  // At a folded column boundary, a side-to-side elbow stays in the gutter.
  if(from.node&&to.node){
   const f=find(from.node),t=find(to.node);
   if(t.x>f.x){const mid=(f.x+f.w+t.x)/2;wire(port(f,'right'),port(t,'left'),label,[pt(mid,f.y+f.h/2),pt(mid,t.y+t.h/2)]);return}
  }
  const mid=(A.y+B.y)/2;wire(from,to,label,[pt(A.x,mid),pt(B.x,mid)]);
 };
 const literalRepeat=b=>b.kind==='repeat'&&/^\d+$/.test(String(b.count))&&Number(b.count)>0;
 const simple=b=>!['if','repeat','until','forever'].includes(b.kind);
 const supportsCompact=seq=>seq.filter(b=>b.kind==='repeat').length<=1&&seq.every(b=>simple(b)||(literalRepeat(b)&&b.body.every(simple)));
 let offset=0;const groupStarts=[];
 const nextColumn=(g)=>Math.ceil(g/CC)*CC;
 const normalStart=(s,x,y)=>addNode(s.source==='v5_events_when_started'?'terminal':s.source.startsWith('v5_events_')?'decision':'terminal',s.source==='v5_events_when_started'?'Program start':s.source.startsWith('v5_events_')?eventLabel(s):s.trigger,x,y,{source:s.source},s.source.startsWith('v5_events_')&&s.source!=='v5_events_when_started'?'event':'');
 function compact(s,seq,baseX,baseY){
  let cx=baseX,row=0,last=null,alive=true,peakX=baseX+CW/2,peakY=baseY;const maxRows=7;const returns=[];
  const make=(kind,label,b={},variant='')=>{const n=addNode(kind,label,cx,baseY+row*CR,b,variant);peakX=Math.max(peakX,n.x+n.w);peakY=Math.max(peakY,n.y+n.h);row+=Math.max(1,Math.ceil((n.h+15)/CR));return n;};
  const advance=()=>{cx+=CC;row=0;};
  const ensure=(limit=maxRows)=>{if(row>=limit)advance()};
  const start=normalStart(s,cx,baseY);peakY=Math.max(peakY,start.y+start.h);peakX=Math.max(peakX,start.x+start.w);row=Math.max(1,Math.ceil((start.h+15)/CR));last=start;
  const isEvent=start.kind==='decision';
  const connect=n=>{follow(port(last,'bottom'),port(n,'top'),last===start&&isEvent||last.variant==='loop'?'Yes':'');last=n;};
  if(isEvent){
   const left=start.x-24,top=start.y-19;
   wire(port(start,'left'),port(start,'top'),'No',[pt(left,start.y+start.h/2),pt(left,top),pt(start.x+start.w/2,top)],true,'listener');
  }
  for(const b of seq){
   if(!alive)break;
   if(literalRepeat(b)){
    // A known, positive repeat count runs its body at least once; the compact
    // classroom decision after the body is semantically equivalent.
    advance();row=1;let first=null,bodyBottom=baseY;
    const body=b.body.length?b.body:[{kind:'process',label:'No commands',source:b.source,notes:[]}];
    let bodyLive=true;
    for(const item of body){
     if(!bodyLive)break;
     if(row>=5){advance();row=1}const n=make(item.kind==='stop'?'terminal':item.kind,item.label,item);
     if(!first)first=n;connect(n);bodyBottom=Math.max(bodyBottom,n.y+n.h);
     if(item.kind==='stop'){bodyLive=false;alive=false}
    }
    if(!bodyLive)break;
    advance();row=2;
    const check=make('decision','Repeated loop '+b.count+' '+(String(b.count)==='1'?'time':'times')+'?',b,'loop');
    connect(check);
    const right=check.x+check.w+30,left=first.x-26,bottom=Math.max(bodyBottom,check.y+check.h)+38;
    wire(port(check,'right'),port(first,'left'),'No',[pt(right,check.y+check.h/2),pt(right,bottom),pt(left,bottom),pt(left,first.y+first.h/2)],true,'loop');
    returns.push({edge:edges.at(-1),left,right,bottom});peakX=Math.max(peakX,right);peakY=Math.max(peakY,bottom);
    // Continuation from the Yes exit is shown vertically below the decision.
    continue;
   }
   ensure();const n=make(b.kind==='stop'?'terminal':b.kind,b.label,b);
   if(last.variant==='loop')follow(port(last,'bottom'),port(n,'top'),'Yes'),last=n;
   else connect(n);
   if(b.kind==='stop')alive=false;
  }
  if(alive){
   ensure();const n=make('terminal',s.source==='v5_events_when_started'?'Main script complete':s.source.startsWith('v5_events_')?'Event handler complete':'Return',{source:s.source});
   if(last.variant==='loop')follow(port(last,'bottom'),port(n,'top'),'Yes'),last=n;
   else connect(n);
  }
  // Keep the red return below the full loop section, including its continuation.
  for(const r of returns){const lowest=Math.max(r.bottom,...nodes.filter(n=>n.x+n.w/2>=r.left&&n.x+n.w/2<=r.right).map(n=>n.y+n.h+38));r.edge.points[2].y=lowest;r.edge.points[3].y=lowest;peakY=Math.max(peakY,lowest)}
  return {start,width:peakX-baseX,height:peakY};
 }
 // For nested branching and conditional/dynamic loops retain the fully structured
 // algorithm, but embed its shapes into the same complete-program canvas.
 function structured(s,seq,baseX,baseY){
  const g=layout({...s,statements:seq,trigger:s.source==='v5_events_when_started'?'Program start':s.source.startsWith('v5_events_')?eventLabel(s):s.trigger},{screen:true});
  const minX=Math.min(...g.nodes.map(n=>n.x)),scale=.9,dx=baseX-CDW/2-minX*scale,dy=baseY-40*scale;
  const ids=new Map();
  for(const n of g.nodes){
   const isStart=n===g.nodes[0],event=isStart&&s.source.startsWith('v5_events_')&&s.source!=='v5_events_when_started';
   const kind=event?'decision':n.kind;
   const q={...n,id:'n'+(++uid),kind,x:n.x*scale+dx,y:n.y*scale+dy,w:n.w*scale,h:n.h*scale,variant:event?'event':n.variant||'',fontSize:15,wrapAt:kind==='decision'?23:32};
   if(event){q.h=Math.max(q.h,106);q.y-=26}
   if(q.label==='Stop project')q.label='Program end';
   if(q.label==='End started script')q.label='Main script complete';
   if(q.label==='End event handler')q.label='Event handler complete';
   ids.set(n.id,q.id);nodes.push(q);
  }
  const start=find(ids.get(g.nodes[0].id));
  for(const e of g.edges){
   const points=e.points.map(p=>p.node?{...p,node:ids.get(p.node)}:pt(p.x*scale+dx,p.y*scale+dy));
   const back=points.length>3&&points.at(-1).node&&points.at(-1).side==='left';
   edges.push({...e,points,style:back?'loop':'',label:points[0].node===start.id&&start.variant==='event'?'Yes':e.label});
  }
  if(start.variant==='event'){
   const left=start.x-24,top=start.y-19;wire(port(start,'left'),port(start,'top'),'No',[pt(left,start.y+start.h/2),pt(left,top),pt(start.x+start.w/2,top)],true,'listener');
  }
  return {start,width:g.width*scale-CDW/2,height:baseY+g.height*scale};
 }
 const y=70;
 for(const s of scripts){
  const initialCount=nodes.length;
  const seq=classroomSeq(s.statements,options);
  const baseX=offset+CDW/2+38;
  const result=!options.detail&&supportsCompact(seq)?compact(s,seq,baseX,y):structured(s,seq,baseX,y);
  groupStarts.push({script:s,node:result.start});
  const part=nodes.slice(initialCount);
  const maxX=Math.max(...part.map(n=>n.x+n.w),baseX+result.width);
  offset=maxX+110;groups.push({title:s.title,start:result.start.id});
 }
 // A shared start supplies the program's independent event listeners. Dashed
 // branches are registration/listening relationships, not sequential motor actions.
 let start=groupStarts.find(g=>g.script.source==='v5_events_when_started')?.node;
 if(!start&&events.length){
  start=addNode('terminal','Program start',CDW/2+38,-105,{source:'project'},'');
 }
 if(start&&events.length){
  const targets=groupStarts.filter(g=>g.script.source.startsWith('v5_events_')&&g.script.source!=='v5_events_when_started').map(g=>g.node);
  const synthetic=start.source==='project',sx=start.x+start.w/2;
  const railY=synthetic?(start.y+start.h+Math.min(...targets.map(n=>n.y)))/2:Math.min(...groupStarts.map(g=>g.node.y),start.y)-44;
  wire(port(start,synthetic?'bottom':'top'),pt(sx,railY),'',[],false,'listener');
  const maxX=Math.max(sx,...targets.map(n=>n.x+n.w/2));
  if(maxX>sx)wire(pt(sx,railY),pt(maxX,railY),'',[],false,'listener');
  for(const target of targets)wire(pt(target.x+target.w/2,railY),port(target,'top'),'',[],true,'listener');
 }
 // Normalize the complete diagram once, including return and listener paths.
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const bound=(x,y)=>{minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)};
 for(const n of nodes){bound(n.x,n.y);bound(n.x+n.w,n.y+n.h)}
 for(const e of edges)for(const p of e.points){const q=resolveHere(p);bound(q.x,q.y)}
 const dx=38-minX,dy=38-minY;
 for(const n of nodes){n.x+=dx;n.y+=dy}
 for(const e of edges)for(const p of e.points)if(!p.node){p.x+=dx;p.y+=dy}
 return {title:'Complete program',nodes,edges,groups,classroom:true,width:maxX-minX+76,height:maxY-minY+76};
}
function isLoopDecision(n){return n.kind==='decision'&&['loop','python-loop'].includes(n.variant);}
function nodePalette(n,mono){
 if(n.unreachable)return {fill:'#ffffff',stroke:'#777777',text:'#555555'};
 if(isLoopDecision(n)&&n.highlight!==false)return {fill:'#fde8e9',stroke:'#d8252e',text:'#991b26'};
 if(mono)return {fill:'#ffffff',stroke:'#111111',text:'#111111'};
 return palette(n.kind,false);
}
function edgeColor(e,mono){return e.unreachable?'#777777':e.style==='loop'&&e.highlight!==false?'#d8252e':mono?'#222222':'#52677b'}

function resolve(g,q){if(!q.node)return q;const n=g.nodes.find(n=>n.id===q.node);return q.side==='left'?{x:n.x,y:n.y+n.h/2}:q.side==='right'?{x:n.x+n.w,y:n.y+n.h/2}:q.side==='top'?{x:n.x+n.w/2,y:n.y}:{x:n.x+n.w/2,y:n.y+n.h}}
function points(g,e){return e.points.map(q=>resolve(g,q)).filter((p,i,a)=>!i||p.x!==a[i-1].x||p.y!==a[i-1].y)}
// Rectilinear routing uses the conservative bounding rectangle. For display
// and export, extend side endpoints to the actual sloped I/O outline.
function displayPoints(g,e){
 const ps=points(g,e).map(p=>({...p}));if(ps.length<2)return ps;
 for(const [i,ref] of [[0,e.points[0]],[ps.length-1,e.points.at(-1)]]){
  if(!ref?.node)continue;const n=g.nodes.find(x=>x.id===ref.node);
  if(n?.kind==='io'&&(ref.side==='left'||ref.side==='right'))ps[i].x+=ref.side==='left'?10:-10;
 }return ps;
}
function arrowEnd(g,e){
 if(e.arrow)return true;
 if(!g.technical||e.style==='call'||e.style==='listener')return false;
 const q=e.points.at(-1);
 return !q.node&&(g.junctions||[]).some(p=>Math.abs(p.x-q.x)<.02&&Math.abs(p.y-q.y)<.02);
}
function palette(kind,mono=false){
 if(mono)return {fill:'#ffffff',stroke:'#202c39',text:'#142334'};
 return ({terminal:{fill:'#e3f3eb',stroke:'#389468',text:'#174e34'},decision:{fill:'#fff1d6',stroke:'#c28a24',text:'#6c460b'},io:{fill:'#eee9fc',stroke:'#8c70cd',text:'#4b387b'},function:{fill:'#e5ecff',stroke:'#697dba',text:'#334c82'},preparation:{fill:'#e6f2f3',stroke:'#56838a',text:'#244b51'},connector:{fill:'#ffffff',stroke:'#52677b',text:'#223e64'},unknown:{fill:'#ffe6e1',stroke:'#ca6557',text:'#8a362f'}})[kind]||{fill:'#e5effd',stroke:'#6689b8',text:'#223e64'};
}
function labelPos(g,e){if(e.labelPosition)return e.labelPosition;let p=points(g,e);if(p.length<2)return p[0];const a=p[0],b=p[1];return {x:(a.x+b.x)/2+(a.x===b.x?40:0),y:(a.y+b.y)/2-9}}
function edgeLabels(g,e){
 const result=e.label?[{text:e.label,position:labelPos(g,e),kind:"branch"}]:[];
 if(g.loopLabels&&e.style==="loop"&&e.loopLabelPosition)result.push({text:LOOP_LABEL,position:e.loopLabelPosition,kind:"loop"});
 return result;
}
function resize(g){g.width=Math.max(g.width,...g.nodes.map(n=>n.x+n.w+40));g.height=Math.max(g.height,...g.nodes.map(n=>n.y+n.h+40));}
const api={TERMINAL_ROUNDING,LOOP_LABEL,edgeLabels,read,parseWorkspace,layout,overview,classroomSeq,wrap,resolve,points,displayPoints,arrowEnd,palette,isLoopDecision,nodePalette,edgeColor,labelPos,resize,human,shapeMetrics,textLayout,textWidth};
if(typeof module!=='undefined')module.exports=api;else root.FlowEngine=api;
})(typeof window!=='undefined'?window:globalThis);
