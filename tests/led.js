// 經典看板（白框 LED）：月台型和示意圖逐點比對、大廳型的欄位、設定、輪流顯示、跑馬燈長時間、字庫載不到、TDX 惡意資料
// 用法：node tests/led.js
const {chromium,open,ok,done,pick,ROOT,LS,fs,path}=require('./lib'),os=require('os');
const led=o=>Object.assign({panel:'led',ctl:'manual',clockMode:'custom',clockStart:'2026-12-05T10:05',clockSpeed:0,enSec:0},o);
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
  await p.evaluate(()=>{S.panel='led';buildBoard()});ok('舊設定檔的經典看板配大型多列：當作月台型',await p.evaluate(()=>[S.mode,C().mode,DOM.rows.length].join())==='multi,platform,2');
  await p.evaluate(()=>{S.panel='bar';buildBoard();openPanel(true)});await pick(p,'board','led/platform');await lit(p);
  ok('切到經典月台型：兩列',await p.evaluate(()=>[S.mode,C().mode,DOM.rows.length,!!DOM.led].join())==='platform,platform,2,true');
  ok('用不到的設定藏起來',await p.evaluate(()=>['#rowLobbyF','#rowLobbyP','#rowFont','#rowDotColor'].every(q=>$(q).classList.contains('hide'))&&['#grpLang','#grpOpLang','#grpLed'].every(q=>!$(q).classList.contains('hide'))&&!$('#rowPlat').classList.contains('hide')&&!$('#rowBoxPos').classList.contains('hide')));
  const x=()=>p.evaluate(()=>[parseFloat(DOM.track.style.left),parseFloat(DOM.clock.style.left)].join());const l=await x();await pick(p,'boxPos','right');const r=await x();ok('月台欄移到右邊',l==='386,71'&&r==='67,1567',[l,r]);
  await p.locator('body').click({position:{x:40,y:40}});await p.keyboard.press('l');await p.waitForTimeout(600);ok('L 鍵換到英文頁',!/[\u4e00-\u9fff]/.test(await p.textContent('.rowin'))&&await p.evaluate(()=>LANG)==='en');
  await p.reload();await lit(p);ok('重新整理後保留',await x()===r);
  await p.evaluate(()=>openPanel(true));await p.click('#tabs [data-tab=misc]');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnExport')]),f=path.join(os.tmpdir(),'pids-led.json');await dl.saveAs(f);
  await p.click('#btnReset');await p.waitForTimeout(200);ok('重設後回到新式',await p.evaluate(()=>S.panel+!!DOM.led+!!$('#track').style.transform)==='barfalsetrue');
  await p.setInputFiles('#fileImport',f);await lit(p);ok('匯出再匯入',await p.evaluate(()=>S.panel+S.mode+S.boxPos)==='ledplatformright');
  fs.writeFileSync(f,JSON.stringify({app:'tr-pids-simulator',panel:'<img src=x onerror=PWN=1>'}));await p.setInputFiles('#fileImport',f);await p.waitForTimeout(300);fs.unlinkSync(f);ok('不認得的樣式回到新式',await p.evaluate(()=>S.panel+(window.PWN||0))==='bar0');
  await p.click('[data-scene=led1]');await lit(p);ok('載入經典看板場景',await p.evaluate(()=>S.panel+C().platform+DOM.rows[0].textContent)==='led2A418 台東 11:55 晚3分');
  await p.click('[data-scene=led2]');await lit(p);ok('載入大廳型場景',await p.evaluate(()=>S.panel+C().mode+C().lobbyFilter+DOM.rows.length)==='ledlobbyN5');
  await p.click('[data-scene=photo5]');await p.waitForTimeout(200);ok('載入照片 5 會換回新式',await p.evaluate(()=>S.panel+S.mode+!!DOM.led)==='barplatformfalse');
  ok('設定：沒有程式錯誤',!p.errs.length,p.errs)},
