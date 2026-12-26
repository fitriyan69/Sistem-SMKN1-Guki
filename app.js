document.addEventListener("DOMContentLoaded", function() {
  if (sessionStorage.getItem("statusLogin") !== "aktif") { window.location.href = "login.html"; return; }

  let siswaList = JSON.parse(localStorage.getItem("db_siswa_v3")) || new Array();
  let guruList = JSON.parse(localStorage.getItem("db_guru_v3")) || new Array();
  let profilSekolah = JSON.parse(localStorage.getItem("db_profil_v2")) || {
    nama: "SMK NEGERI 1 GUNUNG KIJANG", npsn: "", alamat: "", kepsek: "", nipKepsek: "", wilayah: "Kabupaten Bintan, Provinsi Kepulauan Riau"
  };

  let currentView = "dashboard", kartuKelas = "X";
  let pageSiswa = 1, pageGuru = 1;
  let tempFotoSiswa = "", tempFotoGuru = "", tempFotoAdmin = "";

  const userLogin = sessionStorage.getItem("userLogin") || "admin";
  function muatAdmin() {
    const akuns = JSON.parse(localStorage.getItem("akun_smkn1gk")) || new Array();
    const me = akuns.find(a => a.username === userLogin) || { nama: "Admin TU", foto: "" };
    document.getElementById("namaAdminSide").innerText = me.nama;
    if (me.foto) document.getElementById("fotoAdminSide").src = me.foto;
  }
  muatAdmin();

  document.getElementById("tglHeader").innerText = new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  function bersihkanKutip(teks) { return teks ? teks.toString().replace(/^'+/, "").trim() : ""; }
  function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val; }
  function getVal(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; }

  function hitungUsiaIndo(tglStr) {
    if (!tglStr) return "-";
    const bMap = { januari:0, februari:1, maret:2, april:3, mei:4, juni:5, juli:6, agustus:7, september:8, oktober:9, november:10, desember:11 };
    const p = tglStr.trim().split(/\s+/);
    let lahir = (p.length === 3 && bMap.hasOwnProperty(p.at(1).toLowerCase())) ? new Date(parseInt(p.at(2)), bMap[p.at(1).toLowerCase()], parseInt(p.at(0))) : new Date(tglStr);
    if (isNaN(lahir.getTime())) return tglStr;
    const now = new Date();
    let umur = now.getFullYear() - lahir.getFullYear();
    if (now.getMonth() < lahir.getMonth() || (now.getMonth() === lahir.getMonth() && now.getDate() < lahir.getDate())) umur--;
    return tglStr + " (" + umur + " thn)";
  }

  function updateStats() {
    const siswaAktif = siswaList.filter(s => {
      const st = (s.status || "aktif").toLowerCase();
      return st === "aktif" || st === "mutasi masuk" || st === "";
    });
    document.getElementById("stSiswa").innerText = siswaAktif.length;
    document.getElementById("stGuru").innerText = guruList.length;
    document.getElementById("stMutasi").innerText = siswaList.filter(s => {
      const st = (s.status || "").toLowerCase();
      return st === "keluar" || st === "pindah" || st.includes("mutasi");
    }).length;
    document.getElementById("stAlumni").innerText = siswaList.filter(s => {
      const st = (s.status || "").toLowerCase();
      return st === "lulus" || st === "alumni";
    }).length;
    renderRekapDashboard(siswaAktif);
  }

  function renderRekapDashboard(siswaAktif) {
    const boxStats = document.getElementById("boxStats");
    if (!boxStats) return;
    let wadahRekap = document.getElementById("panelRekapDashboard");
    if (!wadahRekap) {
      wadahRekap = document.createElement("div");
      wadahRekap.id = "panelRekapDashboard";
      wadahRekap.className = "rekap-grid no-print";
      boxStats.insertAdjacentElement("afterend", wadahRekap);
    }
    wadahRekap.style.display = (currentView === "dashboard") ? "grid" : "none";
    if (currentView !== "dashboard") return;

    const totalAktif = siswaAktif.length || 1;
    const jmlL = siswaAktif.filter(s => (s.lp || "").toLowerCase().startsWith("l")).length;
    const jmlP = siswaAktif.filter(s => (s.lp || "").toLowerCase().startsWith("p")).length;
    const klsX = siswaAktif.filter(s => (s.kelas || "").toUpperCase() === "X").length;
    const klsXI = siswaAktif.filter(s => (s.kelas || "").toUpperCase() === "XI").length;
    const klsXII = siswaAktif.filter(s => (s.kelas || "").toUpperCase() === "XII").length;

    const namaPanjangJurusan = {
      "TKJ": "TKJ (Teknik Komputer dan Jaringan)",
      "DPIB": "DPIB (Desain Pemodelan dan Informasi Bangunan)",
      "ATPH": "ATPH (Agribisnis Tanaman Pangan dan Hortikultura)",
      "LDP": "LDP (Lanskap dan Pertamanan)"
    };
    const mapJurusan = {};
    siswaAktif.forEach(s => {
      const kode = (s.jurusan || "Lainnya").toUpperCase().trim().split(" ")[0];
      const label = namaPanjangJurusan[kode] || (s.jurusan || "Lainnya");
      mapJurusan[label] = (mapJurusan[label] || 0) + 1;
    });
    const daftarJurusan = Object.entries(mapJurusan).sort((a, b) => b[1] - a[1]);
    const warnaBar = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#0891b2"];
    const htmlJurusan = daftarJurusan.length === 0
      ? "<p style='color:#64748b;font-size:12.5px;margin:0'>Belum ada data siswa aktif.</p>"
      : daftarJurusan.map(([nama, jml], idx) => {
          const persen = Math.round((jml / totalAktif) * 100);
          const bg = warnaBar[idx % warnaBar.length];
          return `<div class="rekap-bar-item"><div class="rekap-bar-label"><span><b>${nama}</b></span><span>${jml} siswa <b style="color:${bg}">${persen}%</b></span></div><div class="rekap-bar-bg"><div class="rekap-bar-fill" style="width:${persen}%;background:${bg}"></div></div></div>`;
        }).join("");

    wadahRekap.innerHTML = `
      <div class="panel rekap-card"><h4>Sebaran Siswa Aktif per Jurusan</h4>${htmlJurusan}</div>
      <div class="panel rekap-card">
        <h4>Rincian Tingkat Kelas & Jenis Kelamin</h4>
        <div class="rekap-pills"><div class="pill-box"><span>Kelas X</span><b>${klsX}</b></div><div class="pill-box"><span>Kelas XI</span><b>${klsXI}</b></div><div class="pill-box"><span>Kelas XII</span><b>${klsXII}</b></div></div>
        <div class="rekap-pills" style="margin-top:12px;"><div class="pill-box pill-blue" style="display:flex;align-items:center;justify-content:center;gap:8px;"><span>👨 Laki-laki:</span><b>${jmlL}</b></div><div class="pill-box pill-pink" style="display:flex;align-items:center;justify-content:center;gap:8px;"><span>👩 Perempuan:</span><b>${jmlP}</b></div></div>
      </div>`;
  }

  function buatKontrolHalaman(wadahId, totalData, limit, halamanAktif, onGantiHalaman) {
    const wadah = document.getElementById(wadahId);
    if (!wadah) return;
    wadah.innerHTML = "";
    const totalHal = Math.max(1, Math.ceil(totalData / limit));
    const mulai = totalData === 0 ? 0 : (halamanAktif - 1) * limit + 1;
    const akhir = Math.min(totalData, halamanAktif * limit);
    const info = document.createElement("span");
    info.innerText = "Menampilkan " + mulai + " - " + akhir + " dari " + totalData + " data (Halaman " + halamanAktif + " dari " + totalHal + ")";
    wadah.appendChild(info);

    const grupBtn = document.createElement("div");
    grupBtn.style.cssText = "display:flex;align-items:center;gap:4px;";
    const daftarHal = [];
    for (let i = 1; i <= totalHal; i++) {
      if (i === 1 || i === totalHal || (i >= halamanAktif - 1 && i <= halamanAktif + 1)) daftarHal.push(i);
      else if (daftarHal[daftarHal.length - 1] !== "...") daftarHal.push("...");
    }
    daftarHal.forEach(item => {
      if (item === "...") {
        const titik = document.createElement("span"); titik.innerText = "..."; titik.style.cssText = "padding:0 6px;font-weight:bold;"; grupBtn.appendChild(titik);
      } else {
        const btnHal = document.createElement("button");
        btnHal.className = (item === halamanAktif) ? "btn btn-green btn-sm" : "btn btn-gray btn-sm";
        btnHal.innerText = item; btnHal.disabled = (item === halamanAktif);
        btnHal.onclick = () => onGantiHalaman(item);
        grupBtn.appendChild(btnHal);
      }
    });
    wadah.appendChild(grupBtn);
  }
  function renderSiswa() {
    const fK = getVal("fKelas"), fJ = getVal("fJurusan"), fA = getVal("fAgama").toLowerCase();
    const lim = parseInt(getVal("fLimit")) || 10, q = getVal("qSiswa").toLowerCase();
    const tb = document.getElementById("tbSiswa");
    const thead = tb.parentElement.querySelector("thead");
    const isDash = (currentView === "dashboard");

    if (thead) {
      thead.innerHTML = isDash
        ? "<tr><th>No</th><th>NISN</th><th>Nama Siswa</th><th>L/P</th><th>Kelas</th><th>Jurusan</th><th>Status</th><th class='no-print'>Aksi</th></tr>"
        : "<tr><th>No</th><th>Nama</th><th>L/P</th><th>NIS</th><th>NISN</th><th>NIK.KK</th><th>Tempat lahir</th><th>Tgl. lahir</th><th>Agama</th><th>Ayah</th><th>Ibu</th><th>Alamat</th><th>Asal sekolah</th><th>Pekerjaan orang tua</th><th>Kelas</th><th>Jurusan</th><th>Penghasilan</th><th>No. HP</th><th>Keterangan</th><th>Daftar (sheet)</th><th>Status</th><th>Tanggal mutasi masuk</th><th>Sekolah asal mutasi</th><th class='no-print'>Aksi</th></tr>";
    }
    tb.innerHTML = "";

    const filtered = siswaList.map((s, idx) => ({ ...s, idx })).filter(s => {
      const st = (s.status || "aktif").toLowerCase();
      if (currentView === "mutasi" && !(st === "keluar" || st === "pindah" || st.includes("mutasi"))) return false;
      if (currentView === "alumni" && !(st === "lulus" || st === "alumni")) return false;
      if ((currentView === "siswa" || currentView === "usia" || currentView === "agama") && (st === "lulus" || st === "alumni" || st === "keluar" || st === "pindah")) return false;
      if (fK && (s.kelas || "").toUpperCase() !== fK.toUpperCase()) return false;
      if (fJ && !(s.jurusan || "").toUpperCase().includes(fJ.toUpperCase())) return false;
      if (fA && !(s.agama || "").toLowerCase().includes(fA)) return false;
      if (q && !(s.nama || "").toLowerCase().includes(q) && !(s.nisn || "").includes(q) && !(s.nis || "").includes(q)) return false;
      return true;
    });

    const totalHal = Math.max(1, Math.ceil(filtered.length / lim));
    if (pageSiswa > totalHal) pageSiswa = totalHal;
    const startIdx = (pageSiswa - 1) * lim;

    filtered.slice(startIdx, startIdx + lim).forEach((s, i) => {
      const tr = document.createElement("tr");
      const tglTampil = currentView === "usia" ? hitungUsiaIndo(s.tglLahir) : (s.tglLahir || "-");
      if (isDash) {
        [startIdx + i + 1, s.nisn, s.nama, s.lp, s.kelas, s.jurusan, s.status].forEach((val, idxCol) => {
          const td = document.createElement("td");
          const teks = (val !== undefined && val !== null && val !== "") ? val : "-";
          if (idxCol === 2) td.innerHTML = `<b>${teks}</b>`;
          else if (idxCol === 3 && teks !== "-") td.innerText = teks.toLowerCase().startsWith("l") ? "L" : "P";
          else if (idxCol === 6 && teks !== "-") {
            const st = teks.toLowerCase();
            let warna = st === "lulus" || st === "alumni" ? "badge-blue" : (st === "keluar" || st === "pindah" ? "badge-red" : (st.includes("mutasi") ? "badge-amber" : "badge-green"));
            td.innerHTML = `<span class="badge ${warna}">${teks}</span>`;
          } else td.innerText = teks;
          tr.appendChild(td);
        });
      } else {
        new Array(startIdx + i + 1, s.nama, s.lp, s.nis, s.nisn, s.nik, s.tmpLahir, tglTampil, s.agama, s.ayah, s.ibu, s.alamat, s.asalSekolah, s.kerjaOrtu, s.kelas, s.jurusan, s.penghasilan, s.hp, s.ket, s.sheet, s.status, s.tglMutasi, s.sekolahMutasi).forEach((val, idxCol) => {
          const td = document.createElement("td");
          const teks = (val !== undefined && val !== null && val !== "") ? val : "-";
          if (idxCol === 1) { td.className = "sticky-col"; td.innerHTML = `<b>${teks}</b>`; }
          else if (idxCol === 2 && teks !== "-") { const isL = teks.toLowerCase().startsWith("l"); td.innerHTML = `<span class="badge ${isL ? 'badge-blue' : 'badge-pink'}">${isL ? 'L' : 'P'}</span>`; }
          else if (idxCol === 20 && teks !== "-") {
            const st = teks.toLowerCase();
            let warna = st === "lulus" || st === "alumni" ? "badge-blue" : (st === "keluar" || st === "pindah" ? "badge-red" : (st.includes("mutasi") ? "badge-amber" : "badge-green"));
            td.innerHTML = `<span class="badge ${warna}">${teks}</span>`;
          } else td.innerText = teks;
          tr.appendChild(td);
        });
      }
      const tdAksi = document.createElement("td"); tdAksi.className = "no-print";
      const btnDetail = document.createElement("button"); btnDetail.className = "btn btn-outline btn-sm"; btnDetail.innerText = "👁️ Detail"; btnDetail.onclick = () => bukaEditSiswa(s.idx);
      const btnEdit = document.createElement("button"); btnEdit.className = "btn btn-outline btn-sm"; btnEdit.innerText = "✏️ Edit"; btnEdit.style.marginLeft = "4px"; btnEdit.onclick = () => bukaEditSiswa(s.idx);
      const btnHapus = document.createElement("button"); btnHapus.className = "btn btn-red btn-sm"; btnHapus.innerText = "🗑️"; btnHapus.style.marginLeft = "4px";
      btnHapus.onclick = () => { siswaList.splice(s.idx, 1); localStorage.setItem("db_siswa_v3", JSON.stringify(siswaList)); renderSiswa(); };
      tdAksi.appendChild(btnDetail); tdAksi.appendChild(btnEdit); tdAksi.appendChild(btnHapus); tr.appendChild(tdAksi); tb.appendChild(tr);
    });
    buatKontrolHalaman("paginasiSiswa", filtered.length, lim, pageSiswa, halBaru => { pageSiswa = halBaru; renderSiswa(); });
    updateStats();
  }

  function renderGuru() {
    const fSt = getVal("fStatusGuru"), lim = parseInt(getVal("fLimitGuru")) || 10, q = getVal("qGuru").toLowerCase();
    const tb = document.getElementById("tbGuru");
    const thead = tb.parentElement.querySelector("thead");
    if (thead) thead.innerHTML = "<tr><th>No</th><th>Nama</th><th>Status kepegawaian</th><th>NIP</th><th>NIK</th><th>NUPTK</th><th>Pangkat/Gol. terakhir</th><th>Jabatan</th><th>Jabatan Di Sekolah</th><th>Agama</th><th>Tempat lahir</th><th>Tanggal lahir</th><th>P/L</th><th>Pendidikan terakhir (BKN)</th><th>No. HP</th><th>Jalan/Perumahan</th><th>RT/RW</th><th>Desa/Kel.</th><th>Kecamatan</th><th>Kab/Kota</th><th>Provinsi</th><th>NPWP</th><th class='no-print'>Aksi</th></tr>";
    tb.innerHTML = "";

    const filtered = guruList.map((g, idx) => ({ ...g, idx })).filter(g => (!fSt || g.status === fSt) && (!q || (g.nama || "").toLowerCase().includes(q) || (g.nip || "").includes(q) || (g.nuptk || "").includes(q)));
    const bobotStatus = (st) => {
      const s = (st || "").toLowerCase().trim();
      if (s.includes("pns") || s.includes("cpns")) return 1;
      if ((s.includes("pppk") || s.includes("p3k")) && (s.includes("pw") || s.includes("paruh"))) return 3;
      if (s.includes("pppk") || s.includes("p3k")) return 2;
      return 4;
    };
    filtered.sort((a, b) => (bobotStatus(a.status) - bobotStatus(b.status)) || (a.nama || "").localeCompare(b.nama || ""));

    const totalHal = Math.max(1, Math.ceil(filtered.length / lim));
    if (pageGuru > totalHal) pageGuru = totalHal;
    const startIdx = (pageGuru - 1) * lim;

    filtered.slice(startIdx, startIdx + lim).forEach((g, i) => {
      const tr = document.createElement("tr");
      new Array(startIdx + i + 1, g.nama, g.status, g.nip, g.nik, g.nuptk, g.pangkat, g.jabatan, g.jabSekolah, g.agama, g.tmpLahir, g.tglLahir, g.pl, g.pendidikan, g.hp, g.jalan, g.rtrw, g.desa, g.kec, g.kab, g.prov, g.npwp).forEach((val, idxCol) => {
        const td = document.createElement("td");
        const teks = (val !== undefined && val !== null && val !== "") ? val : "-";
        if (idxCol === 1) { td.className = "sticky-col"; td.innerHTML = `<b>${teks}</b>`; }
        else if (idxCol === 2 && teks !== "-") {
          const st = teks.toLowerCase();
          let warna = st.includes("pns") ? "badge-green" : ((st.includes("pppk") || st.includes("p3k")) && (st.includes("pw") || st.includes("paruh")) ? "badge-pink" : (st.includes("pppk") || st.includes("p3k") ? "badge-blue" : "badge-amber"));
          td.innerHTML = `<span class="badge ${warna}">${teks}</span>`;
        } else if (idxCol === 12 && teks !== "-") { const isL = teks.toLowerCase().startsWith("l"); td.innerHTML = `<span class="badge ${isL ? 'badge-blue' : 'badge-pink'}">${isL ? 'L' : 'P'}</span>`; }
        else td.innerText = teks;
        tr.appendChild(td);
      });
      const tdAksi = document.createElement("td"); tdAksi.className = "no-print";
      const btnEdit = document.createElement("button"); btnEdit.className = "btn btn-blue btn-sm"; btnEdit.innerText = "✏️"; btnEdit.onclick = () => bukaEditGuru(g.idx);
      const btnHapus = document.createElement("button"); btnHapus.className = "btn btn-red btn-sm"; btnHapus.innerText = "🗑️"; btnHapus.style.marginLeft = "4px";
      btnHapus.onclick = () => { guruList.splice(g.idx, 1); localStorage.setItem("db_guru_v3", JSON.stringify(guruList)); renderGuru(); };
      tdAksi.appendChild(btnEdit); tdAksi.appendChild(btnHapus); tr.appendChild(tdAksi); tb.appendChild(tr);
    });
    buatKontrolHalaman("paginasiGuru", filtered.length, lim, pageGuru, halBaru => { pageGuru = halBaru; renderGuru(); });
    updateStats();
  }

  function renderKartu() {
    document.getElementById("labelKartuKelas").innerText = "Kartu Pelajar - Kelas " + kartuKelas;
    const area = document.getElementById("areaKartu");
    area.innerHTML = "";

    const list = siswaList.filter(s => {
      const st = (s.status || "aktif").toLowerCase();
      return (s.kelas || "").toUpperCase() === kartuKelas.toUpperCase() && (st === "aktif" || st === "mutasi masuk" || st === "");
    });

    if (list.length === 0) {
      area.innerHTML = '<p style="color:#64748b;">Belum ada siswa aktif di Kelas ' + kartuKelas + '.</p>';
      return;
    }

    const namaSekolah = profilSekolah.nama || "SMK NEGERI 1 GUNUNG KIJANG";
    const alamatSekolah = profilSekolah.alamat || "Jl. Poros Tanjungpinang - Kijang, Kab. Bintan, Kepulauan Riau";
    const namaKepsek = profilSekolah.kepsek || "Kepala Sekolah";
    const nipKepsek = profilSekolah.nipKepsek ? "NIP. " + profilSekolah.nipKepsek : "NIP. -";
    const wilayah = (profilSekolah.wilayah || "Bintan").split(",")[0].replace(/Kabupaten|Kota/gi, "").trim();

    list.forEach(s => {
      const div = document.createElement("div");
      div.className = "kartu";
      div.innerHTML =
        '<img class="kartu-watermark" src="logo-smk.ico" onerror="this.src=\'logo.png\'">' +
        '<div class="kartu-head">' +
          '<img src="logo.png" onerror="this.style.display=\'none\'">' +
          '<div class="kartu-title">' +
            '<span class="k-sub">PEMERINTAH PROVINSI KEPULAUAN RIAU</span>' +
            '<b>' + namaSekolah + '</b>' +
            '<span class="k-addr">' + alamatSekolah + '</span>' +
          '</div>' +
          '<img src="logo-smk.ico" onerror="this.style.display=\'none\'">' +
        '</div>' +
        '<div class="kartu-banner">KARTU TANDA PELAJAR</div>' +
        '<div class="kartu-body">' +
          '<img class="kartu-foto" src="' + (s.foto || 'logo-smk.ico') + '" onerror="this.src=\'logo.png\'">' +
          '<table class="kartu-table">' +
            '<tr><td width="64">Nama</td><td width="8">:</td><td><b>' + (s.nama || "-").toUpperCase() + '</b></td></tr>' +
            '<tr><td>NIS / NISN</td><td>:</td><td>' + (s.nis || "-") + ' / ' + (s.nisn || "-") + '</td></tr>' +
            '<tr><td>TTL</td><td>:</td><td>' + (s.tmpLahir || "-") + ', ' + (s.tglLahir || "-") + '</td></tr>' +
            '<tr><td>Jurusan</td><td>:</td><td>' + (s.jurusan || "-") + '</td></tr>' +
            '<tr><td>Alamat</td><td>:</td><td>' + (s.alamat || "-") + '</td></tr>' +
          '</table>' +
        '</div>' +
        '<div class="kartu-foot">' +
          '<div class="kartu-note">Berlaku selama menjadi siswa aktif</div>' +
          '<div class="kartu-ttd">' +
            '<span>' + wilayah + ', Kepala Sekolah</span>' +
            '<div class="ttd-space"></div>' +
            '<b><u>' + namaKepsek + '</u></b>' +
            '<span>' + nipKepsek + '</span>' +
          '</div>' +
        '</div>';
      area.appendChild(div);
    });
  }

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.onclick = function() {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      this.classList.add("active");
      currentView = this.getAttribute("data-view");
      const panelRekap = document.getElementById("panelRekapDashboard");
      if (panelRekap) panelRekap.style.display = (currentView === "dashboard") ? "grid" : "none";
      if (this.getAttribute("data-kelas")) kartuKelas = this.getAttribute("data-kelas");
      ["viewSiswa", "viewGuru", "viewProfil", "viewKartu"].forEach(v => {
        const elView = document.getElementById(v);
        if (elView) elView.style.display = "none";
      });
      const elAgama = document.getElementById("fAgama");
      if (elAgama) elAgama.style.display = currentView === "agama" ? "inline-block" : "none";
      const elJudul = document.getElementById("judulHalaman");
      if (elJudul) elJudul.innerText = this.innerText.trim().toUpperCase();


      if (currentView === "guru") {
        const vg = document.getElementById("viewGuru"); if (vg) vg.style.display = "block";
        renderGuru();
      } else if (currentView === "profil") {
        const vp = document.getElementById("viewProfil"); if (vp) vp.style.display = "block";
      } else if (currentView === "kartu") {
        const vk = document.getElementById("viewKartu"); if (vk) vk.style.display = "block";
        renderKartu();
      } else {
        const vs = document.getElementById("viewSiswa"); if (vs) vs.style.display = "block";
        renderSiswa();
      }
    };
  });

function bacaGambar(el, cb) { if (!el) return; el.onchange = e => { const f = e.target.files.item(0); if (!f) return; const r = new FileReader(); r.onload = ev => cb(ev.target.result); r.readAsDataURL(f); }; }
bacaGambar(document.getElementById("sFoto"), res => tempFotoSiswa = res);
bacaGambar(document.getElementById("gFoto"), res => tempFotoGuru = res);
bacaGambar(document.getElementById("aFoto"), res => tempFotoAdmin = res);
const fieldSiswa = new Array(new Array("sNama","nama"),new Array("sLp","lp"),new Array("sNis","nis"),new Array("sNisn","nisn"),new Array("sNik","nik"),new Array("sTmpLahir","tmpLahir"),new Array("sTglLahir","tglLahir"),new Array("sAgama","agama"),new Array("sAyah","ayah"),new Array("sIbu","ibu"),new Array("sAlamat","alamat"),new Array("sAsalSekolah","asalSekolah"),new Array("sKerjaOrtu","kerjaOrtu"),new Array("sKelas","kelas"),new Array("sJurusan","jurusan"),new Array("sPenghasilan","penghasilan"),new Array("sHp","hp"),new Array("sKet","ket"),new Array("sSheet","sheet"),new Array("sStatus","status"),new Array("sTglMutasi","tglMutasi"),new Array("sSekolahMutasi","sekolahMutasi"));
document.getElementById("btnTambahSiswa").onclick = () => { setVal("editIdxSiswa", ""); fieldSiswa.forEach(p => setVal(p.at(0), p.at(1)==="status"?"Aktif":(p.at(1)==="kelas"?"X":(p.at(1)==="lp"?"Laki-laki":"")))); tempFotoSiswa = ""; document.getElementById("btnHapusSiswaModal").style.display = "none"; document.getElementById("modalSiswa").style.display = "flex"; };
function bukaEditSiswa(idx) { const s = siswaList.at(idx); if (!s) return; setVal("editIdxSiswa", idx); fieldSiswa.forEach(p => setVal(p.at(0), s[p.at(1)] || "")); tempFotoSiswa = s.foto || ""; document.getElementById("btnHapusSiswaModal").style.display = "inline-block"; document.getElementById("modalSiswa").style.display = "flex"; }
document.getElementById("btnSimpanSiswa").onclick = () => { const obj = { foto: tempFotoSiswa }; fieldSiswa.forEach(p => obj[p.at(1)] = getVal(p.at(0))); if (!obj.nama) return; const idx = getVal("editIdxSiswa"); if (idx === "") siswaList.push(obj); else siswaList = siswaList.map((it, i) => i === parseInt(idx) ? obj : it); localStorage.setItem("db_siswa_v3", JSON.stringify(siswaList)); document.getElementById("modalSiswa").style.display = "none"; renderSiswa(); };
document.getElementById("btnHapusSiswaModal").onclick = () => { const idx = getVal("editIdxSiswa"); if (idx !== "") { siswaList.splice(parseInt(idx), 1); localStorage.setItem("db_siswa_v3", JSON.stringify(siswaList)); document.getElementById("modalSiswa").style.display = "none"; renderSiswa(); } };
document.getElementById("btnBatalSiswa").onclick = () => document.getElementById("modalSiswa").style.display = "none";
const fieldGuru = new Array(new Array("gNama","nama"),new Array("gStatus","status"),new Array("gNip","nip"),new Array("gNik","nik"),new Array("gNuptk","nuptk"),new Array("gPangkat","pangkat"),new Array("gJabatan","jabatan"),new Array("gJabSekolah","jabSekolah"),new Array("gAgama","agama"),new Array("gTmpLahir","tmpLahir"),new Array("gTglLahir","tglLahir"),new Array("gPl","pl"),new Array("gPendidikan","pendidikan"),new Array("gHp","hp"),new Array("gJalan","jalan"),new Array("gRtRw","rtrw"),new Array("gDesa","desa"),new Array("gKec","kec"),new Array("gKab","kab"),new Array("gProv","prov"),new Array("gNpwp","npwp"));
document.getElementById("btnTambahGuru").onclick = () => { setVal("editIdxGuru", ""); fieldGuru.forEach(p => setVal(p.at(0), p.at(1)==="pl"?"Perempuan":"")); tempFotoGuru = ""; document.getElementById("btnHapusGuruModal").style.display = "none"; document.getElementById("modalGuru").style.display = "flex"; };
function bukaEditGuru(idx) { const g = guruList.at(idx); if (!g) return; setVal("editIdxGuru", idx); fieldGuru.forEach(p => setVal(p.at(0), g[p.at(1)] || "")); tempFotoGuru = g.foto || ""; document.getElementById("btnHapusGuruModal").style.display = "inline-block"; document.getElementById("modalGuru").style.display = "flex"; }
document.getElementById("btnSimpanGuru").onclick = () => { const obj = { foto: tempFotoGuru }; fieldGuru.forEach(p => obj[p.at(1)] = getVal(p.at(0))); if (!obj.nama) return; const idx = getVal("editIdxGuru"); if (idx === "") guruList.push(obj); else guruList = guruList.map((it, i) => i === parseInt(idx) ? obj : it); localStorage.setItem("db_guru_v3", JSON.stringify(guruList)); document.getElementById("modalGuru").style.display = "none"; renderGuru(); };
document.getElementById("btnHapusGuruModal").onclick = () => { const idx = getVal("editIdxGuru"); if (idx !== "") { guruList.splice(parseInt(idx), 1); localStorage.setItem("db_guru_v3", JSON.stringify(guruList)); document.getElementById("modalGuru").style.display = "none"; renderGuru(); } };
document.getElementById("btnBatalGuru").onclick = () => document.getElementById("modalGuru").style.display = "none";
function pecahCSV(baris, sep) { const res = new Array(); let sel = "", q = false; for (let i = 0; i < baris.length; i++) { const c = baris.charAt(i); if (c === '"') q = !q; else if (c === sep && !q) { res.push(sel.trim()); sel = ""; } else sel += c; } res.push(sel.trim()); return res; }
function unduh(isi, nama, tipe) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(new Array(isi), { type: tipe })); a.download = nama; a.click(); }
document.getElementById("btnImporSiswa").onclick = () => document.getElementById("inImporSiswa").click();
document.getElementById("inImporSiswa").onchange = function(e) { const f = e.target.files.item(0); if (!f) return; const r = new FileReader(); r.onload = ev => { const lines = ev.target.result.split(/\r?\n/); if (lines.length < 2) return; const sep = lines.at(0).includes(";") ? ";" : ","; for (let i = 1; i < lines.length; i++) { if (!lines.at(i).trim()) continue; const c = pecahCSV(lines.at(i), sep); if (c.at(0)) siswaList.push({ nama: c.at(0), lp: c.at(1), nis: bersihkanKutip(c.at(2)), nisn: bersihkanKutip(c.at(3)), nik: bersihkanKutip(c.at(4)), tmpLahir: c.at(5), tglLahir: c.at(6), agama: c.at(7), ayah: c.at(8), ibu: c.at(9), alamat: c.at(10), asalSekolah: c.at(11), kerjaOrtu: c.at(12), kelas: c.at(13) || "X", jurusan: c.at(14) || "TKJ", penghasilan: bersihkanKutip(c.at(15)), hp: bersihkanKutip(c.at(16)), ket: c.at(17), sheet: c.at(18), status: c.at(19) || "Aktif", tglMutasi: c.at(20), sekolahMutasi: c.at(21), foto: "" }); } localStorage.setItem("db_siswa_v3", JSON.stringify(siswaList)); renderSiswa(); }; r.readAsText(f); this.value = ""; };
document.getElementById("btnCsvSiswa").onclick = () => { let csv = '"Nama";"L/P";"NIS";"NISN";"NIK.KK";"Tempat lahir";"Tgl. lahir";"Agama";"Ayah";"Ibu";"Alamat";"Asal sekolah";"Pekerjaan orang tua";"Kelas";"Jurusan";"Penghasilan";"No. HP";"Keterangan";"Daftar (sheet)";"Status";"Tanggal mutasi masuk";"Sekolah asal mutasi"\n'; siswaList.forEach(s => { const r = new Array(s.nama, s.lp, s.nis, s.nisn?"'"+s.nisn:"", s.nik?"'"+s.nik:"", s.tmpLahir, s.tglLahir, s.agama, s.ayah, s.ibu, s.alamat, s.asalSekolah, s.kerjaOrtu, s.kelas, s.jurusan, s.penghasilan, s.hp?"'"+s.hp:"", s.ket, s.sheet, s.status, s.tglMutasi, s.sekolahMutasi); csv += r.map(v => '"'+(v||"")+'"').join(";") + "\n"; }); unduh(csv, "data_siswa_smkn1gk.csv", "text/csv"); };
document.getElementById("btnImporGuru").onclick = () => document.getElementById("inImporGuru").click();
document.getElementById("inImporGuru").onchange = function(e) { const f = e.target.files.item(0); if (!f) return; const r = new FileReader(); r.onload = ev => { const lines = ev.target.result.split(/\r?\n/); if (lines.length < 2) return; const sep = lines.at(0).includes(";") ? ";" : ","; for (let i = 1; i < lines.length; i++) { if (!lines.at(i).trim()) continue; const c = pecahCSV(lines.at(i), sep); if (c.at(0)) guruList.push({ nama: c.at(0), status: c.at(1), nip: bersihkanKutip(c.at(2)), nik: bersihkanKutip(c.at(3)), nuptk: bersihkanKutip(c.at(4)), pangkat: c.at(5), jabatan: c.at(6), jabSekolah: c.at(7), agama: c.at(8), tmpLahir: c.at(9), tglLahir: c.at(10), pl: c.at(11), pendidikan: (c.at(12)||"").trim(), hp: bersihkanKutip(c.at(13)), jalan: c.at(14), rtrw: c.at(15), desa: c.at(16), kec: c.at(17), kab: c.at(18), prov: c.at(19), npwp: c.at(20), foto: "" }); } localStorage.setItem("db_guru_v3", JSON.stringify(guruList)); renderGuru(); }; r.readAsText(f); this.value = ""; };
document.getElementById("btnCsvGuru").onclick = () => { let csv = '"Nama";"Status kepegawaian";"NIP";"NIK";"NUPTK";"Pangkat/Gol. terakhir";"Jabatan";"Jabatan Di Sekolah";"Agama";"Tempat lahir";"Tanggal lahir";"P/L";"Pendidikan terakhir yang diakui BKN";"No. HP";"Jalan/Perumahan";"RT/RW";"Desa/Kel.";"Kecamatan";"Kab/Kota";"Provinsi";"NPWP"\n'; guruList.forEach(g => { const r = new Array(g.nama, g.status, g.nip?"'"+g.nip:"", g.nik?"'"+g.nik:"", g.nuptk?"'"+g.nuptk:"", g.pangkat, g.jabatan, g.jabSekolah, g.agama, g.tmpLahir, g.tglLahir, g.pl, g.pendidikan, g.hp, g.jalan, g.rtrw, g.desa, g.kec, g.kab, g.prov, g.npwp); csv += r.map(v => '"'+(v||"")+'"').join(";") + "\n"; }); unduh(csv, "data_guru_smkn1gk.csv", "text/csv"); };
new Array("fKelas", "fJurusan", "fAgama", "fLimit").forEach(id => document.getElementById(id).onchange = () => { pageSiswa = 1; renderSiswa(); });
document.getElementById("qSiswa").onkeyup = () => { pageSiswa = 1; renderSiswa(); };
new Array("fStatusGuru", "fLimitGuru").forEach(id => document.getElementById(id).onchange = () => { pageGuru = 1; renderGuru(); });
document.getElementById("qGuru").onkeyup = () => { pageGuru = 1; renderGuru(); };
document.getElementById("btnBackupSiswa").onclick = () => unduh(JSON.stringify(siswaList), "cadangan_siswa.json", "application/json");
document.getElementById("btnBackupGuru").onclick = () => unduh(JSON.stringify(guruList), "cadangan_guru.json", "application/json");
document.getElementById("btnRestoreSiswa").onclick = () => document.getElementById("inRestoreSiswa").click();
document.getElementById("inRestoreSiswa").onchange = e => { const f = e.target.files.item(0); if (!f) return; const r = new FileReader(); r.onload = ev => { siswaList = JSON.parse(ev.target.result); localStorage.setItem("db_siswa_v3", JSON.stringify(siswaList)); renderSiswa(); }; r.readAsText(f); };
document.getElementById("btnRestoreGuru").onclick = () => document.getElementById("inRestoreGuru").click();
document.getElementById("inRestoreGuru").onchange = e => { const f = e.target.files.item(0); if (!f) return; const r = new FileReader(); r.onload = ev => { guruList = JSON.parse(ev.target.result); localStorage.setItem("db_guru_v3", JSON.stringify(guruList)); renderGuru(); }; r.readAsText(f); };
document.getElementById("btnSimpanProfil").onclick = function() { profilSekolah = { nama: getVal("pNama"), npsn: getVal("pNpsn"), alamat: getVal("pAlamat"), kepsek: getVal("pKepsek"), nipKepsek: getVal("pNipKepsek"), wilayah: getVal("pWilayah") }; localStorage.setItem("db_profil_v2", JSON.stringify(profilSekolah)); this.innerText = "Tersimpan ✓"; setTimeout(() => this.innerText = "Simpan profil", 1500); };
document.getElementById("btnEditProfilAdmin").onclick = () => { setVal("aNama", document.getElementById("namaAdminSide").innerText); document.getElementById("modalAdmin").style.display = "flex"; };
document.getElementById("btnBatalAdmin").onclick = () => document.getElementById("modalAdmin").style.display = "none";
document.getElementById("btnSimpanAdmin").onclick = () => { let akuns = JSON.parse(localStorage.getItem("akun_smkn1gk")) || new Array(); akuns = akuns.map(a => a.username === userLogin ? { ...a, nama: getVal("aNama") || a.nama, foto: tempFotoAdmin || a.foto } : a); localStorage.setItem("akun_smkn1gk", JSON.stringify(akuns)); muatAdmin(); document.getElementById("modalAdmin").style.display = "none"; };
document.getElementById("btnLogout").onclick = () => { sessionStorage.removeItem("statusLogin"); window.location.href = "login.html"; };
async function bukaPrintPreview(isLandscape) {
if (typeof require !== "undefined") {
const { ipcRenderer } = require("electron");
const base64Pdf = await ipcRenderer.invoke("buat-preview-pdf", isLandscape);
document.getElementById("framePdfPreview").src = "data:application/pdf;base64," + base64Pdf;
document.getElementById("modalPrintPreview").style.display = "flex";
} else window.print();
}
document.getElementById("btnCetakSiswa").onclick = () => bukaPrintPreview(true);
document.getElementById("btnCetakKartu").onclick = () => bukaPrintPreview(false);
const btnTutupPrev = document.getElementById("btnTutupPreview");
if (btnTutupPrev) btnTutupPrev.onclick = () => { document.getElementById("modalPrintPreview").style.display = "none"; document.getElementById("framePdfPreview").src = ""; };
(function pasangIkonSidebar() {
  const ikonMap = {
    "dashboard": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    "profil": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/></svg>',
    "guru": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
    "siswa": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
    "induk": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    "kartu": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
  };
  document.querySelectorAll(".menu li button").forEach(btn => {
    if (btn.classList.contains("sub")) return;
    const view = (btn.getAttribute("data-view") || "").toLowerCase();
    const teksBersih = btn.innerText.replace(/^[^\w\s]+/, "").trim();
    btn.innerHTML = '<span class="nav-icon">' + (ikonMap[view] || ikonMap["induk"]) + '</span><span>' + teksBersih + '</span>';
  });
  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) btnLogout.innerHTML = '<span class="nav-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></span><span>Keluar</span>';
})();renderSiswa();
renderGuru();
});