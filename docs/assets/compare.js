(() => {
  'use strict';
  const {items,escape,format,searchResults,iconName,citation} = Metrics;
  const modal=$id('comparison'), preset=$id('preset'), input=$id('candidate');
  const table=$id('duo-table'), results=$id('suggestions'), scroll=table.parentElement;
  const max=4;
  const choices=[
    ['视觉信息保真度','VIF VIFp VIFF','VIF 与 VIFp 使用相同的两路分量，前者求和，后者取平均。VIFF 按尺度与局部增益选源，不能靠乘除 2 换算。'],
    ['互信息与归一化','MI NMI QMI','MI 用 bit 表示两路互信息之和。NMI 的分母是联合熵，QMI 则用两幅图各自熵的和进行归一化。'],
    ['结构相似性','SSIM MS-SSIM MEF-SSIM','SSIM 使用单尺度窗口，MS-SSIM 合并五个尺度。MEF-SSIM 由多曝光输入构造局部参考，主要面向曝光融合。'],
    ['单图常用四项','EN SD SF AG','EN 和 SD 由灰度分布决定，SF 和 AG 还与像素排列有关。只看单图分数，不能判定两路源信息保留得是否充分。'],
    ['边缘与伪影','Qabf LABF NABF Q-DELTA','Qabf 关注边缘的保留，LABF 与 NABF 分别考察损失和新增伪影。各项采用的梯度参数不同，不能直接相加当作完整性得分。'],
    ['像素误差','MSE RMSE PSNR MAE','本页先平均两路 MSE，再取平方根或折算成分贝。MAE 直接使用绝对误差，对极端值的反应与 MSE 不同。'],
    ['相关性','CC SCD CCC','CC 比较灰度线性关系，SCD 考察差分所反映的互补信息，CCC 还计入均值和幅度偏差。'],
    ['特征互信息','FMI-PIXEL FMI-EDGE FMI-DCT FMI-WAVELET','局部互信息的估计方式相近，变化的是输入特征。复现实验时应同时对齐特征类型、窗口和边界。'],
    ['盲图像质量','NIQE BRISQUE PIQE','NIQE 与 BRISQUE 依赖自然图像统计。PIQE 从局部图块估计可见失真，三者都无法直接测出源图信息的保留量。'],
    ['直方图与交叉熵','CE OCE JS-D','CE 只计算两幅图均有像素的灰度级。OCE 可能因融合图缺失某个灰度而为正无穷。JS-D 使用两种分布的平均值作参照。'],
    ['梯度相似性','GMSD MS-GMSD FSIM','GMSD 关注相似图的波动，MS-GMSD 跨四个尺度统计。FSIM 还利用相位一致性，并按显著程度加权。'],
    ['联合与条件信息','JOINT-MI CMI-IR CMI-VIS','均使用 32 级灰度。联合互信息衡量两源共同提供的信息，条件互信息衡量已知另一幅图后新增的信息。']
  ].map(([name,ids,lesson])=>({name,ids:ids.split(' '),lesson}));
  let active=[],suggestions=[],cursor=-1;
  const unique = a=>[...new Set(a)].filter(id=>items.has(id)).slice(0,max);
  const label = id=>items.get(id).name;
  const figure = m=>`<svg aria-hidden="true" class="glyph" viewBox="0 0 16 16"><use href="assets/badges.svg#${iconName(m)}"/></svg>`;
  const matches = c=>c.ids.length===active.length && active.every(x=>c.ids.includes(x));
  const groupsOf = m=>metricIndex.filter(x=>x.id!==m.id && x.subcategory===m.subcategory);
  function preferred(id) {
    const item=items.get(id);
    const c=choices.find(x=>x.ids.includes(id));
    const siblings=c ? c.ids : groupsOf(item).map(x=>x.id);
    const candidates=siblings.length ? siblings : metricIndex.filter(x=>x.category===item.category).map(x=>x.id).slice(0,2);
    return unique([id,...candidates]);
  }
  function updateOptions() {
    const custom=new Option('自选指标','custom');
    preset.replaceChildren(custom,...choices.map((c,i)=>new Option(c.name,String(i))));
    if (Metrics.savedIds().length) preset.append(new Option('已收藏（前 4 项）','saved'));
  }
  function scoreLink(m,key){
    const sample=key==='tno'?'farm':'entrance';
    const href='lab.html?'+(m.group==='single'?'mode=single&amp;':'')+'sample='+sample+'#result-'+m.id;
    return `<a href="${href}" class="duo-score" target="_blank" rel="noopener" title="在计算台查看 ${m.id} 示例结果">${format(m[key])} ${symbols.external}</a>`;
  }
  function paperLink(m) {
    const [role,key]=m.refs[0],p=papers[key];
    const first=p.author.split(' and ')[0].split(',')[0].replace(/[{}]/g,'');
    const text=first+(p.author.includes(' and ')?' 等':'')+(p.year?' · '+p.year:'');
    return `<a target="_blank" rel="noopener" href="${escape(citation(p).link)}" title="${escape(p.title)}">${escape(text)} ${symbols.external}</a><small>${escape(role)}</small>`;
  }
  const rows=[
    ['衡量内容',m=>escape(m.brief)],
    ['输入图像',m=>m.group==='single'?'单张图像':'两张源图和一张融合图'],
    ['计算方式',m=>escape(m.method)],
    ['取值解读',m=>escape(m.direction)],
    ['单位',m=>escape(m.unit)],
    ['TNO 行人',m=>scoreLink(m,'entrance')],
    ['TNO 农场',m=>scoreLink(m,'tno')],
    ['来源',paperLink],
    ['计算公式',m=>`<button class="formula-pop" data-math="${m.id}">${symbols.formula}查看公式</button>`]
  ];
  // 窄屏固定行标题，滑动或点击箭头移动一整列。
  const controls=$id('column-nav'), back=$id('prev-column'), forward=$id('next-column');
  function syncColumns(){
    if(!modal.open)return;
    const wide=scroll.scrollWidth > scroll.clientWidth + 2;
    controls.hidden=!wide;
    if(!wide)return;
    const available=table.querySelector('thead th').getBoundingClientRect().right;
    const end=scroll.getBoundingClientRect().right;
    const cols=[...table.querySelectorAll('thead th')].slice(1);
    const shown=cols.map((c,i)=>{
      const b=c.getBoundingClientRect();
      return b.x+b.width*.5>=available && b.x+b.width*.5<=end?i+1:0;
    }).filter(Boolean);
    back.disabled=scroll.scrollLeft<=2;
    forward.disabled=scroll.scrollLeft+scroll.clientWidth>=scroll.scrollWidth-2;
    const visible=shown.length>1?shown[0]+'–'+shown[shown.length-1]:shown[0]||1;
    $id('column-info').textContent='第 '+visible+' 列，共 '+cols.length+' 列';
  }
  function moveColumn(step){
    const width=table.querySelector('thead th:nth-child(2)').getBoundingClientRect().width;
    scroll.scrollLeft=(Math.round(scroll.scrollLeft/width)+step)*width;
    syncColumns();
  }
  scroll.addEventListener('scroll',syncColumns,{passive:true});
  back.onclick=()=>moveColumn(-1);
  forward.onclick=()=>moveColumn(1);
  new ResizeObserver(syncColumns).observe(scroll);
  function render() {
    const family=choices.find(matches);
    const desc = family?.lesson || (active.length===1?'可继续搜索并添加其他指标。':'请核对各项的输入图像、计算方式、度量单位和取值方向。');
    $id('compare-lesson').textContent=desc;
    preset.value=family?String(choices.indexOf(family)):'custom';
    const mlist=active.map(id=>items.get(id));
    table.style.setProperty('--cols',active.length);
    table.innerHTML=`<thead><tr><th scope="col">指标</th>${mlist.map(m=>`<th scope="col">
      <div>${figure(m)}<button data-detail="${m.id}">${m.id}</button>
      <button class="drop" data-drop="${m.id}" ${mlist.length===1?'disabled':''} aria-label="移除 ${m.id}">${symbols.close}</button></div>
      <small>${escape(m.name)}</small></th>`).join('')}</tr></thead>
      <tbody>${rows.map(([name,fn])=>`<tr><th scope="row">${name}</th>${mlist.map(m=>`<td>${fn(m)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    $id('picked-size').textContent=active.length+' / '+max;
    input.placeholder=active.length===max?'移除一项后可再添加':'搜索并添加指标';
    input.disabled=active.length===max;
    if(active.length===max) closeMenu();
    scroll.scrollLeft=0; scroll.scrollTop=0;
    modal.querySelector('.duo-main').scrollTop=0;
    syncColumns();
  }
  function replace(ids) {
    const chosen=unique(ids);
    if(!chosen.length)return;
    active=chosen;input.value='';closeMenu();render();
  }
  function open(ids) {
    updateOptions();
    if (!modal.open)modal.showModal();
    replace(ids);
  }
  function choose(id) {
    if (active.includes(id)||active.length>=max)return;
    replace([...active,id]);
    scroll.scrollLeft=scroll.scrollWidth;
    if(!input.disabled)input.focus({preventScroll:true});
    else preset.focus({preventScroll:true});
  }
  function closeMenu() {
    cursor=-1;
    results.hidden=true;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
  }
  function suggest() {
    if (input.disabled) return;
    const full=searchResults(input.value).filter(m=>!active.includes(m.id));
    const starred=new Set(Metrics.savedIds());
    if(!input.value)full.sort((a,b)=>Number(starred.has(b.id))-Number(starred.has(a.id)));
    suggestions=full.slice(0,12);
    results.hidden=false;
    input.setAttribute('aria-expanded','true');
    results.innerHTML=suggestions.map(m=>`<button role="option" aria-selected="false" id="opt-${m.id}" data-add="${m.id}" tabindex="-1">
      ${figure(m)} <b>${m.id}</b> ${escape(m.name)}${starred.has(m.id)?symbols.star:''}</button>`).join('') || '<p>没有可添加的匹配项</p>';
    results.scrollTop=0;
    cursor=-1;input.removeAttribute('aria-activedescendant');
  }
  input.addEventListener('focus',suggest);
  input.addEventListener('click',suggest);
  input.addEventListener('input',suggest);
  input.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'&&!results.hidden){e.preventDefault();e.stopPropagation();closeMenu();return}
    if(e.key==='Tab'){closeMenu();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp') {
      e.preventDefault();
      if(results.hidden)suggest();
      const n=suggestions.length;
      if(!n)return;
      cursor=cursor<0?(e.key==='ArrowUp'?n-1:0):(cursor+(e.key==='ArrowUp'?-1:1)+n)%n;
      const option=results.children[cursor];
      for(const child of results.children)child.setAttribute('aria-selected',String(child===option));
      option.scrollIntoView({block:'nearest'});
      input.setAttribute('aria-activedescendant',option.id);
    } else if(e.key==='Enter'&&!results.hidden&&suggestions.length) {
      e.preventDefault();choose(suggestions[Math.max(0,cursor)].id);
    }
  });
  modal.addEventListener('pointerdown',e=>{if(!e.target.closest('.add-metric'))closeMenu()});
  results.addEventListener('click',e=>{
    const option=e.target.closest('[data-add]');
    if(option) choose(option.dataset.add);
  });
  preset.addEventListener('change',()=>{
    if (preset.value==='custom'){replace([active[0]]);input.focus();return}
    replace(preset.value==='saved'?Metrics.savedIds():choices[Number(preset.value)].ids);
  });
  function markdown() {
    const cell=s=>String(s).replaceAll('|','\\|').replace(/\s*\n\s*/g,' ');
    const ms=active.map(id=>items.get(id));
    const data=[
      ['指标',...ms.map(m=>m.id+' · '+m.name)],
      ['---',...ms.map(()=> '---')],
      ['英文',...ms.map(m=>m.english)],
      ['衡量内容',...ms.map(m=>m.brief)],
      ['计算方式',...ms.map(m=>m.method)],
      ['取值解读',...ms.map(m=>m.direction)],
      ['单位或类型',...ms.map(m=>m.unit)],
      ['TNO · 行人',...ms.map(m=>format(m.entrance))],
      ['TNO · 农场',...ms.map(m=>format(m.tno))],
      ['公式',...ms.map(m=>'$'+m.tex+'$')],
      ['来源',...ms.map(m=>m.refs.map(([r,k])=>'['+r+']('+citation(papers[k]).link+')').join(' · '))]
    ];
    return data.map(row=>'| '+row.map(cell).join(' | ')+' |').join('\n');
  }
  function link() {
    const url=new URL('index.html',location.href);
    url.searchParams.set('compare',active.join(','));
    return url.href;
  }
  modal.querySelector('[data-share]').onclick=()=>copyText(link(),'已复制对照链接');
  modal.querySelector('[data-md]').onclick=()=>copyText(markdown(),'已复制 Markdown 对照表');
  modal.querySelector('[data-refs]').onclick=()=>Metrics.exportPapers(active.map(id=>items.get(id)));
  modal.querySelector('[data-dismiss]').onclick=()=>modal.close();
  modal.addEventListener('close',()=>{
    closeMenu();
    const url=new URL(location.href);
    if(url.searchParams.has('compare')){url.searchParams.delete('compare');history.replaceState(history.state,'',url)}
  });
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const rect=modal.getBoundingClientRect();
    if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) modal.close();
  });
  table.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const {drop,detail,math}=button.dataset;
    if(drop&&active.length>1){replace(active.filter(id=>id!==drop));return}
    if(detail){modal.close();Metrics.reveal('#definition-'+detail);return}
    if(math) openFormula(items.get(math));
  });
  $id('contrast').onclick=()=>{
    const visible=Metrics.visibleIds(), ids=visible.length>=2&&visible.length<=4?visible:(active.length?active:choices[0].ids);
    open(ids);
  };
  $id('metrics').addEventListener('click',e=>{
    const entry=e.target.closest('[data-compare]');
    if(entry)open(preferred(entry.dataset.compare));
  });
  const fromURL = unique((new URL(location.href).searchParams.get('compare')||'').split(','));
  if(fromURL.length)open(fromURL);
})();
