// Verify that native DrawingML elbow presets preserve the route, including
// bends beyond the endpoint extents, rotations, flips and split detours.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../engine.js'),PY=require('../python-engine.js'),Q=require('../diagram-quality.js');
eval(fs.readFileSync(path.join(__dirname,'../pptx-base.js'),'utf8').replace('window.PPTX_BASE','global.PPTX_BASE'));
const P=require('../pptx.js');
const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const points=a=>a.map(([x,y])=>pt(x,y));
const close=(a,b)=>assert(dist(a,b)<.06,JSON.stringify({a,b}));
function decode(part){
 const {x,y,w,h,attrs,adj,prst}=part;
 const a=adj.map(v=>v/100000);
 const local=prst==='line'?[[0,0],[w,h]]:
 prst==='bentConnector2'?[[0,0],[w,0],[w,h]]:
 prst==='bentConnector3'?[[0,0],[w*a[0],0],[w*a[0],h],[w,h]]:
 prst==='bentConnector4'?[[0,0],[w*a[0],0],[w*a[0],h*a[1]],[w,h*a[1]],[w,h]]:
 [[0,0],[w*a[0],0],[w*a[0],h*a[1]],[w*a[2],h*a[1]],[w*a[2],h],[w,h]];
 return local.map(([u,v])=>{
  let dx=(u-w/2)*(attrs.includes('flipH')?-1:1),dy=(v-h/2)*(attrs.includes('flipV')?-1:1);
  if(attrs.includes('rot="5400000"'))[dx,dy]=[-dy,dx];
  return pt(x+w/2+dx,y+h/2+dy);
 });
}
function check(route,expected){
 const p=P.connectorParts(route);
 if(expected)assert.deepEqual(p.map(x=>x.prst),expected);
 for(const part of p){
  const decoded=decode(part);assert.equal(decoded.length,part.points.length);
  decoded.forEach((q,i)=>close(q,part.points[i]));
 }
 close(p[0].points[0],route[0]);close(p.at(-1).points.at(-1),route.at(-1));
 for(let i=1;i<p.length;i++)close(p[i-1].points.at(-1),p[i].points[0]);
 // Splitting must preserve the total route length, including hairpin turns.
 const length=xs=>xs.slice(1).reduce((s,q,i)=>s+dist(q,xs[i]),0);
 assert(Math.abs(p.reduce((s,a)=>s+length(a.points),0)-length(route))<.06);
 return p;
}
const presets=[
 [[0,0],[100,0],[100,80]],
 [[0,0],[-40,0],[-40,80],[100,80]],
 [[0,0],[-40,0],[-40,100],[100,100],[100,80]],
 [[0,0],[-40,0],[-40,100],[150,100],[150,80],[100,80]]
];
// Both initial directions and all sign combinations.
for(const [i,r] of presets.entries())for(const vert of [false,true])for(const sx of [-1,1])for(const sy of [-1,1]){
 const route=r.map(([x,y])=>vert?pt(500+sx*y,300+sy*x):pt(500+sx*x,300+sy*y));
 check(route,['bentConnector'+(i+2)]);
}
check(points([[0,0],[0,20],[0,40],[0,40]]),['line']);
check(points([[0,0],[40,0],[40,80],[0,80]]),['bentConnector2','bentConnector2']);
const many=check(points([[0,0],[20,0],[20,20],[40,20],[40,40],[60,40],[60,60],[80,60]]));
assert(many.length===2&&many.every(p=>p.prst.startsWith('bentConnector')));
check(points([[0,0],[40,30]]),['line']);
assert.equal(P.connectionIndex({kind:'io'},'top'),1);
assert.equal(P.connectionIndex({kind:'io'},'left'),2);
assert.equal(P.connectionIndex({kind:'io'},'bottom'),4);
assert.equal(P.connectionIndex({kind:'io'},'right'),5);
assert.equal(P.connectionIndex({kind:'connector'},'right'),6);

const g=PY.overview(PY.read('i = 5\nwhile i > 0:\n    print(i)\n    i -= 1\nprint("Done")'),{detail:false});g.loopLabels=true;Q.improve(g);
const loop=g.edges.find(e=>e.style==='loop'),route=E.displayPoints(g,loop);
check(route,['bentConnector5']);
const extract=bytes=>{
 const b=Buffer.from(bytes);
 for(let i=0;b.readUInt32LE(i)===0x04034b50;){
  const size=b.readUInt32LE(i+18),name=b.readUInt16LE(i+26),begin=i+30+name+b.readUInt16LE(i+28);
  if(b.toString('utf8',i+30,i+30+name)==='ppt/slides/slide1.xml')return b.toString('utf8',begin,begin+size);
  i=begin+size;
 }throw Error('slide missing');
};
const xml=extract(P.build([g],{mono:true}));
const back=[...xml.matchAll(/<p:cxnSp>[\s\S]*?<\/p:cxnSp>/g)].map(x=>x[0]).filter(s=>s.includes('val="d8252e"'));
assert.equal(back.length,1,'one native connector object per ordinary loop');
assert(back[0].includes('prst="bentConnector5"'));
const id=ref=>g.nodes.findIndex(n=>n.id===ref.node)+2;
assert(back[0].includes('<a:stCxn id="'+id(loop.points[0])+'" idx="2"/>'));
assert(back[0].includes('<a:endCxn id="'+id(loop.points.at(-1))+'" idx="0"/>'));
assert.equal((back[0].match(/<a:tailEnd\b/g)||[]).length,1);
assert(xml.includes('<a:t>Loop back</a:t>'));
const io=g.nodes.find(n=>n.kind==='io');
assert(xml.includes('<a:endCxn id="'+(g.nodes.indexOf(io)+2)+'" idx="1"/>'));
assert(xml.includes('<a:stCxn id="'+(g.nodes.indexOf(io)+2)+'" idx="4"/>'));
console.log('Native connectors: exact elbow geometry, adjustments outside extents, all orientations, degenerate/long routes, site indices, and loop attachments passed.');
