import './runner-profile.css';
export default function RunnerProfile({runner,onClose}:{runner:Record<string,unknown>;onClose:()=>void}){
 const name=String(runner.display_name??runner.username??'Corredor');
 const date=runner.created_at?new Date(String(runner.created_at)).toLocaleDateString('es'):'—';
 return <section className="runner-profile" aria-label="Perfil del corredor"><header><div className="runner-identity">{typeof runner.avatar_url==='string'&&runner.avatar_url?<img src={runner.avatar_url} alt="" referrerPolicy="no-referrer"/>:<span className="runner-avatar">{name.slice(0,1).toUpperCase()}</span>}<div><h3>{name}</h3><p>Perfil del corredor · Solo consulta</p></div></div><button type="button" className="outline" onClick={onClose}>← Volver a corredores</button></header><dl><div><dt>Nombre de usuario</dt><dd>{String(runner.username??'—')}</dd></div><div><dt>Fecha de registro</dt><dd>{date}</dd></div><div><dt>Biografía</dt><dd>{String(runner.bio??'—')}</dd></div></dl></section>;
}
