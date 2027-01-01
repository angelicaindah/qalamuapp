export const getToken = () => localStorage.getItem('qm_token');
export const setToken = (t) => (t ? localStorage.setItem('qm_token', t) : localStorage.removeItem('qm_token'));

// Dipicu saat server menolak token (kedaluwarsa, akun dihapus) agar aplikasi kembali ke halaman login
export const UNAUTHORIZED_EVENT = 'qm:unauthorized';

export async function api(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(path, { ...options, headers, body });
  } catch {
    throw Object.assign(new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // 401 pada endpoint login/daftar berarti salah kata sandi, bukan sesi habis
    if (res.status === 401 && token && !path.startsWith('/api/auth/')) {
      setToken(null);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw Object.assign(new Error(data.message || 'Terjadi kesalahan'), { status: res.status, data });
  }
  return data;
}

// Mengambil gambar yang dilindungi token sebagai blob URL. Pemanggil wajib memanggil URL.revokeObjectURL bila selesai.
export async function fetchProtectedImage(url) {
  const token = getToken();
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) return '';
  return URL.createObjectURL(await res.blob());
}