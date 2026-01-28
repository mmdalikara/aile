import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPublicNote, getFee, getCapacity } from '../services/api';
import ReservationForm from '../components/ReservationForm';

export default function Home() {
  const [note, setNote] = useState('');
  const [fee, setFee] = useState(50);
  const [capacity, setCapacity] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getPublicNote(), getFee(), getCapacity()])
      .then(([n, f, c]) => {
        setNote(n.note || '');
        setFee(typeof f.fee === 'number' ? f.fee : 50);
        setCapacity(c.capacity || {});
      })
      .catch((e) => {
        const isNetlify = typeof window !== 'undefined' && /\.netlify\.app$/i.test(window.location?.hostname || '');
        setError(
          isNetlify
            ? 'Sunucuya bağlanılamadı. Netlify ayarlarında VITE_API_URL (backend adresi) tanımlı olmalı ve backend (Render vb.) çalışır durumda olmalıdır.'
            : 'Ayarlar yüklenemedi.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <p>Yükleniyor…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <header style={{ textAlign: 'center', marginBottom: 24 }}>
        <img src="/mgv-logo.png" alt="Milli Gençlik Vakfı" style={{ maxWidth: 160, height: 'auto', marginBottom: 12 }} />
        <h1 style={{ color: '#fff', fontSize: '1.75rem', marginBottom: 4 }}>Milli Gençlik Vakfı</h1>
        <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '1rem', marginBottom: 12, fontStyle: 'italic' }}>Önce ahlak ve maneviyat...</p>
        <Link to="/admin/login" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Admin girişi</Link>
      </header>

      {error && <div className="card"><p className="error">{error}</p></div>}

      {note && (
        <div className="card">
          <p style={{ whiteSpace: 'pre-wrap' }}>{note}</p>
        </div>
      )}

      <div className="card" style={{ textAlign: 'center' }}>
        <img src="/wp-qr.png" alt="Aile WP grubu QR kodu" style={{ maxWidth: 200, height: 'auto', display: 'block', margin: '0 auto 16px' }} />
        <p style={{ margin: 0, color: '#555', fontSize: 15, lineHeight: 1.5 }}>
          Çalışmalardan daha hızlı haber almak için Aile WP grubuna dahil olabilirsiniz.
        </p>
      </div>

      <ReservationForm fee={fee} capacity={capacity} />
    </div>
  );
}
