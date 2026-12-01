import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function useCaseData<T>(path: string | null,decode: (value: unknown) => T,revision = 0) {
  const key=`${path}/${revision}`;const [result,setResult]=useState<{key:string;data?:T;error?:string}>();
  useEffect(()=>{if(!path)return;let active=true;api.request(path).then(decode).then(data=>{if(active)setResult({key,data});}).catch(e=>{if(active)setResult({key,error:e instanceof Error?e.message:'Chưa tải được khiếu nại.'});});return()=>{active=false;};},[path,decode,key]);
  return {data:result?.key===key?result.data:undefined,error:result?.key===key?result.error:undefined,loading:!!path&&result?.key!==key};
}
