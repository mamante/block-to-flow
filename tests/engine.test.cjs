const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dest=path.join(__dirname,'..');
const E=require(path.join(dest,'engine.js'));global.FlowEngine=E;
eval(fs.readFileSync(path.join(dest,'pptx-base.js'),'utf8').replace('window.PPTX_BASE','global.PPTX_BASE'));
const P=require(path.join(dest,'pptx.js'));
const action=(label)=>({kind:'process',label,source:'test'});
const repeat={kind:'repeat',label:'Repeat 4 times',count:'4',body:[action('Step A'),action('Step B')]};
const decision={kind:'if',label:'Bumper pressed?',yes:[action('Stop motor')],no:[repeat,action('Move motor')]};
const script={title:'When started',trigger:'Start',source:'v5_events_when_started',statements:[action('Spin motor'),decision,{kind:'stop',label:'Stop project'}]};
const g=E.layout(script,{screen:true});
assert.equal(g.nodes.filter(n=>n.kind==='decision').length,2);
assert(g.edges.some(e=>e.label==='Yes')&&g.edges.some(e=>e.label==='No'));
for(const e of g.edges) for(const p of E.points(g,e)) assert(p.x>=0&&p.x<=g.width&&p.y>=0&&p.y<=g.height,JSON.stringify(p));
for(const n of g.nodes)for(const m of g.nodes)if(n.id<m.id)assert(!(n.x<m.x+m.w&&n.x+n.w>m.x&&n.y<m.y+m.h&&n.y+n.h>m.y),'Overlapping shapes');
const infinite=E.layout({...script,statements:[{kind:'forever',body:[action('Spin motor')]},action('Unreachable step')]},{screen:true});
assert(!infinite.nodes.some(n=>n.label==='Unreachable step'||n.label==='End started script'));
const bytes=P.build([g,infinite],{project:'Synthetic test'});assert(bytes.length>1000);assert.equal(new DataView(bytes.buffer).getUint32(0,true),0x04034b50);
console.log('Flowchart layout, branching, loops and PPTX packaging checks passed.');
// Complete-program classroom flow: source order, a single repeat check, one drawing.
const started={title:'When started',trigger:'Start',source:'v5_events_when_started',statements:[
 {kind:'process',label:'Spin Motor1 forward',source:'v5_motion_spin'},
 {kind:'process',label:'Wait 10 seconds',source:'v5_control_wait'},
 {kind:'io',label:'Move cursor to next row',source:'v5_screen_cursor_next_row'},
 {kind:'io',label:'Print "Robot stopped"',source:'v5_screen_print'},action('Stop motor')
]};
const bumper={title:'Bumper event',trigger:'When BumperA pressed',source:'v5_events_when_bumper',statements:[action('Stop motor'),{kind:'repeat',count:'4',label:'Repeat 4 times',source:'v5_control_repeat',body:Array.from({length:8},(_,i)=>action('Loop step '+(i+1)))},action('Loop complete'),action('Stop motor')]};
const limit={title:'Limit switch event',trigger:'When LimitSwitchH pressed',source:'v5_events_when_limit',statements:[action('Stop motor'),{kind:'stop',label:'Stop project',source:'v5_control_stop_project'}]};
const all=E.overview({scripts:[started,bumper,limit]},{screen:true,detail:false});
assert.equal(all.groups.length,3);
assert.equal(all.nodes.filter(n=>n.kind==='decision').length,3);
assert(all.nodes.some(n=>n.label==='Spin Motor1 forward; Wait 10 seconds'));
assert(!all.nodes.some(n=>n.label.includes('Move cursor')));
assert(all.nodes.some(n=>n.label==='Repeated loop 4 times?'&&n.variant==='loop'));
assert(all.edges.some(e=>e.label==='No'&&e.style==='loop'));
assert(all.edges.some(e=>e.style==='listener'));
for(const e of all.edges)for(const p of E.points(all,e))assert(p.x>=0&&p.x<=all.width&&p.y>=0&&p.y<=all.height);
for(const n of all.nodes)for(const m of all.nodes)if(n.id<m.id)assert(!(n.x<m.x+m.w&&n.x+n.w>m.x&&n.y<m.y+m.h&&n.y+n.h>m.y),'Overview overlapping shapes');
const overviewBytes=P.build([all],{project:'Complete program test',mono:true});
assert(overviewBytes.length>1000);
const detail=E.overview({scripts:[started,bumper,limit]},{screen:true,detail:true});
assert(detail.nodes.some(n=>n.label==='Move cursor to next row'));
assert.equal(detail.groups.length,3);
const nested=E.overview({scripts:[script,limit]},{screen:true,detail:false});
assert(nested.nodes.some(n=>n.kind==='decision'&&n.label==='Bumper pressed?'));
for(const diagram of [g,all,nested,detail]){
 const loop=diagram.nodes.find(E.isLoopDecision);assert(loop,'semantic loop decision marker');
 assert.equal(E.nodePalette(loop,true).fill,'#fde8e9');
 assert.equal(E.nodePalette({...loop,highlight:false},true).fill,'#ffffff');
 assert.equal(E.nodePalette({...loop,unreachable:true},true).fill,'#ffffff');
 for(const d of diagram.nodes.filter(n=>n.kind==='decision'&&!E.isLoopDecision(n)))assert.equal(E.nodePalette(d,true).fill,'#ffffff');
}
assert.equal(nested.groups.length,2);
console.log('Classroom overview, three event entries, simplified/detailed views, one-slide export checks passed.');
