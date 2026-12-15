export const getToken = () => localStorage.getItem('qm_token');
export const setToken = (t) => (t ? localStorage.setItem('qm_token', t) : localStorage.removeItem('qm_token'));

export async function api(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const res = await fetch(path, { ...options, headers, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan');
  return data;
}

export async function fetchProtectedImage(url) {
  const token = getToken();
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) return '';
  return URL.createObjectURL(await res.blob());
}

// Membuka atau mengunduh berkas yang dilindungi token (mis. PDF materi).
// Token dikirim lewat header, bukan di alamat URL, jadi tidak tersimpan di riwayat browser.
export async function openProtectedFile(url, { download = false, filename = 'materi.pdf' } = {}) {
  // Jendela baru dibuka lebih dulu (saat klik) supaya tidak diblokir pemblokir pop-up
  const win = download ? null : window.open('', '_blank');
  const asDownload = download || !win;
  try {
    const token = getToken();
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'Gagal membuka berkas');
    }
    const objUrl = URL.createObjectURL(await res.blob());
    if (asDownload) {
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      win.location.href = objUrl;
    }
    setTimeout(() => URL.revokeObjectURL(objUrl), 5 * 60 * 1000);
  } catch (err) {
    if (win) win.close();
    throw err;
  }
}
