'use strict';
(() => {
  const {escape,items,citation,sourceURL,citeKey,visibleIds,exportPapers}=Metrics;
  const endpoint='https://mmifusion.github.io/Metrics/';
  const download=$id('resource-export');
  // 离线导出只使用公开目录，保持当前排序。文献按首次出现顺序编号。
  function book(entries) {
    const refs=[...new Set(entries.flatMap(m=>m.refs.map(([_,key])=>key)))];
    const bibliography=refs.map(key=>({...citation(papers[key]),key,id:citeKey(key,papers[key]),
      title:papers[key].title,doi:papers[key].doi}));
    const index=new Map(refs.map((key,i)=>[key,i+1]));
    const stats=[entries.length+' 项指标',entries.filter(m=>m.group==='single').length+' 项单图',
      entries.filter(m=>m.group==='fusion').length+' 项双源融合',refs.length+' 条来源'].join(' · ');
    return {entries,stats,index,bibliography};
  }
  const current=()=>book(visibleIds().map(id=>items.get(id)));
  const lead='F 表示待评估图或融合图，A、B 分别表示红外与可见光输入。网页按浏览器解码后的 8 位灰度计算。比较不同实现时，请同时核对边界、窗口、单位和双源汇总方式。';
  const quality='SSIM 取两路之和，Qabf 默认采用 Tang / CDDFuse 口径。比较同一组输入时，↑ 和 ↓ 标出优选方向，◎ 标出参考值。↗ 和 ↘ 说明分数变化代表的图像特征，± 说明正负值的含义。';
  const method=m=>(m.group==='single'?'单图':'双源融合')+' · '+m.category+' · '+m.unit+' · '+m.direction;
  function markdown(data) {
    const lines=['# MMIF Metrics · 图像融合评估指标库','','**'+data.stats+'**','',lead,'',quality,''];
    for(const m of data.entries){
      lines.push('## '+m.id+' · '+m.name,'',m.english+'　｜　'+method(m),'',m.brief,'','$$',m.tex,'$$','',
        m.description,'','**取值解读**　'+m.note,'','**计算约定**　'+m.method,'','**注意**　'+m.caution,'',
        m.refs.map(([label,key])=>label+' ['+data.index.get(key)+']').join(' · '),'',
        '[指标页](<'+endpoint+'#definition-'+m.id+'>) · [计算实现](<'+sourceURL+'#L'+m.focus+'>) · [定义依据](<'+m.source+'>)','');
    }
    lines.push('## 参考文献与技术资料','');
    data.bibliography.forEach((p,i)=>lines.push('['+(i+1)+'] '+p.full,''));
    return lines.join('\n');
  }

  // 独立文档采用原生 MathML，不依赖网络脚本或第三方字体。
  const sheet=`
  :root{color-scheme:light;--paper:#fbfcff;--ink:#192e50;--blue:#1f5ebe;--soft:#546984;--line:#dce5f1}
  *{box-sizing:border-box}body{background:var(--paper);max-width:860px;margin:auto;padding:34px 24px 64px;color:var(--ink);font:16px/1.78 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
  h1,h2,h3,p{margin:0}
  a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}
  .line,.tools{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .line{border-bottom:2px solid #274987;padding-bottom:13px}
  .brand{font:700 21px/1.3 ui-monospace,monospace;letter-spacing:-.06em}
  .brand:before{content:"";display:inline-block;width:8px;height:10px;background:#fa814d;box-shadow:10px 0 #75cad8,20px 0 #4876d4;margin-right:30px}
  .stats{font-weight:600;color:#385d92;margin:6px 0 12px}h1{font-size:33px;letter-spacing:-.03em;margin-top:20px}
  .note{color:var(--soft);font-size:14px;margin:3px 0}
  nav{font-size:14px;margin:21px 0 25px}
  .shortcuts,.sections h3,summary{display:flex;align-items:center}
  .shortcuts{gap:6px;flex-wrap:wrap;margin-bottom:12px}
  .shortcuts a,.directory a b{font:600 13px/1.5 ui-monospace,monospace}
  .shortcuts a{padding:4px 8px;background:#edf4ff;border:1px solid var(--line);border-radius:5px}
  .shortcuts a:last-child{font-family:inherit;margin-left:auto;background:transparent;border-color:transparent}
  .sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,222px),1fr));gap:14px;align-items:start}
  .sections section{border:1px solid var(--line);border-radius:8px;overflow:hidden;--accent:#3562be}
  .sections .single{--accent:#168578}.sections .textures{--accent:#8555c4}
  .sections h3,summary{padding:9px 12px;gap:8px;border-bottom:1px solid var(--line)}
  .sections h3{font-size:15px;background:#f2f6fd}
  .sections h3::before{content:"";width:8px;height:8px;background:var(--accent);box-shadow:0 2px var(--ink)}
  .sections small{margin-left:auto;color:var(--soft);font:600 12px/1.4 ui-monospace,monospace}
  summary{cursor:pointer;border:0;padding-block:8px;list-style:none}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"+";color:var(--accent);font:600 17px/1 ui-monospace,monospace}
  details[open] summary::after{content:"−"}
  details+details{border-top:1px solid var(--line)}
  .directory{padding:0 9px 10px}
  .directory a{display:block;padding:5px 6px;font-size:13px;color:var(--ink);line-height:1.55;overflow-wrap:anywhere}
  .directory a b{color:var(--blue);margin-right:6px}
  .directory a:hover,summary:hover{background:#f2f6fd}
  :focus-visible{outline:2px solid var(--blue);outline-offset:-2px}
  .reading{padding:9px 13px;margin:10px 0;border-left:3px solid #5e93de;background:#f2f7ff;font-size:15px}
  .reading b{margin-right:8px;color:var(--blue);white-space:nowrap}
  article{border-top:1px solid var(--line);padding:23px 0;scroll-margin-top:12px;overflow-wrap:anywhere}
  article:target{border-color:var(--blue)}
  h2{font-size:22px;line-height:1.45}h2 span{display:inline-block;color:var(--blue);font:600 13px ui-monospace,monospace;margin-right:9px}
  article p{margin-top:6px}.english{font-weight:560;color:var(--soft);font-size:14px}
  .math{display:flex;text-align:center;align-items:center;min-height:85px;border-radius:7px;padding:16px 10px;margin:15px 0;background:#f3f7fd;border:1px solid #e3ebf6;overflow:auto;font-size:18px}
  math{display:none}
  @supports(math-style:normal){math{display:block;font-family:math,"Cambria Math","STIX Two Math",serif;width:max-content;min-width:max-content;line-height:1.1;margin:auto}math+span{display:none}}
  .rule{color:#38557c}.tools{justify-content:flex-start;font-size:14px;margin-top:12px;gap:6px 18px}
  .tools .back{margin-left:auto}.biblio{font-size:15px;overflow-wrap:anywhere}.biblio h2{padding:16px 0 8px;border-top:2px solid var(--ink)}
  .biblio p{padding:8px 0;border-top:1px solid #e2e8f4}.biblio p:target{background:#f1f7ff}
  .biblio span{font-weight:600;color:var(--blue)}
  footer{border-top:1px solid var(--line);margin-top:30px;padding-top:16px;text-align:center;font-size:14px}
  @media(max-width:590px){body{padding:20px 17px;font-size:15px}h1{font-size:25px}h2{font-size:19px}.math{font-size:16px;padding-inline:12px}.stats,.tools,.line{font-size:13px}}
  .sections summary code{font:600 12px ui-monospace,monospace;color:var(--soft)}
  @media screen and (max-width:590px) {
   article h2{text-wrap:balance}
   .english{word-break:keep-all;overflow-wrap:anywhere}
   .shortcuts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
   .shortcuts a{padding:5px 1px;text-align:center;overflow-wrap:anywhere}
   .shortcuts a:last-child{margin-left:0;padding-inline:0;font-size:12px}
   .shortcuts a:last-child span{display:none}
   .sections{grid-template-columns:1fr;gap:10px}
   .sections h3,summary{padding:9px 12px}
  }
  @media screen {
   :root[data-theme=night]{color-scheme:dark;--paper:#0b1425;--ink:#e8effd;--blue:#9ac4ff;--soft:#adc0db;--line:#304564}
   [data-theme=night] :is(.rule,.stats){color:var(--soft)}
   [data-theme=night] :is(.sections h3,.directory a:hover,summary:hover,.shortcuts a:not(:last-child),.math,.reading,.biblio p:target){background:#152643}
   [data-theme=night] .sections section{--accent:#9bc3ff}
   [data-theme=night] .sections .single{--accent:#6edbca}
   [data-theme=night] .sections .textures{--accent:#ccb4ff}
   [data-theme=night] :is(.math,.biblio p,.line){border-color:var(--line)}
   [data-theme=night] .reading{border-color:#8fb9fa}
  }
  @page{size:A4;margin:15mm 16mm 16mm;@bottom-center{content:counter(page);color:#456080;font-size:9pt}}
  @media print{body{background:white;margin:0 auto;max-width:none;padding:0;color:#182743;font-size:10pt;line-height:1.55}.brand{font-size:14pt}h1{font-size:17pt;margin-top:10pt}h2{font-size:13pt}.stats{margin:2pt 0;font-size:10pt}
   .note,.english,.tools,.biblio{font-size:9pt}.line{padding-bottom:6pt}header{margin-bottom:8pt}
   .reading{padding:0;margin:3pt 0;border:0;background:none;font-size:10pt}.reading b{color:#21375b}
   nav,.back,footer,.line>a{display:none}article{break-inside:avoid;padding:9pt 0}article p{margin-top:3pt}
   .math{min-height:30pt;padding:8pt;margin:6pt 0;border:1px solid var(--line);background:none;overflow:visible;font-size:12pt}
   .tools{margin-top:6pt}.biblio h2{break-after:avoid}.biblio p{break-inside:avoid;padding:5pt 0}
   .biblio{margin-top:9pt}.biblio p:target{background:none}a{color:#23467d}
  }`;
  // 整本与筛选导出共享索引。原生折叠项可在离线环境下使用。
  function directory(entries) {
    const families={GLCM:'灰度共生矩阵', GLRLM:'灰度游程', GLSZM:'连通区大小', GLDZM:'连通区边距', NGLDM:'灰度依赖', NGTDM:'邻域灰度差'};
    const columns=[
      {kind:'fusion',title:'双源融合',sections:new Map()},
      {kind:'single',title:'单图 · 基础统计',sections:new Map()},
      {kind:'textures',title:'单图 · 纹理矩阵',sections:new Map()}
    ];
    for (const m of entries) {
      const family=families[m.id.split('-')[0]];
      const {sections}=columns[m.group==='fusion'?0:family?2:1];
      const label=family ? m.id.split('-')[0] : m.category;
      if (!sections.has(label)) sections.set(label,[]);
      sections.get(label).push(m);
    }
    const panels=columns.filter(c=>c.sections.size).map(({kind,title,sections})=>{
      const count=[...sections.values()].reduce((n,rows)=>n+rows.length,0);
      const categories=[...sections].map(([label,rows])=>{
        const links=rows.map(m=>`<a href="#definition-${m.id}"><b>${m.id}</b>${escape(m.name)}</a>`).join('');
        const heading=kind==='textures' ? `<code>${label}</code>${families[label]}` : escape(label);
        return `<details${entries.length<=12?' open':''}><summary>${heading}<small>${rows.length}</small></summary><div class="directory">${links}</div></details>`;
      }).join('\n');
      return `<section class="${kind}"><h3>${title}<small>${count} 项</small></h3>${categories}</section>`;
    });
    const shortcuts=entries.slice(0,9).map(m=>`<a href="#definition-${m.id}" title="${escape(m.name)}">${m.id}</a>`).join('');
    return `<nav aria-label="指标索引">
      <div class="shortcuts">${shortcuts}<a href="#sources">参考文献<span> ↓</span></a></div>
      <div class="sections">${panels.join('')}</div>
    </nav>`;
  }
  function handbook(data) {
    // 离线文件保留导出时的外观，无需脚本或网络。
    const theme=document.documentElement.dataset.theme==='night'?'night':'day';
    const title='MMIF Metrics · 图像融合评估指标库';
    const entries=data.entries.map((m,i)=>{
      const refs=m.refs.map(([label,key])=>`<a href="#ref-${key}">${escape(label)} [${data.index.get(key)}]</a>`).join('');
      return `<article id="definition-${m.id}">
        <h2><span>${String(i+1).padStart(3,'0')}</span>${m.id} · ${escape(m.name)}</h2>
        <p class="english">${escape(m.english)}　｜　${escape(method(m))}</p>
        <p><b>${escape(m.brief)}</b></p>
        <p class="reading"><b>取值解读</b>${escape(m.note)}</p>
        <div class="math">${m.math}<span>${escape(m.formula)}</span></div>
        <p>${escape(m.description)}</p>
        <p class="rule"><b>计算约定　</b>${escape(m.method)}</p>
        <p class="note"><b>注意　</b>${escape(m.caution)}</p>
        <div class="tools">${refs}
          <a href="${escape(m.source)}">定义依据 ↗</a>
          <a href="${sourceURL}#L${m.focus}">实现 L${m.focus} ↗</a>
          <a href="${endpoint}#definition-${m.id}">指标页 ↗</a>
          <a class="back" href="#index">返回目录 ↑</a>
        </div>
      </article>`;
    }).join('\n');
    const papers=data.bibliography.map((p,i)=>`<p id="ref-${p.key}"><span>[${i+1}]</span> ${escape(p.author.replace(/\.$/,''))}. <a href="${escape(p.link)}">${escape(p.title)}</a>. <em>${escape(p.venue)}</em> ${p.doi?'DOI '+escape(p.doi):''}</p>`).join('\n');
    return `<!doctype html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="MMIF Metrics 单图质量与双源融合评估指标手册，按项查阅公式、计算方法与引文。">
<title>${title} · ${data.entries.length} 项指标手册</title>
<style>${sheet}</style>
</head>
<body>
<header id="index">
 <div class="line"><div class="brand">MMIF Metrics</div><a href="${endpoint}">在线指标库 ↗</a></div>
 <h1>图像融合评估指标手册</h1>
 <p class="stats">${data.stats}</p>
 <p class="note">${lead}</p><p class="note">${quality}</p>
</header>
${directory(data.entries)}
<main>${entries}
<section class="biblio" id="sources"><h2>参考文献与技术资料</h2>${papers}</section>
</main>
<footer><a href="#index">返回目录 ↑</a>　·　公众号「多模态信息融合」</footer>
</body>
</html>`;
  }
  function write(data,format) {
    const html=format==='html';
    const body=html?handbook(data):markdown(data);
    const blob=new Blob([body],{type:html?'text/html;charset=utf-8':'text/markdown;charset=utf-8'});
    const a=document.createElement('a');
    const url=URL.createObjectURL(blob);
    a.href=url;a.download='MMIF-Metrics-'+data.entries.length+'.'+format;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    announce('已导出 '+data.entries.length+' 项指标'+(html?'手册':'笔记'));
  }
  $id('more-files').addEventListener('click',()=>{
    const data=current();
    $id('export-scope').textContent=data.stats;
    $id('bundle-bib').onclick=()=>exportPapers(data.entries);
    $id('bundle-html').onclick=()=>write(data,'html');
    $id('bundle-md').onclick=()=>write(data,'md');
    $id('bundle-keys').onclick=()=>copyText('\\cite{'+data.bibliography.map(p=>p.id).join(', ')+'}','已复制 '+data.bibliography.length+' 个引用键');
  });
})();
