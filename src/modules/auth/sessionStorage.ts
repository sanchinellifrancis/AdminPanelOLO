import type { Session } from '../../services/api';
export const IDLE_MS=30*60*1000;
export const ACTIVITY_KEY='olo_last_user_activity';
export const stored=()=>{try{const last=Number(sessionStorage.getItem(ACTIVITY_KEY)||'0');if(!last||Date.now()-last>=IDLE_MS){sessionStorage.removeItem('olo_session');sessionStorage.removeItem('olo_active_company');sessionStorage.removeItem(ACTIVITY_KEY);return null;}return JSON.parse(sessionStorage.getItem('olo_session')||'null') as Session|null}catch{return null}};
