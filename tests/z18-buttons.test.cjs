const assert=require('node:assert/strict');
const{readFileSync}=require('node:fs');
const{test}=require('node:test');
const css=readFileSync('app/globals.css','utf8');
// Every rule whose selector targets the .button class (not .icon-button, not the round simulator launcher).
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,body])=>({selector:selector.trim(),body})).filter(r=>/\.button(?![\w-])/.test(r.selector)&&!/simulator-open-button/.test(r.selector));
const rem=value=>{const m=/^([\d.]+)rem$/.exec(value.trim());return m?Number(m[1]):null};
test('Z18: a long label in a narrow container — no rule fixes the button height, so the frame grows with the text',()=>{
  assert.ok(rules.length>5);
  for(const r of rules)assert.doesNotMatch(r.body,/(?:^|;)\s*(?:block-size|height)\s*:/,r.selector);
  assert.match(css,/\.button\{[^}]*white-space:normal[^}]*overflow-wrap:anywhere/);
});
test('Z18: every button is at least 44 px (2.75rem) high on every screen',()=>{
  for(const r of rules)for(const [,value] of r.body.matchAll(/min-block-size:([^;}]+)/g)){
    const fixed=rem(value);
    if(fixed!==null)assert.ok(fixed>=2.75,`${r.selector}: ${value}`);else assert.match(value,/^max\(2\.75rem,/,`${r.selector}: ${value}`);
  }
});
test('Z18: buttons of one group are equal and fill the block on a phone; the label + button block stacks',()=>{
  assert.match(css,/\.danger-actions,\.dialog-actions\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,10rem\),1fr\)\)/);
  assert.match(css,/@media\(max-width:39\.9375rem\)\{\.danger-actions,\.dialog-actions\{grid-template-columns:1fr\}\.participation-control\{flex-direction:column;align-items:stretch\}\.participation-control>\.button\{inline-size:100%\}\}/);
});
