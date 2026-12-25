// 經典款式（白框 LED）：和示意圖逐點比對、設定、輪流顯示、跑馬燈長時間、字庫載不到、TDX 惡意資料
// 用法：node tests/led.js
const {chromium,open,ok,done,ROOT,LS,fs,path}=require('./lib'),os=require('os');
const led=o=>Object.assign({panel:'led',ctl:'manual',clockMode:'custom',clockStart:'2026-12-05T10:05',clockSpeed:0},o);
const lit=p=>p.waitForFunction(()=>LED.ready&&LED.strips[0].cols.some(x=>x));
// 某一列在 [起點, 寬] 範圍內：頭尾亮著的點、用到的顏色
const field=(p,row,x,w)=>p.evaluate(([row,x,w])=>{const s=LED.strips[row],on=[];for(let c=x;c<x+w;c++)if(s.cols[c])on.push(c);return{a:on[0],b:on[on.length-1],c:[...new Set(on.map(c=>s.clr[c]))].join()}},[row,x,w]);
const jobs={
async 示意圖(b){const p=await open(b,'&scenario=led1&freeze=1&bezel=0',{viewport:{width:1920,height:645}});await lit(p);await p.waitForTimeout(300);
  ok('照片情境的文字',await p.evaluate(()=>DOM.rows.map(r=>r.textContent).join('|')+DOM.track.textContent)==='418 台東 11:55 晚3分|6544 玉里 12:13 準 點海外求職小心詐騙，請撥打165');
  const shot=(await p.screenshot()).toString('base64'),spec=fs.readFileSync(path.join(ROOT,'docs/led-spec-preview.png')).toString('base64');await p.goto('about:blank');
  const d=await p.evaluate(async([a,c])=>{const L=async(s,o)=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const k=document.createElement('canvas');k.width=i.width;k.height=i.height;const x=k.getContext('2d');x.drawImage(i,-o,-o);return x.getImageData(0,0,k.width,k.height)};
    const A=await L(a,0),C=await L(c,16),col=(I,x,y)=>{const k=(Math.floor(y)*I.width+Math.floor(x))*4,[r,g,b]=I.data.slice(k,k+3);return Math.max(r,g,b)<170?0:r<120?1:g<120?3:2};
    let n=0,bad=0;for(const y0 of[157,312,468])for(let r=0;r<16;r++)for(let c=0;c<224;c++){const X=386+(c+.5)*6.55,Y=y0+(r+.5)*6.55,u=col(A,X,Y),v=col(C,X,Y);if(v)n++;if(u!==v)bad++}return{n,bad}},[shot,spec]);
  ok(`和示意圖比對 ${d.n} 個亮點，位置和顏色都相同`,d.n>1500&&!d.bad,d);ok('示意圖：沒有程式錯誤',!p.errs.length,p.errs)},
async 設定(b){const p=await open(b,'',{settings:{mode:'multi',station:'彰化'},viewport:{width:1500,height:900}}),reqs=[];
  ok('舊設定檔沒有看板樣式：維持新式',await p.evaluate(()=>S.panel+C().mode+!!DOM.led)==='barmultifalse');
  ok('新式看板不載入 LED 字庫',await p.evaluate(()=>!window.LED_FONT&&![...document.scripts].some(s=>/led-font/.test(s.src))));
  await p.evaluate(()=>openPanel(true));await p.selectOption('[data-k=panel]','led');await lit(p);
  ok('切到經典款式：兩列，只改看板、不動版型設定',await p.evaluate(()=>[S.mode,C().mode,DOM.rows.length,!!DOM.led].join())==='multi,platform,2,true');
  ok('用不到的設定藏起來',await p.evaluate(()=>['#rowMode','#rowLobbyF','#rowFont','#rowDotColor','#grpLang','#grpOpLang'].every(q=>$(q).classList.contains('hide'))&&!$('#rowPlat').classList.contains('hide')&&!$('#rowBoxPos').classList.contains('hide')));
  const x=()=>p.evaluate(()=>[parseFloat(DOM.track.style.left),parseFloat(DOM.clock.style.left)].join());const l=await x();await p.selectOption('[data-k=boxPos]','right');const r=await x();ok('月台欄移到右邊',l==='386,71'&&r==='67,1567',[l,r]);
  await p.locator('body').click({position:{x:40,y:40}});await p.keyboard.press('l');await p.waitForTimeout(600);ok('班次固定中文',/[\u4e00-\u9fff]/.test(await p.textContent('.rowin'))&&await p.evaluate(()=>LANG)==='zh');
  await p.reload();await lit(p);ok('重新整理後保留',await x()===r);
  await p.evaluate(()=>openPanel(true));await p.click('#tabs [data-tab=misc]');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]),f=path.join(os.tmpdir(),'pids-led.json');await dl.saveAs(f);
  await p.click('#btnReset');await p.waitForTimeout(200);ok('重設後回到新式',await p.evaluate(()=>S.panel+!!DOM.led+!!$('#track').style.transform)==='barfalsetrue');
  await p.setInputFiles('#fileImport',f);await lit(p);ok('匯出再匯入',await p.evaluate(()=>S.panel+S.mode+S.boxPos)==='ledmultiright');
  fs.writeFileSync(f,JSON.stringify({app:'tr-pids-simulator',panel:'<img src=x onerror=PWN=1>'}));await p.setInputFiles('#fileImport',f);await p.waitForTimeout(300);fs.unlinkSync(f);ok('不認得的樣式回到新式',await p.evaluate(()=>S.panel+(window.PWN||0))==='bar0');
  await p.click('#tabs [data-tab=trains]');await p.click('.seg label:nth-child(2)');await p.selectOption('#selPreset','led1');await lit(p);ok('載入經典款式場景',await p.evaluate(()=>S.panel+C().platform+DOM.rows[0].textContent)==='led2A418 台東 11:55 晚3分');
  await p.selectOption('#selPreset','photo5');await p.waitForTimeout(200);ok('載入照片 5 會換回新式',await p.evaluate(()=>S.panel+S.mode+!!DOM.led)==='barplatformfalse');
  ok('設定：沒有程式錯誤',!p.errs.length,p.errs)},
