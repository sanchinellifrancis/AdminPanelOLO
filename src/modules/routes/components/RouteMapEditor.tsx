import React,{useMemo,useRef,useState} from 'react';
import './route-map.css';
export type Coordinate=[number,number]; // GeoJSON [longitude,latitude]
const TILE=256;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const project=([lng,lat]:Coordinate,z:number):[number,number]=>{const s=TILE*2**z;const phi=clamp(lat,-85.051128,85.051128)*Math.PI/180;return [(lng+180)/360*s,(1-Math.log(Math.tan(phi)+1/Math.cos(phi))/Math.PI)/2*s]};
const unproject=(x:number,y:number,z:number):Coordinate=>{const s=TILE*2**z;return [x/s*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/s)))*180/Math.PI]};
const meters=(a:Coordinate,b:Coordinate)=>{const r=Math.PI/180,dlat=(b[1]-a[1])*r,dlng=(b[0]-a[0])*r;const v=Math.sin(dlat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dlng/2)**2;return 12742000*Math.atan2(Math.sqrt(v),Math.sqrt(1-v))};
export const approximateDistance=(pts:Coordinate[])=>pts.reduce((n,p,i)=>i?n+meters(pts[i-1],p):0,0);
export default function RouteMapEditor({points,onChange,autoFrame=false}:{points:Coordinate[];onChange:(p:Coordinate[])=>void;autoFrame?:boolean}){
 const [center,setCenter]=useState<Coordinate>([-90.5069,14.6349]);const [zoom,setZoom]=useState(13);const [selected,setSelected]=useState<number|null>(null);
 const autoFramed=useRef(false);
 const container=useRef<HTMLDivElement>(null);const drag=useRef<{x:number;y:number;center:Coordinate;index:number|null;moved:boolean;pointerId:number}|null>(null);
 const size=useState({w:900,h:440})[0]; // container coordinates use measured width below
 const [width,setWidth]=useState(900);
 React.useEffect(()=>{if(!container.current)return;const ro=new ResizeObserver(es=>setWidth(es[0].contentRect.width));ro.observe(container.current);return()=>ro.disconnect()},[]);
 const h=440,w=width||size.w;
 const [cx,cy]=project(center,zoom);
 const tileList=useMemo(()=>{const out:{x:number;y:number;left:number;top:number}[]=[];const max=2**zoom;const minX=Math.floor((cx-w/2)/TILE),maxX=Math.floor((cx+w/2)/TILE);const minY=Math.floor((cy-h/2)/TILE),maxY=Math.floor((cy+h/2)/TILE);for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)if(y>=0&&y<max)out.push({x:(x%max+max)%max,y,left:x*TILE-cx+w/2,top:y*TILE-cy+h/2});return out},[cx,cy,w,zoom]);
 const toPixel=(p:Coordinate)=>{const [x,y]=project(p,zoom);return [x-cx+w/2,y-cy+h/2]};
 const fromPixel=(x:number,y:number)=>unproject(cx+x-w/2,cy+y-h/2,zoom);
 const eventPoint=(e:React.PointerEvent)=>{const r=container.current!.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
 const down=(e:React.PointerEvent)=>{if(e.button!==0||(e.target as HTMLElement).closest('.route-map-zoom'))return;const p=eventPoint(e);const idx=(e.target as HTMLElement).closest('[data-point]')?.getAttribute('data-point');
  drag.current={...p,center,index:idx == null?null:Number(idx),moved:false,pointerId:e.pointerId};
  container.current?.setPointerCapture(e.pointerId);
 };
 const move=(e:React.PointerEvent)=>{const d=drag.current;if(!d||d.pointerId!==e.pointerId)return;const p=eventPoint(e);const dx=p.x-d.x,dy=p.y-d.y;
  if(Math.abs(dx)+Math.abs(dy)>4)d.moved=true;if(!d.moved)return;
  if(d.index!==null){onChange(points.map((v,i)=>i===d.index?fromPixel(p.x,p.y):v))}
  else {const [x,y]=project(d.center,zoom);setCenter(unproject(x-dx,y-dy,zoom))}
 };
 const up=(e:React.PointerEvent)=>{const d=drag.current;if(!d||d.pointerId!==e.pointerId)return;
  const p=eventPoint(e);
  if(d.index!==null){setSelected(d.index)}
  else if(!d.moved){const point=fromPixel(p.x,p.y);onChange([...points,point]);setSelected(points.length)}
  drag.current=null;
  if(container.current?.hasPointerCapture(e.pointerId))container.current.releasePointerCapture(e.pointerId);
 };
 const zoomTo=(n:number)=>setZoom(clamp(n,3,19));
 const wheel=(e:React.WheelEvent)=>{e.preventDefault();zoomTo(zoom+(e.deltaY<0?1:-1))};
 const locate=()=>{if(!navigator.geolocation){window.alert('Este navegador no permite consultar la ubicación.');return;}navigator.geolocation.getCurrentPosition(({coords})=>{setCenter([coords.longitude,coords.latitude]);setZoom(15)},()=>window.alert('No se pudo obtener tu ubicación. Revisá el permiso del navegador.'),{enableHighAccuracy:false,timeout:10000})};
 const fit=()=>{if(!points.length)return;const lngs=points.map(p=>p[0]),lats=points.map(p=>p[1]);const c:Coordinate=[(Math.min(...lngs)+Math.max(...lngs))/2,(Math.min(...lats)+Math.max(...lats))/2];setCenter(c);for(let z=17;z>=3;z--){const pp=points.map(p=>project(p,z));if(Math.max(...pp.map(p=>p[0]))-Math.min(...pp.map(p=>p[0]))<w-90&&Math.max(...pp.map(p=>p[1]))-Math.min(...pp.map(p=>p[1]))<h-90){setZoom(z);break}}};
 React.useEffect(()=>{if(!autoFrame||autoFramed.current||!points.length)return;autoFramed.current=true;fit();},[points.length,width]);
 return <section className="route-map-section"><div className="route-map-head"><div><h4>Editor de trazado de la ruta</h4><p>Hacé clic para agregar un punto. Arrastrá el mapa para desplazarte y arrastrá un punto para corregirlo. Usá la rueda del mouse para acercarte.</p></div><div className="route-map-actions"><button type="button" className="outline" onClick={locate}>Mi ubicación</button><button type="button" className="outline" onClick={fit} disabled={!points.length}>Ver recorrido</button><button type="button" className="outline" onClick={()=>{onChange(points.slice(0,-1));setSelected(null)}} disabled={!points.length}>Deshacer punto</button><button type="button" className="outline" onClick={()=>{if(window.confirm('¿Quitar todos los puntos del editor? No se guardará hasta que presionés Guardar.')){onChange([]);setSelected(null)}}} disabled={!points.length}>Limpiar</button></div></div>
 <div ref={container} className="route-map-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onWheel={wheel} onPointerCancel={()=>{drag.current=null}}>
 {tileList.map(t=><img draggable={false} key={`${zoom}-${t.x}-${t.y}`} alt="" src={`https://tile.openstreetmap.org/${zoom}/${t.x}/${t.y}.png`} style={{position:'absolute',left:t.left,top:t.top,width:TILE,height:TILE,pointerEvents:'none'}}/>)}
 <svg width={w} height={h} style={{position:'absolute',inset:0,pointerEvents:'none'}}><polyline points={points.map(p=>toPixel(p).join(',')).join(' ')} fill="none" stroke="#0a2830" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"/><polyline points={points.map(p=>toPixel(p).join(',')).join(' ')} fill="none" stroke="#15dfb0" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/></svg>
 {points.map((p,i)=>{const [x,y]=toPixel(p);return <div key={i} data-point={i} className={`route-map-marker ${selected===i?'selected':''}`} style={{left:x,top:y}} title={`Punto ${i+1}: ${p[1].toFixed(5)}, ${p[0].toFixed(5)}`}>{i===0?'I':i===points.length-1?'F':i+1}</div>})}
 <div className="route-map-zoom"><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>zoomTo(zoom+1)}>+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>zoomTo(zoom-1)}>−</button></div>
 </div><div className="route-map-foot"><span>{points.length} puntos · Distancia aproximada: <strong>{(approximateDistance(points)/1000).toFixed(2)} km</strong></span><span>Clic: añadir punto · Arrastrar: mover mapa · El servidor calcula la distancia definitiva al guardar. Mapa © OpenStreetMap</span></div>
 {selected!==null&&points[selected]&&<div className="route-map-point"><span>Punto {selected+1}: {points[selected][1].toFixed(6)}, {points[selected][0].toFixed(6)}</span><button type="button" className="outline" onClick={()=>{onChange(points.filter((_,i)=>i!==selected));setSelected(null)}}>Quitar punto</button></div>}
 </section>;
}
