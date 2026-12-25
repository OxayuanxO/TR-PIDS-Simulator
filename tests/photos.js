// 照片情境逐像素比對：現在的 index.html 和某個 commit 的 index.html 畫出來要一樣
// 用法：node tests/photos.js [commit，預設 HEAD]
const {chromium,ROOT,ok,done,fs,path}=require('./lib'),{execFileSync}=require('child_process'),os=require('os');
const ref=process.argv[2]||'HEAD',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pids-')),old=path.join(tmp,'index.html');
fs.writeFileSync(old,execFileSync('git',['show',ref+':index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const SCENES=['photo1','photo2','photo3','photo4','photo5','photo1&lang=zh','photo4&lang=zh','photo5&lang=en'];
(async()=>{const b=await chromium.launch(),q=SCENES.slice();
  const shot=async(p,f,s)=>{await p.goto(`file://${f}?scenario=${s}&freeze=1&nohint`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(700);return p.screenshot({animations:'disabled'})};
  await Promise.all([0,1,2].map(async()=>{const p=await b.newPage({viewport:{width:1948,height:568}});
    for(let s;s=q.shift();){const a=await shot(p,old,s),c=await shot(p,path.join(ROOT,'index.html'),s);let box=null;
      if(!a.equals(c)){await p.goto('about:blank');box=await p.evaluate(async([a,c])=>{const px=async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const k=document.createElement('canvas');k.width=i.width;k.height=i.height;const x=k.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height)};
        const A=await px(a),C=await px(c);let l=1e9,t=1e9,r=-1,d=-1;for(let k=0;k<A.data.length;k++)if(A.data[k]!==C.data[k]){const m=k>>2,x=m%A.width,y=m/A.width|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y)}return r<0?null:[l,t,r,d]},[a.toString('base64'),c.toString('base64')])}
      ok(`${s} 和 ${ref} 相同`,!box,box&&{'不同的範圍（左、上、右、下）':box})}}));
  await b.close();fs.rmSync(tmp,{recursive:true});done()})();
