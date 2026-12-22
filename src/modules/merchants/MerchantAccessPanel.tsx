import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {api,ApiError} from '../../services/api';

type Sponsor={id:string;name:string};
type Reward={id:string;title:string;description:string|null;reward_type:string;reward_value:string|null;conditions:string|null;sponsor_id:string|null;plan_code:string|null;is_active:boolean;valid_until:string|null;company_id:string|null};
type Redemption={id:string;reward_id:string;redeemed_at:string;merchant_id:string|null};
type Report={sponsors:Sponsor[];rewards:Reward[];redemptions:Redemption[];redemptions_limited:boolean};
const fmt=(value:string)=>{const d=new Date(value);return Number.isNaN(d.getTime())?value:d.toLocaleString('es-CR',{dateStyle:'medium',timeStyle:'short'})};
export default function MerchantAccessPanel({token}:{token:string}){
 const [data,setData]=useState<Report|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[filter,setFilter]=useState(''),[showHistory,setShowHistory]=useState(true);
 const load=useCallback(async()=>{setLoading(true);setError('');try{const result=await api.custom<Report>('/api/v1/admin/reward-redemptions',token);setData(result.data)}catch(e){setError(e instanceof ApiError?e.message:'No se pudo cargar el informe de premios y canjes.');}finally{setLoading(false)}},[token]);
 useEffect(()=>{void load()},[load]);
 const sponsors=useMemo(()=>new Map((data?.sponsors??[]).map(s=>[s.id,s.name])),[data]);
 const rewards=useMemo(()=>new Map((data?.rewards??[]).map(r=>[r.id,r])),[data]);
 const displayedRewards=(data?.rewards??[]).filter(r=>!filter||r.sponsor_id===filter);
 const displayedRedemptions=(data?.redemptions??[]).filter(r=>!filter||rewards.get(r.reward_id)?.sponsor_id===filter);
 const count=(id:string)=>displayedRedemptions.filter(r=>r.reward_id===id).length;
 return <section className="panel olo-module">
  <div style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'center',flexWrap:'wrap'}}><div><h2>Premios y canjes de patrocinadores</h2><p>Consultá los beneficios configurados, sus patrocinadores y los canjes registrados. Los premios se gestionan en la sección <strong>Premios</strong>.</p></div><button type="button" className="outline" disabled={loading} onClick={()=>void load()}>{loading?'Actualizando…':'Actualizar datos'}</button></div>
  {error&&<div className="alert" role="alert">{error}</div>}
  {loading&&!data?<p>Cargando premios y canjes…</p>:data&&<>
   <div style={{margin:'18px 0',maxWidth:440}}><label htmlFor="sponsor-report-filter">Filtrar por patrocinador</label><select id="sponsor-report-filter" value={filter} onChange={e=>setFilter(e.target.value)} style={{width:'100%',padding:12,borderRadius:10,background:'#203f60',color:'white',border:'1px solid #57718b'}}><option value="">Todos los patrocinadores</option>{data.sponsors.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></div>
   <div className="metric-grid" style={{marginBottom:22}}><div className="metric"><strong>{displayedRewards.length}</strong><small>Premios configurados</small></div><div className="metric"><strong>{displayedRewards.filter(r=>r.is_active).length}</strong><small>Premios activos</small></div><div className="metric"><strong>{displayedRedemptions.length}{data.redemptions_limited?'+':''}</strong><small>Canjes en el historial consultado</small></div></div>
   <h3>Beneficios por patrocinador</h3>
   {!displayedRewards.length?<p>No hay premios configurados para este patrocinador. Crealos desde la sección Premios.</p>:<div className="table-scroll"><table><thead><tr><th>Premio</th><th>Patrocinador</th><th>Plan</th><th>Beneficio</th><th>Estado</th><th>Canjes registrados</th></tr></thead><tbody>{displayedRewards.map(r=><tr key={r.id}><td><strong>{r.title}</strong>{r.conditions&&<div style={{fontSize:12,opacity:.8}}>{r.conditions}</div>}</td><td>{r.sponsor_id?sponsors.get(r.sponsor_id)??'Patrocinador no disponible':'Sin patrocinador'}</td><td>{r.plan_code??'Todos'}</td><td>{r.reward_value||r.reward_type}</td><td>{!r.is_active?'Inactivo':r.valid_until&&new Date(r.valid_until).getTime()<Date.now()?'Vencido':'Activo'}</td><td>{count(r.id)}</td></tr>)}</tbody></table></div>}
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:28,gap:12}}><h3>Historial de canjes</h3><button type="button" className="outline" onClick={()=>setShowHistory(v=>!v)}>{showHistory?'Ocultar':'Mostrar'}</button></div>
   {showHistory&&(!displayedRedemptions.length?<p>No hay canjes registrados para el filtro seleccionado.</p>:<div className="table-scroll"><table><thead><tr><th>Fecha</th><th>Premio</th><th>Patrocinador</th><th>Estado</th></tr></thead><tbody>{displayedRedemptions.map(r=>{const reward=rewards.get(r.reward_id);return <tr key={r.id}><td>{fmt(r.redeemed_at)}</td><td>{reward?.title??'Premio no disponible'}</td><td>{reward?.sponsor_id?sponsors.get(reward.sponsor_id)??'No disponible':'Sin patrocinador'}</td><td>Canjeado</td></tr>})}</tbody></table></div>)}
   {data.redemptions_limited&&<p style={{opacity:.85}}>Se muestran los 500 canjes más recientes; los conteos corresponden únicamente a ese historial.</p>}
   <p style={{marginTop:20,opacity:.85}}>La confirmación presencial del QR requiere un validador autenticado del comercio. Esta pantalla es de supervisión y no confirma canjes ni asigna cuentas mediante UUID.</p>
  </>}
 </section>;
}
