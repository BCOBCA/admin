export type StoreDocument = { fileName: string; contentType: string; content: string };

export function decodeStoreDocument(value: unknown): StoreDocument {
  const file = value as StoreDocument | null;
  if (!file || !['image/png', 'image/jpeg', 'application/pdf'].includes(file.contentType)
    || typeof file.fileName !== 'string' || typeof file.content !== 'string'
    || !file.content.length || file.content.length > 14000000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(file.content)) {
    throw new Error('Giấy tờ không hợp lệ.');
  }
  return file;
}
