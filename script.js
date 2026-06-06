// ==================== DATA KEYS ====================
const DATA_KEY = 'psb_data_pendaftar';
const SEKOLAH_KEY = 'psb_daftar_sekolah';
const PENGUMUMAN_KEY = 'psb_pengumuman_dibuka';
const ROLE_KEY = 'psb_role';
const PESERTA_PREFIX = 'psb_peserta_';
const PERSENTASE_KEY = 'psb_persentase_domisili';

// ==================== AUTH ====================
function loginAs(role) {
  sessionStorage.setItem(ROLE_KEY, role);
  const pages = {
    peserta: 'peserta.html',
    'operator-sekolah': 'operator-sekolah.html',
    'operator-pusat': 'operator-pusat.html'
  };
  window.location.href = pages[role] || 'index.html';
}

function checkAuth(expectedRole) {
  if (sessionStorage.getItem(ROLE_KEY) !== expectedRole) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

function logout() {
  sessionStorage.clear();
  window.location.href = 'index.html';
}

// ==================== SESSION PESERTA (MULTI TAB) ====================
function getCurrentPesertaId() {
  let id = sessionStorage.getItem('current_peserta_id');
  if (!id) {
    id = 'p_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem('current_peserta_id', id);
  }
  return id;
}

function getPesertaStorageKey() {
  return PESERTA_PREFIX + getCurrentPesertaId();
}

// ==================== DATA SEKOLAH ====================
function loadDaftarSekolah() {
  const data = localStorage.getItem(SEKOLAH_KEY);
  if (data) {
    try { return JSON.parse(data); } catch (e) { return getDefaultSekolah(); }
  }
  return getDefaultSekolah();
}

function getDefaultSekolah() {
  return [
    { id: 1, nama: 'SMA Negeri 1 Jakarta', alamat: 'Jl. Budi Utomo 7', kuota: 5, lat: -6.1754, lng: 106.8272 },
    { id: 2, nama: 'SMA Negeri 2 Bandung', alamat: 'Jl. Cihampelas 2', kuota: 4, lat: -6.2088, lng: 106.8456 },
    { id: 3, nama: 'SMA Negeri 3 Surabaya', alamat: 'Jl. Darmo 15', kuota: 3, lat: -7.2895, lng: 112.7347 }
  ];
}

function saveDaftarSekolah(data) {
  localStorage.setItem(SEKOLAH_KEY, JSON.stringify(data));
}

function getNamaSekolahById(id) {
  const s = loadDaftarSekolah().find(s => s.id == id);
  return s ? s.nama : 'Tidak diketahui';
}

// ==================== DATA PENDAFTAR GLOBAL ====================
function loadAllData() {
  const data = localStorage.getItem(DATA_KEY);
  return data ? JSON.parse(data) : [];
}

function saveAllData(data) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

function getVerifiedData() {
  return loadAllData().filter(d => d.statusVerifikasi !== 'pending');
}

function loadPengumumanStatus() {
  return localStorage.getItem(PENGUMUMAN_KEY) === 'true';
}

function savePengumumanStatus(status) {
  localStorage.setItem(PENGUMUMAN_KEY, status);
}

// ==================== PERSENTASE DOMISILI ====================
function loadPersentaseDomisili() {
  const val = localStorage.getItem(PERSENTASE_KEY);
  return val ? parseInt(val) : 30;
}

function savePersentaseDomisili(persen) {
  localStorage.setItem(PERSENTASE_KEY, persen);
}

// ==================== MODAL DIALOG ====================
function createModal() {
  const old = document.getElementById('customModal');
  if (old) old.remove();
  const modal = document.createElement('div');
  modal.id = 'customModal';
  modal.className = 'modal';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-content">
      <p id="modalMessage"></p>
      <input type="text" id="modalInput" style="display:none; width:100%; padding:8px; margin-bottom:12px; border:2px solid #e2e8f0; border-radius:8px;" />
      <div class="modal-actions" id="modalActions"></div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function showConfirmDialog(message, callback) {
  const modal = createModal();
  document.getElementById('modalMessage').textContent = message;
  document.getElementById('modalInput').style.display = 'none';
  const actions = document.getElementById('modalActions');
  actions.innerHTML = `
    <button class="btn btn-secondary btn-sm" id="modalCancel">Batal</button>
    <button class="btn btn-primary btn-sm" id="modalOk">OK</button>
  `;
  const closeModal = (result) => { modal.remove(); callback(result); };
  document.getElementById('modalOk').onclick = () => closeModal(true);
  document.getElementById('modalCancel').onclick = () => closeModal(false);
}

function showPromptDialog(message, defaultValue, callback) {
  const modal = createModal();
  document.getElementById('modalMessage').textContent = message;
  const input = document.getElementById('modalInput');
  input.style.display = 'block';
  input.value = defaultValue || '';
  input.focus();
  const actions = document.getElementById('modalActions');
  actions.innerHTML = `
    <button class="btn btn-secondary btn-sm" id="modalCancel">Batal</button>
    <button class="btn btn-primary btn-sm" id="modalOk">Simpan</button>
  `;
  const closeModal = (value) => { modal.remove(); callback(value); };
  document.getElementById('modalOk').onclick = () => closeModal(input.value);
  document.getElementById('modalCancel').onclick = () => closeModal(null);
  input.addEventListener('keypress', (e) => { if (e.key === 'Enter') closeModal(input.value); });
}

// ==================== TOAST ====================
let toastTimeout;
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  document.getElementById('toastMsg').textContent = message;
  document.getElementById('toastIcon').textContent = type === 'success' ? '✅' : '❌';
  toast.className = 'toast show' + (type === 'error' ? ' error-toast' : '');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3500);
}
function hideToast() {
  const toast = document.getElementById('toast');
  if (toast) toast.classList.remove('show');
}

// ==================== HELPER ====================
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

// ==================== PESERTA PAGE ====================
let mapRumah = null;
let rumahMarker = null;

