export type AdminUser = { id: string; fullName: string; roles: string[] };
type Snapshot = { user: AdminUser | null; expiresAt: number; error: string };
type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
export type RequestOptions = { timeoutMs?: number };

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfterMs: number;
  constructor(message: string, status = 0, retryAfterMs = 30000) { super(message); this.status = status; this.retryAfterMs = retryAfterMs; }
}

export class AdminApi {
  private baseUrl: string;
  private fetcher: Fetcher;
  private native: boolean;
  private token: string | null = null;
  private nativeRefreshToken: string | null = null;
  private generation = 0;
  private snapshot: Snapshot = { user: null, expiresAt: 0, error: '' };
  private listeners = new Set<() => void>();
  private refreshing: Promise<void> | null = null;
  private restoring: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private refreshAt = 0;
  private refreshFailure: ApiError | null = null;
  private refreshRetryAt = 0;

  constructor(baseUrl: string, fetcher: Fetcher = fetch, native = false) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); this.fetcher = fetcher; this.native = native;
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(snapshot: Snapshot) { this.snapshot = snapshot; this.listeners.forEach(listener => listener()); }
  private clear(error = '') {
    this.generation++; this.token = null; this.nativeRefreshToken = null; this.refreshing = null; this.restoring = null;
    this.refreshAt = 0; this.refreshFailure = null; this.refreshRetryAt = 0;
    this.publish({ user: null, expiresAt: 0, error });
  }
  private assertGeneration(generation: number) {
    if (generation !== this.generation) throw new ApiError('Phiên đăng nhập đã thay đổi.');
  }
  private lock<T>(operation: () => Promise<T>): Promise<T> {
    // Same cookie rotation lock as the buyer/seller clients on this browser origin.
    const run = () => !this.native && typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('bcobca-session', operation) : operation();
    const pending = this.queue.then(run, run);
    this.queue = pending.then(() => undefined, () => undefined);
    return pending;
  }
  private accept(data: unknown, generation: number) {
    this.assertGeneration(generation);
    const result = data as Record<string, unknown> | null;
    const user = result?.user as Record<string, unknown> | undefined;
    const expiresAt = typeof result?.expiresAt === 'string' ? Date.parse(result.expiresAt) : NaN;
    if (!result || typeof result.accessToken !== 'string' || !result.accessToken.trim() || !Number.isFinite(expiresAt)
      || !user || typeof user.id !== 'string' || !user.id || typeof user.fullName !== 'string'
      || !Array.isArray(user.roles) || !user.roles.every(role => typeof role === 'string')
      || (this.native && (typeof result.refreshToken !== 'string' || !result.refreshToken))) {
      throw new ApiError('Phản hồi phiên đăng nhập không hợp lệ.', 401);
    }
    if (!user.roles.some(role => role === 'Admin' || role === 'SuperAdmin')) throw new ApiError('Tài khoản không có quyền quản trị.', 403);
    if (this.snapshot.user && this.snapshot.user.id !== user.id) throw new ApiError('Tài khoản đã thay đổi. Vui lòng đăng nhập lại.', 401);
    this.token = result.accessToken;
    this.refreshAt = expiresAt - Math.min(60000, Math.max(0, expiresAt - Date.now()) / 2);
    this.refreshFailure = null; this.refreshRetryAt = 0;
    this.nativeRefreshToken = this.native ? result.refreshToken as string : null;
    this.publish({ user: { id: user.id, fullName: user.fullName, roles: user.roles }, expiresAt, error: '' });
  }
  private async send(path: string, method: string, body?: unknown, idempotencyKey?: string, timeoutMs = 15000): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (!multipart) headers['Content-Type'] = 'application/json';
      if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
      if (this.token) headers.Authorization = `Bearer ${this.token}`;
      if (this.native) headers['X-Client-Platform'] = 'native';
      const fetcher = this.fetcher;
      const response = await fetcher(`${this.baseUrl}${path}`, {
        method, headers, credentials: 'include', signal: controller.signal,
        ...(body === undefined ? {} : { body: multipart ? body : JSON.stringify(body) }),
      });
      if (response.status === 401) throw new ApiError('Thông tin đăng nhập hoặc phiên đăng nhập không hợp lệ.', 401);
      const payload = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
      if (!response.ok || payload?.success !== true) {
        const retryAfter = response.headers.get('retry-after');
        const delay = retryAfter ? Number.isFinite(Number(retryAfter)) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now() : 30000;
        throw new ApiError(response.status >= 500 ? 'Máy chủ gặp lỗi. Vui lòng thử lại.' : typeof payload?.message === 'string' ? payload.message : 'Phản hồi API không hợp lệ.', response.status, Number.isFinite(delay) ? Math.min(300000, Math.max(1000, delay)) : 30000);
      }
      return payload.data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (controller.signal.aborted) throw new ApiError('Máy chủ phản hồi quá lâu, đã hết thời gian chờ. Vui lòng thử lại.', 408);
      throw new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.');
    } finally { clearTimeout(timer); }
  }
  private async postSession(path: string, generation: number) {
    for (let attempt = 0; ; attempt++) {
      this.assertGeneration(generation);
      try { return await this.send(path, 'POST', { refreshToken: this.nativeRefreshToken }); }
      catch (error) {
        if (attempt || !(error instanceof ApiError) || error.status !== 409) throw error;
        // Another browser tab may just have rotated the cookie.
        await new Promise(resolve => setTimeout(resolve, 250));
      }
    }
  }
  async login(identifier: string, password: string) {
    this.clear(); const generation = this.generation;
    await this.lock(async () => {
      this.assertGeneration(generation);
      this.accept(await this.send('/auth/login', 'POST', { identifier: identifier.trim(), password, deviceName: 'BCOBCA Admin' }), generation);
    });
  }
  restore(): Promise<void> {
    if (this.restoring) return this.restoring;
    const generation = this.generation;
    const pending = this.lock(async () => {
      try {
        const data = await this.postSession('/auth/session', generation);
        this.assertGeneration(generation);
        if (data === null) { this.clear(); return; }
        this.accept(data, generation);
      } catch (error) {
        if (generation === this.generation) this.clear(error instanceof ApiError && error.status === 403 ? error.message : 'Không thể khôi phục phiên. Vui lòng đăng nhập lại.');
      }
    });
    const tracked = pending.finally(() => { if (this.restoring === tracked) this.restoring = null; });
    this.restoring = tracked; return tracked;
  }
  private renew(): Promise<void> {
    if (this.refreshing) return this.refreshing;
    if (this.refreshFailure && Date.now() < this.refreshRetryAt) return Promise.reject(this.refreshFailure);
    const generation = this.generation;
    const pending = this.lock(async () => {
      try {
        this.accept(await this.postSession('/auth/refresh', generation), generation);
        if (this.snapshot.expiresAt <= Date.now()) throw new ApiError('Máy chủ trả về token đã hết hạn.', 401);
      } catch (error) {
        if (generation === this.generation && error instanceof ApiError) {
          if (error.status === 401 || error.status === 403) this.clear('Phiên không còn hợp lệ. Vui lòng đăng nhập lại.');
          else { this.refreshFailure = error; this.refreshRetryAt = Date.now() + error.retryAfterMs; }
        }
        throw error;
      }
    });
    const tracked = pending.finally(() => { if (this.refreshing === tracked) this.refreshing = null; });
    this.refreshing = tracked; return tracked;
  }
  async ensureFresh(): Promise<void> {
    if (!this.snapshot.user) return;
    if (this.refreshing) { await this.refreshing; return; }
    if (Date.now() >= this.refreshAt) await this.renew();
  }
  async request(path: string, method = 'GET', body?: unknown, idempotencyKey?: string, options: RequestOptions = {}): Promise<unknown> {
    const timeoutMs=options.timeoutMs??15000;
    if(!Number.isInteger(timeoutMs)||timeoutMs<1000||timeoutMs>120000)throw new ApiError('Thời gian chờ yêu cầu không hợp lệ.',400);
    const generation = this.generation;
    try { await this.ensureFresh(); }
    catch (error) {
      this.assertGeneration(generation);
      if (!this.token || this.snapshot.expiresAt <= Date.now()) throw error;
    }
    this.assertGeneration(generation);
    if (!this.snapshot.user) throw new ApiError('Vui lòng đăng nhập quản trị.', 401);
    const token = this.token;
    try {
      const data = await this.send(path, method, body, idempotencyKey, timeoutMs); this.assertGeneration(generation); return data;
    } catch (error) {
      this.assertGeneration(generation);
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      if (token === this.token) await this.renew();
      this.assertGeneration(generation);
      try {
        const data = await this.send(path, method, body, idempotencyKey, timeoutMs); this.assertGeneration(generation); return data;
      } catch (retryError) {
        if (generation === this.generation && retryError instanceof ApiError && retryError.status === 401) this.clear('Phiên không còn hợp lệ. Vui lòng đăng nhập lại.');
        throw retryError;
      }
    }
  }
  get(path: string) { return this.request(path); }
  async logout() {
    const refreshToken = this.nativeRefreshToken;
    this.clear();
    await this.lock(() => this.send('/auth/logout', 'POST', { refreshToken }));
  }
}
