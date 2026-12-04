import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function useFinanceOverview<T>(path:string|null,decode:(value:unknown)=>T,revision=0){
  const key=`${path}/${revision}`;
  const [result,setResult]=useState<{key:string;data?:T;error?:string}>();
  useEffect(()=>{
    if(!path)return;let active=true;
    api.request(path,'GET',undefined,undefined,{timeoutMs:60000}).then(decode).then(data=>{if(active)setResult({key,data});}).catch(e=>{if(active)setResult({key,error:e instanceof Error?e.message:'Không tải được dữ liệu tài chính.'});});
    return()=>{active=false;};
  },[path,key,decode]);
  return {data:result?.key===key?result.data:undefined,previousData:result?.data,error:result?.key===key?result.error:undefined,loading:!!path&&result?.key!==key};
}
