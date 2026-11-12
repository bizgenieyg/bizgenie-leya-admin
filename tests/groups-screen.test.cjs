const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');

test('groups screen is tenant-proxied, read-only and present in five-item navigation',()=>{
  const route=fs.readFileSync('app/api/groups/route.ts','utf8');
  const page=fs.readFileSync('app/admin/groups/page.tsx','utf8');
  const directory=fs.readFileSync('components/tenant/group-directory.tsx','utf8');
  const shell=fs.readFileSync('components/ui/app-shell.tsx','utf8');
  const css=fs.readFileSync('app/globals.css','utf8');
  assert.match(route,/tenantBackend\(request\)/);
  assert.match(route,/\/api\/admin\/groups/);
  assert.match(page,/groupsInfo/);
  assert.match(directory,/participantsCount/);
  assert.doesNotMatch(directory,/(?:POST|PATCH|DELETE)/);
  assert.match(shell,/href: '\/admin\/groups'/);
  assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
});

test('new dashboard copy is translated in all cabinet languages',()=>{
  const dictionary=fs.readFileSync('lib/i18n/index.tsx','utf8');
  for(const key of ['groupsNav','groupsTitle','groupsInfo','groupMembers','groupsLoadError','feedbackTitle','feedbackAction']){
    assert.equal((dictionary.match(new RegExp(`${key}:`,'g'))||[]).length,3,key);
  }
});

test('group activity uses cabinet-local time today and date on older days',()=>{
  const directory=fs.readFileSync('components/tenant/group-directory.tsx','utf8');
  assert.match(directory,/format\.date\(group\.lastActivityAt\)===format\.date\(new Date\(\)\)/);
  assert.match(directory,/\?format\.time\(group\.lastActivityAt\):format\.date\(group\.lastActivityAt\)/);
});

test('field-action rows keep buttons level with inputs and sector suggestions stay text inputs',()=>{
  const css=fs.readFileSync('app/globals.css','utf8');
  const settings=fs.readFileSync('components/tenant/tenant-settings.tsx','utf8');
  const onboarding=fs.readFileSync('app/onboarding/step-1/page.tsx','utf8');
  // Z18: level by one minimum height and stretch — the button still grows with a wrapped label.
  assert.match(css,/\.field-action-row>input\{min-inline-size:0;min-block-size:max\(2\.75rem,var\(--touch\)\)/);assert.match(css,/\.field-action-row>\.button\{min-block-size:max\(2\.75rem,var\(--touch\)\);align-self:stretch\}/);
  assert.match(css,/business-sector-input::-webkit-calendar-picker-indicator/);
  // Z8: one grouped sector input (components/tenant/sector-input.tsx) in step 1 and «Настройки → Бизнес».
  const sector=fs.readFileSync('components/tenant/sector-input.tsx','utf8');
  assert.match(sector,/className=\{`\$\{className\} business-sector-input`\}[^>]*list=\{`\$\{id\}-options`\}/);
  assert.match(sector,/value=\{item\} label=\{group\.label\}\/>/);
  assert.match(settings,/<SectorInput id="settings-business-sector"/);
  assert.match(onboarding,/<SectorInput id="onboarding-business-sector"/);
  for(const file of ['components/tenant/client-directory.tsx','components/tenant/conversation-simulator.tsx','components/tenant/knowledge-editor.tsx']){
    assert.match(fs.readFileSync(file,'utf8'),/field-action-row/,file);
  }
});

test('dashboard components no longer use recolored Tailwind palette classes',()=>{
  const paths=['app','components'];
  for(const root of paths){
    const files=[];
    const visit=path=>{for(const entry of fs.readdirSync(path,{withFileTypes:true})){const value=`${path}/${entry.name}`;entry.isDirectory()?visit(value):entry.name.endsWith('.tsx')&&files.push(value);}};
    visit(root);
    for(const file of files)assert.doesNotMatch(fs.readFileSync(file,'utf8'),/(?:bg|text|border|ring)-(?:blue|gray|green|red|yellow|amber|purple|white)-?\d*/,file);
  }
});
