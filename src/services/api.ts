const BASE=(import.meta.env.VITE_API_URL||'http://localhost:3001').replace(/\/$/,'');
export type Session={access_token:string;refresh_token:string;expires_at?:number};
export type User={id:string;email?:string};
export type LoginResult={data:{user:User;session:Session;must_change_credentials?:boolean}};
export type ApiResult<T>={data:T};
export class ApiError extends Error {constructor(public status:number,message:string){super(message);}}
function apiErrorMessage(status:number,payload:unknown):string{
 const data=payload&&typeof payload==='object'?payload as Record<string,unknown>:{};
 const base=typeof data.error==='string'&&data.error.trim()?data.error.trim():typeof data.message==='string'&&data.message.trim()?data.message.trim():`No se pudo completar la operación (HTTP ${status}).`;
 const fields=Array.isArray(data.fields)?data.fields:[];
 const details=fields.slice(0,5).map((f:unknown)=>{
  if(!f||typeof f!=='object')return '';
  const field=f as Record<string,unknown>;
  return `${typeof field.field==='string'?field.field:'Campo'}: ${typeof field.message==='string'?field.message:'Valor inválido'}`;
 }).filter(Boolean);
 return details.length?`${base} ${details.join('; ')}`:base;
}
async function request<T>(path:string,token?:string,options:RequestInit={}):Promise<T>{
 const headers=new Headers(options.headers);headers.set('Content-Type','application/json');if(token)headers.set('Authorization',`Bearer ${token}`);const companyId=sessionStorage.getItem('olo_active_company');if(companyId)headers.set('X-OLO-Company-ID',companyId);
 let response:Response;
 try{response=await fetch(`${BASE}${path}`,{...options,headers});}catch{throw new ApiError(0,'No se pudo conectar con OLO API. Revisá que el backend esté encendido y CORS_ORIGINS incluya http://localhost:5173.');}
 const payload=await response.json().catch(()=>({}));
 if(!response.ok){if(response.status===401&&token&&path!=='/api/v1/auth/activate-super-admin')window.dispatchEvent(new Event('olo-session-unauthorized'));throw new ApiError(response.status,apiErrorMessage(response.status,payload));}
 return payload as T;
}
export type CompanyBranding={company_id:string;primary_color:string;secondary_color:string;background_color:string;text_color:string;logo_storage_path:string|null;logo_url:string|null;updated_at:string};
export type Company={id:string;name:string;slug:string;status:string};
export type CompanyUserSearch={id:string;username:string|null;display_name:string|null};
export type CompanyMembership={company_id:string;status:string;companies:Company|null};
export const api={
 custom:<T>(path:string,token:string,options:RequestInit={})=>request<ApiResult<T>>(path,token,options),
 companyBranding:(token:string)=>request<ApiResult<CompanyBranding>>('/api/v1/company/branding',token),
 adminCompanyBranding:(token:string,id:string)=>request<ApiResult<CompanyBranding>>(`/api/v1/admin/companies/${encodeURIComponent(id)}/branding`,token),
 saveCompanyBranding:(token:string,id:string,colors:Pick<CompanyBranding,'primary_color'|'secondary_color'|'background_color'|'text_color'>)=>request<ApiResult<CompanyBranding>>(`/api/v1/admin/companies/${encodeURIComponent(id)}/branding`,token,{method:'PATCH',body:JSON.stringify(colors)}),
 uploadCompanyLogo:async(token:string,id:string,file:File):Promise<ApiResult<CompanyBranding>>=>{
  const headers=new Headers({'Authorization':`Bearer ${token}`,'Content-Type':file.type});
  let response:Response;
  try{response=await fetch(`${BASE}/api/v1/admin/companies/${encodeURIComponent(id)}/branding/logo`,{method:'PUT',headers,body:file});}catch{throw new ApiError(0,'No se pudo conectar con OLO API.');}
  const payload=await response.json().catch(()=>({}));
  if(!response.ok){if(response.status===401&&token)window.dispatchEvent(new Event('olo-session-unauthorized'));throw new ApiError(response.status,apiErrorMessage(response.status,payload));}
  return payload as ApiResult<CompanyBranding>;
 },
 deleteCompanyLogo:(token:string,id:string)=>request<ApiResult<CompanyBranding>>(`/api/v1/admin/companies/${encodeURIComponent(id)}/branding/logo`,token,{method:'DELETE'}),
 searchCompanyUsers:(token:string,q:string)=>request<ApiResult<CompanyUserSearch[]>>(`/api/v1/admin/company-user-search?q=${encodeURIComponent(q)}`,token),
 companies:(token:string)=>request<ApiResult<Company[]>>('/api/v1/admin/companies',token),
 myCompanies:(token:string)=>request<ApiResult<CompanyMembership[]>>('/api/v1/me/companies',token),
 createCompany:(token:string,name:string,slug:string)=>request<ApiResult<Company>>('/api/v1/admin/companies',token,{method:'POST',body:JSON.stringify({name,slug})}),
 setCompanyActive:(token:string,id:string,active:boolean)=>request<ApiResult<{company_id:string;status:string;affected_members:number}>>(`/api/v1/admin/companies/${encodeURIComponent(id)}/status`,token,{method:'PATCH',body:JSON.stringify({active})}),
 deleteCompany:(token:string,id:string,reason:string)=>request<ApiResult<{company_id:string;status:string;affected_members:number}>>(`/api/v1/admin/companies/${encodeURIComponent(id)}/delete`,token,{method:'POST',body:JSON.stringify({reason})}),
 addCompanyMember:(token:string,companyId:string,user_id:string)=>request<ApiResult<unknown>>(`/api/v1/admin/companies/${encodeURIComponent(companyId)}/members`,token,{method:'POST',body:JSON.stringify({user_id,status:'active'})}),
 addCompanyAdmin:(token:string,companyId:string,user_id:string)=>request<ApiResult<unknown>>(`/api/v1/admin/companies/${encodeURIComponent(companyId)}/admins`,token,{method:'POST',body:JSON.stringify({user_id,role:'admin'})}),
 activateSuperAdmin:(token:string,email:string,password:string,current_password:string)=>request<{success:boolean;message:string;requires_login:boolean;session_revoked:boolean}>('/api/v1/auth/activate-super-admin',token,{method:'POST',body:JSON.stringify({email,password,current_password})}),
 login:(email:string,password:string)=>request<LoginResult>('/api/v1/auth/login',undefined,{method:'POST',body:JSON.stringify({email,password})}),
 refresh:(refresh_token:string)=>request<{data:{session:Session}}>('/api/v1/auth/refresh',undefined,{method:'POST',body:JSON.stringify({refresh_token})}),
 session:(token:string)=>request<ApiResult<{user_id:string;email?:string;profile?:{display_name?:string;username?:string};must_change_credentials?:boolean;role:'runner'|'organizer'|'admin'|'super_admin'}>>('/api/v1/auth/session',token),
 updateMyProfile:(token:string,username:string,display_name:string)=>request<ApiResult<{id:string;username:string;display_name:string}>>('/api/v1/auth/me/profile',token,{method:'PATCH',body:JSON.stringify({username,display_name})}),
 dashboard:(token:string)=>request<ApiResult<Record<string,number>>>('/api/v1/admin/dashboard',token),
 updateUserProfile:(token:string,id:string,body:{username:string;display_name:string;bio?:string|null})=>request<ApiResult<Record<string,unknown>>>(`/api/v1/admin/users/${encodeURIComponent(id)}/profile`,token,{method:'PATCH',body:JSON.stringify(body)}),
 users:(token:string)=>request<ApiResult<Record<string,unknown>[]>>('/api/v1/admin/users?limit=100',token),
 administrators:(token:string)=>request<ApiResult<Record<string,unknown>[]>>('/api/v1/admin/administrators',token),
 runners:(token:string)=>request<ApiResult<Record<string,unknown>[]>>('/api/v1/admin/runners?limit=100',token),
 challenges:(token:string)=>request<ApiResult<Record<string,unknown>[]>>('/api/v1/admin/challenges?limit=100',token),
 runHistory:(token:string)=>request<ApiResult<Record<string,unknown>[]>>('/api/v1/admin/runs?limit=100',token),
 catalog:(name:'cities'|'zones'|'routes'|'clubs'|'sponsors'|'challenges',token:string)=>request<ApiResult<Record<string,unknown>[]>>(name==='challenges'?'/api/v1/admin/content/challenges':(['routes','clubs','sponsors'].includes(name)?`/api/v1/admin/content/${name}`:`/api/v1/${name}?limit=100`),token),
 uploadContentImage:(token:string,kind:'clubs'|'sponsors',filename:string,mime:string,base64:string)=>request<ApiResult<{url:string}>>('/api/v1/admin/content-images',token,{method:'POST',body:JSON.stringify({kind,filename,mime,base64})}),
 saveCatalog:(name:'cities'|'zones'|'routes'|'clubs'|'sponsors'|'challenges',token:string,body:Record<string,unknown>,id?:string)=>request<ApiResult<Record<string,unknown>>>(`/api/v1/admin/content/${name}${id?'/'+encodeURIComponent(id):''}`,token,{method:id?'PATCH':'POST',body:JSON.stringify(body)}),
 deleteCatalog:(name:'cities'|'zones'|'routes'|'clubs'|'sponsors'|'challenges',token:string,id:string)=>request<unknown>(`/api/v1/admin/content/${name}/${encodeURIComponent(id)}`,token,{method:'DELETE'}),
 adminActivity:(token:string)=>request<unknown>('/api/v1/auth/admin-activity',token,{method:'POST'}),
 logout:(token:string)=>request<unknown>('/api/v1/auth/logout',token,{method:'POST'})
};
