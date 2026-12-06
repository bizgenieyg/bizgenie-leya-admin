'use client';
import {useEffect,useState} from 'react';
import {useI18n} from '@/lib/i18n';
import {translatedApiError} from '@/lib/i18n/api-error';
import {Button,Switch} from '@/components/ui/primitives';

type Lang='ru'|'he'|'en';
const record=(value:unknown):Record<string,string>=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value as Record<string,unknown>).filter(([,v])=>typeof v==='string')) as Record<string,string>:{};

/**
 * Z22 «Напоминать замолчавшим клиентам»: off by default. The text is edited in the cabinet language; saving it is the
 * owner's approval (no touch goes before a text is approved). Other languages keep the default text.
 */
export default function FollowupSettings(){
 const{t,locale}=useI18n();const lang:Lang=locale==='he'||locale==='en'?locale:'ru';
 const[state,setState]=useState<{enabled:boolean;approved:Record<string,string>;defaults:Record<string,string>;text:string}|null>(null);
 const[error,setError]=useState(''),[status,setStatus]=useState<'idle'|'saving'|'saved'>('idle'),[loadFailed,setLoadFailed]=useState(false);
 const load=async()=>{setLoadFailed(false);try{const r=await fetch('/api/tenant-settings',{cache:'no-store'});const d=await r.json();if(!r.ok)throw d;const s=d.settings??{};const approved=record(s.followup_text),defaults=record(s.followup_text_defaults);setState({enabled:s.followup_enabled===true,approved,defaults,text:approved[lang]??defaults[lang]??''});}catch{setLoadFailed(true);}};
 useEffect(()=>{void load();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 if(loadFailed)return <div className="state-card error-state" role="alert"><p>{t('followupLoadError')}</p><Button type="button" tone="secondary" onClick={()=>void load()}>{t('retry')}</Button></div>;
 if(!state)return <div className="state-card"><div className="spinner" aria-hidden="true"/></div>;
 const missingTopic=state.enabled&&!state.text.includes('{topic}');
 async function save(){
  if(!state)return;setStatus('saving');setError('');
  const followup_text=state.enabled?{...(Object.keys(state.approved).length?state.approved:state.defaults),[lang]:state.text.trim()}:state.approved;
  try{
   const r=await fetch('/api/tenant-settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({followup_enabled:state.enabled,followup_text})});
   const body=await r.json().catch(()=>null);if(!r.ok){setError(translatedApiError(t,body,t('followupSaveError')));setStatus('idle');return;}
   setState({...state,approved:followup_text});setStatus('saved');
  }catch{setError(t('followupSaveError'));setStatus('idle');}
 }
 return <div className="settings-subsection followup-settings" data-testid="followup-settings">
  <h3>{t('followupTitle')}</h3>
  <div className="setting-row"><Switch label={t('followupSwitch')} checked={state.enabled} onChange={checked=>{setState({...state,enabled:checked});setStatus('idle');}}/><span className="setting-help">{t('followupHelp')}</span></div>
  {state.enabled?<label className="field-label">{t('followupText')}<textarea className="field-control followup-text" dir="auto" maxLength={500} value={state.text} onChange={e=>{setState({...state,text:e.target.value});setStatus('idle');}}/><span className="setting-help">{t('followupTextHelp')}</span></label>:null}
  {missingTopic?<p role="alert" className="error-copy">{t('followupNeedsTopic')}</p>:null}
  {error?<p role="alert" className="error-copy">{error}</p>:null}
  {status==='saved'?<p role="status" className="success-copy">{t('followupSaved')}</p>:null}
  <div className="row-actions"><Button type="button" disabled={status==='saving'||missingTopic} onClick={()=>void save()}>{status==='saving'?t('saving'):t('followupSave')}</Button></div>
 </div>;
}
