(() => {
  'use strict';
  const key='mmif-metrics.appearance.v1';
  function apply(choice){
    const night=choice==='night';
    document.documentElement.dataset.theme=night?'night':'day';
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=night?'#0c162b':'#fafdff';
    for(const toggle of document.querySelectorAll('.appearance')) {
      const label=night?'切换日间模式':'切换夜间模式';
      toggle.title=label;
      toggle.setAttribute('aria-label',label);
    }
  }
  function restore(){
    let choice;
    try { choice=localStorage.getItem(key); } catch {}
    apply(choice);
  }
  restore();
  // 只预加载当前外观需要的风景图，计算台等打开弹窗时再读取。
  if(document.querySelector('link[rel=canonical]')?.href.endsWith('/Metrics/')){
    const hero=document.createElement('link');
    hero.rel='preload';hero.as='image';hero.fetchPriority='high';
    hero.href='assets/'+(document.documentElement.dataset.theme==='night'?'observatory-night':'observatory')+'.webp';
    document.head.append(hero);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    apply(document.documentElement.dataset.theme);
    for(const toggle of document.querySelectorAll('.appearance')) toggle.addEventListener('click',()=>{
      const current=document.documentElement.dataset.theme;
      const next=current==='night'?'day':'night';
      apply(next);
      try { localStorage.setItem(key,next); } catch {}
    });
  });
  addEventListener('storage',event=>{if(event.key===key||event.key===null)restore()});
  // 从浏览器的前进后退缓存恢复时，另一页可能已经换了外观。
  addEventListener('pageshow',event=>{if(event.persisted)restore()});
})();
