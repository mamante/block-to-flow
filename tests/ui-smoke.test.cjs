// Dependency-free interaction smoke check. This deliberately uses a minimal
// test DOM; a real-browser layout and Google Slides import are manual checks.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const repo=path.join(__dirname,'..'),html=fs.readFileSync(path.join(repo,'index.html'),'utf8');
const staticIds=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const ids=new Map();
class El{
 constructor(id){this.id=id;this.hidden=false;this.checked=['screen','redLoops','showGrid'].includes(id);this.style={};this.value='';this.clientWidth=900;this.clientHeight=700;this.scrollLeft=0;this.scrollTop=0;this.attrs={};const classes=new Set();this.classList={add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)},toggle(k,force){const on=force===undefined?!classes.has(k):!!force;if(on)classes.add(k);else classes.delete(k);return on}};this.open=false}
 setAttribute(k,v){this.attrs[k]=v} addEventListener(){} replaceChildren(...v){this.children=v}
 set innerHTML(x){this._html=x;for(const m of x.matchAll(/\bid="([^"]+)"/g))if(!ids.has(m[1]))ids.set(m[1],new El(m[1]))}
 get innerHTML(){return this._html||''}
 showModal(){this.open=true} close(){this.open=false} focus(){} scrollTo(){} click(){this.onclick?.()} append(){} remove(){}
}
for(const id of staticIds)ids.set(id,new El(id));
const doc={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),querySelector:()=>new El('workspace'),body:new El('body')};
const E=require('../engine.js'),PY=require('../python-engine.js'),B=require('../block-platforms.js'),Q=require('../diagram-quality.js'),parse=require('./example-xml.cjs');
const vrModel={language:'vr',scripts:[{title:'VR main',trigger:'Start',source:'pg_events_when_started',statements:[{kind:'statement',label:'Drive forward',source:'pg_drivetrain_drive'}]}],warnings:[]};
const aiaModel={language:'aia',scripts:[{screen:'Screen1',title:'When Button.Click',trigger:'Screen1 · When Button.Click',source:'aia_event:Button.Click',statements:[]}],warnings:[]};
const mockB={...B,readVr:text=>{const d=JSON.parse(text);return d.workspace?B.parseVr(parse(d.workspace),d):vrModel},readAia:async()=>aiaModel,xmlTree:parse};
eval(fs.readFileSync(path.join(repo,'pptx-base.js'),'utf8').replace('window.PPTX_BASE','global.PPTX_BASE'));
const P=require('../pptx.js');
const slideXml=g=>{
 const b=Buffer.from(P.build([g],{mono:!ids.get('colorShapes').checked}));
 for(let i=0;b.readUInt32LE(i)===0x04034b50;){
  const size=b.readUInt32LE(i+18),nameLen=b.readUInt16LE(i+26),extra=b.readUInt16LE(i+28),begin=i+30+nameLen+extra;
  if(b.toString('utf8',i+30,i+30+nameLen)==='ppt/slides/slide1.xml')return b.toString('utf8',begin,begin+size);
  i=begin+size;
 }
 throw Error('Slide not found');
};
const verifyLoopFill=(g,enabled,mono)=>{
 const svg=ids.get('chart').innerHTML,exported=vm.runInContext('svgString()',ctx),ppt=slideXml(g);
 // Loop returns should use the same thin line weight as ordinary connectors.
 for(const markup of [svg,exported]){
  const paths=[...markup.matchAll(/<polyline\b[^>]*>/g)].map(m=>m[0]);
  assert(paths.length>0);
  assert(paths.every(line=>line.includes('stroke-width="1.7"')));
  const redReturns=g.edges.filter(e=>e.style==='loop'&&!e.unreachable&&enabled&&E.displayPoints(g,e).length>1);
  assert.equal(paths.filter(line=>line.includes('stroke="#d8252e"')).length,redReturns.length);
 }
 const weights=[...ppt.matchAll(/<p:cxnSp>[\s\S]*?<a:ln w="(\d+)"/g)].map(m=>m[1]);
 assert(weights.length>0);
 assert.equal(new Set(weights).size,1,'editable loop connectors use ordinary line weight');
 assert.equal(doc.body.classList.contains('color-coded-shapes'),!mono);
 assert.equal(ids.get('colorShapes').checked,!mono);
 if(!enabled){for(const markup of [svg,exported]){assert(!markup.includes('#d8252e'));assert(!markup.includes('#fde8e9'));}assert(!ppt.includes('val="d8252e"'));assert(!ppt.includes('val="fde8e9"'));}
 if(enabled){
  const expected=g.edges.filter(e=>e.style==='loop'&&!e.unreachable);
  const red=[...ppt.matchAll(/<p:cxnSp>[\s\S]*?<\/p:cxnSp>/g)].map(x=>x[0]).filter(x=>x.includes('val="d8252e"'));
  assert.equal(red.length,expected.length,'one native connector for each built-in loop');
  assert(red.every(x=>x.includes('prst="bentConnector')),'loop returns use native elbow presets');
 }


 for(const [i,n] of g.nodes.entries()){
  const highlighted=enabled&&!n.unreachable&&n.kind==='decision'&&['loop','python-loop'].includes(n.variant);
  const base=E.palette(n.kind,false);
  const expected=highlighted?'#fde8e9':n.unreachable||mono?'#ffffff':base.fill;
  const stroke=highlighted?'#d8252e':n.unreachable?'#777777':mono?'#111111':base.stroke;
  for(const markup of [svg,exported]){
   const shape=markup.split('data-node="'+n.id+'"')[1].split('</g>')[0];
   assert(shape.includes('fill="'+expected+'" stroke="'+stroke+'"'),n.label+' canvas and exported SVG palette');
  }
  const shape=ppt.split('<p:cNvPr id="'+(i+2)+'"')[1].split('</p:sp>')[0];
  assert(shape.includes('<a:solidFill><a:srgbClr val="'+expected.slice(1)+'"/></a:solidFill><a:ln'),n.label+' editable slide fill');
 }
};
const oldRead=E.read;E.read=text=>{const d=JSON.parse(text);return E.parseWorkspace(parse(d.workspace),d)};
const ctx=vm.createContext({document:doc,window:{addEventListener(){}},FlowEngine:E,PythonFlow:PY,BlockPlatforms:mockB,DiagramQuality:Q,FlowPptx:{},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:fn=>fn(),confirm:()=>true,console});
vm.runInContext(fs.readFileSync(path.join(repo,'app.js'),'utf8'),ctx);
assert.equal(ids.get('languageTag').textContent,'V5 BLOCKS');
assert(!ids.get('colorShapes').checked&&ids.get('redLoops').checked);
assert(!doc.body.classList.contains('color-coded-shapes'));
// The grid is an independent presentation option, not part of graph geometry or exports.
const grid=ids.get('showGrid'),surface=ids.get('drawing');
assert(grid.checked&&surface.classList.contains('show-grid'));
const initialGraph=vm.runInContext('JSON.stringify(graph())',ctx);
const initialSvg=vm.runInContext('svgString()',ctx);
const initialPpt=slideXml(vm.runInContext('graph()',ctx));
const initialMarkup=ids.get('chart').innerHTML;
grid.checked=false;grid.onchange();
assert(!surface.classList.contains('show-grid'));
assert.equal(vm.runInContext('JSON.stringify(graph())',ctx),initialGraph);
assert.equal(ids.get('chart').innerHTML,initialMarkup);
assert.equal(vm.runInContext('svgString()',ctx),initialSvg);
assert.equal(slideXml(vm.runInContext('graph()',ctx)),initialPpt);
assert(initialSvg.includes('<rect width="100%" height="100%" fill="#fff"/>'));
assert(!initialSvg.includes('show-grid'));
grid.checked=true;grid.onchange();
assert(surface.classList.contains('show-grid'));
assert.equal(vm.runInContext('svgString()',ctx),initialSvg);
ids.get('pastePython').onclick();
assert(ids.get('modal').open);
ids.get('pythonSource').value='i = 2\nwhile i > 0:\n    print(i)\n    i -= 1';
ids.get('pythonConvert').onclick();
assert.equal(ids.get('languageTag').textContent,'PYTHON');assert(ids.get('screenOption').hidden);assert(!ids.get('modal').open);
assert(ids.get('chart').innerHTML.includes('TRUE'));assert(ids.get('chart').innerHTML.includes('FALSE'));
ids.get('detail').checked=true;ids.get('detail').onchange();
assert(ids.get('description').textContent.includes('technical view'));
ids.get('pastePython').onclick();ids.get('pythonSource').value='class X:\n    pass';ids.get('pythonConvert').onclick();
assert(ids.get('modal').open);assert(!ids.get('pythonError').hidden);assert(ids.get('pythonError').textContent.includes('Unsupported'));
ids.get('modal').close();
ids.get('sample').value='py_infinite';ids.get('sample').onchange();
assert(ids.get('chart').innerHTML.includes('stroke-dasharray'));assert(ids.get('warnings').innerHTML.includes('zero-iteration'));
(async()=>{
 await vm.runInContext("openFile({name:'sample.py',size:60,text:async()=> 'x = 3\\nprint(x)'})",ctx);
 assert.equal(ids.get('projectName').textContent,'sample');
 assert(ids.get('chart').innerHTML.includes('print(x)'));
 await vm.runInContext("openFile({name:'robot.vrblocks',size:100,text:async()=> '{}'})",ctx);
 assert.equal(ids.get('languageTag').textContent,'VR BLOCKS');assert(!ids.get('screenOption').hidden);
 await vm.runInContext("openFile({name:'counter.aia',size:100,arrayBuffer:async()=>new ArrayBuffer(100)})",ctx);
 assert.equal(ids.get('languageTag').textContent,'APP INVENTOR');assert(ids.get('screenOption').hidden);assert(ids.get('chart').innerHTML.includes('Button.Click'));assert(ids.get('chart').innerHTML.includes('App start'));assert(ids.get('chart').innerHTML.includes('Ready for events'));assert(!ids.get('legendListener').hidden);
 ids.get('sample').value='vr_square';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'VR BLOCKS');
 ids.get('sample').value='aia_counter';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'APP INVENTOR');
 await vm.runInContext("openFile({name:'bad.apk',size:100})",ctx);assert(!ids.get('inputError').hidden);
 ids.get('sample').value='sequence';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'V5 BLOCKS');assert(!ids.get('screenOption').hidden);
 // Every displayed built-in example must parse, generate a nonempty diagram,
 // and be recognized as the intended platform in both display styles.
 let checked=0;
 for(const group of html.matchAll(/<optgroup label="([^"]+)">([\s\S]*?)<\/optgroup>/g)){
  const values=[...group[2].matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]);
  assert(values.length>=3,group[1]+' needs at least three examples');
  for(const key of values){for(const technical of [false,true]){
   ids.get('detail').checked=technical;ids.get('sample').value=key;ids.get('sample').onchange();
   assert(ids.get('inputError').hidden,key+' '+ids.get('inputError').textContent);
   const g=vm.runInContext('graph()',ctx);assert(g.nodes.length>1,key);
   assert.equal(g.quality.counts.overlaps,0,key+' shape overlap');
   assert.equal(g.quality.counts.obstructions,0,key+' connector obstruction');
   assert.equal(g.quality.counts.diagonals,0,key+' diagonal connector');
   assert.equal(g.quality.counts.outOfBounds,0,key+' bounds');
   assert.equal(g.quality.counts.text,0,key+' text fit');
   if(key.startsWith('aia_')){
    assert.equal(g.nodes.find(n=>n.id===g.root).label,'App start');
    assert(g.screenTrees.length>0);assert(g.edges.some(e=>e.style==='listener'&&e.relationship==='event'));
    assert(!ids.get('legendListener').hidden);
    assert.equal(ids.get('legendListenerText').textContent,'Screen / event / reference link');
    assert(ids.get('scriptDescription').textContent.includes('One application tree'));
   }
   // Every platform and view must use a rounded rectangle for terminals only.
   const svg=ids.get('chart').innerHTML;
   for(const n of g.nodes.filter(n=>['terminal','connector'].includes(n.kind))){
    const rendered=svg.split('data-node="'+n.id+'"')[1]?.split('</g>')[0]||'';
    if(n.kind==='terminal'){
     assert(rendered.includes('<rect ')&&rendered.includes('rx="'+Math.min(n.w,n.h)*E.TERMINAL_ROUNDING+'"'),key+' rounded terminal');
     assert(!rendered.includes('<ellipse '),key+' no oval terminal');
    }else assert(rendered.includes('<ellipse '),key+' circular matching connector');
   }
   // Loop fill uses the same palette in the canvas, SVG/PNG source and PPTX.
   verifyLoopFill(g,true,true);
   assert.equal(ids.get('legendRepeat').hidden,!g.nodes.some(n=>E.isLoopDecision(n)&&!n.unreachable));
   // Loop-back annotation is opt-in and independent of the red style toggle.
   const original=JSON.stringify(g.nodes),flow=JSON.stringify(g.edges.map(e=>[e.points,e.label,e.style,e.arrow]));
   assert(!g.edges.some(e=>e.loopLabelPosition),key+' default label off');
   ids.get('loopLabels').checked=true;ids.get('loopLabels').onchange();
   const returns=g.edges.filter(e=>e.style==='loop');
   assert.equal(g.quality.counts.loopLabelsOmitted,0,key+' loop label placement');
   assert.equal(g.quality.counts.labelCollisions,0,key+' loop label overlaps');
   assert.equal(g.edges.filter(e=>e.loopLabelPosition).length,returns.length,key+' loop labels for return edges');
   assert.equal(ids.get('chart').innerHTML.includes('>Loop back</text>'),returns.length>0,key+' loop label rendered');
   ids.get('redLoops').checked=false;ids.get('redLoops').onchange();
   assert.equal(ids.get('chart').innerHTML.includes('>Loop back</text>'),returns.length>0,key+' labels with monochrome loop arrows');
   assert(g.edges.every(e=>e.highlight===false));
   verifyLoopFill(g,false,true);assert(ids.get('legendRepeat').hidden);
   ids.get('colorShapes').checked=true;ids.get('colorShapes').onchange();verifyLoopFill(g,false,false);
   ids.get('redLoops').checked=true;ids.get('redLoops').onchange();verifyLoopFill(g,true,false);
   ids.get('colorShapes').checked=false;ids.get('colorShapes').onchange();ids.get('redLoops').checked=false;ids.get('redLoops').onchange();
   ids.get('loopLabels').checked=false;ids.get('loopLabels').onchange();
   assert(!ids.get('chart').innerHTML.includes('>Loop back</text>'));
   assert.equal(JSON.stringify(g.nodes),original.replace(/"highlight":true/g,'"highlight":false'),key+' positions and labels preserved');
   assert.equal(JSON.stringify(g.edges.map(e=>[e.points,e.label,e.style,e.arrow])),flow,key+' execution semantics preserved');
   ids.get('redLoops').checked=true;ids.get('redLoops').onchange();
   verifyLoopFill(g,true,true);
   checked++;
  }}
 }
 assert.equal(checked,28);
 ids.get('layoutCheck').onclick();assert(ids.get('modal').open);assert(ids.get('modalContent').innerHTML.includes('Overlapping shapes'));
 ids.get('rerouteNow').onclick();assert(ids.get('modalContent').innerHTML.includes('Connector crossings'));ids.get('modal').close();
 ids.get('redLoops').checked=false;ids.get('redLoops').onchange();assert(vm.runInContext('graph().edges.every(e=>e.highlight===false)',ctx));
 console.log('UI smoke: 14 examples in both styles, four import modes, Python paste, layout checks, view options, all four color combinations in canvas and exports, and error handling passed.');
 E.read=oldRead;
})().catch(e=>{console.error(e);process.exitCode=1});
