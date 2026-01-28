import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';

export default function AdminDashboard() {
  const { isAuthenticated, getAuthHeaders, logout } = useAuth();
  const navigate = useNavigate();
  const api = adminAPI(getAuthHeaders);

  const [siteNote, setSiteNote] = useState('');
  const [feePerPerson, setFeePerPerson] = useState(50);
  const [capacity, setCapacity] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin/login', { replace: true });
      return;
    }
    const load = async () => {
      try {
        const [settings, cap, res] = await Promise.all([
          api.getSettings(),
          api.getCapacity(),
          api.getReservations()
        ]);
        setSiteNote(settings.site_note ?? '');
        setFeePerPerson(Number(settings.fee_per_person) || 50);
        setCapacity(Array.isArray(cap) ? cap : []);
        setReservations(Array.isArray(res) ? res : []);
      } catch (e) {
        if (e.response?.status === 401) {
          logout();
          navigate('/admin/login', { replace: true });
        } else {
          setMessage({ type: 'error', text: 'Veriler yüklenemedi.' });
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated, navigate]);

  const capMap = Object.fromEntries((capacity || []).map((c) => [c.category, c]));

  const handleSaveSettings = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      await api.updateSettings({ site_note: siteNote, fee_per_person: feePerPerson });
      setMessage({ type: 'success', text: 'Ayarlar kaydedildi.' });
    } catch (e) {
      setMessage({ type: 'error', text: e.response?.data?.detail || 'Kaydetme başarısız.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCapacity = async (category, maxCapacity) => {
    setMessage({ type: '', text: '' });
    try {
      await api.updateCapacity(category, Number(maxCapacity));
      setCapacity((prev) =>
        prev.map((c) => (c.category === category ? { ...c, max_capacity: Number(maxCapacity) } : c))
      );
      setMessage({ type: 'success', text: `${category} kontenjanı güncellendi.` });
    } catch (e) {
      setMessage({ type: 'error', text: e.response?.data?.detail || 'Güncelleme başarısız.' });
    }
  };

  const handleApprove = async (id) => {
    setMessage({ type: '', text: '' });
    try {
      await api.approveReservation(id);
      setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)));
      setMessage({ type: 'success', text: 'Rezervasyon onaylandı.' });
    } catch (e) {
      setMessage({ type: 'error', text: e.response?.data?.detail || 'Onaylama başarısız.' });
    }
  };

  const handleReject = async (id) => {
    setMessage({ type: '', text: '' });
    try {
      await api.rejectReservation(id);
      setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)));
      setMessage({ type: 'success', text: 'Rezervasyon reddedildi.' });
    } catch (e) {
      setMessage({ type: 'error', text: e.response?.data?.detail || 'Reddetme başarısız.' });
    }
  };

  if (!isAuthenticated || loading) {
    return (
      <div className="container">
        <div className="card"><p>Yükleniyor…</p></div>
      </div>
    );
  }

  const catLabel = { bay: 'Bay', bayan: 'Bayan', cocuk: 'Çocuk' };

  return (
    <div className="container">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ color: '#fff', fontSize: '1.5rem' }}>Milli Gençlik Vakfı — Admin</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/" className="btn btn-secondary">Anasayfa</Link>
          <button type="button" className="btn btn-secondary" onClick={() => { logout(); navigate('/admin/login'); }}>
            Çıkış
          </button>
        </div>
      </header>

      {message.text && (
        <div className={`card ${message.type === 'error' ? 'error' : 'success'}`}>
          <p className={message.type === 'error' ? 'error' : 'success'}>{message.text}</p>
        </div>
      )}

      <div className="card">
        <h2>Site notu ve ücret</h2>
        <div className="form-group">
          <label>Site notu (duyuru)</label>
          <textarea
            rows={4}
            value={siteNote}
            onChange={(e) => setSiteNote(e.target.value)}
            placeholder="Hoş geldiniz…"
          />
        </div>
        <div className="form-group">
          <label>Kişi başı ücret (TL) — 12+ yaş</label>
          <input
            type="number"
            min={0}
            step={1}
            value={feePerPerson}
            onChange={(e) => setFeePerPerson(Number(e.target.value) || 0)}
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>

      <div className="card">
        <h2>Kontenjan (bay / bayan / çocuk)</h2>
        <p style={{ color: '#555', marginBottom: 16 }}>Bir kategori dolu olunca yeni kayıt alınmaz.</p>
        {['bay', 'bayan', 'cocuk'].map((cat) => {
          const c = capMap[cat] || { category: cat, max_capacity: 0, current_count: 0 };
          return (
            <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
              <strong style={{ minWidth: 80 }}>{catLabel[cat]}</strong>
              <input
                type="number"
                min={0}
                defaultValue={c.max_capacity}
                onBlur={(e) => handleSaveCapacity(cat, e.target.value)}
                style={{ width: 80 }}
              />
              <span style={{ color: '#666' }}>max — şu an: {c.current_count}</span>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Rezervasyonlar</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => api.exportReservationsExcel().catch((e) => setMessage({ type: 'error', text: e.response?.status === 401 ? 'Oturum sonlandı.' : 'Excel indirilemedi.' }))}
          >
            Excel olarak indir
          </button>
        </div>
        {reservations.length === 0 ? (
          <p style={{ color: '#666' }}>Henüz rezervasyon yok.</p>
        ) : (
          <ul style={{ listStyle: 'none' }}>
            {reservations.map((r) => (
              <li
                key={r.id}
                style={{
                  border: '1px solid #e2e8e6',
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 10,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ flex: 1 }}>
                  <strong>{r.contact_name}</strong> — {r.contact_phone}
                  {r.contact_email && ` • ${r.contact_email}`}
                  <br />
                  <small style={{ color: '#666' }}>
                    Bay: {r.count_bay}, Bayan: {r.count_bayan}, Çocuk: {r.count_cocuk} — Toplam: {r.total_amount} TL
                  </small>
                  <br />
                  <small>{r.created_at} — {r.status}</small>
                  {Array.isArray(r.members) && r.members.length > 0 && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #e2e8e6' }}>
                      <strong style={{ fontSize: 13 }}>Katılımcılar:</strong>
                      <ul style={{ margin: '4px 0 0 0', paddingLeft: 18, fontSize: 13, color: '#444' }}>
                        {r.members.map((m, i) => (
                          <li key={i}>
                            {m.first_name} {m.last_name} — {m.gender}, doğum: {m.birth_year ?? '–'}, {m.role}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {r.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-success" onClick={() => handleApprove(r.id)}>Onayla</button>
                    <button type="button" className="btn btn-danger" onClick={() => handleReject(r.id)}>Reddet</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