function initPesertaPage() {
  if (!checkAuth('peserta')) return;
  populatePilihanSekolah();
  populateSekolahVerifikasi();

  const storageKey = getPesertaStorageKey();
  const existing = JSON.parse(localStorage.getItem(storageKey) || 'null');

  if (existing) {
    document.getElementById('jalur').value = existing.jalur || 'reguler';
    document.getElementById('pilihan1').value = existing.pilihan1 || '';
    document.getElementById('pilihan2').value = existing.pilihan2 || '';
    document.getElementById('pilihan3').value = existing.pilihan3 || '';
    document.getElementById('sekolahVerifikasi').value = existing.sekolahVerifikasiId || '';
    document.getElementById('nama').value = existing.nama || '';
    document.getElementById('nisn').value = existing.nisn || '';
    document.getElementById('tempatLahir').value = existing.tempatLahir || '';
    document.getElementById('tanggalLahir').value = existing.tanggalLahir || '';
    document.getElementById('asalSekolah').value = existing.asalSekolah || '';
    document.getElementById('nilaiRata').value = existing.nilaiRata || '';
    document.getElementById('noHp').value = existing.noHp || '';
    if (existing.latRumah) document.getElementById('latRumah').value = existing.latRumah;
    if (existing.lngRumah) document.getElementById('lngRumah').value = existing.lngRumah;
    document.getElementById('submitBtn').textContent = '💾 Update Pendaftaran';
  }

  toggleJalur();
  renderStatusPeserta();
  renderVerifikasiCard();
  renderPinCard();

  window.addEventListener('storage', function(e) {
    if (e.key === DATA_KEY || e.key.startsWith(PESERTA_PREFIX)) {
      renderStatusPeserta();
      renderVerifikasiCard();
      renderPinCard();
    }
  });

  document.getElementById('pesertaForm').addEventListener('submit', function(e) {
    e.preventDefault();
    submitPesertaForm();
  });
}

function populatePilihanSekolah() {
  const sekolah = loadDaftarSekolah();
  ['pilihan1', 'pilihan2', 'pilihan3'].forEach(id => {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML = '<option value="">-- Pilih --</option>';
    sekolah.forEach(s => {
      select.innerHTML += `<option value="${s.id}">${s.nama} (Kuota: ${s.kuota})</option>`;
    });
  });
}

function populateSekolahVerifikasi() {
  const select = document.getElementById('sekolahVerifikasi');
  if (!select) return;
  const sekolah = loadDaftarSekolah();
  select.innerHTML = '<option value="">-- Pilih Sekolah --</option>';
  sekolah.forEach(s => {
    select.innerHTML += `<option value="${s.id}">${s.nama}</option>`;
  });
}

function toggleJalur() {
  const jalur = document.getElementById('jalur').value;
  const domSection = document.getElementById('domisiliSection');
  const nilaiInput = document.getElementById('nilaiRata');
  const nilaiRequired = document.getElementById('nilaiRequired');

  if (nilaiInput) nilaiInput.setAttribute('required', 'required');
  if (nilaiRequired) nilaiRequired.style.display = 'inline';

  if (jalur === 'domisili') {
    domSection.style.display = 'block';
    if (!mapRumah) {
      mapRumah = L.map('mapRumah').setView([-7.5, 110.0], 7);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapRumah);
      mapRumah.on('click', function(e) {
        if (rumahMarker) mapRumah.removeLayer(rumahMarker);
        rumahMarker = L.marker(e.latlng).addTo(mapRumah).bindPopup('Rumah Anda').openPopup();
        document.getElementById('latRumah').value = e.latlng.lat.toFixed(6);
        document.getElementById('lngRumah').value = e.latlng.lng.toFixed(6);
      });
    }
    const lat = parseFloat(document.getElementById('latRumah').value);
    const lng = parseFloat(document.getElementById('lngRumah').value);
    if (!isNaN(lat) && !isNaN(lng)) {
      if (rumahMarker) mapRumah.removeLayer(rumahMarker);
      rumahMarker = L.marker([lat, lng]).addTo(mapRumah);
      mapRumah.setView([lat, lng], 15);
    }
  } else {
    domSection.style.display = 'none';
  }
}

function submitPesertaForm() {
  const jalur = document.getElementById('jalur').value;
  const p1 = parseInt(document.getElementById('pilihan1').value);
  const p2 = document.getElementById('pilihan2').value ? parseInt(document.getElementById('pilihan2').value) : null;
  const p3 = document.getElementById('pilihan3').value ? parseInt(document.getElementById('pilihan3').value) : null;
  const verifikasiId = parseInt(document.getElementById('sekolahVerifikasi').value);

  if (!jalur) { showToast('Pilih jalur seleksi', 'error'); return; }
  if (!p1 || !verifikasiId) { showToast('Lengkapi pilihan sekolah dan verifikasi', 'error'); return; }
  if ((p2 && p2 === p1) || (p3 && (p3 === p1 || p3 === p2))) {
    showToast('Pilihan sekolah tidak boleh sama', 'error');
    return;
  }

  const storageKey = getPesertaStorageKey();
  const existing = JSON.parse(localStorage.getItem(storageKey) || 'null');

  const formData = {
    id: existing ? existing.id : Date.now(),
    jalur,
    pilihan1: p1, pilihan2: p2, pilihan3: p3,
    sekolahVerifikasiId: verifikasiId,
    nama: document.getElementById('nama').value.trim(),
    nisn: document.getElementById('nisn').value.trim(),
    tempatLahir: document.getElementById('tempatLahir').value.trim(),
    tanggalLahir: document.getElementById('tanggalLahir').value,
    asalSekolah: document.getElementById('asalSekolah').value.trim(),
    nilaiRata: parseFloat(document.getElementById('nilaiRata').value) || 0,
    noHp: document.getElementById('noHp').value.trim(),
    latRumah: jalur === 'domisili' ? parseFloat(document.getElementById('latRumah').value) || null : null,
    lngRumah: jalur === 'domisili' ? parseFloat(document.getElementById('lngRumah').value) || null : null,
    status: existing ? existing.status : 'pending',
    diterimaDi: existing ? existing.diterimaDi : null,
    statusVerifikasi: existing ? existing.statusVerifikasi : 'pending',
    verifikasiRequested: existing ? existing.verifikasiRequested || false : false,
    verifikasiPin: existing ? existing.verifikasiPin || null : null,
    pinGeneratedAt: existing ? existing.pinGeneratedAt || null : null,
    tanggalDaftar: existing ? existing.tanggalDaftar : new Date().toISOString()
  };

  if (jalur === 'domisili' && (!formData.latRumah || !formData.lngRumah)) {
    showToast('Tandai lokasi rumah di peta!', 'error');
    return;
  }

  localStorage.setItem(storageKey, JSON.stringify(formData));

  const allData = loadAllData();
  const idx = allData.findIndex(d => d.nisn === formData.nisn);
  if (idx >= 0) allData[idx] = formData;
  else allData.push(formData);
  saveAllData(allData);

  renderStatusPeserta();
  renderVerifikasiCard();
  renderPinCard();
  showToast('✅ Pendaftaran berhasil disimpan!', 'success');
}

