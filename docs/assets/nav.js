const symbols = {"external":"<svg class=\"ico i-external\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M5 15 15 5M6 5h9v9\"/></svg>","calculator":"<svg class=\"ico i-calculator\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M4 2h12v16H4z M7 5h6v3H7z M7 11h.3M10 11h.3M13 11h.3M7 14h.3M10 14h.3M13 14h.3\"/></svg>","compare":"<svg class=\"ico i-compare\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M7 3H2v14h5M13 3h5v14h-5M10 1v18M5 13l2-2M13 8l2 2\"/></svg>","star":"<svg class=\"ico i-star\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M10 1.5l2.7 5.4 5.9.85-4.3 4.2 1 5.9-5.3-2.8-5.3 2.8 1-5.9-4.3-4.2 5.9-.85z\"/></svg>","up":"<svg class=\"ico i-up\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M10 17V3m-6 6 6-6 6 6\"/></svg>","right":"<svg class=\"ico i-right\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M3 10h14m-6-6 6 6-6 6\"/></svg>","close":"<svg class=\"ico i-close\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M5 5l10 10M5 15 15 5\"/></svg>","search":"<svg class=\"ico i-search\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M15.2 8.6a6.6 6.6 0 1 1-13.2 0 6.6 6.6 0 1 1 13.2 0M13.3 13.3l4.6 4.6\"/></svg>","filter":"<svg class=\"ico i-filter\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M2 5h3m4 0h9M2 15h9m4 0h3M5 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0\"/></svg>","sort":"<svg class=\"ico i-sort\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M3 4h8M3 9h6M3 14h4M14 4v13m-4-4 4 4 4-4\"/></svg>","down":"<svg class=\"ico i-down\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M5 7.5l5 5 5-5\"/></svg>","export":"<svg class=\"ico i-export\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4\"/></svg>","split":"<svg class=\"ico i-split\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M7 6l-4 4 4 4m6-8 4 4-4 4\"/></svg>","copy":"<svg class=\"ico i-copy\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M7 7h10v11H7zM4 14H2V2h10v2\"/></svg>","hash":"<svg class=\"ico i-hash\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M8 3 5 17m10-14-3 14M3 7h15M2 13h15\"/></svg>","check":"<svg class=\"ico i-check\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M3 10l5 5 9-10\"/></svg>","link":"<svg class=\"ico i-link\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M8 12l4-4M7 7l3-3a4.2 4.2 0 0 1 6 6l-3 3M13 13l-3 3a4.2 4.2 0 0 1-6-6l3-3\"/></svg>","code":"<svg class=\"ico i-code\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M6 5l-5 5 5 5M14 5l5 5-5 5M12 2 8 18\"/></svg>","paper":"<svg class=\"ico i-paper\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M4 2h8l4 4v12H4zM11 2v5h5M7 10h6M7 14h5\"/></svg>","layers":"<svg class=\"ico i-layers\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M2 3h6v14H2zM12 3h6v14h-6zM2 7h6m4 0h6\"/></svg>","full":"<svg class=\"ico i-full\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M2 7V2h5M13 2h5v5m0 6v5h-5m-6 0H2v-5\"/></svg>","formula":"<svg class=\"ico i-formula\" aria-hidden=\"true\" viewBox=\"0 0 20 20\"><path d=\"M16 4c-4-3-6-2-7 4l-1 6c-.5 3-2 4-5 2M5 8h9\"/></svg>","wechat":"<svg class=\"pixel-chat\" aria-hidden=\"true\" viewBox=\"0 0 24 22\" shape-rendering=\"crispEdges\"><path fill=\"#163c47\" d=\"M5 1h9v1h2v2h2v3h3v1h2v2h1v7h-2v1h-1v3h-3v-1h-6v-1h-2v-2H8v-2H7v1H5v2H2v-5H1v-2H0V6h1V4h2V2h2z\"/><path fill=\"#26c07b\" d=\"M5 3h9v1h2v3h-4v1h-2v2H8v3H6v1H4v-2H3v-2H2V6h1V5h2z\"/><path fill=\"white\" d=\"M5 6h2v2H5zm6 0h2v2h-2zm2 3h7v1h1v1h1v5h-2v2h-2v-1h-6v-1h-2v-5h2v-1h1z\"/><path fill=\"#163c47\" d=\"M13 12h2v2h-2zm5 0h2v2h-2z\"/></svg>","friends":"<svg class=\"pixel-chat\" viewBox=\"0 0 24 22\" aria-hidden=\"true\" shape-rendering=\"crispEdges\"><path fill=\"#233d66\" d=\"M5 1h6v1h2v2h2V2h6v2h2v6h-2v2h-1v1h2v2h2v5H0v-6h2v-2h3v-1H3V9H2V4h1V2h2z\"/><path fill=\"#65a4f5\" d=\"M5 4h6v5H5zM4 14h7v2h2v2H2v-2h2z\"/><path fill=\"#ffac5c\" d=\"M15 5h6v4h-6zm0 9h5v2h2v2h-7z\"/><path fill=\"white\" d=\"M6 4h2v2H6zm10 1h2v2h-2z\"/></svg>","appearance":"<button class=\"appearance\" type=\"button\" aria-label=\"切换夜间模式\" title=\"切换夜间模式\">\n  <svg class=\"moon\" aria-hidden=\"true\" viewBox=\"0 0 20 20\" shape-rendering=\"crispEdges\">\n    <path fill=\"#1b3658\" d=\"M6 2h5v2H9v5h2v2h2v1h4v-1h2v3h-2v2h-2v2H6v-1H4v-2H2v-3H1V8h1V6h1V4h3z\"/>\n    <path fill=\"#ffca58\" d=\"M6 4h1v6h2v2h2v2h4v1h-2v1H6v-1H5v-2H4v-1H3V8h1V6h2z\"/>\n    <path fill=\"#fff1a7\" d=\"M5 7h1v4H5zM6 5h1v2H6zM7 12h2v1H7z\"/>\n    <path fill=\"#4679d6\" d=\"M14 1h2v2h2v2h-2v2h-2V5h-2V3h2zM17 8h2v2h-2z\"/>\n  </svg>\n  <svg class=\"sun\" aria-hidden=\"true\" viewBox=\"0 0 20 20\" shape-rendering=\"crispEdges\">\n    <path fill=\"#ffcf6a\" d=\"M9 0h2v3H9zm0 17h2v3H9zM0 9h3v2H0zm17 0h3v2h-3zM3 3h2v2H3zm12 0h2v2h-2zM3 15h2v2H3zm12 0h2v2h-2z\"/>\n    <path fill=\"#ff954e\" d=\"M8 4h4v1h2v2h1v1h1v4h-1v1h-1v2h-2v1H8v-1H6v-2H5v-1H4V8h1V7h1V5h2z\"/>\n    <path fill=\"#ffe488\" d=\"M8 5h4v2h2v5h-2v2H8v-1H6V8h1V7h1z\"/>\n    <path fill=\"#fff\" d=\"M8 7h2v2H8zm-1 2h1v2H7z\"/>\n  </svg>\n</button>"};
'use strict';
const $id = id => document.getElementById(id);
let toastHandle;
function announce(message) {
  const toast = $id('toast');
  (document.querySelector('#formula-reader[open]') || document.querySelector('dialog[open]') || document.body).append(toast);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => { toast.hidden = true }, 2300);
}
async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement('textarea');
    input.value = text;
    input.className = 'clip-input';
    const active = document.activeElement;
    (document.querySelector('#formula-reader[open]') || document.querySelector('dialog[open]') || document.body).append(input);
    input.select();
    const ok = document.execCommand('copy');
    input.remove();
    if (active) active.focus({preventScroll:true});
    if (!ok) { announce('剪贴板不可用，请选中文字复制'); return; }
  }
  announce(done);
}
// 每次打开都先显示公众号，避免相机同时识别两张二维码。
const accounts = document.querySelectorAll('.wechat-choices button');
function showAccount(id) {
  for (const button of accounts) {
    const cardId = button.getAttribute('aria-controls');
    button.setAttribute('aria-pressed',String(id === cardId));
    $id(cardId).hidden = id !== cardId;
  }
}
for (const button of accounts) button.addEventListener('click',()=>showAccount(button.getAttribute('aria-controls')));
$id('copy-contact').addEventListener('click',()=>copyText($id('wechat-id').textContent,'已复制交流微信号'));
const boundDialogs = new Set();
for (const button of document.querySelectorAll('[data-dialog]')) {
  const dialog = $id(button.dataset.dialog);
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-controls', dialog.id);
  button.addEventListener('click', event => {
    if (button.tagName === 'A' && (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !dialog.showModal)) return;
    event.preventDefault();
    if (dialog.id === 'wechat-dialog') showAccount('official-card');
    dialog.showModal();
    dialog.querySelector('.dialog-body').scrollTop = 0;
  });
  // 顶栏和页脚共用弹窗，关闭事件只绑定一次。
  if (boundDialogs.has(dialog)) continue;
  boundDialogs.add(dialog);
  dialog.addEventListener('close',()=>{
    const toast=dialog.querySelector('#toast');
    if (toast) {toast.hidden=true;document.body.append(toast)}
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const {top,left,bottom,right} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}
const returnButton = $id('top');
function watchScroll() { returnButton.hidden = scrollY < 750; }
window.addEventListener('scroll', watchScroll, {passive:true});
watchScroll();
returnButton.addEventListener('click', () => {
  window.scrollTo(0,0);
  document.querySelector('.wordmark').focus({preventScroll:true});
});

// 桌面与手机共享同一个原式，无需把 LaTeX 交给第三方渲染。
const reader=$id('formula-reader'), formulaPanel=reader.querySelector('.reader-math');
let formulaSize=0;
function setSize(change=0) {
  const math=formulaPanel.querySelector('math');
  if(!reader.open||!math)return;
  const base=Math.max(18,Math.min(innerWidth/27,32));
  const apply=s=>{formulaSize=s;math.style.fontSize=s+'px'};
  if(change===0) {
    apply(base);
    const content=math.getBoundingClientRect().width;
    if(content>0) apply(Math.max(15,Math.min(base,Math.floor(base*(formulaPanel.clientWidth-35)/content))));
  } else {
    apply(Math.max(14,Math.min(48,formulaSize+change*3)));
  }
  if(!change)formulaPanel.scrollLeft=0;
  reader.querySelector('.reader-more').hidden=formulaPanel.scrollWidth<=formulaPanel.clientWidth+1;
  reader.querySelector('[data-zoom="-1"]').disabled=formulaSize<=14;
  reader.querySelector('[data-zoom="1"]').disabled=formulaSize>=48;
}
function openFormula(m) {
  $id('reader-title').textContent=m.id+' · '+m.name;
  reader.querySelector('.reader-name').textContent=m.english;
  reader.querySelector('.reader-detail').textContent=(m.group==='single'?'F 为待评估图像。':'A 为红外图，B 为可见光图，F 为融合图。')+m.description;
  reader.querySelector('.reader-tex').textContent=m.tex;
  formulaPanel.innerHTML=m.math;
  reader.querySelector('.copy-math').onclick=()=>copyText(m.tex,'已复制 '+m.id+' 的 LaTeX');
  reader.showModal();
  reader.querySelector('.reader-body').scrollTop=0;
  setSize();
}
window.addEventListener('resize',()=>setSize());
reader.querySelectorAll('[data-zoom]').forEach(button=>button.onclick=()=>setSize(Number(button.dataset.zoom)));
reader.querySelector('[data-close-reader]').onclick=()=>reader.close();
reader.addEventListener('click',event=>{
  if(event.target!==reader)return;
  const box=reader.getBoundingClientRect();
  if (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom)reader.close();
});
