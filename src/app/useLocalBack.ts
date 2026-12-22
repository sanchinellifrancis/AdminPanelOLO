import {useEffect} from 'react';
let handler: (()=>void)|null=null;
export function localBack(){if(!handler)return false;handler();return true;}
export function useLocalBack(active:boolean, close:()=>void){useEffect(()=>{if(!active)return;handler=close;return()=>{if(handler===close)handler=null}},[active,close]);}