function renderStatusPeserta() {
  const storageKey = getPesertaStorageKey();
  const data = JSON.parse(localStorage.getItem(storageKey) || 'null');
  const display = document.getElementById('statusDisplay');
  const rankingCard = document.getElementById('rankingCard');
  const rankingContent = document.getElementById('rankingContent');

  if (!data) {
    display.innerHTML = '<p class="empty-message">Anda belum mendaftar.</p>';
    if (rankingCard) rankingCard.style.display = 'none';
    return;
  }

  let statusHtml = '';
  if (data.status === 'diterima') {
    statusHtml = `<div class="status-detail diterima">✅ DITERIMA di ${getNamaSekolahById(data.diterimaDi)}</div>`;
  } else if (data.status === 'ditolak') {
    statusHtml = `<div class="status-detail ditolak">❌ DITOLAK</div>`;
  } else {
    statusHtml = `<div class="status-detail pending">⏳ PENDING (Belum diseleksi)</div>`;
  }
  statusHtml += `<p><strong>Nama:</strong> ${escapeHTML(data.nama)}</p>`;
  statusHtml += `<p><strong>Jalur:</strong> ${data.jalur === 'domisili' ? 'Domisili (Jarak + Nilai)' : 'Reguler (Nilai)'}</p>`;
  statusHtml += `<p><strong>Nilai:</strong> ${data.nilaiRata || '-'}</p>`;
  statusHtml += `<p><strong>Verifikasi Berkas:</strong> ${data.statusVerifikasi}</p>`;
  statusHtml += `<p><strong>Pilihan:</strong> ${[data.pilihan1, data.pilihan2, data.pilihan3].filter(Boolean).map(id => getNamaSekolahById(id)).join(', ')}</p>`;
  display.innerHTML = statusHtml;

  if (data.status !== 'pending' && rankingCard && rankingContent) {
    rankingCard.style.display = 'block';
    const allData = loadAllData();
    let html = '<table class="ranking-table"><thead><tr><th>Pilihan</th><th>Sekolah</th><th>Peringkat</th><th>Total</th><th>Status</th></tr></thead><tbody>';

    [data.pilihan1, data.pilihan2, data.pilihan3].forEach((pilihanId, idx) => {
      if (!pilihanId) return;
      const pelamar = allData.filter(d => d['pilihan' + (idx + 1)] === pilihanId && d.jalur === data.jalur);
      if (data.jalur === 'reguler') {
        pelamar.sort((a, b) => b.nilaiRata - a.nilaiRata);
      } else {
        const sekolah = loadDaftarSekolah().find(s => s.id == pilihanId);
        if (sekolah && sekolah.lat && sekolah.lng) {
          pelamar.forEach(p => {
            p.jarak = haversine(p.latRumah, p.lngRumah, sekolah.lat, sekolah.lng);
          });
          pelamar.sort((a, b) => a.jarak - b.jarak || b.nilaiRata - a.nilaiRata);
        }
      }
      const pos = pelamar.findIndex(d => d.id === data.id) + 1;
      const lolos = data.diterimaDi === pilihanId;
      html += `<tr class="${lolos ? 'ranking-highlight' : ''}">
        <td>Pilihan ${idx + 1}</td><td>${getNamaSekolahById(pilihanId)}</td>
        <td>${pos} dari ${pelamar.length}</td><td>${pelamar.length}</td>
        <td>${lolos ? '✅ Lolos' : '❌ Tidak Lolos'}</td>
      </tr>`;
    });
    html += '</tbody></table>';
    rankingContent.innerHTML = html;
  } else if (rankingCard) {
    rankingCard.style.display = 'none';
  }
}

// ==================== VERIFIKASI INTERAKTIF ====================
function ajukanVerifikasi() {
  const storageKey = getPesertaStorageKey();
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (!data) return showToast('Data peserta tidak ditemukan', 'error');
  if (data.verifikasiRequested) return showToast('Anda sudah mengajukan verifikasi.', 'error');

  data.verifikasiRequested = true;
  localStorage.setItem(storageKey, JSON.stringify(data));

  const allData = loadAllData();
  const idx = allData.findIndex(d => d.nisn === data.nisn);
  if (idx >= 0) allData[idx] = data;
  saveAllData(allData);

  renderVerifikasiCard();
  showToast('✅ Permohonan verifikasi telah dikirim ke sekolah!');
}

function generatePin() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let pin = '';
  for (let i = 0; i < 6; i++) {
    pin += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pin;
}

