// 設定面板、手動班表、跑馬燈、換頁、匯出匯入、舊設定檔、惡意設定檔
const {chromium,open,ok,done,LS,fs,path}=require('./lib'),os=require('os');
const rows=p=>p.evaluate(()=>boardModel(nowMs()).map(m=>({no:m.no,dest:m.dest,st:m.st.k,d:m.st.d,ad:m.ad})));
const jobs={
async 設定與手動(b){const p=await open(b,'',{viewport:{width:1500,height:900}});
  ok('一打開就有班次',(await p.evaluate(()=>[src(),DOM.rows.length])).join()==='sim,2');
  await p.keyboard.press('s');await p.click('.seg label:nth-child(2)');ok('切到手動',await p.evaluate(()=>src())==='manual');
  await p.click('#tabs [data-tab=trains]');const c='#manList .card[data-i="0"] ';
  await p.fill(c+'[data-f=dest]','花蓮');await p.selectOption(c+'[data-f=st]','delay');await p.fill(c+'[data-f=d]','7');await p.waitForTimeout(300);
  let r=(await rows(p))[0];ok('改終點和誤點',r.dest==='花蓮'&&r.st==='delay'&&r.d===7,r);
  await p.evaluate(()=>{LOCK.lang='en';setLang('en')});ok('英文頁自動帶英文站名',/Hualien/.test(await p.evaluate(()=>DOM.rows[0].textContent)));await p.evaluate(()=>{LOCK.lang=null});
  await p.locator('body').click({position:{x:50,y:50}});const n=await p.evaluate(()=>S.man.length);
  await p.keyboard.press('d');await p.waitForTimeout(150);ok('D 發車',await p.evaluate(()=>S.man.length)===n-1);
  await p.click('#tabs [data-tab=ops]');await p.click('#btnUndo');await p.waitForTimeout(150);ok('復原',await p.evaluate(()=>S.man.length)===n);
  await p.locator('body').click({position:{x:50,y:50}});const a=(await rows(p))[0].ad;await p.keyboard.press('a');await p.waitForTimeout(150);ok('A 切換進站圓點',(await rows(p))[0].ad===!a);
  await p.fill('#insText','測試插播');await p.click('#btnIns');await p.waitForTimeout(150);ok('插播',/測試插播/.test(await p.textContent('#track')));
  await p.click('#tabs [data-tab=trains]');await p.selectOption('#selPreset','photo1');await p.waitForTimeout(300);
  ok('載入照片 1',await p.evaluate(()=>S.station+C().platform+boardModel(nowMs()).map(m=>m.no+m.st.k))==='善化23713uncertain,3708cancel');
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
  await p.selectOption('[data-k=boxPos]','right');const r=await x();ok('月台號碼左上、右上',l<100&&r>1700,[l,r]);await p.reload();await p.waitForTimeout(500);ok('重新整理後保留',await x()===r)},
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
