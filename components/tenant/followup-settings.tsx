'use client';
import {useEffect,useState} from 'react';
import {useI18n} from '@/lib/i18n';
import {translatedApiError} from '@/lib/i18n/api-error';
import {Button,Switch} from '@/components/ui/primitives';

type Lang='ru'|'he'|'en';
const record=(value:unknown):Record<string,string>=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value as Record<string,unknown>).filter(([,v])=>typeof v==='string')) as Record<string,string>:{};

/**
 * Z22 «Напоминать замолчавшим клиентам»: off by default. The text is edited in the cabinet language; saving it is the
 * owner's approval (no touch goes before a text is approved). Other languages keep the default text. The text follows
 * the cabinet language when it changes (one draft per language), and an example with real names shows what clients get.
 */
export default function FollowupSettings(){
 const{t,locale}=useI18n();const lang:Lang=locale==='he'||locale==='en'?locale:'ru';
 const[state,setState]=useState<{enabled:boolean;approved:Record<string,string>;defaults:Record<string,string>;drafts:Partial<Record<Lang,string>>;example:{assistant:string;business:string;topic:Record<string,string>}}|null>(null);
 const[error,setError]=useState(''),[status,setStatus]=useState<'idle'|'saving'|'saved'>('idle'),[loadFailed,setLoadFailed]=useState(false);
 const load=async()=>{setLoadFailed(false);try{const r=await fetch('/api/tenant-settings',{cache:'no-store'});const d=await r.json();if(!r.ok)throw d;const s=d.settings??{};const approved=record(s.followup_text),defaults=record(s.followup_text_defaults);const ex=s.followup_example&&typeof s.followup_example==='object'?s.followup_example:{};setState({enabled:s.followup_enabled===true,approved,defaults,drafts:{},example:{assistant:typeof ex.assistant_name==='string'?ex.assistant_name:'',business:typeof ex.business_name==='string'?ex.business_name:'',topic:record(ex.topic)}});}catch{setLoadFailed(true);}};
 useEffect(()=>{void load();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 if(loadFailed)return <div className="state-card error-state" role="alert"><p>{t('followupLoadError')}</p><Button type="button" tone="secondary" onClick={()=>void load()}>{t('retry')}</Button></div>;
 if(!state)return <div className="state-card"><div className="spinner" aria-hidden="true"/></div>;
 const text=state.drafts[lang]??state.approved[lang]??state.defaults[lang]??'';
 const missingTopic=state.enabled&&!text.includes('{topic}');
 // The example: what a client would get, with this business's names and a sample question.
 const example=text.replaceAll('{topic}',state.example.topic[lang]??'').replaceAll('{assistant_name}',state.example.assistant||'Leya').replaceAll('{business_name}',state.example.business);
 async function save(){
  if(!state)return;setStatus('saving');setError('');
  const edited=Object.fromEntries(Object.entries(state.drafts).map(([l,v])=>[l,String(v).trim()]));
  // Only what the owner saw and saved is approved: the texts approved before, the drafts edited now and the text on
  // screen. Default texts of other languages are never added — a language without an approved text gets no touch.
  const followup_text=state.enabled?{...state.approved,...edited,[lang]:text.trim()}:state.approved;
  try{
   const r=await fetch('/api/tenant-settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({followup_enabled:state.enabled,followup_text})});
   const body=await r.json().catch(()=>null);if(!r.ok){setError(translatedApiError(t,body,t('followupSaveError')));setStatus('idle');return;}
   setState({...state,approved:followup_text,drafts:{}});setStatus('saved');
  }catch{setError(t('followupSaveError'));setStatus('idle');}
 }
 return <div className="settings-subsection followup-settings" data-testid="followup-settings">
  <h3>{t('followupTitle')}</h3>
  <div className="setting-row"><Switch label={t('followupSwitch')} checked={state.enabled} onChange={checked=>{setState({...state,enabled:checked});setStatus('idle');}}/><span className="setting-help">{t('followupHelp')}</span></div>
  {state.enabled?<label className="field-label">{t('followupText')}<textarea className="field-control followup-text" dir="auto" maxLength={500} value={text} onChange={e=>{setState({...state,drafts:{...state.drafts,[lang]:e.target.value}});setStatus('idle');}}/><span className="setting-help">{t('followupTextHelp')}</span></label>:null}
  {state.enabled&&!missingTopic&&text.trim()?<div className="followup-example"><span className="field-label">{t('followupExample')}</span><p className="setting-help" dir="auto">{example}</p></div>:null}
  {missingTopic?<p role="alert" className="error-copy">{t('followupNeedsTopic')}</p>:null}
  {error?<p role="alert" className="error-copy">{error}</p>:null}
  {status==='saved'?<p role="status" className="success-copy">{t('followupSaved')}</p>:null}
  <div className="row-actions"><Button type="button" disabled={status==='saving'||missingTopic} onClick={()=>void save()}>{status==='saving'?t('saving'):t('followupSave')}</Button></div>
 </div>;
}