function renderVerifikasiCard() {
  const storageKey = getPesertaStorageKey();
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (!data) return;

  const card = document.getElementById('cardVerifikasi');
  const content = document.getElementById('verifikasiContent');
  if (!card || !content) return;

  card.style.display = 'block';

  if (!data.verifikasiRequested) {
    content.innerHTML = `
      <p>Anda belum mengajukan verifikasi.</p>
      <button class="btn btn-primary" onclick="ajukanVerifikasi()">📨 Ajukan Verifikasi</button>
    `;
  } else if (data.statusVerifikasi === 'pending') {
    content.innerHTML = `
      <p>⏳ Permohonan verifikasi sedang diproses oleh operator sekolah.</p>
      <small>Silakan tunggu atau hubungi sekolah verifikasi Anda.</small>
    `;
  } else {
    content.innerHTML = `
      <p>✅ Verifikasi selesai dengan status: <strong>${data.statusVerifikasi}</strong></p>
      ${data.statusVerifikasi !== 'tolak' ? '<p>PIN akan muncul dalam 3 menit setelah verifikasi.</p>' : ''}
    `;
  }
}

function renderPinCard() {
  const storageKey = getPesertaStorageKey();
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (!data || data.statusVerifikasi === 'pending' || data.statusVerifikasi === 'tolak') return;

  const card = document.getElementById('cardPIN');
  const content = document.getElementById('pinContent');
  if (!card || !content) return;

  card.style.display = 'block';

  const now = Date.now();
  const pinGeneratedAt = data.pinGeneratedAt || now;
  const elapsed = (now - pinGeneratedAt) / 1000; // detik
  const countdown = Math.max(0, 180 - elapsed); // 3 menit = 180 detik

  if (countdown > 0 && !data.verifikasiPin) {
    const menit = Math.floor(countdown / 60);
    const detik = Math.floor(countdown % 60);
    content.innerHTML = `
      <p>⏱️ PIN akan muncul dalam: <strong>${menit}:${detik.toString().padStart(2,'0')}</strong></p>
      <small>Harap tunggu, jangan tutup halaman ini.</small>
    `;
    setTimeout(() => renderPinCard(), 1000);
  } else if (!data.verifikasiPin) {
    // Generate PIN
    const pin = generatePin();
    data.verifikasiPin = pin;
    data.pinGeneratedAt = null; // reset agar tidak hitung mundur lagi
    localStorage.setItem(storageKey, JSON.stringify(data));

    const allData = loadAllData();
    const idx = allData.findIndex(d => d.nisn === data.nisn);
    if (idx >= 0) allData[idx] = data;
    saveAllData(allData);

    renderPinCard();
  } else {
    // PIN sudah ada
    content.innerHTML = `
      <p>🔑 PIN Anda: <span style="font-size:2rem; font-weight:bold; letter-spacing:5px;">${data.verifikasiPin}</span></p>
      <p>Gunakan PIN ini untuk mengirim data ke Operator Pusat.</p>
      <button class="btn btn-success" onclick="kirimKePusat()">📤 Kirim ke Pusat</button>
      ${data.status === 'terkirim' ? '<p>✅ Data telah terkirim ke pusat.</p>' : ''}
    `;
  }
}

function kirimKePusat() {
  const storageKey = getPesertaStorageKey();
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (!data || !data.verifikasiPin) return showToast('PIN belum tersedia', 'error');

  data.status = 'terkirim';
  localStorage.setItem(storageKey, JSON.stringify(data));

  const allData = loadAllData();
  const idx = allData.findIndex(d => d.nisn === data.nisn);
  if (idx >= 0) allData[idx] = data;
  saveAllData(allData);

  renderPinCard();
  showToast('✅ Data berhasil dikirim ke Operator Pusat!', 'success');
}

// ==================== OPERATOR SEKOLAH (VERIFIKASI) ====================
let currentSekolahId = null;
let selectedPesertaIndex = -1;
let operatorFilter = 'semua';

function initOperatorSekolahPage() {
  if (!checkAuth('operator-sekolah')) return;
  currentSekolahId = sessionStorage.getItem('op_sekolah_id');
  if (!currentSekolahId) {
    showPilihSekolahModal();
  } else {
    updateUISekolah();
    renderOperatorStats();
    renderOperatorTable();
  }
}

function showPilihSekolahModal() {
  const modal = document.getElementById('modalPilihSekolah');
  if (!modal) return;
  modal.style.display = 'flex';
  const select = document.getElementById('pilihSekolahSelect');
  const sekolah = loadDaftarSekolah();
  select.innerHTML = '<option value="">-- Pilih --</option>';
  sekolah.forEach(s => {
    select.innerHTML += `<option value="${s.id}">${s.nama}</option>`;
  });
}

function konfirmasiPilihSekolah() {
  const val = document.getElementById('pilihSekolahSelect').value;
  if (!val) { showToast('Pilih sekolah', 'error'); return; }
  sessionStorage.setItem('op_sekolah_id', val);
  currentSekolahId = val;
  document.getElementById('modalPilihSekolah').style.display = 'none';
  updateUISekolah();
  renderOperatorStats();
  renderOperatorTable();
  showToast(`Bertugas di ${getNamaSekolahById(val)}`);
}

function gantiSekolah() {
  sessionStorage.removeItem('op_sekolah_id');
  currentSekolahId = null;
  showPilihSekolahModal();
}

function updateUISekolah() {
  if (!currentSekolahId) return;
  document.getElementById('namaSekolahBadge').textContent = getNamaSekolahById(currentSekolahId);
  document.getElementById('sekolahTerpilihLabel').textContent = `Verifikasi - ${getNamaSekolahById(currentSekolahId)}`;
}

function renderOperatorStats() {
  const allData = loadAllData();
  const dataSekolah = allData.filter(d => d.sekolahVerifikasiId == currentSekolahId);
  document.getElementById('totalPendaftar').textContent = dataSekolah.length;
  document.getElementById('pendingVerifikasi').textContent = dataSekolah.filter(d => d.statusVerifikasi === 'pending').length;
  document.getElementById('lengkapVerifikasi').textContent = dataSekolah.filter(d => d.statusVerifikasi === 'lengkap').length;
  document.getElementById('tolakVerifikasi').textContent = dataSekolah.filter(d => d.statusVerifikasi === 'tolak').length;
  const diterimaDisini = allData.filter(d => d.status === 'diterima' && d.diterimaDi == currentSekolahId).length;
  document.getElementById('diterimaDiSekolah').textContent = diterimaDisini;
}

