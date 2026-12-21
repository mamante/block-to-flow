// Dependency-free interaction smoke check. This deliberately uses a minimal
// test DOM; a real-browser layout and Google Slides import are manual checks.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const repo=path.join(__dirname,'..'),html=fs.readFileSync(path.join(repo,'index.html'),'utf8');
const staticIds=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const ids=new Map();
class El{
 constructor(id){this.id=id;this.hidden=false;this.checked=['mono','screen'].includes(id);this.style={};this.value='';this.clientWidth=900;this.clientHeight=700;this.scrollLeft=0;this.scrollTop=0;this.attrs={};this.classList={add(){},remove(){},toggle(){return true}};this.open=false}
 setAttribute(k,v){this.attrs[k]=v} addEventListener(){} replaceChildren(...v){this.children=v}
 set innerHTML(x){this._html=x;for(const m of x.matchAll(/\bid="([^"]+)"/g))if(!ids.has(m[1]))ids.set(m[1],new El(m[1]))}
 get innerHTML(){return this._html||''}
 showModal(){this.open=true} close(){this.open=false} focus(){} scrollTo(){} click(){this.onclick?.()} append(){} remove(){}
}
for(const id of staticIds)ids.set(id,new El(id));
const doc={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),querySelector:()=>new El('workspace'),body:new El('body')};
const E=require('../engine.js'),PY=require('../python-engine.js'),B=require('../block-platforms.js');
const vrModel={language:'vr',scripts:[{title:'VR main',trigger:'Start',source:'pg_events_when_started',statements:[{kind:'statement',label:'Drive forward',source:'pg_drivetrain_drive'}]}],warnings:[]};
const aiaModel={language:'aia',scripts:[{screen:'Screen1',title:'When Button.Click',trigger:'Screen1 · When Button.Click',source:'component_event',statements:[]}],warnings:[]};
const mockB={...B,readVr:()=>vrModel,readAia:async()=>aiaModel,xmlTree:()=>({}),parseAiaScreens:()=>aiaModel};
const oldRead=E.read;E.read=()=>({scripts:[{title:'Test VEX',source:'v5_events_when_started',trigger:'Start',statements:[{kind:'process',label:'Move robot',source:'test'}]}],warnings:[]});
const ctx=vm.createContext({document:doc,window:{addEventListener(){}},FlowEngine:E,PythonFlow:PY,BlockPlatforms:mockB,FlowPptx:{},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:fn=>fn(),confirm:()=>true,console});
vm.runInContext(fs.readFileSync(path.join(repo,'app.js'),'utf8'),ctx);
assert.equal(ids.get('languageTag').textContent,'V5 BLOCKS');
ids.get('pastePython').onclick();
assert(ids.get('modal').open);
ids.get('pythonSource').value='i = 2\nwhile i > 0:\n    print(i)\n    i -= 1';
ids.get('pythonConvert').onclick();
assert.equal(ids.get('languageTag').textContent,'PYTHON');assert(ids.get('screenOption').hidden);assert(!ids.get('modal').open);
assert(ids.get('chart').innerHTML.includes('TRUE'));assert(ids.get('chart').innerHTML.includes('FALSE'));
ids.get('detail').checked=true;ids.get('detail').onchange();
assert(ids.get('description').textContent.includes('detailed statements'));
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
 assert.equal(ids.get('languageTag').textContent,'APP INVENTOR');assert(ids.get('screenOption').hidden);assert(ids.get('chart').innerHTML.includes('Button.Click'));
 ids.get('sample').value='vr_square';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'VR BLOCKS');
 ids.get('sample').value='aia_counter';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'APP INVENTOR');
 await vm.runInContext("openFile({name:'bad.apk',size:100})",ctx);assert(!ids.get('inputError').hidden);
 ids.get('sample').value='sequence';ids.get('sample').onchange();assert.equal(ids.get('languageTag').textContent,'V5 BLOCKS');assert(!ids.get('screenOption').hidden);
 console.log('UI smoke: four input modes, samples, Python paste, error handling, file upload, view options and returning to Blocks passed.');
 E.read=oldRead;
})().catch(e=>{console.error(e);process.exitCode=1});
