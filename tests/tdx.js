// TDX 即時資料：攔截對外連線，用假資料檢查訪客、金鑰、錯誤金鑰、額度用完，以及惡意資料和 CSP
const {chromium,open,ok,done,ROOT,fs,path}=require('./lib');
const URL_='https://pids.test/index.html',EVIL='<img src=x onerror="window.PWN=1">',N=(z,e)=>({Zh_tw:z,En:e});
const T=(no,ty,zh,en,t,x='')=>({TrainNo:no+x,TrainTypeName:N(ty),DestinationStationName:N(zh+x,en+x),DepartureTime:t,ArrivalTime:t});
const DATA=x=>({DailyStationTimetable:{StationTimetables:[{Direction:1,TimeTables:[T('103','自強(推拉式自強號且無自行車車廂)','潮州','Chaozhou','10:58',x),T('1','自強(商務專列)','臺北-環島','Taipei Surround Island','10:42')]},{Direction:0,TimeTables:[T('164','自強(3000)(EMU3000 型電車)','七堵','Qidu','10:55')]}]},
  StationLiveBoard:{StationLiveBoards:[{TrainNo:'103'+x,DelayTime:4,Platform:'1B',RunningStatus:1},{TrainNo:'164',DelayTime:0,Platform:'2A',RunningStatus:2},{TrainNo:'1',DelayTime:0,Platform:'1B'}]},
  TrainLiveBoard:{TrainLiveBoards:[]},Alert:{Alerts:[{Title:N('測試通阻'+x),Description:N('部分列車延誤'+x),Status:2}]},
  DailyTrainTimetable:{TrainTimetables:[{StopTimes:[['4220','臺南'],['4400','高雄'],['5050','潮州'+x]].map(([i,n])=>({StationID:i,StationName:N(n)}))}]}});
async function start(b,{settings,key,x='',quota,secret='good'}){const log=[];
  const setup=async c=>{await c.route('https://pids.test/**',r=>r.fulfill({status:200,contentType:'text/html',body:fs.readFileSync(path.join(ROOT,'index.html'))}));
    if(key)await c.addInitScript(k=>localStorage.getItem('trpids.tdx.key.v1')||localStorage.setItem('trpids.tdx.key.v1',k),JSON.stringify({id:'my-id',secret}));
    await c.route('https://tdx.transportdata.tw/**',r=>{const q=r.request(),h={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,accept','content-type':'application/json'},send=(s,o)=>r.fulfill({status:s,headers:h,body:JSON.stringify(o)});
      if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:h});
      if(q.url().includes('/token')){log.push('token');return new URLSearchParams(q.postData()).get('client_secret')==='good'?send(200,{access_token:'tok',expires_in:86400}):send(401,{error:'invalid_client'})}
      const k=/TRA\/(\w+)/.exec(q.url())[1];log.push(k+(q.headers().authorization?'+金鑰':''));return quota?send(429,{}):send(200,DATA(x)[k]||{})})};
  const p=await open(b,'&time=2026-12-05T10:20',{url:URL_,setup});
  await p.evaluate(s=>{localStorage.setItem('trpids.settings.v1',JSON.stringify(s))},{src:'tdx',station:'臺南',mode:'platform',platform:'1B',...settings});log.length=0;await p.reload();await p.waitForTimeout(3500);
  p.log=log;p.st=await p.evaluate(()=>({err:TDX.err,at:!!TDX.at,rows:boardModel(nowMs()).map(m=>[m.no,m.dest,m.type,m.st.k,m.st.d||0,m.plat].join(' ')),alerts:TDX.alerts,pwn:!!window.PWN,img:document.querySelectorAll('img').length,ls:localStorage.getItem('trpids.settings.v1')}));return p}
const jobs={
async 訪客(b){const p=await start(b,{settings:{tdxAuth:'guest'}});ok('訪客：不帶金鑰、不換 token',p.log.length>=2&&!p.log.some(l=>/金鑰|token/.test(l)),p.log);
  ok('訪客：看板內容',p.st.rows.join('|')==='1 臺北 FORMOSA ok 0 1B|103 潮州 TC delay 4 1B',p.st.rows);const n=p.log.length;await p.reload();await p.waitForTimeout(2500);
  ok('時刻表有快取，重新整理不再抓',!p.log.slice(n).includes('DailyStationTimetable'),p.log.slice(n));ok('訪客：沒有程式錯誤',!p.errs.length,p.errs)},
async 金鑰(b){const p=await start(b,{settings:{tdxAuth:'key'},key:true});ok('金鑰：換一次 token，之後都帶 token',p.log.filter(l=>l==='token').length===1&&p.log.filter(l=>l!=='token').every(l=>/金鑰/.test(l)),p.log);
  ok('金鑰：有通阻訊息',p.st.alerts.length===1,p.st.alerts);ok('一般設定裡沒有金鑰',!/good|my-id/.test(p.st.ls))},
async 錯誤金鑰(b){const p=await start(b,{settings:{tdxAuth:'key'},key:true,secret:'bad'});ok('錯誤金鑰：顯示錯誤，看板仍有內容',!!p.st.err&&p.st.rows.length>0,p.st)},
async 額度用完(b){const p=await start(b,{settings:{tdxAuth:'guest'},quota:true});ok('額度用完：顯示原因，當天不再嘗試',!!p.st.err&&await p.evaluate(()=>TDX.next-Date.now()>3600e3),p.st)},
async 惡意資料(b){const p=await start(b,{settings:{tdxAuth:'key'},key:true,x:EVIL});await p.waitForTimeout(2000);const e=await p.evaluate(()=>[!!window.PWN,document.querySelectorAll('img').length]);ok('惡意資料只當純文字',!e[0]&&!e[1],e);
  ok('CSP：不能連到 TDX 以外的網站',await p.evaluate(()=>fetch('https://evil.test/x').then(()=>false,()=>true)))},
async 惡意網址(b){const c=['station','platform','mode','src','scenario','lobbyFilter','font','lang','time','tickx'].map(k=>'&'+k+'='+encodeURIComponent(EVIL)).join('');const p=await open(b,c);await p.waitForTimeout(800);
  const s=await p.evaluate(()=>[S.mode,document.querySelectorAll('img').length,!!window.PWN]);ok('惡意網址參數回到預設',s.join()==='platform,0,false'&&!p.errs.length,[s,p.errs])}};
(async()=>{const b=await chromium.launch();await Promise.all(Object.entries(jobs).map(([k,f])=>f(b).catch(e=>ok(k,false,e.message.slice(0,300)))));await b.close();done()})();
