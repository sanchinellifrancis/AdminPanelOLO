import React from 'react';
import './level-colors.css';

export type LevelColorKey='primary_color'|'secondary_color'|'background_color'|'text_color';
const labels:Record<LevelColorKey,string>={primary_color:'Color principal',secondary_color:'Color secundario',background_color:'Color de fondo',text_color:'Color del texto'};
const presets=['#00BED2','#06345F','#256DAF','#57C5D9','#16A34A','#F59E0B','#EF4444','#8B5CF6','#FFFFFF','#101F36','#111827','#000000'];
const hex=/^#[0-9a-fA-F]{6}$/;
export function LevelColorPicker({field,value,onChange}:{field:LevelColorKey;value:string;onChange:(value:string)=>void}){
 const [draft,setDraft]=React.useState(value);
 React.useEffect(()=>setDraft(value),[value]);
 const valid=hex.test(draft);
 return <div className="olo-color-field">
  <label htmlFor={`level-color-${field}`}>{labels[field]}</label>
  <div className="olo-color-control">
   <label className="olo-color-swatch" title={`Abrir selector de ${labels[field].toLowerCase()}`} style={{backgroundColor:hex.test(value)?value:'#000000'}}>
    <input aria-label={`Seleccionar ${labels[field].toLowerCase()}`} type="color" value={hex.test(value)?value:'#000000'} onChange={e=>onChange(e.target.value.toUpperCase())}/>
   </label>
   <input id={`level-color-${field}`} className="olo-color-hex" aria-invalid={!valid} spellCheck={false} maxLength={7} value={draft} onChange={e=>{const next=e.target.value.toUpperCase();setDraft(next);if(hex.test(next))onChange(next)}} onBlur={()=>{if(!hex.test(draft))setDraft(value)}} placeholder="#00BED2" />
  </div>
  <div className="olo-color-presets" aria-label={`Colores predefinidos para ${labels[field]}`}>
   {presets.map(color=><button key={color} type="button" className="olo-color-preset" title={color} aria-label={`Elegir ${color}`} aria-pressed={value.toUpperCase()===color} style={{backgroundColor:color}} onClick={()=>onChange(color)}/>)}
  </div>
  {!valid&&<small className="olo-color-hint">Ingresá un color hexadecimal válido, por ejemplo #256DAF.</small>}
 </div>;
}
export function LevelThemePreview({name,primary,secondary,background,text}:{name:string;primary:string;secondary:string;background:string;text:string}){
 return <div className="olo-level-preview" aria-label="Vista previa de colores de la aplicación">
  <div className="olo-level-preview-header"><strong>Vista previa de la aplicación</strong><span>Actualización en tiempo real</span></div>
  <div className="olo-level-preview-screen" style={{backgroundColor:background,color:text}}>
   <div className="olo-level-preview-top"><strong>OLO Running</strong><span style={{borderColor:secondary,color:text}}>{name.trim()||'Nuevo nivel'}</span></div>
   <div className="olo-level-preview-card" style={{backgroundColor:primary}}><strong style={{color:text}}>Mi progreso</strong><div style={{color:text,fontSize:25,fontWeight:800}}>75 km</div><div className="olo-level-preview-track"><div style={{backgroundColor:secondary,width:'75%',height:'100%',borderRadius:20}}/></div></div>
   <div className="olo-level-preview-bottom" style={{color:text}}><span>Próximo objetivo</span><strong>100 km</strong></div>
  </div>
  <p className="olo-preview-note">La vista previa es ilustrativa; el diseño real depende de las pantallas de la aplicación móvil.</p>
 </div>;
}
