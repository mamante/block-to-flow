/* Bounded, deterministic orthogonal routing and diagram checks.
 * The semantic graph is never rebuilt here: attached endpoints, branch labels,
 * arrows, loop/listener/call styles and fixed junctions are preserved.
 */
(function(root){
"use strict";
const E=root.FlowEngine||(typeof require==='function'?require('./engine.js'):null);
const eps=.01,eq=(a,b)=>Math.abs(a.x-b.x)<eps&&Math.abs(a.y-b.y)<eps;
const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const ortho=(a,b)=>Math.abs(a.x-b.x)<eps||Math.abs(a.y-b.y)<eps;
const rect=(n,pad=0)=>({l:n.x-pad,r:n.x+n.w+pad,t:n.y-pad,b:n.y+n.h+pad,id:n.id});
const inside=(p,r)=>p.x>r.l+eps&&p.x<r.r-eps&&p.y>r.t+eps&&p.y<r.b-eps;
const overlap=(a,b)=>a.l<b.r-eps&&a.r>b.l+eps&&a.t<b.b-eps&&a.b>b.t+eps;
function hits(a,b,r){
 if(Math.max(a.x,b.x)<=r.l+eps||Math.min(a.x,b.x)>=r.r-eps||Math.max(a.y,b.y)<=r.t+eps||Math.min(a.y,b.y)>=r.b-eps)return false;
 if(ortho(a,b))return !eq(a,b);
 // Liang–Barsky clipping against the strictly interior box.
 let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q] of [[-dx,a.x-r.l-eps],[dx,r.r-eps-a.x],[-dy,a.y-r.t-eps],[dy,r.b-eps-a.y]]){
  if(Math.abs(p)<eps){if(q<0)return false;continue}
  const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;
 }return hi-lo>eps;
}
const clear=(a,b,rs)=>!rs.some(r=>hits(a,b,r));
const clean=ps=>{
 const out=[];for(const p of ps){if(out.length&&eq(out.at(-1),p))continue;const a=out.at(-2),b=out.at(-1);
  if(a&&b&&((Math.abs(a.x-b.x)<eps&&Math.abs(b.x-p.x)<eps&&(b.y-a.y)*(p.y-b.y)>=0)||(Math.abs(a.y-b.y)<eps&&Math.abs(b.y-p.y)<eps&&(b.x-a.x)*(p.x-b.x)>=0)))out.pop();out.push(p)
 }return out;
};
const legs=ps=>ps.slice(1).map((p,i)=>[ps[i],p]);
const valid=(ps,rs)=>legs(ps).every(([a,b])=>ortho(a,b)&&clear(a,b,rs));
const length=ps=>legs(ps).reduce((a,[p,q])=>a+dist(p,q),0);
const cross=(a,b,c,d)=>{
 if(!ortho(a,b)||!ortho(c,d)||eq(a,b)||eq(c,d))return false;
 if(Math.abs(a.x-b.x)<eps&&Math.abs(c.y-d.y)<eps)return a.x>Math.min(c.x,d.x)+eps&&a.x<Math.max(c.x,d.x)-eps&&c.y>Math.min(a.y,b.y)+eps&&c.y<Math.max(a.y,b.y)-eps;
 if(Math.abs(a.y-b.y)<eps&&Math.abs(c.x-d.x)<eps)return cross(c,d,a,b);
 return false;
};
function pathCross(ps,segments){let count=0;for(const [a,b] of legs(ps))for(const [c,d] of segments)if(cross(a,b,c,d))count++;return count}
const stub=(p,q,pad)=>!q.node?p:pt(p.x+(q.side==='left'?-pad:q.side==='right'?pad:0),p.y+(q.side==='top'?-pad:q.side==='bottom'?pad:0));
// Compact binary heap for the bounded visibility-grid search.
class Heap{
 constructor(){this.a=[]}
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const j=(i-1)>>1;if(a[j][0]<=v[0])break;a[i]=a[j];i=j}a[i]=v}
 pop(){const a=this.a;if(!a.length)return null;const v=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1][0]<a[j][0])j++;if(a[j][0]>=last[0])break;a[i]=a[j];i=j}a[i]=last}return v}
}
function gridRoute(a,b,rs,w,h){
 const box={l:Math.max(0,Math.min(a.x,b.x)-220),r:Math.min(w,Math.max(a.x,b.x)+220),t:Math.max(0,Math.min(a.y,b.y)-220),b:Math.min(h,Math.max(a.y,b.y)+220)};
 // Only consider an affordable local routing region. Fall back without altering
 // the graph if an unusually crowded diagram exceeds this bound.
 const obstacles=rs.filter(r=>overlap(box,r));if(obstacles.length>60)return null;
 const xs=[...new Set([a.x,b.x,box.l,box.r,...obstacles.flatMap(r=>[Math.max(box.l,r.l),Math.min(box.r,r.r)])])].sort((u,v)=>u-v);
 const ys=[...new Set([a.y,b.y,box.t,box.b,...obstacles.flatMap(r=>[Math.max(box.t,r.t),Math.min(box.b,r.b)])])].sort((u,v)=>u-v);
 if(xs.length*ys.length>16000)return null;
 const nx=xs.length,ny=ys.length,idx=(x,y,d)=>(y*nx+x)*3+d;
 const ix=xs.indexOf(a.x),iy=ys.indexOf(a.y),tx=xs.indexOf(b.x),ty=ys.indexOf(b.y);
 const q=new Heap(),start=idx(ix,iy,0),best=new Map([[start,0]]),parent=new Map();q.push([dist(a,b),start,0]);
 let limit=18000;
 while(q.a.length&&limit--){
  const [,key,cost]=q.pop();if(cost!==best.get(key))continue;
  const cell=Math.floor(key/3),x=cell%nx,y=Math.floor(cell/nx),dir=key%3;
  if(x===tx&&y===ty){const ps=[];let k=key;while(k!==undefined){const c=Math.floor(k/3);ps.push(pt(xs[c%nx],ys[Math.floor(c/nx)]));k=parent.get(k)}return clean(ps.reverse())}
  const p=pt(xs[x],ys[y]);
  for(const [xx,yy,nd] of [[x-1,y,1],[x+1,y,1],[x,y-1,2],[x,y+1,2]]){
   if(xx<0||yy<0||xx>=nx||yy>=ny)continue;
   const v=pt(xs[xx],ys[yy]);if(obstacles.some(r=>inside(v,r))||!clear(p,v,obstacles))continue;
   const k=idx(xx,yy,nd),nc=cost+dist(p,v)+(dir&&dir!==nd?35:0);
   if(nc>=(best.get(k)??Infinity))continue;best.set(k,nc);parent.set(k,key);q.push([nc+dist(v,b),k,nc]);
  }
 }return null;
}
function route(g,e,rs,segments,{tryCross=false}={}){
 const refs=e.points,original=E.points(g,e);if(original.length<2)return false;
 const originalOK=valid(original,rs),oldCross=tryCross?pathCross(original,segments):0;
 if(originalOK&&(!tryCross||!oldCross))return false;
 const first=refs[0],last=refs.at(-1),p=original[0],q=original.at(-1);
 // Preserve exact shape ports. The first and last short segments travel outward
 // from the real connection sites before searching the free space.
 const pad=12,a=stub(p,first,pad),b=stub(q,last,pad);
 if([a,b].some(z=>z.x<0||z.y<0||z.x>g.width||z.y>g.height))return false;
 const padded=g.nodes.map(n=>rect(n,pad-1));
 const candidates=[[a,pt(a.x,b.y),b],[a,pt(b.x,a.y),b],
  [a,pt((a.x+b.x)/2,a.y),pt((a.x+b.x)/2,b.y),b],
  [a,pt(a.x,(a.y+b.y)/2),pt(b.x,(a.y+b.y)/2),b]];
 // Also consider lanes just outside obstructing shapes or the original track.
 const bounds={l:Math.min(p.x,q.x),r:Math.max(p.x,q.x),t:Math.min(p.y,q.y),b:Math.max(p.y,q.y)};
 const near=padded.filter(r=>r.l<bounds.r+80&&r.r>bounds.l-80&&r.t<bounds.b+80&&r.b>bounds.t-80);
 const xs=[...new Set(near.flatMap(r=>[r.l,r.r]).concat(original.map(z=>z.x)))].sort((x,y)=>Math.abs(x-(a.x+b.x)/2)-Math.abs(y-(a.x+b.x)/2)).slice(0,32);
 const ys=[...new Set(near.flatMap(r=>[r.t,r.b]).concat(original.map(z=>z.y)))].sort((x,y)=>Math.abs(x-(a.y+b.y)/2)-Math.abs(y-(a.y+b.y)/2)).slice(0,32);
 for(const x of xs)candidates.push([a,pt(x,a.y),pt(x,b.y),b]);for(const y of ys)candidates.push([a,pt(a.x,y),pt(b.x,y),b]);
 if(!originalOK){const result=gridRoute(a,b,padded,g.width,g.height);if(result)candidates.push(result)}
 let best=null,score=Infinity,bestCross=Infinity;
 for(const middle of candidates){
  // Keep a small clearance from obstacles except along the two port stubs.
  if(!valid(clean(middle),padded))continue;
  const ps=clean([p,...middle,q]);if(ps.length<2||!valid(ps,rs)||ps.some(z=>z.x<0||z.y<0||z.x>g.width||z.y>g.height))continue;
  // Do not turn a loop into a direct zero-length link or reroute a fixed
  // listener/call merely to avoid another connector.
  const c=tryCross?pathCross(ps,segments):0,sc=length(ps)+Math.max(0,ps.length-2)*30+c*280;
  if(sc<score){best=ps;score=sc;bestCross=c}
 }
 if(!best||originalOK&&(bestCross>=oldCross||length(best)>length(original)*1.7+120))return false;
 e.points=[{...first},...best.slice(1,-1),{...last}];delete e.labelPosition;delete e.loopLabelPosition;return true;
}
const labelWidth=s=>Math.max(38,String(s).length*8+12);
const labelBox=(s,p)=>({l:p.x-labelWidth(s)/2,r:p.x+labelWidth(s)/2,t:p.y-12,b:p.y+7});
function labels(g,rs){
 const taken=[];const scanLines=g.edges.length<=300;const pathSegments=scanLines?g.edges.map(e=>legs(E.points(g,e))):[];for(const [index,e] of g.edges.entries()){
  delete e.labelPosition;if(!e.label)continue;
  const ps=E.points(g,e);if(ps.length<2)continue;
  const candidates=[];
  for(let i=1;i<Math.min(ps.length,5);i++){
   const a=ps[i-1],b=ps[i],horizontal=Math.abs(a.y-b.y)<eps,vertical=Math.abs(a.x-b.x)<eps;
   const near=Math.min(.5,Math.max(36,labelWidth(e.label)/2+8)/Math.max(1,dist(a,b)));
   for(const f of [near,.5,.72]){
    const p=pt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
    if(horizontal){candidates.push(pt(p.x,p.y-11),pt(p.x,p.y+17))}
    else if(vertical){const x=labelWidth(e.label)/2+8;candidates.push(pt(p.x+x,p.y+3),pt(p.x-x,p.y+3))}
    else candidates.push(pt(p.x,p.y-12));
   }
  }
  const free=candidates.find(p=>{const r=labelBox(e.label,p);return r.l>=0&&r.t>=0&&r.r<=g.width&&r.b<=g.height&&![...rs,...taken].some(x=>overlap(x,r))&&(!scanLines||!pathSegments.some((ss,j)=>j!==index&&ss.some(([a,b])=>hits(a,b,r))))});
  e.labelPosition=free||candidates[0]||E.labelPos(g,e);taken.push(labelBox(e.label,e.labelPosition));
 }
}
// Optional explanatory text is a second label, never a replacement for
// TRUE/FALSE, Yes/No, or other source-level branch labels.
function placeLoopLabels(g){
 for(const e of g.edges)delete e.loopLabelPosition;
 if(!g.loopLabels)return g;
 const rs=g.nodes.map(n=>rect(n)),taken=g.edges.filter(e=>e.label).map(e=>labelBox(e.label,E.labelPos(g,e)));
 const all=g.edges.flatMap(e=>legs(E.points(g,e)));
 const text=E.LOOP_LABEL,w=labelWidth(text);
 for(const e of g.edges){
  if(e.style!=="loop")continue;
  const segments=legs(E.points(g,e)).filter(([a,b])=>ortho(a,b)&&dist(a,b)>=24).sort((a,b)=>dist(...b)-dist(...a));
  const candidates=[];
  // Prefer long leg midpoints and locate the text next to, not on, the arrow.
  for(const [a,b] of segments.slice(0,12)){
   for(const f of [.5,.35,.65,.2,.8]){
    const p=pt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
    if(Math.abs(a.y-b.y)<eps)candidates.push(pt(p.x,p.y+18),pt(p.x,p.y-12));
    else candidates.push(pt(p.x+w/2+8,p.y+3),pt(p.x-w/2-8,p.y+3));
   }
  }
  const free=candidates.find(p=>{const r=labelBox(text,p);return r.l>=0&&r.t>=0&&r.r<=g.width&&r.b<=g.height&&![...rs,...taken].some(x=>overlap(x,r))&&!all.some(([a,b])=>hits(a,b,r))});
  if(free){e.loopLabelPosition=free;taken.push(labelBox(text,free));}
 }
 return g;
}
function junctions(g){
 const m=new Map();const key=p=>Math.round(p.x*100)/100+':'+Math.round(p.y*100)/100;
 for(const e of g.edges){if(e.style==='call'||e.style==='listener')continue;const ps=E.points(g,e);if(ps.length<2)continue;
  for(const [ref,p] of [[e.points[0],ps[0]],[e.points.at(-1),ps.at(-1)]])if(!ref.node){const k=key(p),v=m.get(k)||{...p,count:0,loop:true};v.count++;v.loop=v.loop&&e.style==='loop';m.set(k,v)}
 }
 return [...m.values()].filter(p=>p.count>=3);
}
// Optional, paired on-page connectors for very long ordinary sequence links.
// Avoid splitting decisions, calls, listeners, loop backs, or junction links.
function pairs(g){
 const rs=g.nodes.map(n=>rect(n)),next=g.nodes.filter(n=>n.kind==='connector').length/2;let count=next;
 const letters=i=>{let s='';for(let n=i+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
 const result=[];
 for(const e of g.edges){
  const ps=E.points(g,e),first=e.points[0],last=e.points.at(-1);
  if(count>=26||e.style||e.label||e.unreachable||!first.node||!last.node||ps.length<2||length(ps)<850||dist(ps[0],ps[1])<52||dist(ps.at(-1),ps.at(-2))<52){result.push(e);continue}
  const origin=g.nodes.find(n=>n.id===first.node),target=g.nodes.find(n=>n.id===last.node);
  if(!origin||!target||['connector','decision'].includes(origin.kind)||target.kind==='connector'){result.push(e);continue}
  const at=(a,b)=>{const d=dist(a,b);return pt(a.x+(b.x-a.x)*40/d,a.y+(b.y-a.y)*40/d)};
  const a=at(ps[0],ps[1]),b=at(ps.at(-1),ps.at(-2)),r=18;
  const ar={l:a.x-r-3,r:a.x+r+3,t:a.y-r-3,b:a.y+r+3},br={l:b.x-r-3,r:b.x+r+3,t:b.y-r-3,b:b.y+r+3};
  if(overlap(ar,br)||rs.some(x=>overlap(x,ar)||overlap(x,br))||ar.l<0||br.l<0||ar.t<0||br.t<0||ar.r>g.width||br.r>g.width||ar.b>g.height||br.b>g.height){result.push(e);continue}
  // Never place a connector over an unrelated line.
  if(g.edges.some(x=>x!==e&&legs(E.points(g,x)).some(([p,q])=>hits(p,q,ar)||hits(p,q,br)))){result.push(e);continue}
  const label=letters(count++),make=(p,suffix,role)=>({id:'page-link-'+label+suffix,kind:'connector',label,x:p.x-r,y:p.y-r,w:2*r,h:2*r,fontSize:14,pair:label,pairRole:role,source:'On-page connector',notes:['Continue at the matching '+label+' connector on this diagram.']});
  const left=make(a,'-out','out'),right=make(b,'-in','in');
  const side=(p,q)=>Math.abs(p.x-q.x)>eps?(q.x<p.x?'left':'right'):(q.y<p.y?'top':'bottom');
  g.nodes.push(left,right);rs.push(rect(left),rect(right));
  result.push({...e,points:[first,{node:left.id,side:side(a,ps[0])}],arrow:true},{...e,points:[{node:right.id,side:side(b,ps.at(-1))},last]});
 }
 g.edges=result;return count-next;
}
function audit(g){
 const rs=g.nodes.map(n=>rect(n)),nodes=g.nodes,edges=g.edges,paths=edges.map(e=>E.points(g,e)),issues=[];
 const counts={overlaps:0,obstructions:0,diagonals:0,labelCollisions:0,loopLabelsOmitted:0,unlabeled:0,disconnected:0,text:0,outOfBounds:0,crossings:0};
 const roots=new Set((g.groups||[]).map(x=>x.start)),incoming=new Set(edges.map(e=>e.points.at(-1)?.node).filter(Boolean));
 const issue=(key,label)=>{counts[key]++;if(issues.length<18)issues.push(label)};
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i];for(let j=i+1;j<nodes.length;j++)if(overlap(rs[i],rs[j]))issue('overlaps','Shapes overlap: '+n.label+' / '+nodes[j].label);
  if(n.x<0||n.y<0||n.x+n.w>g.width+.01||n.y+n.h>g.height+.01)issue('outOfBounds','Shape outside canvas: '+n.label);
  const fit=E.textLayout(n);if(!fit.fits||fit.size<11)issue('text','Review text size or fit: '+n.label);
  if(!roots.has(n.id)&&!incoming.has(n.id)&&!n.unreachable&&n.pairRole!=='in'&&!(n.kind==='terminal'&&n.source==='project'))issue('disconnected','No incoming path: '+n.label);
  if(n.kind==='decision'&&!n.unreachable){
   const exits=edges.filter(e=>e.points[0]?.node===n.id&&e.style!=='call'&&e.style!=='listener');
   // Classroom V5 conceptual event diamonds have a separately styled No
   // listener return. Permanent-true loops intentionally have one exit.
   if(exits.some(e=>!e.label)||(!n.onlyTrue&&n.variant!=='event'&&exits.length<2))issue('unlabeled','Review decision branches: '+n.label)
  }
 }
 const lbs=[];
 for(let i=0;i<edges.length;i++){
  const e=edges[i],ps=paths[i],ss=legs(ps);if(ss.some(([a,b])=>!clear(a,b,rs)))issue('obstructions','Connector crosses a shape near '+(nodes.find(n=>n.id===e.points[0]?.node)?.label||'a junction'));
  if(ss.some(([a,b])=>!ortho(a,b)))issue('diagonals','Connector has a diagonal segment.');
  if(ps.some(p=>p.x<-.01||p.y<-.01||p.x>g.width+.01||p.y>g.height+.01))issue('outOfBounds','Connector extends outside canvas.');
  for(const label of E.edgeLabels(g,e)){const r=labelBox(label.text,label.position);if(rs.some(x=>overlap(x,r))||lbs.some(x=>overlap(x,r))||r.l<0||r.t<0||r.r>g.width||r.b>g.height)issue('labelCollisions','Flowline label needs space: '+label.text);lbs.push(r)}
  if(g.loopLabels&&e.style==='loop'&&!e.loopLabelPosition)issue('loopLabelsOmitted','No clear space for a Loop back label; move nearby shapes to make room.');
 }
 const all=paths.flatMap((ps,i)=>legs(ps).map(([a,b])=>({a,b,i})));const crossingsChecked=all.length<=1700;
 if(crossingsChecked)for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const p=all[i],q=all[j];if(p.i!==q.i&&cross(p.a,p.b,q.a,q.b))counts.crossings++}
 return {counts,issues,crossingsChecked,total:Object.values(counts).reduce((s,x)=>s+x,0)};
}
function improve(g,{avoidCrossings=true,onPage=false}={}){
 // Leave room for new routes while preserving endpoints and existing coordinates.
 E.resize(g);const rs=g.nodes.map(n=>rect(n));let changed=0;
 const allowCross=avoidCrossings&&g.edges.length<=220;
 // Clear geometry first. Then consider a bounded reduction in connector crossings;
 // do not disturb deliberate red loops, merged rails/listeners, or CALL references.
 for(const e of g.edges)if(changed<100&&route(g,e,rs,[],{tryCross:false}))changed++;
 if(allowCross)for(const e of g.edges){
  if(e.style||!e.points[0]?.node||!e.points.at(-1)?.node||e.points.length>6)continue;
  const others=g.edges.filter(x=>x!==e).flatMap(x=>legs(E.points(g,x)));
  if(route(g,e,rs,others,{tryCross:true}))changed++;
 }
 const added=onPage?pairs(g):0;
 labels(g,g.nodes.map(n=>rect(n)));placeLoopLabels(g);g.junctions=junctions(g);g.quality=audit(g);g.quality.rerouted=changed;g.quality.pairsAdded=added;return g;
}
const api={improve,audit,placeLoopLabels,labelBox,hits,route};
if(typeof module!=='undefined')module.exports=api;else root.DiagramQuality=api;
})(typeof window!=='undefined'?window:globalThis);