async 大廳型(b){let p=await open(b,'&scenario=led2&freeze=1',{viewport:{width:1948,height:926}});await lit(p);await p.waitForTimeout(300);
  const txt=await p.evaluate(()=>DOM.rows.map(r=>r.textContent.trim().replace(/\s+/g,' ')).join('|'));
  ok('大廳型照片情境的文字',txt==='136 南港 山線 普悠瑪 17:25 2A 晚6分|2234 基隆 山線 區間 17:33 2A 晚6分|2623 豐原 山線 區間 17:39 2A 晚7分|2042 七堵 山線 區間快 17:51 2A 晚4分|148 七堵 山線 新自強 17:56 2A 準 點',txt);
  // 照片量到的欄位位置：車次 8、開往在 48～96 置中、經由 104、車種在 144～192 置中、時間 200、月台 248、備註靠左 272 或靠右到 319
  const F=[];for(const[x,w]of[[0,8],[8,40],[48,48],[104,32],[144,48],[200,40],[248,24],[272,48]])F.push(await field(p,1,x,w));
  ok('大廳型的欄位位置和顏色',F.map(f=>f.c).join('|')==='|1|2|1|3|1|3|2'&&F[1].a>=8&&F[1].a<=10&&F[2].a>=56&&F[2].b<=88&&F[3].a>=104&&F[3].b<=136&&F[4].a>=152&&F[4].b<=184&&F[5].a<=202&&F[6].a<=250&&F[7].b>=317,F);
  ok('大廳型：準點靠左、進站圓點是紅色',(await field(p,4,272,48)).a<276&&(await field(p,0,0,8)).c==='3');
  ok('大廳型照片情境：沒有程式錯誤',!p.errs.length,p.errs);
  p=await open(b,'',{settings:{panel:'led',mode:'lobby',station:'臺南',lobbyFilter:'all',clockMode:'custom',clockStart:'2027-01-12T08:10'},viewport:{width:1500,height:900}});await lit(p);await p.evaluate(()=>openPanel(true));
  const dir=()=>p.evaluate(()=>[C().lobbyFilter,DOM.scr.textContent.includes('South'),LED.model.map(m=>m.dest).join()]);const n=await dir();await pick(p,'lobbyFilter','S');await p.waitForTimeout(200);const s=await dir();
  ok('切換北上、南下：班次和牌子都換',n[0]==='N'&&!n[1]&&s[0]==='S'&&s[1]&&n[2]!==s[2],[n,s]);
  const via=await p.evaluate(()=>[['2623','臺中'],['2623','清水'],['2600','臺中'],['2600','沙鹿']].map(([no,n])=>{const r=RUNS.find(r=>r.no===no),a=r.st.slice(r.st.indexOf(n));return lineAhead(a,r.line)+southAt(n,a[1],r.dir)}).join());
  ok('成追線的車：過了成追線寫接下來的山線或海線，方向看實際往哪開',via==='山0,成追1,成追1,海0',via);
  await pick(p,'board','bar/lobby');await p.waitForTimeout(150);ok('換回新式大廳型',await p.evaluate(()=>S.panel+C().mode+DOM.rows.length+!!DOM.led)==='barlobby2false');
  await pick(p,'board','led/lobby');await p.waitForTimeout(150);await pick(p,'board','led/platform');await lit(p);ok('兩種經典看板互換',await p.evaluate(()=>[LED.L===LLED,LED.strips.length,LED.strips[0].cols.length].join())==='true,3,224');
  ok('切換方向：沒有程式錯誤',!p.errs.length,p.errs)},