function renderOperatorTable() {
  const allData = loadAllData();
  let data;

  if (operatorFilter === 'diterima_di_sini') {
    data = allData.filter(d => d.status === 'diterima' && d.diterimaDi == currentSekolahId);
  } else {
    data = allData.filter(d => d.sekolahVerifikasiId == currentSekolahId);
    if (operatorFilter === 'pending') data = data.filter(d => d.statusVerifikasi === 'pending');
    else if (operatorFilter === 'lengkap') data = data.filter(d => d.statusVerifikasi === 'lengkap');
    else if (operatorFilter === 'tidak_lengkap') data = data.filter(d => d.statusVerifikasi === 'tidak_lengkap');
    else if (operatorFilter === 'tolak') data = data.filter(d => d.statusVerifikasi === 'tolak');
  }

  const tbody = document.getElementById('operatorTableBody');
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">📭 Tidak ada data</div></td></tr>';
    return;
  }

  tbody.innerHTML = data.map((d, i) => {
    const idxGlobal = allData.indexOf(d);
    const verifLabel = d.statusVerifikasi === 'lengkap' ? 'Lengkap' : d.statusVerifikasi === 'tidak_lengkap' ? 'Tidak Lengkap' : d.statusVerifikasi === 'tolak' ? 'Ditolak' : 'Pending';
    const verifBadge = d.statusVerifikasi === 'lengkap' ? 'badge-verifikasi-lengkap' : d.statusVerifikasi === 'tidak_lengkap' ? 'badge-verifikasi-tidak' : d.statusVerifikasi === 'tolak' ? 'badge-verifikasi-tolak' : 'badge-pending';

    // Tombol aksi: hanya muncul jika peserta sudah mengajukan verifikasi
    const btnAksi = d.verifikasiRequested
      ? `<button class="btn btn-sm btn-primary" onclick="selectPeserta(${idxGlobal})">🔍 Verifikasi</button>`
      : `<span class="badge badge-pending" style="opacity:0.6;">Belum mengajukan</span>`;

    return `<tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHTML(d.nama)}</strong></td>
      <td>${d.nisn}</td>
      <td>${escapeHTML(d.asalSekolah)}</td>
      <td style="font-size:0.75rem;">${[d.pilihan1, d.pilihan2, d.pilihan3].filter(Boolean).map(id => getNamaSekolahById(id)).join(', ')}</td>
      <td>${d.nilaiRata || '-'}</td>
      <td><span class="badge ${verifBadge}">${verifLabel}</span></td>
      <td>${btnAksi}</td>
    </tr>`;
  }).join('');
}

function filterOperatorData(filter) {
  operatorFilter = filter;
  document.querySelectorAll('.filter-buttons .btn').forEach(b => b.classList.remove('filter-active'));
  event.target.classList.add('filter-active');
  renderOperatorTable();
}

function searchPendaftar() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const allData = loadAllData();
  let data;

  if (operatorFilter === 'diterima_di_sini') {
    data = allData.filter(d => d.status === 'diterima' && d.diterimaDi == currentSekolahId);
  } else {
    data = allData.filter(d => d.sekolahVerifikasiId == currentSekolahId);
    if (operatorFilter === 'pending') data = data.filter(d => d.statusVerifikasi === 'pending');
    else if (operatorFilter === 'lengkap') data = data.filter(d => d.statusVerifikasi === 'lengkap');
    else if (operatorFilter === 'tidak_lengkap') data = data.filter(d => d.statusVerifikasi === 'tidak_lengkap');
    else if (operatorFilter === 'tolak') data = data.filter(d => d.statusVerifikasi === 'tolak');
  }

  if (query) data = data.filter(d => d.nama.toLowerCase().includes(query) || d.nisn.includes(query));

  const tbody = document.getElementById('operatorTableBody');
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">🔍 Tidak ditemukan</div></td></tr>';
    return;
  }

  tbody.innerHTML = data.map((d, i) => {
    const idxGlobal = allData.indexOf(d);
    const verifBadge = d.statusVerifikasi === 'lengkap' ? 'badge-verifikasi-lengkap' : d.statusVerifikasi === 'tidak_lengkap' ? 'badge-verifikasi-tidak' : d.statusVerifikasi === 'tolak' ? 'badge-verifikasi-tolak' : 'badge-pending';

    const btnAksi = d.verifikasiRequested
      ? `<button class="btn btn-sm btn-primary" onclick="selectPeserta(${idxGlobal})">🔍</button>`
      : `<span class="badge badge-pending" style="opacity:0.6;">Belum mengajukan</span>`;

    return `<tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHTML(d.nama)}</strong></td>
      <td>${d.nisn}</td>
      <td>${escapeHTML(d.asalSekolah)}</td>
      <td style="font-size:0.75rem;">${[d.pilihan1, d.pilihan2, d.pilihan3].filter(Boolean).map(id => getNamaSekolahById(id)).join(', ')}</td>
      <td>${d.nilaiRata || '-'}</td>
      <td><span class="badge ${verifBadge}">${d.statusVerifikasi}</span></td>
      <td>${btnAksi}</td>
    </tr>`;
  }).join('');
}

function selectPeserta(globalIndex) {
  const allData = loadAllData();
  selectedPesertaIndex = globalIndex;
  const d = allData[globalIndex];
  document.getElementById('detailCard').style.display = 'block';
  document.getElementById('detailContent').innerHTML = `
    <p><strong>Nama:</strong> ${escapeHTML(d.nama)}</p>
    <p><strong>NISN:</strong> ${d.nisn}</p>
    <p><strong>Asal Sekolah:</strong> ${escapeHTML(d.asalSekolah)}</p>
    <p><strong>Pilihan:</strong> ${[d.pilihan1, d.pilihan2, d.pilihan3].filter(Boolean).map(id => getNamaSekolahById(id)).join(', ')}</p>
    <p><strong>Status Verifikasi:</strong> ${d.statusVerifikasi}</p>
  `;
  document.getElementById('detailCard').scrollIntoView({ behavior: 'smooth' });
}

