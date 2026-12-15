import { useEffect, useState } from 'react';
import { Trash2, Shield } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminPanel() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () => api('/api/admin/users').then(setUsers).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const changeRole = async (u, role) => {
    if (role === u.role) return;
    setErr('');
    setBusyId(u.id);
    try {
      await api(`/api/admin/users/${u.id}/role`, { method: 'PATCH', body: { role } });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusyId(null);
      load(); // selalu muat ulang agar pilihan di layar sama dengan data server
    }
  };

  const removeUser = async (u) => {
    if (!window.confirm(`Hapus akun ${u.name} (${u.email})? Seluruh riwayat dan foto milik akun ini ikut terhapus dan tidak bisa dikembalikan.`)) return;
    setErr('');
    setBusyId(u.id);
    try {
      await api(`/api/admin/users/${u.id}`, { method: 'DELETE' });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusyId(null);
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-navy flex items-center gap-2">
          <Shield className="w-5 h-5 text-tealbrand-600" /> Kelola Akun Pengguna
        </h2>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-navy/5 text-navy">
          Total {users.length} Akun
        </span>
      </div>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}

      <div className="bg-white rounded-3xl border border-[#EAE3D5] overflow-hidden">
        <div className="divide-y divide-[#F0EAE0]">
          {users.map((u) => {
            const self = u.id === me?.id;
            return (
              <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-cream/40 transition">
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-navy truncate">{u.name}{self ? ' (Anda)' : ''}</p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <select
                    value={u.role}
                    disabled={self || busyId === u.id}
                    title={self ? 'Peran akun sendiri tidak bisa diubah' : undefined}
                    aria-label={`Peran ${u.name}`}
                    onChange={(e) => changeRole(u, e.target.value)}
                    className="h-9 px-3 rounded-xl border border-[#DFD8C8] text-xs font-semibold bg-cream text-navy disabled:opacity-60"
                  >
                    <option value="siswa">Siswa</option>
                    <option value="guru">Guru</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeUser(u)}
                    disabled={self || busyId === u.id}
                    title={self ? 'Akun sendiri tidak bisa dihapus' : 'Hapus akun'}
                    aria-label={`Hapus akun ${u.name}`}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