async 英文頁(b){const F=[];
  for(const[s,want]of[['led1','418 Taitung 11:55 Delay 3 min|6544 Yuli 12:13 On Time'],['led2','136 Nangang Mtn. Puyuma 17:25 2A Delay 6|2234 Keelung Mtn. Local 17:33 2A Delay 6|2623 Fengyuan Mtn. Local 17:39 2A Delay 7|2042 Qidu Mtn. Fast Local 17:51 2A Delay 4|148 Qidu Mtn. T.C.3000 17:56 2A On Time']]){
    const p=await open(b,`&scenario=${s}&freeze=1&lang=en`);await lit(p);const t=await p.evaluate(()=>DOM.rows.map(r=>r.textContent).join('|'));ok(`英文頁的文字：${s}`,t===want,t);if(p.errs.length)F.push(p.errs)}
  const man=(...a)=>led({man:a.map((o,i)=>Object.assign({t:'10:2'+i,no:'10'+i,type:'LOCAL',dest:'嘉義'},o))});
  let p=await open(b,'&lang=en',{settings:man({dest:'新左營',st:'delay',d:45},{dest:'長榮大學',st:'delay',d:120})});await lit(p);
  const f=[await field(p,0,40,80),await field(p,0,160,64)];ok('長站名往旁邊的空位挪，不碰到時間；誤點靠右',f[0].b<118&&f[0].a>42&&f[1].a>160&&f[1].b===222,f);
  const w=await p.evaluate(()=>[ledWords('Chang Jung Christian University',74),ledWords('Chengzhui',35),ledWords('South-Link',35),ledWords('A',10),ledWords('',10)].map(a=>a.join('/')).join('|'));ok('英文放不下時在空格或連字號分頁',w==='Chang Jung/Christian/University|Cheng-/zhui|South-/Link|A|',w);
  ok('誤點 100 分以上不寫 min',/Delay 45 min/.test(await p.textContent('.rowin'))&&/Delay 120$/.test(await p.evaluate(()=>DOM.rows[1].textContent)));if(p.errs.length)F.push(p.errs);
  // 秒數設 2 秒，但第一班有山線（輪流顯示兩頁、每頁 4 秒）：要等兩頁都播完才換
  p=await open(b,'',{settings:led({zhSec:2,enSec:2,man:[{t:'10:20',no:'1',type:'LOCAL',dest:'嘉義',via:'山'}]})});await lit(p);const at=[];let last=await p.evaluate(()=>LANG);const t0=Date.now();
  while(at.length<3&&Date.now()-t0<30e3){await p.waitForTimeout(100);const l=await p.evaluate(()=>LANG);if(l!==last){at.push((Date.now()-t0)/1000);last=l}}
  ok('中英文輪流換頁，分段的字播完才換',at.length===3&&Math.abs(at[2]-at[1]-8)<.7&&Math.abs(at[1]-at[0]-8)<.7,at);
  await p.evaluate(()=>{S.man[0].via='';render(true);pageStart=Date.now();LANG='zh'});const t1=Date.now();await p.waitForFunction(()=>LANG==='en');const d=Date.now()-t1;ok('沒有分段時照每頁的底限換',d>3500&&d<4700,d);
  if(p.errs.length)F.push(p.errs);ok('英文頁：沒有程式錯誤',!F.length,F)},
