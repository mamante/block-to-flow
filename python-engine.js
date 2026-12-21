/* Code to Flow: browser-local static analysis for introductory Python.
 * This is a deliberately bounded source-structure parser, never an interpreter.
 * It parses indentation and control headers; it does not validate all expressions.
 */
(function(root){
"use strict";
const E=root.FlowEngine||(typeof require==='function'?require('./engine.js'):null);
const MAX_SOURCE=300000,MAX_ROWS=1200,MAX_DEPTH=16;
const fail=(line,message)=>{throw Error((line?'Line '+line+': ':'')+message)};
function logicalLines(source){
 if(typeof source!=='string')throw Error('Expected Python source text.');
 if(source.length>MAX_SOURCE)throw Error('Python source exceeds the 300,000-character classroom limit.');
 source=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(source.includes('\0'))throw Error('The file is not plain Python text.');
 const rows=[],stack=[];let quote='',triple=false,escape=false,indent=0,start=0,code='',mask='',notes=[],continued=false;
 const emit=()=>{if(code.trim()){rows.push({line:start,indent,text:code.trim(),mask:mask.trimEnd().slice(code.length-code.trimStart().length),notes:[...notes]});if(rows.length>MAX_ROWS)fail(start,'Too many statements for a classroom diagram.')}code='';mask='';notes=[];start=0;continued=false;};
 const lines=source.split('\n');
 for(let i=0;i<lines.length;i++){
  const original=lines[i],lead=original.match(/^[ \t]*/)[0];
  if(!start&&!quote&&!stack.length&&!continued){
   if(!original.trim()||original.trimStart().startsWith('#'))continue;
   if(lead.includes('\t'))fail(i+1,'Use spaces for indentation in this version.');
   indent=lead.length;start=i+1;
  }
  const line=code?original:original.slice(lead.length);
  let cbuf='',mbuf='',comment='',lastSlash=false;
  for(let j=0;j<line.length;j++){
   const c=line[j];
   if(quote){
    cbuf+=c;mbuf+=' ';
    if(escape){escape=false;continue}
    if(c==='\\'){escape=true;continue}
    if(c===quote){
     if(triple){if(line.slice(j,j+3)===quote.repeat(3)){cbuf+=quote.repeat(2);mbuf+='  ';j+=2;quote='';triple=false}}
     else quote='';
    }continue;
   }
   if(c==='#'){comment=line.slice(j+1).trim();break}
   if(c==="'"||c==='"'){
    quote=c;triple=line.slice(j,j+3)===c.repeat(3);
    if(triple){cbuf+=c.repeat(3);mbuf+='   ';j+=2}else{cbuf+=c;mbuf+=' '}
    continue;
   }
   if('([{'.includes(c))stack.push(c);
   else if(')]}'.includes(c)){
    const expect={')':'(',']':'[','}':'{'}[c];if(stack.pop()!==expect)fail(i+1,'Unmatched closing bracket.');
   }
   cbuf+=c;mbuf+=c;
  }
  if(comment)notes.push(comment);
  if(!quote&&mbuf.trimEnd().endsWith('\\')&&!stack.length){
   lastSlash=true;const at=mbuf.lastIndexOf('\\');cbuf=cbuf.slice(0,at);mbuf=mbuf.slice(0,at);
  }
  if(code){code+='\n';mask+='\n'}
  code+=cbuf;mask+=mbuf;
  if(quote&&!triple&&!escape)fail(i+1,'Unterminated quoted string.');
  if(quote&&escape)escape=false;
  continued=lastSlash;
  if(!quote&&!stack.length&&!continued)emit();
 }
 if(quote||stack.length||continued)fail(start,'Unclosed string, bracket, or line continuation.');
 if(!rows.length)throw Error('Enter a Python program to convert.');
 return rows;
}
// Locate punctuation outside bracketed expressions and masked string literals.
function topPositions(mask,char){let depth=0,out=[];for(let i=0;i<mask.length;i++){const c=mask[i];if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;else if(!depth&&c===char)out.push(i)}return out}
function parsePython(source){
 const rows=logicalLines(source);let pos=0,count=0;const functions=[],warnings=[];
 const bad=(r,msg)=>fail(r.line,msg);
 const head=r=>r.mask.match(/^\s*([A-Za-z_][A-Za-z_0-9]*)\b/)?.[1]||'';
 function header(r,keyword){
  const cs=topPositions(r.mask,':'),c=cs.at(-1);
  if(c===undefined)bad(r,'Expected ":" after '+keyword+' header.');
  if(r.text.slice(c+1).trim())bad(r,'Use an indented block rather than a one-line '+keyword+' suite.');
  return r.text.slice(keyword.length,c).trim();
 }
 function suite(parent,ctx,depth){
  if(depth>MAX_DEPTH)bad(parent,'Nested depth exceeds the classroom limit.');
  if(pos>=rows.length||rows[pos].indent<=parent.indent)bad(parent,'An indented body is required.');
  return seq(rows[pos].indent,ctx,depth);
 }
 function seq(indent,ctx,depth){
  const out=[];
  while(pos<rows.length){
   const r=rows[pos];if(r.indent<indent)break;
   if(r.indent>indent)bad(r,'Unexpected indentation.');
   if(++count>MAX_ROWS)bad(r,'Too many statements.');
   const k=head(r),base={line:r.line,source:r.text,notes:r.notes};
   if(topPositions(r.mask,';').length)bad(r,'Use one statement per line; semicolon-separated statements are not supported.');
   if(['elif','else'].includes(k))break;
   if(k==='if'){
    const condition=header(r,'if');if(!condition)bad(r,'Missing condition.');
    pos++;const yes=suite(r,ctx,depth+1);
    const b={...base,kind:'if',condition,yes,no:[]};
    let tail=b;
    while(pos<rows.length&&rows[pos].indent===indent&&head(rows[pos])==='elif'){
     const er=rows[pos],c=header(er,'elif');if(!c)bad(er,'Missing condition.');
     pos++;const next={line:er.line,source:er.text,notes:er.notes,kind:'if',condition:c,yes:suite(er,ctx,depth+1),no:[]};tail.no=[next];tail=next;
    }
    if(pos<rows.length&&rows[pos].indent===indent&&head(rows[pos])==='else'){const er=rows[pos];if(header(er,'else'))bad(er,'Unexpected expression after else.');pos++;tail.no=suite(er,ctx,depth+1)}
    out.push(b);continue;
   }
   if(k==='while'||k==='for'){
    const expression=header(r,k);if(!expression)bad(r,'Missing loop expression.');
    let target='',iterable='';
    if(k==='for'){
     const m=expression.match(/^([\s\S]+?)\s+in\s+([\s\S]+)$/);
     if(!m||!m[1].trim()||!m[2].trim())bad(r,'Expected "for target in iterable:".');
     target=m[1].trim();iterable=m[2].trim();
    }
    pos++;const body=suite(r,{...ctx,loop:ctx.loop+1},depth+1);
    let otherwise=[];
    if(pos<rows.length&&rows[pos].indent===indent&&head(rows[pos])==='else'){const er=rows[pos];if(header(er,'else'))bad(er,'Unexpected expression after else.');pos++;otherwise=suite(er,ctx,depth+1)}
    out.push({...base,kind:k,condition:expression,target,iterable,body,otherwise});continue;
   }
   if(k==='def'){
    if(ctx.fn||depth!==0)bad(r,'Nested or conditional function definitions are outside this version.');
    const sig=header(r,'def'),m=sig.match(/^([A-Za-z_][\w]*)\s*\(/);
    if(!m)bad(r,'Unsupported function signature.');
    if(functions.some(f=>f.name===m[1]))bad(r,'Multiple definitions of the same name are not resolved in this version.');
    pos++;const body=suite(r,{fn:true,loop:0},depth+1);
    const b={...base,kind:'def',name:m[1],signature:sig,body};functions.push(b);out.push(b);continue;
   }
   if(['class','try','except','finally','with','match','case','async','await','yield','raise','assert','nonlocal'].includes(k)||r.text.startsWith('@')||/\byield\b|\bawait\b/.test(r.mask)){
    bad(r,'Unsupported construct ('+(r.text.startsWith('@')?'decorator':k||'yield/await')+'). No flowchart was generated rather than guessing its control flow.');
   }
   if(k==='break'||k==='continue'){
    if(!ctx.loop)bad(r,k+' outside a loop.');if(r.text!==k)bad(r,'Unexpected text following '+k+'.');
    out.push({...base,kind:k});pos++;continue;
   }
   if(k==='return'){
    if(!ctx.fn)bad(r,'return outside a function.');
    out.push({...base,kind:'return'});pos++;continue;
   }
   if(topPositions(r.mask,':').length&&/^(?:else|elif|except|finally|case)\b/.test(r.mask))bad(r,'Unexpected branch header.');
   if(/^(?:if|for|while|def|else|elif)\b/.test(r.mask))bad(r,'Unsupported control header.');
   if(/(?:=|[+\-*/%&|^]|\b(?:and|or|not))\s*$/.test(r.mask.trimEnd())&&!/\s*["']\s*$/.test(r.text))bad(r,'Incomplete statement or expression.');
   out.push({...base,kind:'statement',mask:r.mask});pos++;
  }return out;
 }
 if(rows[0].indent!==0)bad(rows[0],'Top-level Python must start at column one.');
 const main=seq(0,{fn:false,loop:0},0);
 if(pos<rows.length)bad(rows[pos],'Unexpected or unmatched branch.');
 if(functions.length)warnings.push('Function definitions are shown on the same canvas, but their bodies run only when called. Calls link conceptually by function name; external module bodies are not expanded.');
 warnings.push('Static source outline, not execution or complete Python syntax validation. Conditions, calls, exceptions, comprehensions and dynamic behavior may require review.');
 const scripts=[{title:'Main program',source:'python_main',statements:main},...functions.map(f=>({title:f.name+'()',source:'python_function',statements:f.body,definition:f}))];
 return {language:'python',scripts,warnings,functions,source};
}
// Very conservative literal-only reasoning. Never execute a user expression.
const UNKNOWN=Symbol('unknown');
function literal(text){text=text.trim();if(text==='True')return true;if(text==='False')return false;if(text==='None')return null;
 if(/^[+-]?\d+$/.test(text)){const n=Number(text);if(Number.isSafeInteger(n))return n}
 const m=text.match(/^(['"])([^\\\n]*?)\1$/);if(m&&!m[2].includes(m[1]))return m[2];
 return UNKNOWN;
}
function assigned(s){const m=s.source.match(/^([A-Za-z_][\w]*)\s*=\s*([\s\S]+)$/);if(!m)return null;const v=literal(m[2]);return v===UNKNOWN?null:[m[1],v]}
function truth(expr,constants=new Map(),literalOnly=false){expr=expr.trim();if(expr.startsWith('(')&&expr.endsWith(')'))expr=expr.slice(1,-1).trim();
 const get=s=>{s=s.trim();return !literalOnly&&constants.has(s)?constants.get(s):literal(s)};
 const a=get(expr);if(a!==UNKNOWN)return Boolean(a);
 const m=expr.match(/^(.+?)\s*(<=|>=|==|!=|<|>)\s*(.+)$/);if(!m)return UNKNOWN;
 const x=get(m[1]),y=get(m[3]);if(x===UNKNOWN||y===UNKNOWN||typeof x!==typeof y||x===null||y===null)return UNKNOWN;
 switch(m[2]){case '<':return x<y;case '>':return x>y;case '<=':return x<=y;case '>=':return x>=y;case '==':return x===y;case '!=':return x!==y}return UNKNOWN;
}
// Shared structured layout: smaller gutters rather than smaller text.
const W=270,DW=290,GAP=30,XG=48,LOOP_GUTTER=48,RETURN_STEP=12;
function build(project,options={}){
 if(!project||!['python','vr','aia','v5'].includes(project.language))throw Error('Expected an analyzed program.');
 const py=project.language==='python';
 let ids=0;const nodes=[],edges=[],groups=[],warnings=[],names=new Set((project.functions||[]).map(f=>f.name));
 // Each subtree reserves only the lanes it actually needs. Break/continue
 // paths in a nested loop's body belong to that inner loop; its else suite
 // can belong to the enclosing loop.
 const exitCounts=seq=>{let breaks=0,continues=0;for(const b of seq){
  if(b.kind==='break')breaks++;
  if(b.kind==='continue')continues++;
  for(const branch of b.kind==='if'?[b.yes,b.no]:['while','for'].includes(b.kind)?[b.otherwise]:[]){
   const c=exitCounts(branch);breaks+=c.breaks;continues+=c.continues;
  }
 }return {breaks,continues}};
 const measure=seq=>{let l=W/2,r=W/2;for(const b of seq){
  if(b.kind==='if'){const L=measure(b.no),R=measure(b.yes),lc=DW/2+XG+L.r,rc=DW/2+XG+R.l;l=Math.max(l,b.no.length?lc+L.l:DW/2);r=Math.max(r,rc+R.r)}
  if(b.kind==='while'||b.kind==='for'){const B=measure(b.body),O=measure(b.otherwise),rc=DW/2+XG+B.l,c=exitCounts(b.body);
   const right=rc+B.r+LOOP_GUTTER+RETURN_STEP*c.continues+(c.breaks?RETURN_STEP+36+10*c.breaks:0);
   l=Math.max(l,DW/2,O.l);r=Math.max(r,right,O.r)}
 }return {l,r}};
 const P=(x,y)=>({x,y}),port=(n,side='bottom')=>({node:n.id,side});
 const locate=q=>q.node?E.resolve({nodes},q):q;
 const ep=(ref,opt={})=>({ref,via:[],label:'',style:'',dead:false,...opt});
 const shape=(kind,label,cx,y,src={},dead=false,extra={})=>{
  const wrapAt=kind==='decision'?28:40,w=kind==='decision'?DW:kind==='terminal'?W-36:W;
  const {h}=E.shapeMetrics(kind,label,w,kind==='decision'?92:kind==='terminal'?62:54,15);
  if(h>1000)fail(src.line,'Statement too long to draw legibly.');
  const n={id:'py'+(++ids),kind,label,x:cx-w/2,y,w,h,fontSize:15,wrapAt,source:src.line?'Line '+src.line+': '+src.source:(src.source||''),notes:[...(src.notes||[]),...(dead?['Unreachable on the statically known path.']:[])],unreachable:dead,...extra};
  nodes.push(n);return n;
 };
 function wire(f,to,extra=[]){
  if(!f)return;const a=locate(f.ref),b=locate(to),via=[...f.via,...extra];
  if(!via.length&&Math.abs(a.x-b.x)>.5&&Math.abs(a.y-b.y)>.5){const m=(a.y+b.y)/2;via.push(P(a.x,m),P(b.x,m))}
  edges.push({points:[f.ref,...via,to].map(q=>({...q})),label:f.label,arrow:!!to.node,style:f.style,unreachable:f.dead});
 }
 function enter(n,f){wire(f,port(n,'top'))}
 function branch(n,side,x,y,label,dead=false){const a=locate(port(n,side));return ep(port(n,side),{label,dead,via:[P(x,a.y),P(x,y)]})}
 function merge(out,at,sideX){if(!out)return;const p=locate(out.ref);wire(out,at,[P(sideX,p.y+GAP/2),P(sideX,at.y)])}
 function jump(out,decision,rail,bottom,dead=false){
  if(!out)return;
  const q=locate(out.via.at(-1)||out.ref),d=locate(port(decision,'top'));
  wire({...out,label:out.label||'',style:'loop',dead:dead||out.dead},port(decision,'top'),[P(q.x,bottom),P(rail,bottom),P(rail,d.y-GAP/2),P(d.x,d.y-GAP/2)]);
 }
 function simpleKind(b){
  if(b.shapeKind)return b.shapeKind;
  if(b.kind==='def')return 'function';
  if(b.kind==='return')return 'terminal';
  if(b.kind!=='statement')return 'process';
  if(/\b(?:input|print)\s*\(/.test(b.mask||b.source))return 'io';
  if([...names].some(name=>new RegExp('(?:^|[^.\\w])'+name+'\\s*\\(').test(b.mask||b.source)))return 'function';
  return 'process';
 }
 function group(seq){
  if(options.detail||!py)return seq;
  const out=[];for(const b of seq){
   const prev=out.at(-1);if(b.kind==='def'){if(prev?.kind==='defgroup'&&prev.items.length<4)prev.items.push(b);else out.push({kind:'defgroup',items:[b],line:b.line,source:b.source,notes:[]});continue}
   const ok=b.kind==='statement'&&simpleKind(b)==='process'&&b.source.length<65&&!/\n/.test(b.source)&&!b.notes.length&&!!assigned(b);
   if(ok&&prev?.kind==='group'&&prev.items.length<3){prev.items.push(b);continue}
   if(ok){out.push({kind:'group',items:[b],source:b.source,line:b.line,notes:[]});continue}
   out.push(b);
  }return out.map(b=>['group','defgroup'].includes(b.kind)&&b.items.length===1?b.items[0]:b);
 }
 function run(seq,cx,y,incoming,ctx,initialDead=false){
  let current=incoming,dead=initialDead||!!incoming?.dead,constants=new Map(),seenDead=false;
  for(const b of group(seq)){
   if(current===null)dead=true;
   if(dead&&!initialDead&&!seenDead){warnings.push((b.line?'Line '+b.line:(b.source||'Program section'))+': following statements have no normal path from the preceding control flow.');seenDead=true}
   if(b.kind==='if'){
    const dec=shape('decision',b.label||b.condition+'?',cx,y,b,dead);enter(dec,current);const val=py?truth(b.condition,constants):UNKNOWN;
    const y0=y+dec.h+GAP,L=measure(b.no),R=measure(b.yes),lx=cx-DW/2-XG-L.r,rx=cx+DW/2+XG+R.l;
    const tdead=dead||val===false,fdead=dead||val===true;
    if(val!==UNKNOWN&&!dead)dec.notes.push('Condition is '+String(val).toUpperCase()+' for the immediately known literal values.');
    const T=run(b.yes,rx,y0,branch(dec,'right',rx,y0-GAP/2,'TRUE',tdead),ctx,tdead);
    // A missing else suite is an ordinary straight-through FALSE path, not
    // an empty branch column that consumes the width of a process box.
    const F=b.no.length?run(b.no,lx,y0,branch(dec,'left',lx,y0-GAP/2,'FALSE',fdead),ctx,fdead):{out:ep(port(dec,'bottom'),{label:'FALSE',dead:fdead}),y:y0};
    const my=Math.max(T.y,F.y,y0),j=P(cx,my);
    const exits=[T.out,F.out].filter(Boolean);
    if(T.out)wire(T.out,j,[P(rx,my),P(cx,my)]);
    if(F.out)wire(F.out,j,b.no.length?[P(lx,my),P(cx,my)]:[]);
    const reachable=exits.some(e=>!e.dead);
    current=reachable?ep(j):exits.length?ep(j,{dead:true}):null;dead=!reachable;y=my+(exits.length?GAP:0);constants.clear();continue;
   }
   if(b.kind==='while'||b.kind==='for'){
    let first=UNKNOWN,permanentTrue=false;
    if(py){if(b.kind==='while'){first=truth(b.condition,constants);permanentTrue=truth(b.condition,new Map(),true)===true;}
    else if(/^\[\s*\]$|^\(\s*\)$/.test(b.iterable))first=false;}else{permanentTrue=!!b.alwaysTrue;if(b.zeroIteration)first=false;}
    if(b.kind==='for'&&options.detail&&(b.initialLabel||py)){
     const init=shape('preparation',b.initialLabel||'Prepare iterator from '+b.iterable+'\n(implicit)',cx,y,b,dead,{conceptual:true});init.notes.push('Conceptual setup for the iteration.');enter(init,current);y+=init.h+GAP;current=ep(port(init),{dead});
    }
    const label=b.label||(b.kind==='while'?'while '+b.condition+'?':'for '+b.target+' in '+b.iterable+'?');
    const dec=shape('decision',label,cx,y,b,dead,{variant:'python-loop'});enter(dec,current);
    if(permanentTrue)dec.onlyTrue=true;
    if(b.kind==='for')dec.notes.push(py?'TRUE means another item is available; Python assigns that item to the target automatically.':'TRUE means another iteration is available; FALSE means the loop is complete.');
    if(first===false&&!dead){dec.notes.push('Zero iterations: the condition or literal iterable is known to have no first iteration.');warnings.push((b.line?'Line '+b.line:b.source||'Loop')+': zero-iteration loop (simple literal analysis).')}
    if(permanentTrue&&!dead)dec.notes.push('Literal condition cannot become false; only an explicit break or other termination can exit.');
    if(py&&b.kind==='while'&&first===true&&!permanentTrue&&!dead){
     const match=b.condition.match(/^([A-Za-z_][\w]*)\s*(?:<=|>=|==|!=|<|>)\s*[+-]?\d+$/);
     if(match){const name=match[1],changes=new RegExp('\\b'+name+'\\s*(?:[+*/%&|^\\-]?=)(?!=)');const hasWrite=items=>items.some(q=>changes.test(q.source)||['if','while','for'].includes(q.kind)&&[q.yes,q.no,q.body,q.otherwise].filter(Boolean).some(hasWrite)||q.kind==='for'&&q.target===name);
      if(!hasWrite(b.body)){dec.notes.push('Condition is initially true and no direct update to '+name+' was found in this loop. It may not terminate; calls and other effects are not modeled.');warnings.push('Line '+b.line+': loop condition may never change (review '+name+').')}
     }
    }
    const B=measure(b.body),rx=cx+DW/2+XG+B.l,y0=y+dec.h+GAP,rail=rx+B.r+LOOP_GUTTER;
    const inner={...ctx,loop:{breaks:[],continues:[]}};
    const bd=dead||first===false;
    let start=branch(dec,'right',rx,y0-GAP/2,'TRUE',bd);
    // The assignment is implicit in Python iteration, not a fabricated increment.
    let bodyY=y0;
    if(b.kind==='for'&&options.detail&&(py||b.implicitLabel)){
     const assign=shape('preparation',b.implicitLabel||b.target+' ← next item\n(implicit)',rx,bodyY,b,bd,{conceptual:true});assign.notes.push('Conceptual iteration step, not an extra source statement.');enter(assign,start);start=ep(port(assign),{dead:bd});bodyY+=assign.h+GAP;
    }
    const R=run(b.body,rx,bodyY,start,inner,bd);
    // run() already leaves a full gutter after the last body node. Reuse
    // that gutter for the first return rail instead of adding several gaps.
    const backs=[R.out,...inner.loop.continues].filter(Boolean),lower=R.y;
    for(let i=0;i<backs.length;i++){jump(backs[i],dec,rail+i*RETURN_STEP,lower+i*RETURN_STEP,bd)}
    const bottom=lower+Math.max(0,backs.length-1)*RETURN_STEP;
    // Exhaustion proceeds directly to the next instruction (or loop-else).
    // Only create a merge junction when a separate break path needs it.
    let normal=null,normalY=bottom+GAP;
    const falseDead=dead;
    if(!permanentTrue){
     const e=ep(port(dec,'bottom'),{label:'FALSE',dead:falseDead});
     if(b.otherwise.length){const alt=run(b.otherwise,cx,normalY,e,ctx,falseDead);normal=alt.out;normalY=alt.y;}
     else normal=e;
    }else if(b.otherwise.length){
     const alt=run(b.otherwise,cx,normalY,null,ctx,true);normalY=alt.y;
    }
    const breaks=inner.loop.breaks,reachable=[normal,...breaks].filter(e=>e&&!e.dead);
    if(permanentTrue&&!reachable.length&&!dead)warnings.push((b.line?'Line '+b.line:b.source||'Loop')+': loop condition is always true; no reachable normal exit was found.');
    if(breaks.length){
     const mergeY=Math.max(normalY,bottom+GAP),j=P(cx,mergeY);
     if(normal)wire(normal,j);
     for(let i=0;i<breaks.length;i++){
      const bk=breaks[i],q=locate(bk.ref),bx=rail+RETURN_STEP*backs.length+36+i*10;
      wire(bk,j,[P(q.x,q.y+GAP/2),P(bx,q.y+GAP/2),P(bx,mergeY)]);
     }
     current=reachable.length?ep(j):ep(j,{dead:true});y=mergeY+GAP;
    }else{current=normal;y=normalY;}
    dead=!reachable.length;constants.clear();continue;
   }
   const label=b.label||(b.kind==='defgroup'?b.items.map(q=>'Define '+q.signature).join('\n'):b.kind==='group'?b.items.map(q=>q.source).join('\n'):b.kind==='def'?'Define '+b.signature:b.source);
   const src=['group','defgroup'].includes(b.kind)?{...b,source:b.items.map(q=>q.source).join('\n')}:b;
   const kind=b.kind==='defgroup'?'function':b.kind==='group'?'process':simpleKind(b);
   const n=shape(kind,label,cx,y,src,dead);
   if(b.kind==='def'||b.kind==='defgroup')n.notes.push('Defines functions now; each body runs only when called.');
   if(b.callTargets){n.callTargets=b.callTargets; n.notes.push('Dashed CALL links (where drawn) reference a named procedure, not a simulated execution path.');}
   else if(py&&b.kind==='statement'){
    n.callTargets=[...names].filter(name=>new RegExp('(?:^|[^.\\w])'+name+'\\s*\\(').test(b.mask||b.source));
    if(n.callTargets.length)n.notes.push('Local function reference by name; locate its function section in the same diagram. The dashed CALL link, if present, identifies a source-level name, not an execution path.');
   }
   if(/\.(?:onkey|onclick|ontimer|onkeypress|pressed|when_pressed)\s*\(/.test(b.mask||''))n.notes.push('Registers or schedules a callback; does not imply immediate execution of its body.');
   enter(n,current);y+=n.h+GAP;current=ep(port(n),{dead});
   if(b.kind==='break'||b.kind==='continue'){
    if(ctx.loop)ctx.loop[b.kind==='break'?'breaks':'continues'].push(current);
    current=null;
   }else if(b.kind==='return')current=null;
   if(b.kind==='group'){
    constants.clear();for(const item of b.items){const a=assigned(item);if(a)constants.set(...a)}
   }else if(py&&b.kind==='statement'){
    // Only simple literal assignments immediately preceding a check are tracked.
    const a=assigned(b);if(a)constants.set(...a);else constants.clear();
   }else constants.clear();
  }return {out:current,y};
 }
 function section(script){
  const m=measure(script.statements),cx=m.l+65,startIndex=nodes.length,edgeIndex=edges.length;
  const def=script.definition;
  const title=script.trigger||(def?'Function: '+def.signature:'Start');
  const start=shape('terminal',title,cx,50,def||{source:script.source,notes:script.notes||[]},false);
  const R=run(script.statements,cx,start.y+start.h+GAP,ep(port(start)),{loop:null});
  let end=null;
  if(R.out&&!R.out.dead){end=shape('terminal',script.endLabel||(def?'Return to caller (None)':'End'),cx,R.y,script.endSource||{},false);enter(end,R.out)}
  else if(R.out?.dead){end=shape('terminal',script.endLabel?script.endLabel+' (unreachable)':def?'Return (unreachable)':'End (unreachable)',cx,R.y,{},true);enter(end,R.out)}
  const ns=nodes.slice(startIndex),es=edges.slice(edgeIndex);
  let maxX=Math.max(...ns.map(n=>n.x+n.w)),maxY=Math.max(...ns.map(n=>n.y+n.h)),minX=Math.min(...ns.map(n=>n.x));
  for(const e of es)for(const p of e.points){const q=locate(p);maxX=Math.max(maxX,q.x);maxY=Math.max(maxY,q.y);minX=Math.min(minX,q.x)}
  return {start,end,ns,es,width:maxX-minX+64,height:maxY+48,shift:32-minX};
 }
 // Make all sections on one diagram. Pack functions below or beside the main
 // program; named predefined-process shapes are references, not execution wires.
 const aia=project.language==='aia';
 const readySource={source:'aia_screen_ready',notes:['Conceptual screen scope: handlers become available when their events occur. This is not a polling loop or a code instruction.']};
 const parts=project.scripts.map(s=>{
  const m=measure(s.statements);if(m.l+m.r>100000)throw Error('Nested branching is too wide for a single diagram. Try a smaller module.');
  const script=aia&&s.source==='aia_globals'?{...s,trigger:s.screen+' · Screen loads',endLabel:'Ready for events',endSource:readySource}:s;
  return {script:s,...section(script)};
 });
 let x=28,y=28,rowH=0,maxX=0,maxY=0,appRoot=null,screenTrees=[];
 function place(part,px,py){
  const dx=px+part.shift,dy=py;
  for(const n of part.ns){n.x+=dx;n.y+=dy}
  for(const e of part.es)for(const q of e.points)if(!q.node){q.x+=dx;q.y+=dy}
  maxX=Math.max(maxX,px+part.width);maxY=Math.max(maxY,py+part.height);
 }
 if(!aia){
  const area=parts.reduce((sum,p)=>sum+(p.width+48)*(p.height+64),0);
  const target=Math.max(1200,Math.max(...parts.map(p=>p.width+80)),Math.sqrt(area*1.7));
  for(const part of parts){
   if(x>28&&x+part.width>target){x=28;y+=rowH+64;rowH=0;}
   place(part,x,y);
   x+=part.width+48;rowH=Math.max(rowH,part.height);
  }
 }else{
  // The connected application tree is a scope map, not a scheduler. Only the
  // initial screen and its initialization chain have ordinary execution links.
  // Dashed branches represent component event availability, named procedure
  // definitions, or other screens when opened; they never execute in order.
  const screens=[...new Set([...(project.screens||[]),...parts.map(p=>p.script.screen||'Screen1')])];
  screens.sort((a,b)=>a==='Screen1'?-1:b==='Screen1'?1:0);
  const multiple=screens.length>1,screenBase=multiple?132:24,appRail=36,spine=screenBase+14,colBase=screenBase+68;
  const relation=(from,to,relationship,via=[],label='',arrow=true)=>{
   const f=locate(from),t=locate(to);
   if(!from.node&&!to.node&&f.x===t.x&&f.y===t.y)return;
   edges.push({points:[from,...via,to].map(p=>({...p})),label,arrow,style:'listener',relationship,unreachable:false});
  };
  const screenGroups=[];
  let nextScreenY=156;
  for(const screen of screens){
   const own=parts.filter(p=>(p.script.screen||'Screen1')===screen);
   const init=own.find(p=>p.script.source==='aia_globals')||section({source:'aia_screen_setup',screen,trigger:screen+' · Screen loads',endLabel:'Ready for events',endSource:readySource,notes:['Screen scope. Screen1 is the initial screen; other screens load only when opened.'],statements:[]});
   const children=own.filter(p=>p!==init);
   // Events are shown before procedure definitions to keep the common case
   // recognizable; the original script list and inspector indices stay intact.
   children.sort((a,b)=>Number(!!a.script.definition)-Number(!!b.script.definition));
   const combined=children.reduce((n,p)=>n+p.width+28,0);
   const area=children.reduce((n,p)=>n+(p.width+28)*(p.height+65),0);
   const target=Math.max(1050,...children.map(p=>p.width+28),children.length<=5&&combined<=2800?combined:Math.sqrt(area*1.7));
   const rows=[];let row=[],rowWidth=0;
   for(const child of children){
    if(row.length&&rowWidth+child.width+28>target){rows.push(row);row=[];rowWidth=0}
    row.push(child);rowWidth+=child.width+28;
   }
   if(row.length)rows.push(row);
   const firstRow=rows[0]||[];
   // Center the setup and ready gate above the first row's entry points.
   let cx=colBase+W/2+40,tmpX=colBase,firstCenters=[];
   for(const child of firstRow){firstCenters.push(tmpX+child.shift+child.start.x+child.start.w/2);tmpX+=child.width+28;}
   if(firstCenters.length)cx=(firstCenters[0]+firstCenters.at(-1))/2;
   const ready=init.end||init.start;
   const initX=cx-init.shift-ready.x-ready.w/2;
   place(init,initX,nextScreenY);
   const setupTop=init.start.y;
   const actualScreen=screen==='Screen1';
   const info={screen,start:init.start.id,ready:ready.id,events:[],procedures:[],other:[]};
   const firstSource=port(ready),sourcePos=locate(firstSource);
   let rowY=sourcePos.y+40,previousRail=null;
   for(let ri=0;ri<rows.length;ri++){
    const entries=rows[ri];let px=colBase,rh=0;
    for(const child of entries){place(child,px,rowY);px+=child.width+28;rh=Math.max(rh,child.height);}
    const railY=rowY+12;
    const points=entries.map(child=>({child,x:child.start.x+child.start.w/2})).sort((a,b)=>a.x-b.x);
    // Every junction is explicit so branch rails and child links stay connected.
    const origin=ri===0?sourcePos.x:spine;
    const hub=P(origin,railY);
    if(ri===0)relation(firstSource,hub,'availability',[],'',false);
    else relation(previousRail,hub,'availability',[],'',false);
    const next=ri<rows.length-1;
    const anchorXs=[...new Set(points.map(p=>p.x).concat(next?[spine]:[]))];
    for(const dir of [-1,1]){
     let from=hub;
     const xs=anchorXs.filter(a=>dir<0?a<origin:a>origin).sort((a,b)=>dir*(a-b));
     for(const ax of xs){const p=P(ax,railY);relation(from,p,'availability',[],'',false);from=p;}
    }
    // Previous row spine ends exactly at the next row's horizontal origin.
    previousRail=P(spine,railY);
    for(const {child,x:entryX} of points){
     const type=child.script.definition?'procedure-reference':child.script.source?.startsWith('aia_event:')?'event':'workspace-reference';
     const group=type==='event'?info.events:type==='procedure-reference'?info.procedures:info.other;
     group.push(child.start.id);
     const label=type==='procedure-reference'?'Reference':'';
     relation(P(entryX,railY),port(child.start,'top'),type,[],label,true);
    }
    rowY+=rh+42;
   }
   // The synthetic nodes don't replace actual source sections in sidebar.
   screenGroups.push({screen,init,actualScreen,info});
   screenTrees.push(info);
   nextScreenY=Math.max(rowY+30,setupTop+init.height+90);
  }
  // Screen1 is the only unconditional startup screen. Other screen trees are
  // accessible via a dashed side rail and are not presented as launch steps.
  const first=screenGroups[0],firstEntry=locate(port(first.init.start,'top'));
  appRoot=shape('terminal','App start',firstEntry.x,35,{source:'project',notes:['Conceptual App Inventor entry point. The initial Screen1 loads at launch. Other screen branches are references only.']});
  if(first.actualScreen)wire(ep(port(appRoot)),port(first.init.start,'top'));
  else relation(port(appRoot),port(first.init.start,'top'),'screen-availability',[],'When opened');
  const others=screenGroups.slice(1);
  if(others.length){
   const from=port(appRoot,'left'),p=locate(from),rail=P(appRail,p.y);
   relation(from,rail,'screen-availability',[],'',false);
   let prior=rail;
   for(const other of others){
    const dest=port(other.init.start,'left'),t=locate(dest),hub=P(appRail,t.y);
    relation(prior,hub,'screen-availability',[],'',false);
    relation(hub,dest,'screen-availability',[],'When opened');prior=hub;
   }
  }
  if(!screens.includes('Screen1'))warnings.push('Screen1 was not present. Screen entry links are conceptual; verify the initial screen in the original project.');
  maxX=Math.max(maxX,...nodes.map(n=>n.x+n.w+45));maxY=Math.max(maxY,...nodes.map(n=>n.y+n.h+35));
 }
 // Preserve imported script order regardless of the tree's packing order.
 for(const part of parts)groups.push({title:part.script.title,start:part.start.id});
 // Draw uncluttered source-level CALL references where they can be routed
 // without passing through another shape. Matching names remain the reference
 // in larger diagrams or when a dashed connector would obscure the chart.
 const targets=new Map(parts.filter(p=>p.script.definition).map(p=>[p.script.definition.name,p.start]));
 function clearRoute(ps,source,target){
  for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i];for(const n of nodes){
   if(n===source||n===target)continue;
   if(Math.abs(a.x-b.x)<.1&&a.x>n.x-4&&a.x<n.x+n.w+4&&Math.max(a.y,b.y)>n.y-4&&Math.min(a.y,b.y)<n.y+n.h+4)return false;
   if(Math.abs(a.y-b.y)<.1&&a.y>n.y-4&&a.y<n.y+n.h+4&&Math.max(a.x,b.x)>n.x-4&&Math.min(a.x,b.x)<n.x+n.w+4)return false;
  }}
  const xCross=(a,b,c,d)=>{
   if(Math.abs(a.x-b.x)<.1&&Math.abs(c.y-d.y)<.1)return a.x>Math.min(c.x,d.x)+1&&a.x<Math.max(c.x,d.x)-1&&c.y>Math.min(a.y,b.y)+1&&c.y<Math.max(a.y,b.y)-1;
   if(Math.abs(a.y-b.y)<.1&&Math.abs(c.x-d.x)<.1)return xCross(c,d,a,b);return false;
  };
  for(const e of edges){const es=e.points.map(locate);for(let i=1;i<ps.length;i++)for(let j=1;j<es.length;j++)if(xCross(ps[i-1],ps[i],es[j-1],es[j]))return false;}
  return true;
 }
 if(parts.length<=10){
  let links=0;
  for(const n of nodes)for(const name of n.callTargets||[]){
   const t=targets.get(name);if(!t||t===n||links>=12)continue;
   const right=t.x>n.x+n.w+40,left=n.x>t.x+t.w+40;if(!right&&!left)continue;
   const f=port(n,right?'right':'left'),to=port(t,right?'left':'right'),a=locate(f),b=locate(to),mid=(a.x+b.x)/2;
   const ps=[a,P(mid,a.y),P(mid,b.y),b];
   if(clearRoute(ps,n,t)){edges.push({points:[f,P(mid,a.y),P(mid,b.y),to],label:'CALL',arrow:false,style:'call'});links++}
  }
 }
 const width=Math.max(420,maxX),height=Math.max(360,maxY+24);
 if(nodes.length>2200||width>100000||height>100000)throw Error('The chart is too large to visualize. Try a smaller module or simplify the source.');
 if(nodes.length>140)warnings.push('Large program: the single editable slide may be difficult to read at normal presentation size. Zoom in or adjust shapes in the exported file.');
 return {title:project.title||'Complete Python program',nodes,edges,groups,...(aia?{root:appRoot.id,screenTrees}:{}),width,height,classroom:true,python:py,warnings:[...new Set(warnings)]};
}
const api={read:parsePython,overview:build,logicalLines,truth};
if(typeof module!=='undefined')module.exports=api;else root.PythonFlow=api;
})(typeof window!=='undefined'?window:globalThis);