async 各欄(b){const man=(...a)=>led({man:a.map((o,i)=>Object.assign({t:'10:2'+i,no:'10'+i,type:'LOCAL',dest:'嘉義'},o))});
  let p=await open(b,'',{settings:man({st:'delay',d:3,dots:true},{})});await lit(p);let f=await field(p,0,176,48),g=await field(p,1,176,48);
  ok('晚 3 分靠右、準點靠左，都是黃字',f.a>=184&&f.b>=222&&f.c==='2'&&g.a>=176&&g.a<180&&g.b<216&&g.c==='2',[f,g]);
  f=await field(p,0,0,8);ok('進站圓點：黃色，在車次前面',f.a===0&&f.b===6&&f.c==='2',f);
  const s=new Set();for(let i=0;i<14;i++){s.add(await p.evaluate(()=>LED.strips[0].cols[3]));await p.waitForTimeout(110)}ok('進站圓點上下交替',s.size===2&&[...s].every(v=>v===127||v===127<<9),[...s]);
  const notes=o=>p.evaluate(o=>{S.man=[manClean(manNew(Object.assign({t:'10:20',no:'1',dest:'嘉義'},o)),new Set())];render(true);return ledNotes(LED.model[0]).map(n=>n[0]+n[1]+(ledText(n[0]).length<=48?'':'太寬')).join()},o);
  const got=[await notes({st:'delay',d:12}),await notes({st:'delay',d:120}),await notes({st:'cancel'}),await notes({st:'uncertain'}),await notes({via:'海'}),await notes({rmk:'本站終點'}),await notes({rmk:'-'})];
  ok('備註欄的各種寫法',got.join('|')==='晚12分y|晚120y|停 駛y|未 定y|準 點y,海線g|準 點y,本站y,終點y|準 點y',got);
  const pg=await p.evaluate(()=>[ledPages('長榮大學',56),ledPages('左營(舊城)',56),ledPages('一二三四五六七八九十十一',56),ledPages('科工館',56)].map(a=>a.join('/')));
  ok('放不下的字分頁，不切掉',pg.join('|')==='長榮/大學|左營(/舊城)|一二三/四五六/七八九/十十一|科工館',pg);
  ok('時鐘：前導零不顯示',await p.evaluate(()=>[ledClock('09:33'),ledClock('11:27'),ledClock('00:05')].map(s=>(s.match(/<path/g)||[]).length).join())==='3,4,3');
  ok('各欄：沒有程式錯誤',!p.errs.length,p.errs);
  p=await open(b,'',{settings:led({man:[]})});await p.waitForTimeout(800);ok('沒有班次：不出錯、跑馬燈照播',!p.errs.length&&await p.evaluate(()=>DOM.track.textContent.length>0&&!LED.strips[0].cols.some(x=>x)),p.errs)},
