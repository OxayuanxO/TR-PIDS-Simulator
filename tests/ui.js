// 設定面板、手動班表、跑馬燈、換頁、匯出匯入、舊設定檔、惡意設定檔
const {chromium,open,ok,done,pick,LS,fs,path}=require('./lib'),os=require('os');
const rows=p=>p.evaluate(()=>boardModel(nowMs()).map(m=>({no:m.no,dest:m.dest,st:m.st.k,d:m.st.d,ad:m.ad})));
const jobs={
async 選看板與車站(b){const p=await open(b,'',{viewport:{width:1280,height:800},settings:{clockMode:'custom',clockStart:'2027-01-12T08:10'}});await p.keyboard.press('s');
  const got=[];for(const v of['bar/lobby','bar/multi','led/platform','led/lobby','bar/platform']){await pick(p,'board',v);await p.waitForTimeout(150);got.push(await p.evaluate(()=>[S.panel,S.mode,DOM.rows.length,...['#rowPlat','#rowLobbyF','#rowBoxPos','#grpLang','#rowFont'].map(q=>+!$(q).classList.contains('hide'))].join()))}
  ok('五種看板：列數和對應的設定',got.join('|')==='bar,lobby,2,0,1,0,1,1|bar,multi,8,0,0,0,1,1|led,platform,2,1,0,1,1,0|led,lobby,5,0,1,0,1,0|bar,platform,2,1,0,1,1,1',got);
  const st=async(t,k)=>{await p.click('#stFind');await p.fill('#stFind',t);for(const x of k)await p.keyboard.press(x);await p.waitForTimeout(80);return p.evaluate(()=>S.station+'/'+$('#stFind').value+'/'+$('#stList').hidden)};
  const s=[await st('台中',['Enter']),await st('hualien',['Enter']),await st('1000',['Enter']),await st('不存在的站',['Enter','Escape']),await st('',['ArrowDown','Enter']),await st('高雄',['Escape'])];
  ok('找車站：站名、英文、站碼、上下鍵、取消',s[0]==='臺中/臺中 Taichung/true'&&s[1]==='花蓮/花蓮 Hualien/true'&&s[2]==='臺北/臺北 Taipei/true'&&s[3]===s[2]&&!s[4].startsWith('臺北')&&s[4].endsWith('/true')&&s[5]===s[4],s);
  await p.click('#stFind');await p.click('#stList [data-n="嘉義"]');ok('從清單點選車站',await p.evaluate(()=>S.station)==='嘉義');
  await p.click('#tabs [data-tab=trains]');await pick(p,'source','manual');await p.fill('#manList .card[data-i="0"] [data-f=no]','777');const n=await p.evaluate(()=>S.man.length);
  await p.click('#manList .card[data-i="0"] [data-m=more]');await p.click('#manList .card[data-i="0"] [data-m=down]');ok('下移',await p.evaluate(()=>S.man[1].no)==='777');
  await p.click('#btnManClear');const z=await p.evaluate(()=>S.man.length);await p.click('#btnToast');ok('清除班表可以復原',!z&&await p.evaluate(()=>S.man.length)===n);
  await p.click('#btnManCopy');await p.waitForTimeout(200);ok('複製自動看板的班次',await p.evaluate(()=>S.man.length>0&&S.man.every(r=>r.no!=='777')));
  await p.click('#tabs [data-tab=ops]');await p.click('#opRows .oprow:nth-child(2)');await p.click('[data-op=d5]');await p.waitForTimeout(150);ok('操作：選第二班、晚 5 分',(await rows(p))[1].d>=5,await rows(p));
  const op=()=>p.evaluate(()=>panel.classList.contains('open')),k=[];await p.click('#insText');await p.keyboard.type('sf');k.push(await op());await p.keyboard.press('Escape');k.push(await op());await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('s');await p.click('#tabs [data-tab=board]');
  await pick(p,'boxPos','right');await p.keyboard.press('s');k.push(await op());await p.keyboard.press('s');await p.click('#stFind');await p.keyboard.press('Escape');k.push(await op());await p.keyboard.press('Escape');k.push(await op());
  ok('打字時不觸發快捷鍵，點過按鈕後照樣能用，Esc 先關清單再關面板',k.join()==='true,false,false,true,false'&&await p.evaluate(()=>$('#insText').value)==='sf',k);
  ok('選看板與車站：沒有程式錯誤',!p.errs.length,p.errs)},
async 面板版面(b){const bad=[];let n=0;
  await Promise.all([[1920,1080],[1280,720],[1024,768],[768,1024],[844,390],[667,375],[390,844],[360,640]].map(async([w,h])=>{const p=await open(b,'',{viewport:{width:w,height:h},settings:{clockMode:'custom',clockStart:'2027-01-12T08:10',msgs:[{zh:'測試',en:'Test',c:'y'}]}});await p.evaluate(()=>openPanel(true));
    for(const o of[{panel:'bar',mode:'platform',ctl:'auto',src:'sim'},{panel:'led',mode:'lobby',ctl:'manual'},{panel:'bar',mode:'multi',ctl:'auto',src:'tdx',tdxAuth:'key'},{panel:'led',mode:'platform',ctl:'auto',src:'sim'},{panel:'bar',mode:'lobby',lobbyFilter:'plat'}]){
      const r=await p.evaluate(o=>{Object.assign(S,o);if(S.man[1])S.man[1].st='delay';buildBoard();const out=[];for(const t of['board','trains','ops','tick','misc']){TAB=t;syncPanel();for(const x of $$('.card .more',panel))x.classList.remove('hide');
        const B=$('.body',panel),P=panel.getBoundingClientRect(),F=DOM.scr.getBoundingClientRect();
        if(B.scrollWidth>B.clientWidth)out.push(t+' 橫向超出');
        if(F.width<100||(F.right>P.left+1&&F.bottom>P.top+1)||F.left<-1||F.top<-1)out.push(t+' 看板被蓋住 '+[F.left,F.top,F.right,F.bottom,P.left,P.top].map(Math.round));
        for(const e of $$('button,select,textarea,input,.seg span,.chips span,.k,h2',panel)){const q=e.getBoundingClientRect();if(!q.width||e.type==='radio')continue;const id=e.id||e.dataset.k||e.dataset.f||e.textContent;
          if(q.right>P.right+1||q.left<P.left-1)out.push(t+' 超出面板 '+id);if(e.scrollWidth>e.clientWidth+2&&e.matches('button,span'))out.push(t+' 字放不下 '+id);
          if(e.matches('button')&&!e.dataset.scene&&!e.closest('nav')&&q.height>40)out.push(t+' 按鈕折行 '+id);
          if(e.matches('select,textarea,input')&&!(e.labels&&e.labels.length)&&!e.getAttribute('aria-label'))out.push(t+' 沒有名稱 '+id)}}
        return out},o);n+=5;bad.push(...r.map(x=>w+'×'+h+' '+o.panel+'/'+o.mode+' '+x))}
    bad.push(...p.errs)}));
  ok(`面板在 8 種螢幕、${n} 個畫面：不蓋住看板、不超出、每個欄位都有名稱`,!bad.length,[...new Set(bad)].slice(0,12))},
async 離開照片情境(b){const p=await open(b,'&scenario=photo5&freeze=1');await p.evaluate(()=>openPanel(true));const v=await p.isVisible('#noteScenUrl');await p.click('#btnScenOut');await p.waitForURL(u=>!u.search.includes('scenario'));await p.waitForTimeout(500);
  ok('網址指定照片情境：面板會說明，按一下就離開',v&&await p.evaluate(()=>src())==='sim')},
async 設定與手動(b){const p=await open(b,'',{viewport:{width:1500,height:900}});
  ok('一打開就有班次',(await p.evaluate(()=>[src(),DOM.rows.length])).join()==='sim,2');
  await p.keyboard.press('s');await p.click('#tabs [data-tab=trains]');await pick(p,'source','manual');ok('切到手動',await p.evaluate(()=>src())==='manual');
  const c='#manList .card[data-i="0"] ';
  await p.fill(c+'[data-f=dest]','花蓮');await p.selectOption(c+'[data-f=st]','delay');await p.fill(c+'[data-f=d]','7');await p.waitForTimeout(300);
  let r=(await rows(p))[0];ok('改終點和誤點',r.dest==='花蓮'&&r.st==='delay'&&r.d===7,r);
  await p.evaluate(()=>{LOCK.lang='en';setLang('en')});ok('英文頁自動帶英文站名',/Hualien/.test(await p.evaluate(()=>DOM.rows[0].textContent)));await p.evaluate(()=>{LOCK.lang=null});
  await p.locator('body').click({position:{x:50,y:50}});const n=await p.evaluate(()=>S.man.length);
  await p.keyboard.press('d');await p.waitForTimeout(150);ok('D 發車',await p.evaluate(()=>S.man.length)===n-1);
  await p.click('#tabs [data-tab=ops]');await p.click('#btnUndo');await p.waitForTimeout(150);ok('復原',await p.evaluate(()=>S.man.length)===n);
  await p.locator('body').click({position:{x:50,y:50}});const a=(await rows(p))[0].ad;await p.keyboard.press('a');await p.waitForTimeout(150);ok('A 切換進站圓點',(await rows(p))[0].ad===!a);
  await p.fill('#insText','測試插播');await p.click('#btnIns');await p.waitForTimeout(150);ok('插播',/測試插播/.test(await p.textContent('#track')));
  await p.click('#tabs [data-tab=misc]');await p.click('[data-scene=photo1]');await p.waitForTimeout(300);
  ok('載入照片 1',await p.evaluate(()=>S.station+C().platform+boardModel(nowMs()).map(m=>m.no+m.st.k))==='善化23713uncertain,3708cancel');
  await p.click('#btnToast');await p.waitForTimeout(200);ok('載入場景可以復原',await p.evaluate(()=>S.station+S.man.length)==='臺南'+n);await p.click('[data-scene=photo1]');
  await p.click('#tabs [data-tab=tick]');await p.click('#btnMsgAdd');await p.fill('#msgList .card[data-i="0"] textarea[data-g=zh]','我的訊息');await p.uncheck('#bltList input[data-b=market]');
  await p.click('#tabs [data-tab=misc]');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]),f=path.join(os.tmpdir(),'pids-export.json');await dl.saveAs(f);
  ok('匯出檔沒有金鑰',!/secret/i.test(fs.readFileSync(f,'utf8')));
  await p.click('#btnReset');await p.waitForTimeout(250);ok('重設',await p.evaluate(()=>S.ctl+S.msgs.length)==='auto0');
  await p.setInputFiles('#fileImport',f);await p.waitForTimeout(400);ok('匯入',await p.evaluate(()=>S.ctl+S.msgs[0].zh+S.msgOff)==='manual我的訊息market');
  fs.writeFileSync(f,JSON.stringify({app:'tr-pids-simulator',ctl:'manual',station:'<img src=x onerror=PWN=1>',manPlat:'"><script>',boxPos:'<x>',tickSpeed:1e12,zhSec:-5,
    man:[{t:'25:99',no:'<b>1</b>',type:'NOPE',dest:'<img src=x onerror=window.PWN=1>',st:'weird',stops:'<svg onload=window.PWN=2>',rmk:'<i>'}],msgs:[{zh:'<img src=x onerror=window.PWN=3>',c:'</span><script>'}]}));
  await p.setInputFiles('#fileImport',f);await p.waitForTimeout(700);fs.unlinkSync(f);
  const e=await p.evaluate(()=>({pwn:window.PWN||0,img:document.querySelectorAll('#scr img,#panel img').length,st:S.station,box:S.boxPos,sp:S.tickSpeed,z:S.zhSec}));ok('惡意設定檔當純文字、數值拉回範圍',!e.pwn&&!e.img&&e.st==='臺南'&&e.box==='left'&&e.sp===2000&&e.z===0,e);
  ok('設定面板：沒有程式錯誤',!p.errs.length,p.errs)},
