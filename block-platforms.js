/* Native VEXcode VR and App Inventor imports. Static browser-only analysis.
 * The AIA reader extracts only .bky workspaces. No application code is run.
 */
(function(root){
"use strict";
const E=root.FlowEngine||(typeof require==='function'?require('./engine.js'):null);
const PY=root.PythonFlow||(typeof require==='function'?require('./python-engine.js'):null);
const C=(n,t)=>n?.children?.filter(x=>!t||x.tag===t)||[],one=(n,t)=>C(n,t)[0],typ=n=>n?.attrs?.type||'',field=(n,k)=>C(n,'field').find(x=>x.attrs.name===k)?.text||'';
const named=(n,t,k)=>C(n,t).find(x=>x.attrs.name===k),sub=(n,t,k)=>{const q=named(n,t,k);return one(q,'block')||one(q,'shadow')},next=n=>one(one(n,'next'),'block'),mut=n=>one(n,'mutation')?.attrs||{};
const off=n=>n?.attrs?.disabled==='true'||n?.attrs?.enabled==='false';
const title=s=>String(s||'').replace(/^(pg_|controls_|component_|lists_|dictionaries_|math_|logic_|text_)/,'').replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const sensor=s=>({leftbumper:'Left bumper',rightbumper:'Right bumper',frontdistance:'Front distance sensor',down_eye:'Down eye',front_eye:'Front eye',downeye:'Down eye',fronteye:'Front eye'})[s.toLowerCase()]||title(s);
const direction=s=>({fwd:'forward',rev:'reverse',pct:'%',in:'inches',mm:'mm',degrees:'degrees',deg:'degrees'})[s]||s;
const units=s=>({pct:'%',in:'inches',mm:'mm',cm:'cm',deg:'degrees',seconds:'seconds',sec:'seconds',msec:'ms'})[s]||s;
const jsonArray=s=>{try{const v=JSON.parse(s||'[]');return Array.isArray(v)?v.map(String):[]}catch{return []}};
const ordered=(n,tag,prefix)=>C(n,tag).filter(x=>!prefix||String(x.attrs.name).startsWith(prefix)).sort((a,b)=>String(a.attrs.name).localeCompare(String(b.attrs.name),'en',{numeric:true}));
const vrColor=s=>({'#000000ff':'black','#0000ffff':'blue','#00ff00ff':'green','#ff0000ff':'red','#ffffffff':'white'})[s.toLowerCase()]||s;
function xmlTree(xml){
 if(typeof xml!=='string'||xml.length>5_000_000)throw Error('The Blocks workspace is too large or invalid.');
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported XML document type or entity declaration.');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement?.localName!=='xml')throw Error('The Blocks workspace XML could not be read.');
 let count=0;
 function norm(e,depth=0){
  if(depth>180||++count>85000)throw Error('The workspace XML exceeds the supported nesting or size limit.');
  return {tag:e.localName,attrs:Object.fromEntries([...e.attributes].map(a=>[a.name,a.value])),text:e.children.length?'':e.textContent,children:[...e.children].map(x=>norm(x,depth+1))};
 }
 return norm(doc.documentElement);
}
const MAX_AIA=50*1024*1024,MAX_BKY=2*1024*1024,MAX_BKY_TOTAL=8*1024*1024;
function crc32(bytes){
 let crc=0xffffffff;
 for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1}
 return (crc^0xffffffff)>>>0;
}
async function inflateRaw(bytes,expected){
 if(typeof DecompressionStream!=='function')throw Error('This browser cannot unpack compressed App Inventor projects. Use a current Chrome, Edge, Firefox, or other browser with raw DEFLATE support.');
 let stream;
 try{stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}
 catch{throw Error('This browser does not support raw ZIP decompression. Use a current browser.')}
 const reader=stream.getReader(),parts=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>expected||size>MAX_BKY){await reader.cancel();throw Error('App Inventor workspace exceeds its declared size.')}parts.push(value)}}
 catch(e){throw Error('Invalid or oversized compressed Blocks workspace: '+e.message)}
 if(size!==expected)throw Error('Compressed Blocks workspace has an incorrect size.');
 const out=new Uint8Array(size);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length}return out;
}
async function readAiaEntries(input){
 const a=input instanceof Uint8Array?input:new Uint8Array(input);
 if(a.length>MAX_AIA)throw Error('App Inventor projects larger than 50 MB are not supported.');
 if(a.length<22)throw Error('This is not a valid App Inventor ZIP project.');
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 const bound=(p,n)=>{if(!Number.isSafeInteger(p)||!Number.isSafeInteger(n)||p<0||n<0||p+n>a.length)throw Error('Invalid ZIP archive bounds.');};
 let end=-1;
 for(let p=a.length-22;p>=Math.max(0,a.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===a.length){end=p;break}
 if(end<0)throw Error('The App Inventor archive directory was not found.');
 if(u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('Split ZIP archives are not supported.');
 const n=u16(end+10),size=u32(end+12),offset=u32(end+16);
 if(n===65535||n>4000||size===0xffffffff||offset===0xffffffff||offset+size>end)throw Error('Unsupported ZIP64 or oversized project directory.');
 bound(offset,size);let p=offset,total=0;const entries=[],decoder=new TextDecoder('utf-8',{fatal:true});
 for(let i=0;i<n;i++){
  bound(p,46);if(p+46>offset+size||u32(p)!==0x02014b50)throw Error('Invalid ZIP directory entry.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),uncompressed=u32(p+24),fl=u16(p+28),el=u16(p+30),cl=u16(p+32),loc=u32(p+42);
  bound(p+46,fl+el+cl);if(p+46+fl+el+cl>offset+size)throw Error('Invalid ZIP entry name.');
  let name;
  try{name=decoder.decode(a.subarray(p+46,p+46+fl))}catch{name=String.fromCharCode(...a.subarray(p+46,p+46+fl))}
  p+=46+fl+el+cl;
  if(!name.toLowerCase().endsWith('.bky'))continue;
  if(entries.length>=32||uncompressed>MAX_BKY||(total+=uncompressed)>MAX_BKY_TOTAL)throw Error('Too many or oversized App Inventor screen workspaces.');
  if(flags&1||![0,8].includes(method)||[compressed,uncompressed,loc].includes(0xffffffff))throw Error('Unsupported encrypted, ZIP64, or compressed Blocks workspace.');
  bound(loc,30);if(loc>=offset||u32(loc)!==0x04034b50||u16(loc+8)!==method)throw Error('Invalid local ZIP entry.');
  const lflags=u16(loc+6);if(lflags&1)throw Error('Encrypted Blocks workspaces are not supported.');
  const start=loc+30+u16(loc+26)+u16(loc+28);bound(start,compressed);if(start+compressed>offset)throw Error('ZIP entry extends into the central directory.');
  const raw=a.subarray(start,start+compressed);
  const bytes=method===0?raw:await inflateRaw(raw,uncompressed);
  if(bytes.length!==uncompressed||crc32(bytes)!==crc)throw Error('App Inventor workspace failed its size or checksum check.');
  const screen=name.split('/').pop().replace(/\.bky$/i,'');
  if(!screen||entries.some(e=>e.screen===screen))throw Error('Duplicate or invalid App Inventor screen workspace names.');
  let xml;try{xml=decoder.decode(bytes)}catch{throw Error('A Blocks workspace is not valid UTF-8.')}
  entries.push({screen,xml});
 }
 if(!entries.length)throw Error('No .bky Blocks workspaces found. Export the source project as an .aia, not an APK.');
 entries.sort((a,b)=>a.screen==='Screen1'?-1:b.screen==='Screen1'?1:a.screen.localeCompare(b.screen,'en',{numeric:true}));
 return entries;
}
function makeContext(flavor,screen,warnings,defs,budget){
 const warn=t=>warnings.add(t);
 const key=n=>flavor==='vr'?'vr:'+n:screen+':'+n;
 const source=n=>(flavor==='vr'?'VEXcode VR':'App Inventor · '+screen)+' · '+typ(n);
 const clip=(text,max=340)=>{const s=String(text??'');if(s.length>max){warn('A long block label or literal was shortened for readability. Review the original project.');return s.slice(0,max-1)+'…'}return s};
 const textLiteral=s=>JSON.stringify(clip(s,90));
 const result=(n,kind,label,more={})=>{const comment=one(n,'comment')?.text;return {kind,source:source(n),label:clip(label),notes:comment?[clip(comment,240)]:[],...more}};
 const process=(n,label,shapeKind='process',extra={})=>result(n,'statement',label,{shapeKind,...extra});
 const val=(n,...names)=>{for(const name of names){const q=sub(n,'value',name);if(q)return expr(q)}return '…'};
 const argList=(n,prefix='ARG')=>ordered(n,'value',prefix).map(v=>expr(one(v,'block')||one(v,'shadow')));
 const values=(n)=>ordered(n,'value').map(v=>[v.attrs.name,expr(one(v,'block')||one(v,'shadow'))]);
 const fs=n=>C(n,'field').filter(f=>!f.attrs.name?.includes('mutator')).map(f=>[f.attrs.name,clip(f.text,80)]);
 const generic=n=>{const args=fs(n).concat(values(n));return title(typ(n))+(args.length?' ('+args.map(([k,v])=>title(k)+': '+v).join(', ')+')':'')};
 function component(n){const m=mut(n);if(m.is_generic==='true'){const actual=sub(n,'value','COMPONENT');return actual?expr(actual):'any '+(m.component_type||'component')}return m.instance_name||field(n,'COMPONENT_SELECTOR')||m.component_type||'component'}
 function procedure(n){
  const m=mut(n);
  if(flavor==='vr'){
   const d=defs.get(m.proceduredefid)||defs.get(m.proccode),code=m.proccode||d?.code||field(n,'NAME')||'My Block';
   const ids=jsonArray(m.argumentids||d?.idsRaw),args=ids.length?ids.map(id=>val(n,id)):argList(n);
   let i=0,display=code.replace(/%[snbf]/g,()=>args[i++]||'…');
   if(i===0&&args.length)display+=' ('+args.join(', ')+')';
   return {name:display,ref:d?.key||key(m.proceduredefid||code)};
  }
  const name=m.name||field(n,'PROCNAME')||field(n,'NAME')||'procedure';
  return {name:name+'('+argList(n).join(', ')+')',ref:key(name)};
 }
 function expr(n,depth=0){
  if(!n)return '…';
  // All normalized trees are checked before entry. Bound recursive expression
  // expansion and label lengths for a classroom diagram.
  if(++budget.expressions>20000)throw Error('The project contains too many expression blocks.');
  const t=typ(n),f=k=>field(n,k),v=(...k)=>val(n,...k),m=mut(n);
  if(/^math_(?:number|positive_number|whole_number|integer|angle|number_string)$/.test(t))return f('NUM')||'0';
  if(t==='text')return textLiteral(f('TEXT'));
  if(t==='comment_text')return f('comment')||f('COMMENT');
  if(t==='logic_boolean'||t==='logic_false'||t==='logic_true')return (f('BOOL')||t.replace('logic_','')).toLowerCase();
  if(/^color_/.test(t)||t==='colour_picker_rgb')return vrColor(f('COLOR')||f('COLOUR')||title(t));
  if(['variables_get','pg_variables_variable','lexical_variable_get'].includes(t))return f('VAR')||f('VARIABLE')||'variable';
  if(['argument_reporter_string_number','argument_reporter_boolean'].includes(t))return f('VALUE')||f('NAME')||'argument';
  if(t==='logic_negate'||t==='pg_operator_not')return 'not ('+v('BOOL','OPERAND')+')';
  const bin={math_subtract:'−',math_multiply:'×',math_division:'÷',math_divide:'÷',pg_operator_add:'+',pg_operator_subtract:'−',pg_operator_multiply:'×',pg_operator_divide:'÷',pg_operator_mod:'mod',pg_operator_modulo:'mod',math_power:'^'};
  if(t in bin)return '('+v('A','NUM1')+' '+bin[t]+' '+v('B','NUM2')+')';
  if(['math_add','math_min','math_max'].includes(t)){const aa=argList(n,'NUM');return t==='math_add'?'('+aa.join(' + ')+')':title(t)+'('+aa.join(', ')+')'}
  if(['logic_compare','math_compare','pg_operator_comparison','math_arithmetic','logic_operation','logic_and','logic_or','pg_operator_and_or'].includes(t)){
   const raw=f('OP')||f('COMPARISON')||f('CHECK')||t.replace('logic_','');
   const op=({ADD:'+',MINUS:'−',MULTIPLY:'×',DIVIDE:'÷',POWER:'^',EQ:'=',NEQ:'≠',LT:'<',LTE:'≤',GT:'>',GTE:'≥',AND:'and',OR:'or'})[raw]||raw;
   return '('+v('A','NUM1','OPERAND1')+' '+op+' '+v('B','NUM2','OPERAND2')+')';
  }
  if(t==='pg_sensing_timer_value')return 'timer value';
  if(t==='pg_sensing_bumper')return sensor(f('BUMPER'))+' pressed';
  if(t==='pg_sensing_distance_found')return sensor(f('DISTANCE'))+' detects object';
  if(t==='pg_sensing_distance_distance')return sensor(f('DISTANCE'))+' distance ('+units(f('UNITS'))+')';
  if(t==='pg_sensing_optical_color')return sensor(f('OPTICAL'))+' detects '+f('COLORS');
  if(t.startsWith('pg_sensing_')){warn('VR sensor expression formatted from block: '+t);return generic(n)}
  if(t==='component_set_get')return component(n)+'.'+(m.property_name||f('PROP')||'property');
  if(t==='component_method')return component(n)+'.'+(m.method_name||'method')+'('+argList(n).join(', ')+')';
  if(['procedures_call','procedures_callreturn','procedures_callnoreturn'].includes(t))return procedure(n).name;
  if(t==='lists_create_with')return '['+argList(n,'ADD').join(', ')+']';
  if(t==='lists_is_empty')return 'is empty('+v('LIST')+')';
  if(t==='lists_length')return 'length('+v('LIST')+')';
  if(t==='lists_select_item')return 'item '+v('NUM','INDEX')+' of '+v('LIST');
  if(t==='lists_position_in')return 'position of '+v('ITEM')+' in '+v('LIST');
  if(t==='text_join')return 'join('+argList(n,'ADD').join(', ')+')';
  if(t==='dictionaries_create_with')return 'dictionary('+argList(n,'ADD').join(', ')+')';
  if(t==='pair')return v('KEY')+': '+v('VALUE');
  if(t==='dictionaries_lookup')return 'lookup '+v('KEY')+' in '+v('DICT')+'; default '+v('NOTFOUND');
  if(t==='math_round')return (f('OP')||'round').toLowerCase()+'('+v('NUM')+')';
  if(t==='controls_choose'){warn('Conditional expressions are shown as expressions rather than separate branches.');return 'choose '+v('TEST','IF0')+' ? '+v('THENRETURN','THEN','DO0')+' : '+v('ELSERETURN','ELSE')}
  warn((flavor==='vr'?'VR':'App Inventor')+' expression shown using original block type: '+t);
  return clip(generic(n));
 }
 function callRefs(n){
  const refs=new Set();
  function visit(q){if(!q)return;if(['procedures_call','procedures_callnoreturn','procedures_callreturn'].includes(typ(q)))refs.add(procedure(q).ref);for(const v of C(q,'value'))visit(one(v,'block')||one(v,'shadow'))}
  visit(n);return [...refs];
 }
 function body(n,...names){for(const name of names){const q=sub(n,'statement',name);if(q)return seq(q)}return []}
 const condition=(n,...names)=>val(n,...names);
 const decision=(n,c,yes,no=[])=>result(n,'if',clip(c)+'?',{condition:clip(c),yes,no});
 const repeat=(n,label,extra={})=>result(n,'for',label,{condition:'',body:body(n,'SUBSTACK','DO'),otherwise:[],target:'iteration',iterable:'',...extra});
 const loop=(n,c,label,extra={})=>result(n,'while',label,{condition:c,body:body(n,'SUBSTACK','DO'),otherwise:[],...extra});
 function vrStatement(n){
  const t=typ(n),f=k=>field(n,k),v=(...k)=>val(n,...k);
  const waitSuffix=f('anddontwait_mutator').toLowerCase()==='true'?' (do not wait)':'';
  switch(t){
   case 'pg_drivetrain_drive_for':return process(n,'Drive '+direction(f('DIRECTION'))+' '+v('AMOUNT')+' '+units(f('UNITS'))+waitSuffix);
   case 'pg_drivetrain_drive':return process(n,'Drive '+direction(f('DIRECTION')));
   case 'pg_drivetrain_turn_for':return process(n,'Turn '+direction(f('TURNDIRECTION'))+' '+v('AMOUNT')+' degrees'+waitSuffix);
   case 'pg_drivetrain_turn':return process(n,'Turn '+direction(f('TURNDIRECTION')));
   case 'pg_drivetrain_turn_to_heading':return process(n,'Turn to heading '+v('HEADING','AMOUNT')+' degrees'+waitSuffix);
   case 'pg_drivetrain_turn_to_rotation':return process(n,'Turn to rotation '+v('ROTATION','AMOUNT')+' degrees'+waitSuffix);
   case 'pg_drivetrain_set_drive_velocity':return process(n,'Set drive velocity to '+v('VELOCITY')+' '+units(f('UNITS')));
   case 'pg_drivetrain_set_turn_velocity':return process(n,'Set turn velocity to '+v('VELOCITY')+' '+units(f('UNITS')));
   case 'pg_drivetrain_stop_driving':return process(n,'Stop driving');
   case 'pg_looks_move_pen':return process(n,'Pen '+direction(f('DIRECTIONS','DIRECTION')||f('DIRECTION')));
   case 'pg_looks_set_pen_color':return process(n,'Set pen color to '+vrColor(f('COLORS')||f('COLOR')));
   case 'pg_looks_set_pen_color_plus':return process(n,'Set pen color to '+v('COLOR'));
   case 'pg_looks_next_row':return process(n,'Move cursor to next row','io',{formatting:true});
   case 'pg_looks_clear_all_rows':case 'pg_looks_clear_screen':return process(n,'Clear screen','io',{formatting:true});
   case 'pg_looks_print':return process(n,'Print '+v('DATA')+(f('andsetcursortonextrow_mutator').toLowerCase()==='true'?' · next row':''),'io');
   case 'pg_sensing_reset_timer':return process(n,'Reset timer');
   case 'pg_variables_set_variable':return process(n,'Set '+f('VARIABLE')+' to '+v('VALUE'));
   case 'pg_variables_change_variable':return process(n,'Change '+f('VARIABLE')+' by '+v('VALUE'));
   case 'pg_control_wait':return process(n,'Wait '+v('DURATION','TIME')+' '+(units(f('UNITS'))||'seconds'));
   case 'pg_control_repeat':{const count=v('TIMES');return repeat(n,'Another of '+count+' repetitions?',{zeroIteration:/^0+$/.test(count),initialLabel:'Initialize repetition count: '+count+'\n(implicit)',implicitLabel:'Begin next repetition\n(implicit)'})}
   case 'pg_control_forever':return loop(n,'True','Repeat forever',{alwaysTrue:true});
   case 'pg_control_repeat_until':case 'pg_control_repeatUntil':{const q=condition(n,'CONDITION');return loop(n,'not ('+q+')','Not yet: '+q+'?')}
   case 'pg_control_wait_until':case 'pg_control_waitUntil':{const q=condition(n,'CONDITION');return loop(n,'not ('+q+')','Not yet: '+q+'?',{body:[process(n,'Wait and recheck','process',{conceptual:true})]})}
   case 'pg_control_if':case 'pg_control_if_then':case 'pg_control_if_then_else':case 'pg_control_if_else':case 'pg_control_ifelse':return decision(n,condition(n,'CONDITION'),body(n,'SUBSTACK'),body(n,'SUBSTACK2'));
   case 'pg_control_stop_project':return result(n,'return','Program end (stop project)',{shapeKind:'terminal'});
   case 'pg_control_break':return result(n,'break','Break loop');
   case 'pg_control_continue':return result(n,'continue','Continue loop');
   case 'procedures_call':{const proc=procedure(n);return process(n,'Call '+proc.name,'function',{callTargets:[proc.ref]})}
  }
  if(/^pg_(?:drivetrain|looks|sensing|sound)_/.test(t)&&!C(n,'statement').length){warn('Review automatically formatted VR command: '+t);return process(n,generic(n));}
  warn('Unsupported VR statement: '+t+(C(n,'statement').length?' (nested logic not expanded)':''));
  return process(n,'Review: '+generic(n)+(C(n,'statement').length?' [nested logic not converted]':''),'unknown');
 }
 function aiaStatement(n){
  const t=typ(n),f=k=>field(n,k),v=(...k)=>val(n,...k),m=mut(n);
  let r;
  switch(t){
   case 'component_method':return process(n,'Call '+component(n)+'.'+(m.method_name||'method')+'('+argList(n).join(', ')+')','process',{callTargets:callRefs(n)});
   case 'component_set_get':
    if(m.set_or_get==='get'){warn('Property-get block in a statement position. Review this workspace.');return process(n,'Review: '+expr(n),'unknown')}
    return process(n,'Set '+component(n)+'.'+(m.property_name||f('PROP')||'property')+' to '+v('VALUE'),'process',{callTargets:callRefs(n)});
   case 'global_declaration':return process(n,'Initialize global '+f('NAME')+' to '+v('VALUE'),'preparation',{callTargets:callRefs(n)});
   case 'lexical_variable_set':return process(n,'Set '+f('VAR')+' to '+v('VALUE'),'process',{callTargets:callRefs(n)});
   case 'controls_if':{
    const indices=new Set([0]);for(const x of C(n,'value'))if(/^IF\d+$/.test(x.attrs.name))indices.add(Number(x.attrs.name.slice(2)));
    for(const x of C(n,'statement'))if(/^DO\d+$/.test(x.attrs.name))indices.add(Number(x.attrs.name.slice(2)));
    const k=Number(m.elseif);if(Number.isInteger(k)&&k>=0&&k<=40)for(let i=1;i<=k;i++)indices.add(i);
    if(indices.size>50)throw Error('Too many conditional branches.');
    let no=body(n,'ELSE');for(const i of [...indices].sort((a,b)=>b-a)){const c=condition(n,'IF'+i);no=[decision(n,c,body(n,'DO'+i),no)]}return no[0];
   }
   case 'controls_while':return loop(n,condition(n,'TEST','BOOL','CONDITION'),'while '+condition(n,'TEST','BOOL','CONDITION')+'?');
   case 'controls_forEach':case 'controls_for_each':{const varName=f('VAR')||'item',list=v('LIST');return repeat(n,'More items in '+list+'?',{target:varName,iterable:list,initialLabel:'Prepare iteration over '+list+'\n(implicit)',implicitLabel:'Assign next item to '+varName+'\n(implicit)'})}
   case 'controls_forRange':case 'controls_for_range':{const varName=f('VAR')||'number';return repeat(n,'Next '+varName+' from '+v('START')+' to '+v('END')+' by '+v('STEP')+'?',{target:varName,initialLabel:'Prepare range for '+varName+'\n(implicit)',implicitLabel:'Assign next range value to '+varName+'\n(implicit)'})}
   case 'controls_break':return result(n,'break','Break loop');
   case 'controls_continue':return result(n,'continue','Continue loop');
   case 'procedures_callnoreturn':case 'procedures_callreturn':{const proc=procedure(n);return process(n,'Call '+proc.name,'function',{callTargets:callRefs(n)})}
   case 'local_declaration_statement':{
    const fields=ordered(n,'field','VAR'),initializers=fields.map(x=>{const i=x.attrs.name.slice(3);return process(n,'Initialize local '+x.text+' to '+v('DECL'+i),'process',{callTargets:callRefs(n)})});
    return [...initializers,...body(n,'STACK','DO'),process(n,'End local scope','process',{conceptual:true})];
   }
   case 'lists_add_items':return process(n,'Add '+argList(n,'ITEM').join(', ')+' to '+v('LIST'),'process',{callTargets:callRefs(n)});
   case 'lists_remove_item':return process(n,'Remove item '+v('INDEX','NUM')+' from '+v('LIST'),'process',{callTargets:callRefs(n)});
   case 'lists_replace_item':return process(n,'Replace item '+v('NUM','INDEX')+' of '+v('LIST')+' with '+v('ITEM'),'process',{callTargets:callRefs(n)});
   case 'lists_insert_item':return process(n,'Insert '+v('ITEM')+' at '+v('INDEX','NUM')+' in '+v('LIST'),'process',{callTargets:callRefs(n)});
   case 'dictionaries_set_pair':return process(n,'Set key '+v('KEY')+' in '+v('DICT')+' to '+v('VALUE'),'process',{callTargets:callRefs(n)});
   case 'controls_openAnotherScreen':case 'controls_openAnotherScreenWithStartValue':return process(n,'Open screen '+v('SCREEN','SCREENNAME')+(t.endsWith('WithStartValue')?' with value '+v('STARTVALUE'):''));
   case 'controls_closeScreen':return process(n,'Close this screen');
   case 'controls_closeScreenWithValue':return process(n,'Close screen with value '+v('SCREEN','RESULT','VALUE'));
   case 'controls_closeApplication':return process(n,'Close application');
   case 'controls_evaluate_but_ignore':return process(n,'Evaluate '+v('VALUE','EXPRESSION')+' (ignore result)','process',{callTargets:callRefs(n)});
  }
  warn('Unsupported App Inventor statement: '+t+(C(n,'statement').length?' (nested logic not expanded)':''));
  return process(n,'Review: '+generic(n)+(C(n,'statement').length?' [nested logic not converted]':''),'unknown');
 }
 function seq(n){
  const out=[];let notes=[];
  while(n){
   if(++budget.blocks>2500)throw Error('This project exceeds the 2,500 executable-block classroom limit.');
   if(!off(n)){
    const t=typ(n);
    if(t==='pg_other_comment'||t==='comment_multiline'){notes.push(clip(field(n,'COMMENT')||val(n,'COMMENT'),240))}
    else {
     const parsed=flavor==='vr'?vrStatement(n):aiaStatement(n);
     const list=Array.isArray(parsed)?parsed:[parsed];
     if(notes.length&&list.length){list[0].notes=[...(list[0].notes||[]),...notes];notes=[]}
     out.push(...list);
    }
   }
   n=next(n);
  }return out;
 }
 return {seq,body,expr,process,result,procedure,callRefs,source,key,clip};
}
function readVr(text){
 let data;try{data=JSON.parse(text)}catch{throw Error('This is not a valid VEXcode VR JSON project.')}
 if(!data||data.mode!=='Blocks'||data.platform!=='PG'||typeof data.workspace!=='string')throw Error('Choose a native VEXcode VR Blocks (.vrblocks) project.');
 return parseVr(xmlTree(data.workspace),data);
}
function parseVr(tree,data={}){
 const warnings=new Set(),defs=new Map(),budget={blocks:0,expressions:0},top=C(tree,'block'),scripts=[];
 for(const b of top)if(typ(b)==='procedures_definition'&&!off(b)){
  const proto=sub(b,'statement','custom_block'),m=mut(proto),code=m.proccode||field(b,'NAME')||'My Block',id=m.proceduredefid||code,names=jsonArray(m.argumentnames);
  let i=0;const display=code.replace(/%[snbf]/g,()=>names[i++]||'argument');
  const d={key:'vr:'+id,code,display,idsRaw:m.argumentids||'',args:names};
  defs.set(id,d);defs.set(code,d);
 }
 const ctx=makeContext('vr','',warnings,defs,budget);
 for(const b of top){
  if(off(b))continue;
  const t=typ(b);
  if(t==='pg_events_when_started')scripts.push({title:'When started',trigger:'Program start',source:t,notes:['VEXcode VR program start.'],endLabel:'Program end',statements:ctx.seq(next(b)||sub(b,'statement','SUBSTACK'))});
  else if(t==='procedures_definition'){
   const m=mut(sub(b,'statement','custom_block')),d=defs.get(m.proceduredefid||m.proccode)||{key:'vr:'+field(b,'NAME'),display:field(b,'NAME')||'My Block'};
   const name='My Block: '+d.display;
   scripts.push({title:name,source:t,trigger:name,definition:{name:d.key,signature:d.display,source:ctx.source(b),notes:['My Block body is entered when called.']},endLabel:'Return to caller',statements:ctx.seq(next(b)||sub(b,'statement','STACK'))});
  }else if(t.startsWith('pg_events_')){
   const label=title(t.replace('pg_events_',''))+' '+C(b,'field').map(f=>f.text).join(' ');
   scripts.push({title:label,trigger:'When '+label.trim(),source:t,endLabel:'Event handler complete',notes:['Independent event entry; not sequential with the main program.'],statements:ctx.seq(next(b)||sub(b,'statement','SUBSTACK'))});
   warnings.add('Review VR event label: '+t);
  }else warnings.add('Detached VR block stack ignored: '+t);
 }
 if(!scripts.length)throw Error('No executable VR event or My Block stacks found.');
 scripts.sort((a,b)=>(b.source==='pg_events_when_started')-(a.source==='pg_events_when_started'));
 return {language:'vr',title:'Complete VEXcode VR program',version:data.fileFormat||'',playground:data.playground||'',scripts,functions:[],warnings:[...warnings]};
}
async function readAia(input){
 const entries=await readAiaEntries(input);
 return parseAiaScreens(entries.map(e=>({screen:e.screen,tree:xmlTree(e.xml)})));
}
function parseAiaScreens(screens){
 const warnings=new Set(['App Inventor handlers run independently when their events occur. Dashed screen, event and procedure links show scope or references, not sequential execution. Review literal values before sharing; they may contain credentials or private data.']);
 const budget={blocks:0,expressions:0},scripts=[];
 for(const {screen,tree} of screens){
  const ctx=makeContext('aia',screen,warnings,new Map(),budget),top=C(tree,'block').filter(b=>!off(b));
  const globals=top.filter(b=>typ(b)==='global_declaration');
  if(globals.length){const steps=[];for(const g of globals)steps.push(...ctx.seq(g));scripts.push({screen,title:screen+' · Global initialization',trigger:screen+' · Initialize globals',source:'aia_globals',endLabel:'Globals initialized',notes:['Global declarations initialize values when the screen loads.'],statements:steps})}
  for(const b of top){
   const t=typ(b),m=mut(b);
   if(t==='global_declaration')continue;
   if(t==='component_event'){
    const component=m.is_generic==='true'?'any '+(m.component_type||'component'):m.instance_name||field(b,'COMPONENT_SELECTOR')||m.component_type||'component';
    const event=component+'.'+(m.event_name||'event'),label=screen+' · When '+event;
    scripts.push({screen,title:label,trigger:label,source:'aia_event:'+event,endLabel:'Handler complete',notes:['Independent event entry. It runs only when this event is raised.'],statements:ctx.body(b,'DO','STACK')}); 
   }else if(['procedures_defnoreturn','procedures_defreturn'].includes(t)){
    const name=field(b,'NAME')||m.name||'procedure',args=ordered(b,'field','VAR').map(x=>x.text),ma=C(one(b,'mutation'),'arg').map(x=>x.attrs.name||'argument'),signature=name+'('+(ma.length?ma:args).join(', ')+')';
    const label=screen+' · Procedure '+signature,statements=ctx.body(b,'STACK','DO');
    if(t==='procedures_defreturn')statements.push(ctx.result(b,'return','Return '+ctx.expr(sub(b,'value','RETURN')),{shapeKind:'terminal'}));
    scripts.push({screen,title:label,trigger:label,source:t,definition:{name:ctx.key(name),signature,source:ctx.source(b),notes:['Procedure body runs only when called.']},endLabel:'Return to caller',statements});
   }else warnings.add(screen+': Detached top-level block ignored: '+t);
  }
  if(!scripts.some(s=>s.screen===screen))scripts.push({screen,title:screen+' · No executable blocks',trigger:screen+' · No executable blocks',source:'aia_empty',endLabel:'No behavior',notes:['No supported executable stacks were found for this screen.'],statements:[]});
 }
 if(!screens.length)throw Error('No App Inventor screens found.');
 return {language:'aia',title:'Complete App Inventor project',screens:screens.map(x=>x.screen),scripts,functions:[],warnings:[...warnings]};
}
function overview(project,options={}){
 // Screen-format controls are meaningful for VR only. Never hide application
 // component operations such as changing a label or displaying a result.
 const warnings=[...project.warnings];
 const clean=(ss,loop=false)=>ss.flatMap(b=>{
  if(project.language==='vr'&&b.formatting&&(!options.detail||!options.screen))return [];
  if(['break','continue'].includes(b.kind)&&!loop){warnings.push('Review '+b.kind+' outside a loop; its control path could not be verified.');return [{...b,kind:'statement',shapeKind:'unknown',label:'Review: '+b.label}];}
  return [{...b,...(b.body?{body:clean(b.body,loop||['for','while'].includes(b.kind))}:{}),...(b.yes?{yes:clean(b.yes,loop)}:{}),...(b.no?{no:clean(b.no,loop)}:{}),...(b.otherwise?{otherwise:clean(b.otherwise,loop)}:{})}];
 });
 const scripts=project.scripts.map(s=>({...s,statements:clean(s.statements)}));
 const g=PY.overview({...project,scripts,warnings},options);
 return {...g,warnings:[...new Set([...g.warnings,...warnings.filter(w=>!project.warnings.includes(w))])]};
}
function v5Technical(project,options={}){
 const convert=seq=>seq.map(b=>{
  const base={source:b.source||'',notes:b.notes||[],label:b.label};
  if(b.kind==='if')return {...base,kind:'if',condition:b.label.replace(/\?$/,''),yes:convert(b.yes),no:convert(b.no)};
  if(b.kind==='repeat')return {...base,kind:'for',label:'Another of '+b.count+' repetitions?',condition:'',body:convert(b.body),otherwise:[],target:'iteration',iterable:'',zeroIteration:/^0+$/.test(String(b.count)),initialLabel:'Initialize repetition count: '+b.count+'\n(implicit)',implicitLabel:'Begin next repetition\n(implicit)'};
  if(b.kind==='forever'||b.kind==='until')return {...base,kind:'while',condition:b.kind==='forever'?'True':'not ('+b.label.replace(/\?$/,'')+')',label:b.kind==='forever'?'Repeat forever':'Not yet: '+b.label,body:convert(b.body),otherwise:[],alwaysTrue:b.kind==='forever'};
  if(b.kind==='stop')return {...base,kind:'return',label:'Program end (stop project)',shapeKind:'terminal'};
  return {...base,kind:'statement',shapeKind:b.kind};
 });
 return PY.overview({language:'v5',title:'Complete VEXcode V5 program',functions:[],scripts:project.scripts.map(s=>({...s,trigger:s.source==='v5_events_when_started'?'Program start':s.trigger,endLabel:s.source==='v5_events_when_started'?'Main script complete':s.source.startsWith('v5_events_')?'Event handler complete':'Return to caller',statements:convert(E.classroomSeq(s.statements,options))}))},options);
}
const api={v5Technical,readVr,parseVr,readAia,readAiaEntries,parseAiaScreens,overview,xmlTree,crc32};
if(typeof module!=='undefined')module.exports=api;else root.BlockPlatforms=api;
})(typeof window!=='undefined'?window:globalThis);
