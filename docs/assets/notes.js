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
  const quality='取值方向只说明对应的评估维度。相同的缩写可能指向不同实现，应用文献和技术文档仅用于说明实际计算方式。';
  const method=m=>(m.group==='single'?'单图':'双源融合')+' · '+m.category+' · '+m.unit+' · '+m.direction;
  function markdown(data) {
    const lines=['# MMIF Metrics · 图像融合评估指标库','','**'+data.stats+'**','',lead,'',quality,''];
    for(const m of data.entries){
      lines.push('## '+m.id+' · '+m.name,'',m.english+'　｜　'+method(m),'',m.brief,'','$$',m.tex,'$$','',
        m.description,'','**计算约定**　'+m.method,'','**解读**　'+m.caution,'',
        m.refs.map(([label,key])=>label+' ['+data.index.get(key)+']').join(' · '),'',
        '[指标页](<'+endpoint+'#definition-'+m.id+'>) · [计算实现](<'+sourceURL+'#L'+m.focus+'>) · [定义依据](<'+m.source+'>)','');
    }
    lines.push('## 参考文献与技术资料','');
    data.bibliography.forEach((p,i)=>lines.push('['+(i+1)+'] '+p.full,''));
    return lines.join('\n');
  }

  // 独立文档采用原生 MathML，不依赖网络脚本或第三方字体。
  const sheet=`
  :root{color-scheme:light;--ink:#21375b;--blue:#255db1;--soft:#536983;--line:#d4dfec}
  *{box-sizing:border-box}body{max-width:860px;margin:auto;padding:34px 24px 64px;color:var(--ink);font:16px/1.78 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
  h1,h2,h3,p{margin:0}
  a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}
  .line,.tools{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .line{border-bottom:2px solid #274987;padding-bottom:13px}
  .brand{font:700 21px/1.3 ui-monospace,monospace;letter-spacing:-.06em}
  .brand:before{content:"";display:inline-block;width:8px;height:10px;background:#fa814d;box-shadow:10px 0 #75cad8,20px 0 #4876d4;margin-right:30px}
  .stats{font-weight:600;color:#385d92;margin:6px 0 12px}h1{font-size:33px;letter-spacing:-.03em;margin-top:20px}
  .note{color:var(--soft);font-size:14px;margin:3px 0}
  nav{display:flex;gap:6px;flex-wrap:wrap;margin:24px 0}
  nav a{font:600 13px/1.5 ui-monospace,monospace;background:#eef4ff;border:1px solid #dce5f6;padding:4px 8px;border-radius:5px}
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
  @page{size:A4;margin:15mm 16mm 16mm;@bottom-center{content:counter(page);color:#456080;font-size:9pt}}
  @media print{body{margin:0 auto;max-width:none;padding:0;color:#182743;font-size:10pt;line-height:1.55}.brand{font-size:14pt}h1{font-size:17pt;margin-top:10pt}h2{font-size:13pt}.stats{margin:2pt 0;font-size:10pt}
   .note,.english,.tools,.biblio{font-size:9pt}.line{padding-bottom:6pt}header{margin-bottom:8pt}
   nav,.back,footer,.line>a{display:none}article{break-inside:avoid;padding:9pt 0}article p{margin-top:3pt}
   .math{min-height:30pt;padding:8pt;margin:6pt 0;border:1px solid var(--line);background:none;overflow:visible;font-size:12pt}
   .tools{margin-top:6pt}.biblio h2{break-after:avoid}.biblio p{break-inside:avoid;padding:5pt 0}
   .biblio{margin-top:9pt}.biblio p:target{background:none}a{color:#23467d}
  }`;
  function handbook(data) {
    const title='MMIF Metrics · 图像融合评估指标库';
    const entries=data.entries.map((m,i)=>{
      const refs=m.refs.map(([label,key])=>`<a href="#ref-${key}">${escape(label)} [${data.index.get(key)}]</a>`).join('');
      return `<article id="definition-${m.id}">
        <h2><span>${String(i+1).padStart(3,'0')}</span>${m.id} · ${escape(m.name)}</h2>
        <p class="english">${escape(m.english)}　｜　${escape(method(m))}</p>
        <p><b>${escape(m.brief)}</b></p>
        <div class="math">${m.math}<span>${escape(m.formula)}</span></div>
        <p>${escape(m.description)}</p>
        <p class="rule"><b>计算约定　</b>${escape(m.method)}</p>
        <p class="note"><b>解读　</b>${escape(m.caution)}</p>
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
<html lang="zh-CN">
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
<nav aria-label="指标索引">${data.entries.map(m=>`<a href="#definition-${m.id}" title="${escape(m.name)}">${m.id}</a>`).join('')}<a href="#sources">参考文献 ↓</a></nav>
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
