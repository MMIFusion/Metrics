(() => {
  'use strict';
  const realSamples={farm:{name:'TNO · 农场',prefix:'tno'},entrance:{name:'TNO · 行人',prefix:'entrance'}};
  const methods={supplied:'提供的融合图',mean:'逐像素均值',max:'逐像素最大值'};
  const checker=(x,y,size)=>255*((Math.floor(x/size)+Math.floor(y/size))%2);
  const syntheticSamples={
    gradient:{name:'渐变',ir:x=>x,vis:(_x,y)=>Math.round(255*y/191)},
    checker:{name:'棋盘',ir:(x,y)=>checker(x,y,16),vis:(x,y)=>checker(x,y,32)},
    black:{name:'纯黑',ir:()=>0,vis:()=>0},
    white:{name:'纯白',ir:()=>255,vis:()=>255},
    flat:{name:'纯灰',ir:()=>128,vis:()=>128},
    'black-white':{name:'黑白',irName:'纯黑',visName:'纯白',ir:()=>0,vis:()=>255,fusionOnly:true}
  };
  function fusionOperator(method) {
    if(method==='mean') return (a,b)=>Math.round((a+b)/2);
    if(method==='max') return Math.max;
    throw Error('未知融合方式');
  }
  function analyticPixel(sample,role,method) {
    if(role==='ir' || role==='single') return sample.ir;
    if(role==='vis') return sample.vis;
    const combine=fusionOperator(method);
    return (x,y)=>combine(sample.ir(x,y),sample.vis(x,y));
  }
  // Use the same state for the value card, the result count and the CSV.
  function resultValue(value,limited=false) {
    if(limited) return {text:'尺寸超限',csv:'size-limit',numeric:false};
    if(value==='model-unavailable') return {text:'模型未加载',csv:value,numeric:false};
    if(value===null) return {text:'无定义',csv:'NA',numeric:false};
    if(typeof value!=='number' || Number.isNaN(value)) throw Error('指标结果无效');
    const text=!Number.isFinite(value) ? (value>0?'+∞':'−∞') :
      value!==0 && (Math.abs(value)<0.0001 || Math.abs(value)>=1e7) ? value.toExponential(3) : value.toFixed(4);
    return {text,csv:String(value),numeric:true};
  }
  if(typeof module==='object' && module.exports) module.exports={realSamples,syntheticSamples,analyticPixel,fusionOperator,resultValue};
  if(typeof document==='undefined') return;
  const lab=document.querySelector('#metric-lab');
  if(!lab) return;
  const $=s=>lab.querySelector(s), all=s=>[...lab.querySelectorAll(s)];
  const select=$('#metric-example'), message=$('#metric-message'), info=$('#metric-image-info'), exporter=$('#metric-export');
  const uploads={single:{},fusion:{}}, selected={}, renders={};
  const category=$('#metric-category'), subcategory=$('#metric-subcategory'), find=$('#metric-find');
  const fusedStats=$('.measure-fused-stats');
  const pairs=$('#metric-source-pairs'),pairExport=$('#metric-pair-export');
  const edgeMode=$('#qabf-mode'), oceMode=$('#oce-mode'), ruleBox=$('#metric-rules');
  const options=()=>({qabf:edgeMode.value,oce:oceMode.value});
  // 计算、对比、选区和 CSV 共用同一套标签，避免把不同算法放到同名列中。
  function metricLabel(id){
    if(id==='Qabf' && edgeMode.value==='circular')return 'Qabf-Circular';
    if(id==='OCE' && oceMode.value==='smooth')return 'OCE-Smooth';
    return id;
  }
  function metricName(id){
    if(id==='Qabf' && edgeMode.value==='circular')return '边缘保留度（折返版）';
    if(id==='OCE' && oceMode.value==='smooth')return '直方图相对熵（平滑版）';
    return Metrics.items.get(id).name;
  }
  function syncRules(){
    ruleBox.hidden=mode==='single';
    if(ruleBox.hidden)return;
    const circular=edgeMode.value==='circular', smooth=oceMode.value==='smooth';
    $('#metric-rule-text').textContent='SSIM 为两路之和（11×11 高斯窗）。'+
      (circular?'Qabf-Circular 只取完整窗口，方向按模 π 折返。':'Qabf 采用 Tang / CDDFuse 的零填充与直接角差。')+
      (smooth?'OCE-Smooth 在每个灰度级加 0.5 个计数。':'原始 OCE 遇到缺失灰度可为 +∞。');
    for(const id of ['Qabf','OCE']){
      const card=$('#result-'+id), link=card.querySelector('a');
      link.querySelector('b').lastChild.textContent=metricLabel(id);
      link.lastChild.textContent=' '+metricName(id);
      const alternate=id==='OCE'?smooth:circular;
      const note=alternate ? (id==='OCE'?'每个灰度级加 0.5 个计数再归一化，值越小，灰度分布越接近。':
        '只在完整的 3×3 窗口上计算，方向差按模 π 折返。请与同版结果比较。') : Metrics.items.get(id).note;
      card.querySelector('.measure-direction').title=note;
    }
  }
  const pairRows=[
    ['MI','求和'],['NMI','均值'],['VIF','求和'],['VIFp','均值'],
    ['Qabf','源梯度加权（Tang/CDDFuse）'],['SSIM','求和'],['MS-SSIM','均值'],['CC','均值'],
    ['MAE','均值'],['MSE','均值'],['RMSE','汇总 MSE 开方'],['PSNR','汇总 MSE 换算为 dB']
  ];
  function sourceRows({bySource,values}){
    return pairRows.map(([id,rule])=>{
      const key=id.toLowerCase(),parts=bySource[key==='vifp'?'vif':key];
      if(id==='Qabf' && edgeMode.value==='circular')rule='源梯度加权（角度折返）';
      return {id,rule,scores:[...parts,values[key]]};
    });
  }
  function showSourceRows(result){
    const rows=sourceRows(result).map(({id,rule,scores})=>{
      const row=document.createElement('tr'),label=document.createElement('th'),link=document.createElement('a');
      label.scope='row';link.href='#definition-'+id;link.textContent=metricLabel(id);
      link.setAttribute('aria-label',metricLabel(id)+'，查看计算说明');
      label.append(link);row.append(label);
      scores.forEach((value,i)=>{
        const cell=row.insertCell();
        cell.dataset.label=['IR 与 F','VIS 与 F','双源汇总'][i];
        cell.textContent=resultValue(value).text;
        if(Number.isFinite(value))cell.title=String(value);
      });
      row.insertCell().textContent=rule;
      return row;
    });
    pairs.querySelector('tbody').replaceChildren(...rows);
    pairs.hidden=false;pairExport.disabled=false;
    // 直接访问双源对照时，表格要等计算完成才会显示。
    if(location.hash === '#metric-source-pairs') {
      pairs.open=true;
      requestAnimationFrame(()=>pairs.scrollIntoView({block:'start'}));
    }
  }
  for (const card of all('.measure-value')) {
    card.querySelector('b').insertAdjacentHTML('afterbegin', Metrics.glyph(card.dataset.metricId));
    // 只以分数栏的宽度缩放数字，整张卡片仍可与邻列共享行高。
    const value=card.querySelector('strong');
    const score=document.createElement('div');
    score.className='measure-score';
    value.before(score);
    score.append(value);
  }
  const extraCards=[...fusedStats.querySelectorAll('.measure-value')];
  const resultCards=activeMode=>all('[data-result-group="'+activeMode+'"],[data-result-extra="'+activeMode+'"]');
  const catalog=all('.measure-result-section').map(node=>({
    node, label:node.querySelector('h4 small'), mode:node.dataset.mode, name:node.dataset.category,
    topics:[...node.querySelectorAll('[data-subcategory]')].map(section=>{
      const cards=[...section.querySelectorAll('.measure-value')];
      return {node:section,label:section.querySelector('h5 small'),name:section.dataset.subcategory,count:cards.length,cards};
    })
  }));
  function updatePickers(selectedMode,major,minor,majorValue='',minorValue=''){
    const sections=catalog.filter(group=>!selectedMode || group.mode===selectedMode);
    major.replaceChildren(new Option('全部大类',''),...sections.map(group=>new Option(group.name,group.name)));
    if(sections.some(group=>group.name===majorValue)) major.value=majorValue;
    minor.replaceChildren(new Option('全部用途',''));
    for(const group of sections){
      if(major.value && group.name!==major.value) continue;
      const options=group.topics.map(topic=>new Option(topic.name+' · '+topic.count,topic.name));
      if(major.value) minor.append(...options);
      else{
        const optgroup=document.createElement('optgroup');
        optgroup.label=group.name;optgroup.append(...options);minor.append(optgroup);
      }
    }
    if([...minor.options].some(option=>option.value===minorValue)) minor.value=minorValue;
  }
  function setGroupCount(group,count){
    const hidden=count===0;
    if(group.node.hidden!==hidden)group.node.hidden=hidden;
    if(count && group.label.textContent!==count+' 项')group.label.textContent=count+' 项';
  }
  function filterResults(){
    const match=Metrics.matcher(find.value);
    const hasCategory=Boolean(category.value || subcategory.value);
    let visibleResults=0;
    const filterCards=cards=>{
      let count=0;
      for(const card of cards){
        const show=match(card.dataset.metricId);
        if(card.hidden===show) card.hidden=!show;
        if(show){visibleResults++;count++;}
      }
      return count;
    };
    fusedStats.hidden=mode!=='fusion' || hasCategory || !filterCards(extraCards);
    for(const group of catalog){
      const skip=group.mode!==mode || Boolean(category.value && group.name!==category.value);
      let visible=0;
      if(!skip) for(const topic of group.topics){
        const count=subcategory.value && subcategory.value!==topic.name ? 0 : filterCards(topic.cards);
        setGroupCount(topic,count);
        visible+=count;
      }
      setGroupCount(group,visible);
    }
    $('.measure-matches').hidden=!(hasCategory || find.value.trim());
    $('#metric-found').textContent=visibleResults ? '显示 '+visibleResults+' 项' : '没有匹配的结果，请更换关键词或筛选条件。';
    updateGuideLink();
    if(latest && latest.mode===mode)board.updateSummary();
  }
  $('.measure-result-tools').hidden=false;
  category.addEventListener('change',()=>{updatePickers(mode,category,subcategory,category.value);filterResults();writeExperiment(true);});
  subcategory.addEventListener('change',()=>{filterResults();writeExperiment(true);});
  const bindSearch=window.MMIFusionUI?.bindSearchInput || ((input,apply)=>input.addEventListener('input',apply));
  bindSearch(find,()=>{filterResults();writeExperiment(true);});
  $('#metric-show-all').addEventListener('click',()=>{
    find.value='';updatePickers(mode,category,subcategory);filterResults();writeExperiment(true);find.focus();
  });
  for(const card of all('[data-source]')) renders[card.dataset.source]={card,canvas:card.querySelector('canvas'),name:card.querySelector('[data-image-name]')};
  const methodSelect=$('#metric-fusion-method'), methodField=methodSelect.closest('label');
  const savedMethods={}, realImageCache=new Map();
  let currentQuery=location.search;
  function setParam(url,key,value){
    if(value) url.searchParams.set(key,value); else url.searchParams.delete(key);
  }
  function replaceLocation(url){
    if(url.href!==location.href) history.replaceState(history.state,'',url);
    currentQuery=location.search;
  }
  const methodChoices=kind=>kind==='entrance' ? ['supplied','mean','max'] : ['mean','max'];
  function writeExperiment(atResults=false){
    const url=new URL(location.href);
    setParam(url,'mode',mode==='single'?mode:'');
    setParam(url,'sample',example==='farm'?'':example);
    setParam(url,'method',!methodField.hidden && methodSelect.value!==methodChoices(example)[0] ? methodSelect.value : '');
    setParam(url,'qabf',mode==='fusion' && edgeMode.value==='circular'?'circular':'');
    setParam(url,'oce',mode==='fusion' && oceMode.value==='smooth'?'smooth':'');
    setParam(url,'resultCategory',category.value);
    setParam(url,'resultTopic',subcategory.value);
    setParam(url,'resultQuery',find.value.trim());
    const card=document.getElementById(url.hash.slice(1));
    if(atResults) url.hash=category.id;
    else if(guide.contains(card) || (card?.classList.contains('measure-value') && card.closest('[hidden]'))) url.hash='metric-lab';
    replaceLocation(url);
    updateGuideLink();
  }
  function readExperiment(){
    const params=new URLSearchParams(location.search);
    const nextMode=params.get('mode')==='single'?'single':'fusion';
    const name=params.get('sample');
    const allowed=name==='custom' || Object.hasOwn(realSamples,name) ||
      (Object.hasOwn(syntheticSamples,name) && (nextMode==='fusion' || !syntheticSamples[name].fusionOnly));
    const sample=allowed ? name : 'farm';
    const choices=methodChoices(sample);
    const method=choices.includes(params.get('method')) ? params.get('method') : choices[0];
    const edge=params.get('qabf')==='circular'?'circular':'paper';
    const oce=params.get('oce')==='smooth'?'smooth':'strict';
    const changed=mode!==nextMode || example!==sample || edgeMode.value!==edge || oceMode.value!==oce ||
      (nextMode==='fusion' && sample!=='custom' && methodSelect.value!==method);
    edgeMode.value=edge;oceMode.value=oce;
    mode=nextMode;selected[mode]=sample;
    if(mode==='fusion' && sample!=='custom') savedMethods[sample]=method;
    return changed;
  }
  function readResultFilters(){
    const params=new URLSearchParams(location.search);
    const major=params.get('resultCategory') || '',minor=params.get('resultTopic') || '';
    const term=params.get('resultQuery')||'';
    if(major===category.value && minor===subcategory.value && term===find.value) return;
    find.value=term;
    updatePickers(mode,category,subcategory,major,minor);filterResults();
  }
  function sampleName(kind) {
    if (kind==='custom') return '自己的图片';
    return (realSamples[kind] || syntheticSamples[kind]).name;
  }
  function inputName(kind,key) {
    if (kind==='custom') return uploads[mode][key]?.name || '待选择';
    const sample=syntheticSamples[kind];
    if (mode==='single') return sampleName(kind);
    if (key==='fused') return sampleName(kind)+' · '+methods[methodSelect.value];
    if (!sample) return realSamples[kind].name;
    return sample[key+'Name'] || sample.name;
  }
  function syncMethod() {
    methodField.hidden=mode!=='fusion' || example==='custom';
    methodSelect.disabled=methodField.hidden;
    if(methodField.hidden) return;
    const choices=methodChoices(example);
    methodSelect.replaceChildren(...choices.map(value=>new Option(methods[value],value)));
    methodSelect.value=savedMethods[example] || choices[0];
  }
  const keys=()=>mode==='single' ? ['fused'] : ['ir','vis','fused'];
  let mode='fusion', example='farm', controller, latest, engineRequest, deferredLab;
  let engineAttempts=0, workerURL=lab.dataset.workerSrc;
  function loadEngine(quiet=false) {
    if(window.FusionMetrics) return Promise.resolve(window.FusionMetrics);
    if(!quiet)message.textContent='正在加载指标计算组件…';
    if(engineRequest) return engineRequest;
    const script=document.createElement('script');
    const url=new URL(lab.dataset.workerSrc,document.baseURI);
    if(engineAttempts) url.searchParams.set('retry',String(engineAttempts));
    engineAttempts++;
    script.src=url.href;
    engineRequest=new Promise((resolve,reject)=>{
      const fail=()=>reject(Error('指标计算组件加载失败，请检查网络后点击「重新计算」。'));
      const timer=setTimeout(fail,20000);
      script.onload=()=>{
        clearTimeout(timer);
        if(!window.FusionMetrics){fail();return;}
        workerURL=script.src;
        resolve(window.FusionMetrics);
      };
      script.onerror=()=>{clearTimeout(timer);fail();};
      document.head.append(script);
    }).finally(()=>{script.onload=script.onerror=null;script.remove();engineRequest=null;});
    return engineRequest;
  }
  const builtInResults=new Map();
  function cacheId(group,sample,method,edge=edgeMode.value,oce=oceMode.value){
    return group==='single'?'single/'+sample+'/':[group,sample,method,edge,oce].join('/');
  }
  const sampleData=JSON.parse($('#metric-sample-scores')?.textContent || '{}');
  for(const [exampleName,{prefix}] of Object.entries(realSamples)){
    const single=sampleData.samples?.[prefix+'/single'], fusion=sampleData.samples?.[prefix+'/fusion'];
    if(!single || !fusion) continue;
    const number=v=>v==='Infinity' ? Infinity : v==='-Infinity' ? -Infinity : v;
    const asScores=values=>Object.fromEntries(Object.entries(values).map(([id,v])=>[id,
      Array.isArray(v) ? v.map(number) : number(v)]));
    builtInResults.set('single/'+exampleName+'/',{values:asScores(single)});
    for(const method of methodChoices(exampleName)){
      const original=method===(exampleName==='farm'?'mean':'supplied');
      const sampleKey=prefix+(original?'':'-'+method)+'/fusion';
      const parts=sampleData.sources?.[sampleKey];
      const scores=original ? {...fusion,en:single.en,sd:single.sd,sf:single.sf,ag:single.ag} : sampleData.samples[sampleKey];
      // Only the original F can reuse single-image fixtures. A different
      // method has its own four statistics, checked against its own pixels.
      const alt=sampleData.variants?.[sampleKey];
      if(!parts || !alt || !scores)continue;
      // 不同口径只替换对应指标及其分路值，缓存键包含两个选择。
      for(const edge of ['paper','circular'])for(const oce of ['strict','smooth']){
        const values=asScores(scores), bySource=asScores(parts);
        if(edge==='circular'){values.qabf=alt.circular;bySource.qabf=alt.parts}
        if(oce==='smooth')values.oce=alt.smooth;
        builtInResults.set(cacheId('fusion',exampleName,method,edge,oce),{values,bySource});
      }
    }
  }
  function clearResults() {
    latest=null;
    $('#metric-advice').hidden=true;
    board.reset(mode);
    inspector.reset();
    $('#reset-inputs').hidden=example!=='custom';
    exporter.disabled=true;info.textContent='';
    pairs.hidden=true;pairExport.disabled=true;pairs.querySelector('tbody').replaceChildren();
    for(const el of all('.measure-value strong')){
      el.textContent='—';el.removeAttribute('title');el.style.removeProperty('--value-chars');
    }
  }
  function drawPreview(canvas,image,maxSide) {
    const w=image?.naturalWidth || image?.width || 4,h=image?.naturalHeight || image?.height || 3;
    const scale=Math.min(1,maxSide/Math.max(w,h));
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    if(!image) return;
    // The measurement protocol composites transparent pixels over white.
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
  }
  function preview(key,image,name) {
    const record=renders[key];
    record.image=image;
    const enlarge=record.card.querySelector('[data-enlarge]');
    enlarge.disabled=false;
    const role=record.card.querySelector('strong').textContent;
    enlarge.setAttribute('aria-label',(image?'放大':'选择')+role);
    const {canvas,name:caption}=record;
    drawPreview(canvas,image,720);
    record.card.classList.toggle('unfilled',!image);
    record.card.querySelector('.dimensions').textContent=image?
      (image.naturalWidth||image.width)+' × '+(image.naturalHeight||image.height):'';
    caption.textContent=name;caption.title=name;
  }
  const previewDialog=$('#metric-preview');
  let opener;
  all('[data-enlarge]').forEach(button=>button.addEventListener('click',()=>{
    const record=renders[button.dataset.enlarge], image=record.image;
    if(!image) return;
    const width=image.naturalWidth || image.width, height=image.naturalHeight || image.height;
    drawPreview(previewDialog.querySelector('canvas'),image,1600);
    $('#metric-preview-caption').textContent=record.card.querySelector('strong').textContent+' · '+width+' × '+height+' px';
    opener=button;previewDialog.showModal();
  }));
  $('[data-preview-close]').addEventListener('click',()=>previewDialog.close());
  previewDialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
  previewDialog.addEventListener('click',event=>{
    if(event.target!==previewDialog) return;
    const r=previewDialog.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) previewDialog.close();
  });
  const uploadedImages=new WeakMap();
  function decodeUpload(file) {
    let decoded=uploadedImages.get(file);
    if(!decoded){
      decoded=decodeFile(file).catch(error=>{uploadedImages.delete(file);throw error;});
      uploadedImages.set(file,decoded);
    }
    return decoded;
  }
  async function decodeFile(file) {
    if(file.size>20*1024*1024) throw Error('每张图最多 20 MB，请重新选择。');
    if(file.type && !/^image\/(png|jpeg|webp|bmp|x-ms-bmp)$/i.test(file.type)) throw Error('请选择 PNG、JPEG、WebP 或 BMP 图片。');
    const url=URL.createObjectURL(file);
    try {const image=new Image();image.src=url;await image.decode();return image;}
    catch{throw Error('无法解码 '+file.name+'，请重新选择图片。');}finally{URL.revokeObjectURL(url);}
  }
  function grayFrame(width,height,pixel) {
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d'), frame=ctx.createImageData(width,height);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const i=y*width+x, v=pixel(x,y,i), k=4*i;
      frame.data[k]=frame.data[k+1]=frame.data[k+2]=v;frame.data[k+3]=255;
    }
    ctx.putImageData(frame,0,0);return c;
  }
  function sceneImage(prefix,key) {
    const path='assets/metric-samples/'+prefix+'-'+key+'.png'+(sampleData.version ? '?v='+sampleData.version : '');
    if(!realImageCache.has(path)) {
      const image=new Image();image.src=path;
      const ready=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{image.removeAttribute('src');reject();},20000);
        image.decode().then(()=>resolve(image),reject).finally(()=>clearTimeout(timer));
      });
      realImageCache.set(path,ready.catch(()=>{
        realImageCache.delete(path);
        throw Error('样例暂未加载成功，请重试或选择本地图片。');
      }));
    }
    return realImageCache.get(path);
  }
  async function exampleImage(key,signal) {
    const sample=syntheticSamples[example], method=methodSelect.value;
    if(sample) return grayFrame(256,192,analyticPixel(sample,mode==='single'?'single':key,method));
    const prefix=realSamples[example].prefix;
    if(key!=='fused' || mode==='single' || method==='supplied') return sceneImage(prefix,key);
    const sources=await Promise.all(['ir','vis'].map(role=>sceneImage(prefix,role)));
    if(signal.aborted) return null;
    const {naturalWidth:w,naturalHeight:h}=sources[0];
    const planes=await Promise.all(sources.map(async image=>{
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
      const rgba=ctx.getImageData(0,0,w,h).data, gray=new Uint8Array(w*h);
      for(let i=0,j=0;i<gray.length;i++,j+=4){
        // The TNO inputs are opaque grayscale. A future color sample still
        // uses exactly the same luminance and alpha calculation as an upload.
        if(rgba[j+3]!==255 || rgba[j]!==rgba[j+1] || rgba[j]!==rgba[j+2])
          return (await loadEngine()).grayscale(rgba,w,h);
        gray[i]=rgba[j];
      }
      return gray;
    }));
    if(signal.aborted) return null;
    const combine=fusionOperator(method);
    return grayFrame(w,h,(_x,_y,i)=>combine(planes[0][i],planes[1][i]));
  }
  async function calculate(images,width,height,signal,onPartial,bySource,state={}) {
    const readPlanes=()=>images.map(image=>{
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      return window.FusionMetrics.readGray(canvas,image);
    });
    if(window.Worker){
      const bitmaps=[];
      let worker, evaluationFailed=false;
      try{
        let payload,transfer;
        if(window.OffscreenCanvas && window.createImageBitmap){
          for(const image of images){bitmaps.push(await createImageBitmap(image));if(signal.aborted) throw Error('已切换图像');}
          payload={images:bitmaps,progress:true};transfer=bitmaps;
        }else{
          const planes=readPlanes();
          payload={planes,width,height,progress:true};transfer=planes.map(plane=>plane.buffer);
        }
        payload.reportFusedStats=images.length===3;
        payload.options=options();
        worker=new Worker(workerURL);
        return await new Promise((resolve,reject)=>{
          const abort=()=>reject(Error('已切换图像'));
          signal.addEventListener('abort',abort,{once:true});
          worker.onmessage=({data})=>{
            if(signal.aborted) return;
            if(data.partial){onPartial(data.partial);return;}
            signal.removeEventListener('abort',abort);
            if(data.error){evaluationFailed=true;reject(Error(data.error));return;}
            if(data.bySource) Object.assign(bySource,data.bySource);
            state.degenerate=data.degenerate;
            resolve(data.values);
          };
          worker.onerror=e=>{e.preventDefault();signal.removeEventListener('abort',abort);reject(Error('后台计算不可用'));};
          worker.postMessage(payload,transfer);
        });
      }catch(error){if(signal.aborted || evaluationFailed) throw error;}
      finally{worker?.terminate();bitmaps.forEach(b=>b.close());}
    }
    const planes=readPlanes(), basic=window.FusionMetrics.measureBase(planes,width,height,bySource,options());
    state.degenerate=!window.FusionMetrics.hasSignal(planes[planes.length-1]);
    if(planes.length===3) Object.assign(basic,window.FusionMetrics.fusedStatistics(planes[2],width,height));
    onPartial(basic);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(signal.aborted) throw Error('已切换图像');
    return window.FusionMetrics.finishPage(planes,width,height,basic,onPartial,signal);
  }
  // 基准结果和新增方法必须使用同一组尺寸限制与同一个计算引擎。
  function markLimits(activeMode,w,h,skipped) {
    if(activeMode==='fusion'){
      if(!window.MMIFusionPerceptual.supportsFullTransform(w,h)){
        for(const id of ['qcb','qcv']) skipped.add(id);
        if(Math.min(w,h)>=3) for(const id of ['fmi-dct','fmi-wavelet']) skipped.add(id);
      }
      if(!window.MMIFusionVisual.supportsTransform(w,h)) skipped.add('fsim');
      if(Math.min(w,h)>=2 && !window.MMIFusionFusionAudit.supportsPhase(w,h)) skipped.add('qp');
    }
  }
  async function evaluateNext(image,signal) {
    const active=latest;
    const sources=active.mode==='fusion'?[renders.ir.image,renders.vis.image,image]:[image];
    const {width,height}=active;
    await loadEngine(true);
    if(signal.aborted)throw Error('已停止');
    const skipped=new Set();
    markLimits(active.mode,width,height,skipped);
    const state={};
    const values=await calculate(sources,width,height,signal,()=>{},{},state);
    return {values,skipped,degenerate:state.degenerate};
  }
  async function run() {
    deferredLab?.disconnect();deferredLab=null;
    controller?.abort();controller=new AbortController();const {signal}=controller;
    clearResults();message.textContent='正在读取图片…';
    $('#metric-retry').hidden=true;
    const slots=keys(), files=uploads[mode];
    try{
      const inputs=await Promise.all(slots.map(async key=>{
        const source=example==='custom' ? files[key] : [mode,example,key,key==='fused' ? methodSelect.value : ''].join('/');
        const label=example!=='custom' && key==='fused' ? sampleName(example) : inputName(example,key);
        if(renders[key].source!==source||!renders[key].image){
          renders[key].source=source;
          preview(key,null,label);
        }
        const image=example==='custom' ? (files[key] ? await decodeUpload(files[key]) : null) : await exampleImage(key,signal);
        if(signal.aborted) return null;
        if(renders[key].image!==image || renders[key].name.textContent!==label) preview(key,image,label);
        return image;
      }));
      if(signal.aborted) return;
      if(inputs.some(i=>!i)){
        const names={ir:'红外图 IR',vis:'可见光图 VIS',fused:'融合图 F'};
        message.textContent=mode==='single'?'请选择一张待评估图。':'待选择：'+slots.filter(k=>!files[k]).map(k=>names[k]).join('、');
        return;
      }
      const dims=inputs.map(i=>[i.naturalWidth||i.width,i.naturalHeight||i.height]);
      const [w,h]=dims[0];
      if(dims.some(([x,y])=>x!==w||y!==h)) throw Error('尺寸不一致：'+slots.map((k,i)=>({ir:'IR',vis:'VIS',fused:'F'})[k]+' '+dims[i].join('×')).join('，')+'。请换成同尺寸配准图。');
      const limit=mode==='single'?16000000:4000000;
      if(w*h>limit) throw Error('当前模式每张最多 '+(limit/10000)+' 万像素，请裁剪后重新选择。');
      info.textContent=(example==='custom' ? slots.map(k=>files[k].name).join(' / ') : inputName(example,'fused'))+' · '+w+' × '+h+' px';
      const cacheKey=example==='custom' ? null : cacheId(mode,example,methodField.hidden?'':methodSelect.value);
      const cached=builtInResults.get(cacheKey),skipped=new Set(cached?.skipped);
      if(!cached){
        await loadEngine();
        if(signal.aborted) return;
        message.textContent='正在计算…';
        markLimits(mode,w,h,skipped);
      }
      const fields=resultCards(mode).map(card=>[card.querySelector('strong'),card.dataset.metricId.toLowerCase()]);
      const renderValues=(values,partial=false)=>{
        for(const [node,key] of fields){
          const value=values[key];
          if(value===undefined && partial) continue;
          if(value===undefined || Number.isNaN(value)) throw Error('未能计算 '+key+'，请重试。');
          node.textContent=resultValue(value,skipped.has(key)).text;
          node.style.setProperty('--value-chars',String(node.textContent.length));
          if(Number.isFinite(value)) node.title=String(value);
        }
      };
      // Built-in pixels are deterministic. Revisiting a sample can reuse its scores.
      const bySource=cached?.bySource ?? {}, state=cached || {};
      const values=cached?.values ?? await calculate(inputs,w,h,signal,partial=>{
        if(signal.aborted) return;
        renderValues(partial,true);
        const count=Object.keys(partial).length;
        const detail=fields.length-count===1 ? (mode==='fusion' ? '正在计算相位一致性（QP）' : '正在评估自然图像质量（BRISQUE）') : '正在计算其余指标';
        message.textContent='已计算 '+count+' / '+fields.length+' 项，'+detail+'…';
      },bySource,state);
      if(signal.aborted) return;
      renderValues(values);
      const modelUnavailable=values.brisque==='model-unavailable';
      const degenerate=Boolean(state.degenerate);
      if(cacheKey && !cached && !modelUnavailable) builtInResults.set(cacheKey,{values,bySource,skipped,degenerate});
      $('#metric-retry').hidden=!modelUnavailable;
      latest={mode,example,method:methodField.hidden?'':methodSelect.value,width:w,height:h,inputs:Object.fromEntries(slots.map(key=>[key,inputName(example,key)])),values,bySource,skipped,degenerate};
      const warnings=[];
      if(degenerate)warnings.push('图像为常量或仅一个像素偏离背景，不参与方法最优值比较。');
      if(mode==='fusion'){
        if(values.oce===Infinity) warnings.push('OCE 为 +∞，融合图缺少源图中出现的灰度。可选择 OCE-Smooth 单独比较。');
        if(values.ce<0)warnings.push('CE 跳过未共有灰度，负值不表示更好。');
        if(values.qp===null && !skipped.has('qp') && Math.min(w,h)>=2)warnings.push('QP 缺少有效相位特征。');
        if(values['fmi-edge']===null && Math.min(w,h)>=3)warnings.push('FMI-EDGE 缺少有效边缘。');
        if(values.viff===null && Math.min(w,h)>=41)warnings.push('VIFF 需要两幅源图都具有灰度变化。');
      }
      const advice=$('#metric-advice');
      advice.textContent=warnings.join(' ');advice.hidden=!warnings.length;
      board.attach(latest);
      inspector.attach(latest,inputs);
      if(mode==='fusion')showSourceRows(latest);
      exporter.disabled=false;
      const missing=fields.filter(([,k])=>values[k]===null && !skipped.has(k)).length;
      const obtained=fields.filter(([,k])=>resultValue(values[k],skipped.has(k)).numeric).length;
      message.textContent='共 '+fields.length+' 项，'+obtained+' 项有数值。'+
        (modelUnavailable?'BRISQUE 模型未加载，可重试；其他结果可导出。':'')+
        (missing?missing+' 项因图像内容或窗口尺寸无定义。':'')+
        (skipped.size?skipped.size+' 项超过全图变换的尺寸上限，可在对应指标的计算说明中查看支持范围。':'');
    }catch(error){
      if(signal.aborted) return;
      message.textContent=error.message || '无法处理这组图，请重试。';
      $('#metric-retry').hidden=false;
    }
  }
  function refreshMode(startCalculation=true) {
    lab.dataset.mode=mode;
    syncRules();
    Metrics.refreshReturns();
    const single=mode==='single';

    all('[data-metric-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.metricMode===mode)));
    find.value='';
    updatePickers(mode,category,subcategory);
    filterResults();
    for(const key of ['ir','vis']) renders[key].card.hidden=single;
    const imageRole=single?'评估图像':'融合图 F';
    renders.fused.card.querySelector('strong').textContent=imageRole;
    renders.fused.card.querySelector('[data-enlarge]').setAttribute('aria-label','放大'+imageRole);
    renders.fused.card.querySelector('input').setAttribute('aria-label','选择'+imageRole);
    const optionGroup=(label,ids)=>{
      const group=document.createElement('optgroup');group.label=label;
      group.append(...ids.map(id=>new Option(sampleName(id),id)));return group;
    };
    select.replaceChildren(optionGroup('实拍样例',Object.keys(realSamples)),
      optionGroup('合成样例',Object.keys(syntheticSamples).filter(id=>!single||!syntheticSamples[id].fusionOnly)),
      new Option(sampleName('custom'),'custom'));
    example=selected[mode]||'farm';select.value=example;syncMethod();
    const count=all('[data-result-group="'+mode+'"]').length;
    $('#metric-hint').textContent=single?'每张最多 1600 万像素。选择图片后自动计算 '+count+' 项指标。':'每张最多 400 万像素，三图需配准且尺寸一致。计算 '+count+' 项融合指标，另附融合图的 4 项单图统计。';
    if(startCalculation) run();
  }
  all('[data-metric-mode]').forEach(button=>button.addEventListener('click',()=>{
    if(mode===button.dataset.metricMode) return;
    mode=button.dataset.metricMode;refreshMode();writeExperiment();
  }));
  for(const selector of [edgeMode,oceMode])selector.addEventListener('change',()=>{
    syncRules();writeExperiment();run();
  });
  select.addEventListener('change',()=>{selected[mode]=example=select.value;syncMethod();writeExperiment();run();});
  methodSelect.addEventListener('change',()=>{savedMethods[example]=methodSelect.value;writeExperiment();run();});
  function assignFile(key,file) {
    if (!file)return;
    uploads[mode][key]=file;
    selected[mode]=example='custom';select.value='custom';syncMethod();writeExperiment();run();
  }
  for(const input of all('[data-metric-file]')){
    const key=input.dataset.metricFile;
    const card=renders[key].card;
    input.addEventListener('change',()=>{assignFile(key,input.files[0]);input.value='';});
    card.addEventListener('dragover',event=>{
      if(!event.dataTransfer.types.includes('Files'))return;
      event.preventDefault();event.dataTransfer.dropEffect='copy';card.classList.add('dragging');
    });
    card.addEventListener('dragleave',event=>{if(!card.contains(event.relatedTarget))card.classList.remove('dragging')});
    card.addEventListener('drop',event=>{
      event.preventDefault();card.classList.remove('dragging');
      if(event.dataTransfer.files.length!==1) {
        announce('每个位置请放一张图片。比较多张图片，请使用方法对比。');return;
      }
      assignFile(key,event.dataTransfer.files[0]);
    });
    card.querySelector('[data-enlarge]').addEventListener('click',event=>{
      if(!renders[key].image) input.click();
    });
  }
  $('#reset-inputs').addEventListener('click',()=>{
    uploads[mode]={};
    for(const key of keys()){
      renders[key].source=null;
      preview(key,null,'待选择');
    }
    run();
    announce('已清空当前模式下选择的图片，原文件不变');
  });
  for(const type of ['dragover','drop'])window.addEventListener(type,event=>{
    if(event.dataTransfer.types.includes('Files'))event.preventDefault();
  });
  $('#metric-retry').addEventListener('click',run);
  const guide=document.getElementById('metric-guide');
  const guideLink=$('.measure-result-tools a');
  function updateGuideLink(){
    const group = mode==='fusion' && !category.value && !subcategory.value ? 'combined' : mode;
    guideLink.href = Metrics.guideURL(group,category.value,subcategory.value,find.value).href;
  }
  guideLink.addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (guideLink.href!==location.href) history.pushState(null,'',guideLink.href);
    currentQuery=location.search;
    Metrics.readFilters();
    guide.scrollIntoView({block:'start'});
    document.getElementById('search').focus({preventScroll:true});
  });
  function revealResult(hash){
    const card=document.getElementById(hash.slice(1));
    if(!card?.classList.contains('measure-value')) return false;
    if(!card.closest('[hidden]')) return false;
    const targetMode=card.dataset.resultGroup || card.dataset.resultExtra;
    if(mode!==targetMode){
      mode=targetMode;
      refreshMode();writeExperiment();
    }else{
      find.value='';
      updatePickers(mode,category,subcategory);
      filterResults();writeExperiment();
    }
    return true;
  }
  $('#summary-values').addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) revealResult(link.hash);
  });
  function openFragment(){
    if(revealResult(location.hash)) document.getElementById(location.hash.slice(1)).scrollIntoView();

  }
  addEventListener('hashchange',openFragment);
  addEventListener('popstate',()=>{
    if(currentQuery===location.search) return;
    currentQuery=location.search;
    if(readExperiment()) refreshMode();
    readResultFilters();
    openFragment();
  });
  const safe=value=>/^[\s]*[=+@-]/.test(value)?"'"+value:value;
  function downloadCSV(rows,name) {
    const escape=value=>'"'+String(value).replaceAll('"','""')+'"';
    const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;
    link.download=name+'.csv';
    link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  exporter.addEventListener('click',()=>{
    if(!latest) return;
    const {values,skipped,width,height,inputs,mode,example,method}=latest;
    const ids=resultCards(mode).sort((a,b)=>a.dataset.exportIndex-b.dataset.exportIndex).map(el=>el.dataset.metricId);
    const cols=['mode','IR','VIS','F','width','height',...ids.map(metricLabel)];
    const row=[mode,safe(inputs.ir||''),safe(inputs.vis||''),safe(inputs.fused),width,height,...ids.map(id=>resultValue(values[id.toLowerCase()],skipped.has(id.toLowerCase())).csv)];
    downloadCSV([cols,row],['mmifusion',mode,...(method?[example,method]:[]),'metrics'].join('-'));
  });
  pairExport.addEventListener('click',()=>{
    if(latest?.mode!=='fusion')return;
    const {inputs,width,height,example,method}=latest;
    const cols=['metric','IR_F','VIS_F','combined','aggregation','IR','VIS','F','width','height'];
    const rows=sourceRows(latest).map(({id,rule,scores})=>[metricLabel(id),...scores.map(v=>resultValue(v).csv),rule,
      safe(inputs.ir),safe(inputs.vis),safe(inputs.fused),width,height]);
    downloadCSV([cols,...rows],['mmifusion',example,method,'source-pairs'].filter(Boolean).join('-'));
  });

  function filteredIds(){
    return resultCards(mode).filter(el=>!el.closest('[hidden]')).map(el=>el.dataset.metricId);
  }
  async function evaluateArea(frames,size,signal,onPartial){
    await loadEngine(true);
    if(signal.aborted)throw Error('已停止');
    const skipped=new Set();
    markLimits(frames.length===1?'single':'fusion',size,size,skipped);
    const values=await calculate(frames,size,size,signal,onPartial,{});
    return {values,skipped};
  }
  const inspector=createInspector({evaluateArea,downloadCSV,safe,resultValue,metricLabel,metricName});
  const board=createBench({builtInResults,methodChoices,methods,decodeFile,evaluateNext,downloadCSV,safe,resultValue,filteredIds,cacheId,metricLabel,metricName});
  document.addEventListener('metrics:saved',()=>{if(latest)board.updateSummary()});
  // Bookmarks to a formula can open without fetching the engine and sample images.
  const readingGuide=guide.contains(document.getElementById(location.hash.slice(1))) && 'IntersectionObserver' in window;
  readExperiment();
  refreshMode(!readingGuide);
  readResultFilters();
  openFragment();
  if(readingGuide){
    const headerHeight=document.querySelector('.navigation-surface')?.offsetHeight || 0;
    deferredLab=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)) run();
    },{rootMargin:'-'+headerHeight+'px 0px 0px'});
    requestAnimationFrame(()=>deferredLab?.observe(lab));
  }
})();
