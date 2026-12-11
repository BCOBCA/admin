import { Platform } from 'react-native';
import { api } from './api';

export async function exportFinanceWorkbook(section:string,query:string){
  if(Platform.OS!=='web')throw new Error('Mở Admin trên trình duyệt để tải Excel.');
  const result=await api.request(`/admin/marketplace-finance/reports/${section}/workbook?${query}`,'GET',undefined,undefined,{timeoutMs:60000}) as {fileName?:unknown;contentType?:unknown;contentBase64?:unknown};
  if(typeof result?.fileName!=='string'||typeof result.contentBase64!=='string'||result.contentType!=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')throw new Error('File báo cáo không hợp lệ.');
  const bytes=Uint8Array.from(atob(result.contentBase64),c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:result.contentType}));
  const link=document.createElement('a');link.href=url;link.download=result.fileName.replace(/[^\p{L}\p{N}._-]/gu,'_');
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
