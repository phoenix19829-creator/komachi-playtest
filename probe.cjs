const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const version=process.argv[2], base=path.join(__dirname,version),output=path.join(__dirname,'rerun',version);assert(['0.9.0','1.0.0'].includes(version));
fs.mkdirSync(output,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
const r={browser:b.version(),version,views:[],actions:[],errors:[],external:0};
for(const [width,height]of [[1366,768],[390,844],[320,568],[820,700],[844,390],[1024,768],[1440,900]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:width<900,hasTouch:width<900,offline:true,reducedMotion:'reduce'});p.setDefaultTimeout(4100);
 p.on('pageerror',e=>r.errors.push(e.message));p.on('request',a=>{if(/^https?:/.test(a.url()))r.external++});
 await p.goto(pathToFileURL(path.join(base,'shop.html')).href);
 const snap=async name=>p.screenshot({path:path.join(output,name+'-'+width+'.png'),fullPage:true});
 const read=async label=>p.evaluate(label=>({label,items:[...document.querySelectorAll('[data-items]')].map(v=>v.dataset.items),done:+document.body.dataset.done,moves:+document.body.dataset.moves,wrong:+document.body.dataset.wrong,score:document.querySelector('#income').textContent,notice:document.querySelector('#speech').textContent,stage:+document.body.dataset.stage,order:document.querySelector('#order').innerText,caption:document.querySelector('#turn').textContent,held:document.querySelector('[aria-pressed="true"]')?.dataset.at??null}),label);
 const measure=()=>p.evaluate(()=>{const q=s=>document.querySelector(s),rect=s=>q(s).getBoundingClientRect().toJSON();return {width:innerWidth,height:innerHeight,doc:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,controls:[...document.querySelectorAll('main button')].filter(v=>v.getClientRects().length).map(x=>({what:x.textContent,w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height})),rack:rect('#rack'),order:rect('.order'),selected:!!q('#rack .selected'),bad:[...document.querySelectorAll('main *')].filter(e=>e.clientWidth>1&&e.scrollWidth-e.clientWidth>3).map(e=>e.id||e.className).slice(0,8)}});
 const found=await measure();r.views.push(found);console.log(width,found.doc,found.docH,found.bad,Math.min(...found.controls.map(c=>c.w)));
 if([1366,390,320,844].includes(width))await snap('opening');
 const press=async selector=>{let t=p.locator(selector);await(width<900?t.tap():t.click())};
 const btn=(k,i)=>'[data-act="'+k+'"][data-at="'+i+'"]';
 if(width===390||width===1366){
 const seq=[];const sample=async label=>seq.push(await read(label));await sample('initial');
 await press(btn('serve',2));await sample('wrong-first');await snap('error');
 await press('#undo');await sample('undo');
 await press(btn('swap',0));await sample('armed');await press(btn('swap',0));await sample('cancel');
 await press(btn('serve',0));await sample('first');await snap('two');
 await press(btn('flip',0));await sample('reverse');await press(btn('serve',0));await sample('second');await snap('one');
 await press(btn('serve',0));await sample('clear');await snap('bill');await press('#next');await sample('new');
 await press(btn('flip',0));await sample('palindrome');await snap('symmetric');
 await press('#again');await press('#confirm');await press(btn('swap',0));await press(btn('swap',2));await sample('different-tips');await press(btn('swap',0));await press(btn('swap',1));await sample('return-to-play');
 r.actions.push({width,seq})
 }
 await p.close()
}
fs.writeFileSync(path.join(output,'probe.json'),JSON.stringify(r,null,2));assert.deepEqual(r.errors,[]);assert.equal(r.external,0);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
