"use strict";
const $=id=>document.getElementById(id),E=FlowEngine,PY=PythonFlow,B=BlockPlatforms,Q=DiagramQuality,svg=$('chart'),vp=$('viewport'),drawing=$('drawing');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const S='http://www.w3.org/2000/svg';
let project,filename='Run a motor',graphs=[],active=0,selected=null,zoom=1,drag=null,toastTimer,sourceKind='Example project';
const opts=()=>({screen:$('screen').checked,detail:$('detail').checked,onPage:$('pageLinks').checked,redLoops:$('redLoops').checked,loopLabels:$('loopLabels').checked});const mono=()=> !$('colorShapes').checked;
const graph=()=>graphs[active];
const isPython=()=>project?.language==='python';
const isVR=()=>project?.language==='vr',isAIA=()=>project?.language==='aia';
const isStructured=()=>isPython()||isVR()||isAIA();
const languageName=p=>({python:'Python',vr:'VEXcode VR',aia:'App Inventor'}[p.language]||'VEXcode V5');
const makeGraph=p=>{
 const o=opts(),g=p.language==='python'?PY.overview(p,o):['vr','aia'].includes(p.language)?B.overview(p,o):o.detail?B.v5Technical(p,o):E.overview(p,o);
 g.technical=o.detail;g.loopLabels=o.loopLabels;Q.improve(g,{onPage:o.onPage&&o.detail});setLoopColor(g,o.redLoops);return g;
};
function setLoopColor(g,on){for(const e of g.edges)e.highlight=on;for(const n of g.nodes)n.highlight=on;
 $('legendRepeat').hidden=!on||!g.nodes.some(n=>E.isLoopDecision(n)&&!n.unreachable);
 $('legendReturn').classList.toggle('no-red',!on);
}
function updateQuality(){const q=graph()?.quality;if(!q)return;const el=$('layoutSummary');el.classList.toggle('review',!!q.total);el.textContent=q.total?q.total+' layout '+(q.total===1?'item':'items')+' to review':q.crossingsChecked?'No layout issues detected':'Geometry checked · crossing scan limited';}
function recheck(reroute=true){if(!graph())return;if(reroute)Q.improve(graph());else {Q.placeLoopLabels(graph());graph().quality=Q.audit(graph());}setLoopColor(graph(),opts().redLoops);updateQuality();render()}
const node=()=>graph()?.nodes.find(n=>n.id===selected);
const field=(name,value)=>'<field name="'+name+'">'+safe(value)+'</field>';
const val=(name,t,inner)=>'<value name="'+name+'"><shadow type="'+t+'">'+inner+'</shadow></value>';
const num=(name,n)=>val(name,'math_positive_number',field('NUM',n));
const msg=t=>val('DATA','text',field('TEXT',t));
const block=(t,inner='',following='')=>'<block type="'+t+'">'+inner+(following?'<next>'+following+'</next>':'')+'</block>';
const stack=(t,list)=>'<statement name="'+t+'">'+chain(list)+'</statement>';
const chain=list=>list.reduceRight((next,[t,body])=>block(t,body,next),'');
const event=(t,fields,list)=>block(t,fields,chain(list));
const spin=(d)=>['v5_motion_spin',field('MOTOR','Motor1')+field('DIRECTION',d)];
const wait=n=>['v5_control_wait',num('DURATION',n)];
const stop=['v5_motion_stop_motor',field('MOTOR','Motor1')];
const print=t=>['v5_screen_print',msg(t)];
const end=['v5_control_stop_project',''];
const cond='<value name="CONDITION"><block type="v5_sensing_bumper_pressed">'+field('BUMPER','BumperA')+'</block></value>';
const sampleDefs={
 sequence:{name:'Run a motor',xml:()=>event('v5_events_when_started','',[spin('fwd'),wait(10),stop,end])},
 loop:{name:'Motor repeat loop',xml:()=>event('v5_events_when_started','',[['v5_control_repeat',num('TIMES',4)+stack('SUBSTACK',[spin('fwd'),wait(2),stop,wait(1),spin('rev'),wait(2),stop])],end])},
 decision:{name:'Sensor decision',xml:()=>event('v5_events_when_started','',[spin('fwd'),['v5_control_if_else',cond+stack('SUBSTACK',[stop,print('Bumper pressed')])+stack('SUBSTACK2',[wait(2),stop])],end])},
 events:{name:'Robot shuffle example',xml:()=>event('v5_events_when_started','',[print('Driving forward for 10 seconds'),spin('fwd'),wait(10),print('Robot stopped'),stop])+event('v5_events_when_bumper',field('BUMPER','BumperA')+field('EVENTTYPE','pressed'),[print('Bumper pressed'),stop,print('Motor stopped'),['v5_control_repeat',num('TIMES',4)+stack('SUBSTACK',[print('Reverse for 4 seconds'),spin('rev'),wait(4),print('Robot stopped'),stop,print('Forward for 4 seconds'),spin('fwd'),wait(4),print('Robot stopped'),stop])],print('Shuffle complete'),stop])+event('v5_events_when_limit',field('LIMIT','LimitSwitchH')+field('EVENTTYPE','pressed'),[print('Limit switch pressed'),print('Robot stopping'),stop,print('Program ending'),wait(2),end])}
};
const pythonSamples={
 py_count:{name:'Countdown while loop',code:`remaining = 5
while remaining > 0:
    print(remaining)
    remaining -= 1
print("Done")`},
 py_nested:{name:'Nested decisions and loops',code:`answer = input("Make a pattern? ")
if answer == "yes":
    for row in range(3):
        for column in range(4):
            if column % 2 == 0:
                print("X")
            else:
                print(".")
else:
    print("Skipped")`},
 py_functions:{name:'Functions and calls',code:`def count_above(readings, limit):
    hits = 0
    for value in readings:
        if value > limit:
            hits += 1
    return hits

measurements = [3, 7, 2, 9]
result = count_above(measurements, 5)
print(result)`},
 py_infinite:{name:'Zero and infinite loops',code:`position = 10
while position < 5:
    position += 1

while True:
    print("Loop continues")

print("This is unreachable")`}
};
// Original examples; no private classroom project source is embedded.
const xmlWrap=body=>'<xml xmlns="https://developers.google.com/blockly/xml">'+body+'</xml>';
const mutation=attrs=>'<mutation '+Object.entries(attrs).map(([k,v])=>k+'="'+safe(v)+'"').join(' ')+'/>';
const aiEvent=(component,type,name,steps)=>block('component_event',mutation({instance_name:component,component_type:type,event_name:name,is_generic:'false'})+stack('DO',steps));
const aiGlobal=name=>val('VALUE','lexical_variable_get',field('VAR','global '+name));
const aiSet=(component,type,prop,value)=>['component_set_get',mutation({instance_name:component,component_type:type,property_name:prop,set_or_get:'set',is_generic:'false'})+value];
const vrDrive=distance=>['pg_drivetrain_drive_for',field('DIRECTION','fwd')+field('UNITS','mm')+num('AMOUNT',distance)];
const vrTurn=degrees=>['pg_drivetrain_turn_for',field('TURNDIRECTION','right')+field('UNITS','degrees')+num('AMOUNT',degrees)];
const aiMethod=(component,type,method,args='')=>['component_method',mutation({instance_name:component,component_type:type,method_name:method,is_generic:'false'})+args];
const aiGet=(name,variable)=>val(name,'lexical_variable_get',field('VAR',variable));
const aiIncrement=name=>['lexical_variable_set',field('VAR','global '+name)+val('VALUE','math_add',aiGet('NUM0','global '+name)+num('NUM1',1))];
const multiSamples={
 vr_navigation:{name:'VR obstacle navigation',language:'vr',xml:()=>event('pg_events_when_started','',[
  ['pg_drivetrain_set_drive_velocity',field('UNITS','pct')+num('VELOCITY',40)],
  ['pg_control_repeat_until',val('CONDITION','pg_sensing_distance_found',field('DISTANCE','frontdistance'))+stack('SUBSTACK',[vrDrive(100)])],
  ['pg_drivetrain_stop_driving',''],['pg_control_stop_project','']
 ])},
 vr_myblock:{name:'VR reusable corner routine',language:'vr',xml:()=>event('pg_events_when_started','',[
  ['pg_control_repeat',num('TIMES',4)+stack('SUBSTACK',[['procedures_call',mutation({proccode:'Draw corner',proceduredefid:'corner'})]])],
  ['pg_looks_move_pen',field('DIRECTIONS','up')]
 ])+block('procedures_definition','<statement name="custom_block">'+block('procedures_prototype',mutation({proccode:'Draw corner',proceduredefid:'corner',argumentnames:'[]',argumentids:'[]'}))+'</statement>',chain([
  ['pg_looks_move_pen',field('DIRECTIONS','down')],vrDrive(120),vrTurn(90)
 ]))},
 aia_stopwatch:{name:'Stopwatch timer and controls',language:'aia',xml:()=>block('global_declaration',field('NAME','elapsed')+num('VALUE',0))+
  aiEvent('StartButton','Button','Click',[aiSet('Clock1','Clock','TimerEnabled',val('VALUE','logic_boolean',field('BOOL','TRUE')))])+
  aiEvent('PauseButton','Button','Click',[aiSet('Clock1','Clock','TimerEnabled',val('VALUE','logic_boolean',field('BOOL','FALSE')))])+
  aiEvent('Clock1','Clock','Timer',[aiIncrement('elapsed'),aiSet('TimeLabel','Label','Text',aiGlobal('elapsed'))])+
  aiEvent('ResetButton','Button','Click',[
   aiSet('Clock1','Clock','TimerEnabled',val('VALUE','logic_boolean',field('BOOL','FALSE'))),
   ['lexical_variable_set',field('VAR','global elapsed')+num('VALUE',0)],
   aiSet('TimeLabel','Label','Text',aiGlobal('elapsed'))
  ])},
 aia_drawing:{name:'Touch drawing canvas',language:'aia',xml:()=>
  aiEvent('Canvas1','Canvas','Dragged',[aiMethod('Canvas1','Canvas','DrawLine',aiGet('ARG0','prevX')+aiGet('ARG1','prevY')+aiGet('ARG2','currentX')+aiGet('ARG3','currentY'))])+
  aiEvent('ClearButton','Button','Click',[aiMethod('Canvas1','Canvas','Clear')])+
  aiEvent('BlueButton','Button','Click',[aiSet('Canvas1','Canvas','PaintColor',val('VALUE','color_blue',''))])},

 vr_square:{name:'VR pen and sensor challenge',language:'vr',xml:()=>event('pg_events_when_started','',[
  ['pg_looks_move_pen',field('DIRECTIONS','down')],
  ['pg_control_repeat',num('TIMES',4)+stack('SUBSTACK',[
   ['pg_drivetrain_drive_for',field('DIRECTION','fwd')+field('UNITS','mm')+num('AMOUNT',200)],
   ['pg_drivetrain_turn_for',field('TURNDIRECTION','right')+field('UNITS','degrees')+num('AMOUNT',90)]
  ])],
  ['pg_control_if_then_else',val('CONDITION','pg_sensing_bumper',field('BUMPER','leftbumper'))+stack('SUBSTACK',[['pg_control_stop_project','']])+stack('SUBSTACK2',[['pg_looks_move_pen',field('DIRECTIONS','up')]])]
 ])},
 aia_counter:{name:'Event-driven counter',language:'aia',xml:()=>block('global_declaration',field('NAME','count')+num('VALUE',0))+
  aiEvent('AddButton','Button','Click',[
   ['lexical_variable_set',field('VAR','global count')+val('VALUE','math_add',val('NUM0','lexical_variable_get',field('VAR','global count'))+num('NUM1',1))],
   ['procedures_callnoreturn',mutation({name:'RefreshCounter'})+field('PROCNAME','RefreshCounter')]
  ])+
  aiEvent('ResetButton','Button','Click',[
   ['lexical_variable_set',field('VAR','global count')+num('VALUE',0)],
   ['procedures_callnoreturn',mutation({name:'RefreshCounter'})+field('PROCNAME','RefreshCounter')]
  ])+
  block('procedures_defnoreturn',field('NAME','RefreshCounter')+stack('STACK',[
   aiSet('CountLabel','Label','Text',aiGlobal('count'))
  ]))}
};
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4400)}
function sample(key){uploadGeneration++;const d=sampleDefs[key]||pythonSamples[key]||multiSamples[key];if(!d)return;try{const obj=pythonSamples[key]?PY.read(d.code):d.language==='vr'?B.readVr(JSON.stringify({mode:'Blocks',platform:'PG',workspace:xmlWrap(d.xml())})):d.language==='aia'?B.parseAiaScreens([{screen:'Screen1',tree:B.xmlTree(xmlWrap(d.xml()))}]):E.read(JSON.stringify({mode:'Blocks',platform:'V5',workspace:'<xml xmlns="https://developers.google.com/blockly/xml">'+d.xml()+'</xml>'}));load(obj,d.name,'Example project');$('sample').value=key;clearInputError()}catch(err){showInputError(err.message)}}
function load(obj,name,kind){const g=makeGraph(obj);project=obj;filename=name;sourceKind=kind;active=0;selected=null;graphs=[g];updateSidebar();showChart(true)}
function clearInputError(){const el=$('inputError');el.hidden=true;el.textContent=''}
function showInputError(message){const el=$('inputError');el.textContent=message;el.hidden=false;toast(message)}
function updateSidebar(){
 const py=isPython(),vr=isVR(),aia=isAIA(),structured=isStructured()||opts().detail;
 $('languageTag').textContent=py?'PYTHON':vr?'VR BLOCKS':aia?'APP INVENTOR':'V5 BLOCKS';
 $('scriptHeading').textContent=aia?'Screen / event sections':structured?'Program sections':'Event scripts';
 $('scriptDescription').textContent=aia?'One application tree: screen loading, initialization, and event or procedure branches. Select a section to locate it.':vr?'Main program and My Blocks share one diagram.':py?'Main program and function bodies share one diagram. Select a section to locate it.':'All event scripts share one flowchart. Select an event to locate its entry point.';
 $('detailLabel').textContent='Technical view';$('pageLinksOption').hidden=!opts().detail;
 $('detailHelp').textContent=py?'Classroom view groups simple setup statements; Technical view shows individual statements and implicit iteration steps.':aia?'Dashed branches show screen and event availability or procedure references, not execution order. Technical view adds implicit iteration steps and preparation shapes.':vr?'Classroom view omits screen formatting. Technical view shows individual commands and implicit iteration steps.':'Classroom view groups spin and wait actions and omits screen formatting. Technical view preserves individual commands and uses independent event entry ovals.';
 $('screenOption').hidden=py||aia;
 $('legendListener').hidden=!graph().edges.some(e=>e.style==='listener');
 $('legendListenerText').textContent=aia?'Screen / event / reference link':'Event listener';
 $('legendIO').hidden=!graph().nodes.some(n=>n.kind==='io');
 $('legendFunction').hidden=!graph().nodes.some(n=>n.kind==='function');
 $('legendPrep').hidden=!graph().nodes.some(n=>n.kind==='preparation');
 $('legendConnector').hidden=!graph().nodes.some(n=>n.kind==='connector');
 $('legendReturn').hidden=!graph().edges.some(e=>e.style==='loop');
 $('legendUnreachable').hidden=!graph().nodes.some(n=>n.unreachable);
 $('legendCall').hidden=!graph().edges.some(e=>e.style==='call');
 updateQuality();
 $('projectName').textContent=filename;$('projectName').title=filename;$('projectMeta').textContent=sourceKind+(project.version?' · v'+project.version:'');$('scriptCount').textContent=project.scripts.length;
 $('scripts').replaceChildren(...project.scripts.map((s,i)=>{
  const b=document.createElement('button');b.className='script';b.innerHTML='<span class="script-icon">'+(s.source.includes('started')?'▶':s.source.includes('bumper')?'◉':s.source.includes('limit')?'◇':'▸')+'</span><span class="script-label">'+safe(s.title)+'<small>Locate in diagram</small></span>';b.onclick=()=>{const id=graph().groups[i]?.start;const n=graph().nodes.find(n=>n.id===id);if(!n)return;selected=id;zoom=Math.max(zoom,.8);render();inspect();requestAnimationFrame(()=>{const box=svg.getBoundingClientRect(),view=vp.getBoundingClientRect();vp.scrollTo({left:Math.max(0,vp.scrollLeft+box.left-view.left+(n.x+n.w/2)*zoom-vp.clientWidth/2),top:Math.max(0,vp.scrollTop+box.top-view.top+n.y*zoom-40),behavior:'smooth'})});};return b;
 }));
 const warnings=[...new Set([...(project.warnings||[]),...(graph().warnings||[])])];
 $('warnings').hidden=!warnings.length;$('warnings').innerHTML=warnings.length?'<details'+(graph().warnings?.length?' open':'')+'><summary>'+warnings.length+' conversion '+(warnings.length===1?'note':'notes')+'</summary><ul>'+warnings.map(w=>'<li>'+safe(w)+'</li>').join('')+'</ul></details>':'';

}
function shape(n,selectedFlag=false){
 const {x,y,w,h}=n, p=E.nodePalette(n,mono()),cls='node-shape',at=' class="'+cls+'" fill="'+p.fill+'" stroke="'+p.stroke+'" stroke-width="2"'+(n.unreachable?' stroke-dasharray="6 5"':'');
 let base;
 if(n.kind==='decision')base='<polygon points="'+(x+w/2)+','+y+' '+(x+w)+','+(y+h/2)+' '+(x+w/2)+','+(y+h)+' '+x+','+(y+h/2)+'"'+at+'/>';
 else if(n.kind==='preparation'){const d=w*.16;base='<polygon points="'+(x+d)+','+y+' '+(x+w-d)+','+y+' '+(x+w)+','+(y+h/2)+' '+(x+w-d)+','+(y+h)+' '+(x+d)+','+(y+h)+' '+x+','+(y+h/2)+'"'+at+'/>';}
 else if(n.kind==='terminal'){const rx=Math.min(w,h)*E.TERMINAL_ROUNDING;base='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'"'+at+'/>';}
 else if(n.kind==='connector'){base='<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+(w/2)+'" ry="'+(h/2)+'"'+at+'/>';}
 else if(n.kind==='io'){const d=20;base='<polygon points="'+(x+d)+','+y+' '+(x+w)+','+y+' '+(x+w-d)+','+(y+h)+' '+x+','+(y+h)+'"'+at+'/>'}
 else {const rx=n.kind==='unknown'?3:0;base='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'"'+at+'/>';if(n.kind==='function')base+='<path d="M'+(x+12)+' '+y+' V'+(y+h)+' M'+(x+w-12)+' '+y+' V'+(y+h)+'" stroke="'+p.stroke+'" stroke-width="1.5"/>'}
 const {lines,size:fs,lineH}=E.textLayout(n);
 const label='<text x="'+(x+w/2)+'" y="'+(y+h/2-(lines.length-1)*lineH/2+fs*.34)+'" font-family="Arial, sans-serif" font-size="'+fs+'" font-weight="400" fill="'+p.text+'" text-anchor="middle">'+lines.map((l,i)=>'<tspan x="'+(x+w/2)+'"'+(i?' dy="'+lineH+'"':'')+'>'+safe(l)+'</tspan>').join('')+'</text>';
 return '<g class="node'+(n.unreachable?' unreachable':'')+(selectedFlag?' selected':'')+'" data-node="'+n.id+'" tabindex="0" role="button" aria-label="'+safe(n.kind+': '+n.label)+'"><title>'+safe(n.label+(n.notes.length?' · Comment: '+n.notes.join(' / '):''))+'</title>'+base+label+'</g>';
}
function graphic(g,{interactive=false,white=false}={}){
 const marker=(id,color)=>'<marker id="'+id+'" markerWidth="7" markerHeight="7" refX="6.1" refY="3.5" orient="auto" markerUnits="strokeWidth"><path d="'+(g.technical?'M0 0.5L6.1 3.5L0 6.5':'M0 0L7 3.5L0 7z')+'" '+(g.technical?'fill="none" stroke="'+color+'" stroke-width="1" stroke-linejoin="round"':'fill="'+color+'"')+'/></marker>';
 const defs='<defs>'+marker('arrow',mono()?'#222222':'#52677b')+(opts().redLoops?marker('loopArrow','#d8252e'):'')+marker('unreachableArrow','#777777')+'</defs>';
 let paths='',labels='';
 for(const e of g.edges){const ps=E.displayPoints(g,e);if(ps.length<2)continue;const color=E.edgeColor(e,mono());paths+='<polyline points="'+ps.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"'+(e.style==='listener'||e.style==='call'||e.unreachable?' stroke-dasharray="5 5"':'')+(E.arrowEnd(g,e)?' marker-end="url(#'+(e.unreachable?'unreachableArrow':e.style==='loop'&&e.highlight!==false?'loopArrow':'arrow')+')"':'')+'/>';
  for(const l of E.edgeLabels(g,e)){const pos=l.position,lw=Math.max(38,l.text.length*8+12);labels+='<rect x="'+(pos.x-lw/2)+'" y="'+(pos.y-12)+'" width="'+lw+'" height="19" rx="2" fill="#fff"/><text x="'+pos.x+'" y="'+(pos.y+2)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="'+color+'">'+safe(l.text)+'</text>'}
 }
 const joins=(g.junctions||[]).map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="3.2" fill="'+(p.loop&&opts().redLoops?'#d8252e':mono()?'#222222':'#52677b')+'"/>').join('');
 return defs+(white?'<rect width="100%" height="100%" fill="#fff"/>':'')+paths+joins+labels+g.nodes.map(n=>shape(n,interactive&&n.id===selected)).join('');
}
function render(){const g=graph();if(!g)return;svg.setAttribute('viewBox','0 0 '+g.width+' '+g.height);svg.setAttribute('width',Math.ceil(g.width*zoom));svg.setAttribute('height',Math.ceil(g.height*zoom));svg.innerHTML=graphic(g,{interactive:true});drawing.style.width=Math.max(vp.clientWidth,g.width*zoom+24)+'px';drawing.style.minHeight=Math.max(vp.clientHeight,g.height*zoom+24)+'px';$('zoom').textContent=Math.round(zoom*100)+'%';$('nodeCount').textContent=g.nodes.length+' shapes';}
function fit(auto=false){const g=graph();if(!g)return;const fitted=Math.max(.12,Math.min(1.12,(vp.clientWidth-35)/g.width,(vp.clientHeight-32)/g.height));zoom=fitted;render();vp.scrollTo(0,0)}
function showChart(doFit){$('chartName').textContent=graph().title;const n=project.scripts.length,unit=isStructured()?'program section':'event script';$('description').textContent=languageName(project)+' · '+n+' '+unit+(n===1?'':'s')+' · one flowchart'+(opts().detail?' · technical view':' · classroom view');$('status').innerHTML='<span class="statusdot"></span> Ready to edit';render();inspect();if(doFit)requestAnimationFrame(()=>fit(true))}
function inspect(){
 const n=node(),el=$('inspectContent');
 if(!n){el.innerHTML='<div class="inspect-empty"><div class="cursor-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="m5 3 15 11-7 1-3 6z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></div><strong>Select a flowchart shape</strong><p>Click a shape to edit its text. Drag it to reposition it; connectors follow the shape.</p></div>';return}
 const kind=({terminal:'Start / end',process:'Process',decision:'Decision',io:'Input / output',function:isAIA()?'Procedure':isPython()?'Function / subprocess':'My Block',preparation:'Preparation',connector:'On-page connector',unknown:'Needs review'})[n.kind];
 el.innerHTML='<div class="inspect-card"><div class="inspect-type"><span class="legend-shape '+safe(n.kind)+'"></span>'+safe(kind)+'</div><div><label for="labelEdit">Shape text</label><textarea id="labelEdit" maxlength="180">'+safe(n.label)+'</textarea></div><button class="tool" id="applyLabel">Apply text</button>'+(n.source?'<div class="inspect-meta"><strong>'+ (isPython()?'Python source':'Source block') +'</strong>'+safe(n.source)+'</div>':'')+(n.notes.length?'<div class="inspect-meta"><strong>Source comments</strong>'+n.notes.map(safe).join('<br>')+'</div>':'')+'<div class="inspect-meta"><strong>Position</strong>'+Math.round(n.x)+', '+Math.round(n.y)+'</div></div>';
 $('applyLabel').onclick=()=>{const val=$('labelEdit').value.trim();if(!val){toast('Enter a non-empty shape label.');return}if(n.kind==='connector'){toast('Matching connector labels must stay paired.');return}const fitted=E.textLayout(n,val);if(!fitted.fits||fitted.size<11){toast('Shorten the label to fit this shape, or edit it in Slides.');return}n.label=val;recheck(false);toast('Shape text updated.')}
}
function select(id){selected=id;render();inspect()}
vp.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-node]');if(!el){selected=null;render();inspect();return}const n=graph().nodes.find(q=>q.id===el.dataset.node);if(!n)return;e.preventDefault();selected=n.id;drag={id:n.id,x:e.clientX,y:e.clientY,nx:n.x,ny:n.y,moved:false};vp.setPointerCapture(e.pointerId);render();inspect()});
vp.addEventListener('pointermove',e=>{if(!drag)return;const n=node();if(!n)return;const dx=(e.clientX-drag.x)/zoom,dy=(e.clientY-drag.y)/zoom;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;if(drag.moved){n.x=Math.max(6,drag.nx+dx);n.y=Math.max(6,drag.ny+dy);E.resize(graph());for(const edge of graph().edges){delete edge.labelPosition;delete edge.loopLabelPosition;}graph().junctions=[];render()}});
const finishDrag=()=>{if(drag?.moved){recheck();inspect()}drag=null};vp.addEventListener('pointerup',finishDrag);vp.addEventListener('pointercancel',finishDrag);
svg.addEventListener('keydown',e=>{const el=e.target.closest('[data-node]');if(!el)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();select(el.dataset.node);$('labelEdit')?.focus()}else if(/^Arrow/.test(e.key)){e.preventDefault();selected=el.dataset.node;const n=node(),amount=e.shiftKey?20:5;n.x=Math.max(5,n.x+({'ArrowLeft':-amount,'ArrowRight':amount}[e.key]||0));n.y=Math.max(5,n.y+({'ArrowUp':-amount,'ArrowDown':amount}[e.key]||0));E.resize(graph());recheck();inspect();svg.querySelector('[data-node="'+n.id+'"]')?.focus()}});
$('expand').onclick=()=>{const expanded=document.querySelector('.workspace').classList.toggle('full-canvas');$('expand').textContent=expanded?'Restore panels':'Expand canvas';$('expand').setAttribute('aria-pressed',String(expanded));requestAnimationFrame(()=>fit(false))};$('fit').onclick=()=>fit(false);$('minus').onclick=()=>{zoom=Math.max(.12,zoom/1.25);render()};$('plus').onclick=()=>{zoom=Math.min(3,zoom*1.25);render()};$('reset').onclick=()=>{if(!confirm('Reset the complete flowchart to its automatically generated labels and positions?'))return;graphs=[makeGraph(project)];selected=null;showChart(true);updateSidebar();toast('Automatic layout restored.')};
const updateGrid=()=>drawing.classList.toggle('show-grid',$('showGrid').checked);
$('showGrid').onchange=updateGrid;updateGrid();
const updateShapeColors=()=>{document.body.classList.toggle('color-coded-shapes',!mono());render()};
$('colorShapes').onchange=updateShapeColors;updateShapeColors();
const regenerate=()=>{try{const next=makeGraph(project);graphs=[next];selected=null;updateSidebar();showChart(true);toast('Complete flowchart regenerated.')}catch(err){toast(err.message||'Could not regenerate this diagram.')}};$('screen').onchange=regenerate;$('detail').onchange=regenerate;$('pageLinks').onchange=regenerate;
$('redLoops').onchange=()=>{setLoopColor(graph(),opts().redLoops);render()};
$('loopLabels').onchange=()=>{if(!graph())return;graph().loopLabels=opts().loopLabels;recheck(false)};
const checkLabels={overlaps:'Overlapping shapes',obstructions:'Connectors through shapes',diagonals:'Diagonal connector segments',labelCollisions:'Flowline label collisions',loopLabelsOmitted:'Loop labels without space',unlabeled:'Decision exits to review',disconnected:'Unexpected disconnected shapes',text:'Text size / fit warnings',outOfBounds:'Items outside the canvas',crossings:'Connector crossings'};
function reportLayout(){const q=graph().quality||Q.audit(graph());modal('Diagram layout check','<p class="side-copy">Checks the presentation geometry, not program correctness. Independent event entries and known unreachable paths are allowed.</p><dl class="quality-list">'+Object.entries(checkLabels).map(([k,name])=>'<div><dt>'+safe(name)+'</dt><dd class="'+(q.counts[k]?'review':'')+'">'+(k==='crossings'&&!q.crossingsChecked?'Limited':q.counts[k])+'</dd></div>').join('')+'</dl>'+(q.issues.length?'<details><summary>Review details</summary><ul>'+q.issues.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ul></details>':'')+'<p class="side-copy">Some crossings are unavoidable in complex programs. Re-routing preserves the current shape positions and edits.</p><button class="primary" id="rerouteNow">Improve connectors</button>');$('rerouteNow').onclick=()=>{recheck();reportLayout();toast('Connector routing reviewed.')};}
$('layoutCheck').onclick=()=>{recheck(false);reportLayout()};
$('sample').onchange=()=>sample($('sample').value);
let uploadGeneration=0;
async function openFile(file){
 if(!file)return;const turn=++uploadGeneration,ext=file.name.toLowerCase().split('.').pop(),aia=ext==='aia';
 try{
  if(!['v5blocks','vrblocks','py','aia'].includes(ext))throw Error('Choose a .v5blocks, .vrblocks, .py, or .aia file.');
  if(file.size>(aia?50:8)*1024*1024)throw Error(aia?'App Inventor archives must be 50 MB or smaller.':'Projects must be 8 MB or smaller (Python text limit: 300,000 characters).');
  if(aia)toast('Reading App Inventor Blocks workspaces…');
  const body=aia?await file.arrayBuffer():await file.text();
  const obj=aia?await B.readAia(body):ext==='py'?PY.read(body):ext==='vrblocks'?B.readVr(body):E.read(body);
  if(turn!==uploadGeneration)return;
  load(obj,file.name.replace(/\.(?:v5blocks|vrblocks|py|aia)$/i,''),'Uploaded project');$('sample').value='';clearInputError();toast('Project converted: '+obj.scripts.length+' section'+(obj.scripts.length===1?'':'s')+'.');
 }catch(err){if(turn===uploadGeneration)showInputError(err.message||'Could not read file.')}finally{if(turn===uploadGeneration)$('file').value=''}
}
$('file').onchange=e=>openFile(e.target.files[0]);const drop=$('drop');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragover')});drop.addEventListener('dragleave',()=>drop.classList.remove('dragover'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('dragover');openFile(e.dataTransfer.files[0])});drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}});
function download(bytes,type,extension){const blob=bytes instanceof Blob?bytes:new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename.replace(/[^a-z0-9 _-]/gi,'_')+(extension==='pptx'?'':' - '+graph().title.replace(/[^a-z0-9 _-]/gi,'_'))+'.'+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function exportPptx(all=true){try{const bytes=FlowPptx.build(all?graphs:[graph()],{mono:mono(),project:filename});download(bytes,'application/vnd.openxmlformats-officedocument.presentationml.presentation','pptx');$('modal').close();toast('PowerPoint downloaded. Open it in Google Slides.')}catch(err){toast('Export failed: '+err.message)}}
function svgString(){const g=graph();return '<svg xmlns="'+S+'" width="'+Math.ceil(g.width)+'" height="'+Math.ceil(g.height)+'" viewBox="0 0 '+g.width+' '+g.height+'">'+graphic(g,{white:true})+'</svg>'}
function exportSvg(){download(svgString(),'image/svg+xml','svg');toast('SVG downloaded.')}
function exportPng(){try{const g=graph(),scale=Math.min(2,Math.sqrt(18e6/(g.width*g.height)),8000/Math.max(g.width,g.height));const canvas=document.createElement('canvas');canvas.width=Math.ceil(g.width*scale);canvas.height=Math.ceil(g.height*scale);const image=new Image(),url=URL.createObjectURL(new Blob([svgString()],{type:'image/svg+xml'}));image.onload=()=>{try{const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);canvas.toBlob(b=>{if(b){download(b,'image/png','png');toast('PNG downloaded.')}else toast('PNG export failed.')},'image/png')}finally{URL.revokeObjectURL(url)}};image.onerror=()=>{URL.revokeObjectURL(url);toast('PNG export failed.')};image.src=url}catch(e){toast('PNG export failed: '+e.message)}}
$('exportSvg').onclick=exportSvg;$('exportPng').onclick=exportPng;$('pptxAll').onclick=()=>exportPptx(true);
function modal(title,html){$('modal').classList.remove('python-editor');$('modalTitle').textContent=title;$('modalContent').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close();
$('exportTop').onclick=()=>{modal('Export flowchart','<div class="export-option"><div><strong>Editable PowerPoint</strong><span>Complete program on one slide · native shapes and connectors</span></div><button id="all" class="primary">.pptx</button></div><div class="export-option"><div><strong>Vector image · complete flowchart</strong><span>Scalable diagram</span></div><button id="msvg" class="tool">.svg</button></div><div class="export-option"><div><strong>Image · complete flowchart</strong><span>For documents and submissions</span></div><button id="mpng" class="tool">.png</button></div>');$('all').onclick=()=>exportPptx(true);$('msvg').onclick=exportSvg;$('mpng').onclick=exportPng};
$('exportGuide').onclick=()=>modal('Open in Google Slides','<ol><li>Download the editable <strong>.pptx</strong> file.</li><li>Upload it to Google Drive.</li><li>Right-click the file and choose <strong>Open with → Google Slides</strong>.</li><li>To try Google Drawings, select the diagram objects in Slides, copy them, and paste into a new Drawing.</li></ol><p>Shapes, labels and supported routed elbows are native PowerPoint objects rather than a flattened image. Complex routes may contain multiple connectors. Google’s import and copy/paste behavior can vary; check connector attachments and formatting before relying on a submitted diagram.</p><button class="primary" id="guideDownload">Download full flowchart</button>')||null;
$('modalContent').addEventListener('click',e=>{if(e.target.id==='guideDownload')exportPptx(true)});
$('pastePython').onclick=()=>{
 modal('Paste Python code','<p class="side-copy">The source is analyzed in your browser, not executed or uploaded. Use a plain Python program, including Python copied from VEXcode.</p><label class="python-field-label" for="pythonName">Project name</label><input class="python-file-name" id="pythonName" value="Python program" maxlength="100"><label class="python-field-label" for="pythonSource">Python source</label><textarea id="pythonSource" class="python-input" spellcheck="false" wrap="off" placeholder="Paste your Python code here"></textarea><div class="python-actions"><button id="pythonConvert" class="primary">Generate flowchart</button><span class="side-copy">Code stays on this device.</span></div><p id="pythonError" class="python-error" role="alert" hidden></p>');
 $('modal').classList.add('python-editor');
 if(isPython()){$('pythonSource').value=project.source||'';$('pythonName').value=filename}
 $('pythonSource').focus();
 $('pythonSource').addEventListener('keydown',e=>{if(e.key==='Tab'&&e.altKey){e.preventDefault();const t=e.target,a=t.selectionStart,b=t.selectionEnd;t.setRangeText('    ',a,b,'end')}});
 $('pythonConvert').onclick=()=>{try{const obj=PY.read($('pythonSource').value);uploadGeneration++;load(obj,$('pythonName').value.trim()||'Python program','Pasted source');$('sample').value='';$('modal').close();clearInputError();toast('Python flowchart generated.')}catch(err){$('pythonError').textContent=err.message;$('pythonError').hidden=false;}};
};
$('help').onclick=()=>modal('How to use Code to Flow','<ol><li>Upload a VEXcode V5 (.v5blocks), VEXcode VR (.vrblocks), Python (.py), or MIT App Inventor source project (.aia). You can also paste Python or choose an example.</li><li>All program sections appear on one canvas. App Inventor projects form one application tree: dashed screen, event and procedure branches indicate scope, not a sequential execution schedule. Dashed CALL links identify procedure references; red arrows and lightly shaded loop decision diamonds highlight repetition; optional Loop back labels are independent of color. Color-code shapes applies a distinct palette by symbol type. Turn both Color-code shapes and Highlight loops in red off for a fully monochrome chart.</li><li>Click a shape to edit its text, or drag it to rearrange the chart. Use Fit diagram or the zoom controls to navigate. Toggle Show grid for a plain white or lightly gridded workspace; exports always have a clean background.</li><li>Download a PPTX to edit in Google Slides, or export SVG or PNG.</li></ol><p>Conversion is static and classroom-focused; unsupported blocks or Python constructs are flagged. App Inventor imports Blocks workspaces, not designer layouts or media. Review literals and comments for private data before exporting. Classroom and Technical modes share the same logic; Technical mode adds preparation and optional matched on-page connectors. Use Check layout to review geometry, and Improve connectors to re-route without resetting shape positions. Changing the diagram structure options regenerates the chart, discarding manual changes.</p>');
$('about').onclick=()=>modal('About Code to Flow','<p>A browser-local educational flowchart converter for VEXcode V5, VEXcode VR, Python, and MIT App Inventor.</p><p>Created for Mike Amante’s technology education workflow. Deterministic analysis, not generative AI or code execution. The tool models source structure and marks supported decision and loop paths. Runtime behavior, event timing, and unsupported constructs require review.</p><p>Not affiliated with VEX Robotics, MIT App Inventor, Project Lead The Way, or Google.</p>');
window.addEventListener('resize',()=>{if(graph())render()});
sample('events');
