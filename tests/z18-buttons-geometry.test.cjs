// Z18 review: button geometry measured in a real browser, not read from the CSS text. The page carries the real
// app/globals.css and the markup of every button group the review named, filled with the real dictionary labels
// (ru, he, en) plus one deliberately long label; headless Chrome lays it out at 360 px and the script reports, for
// every group, whether a button is wider than its block and whether buttons of one group differ in width or height.
// Skipped where Chrome is not installed (CI without a browser); the CSS-text tests in z18-buttons.test.cjs still run.
const assert=require('node:assert/strict');
const{readFileSync,writeFileSync,mkdtempSync,existsSync}=require('node:fs');
const{execFileSync}=require('node:child_process');
const{join}=require('node:path');
const{tmpdir}=require('node:os');
const{test}=require('node:test');

const CHROME=['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
const css=readFileSync('app/globals.css','utf8');
const dict=readFileSync('lib/i18n/index.tsx','utf8');
// Every value of a dictionary key, in every language the file defines it.
const labels=key=>[...dict.matchAll(new RegExp(`["']?${key}["']?:\\s*["']([^"']+)["']`,'g'))].map(m=>m[1]);
const LONG='Очень длинная подпись кнопки, которая не помещается в одну строку на узком телефоне';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const btn=(label,tone='secondary')=>`<button type="button" class="button ${tone}">${esc(label)}</button>`;
const pairs=(a,b)=>{const A=labels(a),B=labels(b);return A.map((x,i)=>[x,B[i]??B[0]]).concat([[LONG,B[0]??LONG]]);};

function groups(){
  const out=[];
  for(const [a,b] of pairs('addressSimultaneous','addressSchedule'))out.push(`<section class="surface-card address-question" data-group="address"><h2>?</h2><div class="row-actions">${btn(a)}${btn(b)}</div></section>`);
  for(const [a,b] of pairs('ruleCheck','ruleNo'))out.push(`<section class="surface-card owner-rules" data-group="owner-rules"><div class="rule-flow"><div class="row-actions">${btn(a,'primary')}${btn(b)}</div></div></section>`);
  for(const [a,b] of pairs('save','cancel'))out.push(`<div class="settings-stack"><div class="surface-card" data-group="settings"><div class="row-actions">${btn(a,'primary')}${btn(b)}</div></div></div>`);
  for(const [a,b] of pairs('hideCard','eraseCard'))out.push(`<div class="surface-card" data-group="danger"><div class="danger-actions">${btn(a)}${btn(b,'danger')}</div></div>`);
  for(const [a,b] of pairs('confirmAction','cancel'))out.push(`<div class="surface-card" data-group="dialog"><div class="dialog-actions">${btn(a,'primary')}${btn(b)}</div></div>`);
  out.push(`<div class="surface-card" data-group="knowledge"><ul class="knowledge-list"><li><div>x</div><div class="row-actions">${btn(LONG)}${btn('OK')}</div></li></ul></div>`);
  return out.join('\n');
}

const probe=`<script>
const res=[];
for(const g of document.querySelectorAll('[data-group]')){
  const box=g.getBoundingClientRect();const bs=[...g.querySelectorAll('.button')].map(b=>b.getBoundingClientRect());
  const w=bs.map(r=>Math.round(r.width)),h=bs.map(r=>Math.round(r.height));
  res.push({group:g.dataset.group,dir:document.documentElement.dir,box:Math.round(box.width),w,h,
    overflow:bs.some(r=>r.left<box.left-0.5||r.right>box.right+0.5),
    minH:Math.min(...h)});
}
res.push({page:document.documentElement.scrollWidth,view:innerWidth});
parent.document.getElementById('out').textContent=JSON.stringify(res);
</script>`;

function measure(dir,theme){
  // Headless Chrome will not open a window narrower than 500 px: the page is laid out inside a 360 px frame, whose own
  // viewport drives the media queries, and reports back to the outer document.
  const inner=`<!doctype html><html lang="${dir==='rtl'?'he':'ru'}" dir="${dir}" data-theme="${theme}"><head><meta charset="utf-8"><style>${css}</style></head>
<body><main style="padding-inline:1rem;display:grid;gap:1rem">${groups()}</main>${probe}</body></html>`;
  const attr=inner.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  const html=`<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><iframe style="width:360px;height:4000px;border:0" srcdoc="${attr}"></iframe><pre id="out"></pre></body></html>`;
  const dirPath=mkdtempSync(join(tmpdir(),'leya-z18-'));const file=join(dirPath,'page.html');writeFileSync(file,html);
  const dom=execFileSync(CHROME,['--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--window-size=800,4000','--virtual-time-budget=3000','--dump-dom',`file://${file}`],{encoding:'utf8',timeout:60000,stdio:['ignore','pipe','ignore']});
  const m=/<pre id="out">([^<]*)<\/pre>/.exec(dom);assert.ok(m&&m[1],'probe did not run');
  return JSON.parse(m[1].replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
}

for(const dir of ['ltr','rtl'])for(const theme of ['light','dark'])
  test(`Z18 review: at 360 px (${dir}, ${theme}) no button outgrows its block; one group — one width and one height, ≥ 44 px`,{skip:!CHROME&&'Chrome not installed'},()=>{
    const res=measure(dir,theme);const page=res.pop();
    assert.equal(page.view,360);
    assert.ok(page.page<=page.view,`horizontal scroll: ${page.page} > ${page.view}`);
    assert.ok(res.length>=12);
    for(const r of res){
      const tag=`${r.group}: box ${r.box}, widths ${r.w}, heights ${r.h}`;
      assert.equal(r.overflow,false,`overflow — ${tag}`);
      assert.ok(r.minH>=44,`below 44 px — ${tag}`);
      assert.ok(Math.max(...r.w)-Math.min(...r.w)<=1,`unequal widths — ${tag}`);
      assert.ok(Math.max(...r.h)-Math.min(...r.h)<=1,`unequal heights — ${tag}`);
    }
  });
