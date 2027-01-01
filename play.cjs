const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const v='1.0.0',dir=path.join(__dirname,v),output=path.join(__dirname,'rerun');fs.mkdirSync(output,{recursive:true});
const url=pathToFileURL(path.join(dir,'shop.html')).href;
const routes=[
 [['serve',0],['flip',0],['serve',0],['serve',0]],
 [['serve',0],['swap',0,1],['flip',0],['serve',0],['serve',0]],
 [['serve',0],['flip',0],['swap',0,1],['flip',0],['serve',0],['flip',0],['serve',0]],
 [['flip',0],['serve',0],['flip',0],['swap',0,1],['flip',0],['flip',1],['swap',0,1],['serve',0],['serve',0]]
];
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});
 const log={chrome:b.version(),playwright:require('playwright/package.json').version,node:process.version,version:v,runs:[]};
 try{
 for(const [width,height,touch]of [[1366,768,false],[390,844,true],[320,568,true]]){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,offline:true,reducedMotion:'reduce'});p.setDefaultTimeout(5000);
  const r={width,height,touch,events:[],results:[],errors:[],outside:0,overflow:0};log.runs.push(r);
  p.on('pageerror',e=>r.errors.push(e.message));p.on('request',a=>{if(/^https?:/i.test(a.url()))r.outside++});await p.goto(url);
  const view=async()=>p.evaluate(()=>({stage:+document.body.dataset.stage,rows:[...document.querySelectorAll('[data-row]')].map(x=>x.dataset.items),done:+document.body.dataset.done,moves:+document.body.dataset.moves,wrong:+document.body.dataset.wrong,score:parseInt(document.querySelector('#income').textContent,10),held:document.querySelector('[aria-pressed="true"]')?.dataset.at??null,message:document.querySelector('#speech').textContent,modal:document.querySelector('dialog[open]')?.id||'',excess:document.documentElement.scrollWidth-innerWidth}));
  const btn=(k,i)=>'[data-act="'+k+'"][data-at="'+i+'"]';
  const hit=async(sel,tag='')=>{
    const el=p.locator(sel);await(touch?el.tap():el.click());let q=await view();r.overflow=Math.max(r.overflow,q.excess);r.events.push({tag,sel,...q});return q
  };
  await hit('#how','how');await hit('[data-close="manual"]','back');
  const wrong=await hit(btn('serve',2),'wrong-first');assert.equal(wrong.score,-10);assert.equal(wrong.done,0);
  const undo=await hit('#undo','recover');assert.equal(undo.score,0);assert.equal(undo.wrong,0);
  await hit(btn('swap',0),'arm');const cancel=await hit(btn('swap',0),'cancel');assert.equal(cancel.moves,0);assert.equal(cancel.held,null);
  let before=await view();await hit('#hint','hint');assert.deepEqual((await view()).rows,before.rows);
  await hit(btn('flip',0),'reverse-test');await hit('#again','open-reset');await hit('[data-close="restart"]','keep');assert.equal((await view()).moves,1);
  await hit('#again','open-reset');await hit('#confirm','reset');assert.equal((await view()).moves,0);
  console.log('opening checks',width);for(const [index,list]of routes.entries()){
   if(index===1){
    const no=await hit(btn('flip',0),'symmetric');assert.equal(no.moves,0);assert.equal(no.rows[0],'101');assert.match(no.message,/不计步/);
    await hit(btn('swap',0));await hit(btn('swap',2));await hit(btn('swap',1));await hit(btn('swap',2));
    await hit('#again');await hit('#confirm');
   }
   if(index===3){
    await hit(btn('swap',0));const eq=await hit(btn('swap',2),'equal-end');assert.equal(eq.moves,0);assert.match(eq.message,/不计步/);assert.equal(eq.held,null);
   }
   for(const [op,a,c]of list){
    await hit(btn(op,a),'route');if(op==='swap')await hit(btn(op,c),'route')
   }
   const state=await view();console.log('bill',state.stage,state.moves,state.score);assert.equal(state.modal,'bill');assert.equal(state.done,3);assert.equal(state.moves,[1,2,4,6][index]);assert.equal(state.score,[295,290,280,270][index]);assert.equal(state.wrong,0);
   assert.equal(await p.locator('#rank').getAttribute('data-gold'),'1');r.results.push({stage:state.stage,moves:state.moves,score:state.score,summary:await p.locator('#story').innerText()});
   if(index===3){
    assert.match(r.results[3].summary,/1135/);
    await p.screenshot({path:path.join(output,'night4-'+width+'.png')})
   }
   await hit('#next','advance')
  }
  const again=await view();assert.deepEqual(again.rows,['012','120','201']);assert.equal(again.score,0);assert.equal(again.stage,1);
  assert.deepEqual(r.errors,[]);assert.equal(r.outside,0);assert.equal(r.overflow,0);
  console.log('PASS',width,r.events.length,r.results.map(q=>q.score),'1135, 12 orders, replay reset');await p.close()
 }
 fs.writeFileSync(path.join(output,'replay.json'),JSON.stringify(log,null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message,e.stack);process.exitCode=1});