async 舊設定(b){const p=await open(b,'',{settings:{station:'善化',platform:'1',ticker:'第一則\n歡迎搭乘臺鐵列車，候車時請站在黃色警戒線後方，列車進站時請勿跨越，上下車請留意月台間隙。',fx:'fade'}});
  ok('舊設定檔轉換',await p.evaluate(()=>S.station+S.platform+S.msgs.map(m=>m.zh)+('fx' in S))==='善化1第一則false',await p.evaluate(()=>S.msgs));
  const q=await open(b,'&scenario=photo5&freeze=1',{settings:{boxPos:'right'}});ok('照片情境不受月台號碼位置影響',await q.evaluate(()=>parseFloat(DOM.pbox.style.left))<100);
  ok('舊設定：沒有程式錯誤',!p.errs.length&&!q.errs.length)},
async 月台號碼位置(b){const p=await open(b,'',{settings:{mode:'platform'}});await p.evaluate(()=>openPanel(true));const x=()=>p.evaluate(()=>parseFloat(DOM.pbox.style.left)),l=await x();
  await pick(p,'boxPos','right');const r=await x();ok('月台號碼左上、右上',l<100&&r>1700,[l,r]);await p.reload();await p.waitForTimeout(500);ok('重新整理後保留',await x()===r)},
