import React, { useState, useMemo } from 'react';
import { createReservation } from '../services/api';

const ROLES = [
  { value: 'anne', label: 'Anne' },
  { value: 'baba', label: 'Baba' },
  { value: 'cocuk', label: 'Çocuk' },
  { value: 'diger', label: 'Diğer' }
];

const GENDERS = [
  { value: 'erkek', label: 'Erkek' },
  { value: 'kadin', label: 'Kadın' }
];

const CURRENT_YEAR = new Date().getFullYear();
const FREE_AGE_MAX = 11;

function ageFromYear(year) {
  if (year == null || year === '') return null;
  const y = parseInt(year, 10);
  if (Number.isNaN(y)) return null;
  return CURRENT_YEAR - y;
}

function categoryForMember(gender, birthYear) {
  const age = ageFromYear(birthYear);
  if (age == null) return null;
  const g = String(gender || '').toLowerCase();
  if (age <= FREE_AGE_MAX) return 'cocuk';
  if (g === 'erkek') return 'bay';
  if (g === 'kadin') return 'bayan';
  return null;
}

export default function ReservationForm({ fee, capacity }) {
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [members, setMembers] = useState([
    { first_name: '', last_name: '', gender: '', birth_year: '', role: 'anne' }
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDekontModal, setShowDekontModal] = useState(false);

  const cap = useMemo(() => ({
    bay: capacity.bay || { max: 0, current: 0 },
    bayan: capacity.bayan || { max: 0, current: 0 },
    cocuk: capacity.cocuk || { max: 0, current: 0 }
  }), [capacity]);

  const { counts, totalPaid, totalPeople, canSubmit, fullCategories } = useMemo(() => {
    const c = { bay: 0, bayan: 0, cocuk: 0 };
    let paid = 0;
    let valid = true;
    for (const m of members) {
      const cat = categoryForMember(m.gender, m.birth_year);
      if (cat) c[cat]++;
      const age = ageFromYear(m.birth_year);
      if (age != null && age > FREE_AGE_MAX) paid += fee;
      if (!m.first_name?.trim() || !m.last_name?.trim() || !m.gender || !m.birth_year) valid = false;
    }
    const total = c.bay + c.bayan + c.cocuk;
    const bayOk = cap.bay.max <= 0 || cap.bay.current + c.bay <= cap.bay.max;
    const bayanOk = cap.bayan.max <= 0 || cap.bayan.current + c.bayan <= cap.bayan.max;
    const cocukOk = cap.cocuk.max <= 0 || cap.cocuk.current + c.cocuk <= cap.cocuk.max;
    const submitOk =
      contactName.trim() &&
      total >= 1 &&
      valid &&
      String(contactPhone).replace(/\D/g, '').length === 10 &&
      !String(contactPhone).replace(/\D/g, '').startsWith('0') &&
      bayOk &&
      bayanOk &&
      cocukOk;

    const full = [];
    if (cap.bay.max > 0 && cap.bay.current >= cap.bay.max) full.push('Bay');
    if (cap.bayan.max > 0 && cap.bayan.current >= cap.bayan.max) full.push('Bayan');
    if (cap.cocuk.max > 0 && cap.cocuk.current >= cap.cocuk.max) full.push('Çocuk');

    return {
      counts: c,
      totalPaid: paid,
      totalPeople: total,
      canSubmit: submitOk,
      fullCategories: full
    };
  }, [members, contactName, contactPhone, cap, fee]);

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw.length <= 10 && (raw === '' || raw[0] !== '0')) setContactPhone(raw);
  };

  const addMember = () => {
    setMembers([...members, { first_name: '', last_name: '', gender: '', birth_year: '', role: 'anne' }]);
  };

  const removeMember = (index) => {
    if (members.length <= 1) return;
    setMembers(members.filter((_, i) => i !== index));
  };

  const updateMember = (index, field, value) => {
    const next = [...members];
    next[index] = { ...next[index], [field]: value };
    setMembers(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!canSubmit) {
      setError('Lütfen iletişim bilgilerini ve tüm katılımcıların ad, soyad, cinsiyet ile doğum yılını doldurun. Telefon 10 haneli (5xxxxxxxxx) olmalı.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        contact_name: contactName.trim(),
        contact_phone: String(contactPhone).replace(/\D/g, ''),
        contact_email: contactEmail.trim() || null,
        members: members.map((m) => ({
          first_name: m.first_name.trim(),
          last_name: m.last_name.trim(),
          gender: m.gender,
          birth_year: m.birth_year ? parseInt(m.birth_year, 10) : null,
          role: m.role
        }))
      };
      const res = await createReservation(payload);
      setSuccess(res.message || 'Rezervasyon alındı.');
      setContactName('');
      setContactPhone('');
      setContactEmail('');
      setMembers([{ first_name: '', last_name: '', gender: '', birth_year: '', role: 'anne' }]);
      setShowDekontModal(true);
    } catch (err) {
      const raw = err.response?.data?.detail ?? err.message;
      let msg = raw;
      if (Array.isArray(raw) && raw.length && typeof raw[0] === 'object' && raw[0]?.msg) {
        msg = raw.map((o) => (o.loc ? `${o.loc.slice(-1).join('.')}: ${o.msg}` : o.msg)).join(' ');
      } else if (Array.isArray(raw)) {
        msg = raw.join(' ');
      }
      setError(typeof msg === 'string' ? msg : String(msg));
    } finally {
      setLoading(false);
    }
  };

  const DEKONT_MESSAGE = 'Dekontu lütfen 03323532324 wp hattından iletiniz. Yönetici dekont eşleştirmesinden sonra rezervasyon onayı telefonunuza mesaj olarak iletilecektir.';

  return (
    <div className="card">
      {showDekontModal && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20
          }}
          onClick={() => setShowDekontModal(false)}
        >
          <div
            className="modal-box"
            style={{
              background: '#fff',
              borderRadius: 14,
              padding: 24,
              maxWidth: 420,
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p style={{ margin: 0, marginBottom: 16, lineHeight: 1.6, color: '#333' }}>
              {DEKONT_MESSAGE}
            </p>
            <p style={{ margin: 0, marginBottom: 12, fontSize: 14, color: '#555' }}>
              Dekontu aşağıdaki karekodu tarayarak WhatsApp üzerinden iletebilirsiniz.
            </p>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <img
                src="/dekont-qr.png"
                alt="WhatsApp dekont hattı QR kodu (03323532324)"
                style={{ maxWidth: 180, height: 'auto', display: 'block', margin: '0 auto' }}
              />
              <p style={{ margin: '12px 0 0', fontSize: 13, color: '#666' }}>
                Hesap ve iletişim bilgilerine ulaşabilirsiniz.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowDekontModal(false)}
            >
              Tamam
            </button>
          </div>
        </div>
      )}
      <h2>Rezervasyon formu</h2>
      <p style={{ marginBottom: 16, color: '#555' }}>
        0–11 yaş ücretsiz; 12 yaş ve üzeri kişi başı {fee} TL. Her katılımcı için ad, soyad, cinsiyet, doğum yılı ve ailedeki konumunu girin.
      </p>

      {fullCategories.length > 0 && (
        <p className="error" style={{ marginBottom: 12 }}>
          Şu an yeni kayıt alınmıyor: {fullCategories.join(', ')} kontenjanı dolu.
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>İletişim adı soyadı *</label>
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Ad Soyad"
            required
          />
        </div>
        <div className="form-group">
          <label>Telefon (10 hane, 0 ile başlamadan) *</label>
          <input
            type="tel"
            value={contactPhone}
            onChange={handlePhoneChange}
            placeholder="5xxxxxxxxx"
            maxLength={10}
          />
          <small>Örn: 5321234567</small>
        </div>
        <div className="form-group">
          <label>E-posta</label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="ornek@mail.com"
          />
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 12 }}>Katılımcılar</h3>
        <p style={{ color: '#666', fontSize: 14, marginBottom: 16 }}>
          Her fert için ad, soyad, cinsiyet, doğum yılı (sadece yıl) ve ailedeki konumunu (anne / baba / çocuk / diğer) seçin.
        </p>

        {members.map((m, index) => (
          <div key={index} className="member-block" style={{ border: '1px solid #e2e8e6', borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>Kişi {index + 1}</strong>
              {members.length > 1 && (
                <button type="button" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 14 }} onClick={() => removeMember(index)}>
                  Kaldır
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Ad *</label>
                <input
                  type="text"
                  value={m.first_name}
                  onChange={(e) => updateMember(index, 'first_name', e.target.value)}
                  placeholder="Ad"
                />
              </div>
              <div className="form-group">
                <label>Soyad *</label>
                <input
                  type="text"
                  value={m.last_name}
                  onChange={(e) => updateMember(index, 'last_name', e.target.value)}
                  placeholder="Soyad"
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Cinsiyet *</label>
                <select
                  value={m.gender}
                  onChange={(e) => updateMember(index, 'gender', e.target.value)}
                  required
                >
                  <option value="">Seçin</option>
                  {GENDERS.map((g) => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Doğum yılı (sadece yıl) *</label>
                <input
                  type="number"
                  min={1900}
                  max={CURRENT_YEAR}
                  value={m.birth_year}
                  onChange={(e) => updateMember(index, 'birth_year', e.target.value)}
                  placeholder={String(CURRENT_YEAR - 30)}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Ailedeki konum *</label>
              <select
                value={m.role}
                onChange={(e) => updateMember(index, 'role', e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>
        ))}

        <button type="button" className="btn btn-secondary" onClick={addMember} style={{ marginBottom: 20 }}>
          + Kişi ekle
        </button>

        {totalPeople > 0 && (
          <p style={{ marginBottom: 16, fontWeight: 600 }}>
            Toplam kişi: {totalPeople} — Tahmini tutar: {totalPaid} TL
          </p>
        )}

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || fullCategories.length > 0}
          title={!canSubmit && fullCategories.length === 0 ? 'Eksik alanları doldurup tekrar deneyin' : ''}
        >
          {loading ? 'Gönderiliyor…' : 'Rezervasyon gönder'}
        </button>
        {!canSubmit && !loading && fullCategories.length === 0 && (
          <p style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
            Göndermek için iletişim adı, 10 haneli telefon ve her katılımcıda ad, soyad, cinsiyet, doğum yılı gerekli.
          </p>
        )}
      </form>
    </div>
  );
}