async 外觀(b){const p=await open(b,'',{settings:led({mode:'lobby',man:[{t:'10:20',no:'12',type:'TC',dest:'嘉義',plat:'2A',dots:true},{t:'10:30',no:'13',type:'TC',dest:'嘉義',plat:'2A',st:'delay',d:3}]}),viewport:{width:1280,height:900}});await lit(p);await p.evaluate(()=>openPanel(true));
  const c=async(row,x,w)=>(await field(p,row,x,w)).c,all=async()=>[await c(0,0,8),await c(0,8,40),await c(0,48,48),await c(0,144,48),await c(0,200,40),await c(0,248,24),await c(0,272,48),await c(1,272,48)].join('');
  const a0=await all();const it=await p.evaluate(()=>{window.EL=TK.items[0].el;return DOM.scr===document.querySelector('#scr')});
  await p.click('#panel label:has([data-look=dot][value=g])');for(const k of['time','plat','late'])await p.click(`#ledClrs [data-lk=${k}]`);await p.click('#ledClrs [data-lk=tick]');await p.waitForTimeout(700);const a1=await all();
  ok('改圓點和各欄的顏色，馬上生效',a0==='31231322'&&a1==='11232123',[a0,a1]);
  ok('改外觀時跑馬燈不從頭播',it&&await p.evaluate(()=>TK.items.some(i=>i.el===EL)||!EL.isConnected&&TK.x<0));
  ok('跑馬燈改成綠字以外時通告仍分得出來',await p.evaluate(()=>[ledTickClr(LLEDL,{ledLook:{}}),ledTickClr(LLEDL,{ledLook:{'lobby.tick':'y'}}),ledTickClr(LLEDL,{ledLook:{'lobby.tick':'g'}})].map(a=>a.join('')).join())==='ry,yr,gy');
  const dots=()=>p.evaluate(()=>DOM.clock.querySelectorAll('circle').length+(DOM.clock.querySelector('.blink')?'閃':''));const q=[await dots()];for(const v of['off','blink']){await p.click(`#panel label:has([data-look=colon][value=${v}])`);q.push(await dots())}ok('時鐘冒號：亮、不亮、閃爍',q.join()==='2,0,2閃',q);
  await pick(p,'ledPanel','gray');await p.click('[data-k=ledGlow]');ok('面板顏色和光暈',await p.evaluate(()=>getComputedStyle(DOM.scr).backgroundColor+DOM.scr.classList.contains('noglow')+LED.halo)==='rgb(198, 200, 201)truefalse');
  await pick(p,'board','led/platform');await lit(p);ok('月台型的字色分開記',await p.evaluate(()=>[ledLook('dot'),ledLook('time'),ledLook('colon'),S.ledPanel].join())==='y,g,off,gray');
  await p.reload();await lit(p);ok('重新整理後保留',await p.evaluate(()=>S.ledLook['lobby.dot']+S.ledPanel+S.ledGlow)==='ggrayfalse');
  await p.evaluate(()=>openPanel(true));await pick(p,'board','led/lobby');await p.click('#btnLedReset');const r=await p.evaluate(()=>JSON.stringify(S.ledLook)+S.ledPanel+S.ledGlow);await p.click('#btnToast');ok('恢復照片的樣子，也可以復原',r==='{}beigetrue'&&await p.evaluate(()=>S.ledLook['lobby.dot']+S.ledPanel)==='ggray',r);
  ok('外觀：沒有程式錯誤',!p.errs.length,p.errs);
  const e=await open(b,'',{settings:led({ledLook:{'lobby.dot':'<img>','lobby.colon':'g','platform.time':'r','platform.colon':'on',__proto__x:1,'x.y':'g'},ledPanel:'"><i>',ledGlow:'x'})});ok('不認得的外觀設定會丟掉',await e.evaluate(()=>JSON.stringify(S.ledLook)+S.ledPanel+S.ledGlow)==='{"platform.time":"r","platform.colon":"on"}beigetrue'&&!e.errs.length,await e.evaluate(()=>S.ledLook));
  const s=await open(b,'&scenario=led1&freeze=1',{settings:{ledLook:{'platform.time':'r'},ledPanel:'gray'}});await lit(s);ok('照片情境不受外觀設定影響',(await field(s,0,120,48)).c==='1'&&await s.evaluate(()=>getComputedStyle(DOM.scr).backgroundColor)==='rgb(232, 225, 211)')},