async 排序(b){const p=await open(b,'',{settings:{ctl:'manual',manClock:true,mode:'platform',clockMode:'custom',clockStart:'2026-12-05T10:05',clockSpeed:0,
    man:[{t:'10:10',no:'B',type:'LOCAL',dest:'嘉義'},{t:'10:00',no:'A',type:'LOCAL',dest:'潮州',st:'delay',d:30},{t:'09:55',no:'C',type:'LOCAL',dest:'沙崙',st:'uncertain'}]}});
  ok('依表定時間排序，未定的不排第一',(await rows(p)).map(r=>r.no).join()==='A,C',await rows(p))},
async 換頁(b){const p=await open(b,'',{settings:{mode:'platform',station:'臺南'}}),t0=Date.now(),sw=[];let last=await p.evaluate(()=>LANG),x0=null,still=0;
  while(Date.now()-t0<19e3){await p.waitForTimeout(250);const[l,x]=await p.evaluate(()=>[LANG,TK.x+TK.items.length]);if(l!==last){sw.push((Date.now()-t0)/1000);last=l}if(x===x0)still++;x0=x}
  ok('中英文每 8 秒換一次',sw.length>=2&&Math.abs(sw[1]-sw[0]-8)<.7,sw);ok('跑馬燈一直在捲',!still,still)},
async 停靠站捲完才換頁(b){const p=await open(b,'',{viewport:{width:1948,height:1108},settings:{mode:'multi',station:'臺南',zhSec:3,enSec:3,clockMode:'custom',clockStart:'2027-01-12T08:10',clockSpeed:0}});
  await p.waitForTimeout(800);const need=await p.evaluate(()=>Math.max(...[...STOPS.values()].map(s=>s.dur))/1000),t0=Date.now(),l=await p.evaluate(()=>LANG);
  while(await p.evaluate(()=>LANG)===l&&Date.now()-t0<60e3)await p.waitForTimeout(200);const w=(Date.now()-t0)/1000+.8;ok('多列看板等停靠站捲完一輪',w>=need-1&&w<need+3,{need,w})}};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(jobs).map(([k,f])=>f(b).catch(e=>ok(k,false,e.message.slice(0,300)))));await b.close();done()})();