function verifikasiBerkas(action) {
  if (selectedPesertaIndex < 0) return;
  const allData = loadAllData();
  const d = allData[selectedPesertaIndex];
  if (!d.verifikasiRequested) {
    showToast('Peserta belum mengajukan verifikasi!', 'error');
    return;
  }

  d.statusVerifikasi = action;
  saveAllData(allData);

  // Update data peserta di setiap tab
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith(PESERTA_PREFIX)) {
      const peserta = JSON.parse(localStorage.getItem(key));
      if (peserta && peserta.nisn === d.nisn) {
        peserta.statusVerifikasi = action;
        // Jika verifikasi selesai (bukan pending), set waktu untuk PIN
        if (action !== 'pending') {
          peserta.pinGeneratedAt = Date.now();
        }
        localStorage.setItem(key, JSON.stringify(peserta));
      }
    }
  }

  renderOperatorStats();
  renderOperatorTable();
  document.getElementById('detailCard').style.display = 'none';
  selectedPesertaIndex = -1;
  showToast(`Verifikasi diubah menjadi ${action}`);
}

// ==================== OPERATOR PUSAT ====================
let mapSekolah = null;
let sekolahMarker = null;

function initOperatorPusatPage() {
  if (!checkAuth('operator-pusat')) return;
  renderSekolahTable();
  renderPusatStats();
  renderPusatTable();
  const slider = document.getElementById('persentaseDomisili');
  if (slider) {
    slider.value = loadPersentaseDomisili();
    updatePersentaseLabel();
  }
}

function renderSekolahTable() {
  const sekolah = loadDaftarSekolah();
  const pendaftar = loadAllData();
  const tbody = document.getElementById('sekolahTableBody');
  tbody.innerHTML = sekolah.map(s => {
    const jumlah = pendaftar.filter(p => p.pilihan1 == s.id || p.pilihan2 == s.id || p.pilihan3 == s.id).length;
    const koord = (s.lat && s.lng) ? `${s.lat}, ${s.lng}` : '-';
    return `<tr>
      <td>${escapeHTML(s.nama)}</td>
      <td>${escapeHTML(s.alamat)}</td>
      <td>${s.kuota}</td>
      <td>${jumlah}</td>
      <td style="font-size:0.8rem;">${koord}</td>
      <td>
        <button class="btn btn-sm btn-outline" onclick="bukaModalSekolah(${s.id})">✏️</button>
        <button class="btn btn-sm btn-danger" onclick="hapusSekolah(${s.id})">🗑</button>
      </td>
    </tr>`;
  }).join('');
}

function bukaModalSekolah(id = null) {
  const modal = document.getElementById('modalSekolah');
  if (!modal) return;
  modal.style.display = 'flex';

  if (!mapSekolah) {
    mapSekolah = L.map('mapSekolah').setView([-7.5, 110.0], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapSekolah);
    mapSekolah.on('click', function(e) {
      if (sekolahMarker) mapSekolah.removeLayer(sekolahMarker);
      sekolahMarker = L.marker(e.latlng).addTo(mapSekolah);
      document.getElementById('editLatSekolah').value = e.latlng.lat.toFixed(6);
      document.getElementById('editLngSekolah').value = e.latlng.lng.toFixed(6);
      document.getElementById('koordinatText').textContent = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;
    });
  }

  document.getElementById('koordinatText').textContent = '-';
  document.getElementById('editLatSekolah').value = '';
  document.getElementById('editLngSekolah').value = '';

  if (id) {
    const sekolah = loadDaftarSekolah().find(s => s.id === id);
    if (sekolah) {
      document.getElementById('editIdSekolah').value = sekolah.id;
      document.getElementById('editNamaSekolah').value = sekolah.nama;
      document.getElementById('editAlamatSekolah').value = sekolah.alamat;
      document.getElementById('editKuotaSekolah').value = sekolah.kuota;
      document.getElementById('editLatSekolah').value = sekolah.lat || '';
      document.getElementById('editLngSekolah').value = sekolah.lng || '';
      if (sekolah.lat && sekolah.lng) {
        if (sekolahMarker) mapSekolah.removeLayer(sekolahMarker);
        sekolahMarker = L.marker([sekolah.lat, sekolah.lng]).addTo(mapSekolah);
        mapSekolah.setView([sekolah.lat, sekolah.lng], 15);
        document.getElementById('koordinatText').textContent = `${sekolah.lat}, ${sekolah.lng}`;
      } else {
        if (sekolahMarker) { mapSekolah.removeLayer(sekolahMarker); sekolahMarker = null; }
      }
    }
  } else {
    document.getElementById('editIdSekolah').value = '';
    document.getElementById('editNamaSekolah').value = '';
    document.getElementById('editAlamatSekolah').value = '';
    document.getElementById('editKuotaSekolah').value = '30';
    if (sekolahMarker) { mapSekolah.removeLayer(sekolahMarker); sekolahMarker = null; }
  }
}

function tutupModalSekolah() {
  document.getElementById('modalSekolah').style.display = 'none';
}

function simpanSekolah() {
  const id = document.getElementById('editIdSekolah').value ? parseInt(document.getElementById('editIdSekolah').value) : Date.now();
  const nama = document.getElementById('editNamaSekolah').value.trim();
  const alamat = document.getElementById('editAlamatSekolah').value.trim();
  const kuota = parseInt(document.getElementById('editKuotaSekolah').value) || 30;
  const lat = parseFloat(document.getElementById('editLatSekolah').value);
  const lng = parseFloat(document.getElementById('editLngSekolah').value);
  if (!nama || isNaN(lat) || isNaN(lng)) {
    showToast('Data tidak lengkap (termasuk lokasi di peta)', 'error');
    return;
  }
  const sekolah = loadDaftarSekolah();
  const idx = sekolah.findIndex(s => s.id === id);
  const data = { id, nama, alamat, kuota, lat, lng };
  if (idx >= 0) sekolah[idx] = data;
  else sekolah.push(data);
  saveDaftarSekolah(sekolah);
  tutupModalSekolah();
  renderSekolahTable();
  showToast('✅ Sekolah disimpan');
}

