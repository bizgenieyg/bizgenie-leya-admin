// Z22 «Напоминать замолчавшим клиентам»: owner fields vs operator timing, the text needs {topic}, human words, three languages.
const assert=require('node:assert/strict');
const{readFileSync}=require('node:fs');
const{test}=require('node:test');
const ts=require('typescript');const vm=require('node:vm');
const fields=(()=>{const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('lib/tenant-settings/fields.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});return exports;})();

test('the switch and the text are the owner\'s; timing, limits and the map size are the operator\'s',()=>{
  for(const key of['followup_enabled','followup_text'])assert.ok(fields.editable.includes(key),key);
  for(const key of['sector_map_max_chars','sector_weekly_weekday','sector_weekly_hour','followup_delay_hours','followup_max_delay_hours','followup_hours_start','followup_hours_end','followup_friday_cutoff','followup_daily_limit','followup_min_gap_minutes','followup_client_cooldown_days']){
    assert.ok(fields.operatorOnly.includes(key),key);assert.ok(!fields.editable.includes(key),key);
  }
});

test('the block saves only with {topic}; saving approves; off by default',()=>{
  const ui=readFileSync('components/tenant/followup-settings.tsx','utf8');
  assert.match(ui,/includes\('\{topic\}'\)/);
  assert.match(ui,/disabled=\{status==='saving'\|\|missingTopic\}/);
  assert.match(ui,/enabled:s\.followup_enabled===true/);
  assert.match(readFileSync('components/tenant/tenant-settings.tsx','utf8'),/<FollowupSettings\/>/);
});

test('human words in three languages; no internal terms',()=>{
  const dict=readFileSync('lib/i18n/index.tsx','utf8'),block=dict.slice(dict.indexOf('const taskZ22Ru'),dict.indexOf('const dictionaries'));
  assert.doesNotMatch(block,/агент|тенант|эскалац|порог|Leia|tenant|escalat/i);
  for(const lang of['Ru','En','He'])assert.match(dict,new RegExp(`\\.\\.\\.taskZ22${lang}\\}`));
  const keys=s=>Object.keys(JSON.parse(/=(\{.*\});/.exec(block.split('\n').find(l=>l.startsWith(`const taskZ22${s}`)))[1]));
  assert.deepEqual(keys('En'),keys('Ru'));assert.deepEqual(keys('He'),keys('Ru'));
});

test('the text follows the cabinet language; the example shows real names and a sample question',()=>{
  const ui=readFileSync('components/tenant/followup-settings.tsx','utf8');
  assert.match(ui,/const text=state\.drafts\[lang\]\?\?state\.approved\[lang\]\?\?state\.defaults\[lang\]/,'derived from the current language, not frozen at load');
  assert.doesNotMatch(ui,/text:approved\[lang\]/);
  assert.match(ui,/replaceAll\('\{topic\}',state\.example\.topic\[lang\]/);
  assert.match(ui,/t\('followupExample'\)/);
  assert.match(readFileSync('app/api/tenant-settings/route.ts','utf8'),/'followup_example'/);
});

test('saving the own text in one language does not approve default texts of the other languages',()=>{
  const ui=readFileSync('components/tenant/followup-settings.tsx','utf8');
  const line=ui.split('\n').find(l=>l.includes('const followup_text='));
  assert.ok(line,'followup_text is built');
  assert.doesNotMatch(line,/state\.defaults/,'defaults must not be saved as approved');
  // Simulate: nothing approved, owner edits ru only → only ru is saved.
  const build=new Function('state','edited','lang','text',`return ${line.replace(/^\s*const followup_text=/,'').replace(/;\s*$/,'')};`);
  const saved=build({enabled:true,approved:{},defaults:{ru:'d',he:'ד',en:'d'}},{ru:'мой {topic}'},'ru','мой {topic}');
  assert.deepEqual(Object.keys(saved),['ru']);
});

test('Z23: the quality summary day, hour and sample retention are operator settings',()=>{
  for(const key of['quality_weekly_weekday','quality_weekly_hour','quality_samples_retention_days']){assert.ok(fields.operatorOnly.includes(key),key);assert.ok(!fields.editable.includes(key),key);}
});
