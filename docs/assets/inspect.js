'use strict';
function createInspector({evaluateArea,downloadCSV,safe,resultValue,metricLabel,metricName}) {
  const modal=$id('inspector'), opener=$id('inspect-open'), boxes=$id('regions');
  const side=$id('region-size'), xField=$id('region-x'), yField=$id('region-y');
  const status=$id('inspect-message'), report=$id('local-report'), run=$id('inspect-run');
  const query=$id('region-query'), readout=$id('pixel-caption');
  const startLabel=run.innerHTML;
  const {escape,matcher}=Metrics;
  let base,images=[],tiles=[],x=0,y=0,size=0,probeX=0,probeY=0,task,local,ids=[],pending=0;
  const clip=(v,max)=>Math.max(0,Math.min(Math.round(v),max));
  const shapes=()=>[x,y,size,size];
  function cancel(){
    task?.abort();
    task=null;
    run.innerHTML=startLabel;
    run.classList.remove('running');
  }
  function reset(){
    cancel();opener.disabled=true;
    if(modal.open)modal.close();
    if(pending)cancelAnimationFrame(pending);
    pending=0;
    base=local=null; images=[];tiles=[];ids=[];
    boxes.replaceChildren();
    report.hidden=true;
  }
  function attach(full,inputs){
    base=full; images=inputs;
    opener.disabled=false;
    const max=Math.min(512,full.width,full.height);
    const sizes=[...new Set([16,32,64,96,128,192,256,384,512,max].filter(s=>s<=max))];
    side.replaceChildren(...sizes.map(s=>new Option(s+' px',s)));
    size=Math.min(128,max); side.value=String(size);
    x=Math.floor((base.width-size)/2);y=Math.floor((base.height-size)/2);
    // 行人样例先落在热目标，农场与自选图片从中心开始。
    if (full.example==='entrance') {
      x=clip(256-size/2,full.width-size);
      y=clip(256-size/2,full.height-size);
    }
    probeX=probeY=Math.floor(size/2);
    ids=metricIndex.filter(m=>Object.hasOwn(base.values,m.id.toLowerCase())).map(m=>m.id);
    query.value='';
  }
  function updateProbe(){
    if(!base)return;
    const values=[];
    for(const tile of tiles) {
      tile.dot.style.left=((probeX+.5)/size*100)+'%';
      tile.dot.style.top=((probeY+.5)/size*100)+'%';
      // 与主站的 8 位 RGB 转灰度规则相同，透明区域在白底上合成。
      const [r,g,b,a]=tile.ctx.getImageData(probeX,probeY,1,1).data;
      const gray=Math.floor((a*(299*r+587*g+114*b)+(255-a)*255000+127500)/255000);
      tile.value.textContent=String(gray);
      values.push(tile.label+' '+gray);
    }
    readout.innerHTML='<span>像素 ('+(x+probeX)+', '+(y+probeY)+')</span><span>'+values.join(' · ')+'</span>';
  }
  function draw() {
    pending=0;
    if(!base||!modal.open)return;
    for(const tile of tiles) {
      const focus=tile.outline.style;
      focus.left=x/base.width*100+'%';focus.top=y/base.height*100+'%';
      focus.width=size/base.width*100+'%';focus.height=size/base.height*100+'%';
      // 选区直接读取解码后的原图。高亮框和十字线属于页面元素，不会进入计算。
      const crop=tile.crop, ctx=tile.ctx;
      if(crop.width!==size || crop.height!==size) crop.width=crop.height=size;
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(tile.image,...shapes(),0,0,size,size);
    }
    updateProbe();
  }
  function moveTo(left,top,force=false) {
    const xx=clip(left,base.width-size),yy=clip(top,base.height-size);
    xField.value=String(xx);yField.value=String(yy);
    xField.max=String(base.width-size);yField.max=String(base.height-size);
    if(x===xx && y===yy && !force)return;
    x=xx;y=yy;
    cancel(); local=null;report.hidden=true;
    status.textContent='选区 '+size+' × '+size+' px，使用原始像素计算。';
    if(!pending)pending=requestAnimationFrame(draw);
  }
  function moveByPointer(e,frame,small) {
    const rect=frame.getBoundingClientRect();
    const ux=(e.clientX-rect.left)/rect.width,uy=(e.clientY-rect.top)/rect.height;
    if(small) {
      probeX=clip(Math.floor(ux*size),size-1);
      probeY=clip(Math.floor(uy*size),size-1);
      if(!pending)updateProbe();
    } else {
      moveTo(ux*base.width-size/2,uy*base.height-size/2);
    }
  }
  function track(frame,small) {
    frame.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      frame.setPointerCapture(event.pointerId);
      moveByPointer(event,frame,small);
    });
    frame.addEventListener('pointermove',event=>{
      if(!frame.hasPointerCapture(event.pointerId))return;
      moveByPointer(event,frame,small);
    });
    frame.addEventListener('keydown',event=>{
      const step=event.shiftKey?10:1;
      const delta={ArrowLeft:[-step,0],ArrowUp:[0,-step],ArrowRight:[step,0],ArrowDown:[0,step]}[event.key];
      if(!delta)return;
      event.preventDefault();
      if(small){
        probeX=clip(probeX+delta[0],size-1);probeY=clip(probeY+delta[1],size-1);updateProbe();
      }else moveTo(x+delta[0],y+delta[1]);
    });
  }
  function prepare() {
    const single=images.length===1;
    const labels=single?['F']:['IR','VIS','F'];
    boxes.classList.toggle('one',single);
    boxes.replaceChildren();
    tiles=images.map((image,i)=>{
      const label=labels[i], name=single?'评估图像':{IR:'红外图',VIS:'可见光图',F:'融合图'}[label];
      const tile=document.createElement('section');
      tile.innerHTML=`<div class="region-head"><span>${name} · ${label}</span><span>灰度 <b></b></span></div>
       <div class="region-map" tabindex="0" role="group" aria-label="在${name}原图移动选区"><canvas></canvas><i></i></div>
       <div class="region-patch" tabindex="0" role="group" aria-label="读取${name}选区内的一个像素"><canvas></canvas><i></i></div>`;
      const map=tile.querySelector('.region-map'),patch=tile.querySelector('.region-patch');
      const overview=map.querySelector('canvas');
      // 原图预览等比例缩小，按实际图像矩形映射鼠标，避免黑边造成坐标偏移。
      const scale=Math.min(1,900/Math.max(base.width,base.height));
      overview.width=Math.max(1,Math.round(base.width*scale));overview.height=Math.max(1,Math.round(base.height*scale));
      overview.getContext('2d').drawImage(image,0,0,overview.width,overview.height);
      map.style.aspectRatio=base.width+' / '+base.height;
      map.style.maxWidth='min(100%,'+(base.width/base.height*(single?356:214))+'px)';
      track(map,false);track(patch,true);
      boxes.append(tile);
      const crop=patch.querySelector('canvas');
      return {image,label,crop,ctx:crop.getContext('2d',{willReadFrequently:true}),value:tile.querySelector('b'),
        dot:patch.querySelector('i'),outline:map.querySelector('i')};
    });
    const w=base.width,h=base.height;
    $id('region-size-label').textContent='原图 '+w+' × '+h+' px';
  }
  opener.addEventListener('click',()=>{
    if(!base)return;
    modal.showModal();
    if(!tiles.length)prepare();
    if(!local)moveTo(x,y,true);
    else draw();
    modal.querySelector('.inspect-body').scrollTop=0;
  });
  modal.querySelector('[data-dismiss-inspector]').onclick=()=>modal.close();
  modal.addEventListener('close',cancel);
  modal.addEventListener('click',event=>{
    if(event.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();
  });
  $id('center-view').onclick=()=>moveTo(Math.floor((base.width-size)/2),Math.floor((base.height-size)/2));
  side.addEventListener('change',()=>{
    const value=Number(side.value),shift=(size-value)/2;
    size=value;probeX=probeY=Math.floor(size/2);
    moveTo(x+shift,y+shift,true);
  });
  xField.onchange=()=>moveTo(Number(xField.value),y);
  yField.onchange=()=>moveTo(x,Number(yField.value));
  for (const field of [xField,yField])field.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();field.blur()}
  });
  function read(run,id){
    const key=id.toLowerCase();
    return resultValue(run.values[key],run.skipped.has(key));
  }
  function updateReport(){
    if(!local)return;
    const test=matcher(query.value), filtered=ids.filter(test);
    const body=$id('local-table').querySelector('tbody');
    body.innerHTML=filtered.map(id=>{
      const full=read(base,id),patch=read(local,id);
      return `<tr><th scope="row"><a href="#definition-${id}">${metricLabel(id)}</a> <small>${escape(metricName(id))}</small></th><td title="${full.csv}">${full.text}</td><td title="${patch.csv}">${patch.text}</td></tr>`;
    }).join('')||'<tr><td colspan="3">当前范围没有符合条件的指标。</td></tr>';
    $id('local-table').scrollTop=0;
    $id('region-export').disabled=!filtered.length;
    $id('region-export').innerHTML=symbols.export+'CSV · '+filtered.length+' 项';
  }
  query.addEventListener('input',updateReport);
  report.addEventListener('click',e=>{if(e.target.closest('a'))modal.close()});
  run.addEventListener('click',async()=>{
    if(!base)return;
    if(task){cancel();status.textContent='选区计算已停止。';return}
    if(pending){cancelAnimationFrame(pending);draw()}
    const signal=(task=new AbortController()).signal;
    report.hidden=true; local=null; status.textContent='正在计算选区…';
    run.textContent='停止计算';run.classList.add('running');
    try {
      const result=await evaluateArea(tiles.map(t=>t.crop),size,signal,partial=>{
        if(!signal.aborted)status.textContent='已完成 '+Object.keys(partial).length+' / '+ids.length+' 项';
      });
      if(signal.aborted)return;
      local=result;
      const numeric=ids.filter(id=>read(result,id).numeric).length;
      status.textContent='选区 '+size+' × '+size+' px · '+numeric+' / '+ids.length+' 项有数值。';
      updateReport();report.hidden=false;
      modal.querySelector('.inspect-body').scrollTop=report.offsetTop-110;
    }catch(error) {
      if(!signal.aborted)status.textContent='无法计算选区。'+error.message;
    }finally{
      if(!signal.aborted){task=null;run.innerHTML=startLabel;run.classList.remove('running')}
    }
  });
  $id('region-export').onclick=()=>{
    if(!base||!local)return;
    const active=ids.filter(matcher(query.value));
    const cols=['area','mode','IR','VIS','F','image_width','image_height','x','y','width','height',...active.map(metricLabel)];
    const row=(label,area,r)=>[label,base.mode,safe(base.inputs.ir||''),safe(base.inputs.vis||''),safe(base.inputs.fused),
      base.width,base.height,...area,...active.map(id=>read(r,id).csv)];
    downloadCSV([cols,row('full',[0,0,base.width,base.height],base),row('region',shapes(),local)],'MMIF-region-'+x+'-'+y+'-'+size);
  };
  return {reset,attach};
}