function hapusSekolah(id) {
  showConfirmDialog('Hapus sekolah ini? Semua referensi akan dihapus.', (ok) => {
    if (!ok) return;
    let sekolah = loadDaftarSekolah().filter(s => s.id != id);
    saveDaftarSekolah(sekolah);
    const allData = loadAllData();
    allData.forEach(d => {
      if (d.pilihan1 == id) d.pilihan1 = null;
      if (d.pilihan2 == id) d.pilihan2 = null;
      if (d.pilihan3 == id) d.pilihan3 = null;
      if (d.sekolahVerifikasiId == id) d.sekolahVerifikasiId = null;
    });
    saveAllData(allData);
    renderSekolahTable();
    renderPusatTable();
    showToast('🗑 Sekolah dihapus');
  });
}

function updatePersentaseLabel() {
  const slider = document.getElementById('persentaseDomisili');
  const label = document.getElementById('persentaseLabel');
  const regulerLabel = document.getElementById('persentaseRegulerLabel');
  if (slider && label) {
    label.textContent = slider.value + '%';
    if (regulerLabel) regulerLabel.textContent = (100 - slider.value) + '%';
  }
}

function simpanPersentase() {
  const slider = document.getElementById('persentaseDomisili');
  if (!slider) return;
  const persen = parseInt(slider.value);
  savePersentaseDomisili(persen);
  showToast('✅ Persentase disimpan! Kuota akan diterapkan saat seleksi berikutnya.');
}

// ==================== PROSES SELEKSI ====================
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function prosesSeleksi() {
  const allData = loadAllData();
  const verified = allData.filter(d => d.statusVerifikasi !== 'pending');
  if (verified.length === 0) {
    showToast('Belum ada peserta yang diverifikasi.', 'error');
    return;
  }

  showConfirmDialog(
    `Seleksi ulang akan menghapus hasil sebelumnya dan menentukan kelulusan berdasarkan data terbaru.\n\nLanjutkan untuk ${verified.length} peserta terverifikasi?`,
    (ok) => {
      if (!ok) return;

      // Reset semua status
      verified.forEach(p => {
        p.status = 'pending';
        p.diterimaDi = null;
      });

      const sekolahList = loadDaftarSekolah();
      const persentaseDomisili = loadPersentaseDomisili();
      const kuotaRegulerMap = {};
      const kuotaDomisiliMap = {};
      sekolahList.forEach(s => {
        const total = s.kuota;
        const domisili = Math.floor(total * persentaseDomisili / 100);
        const reguler = total - domisili;
        kuotaRegulerMap[s.id] = reguler;
        kuotaDomisiliMap[s.id] = domisili;
      });

      // --- Jalur Reguler ---
      const reguler = verified.filter(p => p.jalur === 'reguler');
      if (reguler.length > 0) {
        const kuotaMap = { ...kuotaRegulerMap };
        let remaining = [...reguler];
        for (let tahap = 1; tahap <= 3; tahap++) {
          for (const id in kuotaMap) {
            if (kuotaMap[id] <= 0) continue;
            const pelamar = remaining
              .filter(p => p['pilihan' + tahap] == id)
              .sort((a, b) => b.nilaiRata - a.nilaiRata);
            const diterima = pelamar.slice(0, kuotaMap[id]);
            diterima.forEach(p => {
              p.status = 'diterima';
              p.diterimaDi = parseInt(id);
              remaining = remaining.filter(r => r.id !== p.id);
            });
            kuotaMap[id] -= diterima.length;
          }
        }
        remaining.forEach(p => { p.status = 'ditolak'; p.diterimaDi = null; });
      }

      // --- Jalur Domisili (jarak + nilai) ---
      const domisili = verified.filter(p => p.jalur === 'domisili' && p.latRumah && p.lngRumah);
      if (domisili.length > 0) {
        const kuotaMap = { ...kuotaDomisiliMap };
        let remaining = [...domisili];
        for (let tahap = 1; tahap <= 3; tahap++) {
          for (const id in kuotaMap) {
            if (kuotaMap[id] <= 0) continue;
            const sekolah = sekolahList.find(s => s.id == id);
            if (!sekolah || !sekolah.lat || !sekolah.lng) continue;
            const pelamar = remaining
              .filter(p => p['pilihan' + tahap] == id)
              .map(p => {
                const jarak = haversine(p.latRumah, p.lngRumah, sekolah.lat, sekolah.lng);
                return { ...p, jarak };
              })
              .sort((a, b) => a.jarak - b.jarak || b.nilaiRata - a.nilaiRata);
            const diterima = pelamar.slice(0, kuotaMap[id]);
            diterima.forEach(p => {
              const asli = remaining.find(r => r.id === p.id);
              if (asli) {
                asli.status = 'diterima';
                asli.diterimaDi = parseInt(id);
                remaining = remaining.filter(r => r.id !== asli.id);
              }
            });
            kuotaMap[id] -= diterima.length;
          }
        }
        remaining.forEach(p => { p.status = 'ditolak'; p.diterimaDi = null; });
      }

      saveAllData(allData);

      // Update data peserta di setiap tab
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(PESERTA_PREFIX)) {
          const peserta = JSON.parse(localStorage.getItem(key));
          if (peserta) {
            const updated = allData.find(d => d.nisn === peserta.nisn);
            if (updated) {
              peserta.status = updated.status;
              peserta.diterimaDi = updated.diterimaDi;
              localStorage.setItem(key, JSON.stringify(peserta));
            }
          }
        }
      }

      renderPusatStats();
      renderPusatTable();
      showToast('✅ Seleksi selesai!', 'success');
    }
  );
}

