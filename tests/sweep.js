// 每一站 × 每種版型 × 中英文，再加經典款式：沒有錯誤、沒有 undefined、英文頁沒有漏翻、字不超出欄位、點陣字庫沒有缺字
// 用法：node tests/sweep.js
const {chromium,open,ok,done}=require('./lib'),N=4;
(async()=>{const b=await chromium.launch();
const part=async i=>{const p=await open(b,'&time=2027-01-12T08:10',{viewport:{width:1948,height:1108}});await p.evaluate(()=>document.fonts.ready);
  await p.evaluate(()=>ledLoad());await p.waitForFunction(()=>LED.ready);
  const r=await p.evaluate(([i,N])=>{let boards=0,cells=0;const bad=[],names=Object.keys(ST).filter((_,k)=>k%N===i);
    for(const n of names){S.station=n;S.platform='';S.lobbyPlat='';sanitizeS();
      for(const mode of['multi','platform','lobby'])for(const f of mode==='lobby'?['all','N','S','plat']:['all'])for(const l of['zh','en']){S.mode=mode;S.lobbyFilter=f;LANG=l;buildBoard();boards++;
        if(/undefined|NaN|null/.test(DOM.scr.innerText))bad.push([n,mode,l,'undefined']);
        if(l==='en'){const z=DOM.rows.map(x=>x.innerText).join(' ').match(/[\u4e00-\u9fff]+/);if(z)bad.push([n,mode,'英文頁有中文',z[0]])}
        for(const c of DOM.scr.querySelectorAll('.fit')){const s=c.firstElementChild;if(!s)continue;cells++;const a=c.getBoundingClientRect(),q=s.getBoundingClientRect();
          if(q.right>a.right+3||q.left<a.left-3)bad.push([n,mode,l,'超出欄位',s.textContent]);
          const k=/scaleX\(([\d.]+)/.exec(s.style.transform);if(k&&+k[1]<.55)bad.push([n,mode,l,'壓得太扁',s.textContent])}}
      S.panel='led';LANG='zh';buildBoard();boards++;
      {const say=[ledInfo(0),ledInfo(1),stopsMsgs('zh'),stopsMsgs('en'),alertMsgs()].flat().map(x=>x.t).join(),all=DOM.rows.map(x=>x.textContent).join(' ')+say;
        if(!LED.font)bad.push(['LED 字庫沒有載入']);if(/undefined|NaN|null/.test(all))bad.push([n,'經典款式','undefined',all]);
        for(const c of all)if(!/\s/.test(c)&&!LED_DIGIT[c]&&!LED.font.has(c))bad.push([n,'經典款式','字庫沒有',c]);
        for(const m of LED.model)for(const [t,w] of [[m.no,56],[ledDest(m),56],[m.time,56],...ledNotes(m).map(x=>[x[0],48])]){cells++;if(ledPages(t,w).length>1)bad.push([n,'經典款式','一頁放不下',t])}}
      S.panel='bar';buildBoard();
      if(/undefined|NaN/.test([...stopsMsgs('zh'),...stopsMsgs('en')].map(x=>x.t).join()))bad.push([n,'跑馬燈'])}
    return{n:names.length,boards,cells,bad}},[i,N]);return{...r,errs:p.errs}};
const R=await Promise.all([...Array(N).keys()].map(part)),bad=R.flatMap(r=>r.bad);
const sum=k=>R.reduce((a,r)=>a+r[k],0);ok(`${sum('n')} 站、${sum('boards')} 個畫面、${sum('cells')} 個欄位`,!bad.length,bad.slice(0,20));ok('沒有程式錯誤',!R.some(r=>r.errs.length),R.flatMap(r=>r.errs).slice(0,5));await b.close();done()})();
