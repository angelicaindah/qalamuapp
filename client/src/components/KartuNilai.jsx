import { useEffect, useState } from 'react';
import { fetchProtectedImage } from '../api/client';
import DetailKoreksi from './DetailKoreksi';
import StatusValidasi from './StatusValidasi';

// Satu tulisan siswa: foto, nilai akhir dari guru, dan catatannya
export default function KartuNilai({ data }) {
  const [image, setImage] = useState('');

  useEffect(() => {
    let url = '';
    let alive = true;
    fetchProtectedImage(data.image_url)
      .then((u) => {
        url = u;
        if (alive) setImage(u);
        else if (u) URL.revokeObjectURL(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data.image_url]);

  return (
    <div className="space-y-3">
      {image && <img src={image} alt="Tulisan Anda" className="max-h-64 mx-auto rounded-xl" />}
      {data.validation ? (
        <>
          <p className="font-display text-sm font-bold text-navy">
            Nilai akhir: <span className="text-2xl text-tealbrand-700">{data.score ?? '–'}</span>
          </p>
          <StatusValidasi validation={data.validation} />
          {data.validation.decision === 'disetujui' && <DetailKoreksi data={data} />}
        </>
      ) : (
        <p className="text-xs text-slate-500">Menunggu penilaian guru. Nilai dan catatan akan muncul setelah guru memeriksa.</p>
      )}
    </div>
  );
}