function renderPusatStats() {
  const verified = getVerifiedData();
  document.getElementById('totalNasional').textContent = verified.length;
  document.getElementById('totalDiterimaNasional').textContent = verified.filter(p => p.status === 'diterima').length;
  document.getElementById('totalPendingNasional').textContent = verified.filter(p => p.status === 'pending').length;
  document.getElementById('totalDitolakNasional').textContent = verified.filter(p => p.status === 'ditolak').length;
}

let pusatFilter = 'semua';
function renderPusatTable() {
  const allData = loadAllData();
  const verified = getVerifiedData();
  let data = verified;
  if (pusatFilter === 'diterima') data = verified.filter(p => p.status === 'diterima');
  else if (pusatFilter === 'ditolak') data = verified.filter(p => p.status === 'ditolak');

  const tbody = document.getElementById('pusatTableBody');
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">📭 Belum ada data terverifikasi</div></td></tr>';
    return;
  }

  tbody.innerHTML = data.map((p, i) => {
    const idxGlobal = allData.indexOf(p);
    let nilaiKolom = '-';
    if (p.jalur === 'reguler') {
      nilaiKolom = p.nilaiRata || '-';
    } else if (p.jalur === 'domisili' && p.latRumah && p.lngRumah && p.pilihan1) {
      const sekolah = loadDaftarSekolah().find(s => s.id == p.pilihan1);
      if (sekolah && sekolah.lat && sekolah.lng) {
        const jarak = haversine(p.latRumah, p.lngRumah, sekolah.lat, sekolah.lng);
        nilaiKolom = jarak.toFixed(2) + ' km';
      }
    }
    const hasil = p.status === 'diterima'
      ? `<span class="badge badge-diterima">Diterima di ${getNamaSekolahById(p.diterimaDi)}</span>`
      : p.status === 'ditolak'
        ? `<span class="badge badge-ditolak">Ditolak</span>`
        : `<span class="badge badge-pending">Pending</span>`;
    const pilihan = [p.pilihan1, p.pilihan2, p.pilihan3].filter(Boolean).map(id => getNamaSekolahById(id)).join(', ');
    return `<tr>
      <td>${i + 1}</td>
      <td>${escapeHTML(p.nama)}</td>
      <td>${p.nisn}</td>
      <td>${p.jalur}</td>
      <td style="font-size:0.75rem;">${pilihan}</td>
      <td>${nilaiKolom}</td>
      <td>${hasil}</td>
      <td><button class="btn btn-sm btn-danger" onclick="pusatHapus(${idxGlobal})">🗑 Hapus</button></td>
    </tr>`;
  }).join('');
}

function filterPusatData(filter) {
  pusatFilter = filter;
  document.querySelectorAll('.filter-buttons .btn').forEach(b => b.classList.remove('filter-active'));
  event.target.classList.add('filter-active');
  renderPusatTable();
}

function pusatHapus(index) {
  const all = loadAllData();
  const peserta = all[index];
  if (!peserta) return;
  showConfirmDialog(`Hapus data ${escapeHTML(peserta.nama)} (NISN: ${peserta.nisn})?`, (result) => {
    if (!result) return;
    all.splice(index, 1);
    saveAllData(all);
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(PESERTA_PREFIX)) {
        const d = JSON.parse(localStorage.getItem(key));
        if (d && d.nisn === peserta.nisn) keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    renderPusatStats();
    renderPusatTable();
    showToast('🗑 Data siswa berhasil dihapus');
  });
}

// ==================== LAIN-LAIN ====================
function renderPengumumanStatus() {
  const el = document.getElementById('pengumumanStatus');
  if (!el) return;
  const dibuka = loadPengumumanStatus();
  el.textContent = dibuka ? 'Dibuka' : 'Ditutup';
  el.className = dibuka ? 'badge badge-diterima' : 'badge badge-ditolak';
}

function togglePengumuman() {
  const cur = loadPengumumanStatus();
  savePengumumanStatus(!cur);
  renderPengumumanStatus();
  showToast(`Pengumuman ${!cur ? 'DIBUKA' : 'DITUTUP'}`);
}

function editJadwal() {
  showPromptDialog('Tanggal Mulai (YYYY-MM-DD)', '2026-06-01', (mulai) => {
    if (mulai === null) return;
    showPromptDialog('Tanggal Selesai (YYYY-MM-DD)', '2026-07-30', (selesai) => {
      if (selesai === null) return;
      localStorage.setItem('psb_jadwal_mulai', mulai);
      localStorage.setItem('psb_jadwal_selesai', selesai);
      showToast('✅ Jadwal diperbarui');
    });
  });
}

function exportData() {
  const all = getVerifiedData();
  if (all.length === 0) { showToast('Tidak ada data terverifikasi untuk diekspor', 'error'); return; }
  let csv = 'Nama,NISN,Jalur,Pilihan1,Pilihan2,Pilihan3,Nilai,Status\n';
  all.forEach(p => {
    csv += `"${p.nama}","${p.nisn}","${p.jalur}","${p.pilihan1 || ''}","${p.pilihan2 || ''}","${p.pilihan3 || ''}",${p.nilaiRata || ''},${p.status}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `data_psb_terverifikasi_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast('📥 Data diekspor');
}

function resetAllData() {
  showConfirmDialog('⚠️ PERINGATAN: Anda akan menghapus SELURUH data pendaftar nasional!\n\nTindakan ini tidak dapat dibatalkan. Lanjutkan?', (result) => {
    if (!result) return;
    showConfirmDialog('Konfirmasi terakhir: Hapus semua data?', (result2) => {
      if (!result2) return;
      localStorage.removeItem(DATA_KEY);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key.startsWith(PESERTA_PREFIX)) localStorage.removeItem(key);
      }
      sessionStorage.removeItem('op_sekolah_id');
      renderPusatStats();
      renderPusatTable();
      renderSekolahTable();
      showToast('🗑 Semua data pendaftar berhasil dihapus!', 'success');
    });
  });
}