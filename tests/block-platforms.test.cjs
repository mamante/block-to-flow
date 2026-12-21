const assert=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib');
const E=require('../engine'),B=require('../block-platforms');
eval(fs.readFileSync(require('node:path').join(__dirname,'../pptx-base.js'),'utf8').replace('window.PPTX_BASE','global.PPTX_BASE'));
const P=require('../pptx');
const n=(tag,attrs={},children=[],text='')=>({tag,attrs,children,text});
const f=(name,text)=>n('field',{name},[],String(text));
const block=(type,...kids)=>n('block',{type},kids);
const v=(name,b)=>n('value',{name},[b]);
const st=(name,...bs)=>n('statement',{name},[chain(...bs)]);
const chain=(...bs)=>bs.reduceRight((next,b)=>({...b,children:[...b.children,...(next?[n('next',{},[next])]:[])]}),null);
const num=x=>block('math_number',f('NUM',x));
const txt=x=>block('text',f('TEXT',x));
const m=attrs=>n('mutation',attrs);
const xml=(...bs)=>n('xml',{},bs);
const vr=()=>B.parseVr(xml(
 chain(block('pg_events_when_started'),
 block('pg_looks_move_pen',f('DIRECTIONS','down')),
 block('pg_control_repeat',v('TIMES',num(4)),st('SUBSTACK',block('pg_drivetrain_drive_for',f('DIRECTION','fwd'),f('UNITS','mm'),v('AMOUNT',num(100))))),
 block('pg_control_if_then_else',v('CONDITION',block('pg_sensing_bumper',f('BUMPER','leftbumper'))),st('SUBSTACK',block('pg_control_stop_project')),st('SUBSTACK2',block('procedures_call',m({proccode:'Raise pen',proceduredefid:'1'}))))),
 chain(block('procedures_definition',st('custom_block',block('procedures_prototype',m({proccode:'Raise pen',proceduredefid:'1'})))),block('pg_looks_move_pen',f('DIRECTIONS','up')))
 ),{fileFormat:'2.0.0'});
const event=(instance,event,...bs)=>block('component_event',m({instance_name:instance,event_name:event,component_type:'Button'}),st('DO',...bs));
const set=(prop,val)=>block('component_set_get',m({instance_name:'StatusLabel',component_type:'Label',property_name:prop,set_or_get:'set'}),v('VALUE',val));
const aia=()=>B.parseAiaScreens([{screen:'Screen1',tree:xml(
 block('global_declaration',f('NAME','count'),v('VALUE',num(0))),
 event('CheckButton','Click',block('controls_if',m({elseif:'1'}),v('IF0',block('logic_boolean',f('BOOL','TRUE'))),st('DO0',set('Text',txt('yes'))),v('IF1',block('logic_boolean',f('BOOL','FALSE'))),st('DO1',set('Text',txt('no'))),st('ELSE',set('Text',txt('other')))),block('procedures_callnoreturn',m({name:'Refresh'}))),
 event('Timer','Timer',block('controls_forEach',f('VAR','item'),v('LIST',block('lists_create_with',v('ADD0',num(1)),v('ADD1',num(2)))),st('DO',set('Text',block('lexical_variable_get',f('VAR','item')))))),
 block('procedures_defnoreturn',f('NAME','Refresh'),st('STACK',set('Text',txt('ready'))))
 )},{screen:'Screen2',tree:xml(event('Button2','Click',set('Text',txt('next'))))}]);
function verify(g,sections){
 assert.equal(g.groups.length,sections);
 const ids=new Set(g.nodes.map(n=>n.id));assert.equal(ids.size,g.nodes.length);
 for(const a of g.nodes){assert(a.x>=0&&a.y>=0&&a.x+a.w<=g.width&&a.y+a.h<=g.height);for(const b of g.nodes)if(a!==b)assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),'non-overlapping shapes');}
 for(const e of g.edges)for(const p of E.points(g,e))assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=g.width&&p.y>=0&&p.y<=g.height);
 for(const group of g.groups)assert(!g.edges.some(e=>e.style!=='call'&&e.points.at(-1).node===group.start),'independent section entry');
 const ppt=P.build([g],{mono:true,project:'Synthetic test'});assert(ppt.length>10000);
}
const vg=B.overview(vr(),{detail:true,screen:true});verify(vg,2);
assert(vg.nodes.some(n=>n.label.includes('Left bumper pressed')&&n.kind==='decision'));
assert(vg.nodes.some(n=>n.label==='Drive forward 100 mm'));
assert(vg.nodes.some(n=>n.label.includes('Raise pen')&&n.kind==='function'));
assert(vg.edges.some(e=>e.style==='loop'));
const ag=B.overview(aia(),{detail:true});verify(ag,5);
assert.equal(ag.nodes.filter(n=>n.kind==='decision').length,3);
assert(ag.nodes.some(n=>n.label.includes('Screen2')&&n.kind==='terminal'));
assert(ag.nodes.some(n=>n.label.includes('Assign next item to item')));
assert(ag.edges.some(e=>e.style==='loop'));assert(ag.nodes.some(n=>n.kind==='function'&&n.label.includes('Refresh')));
assert(ag.edges.some(e=>e.label==='TRUE'));assert(ag.edges.some(e=>e.label==='FALSE'));
// Minimal real ZIP generator: standard local headers, central directory, EOCD.
function zip(files){const local=[],central=[];let pos=0;for(const {name,data,method=8,badCrc=false} of files){
 const filename=Buffer.from(name),raw=Buffer.from(data),payload=method===8?zlib.deflateRawSync(raw):raw,crc=B.crc32(raw)^(badCrc?1:0);
 const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(method,8);h.writeUInt32LE(crc>>>0,14);h.writeUInt32LE(payload.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(filename.length,26);
 const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(method,10);c.writeUInt32LE(crc>>>0,16);c.writeUInt32LE(payload.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(filename.length,28);c.writeUInt32LE(pos,42);
 local.push(h,filename,payload);central.push(c,filename);pos+=h.length+filename.length+payload.length;
 }const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(pos,16);return Buffer.concat([...local,dir,end]);}
(async()=>{
 const entries=await B.readAiaEntries(zip([{name:'src/app/Screen2.bky',data:'<xml/>',method:0},{name:'src/app/Screen1.bky',data:'<xml/>'},{name:'assets/image.png',data:'not interpreted'}]));
 assert.deepEqual(entries.map(e=>[e.screen,e.xml]),[['Screen1','<xml/>'],['Screen2','<xml/>']]);
 await assert.rejects(B.readAiaEntries(Buffer.from('bad')),/valid/);
 await assert.rejects(B.readAiaEntries(zip([{name:'assets/image.png',data:'ignore'}])),/No .bky/);
 await assert.rejects(B.readAiaEntries(zip([{name:'Screen1.bky',data:'<xml/>',badCrc:true}])),/checksum/);
 await assert.rejects(B.readAiaEntries(zip([{name:'Screen1.bky',data:'<xml/>',method:99}])),/Unsupported/);
 await assert.rejects(B.readAiaEntries(zip([{name:'Screen1.bky',data:'<xml/>'},{name:'other/Screen1.bky',data:'<xml/>'}])),/Duplicate/);
 await assert.rejects(B.readAiaEntries(zip([{name:'Screen1.bky',data:Buffer.alloc(2*1024*1024+1)}])),/oversized/);
 console.log('VR and App Inventor: independent sections, decisions, loops, procedures, geometry, PPTX, ZIP safety and decompression passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={vr,aia};
