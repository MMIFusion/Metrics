'use strict';
const Metrics = (() => {
  const isLab = document.body.classList.contains('calculator-page');
  const list = $id('metrics');
  const library = list.closest('.library');
  const search = $id('search'), select = $id('category'), order = $id('order');
  function searchHint(){ search.placeholder=innerWidth<620?'搜索指标':'搜索指标名称、缩写或用途' }
  searchHint();
  window.addEventListener('resize',searchHint);
  const tabs = document.querySelectorAll('.tabs [data-mode]');
  const extras = new Set(['EN','SD','SF','AG']);
  const items = new Map(metricIndex.map(m => [m.id,m]));
  const groups = [...new Set(metricIndex.map(m=>m.category))];
  const storeKey = 'mmif-metrics.saved.v1';
  const clean = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi\s*[:：]\s*)/,'').replace(/\\(?:mathrm|operatorname|text|mathbf)\b/g,'')
    .replace(/(?:gray|grey)/g,'grey').replace(/neighbou?r/g,'neighbour').replace(/normalised/g,'normalized')
    .replace(/[\s./\\_^{}()'’·:：、\[\]－—−–$-]+/g,'');
  const escape = text => String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const format = v => {
    if (v === null) return '无定义';
    if (v === 'Infinity') return '+∞';
    if (v === '-Infinity') return '−∞';
    return v !== 0 && (Math.abs(v)<.0001 || Math.abs(v)>=1e7) ? v.toExponential(3) : v.toFixed(4);
  };
  const shortName = text => text.replace(/[{}]/g,'').split(', ').reverse().join(' ');
  const sourceURL = 'https://github.com/MMIFusion/Metrics/blob/main/docs/assets/metrics-core.js';
  let selected = 'all', topic = '', matches = [], stream, scene = 'entrance';
  let saved = new Set();
  try {
    const previous = JSON.parse(localStorage.getItem(storeKey) || '[]');
    if (Array.isArray(previous)) saved = new Set(previous.filter(id=>items.has(id)));
  } catch { /* 禁用本地存储时，星标只在本页保留。 */ }

  // 所有引用都从同一份已核对书目生成。使用完整作者顺序，避免把同名文献合并。
  const citeKey = (key, p) => {
    const first = p.author.split(' and ')[0].split(',')[0].normalize('NFD').replace(/[^a-zA-Z0-9]/g,'');
    return first+(p.year ?? '')+key.replace(/[^a-zA-Z0-9]/g,'');
  };
  function asBib(key) {
    const p = papers[key];
    const venue = {article:'journal', inproceedings:'booktitle', incollection:'booktitle', techreport:'institution', misc:'howpublished'};
    const fields = {author:p.author, title:'{'+p.title+'}', [venue[p.type]]:p.venue,
      year:p.year, volume:p.volume, number:p.number, pages:p.pages?.replace(/[–—]/g,'--').replace(/(\d)-(?=\d)/g,'$1--'),
      publisher:p.publisher, doi:p.doi, url:p.url};
    const rows = Object.entries(fields).filter(([,v])=>v).map(([k,v])=>{
      let text = String(v);
      if (k!=='url' && k!=='doi') text=text.replace(/[&%#_]/g,c=>'\\'+c).replace(/[“”]/g,'"').replace(/[’‘]/g,"'");
      return '  '+k+' = {'+ text +'}';
    });
    return '@'+p.type+'{'+citeKey(key,p)+',\n'+rows.join(',\n')+'\n}';
  }
  function citation(p, short) {
    const names=p.author.split(' and ').map(shortName);
    const author=short && names.length>4 ? names.slice(0,3).join(', ')+', et al.' : names.join(', ');
    let volume=p.volume || '';
    if (p.number) volume+=volume ? '('+p.number+')' : p.number;
    if (p.pages) volume+=(volume?', ':'')+p.pages.replace(/(\d)-(\d)/g,'$1–$2');
    const venue=[p.venue,volume,p.year].filter(Boolean).join(', ')+'.';
    const link=p.url || 'https://doi.org/'+p.doi;
    const full=author.replace(/\.$/,'')+'. '+p.title.replace(/\.$/,'')+'. '+venue+' '+(p.doi?'https://doi.org/'+p.doi:link);
    return {author,venue,link,full};
  }
  function paperPanel([role,key]) {
    const p=papers[key], {author,venue,link}=citation(p,true);
    return `<article class="paper">
        <div class="role">${escape(role)}${p.year? ' · '+p.year:''}</div>
        <a class="paper-title" href="${escape(link)}" target="_blank" rel="noopener noreferrer">${escape(p.title)} ${symbols.external}</a>
        <p>${escape(author)}</p>
        <p class="venue">${escape(venue)}</p>
        ${p.doi?`<a class="doi" target="_blank" rel="noopener" href="https://doi.org/${escape(p.doi)}">${escape(p.doi)}</a>`:''}
        <div class="paper-actions">
          <button data-cite="${key}">${symbols.copy}复制引用</button>
          <button data-bib="${key}">${symbols.copy}BibTeX</button>
        </div>
      </article>`;
  }
  function exportPapers(entries=matches) {
    const refs = new Set(entries.flatMap(m=>m.refs.map(([,key])=>key)));
    if(!refs.size) return;
    const bib = [...refs].map(asBib).join('\n\n')+'\n';
    const url = URL.createObjectURL(new Blob([bib],{type:'application/x-bibtex;charset=utf-8'}));
    const a = document.createElement('a');
    a.href=url; a.download='MMIF-Metrics-'+refs.size+'.bib';
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    announce('已导出 '+refs.size+' 条去重引文');
  }

  // 代码查看器按行号读取计算台实际使用的脚本。任何输入图像均不会传出浏览器。
  const syntax = /(\/\/.*$|\/\*.*?\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:if|let|for|const|function|return|else|of|while|new|try|catch|continue|break|async|await|in|throw|true|false|null|undefined)\b|\b\d+(?:\.\d+)?(?:e[-+]?\d+)?\b|\b[A-Za-z_$][\w$]*(?=\s*\())/g;
  function highlight(line) {
    return line.split(syntax).map((part,i)=>{
      if(i%2===0)return escape(part);
      const kind = part.startsWith('/')?'comment':/^["']/.test(part)?'str':/^\d/.test(part)?'num':
        /^(if|for|while|catch)$/.test(part) || /^(?:let|const|function|return|else|of|new|try|continue|break|async|await|in|throw|true|false|null|undefined)$/.test(part)?'keyword':'fn';
      return '<span class="token-'+kind+'">'+escape(part)+'</span>';
    }).join('');
  }
  function example(m) {
    const input=m.group==='single'?'F':'A, B, F';
    return [
      "// 在仓库根目录中使用 Node.js 运行",
      "const { measure } = require('./docs/assets/metrics-core.js');",
      m.group==='single'?'// F 为一张 8 位灰度图，按行展开为 Uint8Array。':'// A 为红外、B 为可见光、F 为融合图。三者均为同尺寸 8 位灰度 Uint8Array。',
      'function score('+input+', width, height) {',
      '  const values = measure(['+input+'], width, height);',
      ...(m.alternate?[m.id==='Qabf'?'  // 折返版改用 measure([A, B, F], width, height, undefined, {qabf: "circular"})':'  // 平滑版改用 measure([A, B, F], width, height, undefined, {oce: "smooth"})']:[]),
      "  return values['"+m.id.toLowerCase()+"'];",
      '}'
    ];
  }
  function codeSource() {
    if (!stream) stream = fetch('assets/metrics-core.js?v=cf88cdd54659').then(r=>{
      if (!r.ok) throw Error('code');
      return r.text();
    }).then(s=>s.split(/\r?\n/)).catch(err=>{stream=null;throw err;});
    return stream;
  }
  async function showCode(box,m,usage=false) {
    const pre=box.querySelector('pre');
    const copy=box.querySelector('[data-copy-code]');
    const mode=usage?'use':'core';
    box.dataset.view=mode;
    for (const el of box.querySelectorAll('[data-code]')) el.setAttribute('aria-pressed', String(el.dataset.code===mode));
    const memo = box.querySelector('.code-help');
    memo.textContent=usage?'以本地计算引擎为依赖。width、height 分别为像素宽度与高度。':
      (m.group==='single'?'F 为待评估图。':'A 为红外图，B 为可见光图，F 为融合图。')+' 高亮行对应关键计算，行号对应本站的 metrics-core.js。';
    copy.disabled=true;
    const fragment=[];
    const code=[];
    function line(n,content,active=false) {
      fragment.push(`<span class="code-line${active?' focus':''}" data-line="${n}">${highlight(content)}</span>`);
      code.push(content);
    }
    if (usage) {
      example(m).forEach((x,i)=>line(i+1,x,x.trimStart().startsWith("return values[")));
    } else {
      try {
        const src=await codeSource();
        if (box.dataset.view!==mode) return;
        m.lines.forEach(([a,b],index)=>{
          if(index)line('…','// '+a+'–'+b);
          for(let n=a;n<=b;n++) line(n,src[n-1],m.focus===n);
        });
      } catch {
        if (box.dataset.view!==mode) return;
        pre.textContent='未能加载源码。可查看上方的调用示例或打开完整源码。';
        return;
      }
    }
    const codeNode=pre.querySelector('code') || document.createElement('code');
    codeNode.innerHTML=fragment.join('\n');
    pre.replaceChildren(codeNode);
    copy.disabled=false;
    copy.onclick=()=>copyText(code.join('\n'),usage?'已复制调用示例':'已复制所示源码片段');
    const target=pre.querySelector('.focus');
    pre.scrollTop=target ? Math.max(0,target.offsetTop - pre.clientHeight/2 + target.offsetHeight/2) : 0;
    pre.scrollLeft=0;
  }

  // 图标按指标 ID 固定，切换排序、收藏和计算视图时保持一致。
  function glyph(id) {
    return `<svg class="glyph metric-glyph" aria-hidden="true" viewBox="0 0 20 20"><use href="assets/metric-icons.svg#metric-${id}"/></svg>`;
  }
  const cards = new Map();
  function makeCard(m,i) {
    const row=document.createElement('div');
    row.className='item';
    row.innerHTML=`<details class="metric-card" id="definition-${m.id}" data-id="${m.id}">
      <summary>
        <span class="rank">${String(i+1).padStart(3,'0')}</span>
        ${glyph(m.id)}
        <span class="metric-name"><b>${escape(m.id)}</b><span>${escape(m.name)}</span></span>
        <span class="metric-mode ${m.group}">${m.group==='single'?'单图':'双源融合'}</span>
        <span class="dimension">${escape(m.category)}</span>
        <span class="trend ${m.kind}" title="${escape(m.note)}"><b>${m.direction[0]}</b><span>${escape(m.direction.slice(2)).replace('，','，<wbr>')}</span></span>
        <span class="expand" aria-hidden="true">${symbols.down}</span>
      </summary>
    </details>
    <button type="button" class="save" data-save="${m.id}" aria-pressed="${saved.has(m.id)}" aria-label="收藏 ${m.id}" title="收藏 ${m.id}">${symbols.star}</button>`;
    const el=row.firstElementChild;
    cards.set(m.id,row);
    el.addEventListener('toggle',()=>{
      if (!el.open) return;
      if (!el.querySelector('.details-body')) mount(el,m);
      const summary=el.querySelector('summary');
      // 展开靠近底部的条目时，把标题留在工具栏下方。
      if (document.activeElement===summary && summary.getBoundingClientRect().bottom>innerHeight-138)
        row.scrollIntoView({block:'start'});
    });
    return row;
  }
  function resultLink(m,which) {
    const single=m.group==='single';
    const env=which==='tno'?'farm':'entrance';
    const href='lab.html?'+(single?'mode=single&amp;':'')+'sample='+env+'#result-'+m.id;
    const name=which==='tno'?'农场':'行人';
    return `<a href="${href}" ${isLab?'target="_blank" rel="noopener"':''} title="在计算台查看 TNO · ${name}的 ${m.id} 得分"><span>${name}</span><b>${format(m[which])}</b>${symbols.external}</a>`;
  }
  // 公式先按可用宽度等比缩至可读字号，仍过宽时保留横向滚动和文字提示。
  const equations = new ResizeObserver(entries=>{
    for (const {target:eq,contentRect} of entries) {
      const math=eq.querySelector('math');
      if (!math || !contentRect.width || !math.getBoundingClientRect().width) continue;
      const base=Number.parseFloat(getComputedStyle(math).fontSize);
      const natural=math.getBoundingClientRect().width/base;
      const preferred=Math.min(22,Math.max(18,innerWidth*.015));
      math.style.fontSize=Math.max(15,Math.min(preferred,(contentRect.width-3)/natural))+'px';
      const wide=eq.scrollWidth>eq.clientWidth+2;
      eq.classList.toggle('wide',wide);
      if(wide)eq.tabIndex=0;else eq.removeAttribute('tabindex');
    }
  });
  function alternateExample(m){
    if(!m.alternate)return '';
    const edge=m.id==='Qabf', label=edge?'Qabf-Circular':'OCE-Smooth';
    const url=edge?'qabf=circular':'oce=smooth';
    const links=['entrance','tno'].map(scene=>`<a href="lab.html?sample=${scene==='tno'?'farm':'entrance'}&amp;${url}#result-${m.id}" ${isLab?'target="_blank" rel="noopener"':''}><span>${scene==='tno'?'农场':'行人'}</span><b>${format(m.alternate[scene])}</b>${symbols.external}</a>`).join('');
    return `<div class="example alternate"><span>${label}</span>${links}</div>`;
  }

  function sourceBreakdown(m){
    if(!m.parts)return '';
    const show=n=>n.toFixed(4);
    const formula=part=>{
      const a=show(part.ir), b=show(part.vis);
      if(m.id==='Qabf')return show(part.irWeight)+' × '+a+' + '+show(part.visWeight)+' × '+b;
      if(m.id==='PSNR')return '10 log₁₀(255² / '+show(part.mse)+')';
      if(m.id==='RMSE')return '√'+show(part.mse);
      if(['VIF','MI','SSIM'].includes(m.id))return a+' + '+b;
      return '('+a+' + '+b+') / 2';
    };
    const note=m.id==='Qabf'?'本表为 Tang / CDDFuse 口径，按零填充后各源的 Sobel 梯度总量加权。':
      m.id==='SSIM'?'单尺度 SSIM 取两路之和，MS-SSIM 仍取均值。':
      m.id==='PSNR'||m.id==='RMSE'?'先将两路 MSE 取平均，再从该均方误差计算最终得分。':
      m.id==='VIF'||m.id==='VIFp'?'VIF 取两路之和，VIFp 取两路均值。':'';
    return `<button class="show-sources" aria-expanded="false" aria-controls="parts-${m.id}">两路得分如何汇总 ${symbols.down}</button>
      <div class="source-box" id="parts-${m.id}" hidden>
        <table aria-label="${escape(m.id)} 两路得分">
          <thead><tr><th>示例</th><th>IR 与 F</th><th>VIS 与 F</th><th>汇总</th></tr></thead>
          <tbody>${['entrance','tno'].map(key=>{
            const pair=m.parts[key];
            return `<tr><th>${key==='entrance'?'行人':'农场'}</th><td>${show(pair.ir)}</td><td>${show(pair.vis)}</td><td>${show(m[key])}</td></tr>`;
          }).join('')}</tbody>
        </table>
        ${['entrance','tno'].map(key=>`<p><b>${key==='entrance'?'行人':'农场'}</b><span>${formula(m.parts[key])} ≈ ${show(m[key])}</span></p>`).join('')}
        <small>${note}显示值保留四位小数，汇总使用未舍入的原值。</small>
      </div>`;
  }

  function updateReturn(link, m) {
    if(!isLab)return;
    const active=document.querySelector('#metric-lab').dataset.mode;
    const extra=active==='fusion' && extras.has(m.id);
    link.href='#result-'+(extra?'fused-':'')+m.id;
    const dest=active===m.group||extra?'本次得分':m.group==='single'?'切换到单图':'切换到双源';
    link.innerHTML=symbols.calculator+dest;
  }
  function refreshReturns(){
    for(const link of list.querySelectorAll('.start-one')){
      updateReturn(link,items.get(link.closest('details').dataset.id));
    }
  }
  function mount(el,m) {
    const body=document.createElement('div');
    body.className='details-body';
    const source=sourceURL+'#L'+m.focus;
    const calc = (m.group==='single'?'mode=single&amp;':'')+'sample=custom&amp;resultQuery='+encodeURIComponent(m.id);
    const see=m.group==='single'?'选择单图':'选择三图';
    const extra = m.siteConvention?' · 本站口径':'';
    const official = m.refs.some(([,key]) => citation(papers[key]).link.toLowerCase()===m.source.toLowerCase());
    body.innerHTML=`<div class="brief">
        <div class="overview"><span class="eng" lang="en">${escape(m.english)}</span><p>${escape(m.brief)}</p>
          <p class="value-note"><b>取值解读</b>${escape(m.note)}</p>
        </div>
        <div class="tools">
          <button data-compare="${m.id}" aria-haspopup="dialog" aria-controls="comparison">${symbols.layers}对照</button>
          <button data-link title="复制指标链接" aria-label="复制 ${m.id} 链接">${symbols.link}</button>
          <a href="${isLab?'#result-'+m.id:'lab.html?'+calc}" class="start-one">${symbols.calculator}${isLab?'本次得分':see+'计算'}</a>
        </div>
      </div>
      <div class="explanation">
        <div class="method">
          <div class="panel-title"><h3>${symbols.formula}计算公式</h3><div class="math-actions"><button data-enlarge-eq>${symbols.full}放大</button><button data-tex>${symbols.copy}复制 LaTeX</button></div></div>
          <div class="equation" aria-label="${escape(m.id)} 公式">${m.math}<span>${escape(m.formula)}</span></div>
          <div class="math-hint">↔ 左右滚动查看完整公式</div>
          <p class="definition">${m.group==='single'?'F 为待评估图像。':'A、B 分别为红外图和可见光图，F 为融合图。'}${escape(m.description)}</p>
          <p class="caution"><b>注意${extra}</b>${escape(m.caution)}</p>
          <div class="example"><span>TNO 示例${m.unit==='指数' || m.unit==='系数'?'':' · '+escape(m.unit)}</span>${resultLink(m,'entrance')}${resultLink(m,'tno')}</div>
          ${alternateExample(m)}
          ${sourceBreakdown(m)}
        </div>
        <aside class="bibliography">
          <div class="panel-title"><h3>${symbols.paper}文献与引用</h3></div>
          ${m.refs.map(paperPanel).join('')}
          ${official?'':`<a href="${escape(m.source)}" rel="noopener noreferrer" target="_blank" class="basis">${escape(m.sourceLabel)} ${symbols.external}</a>`}
        </aside>
      </div>
      <section class="code-box">
        <div class="code-bar">
          <h3>${symbols.code}计算代码</h3>
          <div class="code-choice"><button data-code="core" aria-pressed="true">核心实现</button><button data-code="use" aria-pressed="false">调用示例</button></div>
          <span class="js-label">JavaScript</span>
          <a target="_blank" rel="noopener" href="${source}">完整源码 ${symbols.external}</a>
          <button data-copy-code>${symbols.copy}复制</button>
        </div>
        <pre tabindex="0" aria-label="${escape(m.id)} 计算代码"><code></code></pre>
        <p class="code-help"></p>
      </section>`;
    el.append(body);
    updateReturn(body.querySelector('.start-one'),m);
    const eq=body.querySelector('.equation');
    equations.observe(eq);
    body.querySelector('[data-enlarge-eq]').onclick=()=>openFormula(m);
    body.querySelector('[data-tex]').onclick=()=>copyText(m.tex,'已复制 LaTeX 公式');
    body.querySelector('[data-link]').onclick=()=>{
      const url = new URL('./#'+el.id,location.href);
      copyText(url.href,'已复制 '+m.id+' 的链接');
    };
    const codeBox=body.querySelector('.code-box');
    for (const button of body.querySelectorAll('[data-code]')) button.onclick=()=>showCode(codeBox,m,button.dataset.code==='use');
    showCode(codeBox,m);
  }

  // 优先匹配完整简称。空格分隔一组简称，完整英文名和带上下标的写法保留为一个词。
  const exact = new Map(metricIndex.map(m=>[clean(m.id),m.id]));
  const exactNames = new Map(metricIndex.map(m=>[clean(m.name),m.id]));
  const paperTerms=new Map(Object.entries(papers).map(([key,p])=>[
    key,[p.title,p.author,...p.author.split(' and ').map(shortName),p.doi||''].map(clean)
  ]));
  const aliases = new Map();
  const terms = new Map();
  for (const m of metricIndex) {
    const names=[m.id,m.name,m.english,...m.aliases].map(clean);
    const topics=[m.category,m.subcategory].map(clean);
    for (const term of names.slice(1)) {
      if (!term) continue;
      if(!aliases.has(term)) aliases.set(term,new Set());
      aliases.get(term).add(m.id);
    }
    const details=[clean(m.brief),clean(m.method),clean(m.direction.slice(2)),...m.refs.flatMap(([,k])=>paperTerms.get(k))];
    terms.set(m.id,{names,topics,details});
  }
  function tokens(value) {
    return value.split(/[,，;；、\n|+]+/).flatMap(part=>{
      const single=clean(part);
      if(!single)return [];
      if(exact.has(single)||aliases.has(single))return [single];
      const words=part.trim().split(/\s+/).map(clean);
      return words.length>1 && words.every(w=>exact.has(w)||aliases.has(w)) ? words : [single];
    });
  }
  function termMatch(term,id){
    if(exact.has(term)) return exact.get(term)===id;
    if(exactNames.has(term)) return exactNames.get(term)===id;
    const keys=terms.get(id);
    if(aliases.has(term)&&!/[\u3400-\u9fff]/.test(term)) return aliases.get(term).has(id);
    if(keys.names.some(name=>name.includes(term)) || keys.topics.some(name=>name.includes(term))) return true;
    return (term.length>=4||/[\u3400-\u9fff]/.test(term)) && keys.details.some(name=>name.includes(term));
  }
  function matcher(value) {
    const words=tokens(value);
    return id=>!words.length || words.some(q=>termMatch(q,id));
  }
  function ranked(value) {
    const term=clean(value);
    return m => {
      if (exact.get(term)===m.id) return 0;
      const key=terms.get(m.id);
      if (key.names.includes(term)) return 1;
      if (key.names.some(n=>n.startsWith(term))) return 2;
      if (key.names.some(n=>n.includes(term))) return 3;
      if (key.topics.some(n=>n.includes(term))) return 4;
      return 5;
    };
  }
  function searchResults(value) {
    const match=matcher(value);
    const found=metricIndex.filter(m=>match(m.id));
    if(value && tokens(value).length===1) {
      const priority=ranked(value);
      found.sort((a,b)=>priority(a)-priority(b));
    }
    return found;
  }

  function inGroup(m) {
    if (selected==='all') return true;
    if (selected==='combined') return extras.has(m.id) || m.group==='fusion';
    return selected==='saved' ? saved.has(m.id) : m.group===selected;
  }
  const cardsFragment=document.createDocumentFragment();
  metricIndex.forEach((m,i)=>cardsFragment.append(makeCard(m,i)));
  list.append(cardsFragment);
  function updateCategories(value='') {
    const active=new Set(metricIndex.filter(inGroup).map(m=>m.category));
    select.replaceChildren(new Option('全部维度',''),...groups.filter(g=>active.has(g)).map(g=>new Option(g,g)));
    if(active.has(value))select.value=value;
  }
  const detailFilter=$id('topic');
  function updateTopics() {
    const scope=metricIndex.filter(m=>inGroup(m)&&(!select.value||select.value===m.category));
    const topics=new Map();
    for (const m of scope)topics.set(m.subcategory,(topics.get(m.subcategory)||0)+1);
    const visible=Boolean(topic || (select.value && topics.size>1));
    $id('detail-filter').hidden=!visible;
    if (!visible) return;
    if (!topics.has(topic))topic='';
    const signature=[...topics].join('|');
    if (detailFilter.dataset.topics!==signature) {
      detailFilter.replaceChildren(new Option('细分用途',''),
          ...[...topics].map(([name,count])=>new Option(name+' · '+count,name)));
      detailFilter.dataset.topics=signature;
    }
    detailFilter.value=topic;
  }
  const collator = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  function render() {
    updateTopics();
    for(const button of tabs) button.setAttribute('aria-pressed',String(button.dataset.mode===selected));
    $id('saved-count').textContent=saved.size;
    const value=search.value.trim();
    const candidates=searchResults(value);
    matches=candidates.filter(m=>inGroup(m)&&(!select.value||m.category===select.value)&&(!topic||m.subcategory===topic));
    if (order.value==='alpha') matches.sort((a,b)=>collator.compare(a.id,b.id));
    else if(order.value==='class') matches.sort((a,b)=>groups.indexOf(a.category)-groups.indexOf(b.category));

    const visible=new Set(matches.map(m=>m.id));
    for(const [id,row] of cards) row.hidden=!visible.has(id);
    let cursor=list.firstElementChild;
    for (const [i,m] of matches.entries()){
      const row=cards.get(m.id);
      if(cursor!==row)list.insertBefore(row,cursor);
      cursor=row.nextElementSibling;
      const n=String(i+1).padStart(3,'0');
      const rank=row.querySelector('.rank');
      if(rank.textContent!==n)rank.textContent=n;
    }
    const nothing=!matches.length;
    const noSaved=selected==='saved'&&!saved.size;
    const note=$id('filter-note');
    note.hidden=!(value||topic||select.value||selected==='combined'||selected==='saved');
    $id('share-subset').hidden=nothing;
    $id('result-total').textContent=[selected==='combined'?'融合与附加统计':'',matches.length+' 项'].filter(Boolean).join(' · ');
    $id('empty').hidden=!nothing;
    $id('empty').querySelector('h3').textContent=noSaved?'还没有收藏指标':'没有找到匹配的指标';
    $id('empty').querySelector('p').textContent=noSaved?'点击指标右侧的星标，即可集中查看并导出文献。':'更换关键词，或清除当前筛选。';
    $id('export').disabled=nothing;
    $id('more-files').disabled=nothing;
    $id('export').title='导出这 '+matches.length+' 项指标的去重 BibTeX 文献';
    $id('list-status').textContent='共 '+matches.length+' 项指标';
    list.hidden=nothing;
    sizeBar();
  }
  function sizeBar(){
    const y=library.querySelector('.shelf').offsetHeight+document.querySelector('.mast').offsetHeight+9;
    library.style.setProperty('--pinned',y+'px');
  }
  new ResizeObserver(sizeBar).observe(library.querySelector('.shelf'));
  function setFilters(mode='all', category='', detail='', text='', sort='common'){
    selected=['all','single','fusion','saved','combined'].includes(mode) ? mode : 'all';
    topic=metricIndex.some(m=>inGroup(m)&&m.subcategory===detail)?detail:'';
    search.value=text||'';
    order.value=['common','alpha','class'].includes(sort)?sort:'common';
    updateCategories(category);
    render();
  }
  function paramsURL(state) {
    const url = new URL(location.href);
    for (const [key,value] of Object.entries(state)) {
      if(value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    return url;
  }
  function guideURL(mode,category,detail,value) {
    const url=paramsURL({formulaMode:mode==='all'?'':mode,formulaCategory:category,formulaTopic:detail,formula:value.trim(),sort:''});
    url.hash=library.id;
    return url;
  }
  function readFilters() {
    const q=new URLSearchParams(location.search);
    setFilters(q.get('formulaMode'),q.get('formulaCategory'),q.get('formulaTopic'),q.get('formula'),q.get('sort'));
  }
  function writeFilters(){
    const url=guideURL(selected,select.value,topic,search.value);
    if(order.value!=='common')url.searchParams.set('sort',order.value);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  function applyFilters() {
    render();
    writeFilters();
    library.scrollIntoView({block:'start'});
  }
  function clear() {
    setFilters();writeFilters();library.scrollIntoView({block:'start'});
  }
  tabs.forEach(button=>button.addEventListener('click',()=>{
    topic='';
    selected=button.dataset.mode;
    updateCategories();
    applyFilters();
  }));
  search.addEventListener('input',event=>{if(!event.isComposing) applyFilters()});
  search.addEventListener('compositionend',applyFilters);
  select.addEventListener('change',()=>{topic='';applyFilters()});
  order.addEventListener('change',applyFilters);
  detailFilter.addEventListener('change',()=>{topic=detailFilter.value;applyFilters()});
  $id('share-subset').onclick=()=>{
    const url=new URL('index.html',location.href);
    url.searchParams.set('formula',matches.map(m=>m.id).join(','));
    if(order.value!=='common')url.searchParams.set('sort',order.value);
    url.hash='catalog';
    copyText(url.href,'已复制 '+matches.length+' 项指标的分享链接');
  };
  search.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||!matches.length)return;
    event.preventDefault();
    const first=cards.get(matches[0].id);
    const item=first.querySelector('details');
    item.open=true;
    item.querySelector('summary').focus({preventScroll:true});
    first.scrollIntoView({block:'start'});
  });
  $id('export').addEventListener('click',()=>exportPapers());
  $id('clear').onclick=$id('show-all').onclick=clear;
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing ||
        e.target.matches('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
    e.preventDefault();
    library.scrollIntoView({block:'start'});
    search.focus({preventScroll:true});
    search.select();
  });
  function toggleSaved(button){
    const id=button.dataset.save;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    const marked=saved.has(id);
    button.setAttribute('aria-pressed',String(marked));
    button.title=(marked?'取消收藏 ':'收藏 ')+id;
    let persisted=true;
    try{localStorage.setItem(storeKey,JSON.stringify([...saved]))}catch{persisted=false}
    $id('saved-count').textContent=saved.size;
    if(selected==='saved'){
      updateCategories(select.value);
      render();
    }
    document.dispatchEvent(new Event('metrics:saved'));
    announce((marked?'已收藏 ':'已取消收藏 ')+id+(persisted?'':' · 本次浏览有效'));
  }
  window.addEventListener('storage',event=>{
    if (event.key!==storeKey && event.key!==null)return;
    try {
      saved=new Set((JSON.parse(event.newValue || '[]')).filter(id=>items.has(id)));
      for (const button of list.querySelectorAll('[data-save]')) {
        button.setAttribute('aria-pressed',String(saved.has(button.dataset.save)));
      }
      updateCategories(select.value);
      render();
      document.dispatchEvent(new Event("metrics:saved"));
    } catch { /* 忽略不是本页写入的值。 */ }
  });
  list.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if(!button)return;
    if(button.classList.contains('show-sources')){
      const box=$id(button.getAttribute('aria-controls'));
      box.hidden=!box.hidden;
      button.setAttribute('aria-expanded',String(!box.hidden));
      return;
    }
    const {save,cite,bib}=button.dataset;
    if(save) toggleSaved(button);
    if(cite) copyText(citation(papers[cite],false).full,'已复制参考文献');
    if(bib) copyText(asBib(bib),'已复制 BibTeX');
  });
  function reveal(hash) {
    if(!hash.startsWith('#definition-'))return;
    const id=hash.slice('#definition-'.length);
    const row=cards.get(id);
    if(!row)return;
    if(row.hidden){setFilters(); const url=guideURL('all','','','');url.hash=hash;history.replaceState(history.state,'',url)}
    const details=row.querySelector('details');
    details.open=true;
    if(!details.querySelector('.details-body'))mount(details,items.get(id));
    requestAnimationFrame(()=>row.scrollIntoView({block:'start'}));
  }
  readFilters();
  $id('static-help').hidden=true;
  window.addEventListener('popstate',readFilters);
  addEventListener('hashchange',()=>reveal(location.hash));
  document.addEventListener('click',event=>{
    const target=event.target.closest('a[href]');
    if(target && !target.target && target.hash.startsWith('#definition-') && target.href===location.href)reveal(target.hash);
  });
  if(location.hash.startsWith('#definition-'))reveal(location.hash);

  // 对比图与计算台使用完全相同的图片，不缩放计算输入。
  if (!isLab) {
    const compare=$id('compare'), handles=[...compare.querySelectorAll('[role=slider]')], limits=[31,66];
    function split(index,percent) {
      if (!compare.clientWidth) return;
      const gap=Math.ceil(100*44/compare.clientWidth);
      const min=index===0?0:limits[0]+gap;
      const max=index===0?limits[1]-gap:100;
      limits[index]=Math.max(min,Math.min(max,Math.round(percent)));
      compare.style.setProperty(index?'--right':'--left',limits[index]+'%');
      handles[index].setAttribute('aria-valuenow',limits[index]);
      handles[0].setAttribute('aria-valuemax',limits[1]-gap);
      handles[1].setAttribute('aria-valuemin',limits[0]+gap);
      const bounds=[0,...limits,100];
      compare.querySelectorAll('.labels span').forEach((span,i)=>{
        span.hidden=(bounds[i+1]-bounds[i])*compare.clientWidth/100<(compare.clientWidth<485?56:90);
      });
    }
    new ResizeObserver(()=>{split(0,limits[0]);split(1,limits[1])}).observe(compare);
    handles.forEach((handle,i)=>{
      handle.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        handle.setPointerCapture(e.pointerId);
        compare.classList.add('used');
      });
      handle.addEventListener('pointermove',e=>{
        if(!handle.hasPointerCapture(e.pointerId))return;
        const bounds=compare.getBoundingClientRect();
        split(i,(e.clientX-bounds.left)/bounds.width*100);
      });
      handle.addEventListener('keydown',e=>{
        const step=e.shiftKey?10:2;
        const value={ArrowLeft:limits[i]-step,ArrowDown:limits[i]-step,ArrowRight:limits[i]+step,ArrowUp:limits[i]+step,Home:0,End:100}[e.key];
        if(value===undefined)return;
        e.preventDefault();
        compare.classList.add('used');
        split(i,value);
      });
    });
    function updateScene(){
      const farm=scene==='tno';
      const query='lab.html?sample='+(farm?'farm':'entrance');
      $id('scene-label').textContent='TNO · '+(farm?'472 × 371':'620 × 450');
      $id('view-values').href=query+'#metric-results';
      $id('sample-scores').innerHTML=['MI','Qabf','VIF','SSIM'].map(id=>
        `<a href="${query}#result-${id}"><span>${id}</span><b>${format(items.get(id)[scene])}</b></a>`).join('');
    }
    updateScene();
    const buttons=compare.parentNode.querySelectorAll('[data-sample]');
    buttons.forEach(button=>button.addEventListener('click',()=>{
      scene=button.dataset.sample;
      for(const img of compare.querySelectorAll('img'))img.src='assets/metric-samples/'+scene+'-'+img.dataset.image+'.png';
      buttons.forEach(other=>other.setAttribute('aria-pressed',String(button===other)));
      updateScene();
    }));
  }
  return {refreshReturns, citeKey, sourceURL, matcher, guideURL, setFilters, readFilters, reveal, items, escape, format, searchResults,
    glyph, citation, asBib, exportPapers, savedIds:()=>[...saved], visibleIds:()=>matches.map(m=>m.id)};

})();