async 各欄(b){const man=(...a)=>led({man:a.map((o,i)=>Object.assign({t:'10:2'+i,no:'10'+i,type:'LOCAL',dest:'嘉義'},o))});
  let p=await open(b,'',{settings:man({st:'delay',d:3,dots:true},{})});await lit(p);let f=await field(p,0,176,48),g=await field(p,1,176,48);
  ok('晚 3 分靠右、準點靠左，都是黃字',f.a>=184&&f.b>=222&&f.c==='2'&&g.a>=176&&g.a<180&&g.b<216&&g.c==='2',[f,g]);
  f=await field(p,0,0,8);ok('進站圓點：黃色，在車次前面',f.a===0&&f.b===6&&f.c==='2',f);
  const s=new Set();for(let i=0;i<14;i++){s.add(await p.evaluate(()=>LED.strips[0].cols[3]));await p.waitForTimeout(110)}ok('進站圓點上下交替',s.size===2&&[...s].every(v=>v===127||v===127<<9),[...s]);
  const notes=o=>p.evaluate(o=>{S.man=[manClean(manNew(Object.assign({t:'10:20',no:'1',dest:'嘉義'},o)),new Set())];render(true);return ledNotes(LED.model[0]).map(n=>n[0]+n[1]+(ledText(n[0]).length<=48?'':'太寬')).join()},o);
  const got=[await notes({st:'delay',d:12}),await notes({st:'delay',d:120}),await notes({st:'cancel'}),await notes({st:'uncertain'}),await notes({via:'海'}),await notes({rmk:'本站終點'}),await notes({rmk:'-'})];
  ok('備註欄的各種寫法',got.join('|')==='晚12分late|晚120late|停 駛late|未 定late|準 點rmk,海線via|準 點rmk,本站rmk,終點rmk|準 點rmk',got);
  const pg=await p.evaluate(()=>[ledPages('長榮大學',56),ledPages('左營(舊城)',56),ledPages('一二三四五六七八九十十一',56),ledPages('科工館',56)].map(a=>a.join('/')));
  ok('放不下的字分頁，不切掉',pg.join('|')==='長榮/大學|左營(/舊城)|一二三/四五六/七八九/十十一|科工館',pg);
  ok('時鐘：前導零不顯示',await p.evaluate(()=>[ledClock('09:33'),ledClock('11:27'),ledClock('00:05')].map(s=>(s.match(/<path/g)||[]).length).join())==='3,4,3');
  ok('各欄：沒有程式錯誤',!p.errs.length,p.errs);
  p=await open(b,'',{settings:led({man:[]})});await p.waitForTimeout(800);ok('沒有班次：不出錯、跑馬燈照播',!p.errs.length&&await p.evaluate(()=>DOM.track.textContent.length>0&&!LED.strips[0].cols.some(x=>x)),p.errs)},
async 跑馬燈(b){const p=await open(b,'',{settings:{panel:'led',station:'臺北',platform:'3A',clockMode:'custom',clockStart:'2027-01-12T08:10',pCancel:20,tickSpeed:2000}});await lit(p);
  // 用最快速度跑 40 秒，捲過的距離等於預設速度將近 9 分鐘
  const r=await p.evaluate(()=>new Promise(done=>{let n=0,blank=0,maxGap=0,dist=0,items=0,px=null,last=performance.now(),t0=last,cost=[0,0],cnt=[0,0];const seen=new Set(),paint=ledFrame;
    ledFrame=()=>{const a=performance.now();paint();const h=a-t0<20e3?0:1;cost[h]+=performance.now()-a;cnt[h]++};
    const f=t=>{n++;maxGap=Math.max(maxGap,t-last);last=t;items=Math.max(items,TK.items.length);for(const i of TK.items)seen.add(i.el.textContent);let run=0,m=0;for(const c of LED.strips[2].cols){run=c?0:run+1;m=Math.max(m,run)}blank=Math.max(blank,m);
      if(px!=null&&TK.x<px)dist+=px-TK.x;px=TK.x;if(t-t0<40e3)requestAnimationFrame(f);else done({n,blank,maxGap,dist,items,dom:DOM.track.children.length,seen:seen.size,cost:cost.map((c,i)=>c/cnt[i]),all:[...seen]})};requestAnimationFrame(f)}));
  ok('一直在捲、中間不斷',r.dist>8000&&r.blank<=100,{捲動點數:r.dist,最長空白:r.blank});ok('不愈跑愈慢、不堆積',r.items<12&&r.dom<12&&r.cost[1]<r.cost[0]*1.5+.5,{前後20秒每格畫面的繪製毫秒:r.cost,同時幾則:r.items});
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
