import { Platform } from 'react-native';
import { api } from './api';

export async function downloadFinanceWorkbook(section:string,query:string){
  if(Platform.OS!=='web')throw new Error('Mở trang quản trị trên trình duyệt để tải file Excel.');
  const data=await api.request(`/admin/marketplace-finance/reports/${encodeURIComponent(section)}/workbook?${query}`) as {fileName:string;contentType:string;contentBase64:string};
  if(!data||typeof data.fileName!=='string'||!data.fileName.endsWith('.xlsx')||data.contentType!=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'||typeof data.contentBase64!=='string')throw new Error('Dữ liệu Excel không hợp lệ.');
  const bytes=Uint8Array.from(atob(data.contentBase64),c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:data.contentType})),link=document.createElement('a');
  link.href=url;link.download=data.fileName.replace(/[\\/:*?"<>|]/g,'_');link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