async 跑馬燈(b){const p=await open(b,'',{settings:{panel:'led',station:'臺北',platform:'3A',clockMode:'custom',clockStart:'2027-01-12T08:10',pCancel:20,tickSpeed:2000}});await lit(p);
  // 用最快速度跑 40 秒，捲過的距離等於預設速度將近 9 分鐘
  const r=await p.evaluate(()=>new Promise(done=>{let n=0,blank=0,maxGap=0,dist=0,items=0,px=null,last=performance.now(),t0=last,cost=[0,0];const seen=new Set(),paint=ledFrame;
    ledFrame=()=>{const a=performance.now();paint();cost[a-t0<20e3?0:1]+=performance.now()-a};
    const f=t=>{n++;maxGap=Math.max(maxGap,t-last);last=t;items=Math.max(items,TK.items.length);for(const i of TK.items)seen.add(i.el.textContent);let run=0,m=0;for(const c of LED.strips[2].cols){run=c?0:run+1;m=Math.max(m,run)}blank=Math.max(blank,m);
      if(px!=null&&TK.x<px)dist+=px-TK.x;px=TK.x;if(t-t0<40e3)requestAnimationFrame(f);else done({n,blank,maxGap,dist,items,dom:DOM.track.children.length,seen:seen.size,cost,all:[...seen]})};requestAnimationFrame(f)}));
  ok('一直在捲、中間不斷',r.dist>8000&&r.blank<=100,{捲動點數:r.dist,最長空白:r.blank});ok('不愈跑愈慢、不堆積',r.items<12&&r.dom<12&&r.cost[1]<r.cost[0]*1.5+50,{每20秒繪製毫秒:r.cost,同時幾則:r.items});
  const has=x=>r.all.some(t=>x.test(t));ok('報班次、停靠站、標語、停駛通告',has(/^第 \d+ 次　預定於 \d\d:\d\d 發車　本次列車.*終點站：/)&&has(/車次(準點|晚 \d+ 分) No\. \d+ will/)&&has(/沿途停靠站：/)&&has(/歡迎搭乘臺鐵/)&&has(/旅客須知/),r.all);
  ok('跑馬燈的字都在字庫裡',await p.evaluate(a=>[...new Set(a.join(''))].filter(c=>c!==' '&&!LED_DIGIT[c]&&!LED.font.has(c)).join(''),r.all)==='');ok('跑馬燈：沒有程式錯誤',!p.errs.length,p.errs)},
async 插播(b){const p=await open(b,'',{settings:led({man:[]})});await p.waitForFunction(()=>LED.ready);const c=x=>p.evaluate(x=>{tickerShow({t:'測試',c:x});ledFrame();return[...new Set([...LED.strips[2].clr].filter(Boolean))].join()},x);
  ok('插播字色：白、紅都是紅字，黃是黃字',[await c(''),await c('tk-red'),await c('tk-alert')].join('|')==='3|3|2');
  const r=await p.evaluate(()=>['堃','😀','é','\u200b','\ufe0f','Ａ'].map(ch=>ledGlyph(ch).length+(ledGlyph(ch).some(x=>x)?'有':'空')).join());ok('罕用字、表情符號也畫得出來',r==='16有,16有,8有,0空,0空,16有',r);ok('插播：沒有程式錯誤',!p.errs.length,p.errs)},
async 網站上(b){ // 用 https 開，檢查 CSP 允許自己的字庫檔；字庫載不到時改用網頁字型
  for(const miss of[false,true]){const log=[],setup=async c=>{await c.route('https://pids.test/**',r=>{const f=new URL(r.request().url()).pathname.slice(1);log.push(f);if(f==='led-font.js'&&miss)return r.fulfill({status:404,body:'x'});
      return f==='index.html'||f==='led-font.js'?r.fulfill({status:200,contentType:f.endsWith('js')?'text/javascript':'text/html',body:fs.readFileSync(path.join(ROOT,f))}):r.fulfill({status:404,body:''})})};
    const p=await open(b,'&panel=led',{url:'https://pids.test/index.html',setup});await lit(p);ok(miss?'字庫載不到：改用網頁字型，看板照樣顯示':'網站上：載入字庫',log.includes('led-font.js')&&await p.evaluate(()=>!!LED.font)===!miss&&!p.errs.length,[log,p.errs])}},
async 惡意資料(b){const E='<img src=x onerror="window.PWN=1">',p=await open(b,'&panel='+encodeURIComponent(E),{settings:led({manPlat:'"><b',man:[{t:'10:20',no:E,dest:E,rmk:E,stops:E}],msgs:[{zh:E,en:E,c:'w'}]})});await p.evaluate(()=>{S.panel='led';buildBoard()});await lit(p);await p.waitForTimeout(500);
  const r=await p.evaluate(()=>[!!window.PWN,document.querySelectorAll('#scr img').length]);ok('惡意文字只當純文字',!r[0]&&!r[1]&&!p.errs.length,[r,p.errs])}};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(jobs).map(([k,f])=>f(b).catch(e=>ok(k,false,e.message.slice(0,300)))));await b.close();done()})();
