'use strict';
// 原图只存在于本地计算台。对比表按顺序读取额外图片，每次只计算一张，保留得分与列名。
function createBench({builtInResults, methodChoices, methods, decodeFile, evaluateNext, downloadCSV, safe, resultValue, filteredIds, cacheId, metricLabel, metricName}) {
  const {items,escape,glyph,matcher}=Metrics;
  const modal=$id('bench');
  const btn=$id('bench-open'), fileInput=$id('bench-files'), table=$id('bench-table');
  const picker=$id('bench-set'), search=$id('bench-filter'), summaryPicker=$id('summary-set');
  const status=$id('summary-state'), precision=$id('bench-precision'), view=$id('bench-mode');
  const busy=modal.querySelector('.bench-work');
  const snapshots=$id('summary-values');
  const standard={
    fusion:['EN','SD','SF','MI','SCD','VIF','Qabf','SSIM'],
    single:['EN','SD','SF','AG','EI','NIQE','BRISQUE','PIQE']
  };
  const extra=['EN','SD','SF','AG'];
  const common32='MI Qabf VIF SCD EN SD SF AG SSIM MS-SSIM CC NABF FMI-PIXEL FMI-DCT FMI-WAVELET VIFF Qw QY QCB QCV QP QNCIE CE LABF PSNR MSE RMSE FSIM NMI UIQI QS QE'.split(' ');
  let mode, base, reports=[], current=[], summary=[], controller;
  let available=[], groups={};
  function reset(activeMode) {
    controller?.abort();controller=null;
    if(modal.open)modal.close();
    mode=activeMode;base=null;reports=[];current=[];
    if(!summaryPicker.value || !['basic','stars'].includes(summaryPicker.value))summaryPicker.value='basic';
    available=metricIndex.filter(m=>m.group===mode||mode==='fusion'&&extra.includes(m.id)).map(m=>m.id);
    btn.disabled=true;status.classList.remove('error');
    $id('bench-log').hidden=true;
    $id('bench-log').replaceChildren();
    search.value='';
    view.value='raw';
    $id('bench-files').value='';
    table.replaceChildren();
    updateSummary();
  }
  function prepareSets(){
    const stars=Metrics.savedIds().filter(id=>available.includes(id));
    const selected=filteredIds().filter(id=>available.includes(id));
    groups={basic:standard[mode]};
    if(mode==='fusion')groups.common=common32;
    if(stars.length)groups.stars=stars;
    if(selected.length&&selected.length<=32&&selected.length<available.length)groups.filter=selected;
    groups.all=available;
  }
  function setOptions(select,showAll=false,preferred) {
    const before=preferred || select.value;
    const labels={basic:'常用',common:'主站常用',stars:'已收藏',filter:'当前筛选',all:'全部'};
    const choices=Object.keys(groups).filter(k=>showAll||k!=='all');
    select.replaceChildren(...choices.map(k=>new Option(labels[k]+' '+groups[k].length+' 项',k)));
    select.value=choices.includes(before)?before:'basic';
  }
  const keyOf=id=>id.toLowerCase();
  function read(report,id) {
    const key=keyOf(id);
    const value=report.values[key];
    const included=!report.skipped?.has(key);
    const main=resultValue(value,!included);
    return {...main,value,included,finite:included&&Number.isFinite(value)};
  }
  function updateSummary(preferred) {
    prepareSets();setOptions(summaryPicker,false,preferred);
    summary=groups[summaryPicker.value];
    const ready=!!base && !!summary.length;
    for(const id of ['summary-copy','summary-csv']) $id(id).disabled=!ready;
    snapshots.innerHTML=summary.map(id=>{
      const m=items.get(id), score=ready?read(base,id):null;
      const dest=mode==='fusion'&&extra.includes(id)?'fused-'+id:id;
      return `<a class="summary-chip" href="#result-${dest}" title="${escape(metricName(id))} · ${escape(m.direction)}${score?' · '+score.csv:''}">
        <div>${glyph(m.id)}
        <b>${escape(metricLabel(id))}</b></div>
        <strong>${score?score.text:'—'}</strong>
        <span>${escape(metricName(id).replace(/（.*?）/g,''))}</span>
      </a>`;
    }).join('');
  }
  function attach(latest) {
    base=latest;
    const standardName=base.example==='custom'?base.inputs.fused:(base.method?methods[base.method]:base.inputs.fused);
    reports=[{name:standardName,filename:base.inputs.fused,values:base.values,skipped:base.skipped,degenerate:base.degenerate}];
    // 只对比相同 TNO 场景和同一计算口径下的预计算结果。
    if(mode==='fusion'&&['farm','entrance'].includes(base.example)){
      for(const method of methodChoices(base.example)) {
        if(base.method===method)continue;
        const candidate=builtInResults.get(cacheId('fusion',base.example,method));
        if(candidate)reports.push({...candidate,name:methods[method],filename:base.inputs.ir+' · '+methods[method]});
      }
    }
    updateSummary(filteredIds().length && filteredIds().length<available.length && filteredIds().length<=32?'filter':undefined);
    btn.disabled=false;
    btn.lastChild.textContent=mode==='single'?'多图对比':'方法对比';
  }
  function syncStatus() {
    const t=$id('metric-message').textContent;
    status.textContent=t;
    status.classList.toggle('error',!base && !$id('metric-retry').hidden);
  }
  new MutationObserver(syncStatus).observe($id('metric-message'), {childList:true,characterData:true,subtree:true});
  // 保留表格单元格内的纯文本。文件名、方法名不得变成公式或多余的栏位。
  const text=s=>String(s).replace(/[\t\r\n]+/g,' ').trim();
  const column=(rep,i)=>safe(text(rep.name)||('方法 '+(i+1)));
  function rawRows(ids,columns) {
    const inputs=mode==='fusion'?['IR','VIS']:[];
    return [
      ['method',...inputs,'F','width','height',...ids.map(metricLabel)],
      ...columns.map((r,i)=>[column(r,i),...inputs.map(k=>safe(base.inputs[k.toLowerCase()])),
        safe(r.filename),base.width,base.height,...ids.map(id=>read(r,id).csv)])
    ];
  }
  summaryPicker.addEventListener('change',()=>updateSummary());
  $id('summary-copy').onclick=()=>{
    if(!base)return;
    const numbers=summary.map(id=>read(base,id).csv);
    copyText(summary.map(metricLabel).join('\t')+'\n'+numbers.join('\t'),'已复制 '+summary.length+' 项原始得分，可粘贴到表格');
  };
  $id('summary-csv').onclick=()=>base && downloadCSV(rawRows(summary,reports.slice(0,1)),'MMIF-Metrics-selected');
  function number(v) {
    const places=Number(precision.value);
    if (v!==0 && (Math.abs(v)<10**-places||Math.abs(v)>=1e7)) return v.toExponential(places);
    return v.toFixed(places);
  }
  function display(report,id,idx){
    const state=read(report,id);
    if (view.value==='delta'&&idx>0) {
      const start=read(reports[0],id);
      if(!state.finite||!start.finite)return '—';
      const delta=state.value-start.value;
      return (delta>0?'+':'')+number(delta);
    }
    return state.finite?number(state.value):state.text;
  }
  function describeColumns(){
    const compared=reports.length>1;
    $id('bench-mode').disabled=!compared;
    if(!compared)view.value='raw';
    $id('bench-counter').textContent=reports.length+' 张图 · '+current.length+' 项';
    const label=!compared?'添加同一场景的其他图像，就可以并排查看得分。':view.value==='delta'
      ? '首列为原始得分。其余列显示该列减去首列，无法相减的值标为“—”。'
      : '浅绿色标出 ↑ 的最大值或 ↓ 的最小值，按未舍入的有限值比较。其余指标不标色。';
    const notice=mode==='fusion'?' SSIM 两路求和。QP、FMI-EDGE 和 CE 仅作参考。':'';
    const skipped=reports.filter(r=>r.degenerate).length;
    $id('bench-legend').textContent=label+notice+(skipped?' '+skipped+' 张常量或单点图不参与最优值比较。':'');
  }
  const panel=table.parentElement;
  const pager=$id('bench-pager');
  const [leftButton,rightButton]=pager.querySelectorAll('button');
  function syncPager(){
    pager.hidden=!modal.open || table.hidden || panel.scrollWidth<=panel.clientWidth+2;
    if(pager.hidden)return;
    const start=table.querySelector('thead th').getBoundingClientRect().right;
    const end=panel.getBoundingClientRect().right;
    const visible=[...table.querySelectorAll('thead th')].slice(1).reduce((out,th,i)=>{
      const rect=th.getBoundingClientRect(),cx=rect.x+rect.width/2;
      if(cx>=start&&cx<=end)out.push(i+1);
      return out;
    },[]);
    leftButton.disabled=panel.scrollLeft<2;
    rightButton.disabled=panel.scrollLeft+panel.clientWidth>=panel.scrollWidth-2;
    const shown=visible.length>1?visible[0]+'–'+visible[visible.length-1]:(visible[0]||1);
    $id('bench-pos').textContent='第 '+shown+' 列，共 '+reports.length+' 列';
  }
  for(const button of [leftButton,rightButton])button.onclick=()=>{
    const width=table.querySelector('thead th:nth-child(2)').getBoundingClientRect().width;
    panel.scrollLeft=(Math.round(panel.scrollLeft/width)+Number(button.dataset.benchShift))*width;
    syncPager();
  };
  panel.addEventListener('scroll',syncPager,{passive:true});
  new ResizeObserver(syncPager).observe(panel);

  function drawTable(keepScroll=false) {
    const pattern=matcher(search.value);
    current=(search.value.trim()?available:groups[picker.value]).filter(id=>pattern(id));
    const frame=table.parentElement, left=frame.scrollLeft, top=frame.scrollTop;
    const active=current.length>0;
    table.hidden=!active;
    modal.querySelector('.bench-empty').hidden=active;
    for (const button of modal.querySelectorAll('.bench-foot button')) button.disabled=!active;
    describeColumns();
    if(!active){syncPager();return}
    const header=reports.map((r,i)=>`<th scope="col">
       <div class="method-title">
        <input data-label="${i}" aria-label="第 ${i+1} 列方法名" title="点击修改方法名" value="${escape(r.name)}" maxlength="120">
        ${i?`<button data-remove="${i}" title="移除此列" aria-label="移除第 ${i+1} 列">${symbols.close}</button>`:''}
       </div>
       <span title="${escape(r.filename)}">${i===0?'当前图 · ':''}${escape(r.filename)}</span></th>`).join('');
    table.style.setProperty('--count',reports.length);
    table.innerHTML=`<thead><tr><th scope="col">评估指标</th>${header}</tr></thead><tbody>${current.map(id=>{
      const m=items.get(id);
      const values=reports.map(r=>read(r,id));
      const eligible=(v,i)=>v.finite&&!reports[i].degenerate;
      const valid=values.filter(eligible).map(q=>q.value);
      const ranked=['higher','lower'].includes(m.kind);
      const highlight=view.value==='raw' && valid.length>=2 && ranked;
      const min=Math.min(...valid),max=Math.max(...valid);
      const best=m.kind==='higher'?max:min;
      const cells=reports.map((r,i)=>{
        const v=values[i];
        const winner=highlight&&eligible(v,i)&&min!==max&&best===v.value;
        const delta=view.value==='delta'&&i>0&&v.finite&&values[0].finite;
        const title='原值 '+v.csv+(delta?' · 差值 '+(v.value-values[0].value):'');
        return `<td class="${winner?'optimum':''}" title="${escape(title)}" data-value="${escape(v.csv)}">${display(r,id,i)}</td>`;
      }).join('');
      return `<tr><th scope="row"><a href="#definition-${id}" title="${escape(m.note)}">${metricLabel(id)} <span>${ranked?m.direction[0]:''}</span></a>
          <small>${escape(metricName(id))}</small></th>${cells}</tr>`;
    }).join('')}</tbody>`;
    frame.scrollLeft=keepScroll?left:0; frame.scrollTop=keepScroll?top:0; syncPager();
  }
  const texEscape=text=>text.replace(/[\\{}_%&#^~$]/g,ch=>({
    '\\':'\\textbackslash{}','~':'\\textasciitilde{}','^':'\\textasciicircum{}'
  })[ch]||'\\'+ch);
  function paperTable(latex=false) {
    const delta=view.value==='delta';
    const labels=current.map(id=>{
      const m=items.get(id),sym=['higher','lower'].includes(m.kind)?m.direction[0]:'';
      return latex?texEscape(metricLabel(id))+(sym?' $\\'+(sym==='↑'?'uparrow':'downarrow')+'$':''):metricLabel(id);
    });
    const rows=[['Method',...labels],...reports.map((r,i)=>{
      const name=text(r.name)||'方法 '+(i+1);
      const method=(delta&&i>0?(latex?'$\\Delta$ ':'Δ '):'')+(latex?texEscape(name):safe(name));
      return [method,...current.map(id=>{
        const cell=display(r,id,i);
        if(!latex)return cell;
        if(cell==='+∞'||cell==='−∞')return cell==='+∞'?'$+\\infty$':'$-\\infty$';
        if(!Number.isFinite(Number(cell)))return '--';
        if(/e[-+]/.test(cell)){
          const [x,y]=cell.split('e');return '$'+x+'\\times10^{'+Number(y)+'}$';
        }
        return '$'+cell+'$';
      })];
    })];
    if(!latex)return rows.map(r=>r.join('\t')).join('\n');
    const formatRow=r=>r.join(' & ')+' \\\\';
    // 按 8 列和 24 行分页组织，保留方法名与表头。仅超出版心时缩小，避免单列表也被放大。
    const output=['% Requires graphicx. Use XeLaTeX / LuaLaTeX with CJK fonts for Chinese method names.',
      '\\begingroup','\\setlength{\\tabcolsep}{4pt}','\\renewcommand{\\arraystretch}{1.14}'];
    for(let start=1;start<rows[0].length;start+=8) {
      const stop=Math.min(rows[0].length,start+8);
      const line=row=>formatRow([row[0],...row.slice(start,stop)]);
      for(let row=1;row<rows.length;row+=24) {
        const subset=rows.slice(row,row+24).map(line);
        output.push('\\par\\smallskip','\\setbox0=\\hbox{%',
          '\\begin{tabular}{@{}l'+'r'.repeat(stop-start)+'@{}}',
          '\\hline',line(rows[0]),'\\hline',...subset,'\\hline','\\end{tabular}%','}%',
          '\\noindent\\ifdim\\wd0>\\linewidth',
          '  \\resizebox{\\linewidth}{!}{\\box0}%',
          '\\else',
          '  \\makebox[\\linewidth][c]{\\box0}%',
          '\\fi\\par');
      }
    }
    output.push('\\endgroup');
    return output.join('\n');
  }
  $id('bench-copy').onclick=()=>copyText(paperTable(),'已复制当前表格，可直接粘贴到表格软件');
  $id('bench-latex').onclick=()=>copyText(paperTable(true),'已复制 LaTeX 表格，需加载 graphicx');
  $id('bench-csv').onclick=()=>downloadCSV(rawRows(current,reports),'MMIF-Metrics-comparison');
  $id('bench-csv').title='按当前指标导出原始分数，保留计算精度';
  table.addEventListener('input',e=>{
    if(e.target.matches('[data-label]'))reports[Number(e.target.dataset.label)].name=e.target.value;
  });
  table.addEventListener('change',e=>{
    if(e.target.matches('[data-label]') && !text(e.target.value)){
      const i=Number(e.target.dataset.label);
      reports[i].name=e.target.value='方法 '+(i+1);
    }
  });
  table.addEventListener('click',e=>{
    const button=e.target.closest('[data-remove]');
    if(button) {reports.splice(Number(button.dataset.remove),1);drawTable(true)}
    if(e.target.closest('a[href]')) modal.close();
  });
  for(const el of [view,precision]) el.addEventListener('change',()=>drawTable(true));
  picker.addEventListener('change',()=>{search.value='';drawTable()});
  search.addEventListener('input',()=>{
    if(search.value.trim()) picker.value='all';
    drawTable();
  });
  function working(b) {
    busy.hidden=!b;
    fileInput.disabled=b;
    fileInput.closest('label').classList.toggle('in-progress',b);
  }
  function stop() {
    if(!controller)return;
    controller.abort(); controller=null;
    working(false);
  }
  function log(line){
    const item=document.createElement('li');
    item.textContent=line;
    $id('bench-log').append(item);
    $id('bench-log').hidden=false;
  }
  function uniqueName(filename) {
    let candidate=filename,n=1;
    while(reports.some(r=>r.name===candidate))candidate=filename+' ('+(++n)+')';
    return candidate;
  }
  async function append(files) {
    if(!files.length||controller || !base)return;
    const batch=base, signal=(controller=new AbortController()).signal;
    working(true);
    const progress=$id('job-progress');
    progress.max=files.length;progress.value=0;
    const logPanel=$id('bench-log');
    logPanel.replaceChildren(); logPanel.hidden=true;
    let completed=0;
    // 仅替换 F。在用户切换输入、关闭窗口或停止时，取消旧批次，不混入新一组分数。
    try {
      for (const [i,file] of files.entries()){
        if(signal.aborted)return;
        $id('job-label').textContent=(i+1)+' / '+files.length+' · '+file.name;
        let image;
        try {
          image=await decodeFile(file);
          if(signal.aborted)return;
          if(image.naturalWidth!==batch.width||image.naturalHeight!==batch.height){
            throw Error('尺寸为 '+image.naturalWidth+' × '+image.naturalHeight+'，需要 '+batch.width+' × '+batch.height+'。');
          }
          const result=await evaluateNext(image,signal);
          if(signal.aborted||base!==batch)return;
          const record={...result,name:uniqueName(file.name),filename:file.name};
          for(const id of available)read(record,id);
          reports.push(record);completed++;
          drawTable(true);
          table.parentElement.scrollLeft=table.parentElement.scrollWidth;
        } catch(e) {
          if(signal.aborted)return;
          log(file.name+' 未加入。'+e.message);
        } finally {
          if(image) image.removeAttribute('src');
        }
        progress.value=i+1;
      }
      if(completed) announce('已新增 '+completed+' 列');
    } finally {
      if(!signal.aborted){controller=null;working(false)}
    }
  }
  fileInput.addEventListener('change',()=>{
    const files=[...fileInput.files];fileInput.value='';append(files);
  });
  $id('job-cancel').onclick=()=>{stop();log('计算已停止，已完成的列保留。')};
  modal.querySelector('[data-bench-close]').onclick=()=>modal.close();
  modal.addEventListener('close',()=>{if(controller){stop();log('关闭窗口时已停止计算，已完成的列保留。')}});
  modal.addEventListener('click',event=>{
    if(event.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();
  });
  btn.addEventListener('click',()=>{
    if(!base)return;
    prepareSets();
    setOptions(picker,true,search.value.trim()?'all':summaryPicker.value);
    const fusion=base.mode==='fusion';
    const sourceTitle=base.example!=='custom' ? (fusion?base.inputs.ir:base.inputs.fused)
      : fusion ? base.inputs.ir+' / '+base.inputs.vis : base.inputs.fused;
    $id('bench-inputs').textContent=sourceTitle+' · '+base.width+' × '+base.height+' px';
    $id('bench-note').textContent=(fusion?'保持两幅源图不变，添加同场景、已配准的融合图。':'添加同一场景的同尺寸图像。')+'可多选，表头可改名。';
    modal.querySelector('.bench-pick span').textContent=fusion?'添加融合图':'添加图像';
    working(false);
    modal.showModal();
    modal.querySelector('.bench-body').scrollTop=0;
    drawTable();
  });
  return {reset,attach,updateSummary};
}
