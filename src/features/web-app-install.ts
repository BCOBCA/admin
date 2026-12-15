export type InstallPrompt = { preventDefault: () => void; prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };
export type InstallState = { canPrompt: boolean; installed: boolean; busy: boolean; error: string };
export type InstallResult = 'guide' | 'accepted' | 'dismissed' | 'installed' | 'busy' | 'error';

export class WebAppInstallController {
  private state: InstallState = { canPrompt: false, installed: false, busy: false, error: '' };
  private prompt: InstallPrompt | null = null;
  private nativeInstall?: () => Promise<unknown>;
  private listeners = new Set<() => void>();
  constructor(nativeInstall?: () => Promise<unknown>) { this.nativeInstall = nativeInstall; this.state.canPrompt = !!nativeInstall; }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(patch: Partial<InstallState>) { this.state = { ...this.state, ...patch }; this.listeners.forEach(listener => listener()); }
  capture(prompt: InstallPrompt) {
    if (this.state.installed) return;
    prompt.preventDefault(); this.prompt = prompt; this.update({ canPrompt: true, error: '' });
  }
  markInstalled() { this.prompt = null; this.update({ installed: true, canPrompt: false, busy: false, error: '' }); }
  async install(): Promise<InstallResult> {
    if (this.state.installed) return 'installed';
    if (this.state.busy) return 'busy';
    const prompt = this.prompt;
    if (!this.nativeInstall && !prompt) return 'guide';
    this.prompt = null;
    this.update({ busy: true, canPrompt: false, error: '' });
    try {
      // Invoke within the original click gesture, before any asynchronous work.
      if (this.nativeInstall) { await this.nativeInstall(); this.markInstalled(); return 'installed'; }
      await prompt!.prompt();
      const result = await prompt!.userChoice;
      return result.outcome === 'accepted' ? 'accepted' : 'dismissed';
    } catch (error) {
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return 'dismissed';
      this.update({ error: 'Chưa thể mở cài đặt. Bạn có thể làm theo hướng dẫn của trình duyệt.' });
      return 'error';
    } finally { this.update({ busy: false, canPrompt: !this.state.installed && (!!this.nativeInstall || !!this.prompt) }); }
  }
}

export function installationHelp(userAgent: string, maxTouchPoints: number) {
  if (/iPhone|iPad|iPod/i.test(userAgent) || /Macintosh/i.test(userAgent) && maxTouchPoints > 1)
    return { title: 'Cài web app trên iPhone / iPad', steps: ['Mở trang web này bằng Safari.', 'Nhấn Chia sẻ (biểu tượng ô vuông có mũi tên lên).', 'Chọn “Thêm vào màn hình chính”. Nếu có, bật “Mở dưới dạng ứng dụng web”.', 'Nhấn “Thêm” để hoàn tất.'] };
  if (/Android/i.test(userAgent))
    return { title: 'Cài web app trên Android', steps: ['Mở trang web này bằng Chrome trên điện thoại.', 'Nhấn menu ⋮ ở góc trình duyệt.', 'Chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”, rồi xác nhận.'] };
  if (/Macintosh/i.test(userAgent) && /Safari/i.test(userAgent) && !/Chrome|Chromium|Edg/i.test(userAgent))
    return { title: 'Cài web app trên Mac', steps: ['Trong Safari hỗ trợ tính năng này, chọn menu Tệp (File).', 'Chọn “Thêm vào Dock” (Add to Dock), rồi nhấn “Thêm”.', 'Nếu không thấy tùy chọn, mở trang bằng Chrome hoặc Edge và chọn cài đặt ứng dụng.'] };
  return { title: 'Cài web app trên máy tính', steps: ['Mở trang web này bằng Chrome hoặc Microsoft Edge.', 'Nhấn biểu tượng cài đặt trên thanh địa chỉ, hoặc mở menu ⋮ / … rồi tìm “Cài đặt” / “Ứng dụng”.', 'Chọn cài trang web này làm ứng dụng và xác nhận. Nếu không thấy, hãy dùng Chrome hoặc Edge phiên bản mới.'] };
}
