import OloSelect from '../../components/ui/OloSelect';
import React,{useCallback,useEffect,useState} from 'react';
import {Gift,Plus,Save} from 'lucide-react';
import {api} from '../../services/api';
import {friendlyError} from '../../utils/errors';
import '../achievements/achievements.css';

type Reward={id:string;achievement_id:string;title:string;description:string|null;reward_type:'discount'|'cashback'|'product'|'service'|'other';reward_value:string|null;conditions:string|null;valid_until:string|null;is_active:boolean;sponsor_id:string|null;plan_code:'free'|'premium'|null};
type Form=Omit<Reward,'id'>;
const types:Record<Reward['reward_type'],string>={discount:'Descuento',cashback:'Reembolso',product:'Producto',service:'Servicio',other:'Otro beneficio'};
const blank=(badgeId:string):Form=>({achievement_id:badgeId,title:'',description:null,reward_type:'discount',reward_value:null,conditions:null,valid_until:null,is_active:true,sponsor_id:null,plan_code:null});

/** Administrador de premios de una insignia; utiliza los endpoints y permisos existentes de OLO. */
export default function BadgeRewardsPanel({token,badgeId,role,companyId}:{token:string;badgeId:string;role:'admin'|'super_admin';companyId:string}){
 const [scope,setScope]=useState<'global'|'company'>(role==='super_admin'?'global':'company');
 const [rewards,setRewards]=useState<Reward[]>([]);
 const [sponsors,setSponsors]=useState<{id:string;name:string}[]>([]);
 const [editing,setEditing]=useState<string|null>(null);
 const [form,setForm]=useState<Form>(blank(badgeId));
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(false);
 const [error,setError]=useState(''),[success,setSuccess]=useState('');
 const available=scope==='global'||Boolean(companyId);
 const endpoint=`/api/v1/admin/rewards/${scope}`;
 const load=useCallback(async()=>{
  if(!available){setRewards([]);return;}
  setLoading(true);setError('');
  try{const result=await api.custom<Reward[]>(endpoint,token);setRewards(result.data.filter(r=>r.achievement_id===badgeId));}
  catch(e){setError(friendlyError(e,'cargar los premios'));}
  finally{setLoading(false);}
 },[token,endpoint,badgeId,available,companyId]);
 useEffect(()=>{void api.custom<{id:string;name:string}[]>('/api/v1/admin/content/sponsors/available',token).then(r=>setSponsors(r.data)).catch(e=>{setSponsors([]);setError(friendlyError(e,'cargar patrocinadores'));});},[token,companyId]);
 useEffect(()=>{void load();setEditing(null);setForm(blank(badgeId));setSuccess('');},[load,badgeId]);
 const edit=(item?:Reward)=>{if(busy||(editing&&!window.confirm('¿Descartar los cambios sin guardar?')))return;if(item){const {id,...rest}=item;setForm(rest);setEditing(id);}else{setForm(blank(badgeId));setEditing('new');}setError('');setSuccess('');};
 const save=async(e:React.FormEvent)=>{
  e.preventDefault();if(!available)return;
  setBusy(true);setError('');setSuccess('');
  try{
   const path=editing&&editing!=='new'?`${endpoint}/${encodeURIComponent(editing)}`:endpoint;
   await api.custom<Reward>(path,token,{method:editing&&editing!=='new'?'PATCH':'POST',body:JSON.stringify({...form,achievement_id:badgeId})});
   setEditing(null);setForm(blank(badgeId));setSuccess('Premio guardado correctamente.');await load();
  }catch(err){setError(friendlyError(err,'guardar el premio'));}
  finally{setBusy(false);}
 };
 return <section className="badge-rewards-panel" aria-label="Premios asociados a la insignia">
  <div className="badge-rewards-head"><div><h3><Gift size={20}/> Premios asociados</h3><p>Podés asignar varios beneficios a esta insignia. Cada premio solo puede canjearse una vez por corredor.</p></div><button type="button" className="outline" disabled={!available||busy} onClick={()=>edit()}><Plus size={16}/> Agregar premio</button></div>
  {role==='super_admin'&&<label className="badge-rewards-scope">Alcance del premio<OloSelect value={scope} onChange={e=>setScope(e.target.value as 'global'|'company')}><option value="global">Global OLO — todos los corredores</option><option value="company">Empresa activa — solo sus corredores</option></OloSelect></label>}
  {!available&&<p className="badge-rewards-hint">Seleccioná una empresa activa en el encabezado para administrar sus premios.</p>}
  {error&&<div className="alert" role="alert">{error}</div>}{success&&<div className="alert success" role="status">{success}</div>}
  {editing&&available&&<form className="badge-rewards-form" onSubmit={save}>
   <h4>{editing==='new'?'Nuevo premio':'Editar premio'}</h4>
   <label>Patrocinador que entregará el premio<OloSelect required value={form.sponsor_id||''} onChange={e=>setForm({...form,sponsor_id:e.target.value||null})}><option value="">Seleccioná un patrocinador</option>{sponsors.map(sp=><option key={sp.id} value={sp.id}>{sp.name}</option>)}</OloSelect></label>
   <label>Plan al que corresponde el premio<OloSelect value={form.plan_code||''} onChange={e=>setForm({...form,plan_code:(e.target.value||null) as 'free'|'premium'|null})}><option value="">Todos los planes</option><option value="free">Solo Free</option><option value="premium">Solo Premium</option></OloSelect></label>
   <label>Título<input required minLength={2} maxLength={150} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
   <label>Tipo de beneficio<OloSelect value={form.reward_type} onChange={e=>setForm({...form,reward_type:e.target.value as Reward['reward_type']})}>{Object.entries(types).map(([key,value])=><option key={key} value={key}>{value}</option>)}</OloSelect></label>
   <label>Valor o detalle<input maxLength={200} placeholder="Ej. 10% o ₡5.000" value={form.reward_value||''} onChange={e=>setForm({...form,reward_value:e.target.value||null})}/></label>
   <label>Descripción<textarea maxLength={2000} value={form.description||''} onChange={e=>setForm({...form,description:e.target.value||null})}/></label>
   <label>Condiciones de canje<textarea maxLength={2000} value={form.conditions||''} onChange={e=>setForm({...form,conditions:e.target.value||null})}/></label>
   <label>Válido hasta (opcional)<input type="datetime-local" value={form.valid_until?form.valid_until.slice(0,16):''} onChange={e=>setForm({...form,valid_until:e.target.value?new Date(e.target.value).toISOString():null})}/></label>
   <label className="badge-check"><input type="checkbox" checked={form.is_active} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Premio activo</label>
   <div className="badge-actions"><button className="primary" disabled={busy}><Save size={16}/> {busy?'Guardando…':'Guardar premio'}</button><button type="button" className="outline" disabled={busy} onClick={()=>{if(window.confirm('¿Descartar los cambios sin guardar?')){setEditing(null);setForm(blank(badgeId));setError('')}}}>Cancelar</button></div>
  </form>}
  {loading?<p>Cargando premios…</p>:available&&<div className="badge-rewards-list">{rewards.length===0?<p>No hay premios asociados a esta insignia en el alcance seleccionado.</p>:rewards.map(r=><div className="badge-reward-item" key={r.id}><div><strong>{r.title}</strong><small>{types[r.reward_type]}{r.reward_value?` · ${r.reward_value}`:''} · {r.plan_code?`Solo ${r.plan_code.toUpperCase()}`:'Todos los planes'} · {r.is_active?'Activo':'Inactivo'}</small></div><button type="button" className="outline" onClick={()=>edit(r)}>Editar</button></div>)}</div>}
 </section>;
}
