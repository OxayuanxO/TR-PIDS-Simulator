// 測試共用：開瀏覽器、記錄結果。需要 playwright（npm i --no-save playwright && npx playwright install chromium）
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const ROOT=path.join(__dirname,'..'),PAGE='file://'+path.join(ROOT,'index.html'),LS='trpids.settings.v1';
let bad=0,n=0;
function ok(name,cond,detail){n++;if(!cond)bad++;console.log((cond?'通過  ':'失敗  ')+name+(cond||detail===undefined?'':'　→ '+JSON.stringify(detail)))}
function done(){console.log(bad?`\n${bad} 項失敗（共 ${n} 項）`:`\n${n} 項全部通過`);process.exitCode=bad?1:0}
async function open(b,query='',{settings,viewport={width:1948,height:568},url=PAGE,setup}={}){
  const c=await b.newContext({viewport,acceptDownloads:true});if(setup)await setup(c);const p=await c.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>d.accept());
  const ready=()=>p.waitForFunction(()=>typeof boardModel==='function'&&document.querySelector('.rowin'));
  await p.goto(url+'?nohint'+query);await ready();
  if(settings){await p.evaluate(([k,v])=>{localStorage.clear();localStorage.setItem(k,v)},[LS,JSON.stringify(settings)]);await p.reload();await ready()}
  return p}
// 按設定面板裡「幾選一」的按鈕：k 是設定名稱、v 是值
const pick=(p,k,v)=>p.click(`#panel label:has([data-k="${k}"][value="${v}"])`);
module.exports={chromium,ROOT,PAGE,LS,ok,done,open,pick,fs,path};
