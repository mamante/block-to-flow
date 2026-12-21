const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../engine.js');global.FlowEngine=E;
const PY=require('../python-engine.js'),Q=require('../diagram-quality.js');
eval(fs.readFileSync(path.join(__dirname,'../pptx-base.js'),'utf8').replace('window.PPTX_BASE','global.PPTX_BASE'));
const PPTX=require('../pptx.js');
const make=(source,detail=false)=>PY.overview(PY.read(source),{detail});
const node=(g,text)=>g.nodes.find(n=>n.label===text);
const outgoing=(g,n)=>g.edges.filter(e=>e.points[0].node===n.id);
function geometry(g){
 assert(g.groups.length>0);
 const ids=new Set(g.nodes.map(n=>n.id));assert.equal(ids.size,g.nodes.length);
 for(const n of g.nodes){assert(n.x>=0&&n.y>=0&&n.x+n.w<=g.width&&n.y+n.h<=g.height,JSON.stringify(n));}
 for(const e of g.edges){for(const p of E.points(g,e))assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=g.width&&p.y>=0&&p.y<=g.height,JSON.stringify(p));}
 for(let i=0;i<g.nodes.length;i++)for(let j=i+1;j<g.nodes.length;j++){const a=g.nodes[i],b=g.nodes[j];assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),'Shapes overlap: '+a.label+' / '+b.label);}
}
const count=make('i = 5\nwhile i > 0:\n    print(f"Value: {i}")\n    i -= 1\nprint("Done")');
const check=node(count,'while i > 0?');assert(check);
assert(outgoing(count,check).some(e=>e.label==='TRUE'&&!e.unreachable));
assert(outgoing(count,check).some(e=>e.label==='FALSE'&&!e.unreachable));
assert(count.edges.some(e=>e.style==='loop'&&e.points.at(-1).node===check.id));
assert(node(count,'print("Done")')&&!node(count,'print("Done")').unreachable);geometry(count);
// Compact spacing is a layout regression target, not a font-size change.
assert(count.width<=790&&count.height<=840,'countdown should not accumulate excess gutters');
assert(count.nodes.every(n=>n.fontSize===15),'preserve text size');
const bodyEnd=node(count,'i -= 1'),after=node(count,'print("Done")');
assert(after.y-bodyEnd.y-bodyEnd.h<=90,'next instruction should sit immediately below the return rail');
const ifOnly=make('if x > 0:\n    print(x)\nprint("Done")');
const ifCheck=node(ifOnly,'x > 0?');
assert(ifCheck);
assert(outgoing(ifOnly,ifCheck).some(e=>e.label==='FALSE'&&e.points[0].side==='bottom'),'missing else uses straight-through FALSE path');
assert(ifOnly.width<=760,'do not reserve an empty left branch');
for(const g of [count,ifOnly]){g.loopLabels=true;Q.improve(g);assert.equal(g.quality.total,0);geometry(g);}

const zero=make('line = 5\nwhile line < 5:\n    print("Never")\nline = 0\nwhile line < 5:\n    print("May keep running")');
assert(node(zero,'print("Never")').unreachable);assert(zero.warnings.some(x=>x.includes('zero-iteration')));assert(zero.warnings.some(x=>x.includes('may never change')));
assert(outgoing(zero,node(zero,'while line < 5?')).some(e=>e.label==='TRUE'&&e.unreachable));geometry(zero);
const infinite=make('while True:\n    print("Run")\nprint("Unreachable")');
assert(!outgoing(infinite,node(infinite,'while True?')).some(e=>e.label==='FALSE'));
assert(node(infinite,'print("Unreachable")').unreachable);
assert(!node(infinite,'End'));geometry(infinite);
const breaking=make('while True:\n    if finished:\n        break\n    continue\nprint("After break")',true);
assert(!node(breaking,'print("After break")').unreachable);
assert(breaking.edges.some(e=>e.points[0].node===node(breaking,'continue').id&&e.style==='loop'));
assert(breaking.edges.some(e=>e.points[0].node===node(breaking,'break').id&&e.style!=='loop'));geometry(breaking);
const conditional=make('answer = input("Continue?")\nif answer == "yes":\n    for i in range(4):\n        print(i)\nelif answer == "maybe":\n    print("Later")\nelse:\n    print("No")\nprint("Done")',true);
assert(node(conditional,'i ← next item\n(implicit)').conceptual);
assert(node(conditional,'answer = input("Continue?")').kind==='io');
assert(conditional.nodes.filter(n=>n.kind==='decision').length===3);geometry(conditional);
const functionSource=`def count_above(values, limit):
    result = 0
    for value in values:
        if value <= limit:
            continue
        result += 1
    return result
readings = [2, 4, 7]
count = count_above(readings, 3)
print(count)`;
const fn=make(functionSource,true);assert.equal(fn.groups.length,2);
assert(node(fn,'count = count_above(readings, 3)').kind==='function');assert(node(fn,'return result').kind==='terminal');assert.equal(outgoing(fn,node(fn,'return result')).length,0);geometry(fn);
const elseLoop=make('for value in values:\n    if value:\n        break\nelse:\n    print("exhausted")\nprint("done")',true);assert(node(elseLoop,'print("exhausted")')&&!node(elseLoop,'print("done")').unreachable);geometry(elseLoop);
const lexical=make('message = "while # is text"\nitems = [\n    "a:1", # text\n    "b"\n]\nif message == "while # is text":\n    print(f"Items: {items}")\nprint("finish")',true);assert(node(lexical,'print(f"Items: {items}")'));geometry(lexical);
const nested=make('while enabled:\n    x = 0\n    while x < 4:\n        x += 1\n    if x > 2:\n        break\nprint("done")');geometry(nested);
for(const bad of ['try:\n    print(1)\nexcept:\n    pass','class Point:\n    pass','if flag: print(1)','if x:\nprint(1)','break','return 1','a = [1, 2','def f():\n    yield 1','@dec\ndef f():\n    pass'])assert.throws(()=>PY.read(bad),/Line/);
assert.throws(()=>PY.read(''),/Enter/);
const dangerous=make('import os\nos.system("not executed")');assert(node(dangerous,'os.system("not executed")'));
const grouped=make('x = 1\ny = 2\nprint(x+y)');assert(node(grouped,'x = 1\ny = 2'));assert(node(make('x = 1\ny = 2\nprint(x+y)',true),'x = 1'));
const ppt=PPTX.build([infinite],{mono:true,project:'Original Python test'});const raw=new TextDecoder().decode(ppt);assert(raw.includes('flowChartDecision'));assert(raw.includes('prstDash val="dash"'));assert(raw.includes('End (unreachable)'));assert(!raw.includes('ppt/slides/slide2.xml'));
const ppt2=PPTX.build([fn],{mono:true,project:'Original function test'});const raw2=new TextDecoder().decode(ppt2);assert(raw2.includes('flowChartPredefinedProcess'));assert(raw2.includes('flowChartInputOutput'));assert(!raw2.includes('ppt/slides/slide2.xml'));
console.log('Python control flow, source preservation, invalid/unsupported input, bounds, non-overlap and editable one-slide PowerPoint checks passed.');
