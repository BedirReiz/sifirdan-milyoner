/* ==== engine/ekonomi.js ==== */
/* Makro ekonomi: döngü, enflasyon, konut endeksi, şoklar */
(function (SM) {
  const { C, U } = SM;
  SM.motorlar.push({ kur() {} });
  /* Şok: { tur:'urun'|'isletme'|'sektor'|'talep', hedef, carpan, kalan } */
  SM.sokEkle = (tur, hedef, carpan, gun) => { SM.S.eko.sok.push({ tur, hedef, carpan, kalan: gun }); };
  SM.sok = (tur, hedef) => { let c = 1; for (const s of SM.S.eko.sok) if (s.tur === tur && (s.hedef === hedef || s.hedef === '*')) c *= s.carpan; return c; };
  SM.evreDegistir = (ad) => {
    const e = SM.S.eko, d = C.evreler[ad]; e.evre = ad; e.kalan = U.tam(d.sure[0], d.sure[1]); e.gecen = 0;
    const m = { buyume: 'Ekonomi büyüme dönemine girdi. Talep canlanıyor.', zirve: 'Ekonomi zirvede. Analistler şişen fiyatlara dikkat çekiyor.', durgunluk: 'Ekonomik kriz başladı. Talep ve hisseler geriliyor.', toparlanma: 'Kriz yatışıyor, piyasalar toparlanmaya başladı.' };
    SM.haber(m[ad], ad === 'durgunluk' ? 'neg' : ad === 'zirve' ? 'alt' : 'poz', d.ikon);
    if (ad === 'durgunluk') SM.arttir('krizGordu'); if (ad === 'toparlanma') SM.arttir('krizAtlatti');
  };
  SM.ekonomiGunu = () => {
    const e = SM.S.eko; e.gecen++;
    if (--e.kalan <= 0) SM.evreDegistir(C.evreler[e.evre].sonra);
    const d = C.evreler[e.evre];
    e.talep += (d.talep - e.talep) * 0.07 + U.normal() * 0.004;
    /* Fiyat düzeyi uzun oyunlarda sınırsız şişmesin diye artış yavaşlar */
    e.P *= 1 + (d.enf * SM.sok('enflasyon', '*')) / (1 + Math.max(0, e.P - 1.5));
    e.konut = U.clamp(e.konut * (1 + d.konut + U.normal() * 0.0015 - 0.002 * (e.konut - 1.15)), 0.55, 2.4);
    e.pGecmis.push(e.P); if (e.pGecmis.length > 361) e.pGecmis.shift();
    e.enfY = e.pGecmis.length > 30 ? e.P / e.pGecmis[Math.max(0, e.pGecmis.length - 31)] - 1 : 0;
    e.sok = e.sok.filter((s) => --s.kalan > 0);
  };
  SM.konutCarpan = (sehir) => SM.S.eko.konut * C.sehirler[sehir].konut;
})(globalThis.SM);
/* ==== engine/kariyer.js ==== */
/* Kariyer: meslek, vardiya, terfi, eğitim, gündelik işler */
(function (SM) {
  const { C, U } = SM;
  SM.motorlar.push({ kur() { SM.gundelikYenile(); } });

  SM.beceriEkle = (b, kat = 1) => {
    const S = SM.S, o = SM.profil().ogrenme || 1;
    for (const k in b) S.beceri[k] = U.clamp(S.beceri[k] + b[k] * kat * o * Math.max(0.12, 1 - S.beceri[k] / 105), 0, 100);
  };
  /* Karakterin o anki verimi: 0,55 – 1,15 */
  SM.verim = () => {
    const i = SM.S.iht, n = (x, t) => Math.min(1, x / t);
    return U.clamp(0.42 + 0.2 * n(i.enerji, 45) + 0.13 * n(i.aclik, 45) + 0.14 * n(i.saglik, 60) + 0.16 * (i.mutluluk / 75) + 0.1 * (1 - i.stres / 100), 0.5, 1.15);
  };
  SM.isEksik = (id) => {
    const S = SM.S, k = C.meslekler[id].kos, e = [];
    (k.egitim || []).forEach((x) => S.egitim[x] || e.push(C.egitimler[x].ad));
    for (const b in k.beceri || {}) if (S.beceri[b] < k.beceri[b]) e.push(C.beceriler[b].ad + ' ' + k.beceri[b]);
    for (const m in k.deneyim || {}) if (((S.isGecmis[m] || {}).gun || 0) < k.deneyim[m]) e.push(k.deneyim[m] + ' gün ' + C.meslekler[m].ad + ' deneyimi');
    if (k.isletme && S.isletme.length < k.isletme) e.push('en az bir işletme');
    return e;
  };
  SM.maasHesap = (id, kademe = 0) => {
    const S = SM.S, m = C.meslekler[id];
    let t = m.maas * C.terfiMaas[kademe] * SM.sehir().maas * SM.P() * (SM.hedef().maas || 1);
    if (m.arac && S.arac.length) t *= 1 + m.arac;
    if (m.prim) t *= 1 + (S.beceri.iletisim / 100) * m.prim;
    if (m.girisim) t += Math.max(0, SM.isletmeGunluk() * 0.06);
    return Math.round(t);
  };
  SM.iseGir = (id) => {
    const S = SM.S, m = C.meslekler[id]; if (!m) return U.hata('Meslek bulunamadı.');
    if (S.is && S.is.id === id) return U.hata('Zaten bu işte çalışıyorsun.');
    const e = SM.isEksik(id); if (e.length) return U.hata('Eksik: ' + e.join(', '));
    const g = S.isGecmis[id] || (S.isGecmis[id] = { gun: 0, xp: 0, kademe: 0 });
    S.is = { id, xp: g.xp, kademe: g.kademe, bas: S.gun, bekle: 0 };
    SM.arttir('iseGiris'); SM.haber(m.ad + ' olarak işe başladın.', 'poz', m.ikon);
    return U.tamam(m.ad + ' olarak işe başladın.');
  };
  SM.istenAyril = () => { const S = SM.S; if (!S.is) return U.hata('Bir işin yok.'); const ad = C.meslekler[S.is.id].ad; S.is = null; SM.arttir('istifa'); SM.haber(ad + ' işinden ayrıldın.', 'bilgi', 'log-out'); return U.tamam('İşten ayrıldın. Deneyimin saklanıyor.'); };

  SM.modlar = { rahat: { ad: 'Sakin', maas: 0.78, enerji: 0.6, stres: 0.2, xp: 0.7, saat: 0 }, normal: { ad: 'Normal', maas: 1, enerji: 1, stres: 1, xp: 1, saat: 0 }, mesai: { ad: 'Fazla mesai', maas: 1.42, enerji: 1.45, stres: 2, xp: 1.3, saat: 3 } };
  SM.calis = (mod = 'normal') => {
    const S = SM.S; if (!S.is) return U.hata('Önce bir işe girmelisin.');
    if (S.calisti) return U.hata('Bugünkü vardiyanı tamamladın.');
    const m = C.meslekler[S.is.id], d = SM.modlar[mod] || SM.modlar.normal, saat = m.saat + d.saat;
    if (S.saat < saat) return U.hata('Bugün bu vardiyaya yetecek saat kalmadı (' + saat + ' saat).');
    const en = m.enerji * d.enerji * (SM.profil().enerji || 1);
    if (S.iht.enerji < Math.min(en, 18)) return U.hata('Çok yorgunsun. Önce dinlen.');
    const v = SM.verim(); S.saat -= saat; S.calisti = true;
    S.iht.enerji = Math.max(0, S.iht.enerji - en); SM.stresEkle(m.stres * d.stres);
    let para = Math.round(SM.maasHesap(S.is.id, S.is.kademe) * d.maas * (0.55 + 0.45 * v)), bahsis = 0;
    if (m.bahsis) { bahsis = Math.round(para * m.bahsis * U.rnd() * (0.6 + S.beceri.iletisim / 100)); }
    SM.gelir(para, 'maas'); SM.gelir(bahsis, 'bahsis');
    const g = S.isGecmis[S.is.id]; S.is.xp += d.xp * v * (SM.profil().ogrenme ? 1.15 : 1); g.xp = S.is.xp; g.gun++; S.ortPerf = S.ortPerf * 0.9 + v * 0.1;
    SM.beceriEkle(m.b); if (m.girisim) S.isletme.forEach((b) => (b.yonetim = Math.min(95, b.yonetim + 6)));
    SM.arttir('vardiya'); if (mod === 'mesai') SM.arttir('mesai');
    return U.tamam('+' + U.tl(para + bahsis) + (bahsis ? ' (' + U.tl(bahsis) + ' bahşiş)' : ''), { para: para + bahsis });
  };
  SM.terfiDurumu = () => {
    const S = SM.S; if (!S.is || S.is.kademe >= 4) return null;
    const h = C.terfiXp[S.is.kademe + 1]; return { hedef: h, xp: S.is.xp, hazir: S.is.xp >= h && S.gun >= (S.is.bekle || 0), oran: Math.min(1, S.is.xp / h), sans: U.clamp(0.35 + (S.ortPerf - 0.8) * 1.4 + S.beceri.iletisim / 160, 0.2, 0.97), bekle: Math.max(0, (S.is.bekle || 0) - S.gun) };
  };
  SM.terfiIste = () => {
    const S = SM.S, t = SM.terfiDurumu(); if (!t) return U.hata('En üst kademedesin.'); if (!t.hazir) return U.hata('Henüz hazır değilsin.');
    if (U.sans(t.sans)) { S.is.kademe++; S.isGecmis[S.is.id].kademe = S.is.kademe; const u = C.meslekler[S.is.id].unvan[S.is.kademe]; SM.arttir('terfi'); S.iht.mutluluk = Math.min(100, S.iht.mutluluk + 12); SM.haber('Terfi aldın: ' + u, 'poz', 'award'); return U.tamam('Tebrikler! Yeni unvanın: ' + u, { kutla: true }); }
    S.is.bekle = S.gun + 6; SM.stresEkle(6); return { ok: false, msg: 'Terfi bu kez olmadı. 6 gün sonra tekrar isteyebilirsin; verimini yüksek tut.' };
  };

  SM.kursFiyat = (id) => Math.round(C.egitimler[id].fiyat * SM.P());
  SM.kursaYazil = (id) => {
    const S = SM.S, k = C.egitimler[id]; if (S.egitim[id]) return U.hata('Bu eğitimi tamamladın.'); if (S.kurs[id]) return U.hata('Zaten kayıtlısın.');
    if (S.asama < k.asama) return U.hata('“' + C.asamalar[k.asama].ad + '” aşamasında açılır.');
    if ((k.on || []).some((x) => !S.egitim[x])) return U.hata('Önce şu eğitim gerekli: ' + k.on.map((x) => C.egitimler[x].ad).join(', '));
    const f = SM.kursFiyat(id); if (!SM.ode(f, 'egitim')) return SM.yetersiz(f);
    S.kurs[id] = { saat: 0 }; SM.arttir('kursKayit'); return U.tamam(k.ad + ' kaydın yapıldı.');
  };
  SM.dersCalis = (id) => {
    const S = SM.S; if (!id) id = Object.keys(S.kurs)[0]; if (!id || !S.kurs[id]) return U.hata('Kayıtlı olduğun bir eğitim yok.');
    if (S.saat < 3) return U.hata('Ders için 3 saat gerekli.'); if (S.iht.enerji < 8) return U.hata('Ders çalışamayacak kadar yorgunsun.');
    S.saat -= 3; S.iht.enerji -= 8; SM.stresEkle(2.5);
    const k = C.egitimler[id]; S.kurs[id].saat += 3 * (SM.profil().ogrenme || 1) * (0.7 + 0.3 * SM.verim()); SM.arttir('ders');
    if (S.kurs[id].saat >= k.saat) { delete S.kurs[id]; S.egitim[id] = S.gun; for (const b in k.b) S.beceri[b] = Math.min(100, S.beceri[b] + k.b[b]); SM.arttir('mezun'); SM.haber(k.ad + ' tamamlandı.', 'poz', 'graduation-cap'); return U.tamam(k.ad + ' tamamlandı!', { kutla: true }); }
    return U.tamam(k.ad + ': ' + Math.floor(S.kurs[id].saat) + '/' + k.saat + ' saat');
  };

  SM.gundelikYenile = () => {
    const S = SM.S, u = C.gundelikler.filter((x) => Object.entries(x.kos || {}).every(([b, v]) => S.beceri[b] >= v)), n = []; 
    const ad = U.tam(2, 3); let d = 0;
    while (n.length < ad && d++ < 30) { const g = U.sec(u.filter((x) => !x.nadir)); if (g && !n.some((x) => x.id === g.id)) n.push({ id: g.id, c: U.ara(0.88, 1.2) }); }
    if (U.sans(0.12)) { const g = U.sec(u.filter((x) => x.nadir)); if (g) n.unshift({ id: g.id, c: U.ara(0.9, 1.4) }); }
    S.gundelik = n;
  };
  SM.gundelikBul = (id) => C.gundelikler.find((x) => x.id === id);
  SM.gundelikUcret = (g) => Math.round(SM.gundelikBul(g.id).ucret * g.c * SM.sehir().maas * SM.P());
  SM.gundelikYap = (id) => {
    const S = SM.S, i = S.gundelik.findIndex((x) => x.id === id); if (i < 0) return U.hata('Bu iş artık yok.');
    const g = SM.gundelikBul(id); if (S.saat < g.saat) return U.hata(g.saat + ' saat gerekli.'); if (S.iht.enerji < g.enerji * 0.5) return U.hata('Çok yorgunsun.');
    const u = Math.round(SM.gundelikUcret(S.gundelik[i]) * (0.6 + 0.4 * SM.verim())); S.saat -= g.saat; S.iht.enerji = Math.max(0, S.iht.enerji - g.enerji); SM.beceriEkle(g.b); if (g.mutluluk) S.iht.mutluluk = Math.min(100, S.iht.mutluluk + g.mutluluk);
    SM.gelir(u, 'gundelik'); S.gundelik.splice(i, 1); SM.arttir('gundelik'); if (g.nadir) SM.arttir('nadir'); return U.tamam('+' + U.tl(u), { para: u });
  };
})(globalThis.SM);
/* ==== engine/ticaret.js ==== */
/* Ticaret pazarı: fiyat oluşumu, fiyat etkisi, depo, toptan fırsatlar */
(function (SM) {
  const { C, U } = SM;
  SM.motorlar.push({ kur(S) {
    for (const id in C.urunler) { const f = U.ara(0.85, 1.12); S.pazar[id] = { f, b: 0, h: [] }; for (let i = 0; i < 20; i++) S.pazar[id].h.push(+(f * U.ara(0.93, 1.07)).toFixed(3)); S.pazar[id].h.push(+f.toFixed(3)); }
    SM.firsatUret(true);
  } });
  const u = (id) => C.urunler[id];
  SM.ticSeviye = () => Math.min(25, Math.floor(Math.sqrt(SM.S.tic.xp / 5)));
  SM.ticSonraki = () => { const s = SM.ticSeviye() + 1; return { onceki: (s - 1) ** 2 * 5, hedef: s * s * 5 }; };
  SM.derinlik = (id) => u(id).derinlik * (1 + SM.ticSeviye() * 0.5);
  SM.urunTaban = (id) => u(id).fiyat * SM.P() * (SM.sehir().urun[u(id).k] || 1);
  SM.urunFiyat = (id) => SM.urunTaban(id) * SM.S.pazar[id].f * (1 + SM.S.pazar[id].b);
  SM.urunAcik = (id) => SM.S.asama >= C.kategoriler[u(id).k].asama;
  SM.depoKapasite = () => C.depolar[SM.S.depo].kapasite + (SM.profil().depo || 0);
  SM.depoDolu = () => Object.entries(SM.S.stok).reduce((a, [id, s]) => a + s.adet * u(id).hacim, 0);
  SM.komisyon = () => C.ayar.satisKomisyonu * (SM.profil().komisyon || 1);
  SM.stokDegeri = () => Object.entries(SM.S.stok).reduce((a, [id, s]) => a + s.adet * SM.urunFiyat(id) * (1 - (s.esk || 0)) * 0.94, 0);
  /* Teklifler yuvarlanmış toplam tutarı döndürür; büyük miktar fiyatı aleyhine oynatır */
  SM.alisTeklif = (id, n) => { const e = (n / SM.derinlik(id)) * 0.2; return { toplam: Math.ceil(SM.urunFiyat(id) * n * (1 + C.ayar.alisSpread) * (1 + e / 2)), etki: e }; };
  SM.satisTeklif = (id, n) => {
    const S = SM.S, s = S.stok[id] || { esk: 0 }, x = n / SM.derinlik(id), e = 1 - Math.exp(-x * 0.2);
    const brut = SM.urunFiyat(id) * n * (1 - (s.esk || 0)) * (x > 0 ? e / (x * 0.2) : 1) * (S.egitim.satisteknik ? 1.02 : 1); const kom = brut * SM.komisyon();
    return { toplam: Math.floor(brut - kom), kom: Math.round(kom), etki: e };
  };
  SM.azamiAlis = (id) => {
    const yer = Math.floor((SM.depoKapasite() - SM.depoDolu() + 1e-9) / u(id).hacim); let a = 0, b = Math.max(0, Math.min(yer, Math.ceil(SM.derinlik(id) * 3)));
    while (a < b) { const m = Math.ceil((a + b) / 2); if (SM.alisTeklif(id, m).toplam <= SM.harcanabilir()) a = m; else b = m - 1; } return a;
  };
  const stogaEkle = (id, n, tutar) => { const S = SM.S, s = S.stok[id] || (S.stok[id] = { adet: 0, mal: 0, esk: 0, gun: S.gun }); s.esk = (s.esk * s.adet) / (s.adet + n); s.adet += n; s.mal += tutar; };
  SM.stogaEkle = stogaEkle;
  SM.urunAl = (id, n) => {
    n = Math.floor(n); if (!(n > 0)) return U.hata('Adet seç.'); if (!SM.urunAcik(id)) return U.hata('Bu kategori henüz açılmadı.');
    if (n * u(id).hacim > SM.depoKapasite() - SM.depoDolu() + 1e-9) return U.hata('Depoda yer yok.');
    const t = SM.alisTeklif(id, n); if (!SM.ode(t.toplam, 'ticaretAlis')) return SM.yetersiz(t.toplam);
    stogaEkle(id, n, t.toplam); SM.S.pazar[id].b = U.clamp(SM.S.pazar[id].b + t.etki, -0.75, 1.5); SM.arttir('alis'); return U.tamam(n + ' × ' + u(id).ad + ' alındı.', { para: -t.toplam });
  };
  SM.urunSat = (id, n) => {
    const S = SM.S, s = S.stok[id]; n = Math.floor(n); if (!s || !(n > 0) || n > s.adet) return U.hata('Yeterli stok yok.');
    const t = SM.satisTeklif(id, n), mal = Math.round((s.mal * n) / s.adet), kar = t.toplam - mal;
    SM.gelir(t.toplam, 'ticaretSatis'); s.adet -= n; s.mal -= mal; if (s.adet <= 0) delete S.stok[id];
    S.pazar[id].b = U.clamp((1 + S.pazar[id].b) * (1 - t.etki) - 1, -0.75, 1.5);
    S.tic.xp += Math.min(6, 0.6 + Math.log10(1 + t.toplam / SM.P() / 300)); S.tic.gecmis.unshift({ g: S.gun, u: id, n, t: t.toplam, k: kar }); if (S.tic.gecmis.length > 40) S.tic.gecmis.length = 40;
    SM.arttir('satis'); SM.arttir('ticKar', Math.max(0, kar)); if (kar > 0) SM.arttir('karliSatis'); SM.rekor('ticaret', kar); SM.beceriEkle({ finans: 0.25, iletisim: 0.15 }, kar > 0 ? 1 : 0.4);
    return U.tamam((kar >= 0 ? 'Kâr: ' : 'Zarar: ') + U.tl(Math.abs(kar)), { para: t.toplam, kar });
  };
  SM.firsatUret = (ilk) => {
    const S = SM.S; S.firsat = S.firsat.filter((f) => f.son >= S.gun);
    const ek = SM.hedef().firsat || 0, azami = 2 + ek; if (S.firsat.length >= azami || !(ilk || U.sans(0.34 + ek * 0.16))) return;
    const serm = Math.max(260 * SM.P(), Math.min(SM.harcanabilir() * 0.6, 3e6 * SM.P()));
    const ad = Object.keys(C.urunler).filter((id) => SM.urunAcik(id) && SM.urunTaban(id) * 2 < serm * 1.6 && SM.urunTaban(id) * SM.derinlik(id) > serm * 0.08); if (!ad.length) return;
    const id = ilk ? 'simit' : U.sec(ad), oran = ilk ? 0.66 : U.ara(0.74, 0.88), bf = ilk ? SM.urunTaban(id) * 0.95 : SM.urunFiyat(id);
    let n = Math.floor((serm * U.ara(0.4, 1)) / (bf * oran)); if (ilk) n = 4; n = U.clamp(n, 1, Math.ceil(SM.derinlik(id) * 0.9));
    S.firsat.push({ id: U.id(), u: id, n, t: Math.round(n * bf * oran), ind: 1 - oran, son: S.gun + (ilk ? 1 : 2) });
  };
  SM.firsatAl = (fid) => {
    const S = SM.S, f = S.firsat.find((x) => x.id === fid); if (!f) return U.hata('Fırsat artık geçerli değil.');
    if (f.n * u(f.u).hacim > SM.depoKapasite() - SM.depoDolu() + 1e-9) return U.hata('Depoda yer yok (' + Math.ceil(f.n * u(f.u).hacim) + ' birim gerekli).');
    if (S.saat < 1) return U.hata('Teslim almak için 1 saat gerekli.'); if (!SM.ode(f.t, 'ticaretAlis')) return SM.yetersiz(f.t);
    S.saat -= 1; stogaEkle(f.u, f.n, f.t); S.firsat = S.firsat.filter((x) => x !== f); SM.arttir('toptan'); SM.arttir('alis'); return U.tamam('Toptan ürün depoya girdi.', { para: -f.t });
  };
  SM.depoKira = () => C.depolar[SM.S.depo].kira * SM.P() * (SM.isletmeVar('lojistik') ? 0.6 : 1);
  SM.depoBuyut = () => { const S = SM.S, d = C.depolar[S.depo + 1]; if (!d) return U.hata('En büyük depodasın.'); const f = d.kurulum * SM.P(); if (!SM.ode(f, 'depo')) return SM.yetersiz(f); S.depo++; return U.tamam('Yeni depon: ' + d.ad); };
  SM.depoKucult = () => { const S = SM.S; if (!S.depo) return U.hata('Zaten en küçük depodasın.'); if (SM.depoDolu() > C.depolar[S.depo - 1].kapasite + (SM.profil().depo || 0)) return U.hata('Önce stok azalt.'); S.depo--; return U.tamam('Depo küçültüldü.'); };
  SM.ticaretGunu = () => {
    const S = SM.S, t = S.eko.talep - 1;
    for (const id in S.pazar) {
      const p = S.pazar[id], k = C.kategoriler[u(id).k], hedef = (1 + t * k.evre) * SM.sok('urun', id) * SM.sok('kategori', u(id).k);
      p.f = U.clamp(p.f + U.normal() * k.oyn + 0.065 * (hedef - p.f), 0.42, 2.4); p.b *= 0.72; if (Math.abs(p.b) < 0.002) p.b = 0;
      p.h.push(+(p.f * (1 + p.b)).toFixed(3)); if (p.h.length > 31) p.h.shift();
    }
    for (const id in S.stok) {
      const s = S.stok[id], x = u(id); if (x.eskime) s.esk = Math.min(0.6, s.esk + x.eskime);
      if (x.bozulma) { const c = Math.min(s.adet, Math.floor(s.adet * x.bozulma + U.rnd())); if (c > 0) { const o = c / s.adet; s.mal = Math.round(s.mal * (1 - o)); s.adet -= c; SM.arttir('bozulan', c); S.gunOzet.push(c + ' ' + x.ad.toLocaleLowerCase('tr') + ' bozuldu'); if (s.adet <= 0) delete S.stok[id]; } }
    }
    SM.zorunlu(SM.depoKira(), 'depo'); SM.firsatUret();
  };
})(globalThis.SM);
/* ==== engine/isletme.js ==== */
/* İşletmeler, çalışanlar, holding ve iştirakler */
(function (SM) {
  const { C, U } = SM;
  SM.motorlar.push({ kur() { SM.adayYenile(); } });
  const T = (b) => C.isletmeler[b.tur];
  const ont = (t) => 1 - t.mal - t.kira - t.bakim - t.per;
  SM.refCiro = (t) => t.net / (ont(t) * (1 - C.ayar.kurumlarVergisi));
  SM.piyasaMaas = (tur) => { const t = C.isletmeler[tur]; return (SM.refCiro(t) * t.per) / (t.slot * t.ekip) * SM.P(); };
  SM.isletmeVar = (tur) => SM.S.isletme.some((b) => b.tur === tur && b.durum === 'acik');
  SM.hol = (k) => (SM.S.holding ? SM.S.holding.birim[k] || 0 : 0);
  SM.isletmeBul = (id) => SM.S.isletme.find((b) => b.id === id);

  SM.calisanVerim = (b, c) => {
    const t = T(b), bec = 1 + ((c.beceri - 45) / 100) * (t.beceri || 1);
    return U.clamp(bec * (0.6 + c.motiv / 175) * (1 + Math.min(0.15, (c.gun / 500) * 0.15)) * (SM.S.egitim.liderlik ? 1.04 : 1), 0.2, 2);
  };
  SM.kuruculukMaliyet = (tur) => Math.round(C.isletmeler[tur].maliyet * SM.P() * (SM.hedef().kurulus || 1) * (tur !== 'insaat' && SM.isletmeVar('insaat') ? 0.96 : 1));
  SM.isletmeAcik = (tur) => SM.S.asama >= C.isletmeler[tur].asama;
  SM.kapasiteSinir = () => [0, 0, 0, 2, 3, 6, 10, 16, 24, 30][SM.S.asama] || 0;

  SM.yeniIsletme = (tur, ad, ucret) => {
    const S = SM.S; return { id: U.id(), tur, ad: (ad || U.sec(C.isletmeler[tur].isim)).slice(0, 22), sehir: S.oyuncu.sehir, seviye: 0, sube: 1, itibar: U.clamp(42 + Math.sqrt(S.prestij) * 0.5, 42, 62), yonetim: 70, bakim: 100, fiyat: 'normal', reklam: 0, bakimP: 1, cal: [], yonetici: null, hist: [], son: null, durum: 'acik', acilis: S.gun, yatirim: ucret / SM.P(), toplam: 0 };
  };
  SM.isletmeKur = (tur, ad) => {
    const S = SM.S, t = C.isletmeler[tur]; if (!t) return U.hata('Bilinmeyen işletme.'); if (!SM.isletmeAcik(tur)) return U.hata('“' + C.asamalar[t.asama].ad + '” aşamasında açılır.');
    if (S.isletme.length >= SM.kapasiteSinir()) return U.hata('Bu aşamada en fazla ' + SM.kapasiteSinir() + ' işletme yönetebilirsin. Şube açarak büyüyebilirsin.');
    const f = SM.kuruculukMaliyet(tur); if (!SM.ode(f, 'isletmeYatirim')) return SM.yetersiz(f);
    const b = SM.yeniIsletme(tur, ad, f); S.isletme.push(b);
    b.cal.push(SM.calisanUret(tur, 40, 50)); SM.arttir('isletmeKur'); S.bayrak['isl_' + tur] = 1; SM.haber(b.ad + ' açıldı!', 'poz', t.ikon);
    return U.tamam(b.ad + ' kapılarını açtı!', { kutla: true, id: b.id, para: -f });
  };

  /* Bir günün kalem kalem hesabı. rast=false: tahmin (gürültüsüz) */
  SM.isletmeHesap = (b, rast) => {
    const S = SM.S, t = T(b), sv = C.seviyeler[b.seviye], sh = C.sehirler[b.sehir], P = SM.P(), fp = C.fiyatPolitikasi[b.fiyat], rk = C.reklamlar[b.reklam], bk = C.bakimlar[b.bakimP];
    const sube = Math.pow(b.sube, 0.93), kriz = t.kriz === undefined ? 1 : t.kriz;
    const verimler = b.cal.map((c) => SM.calisanVerim(b, c)), top = verimler.reduce((a, x) => a + x, 0);
    const personel = Math.min(1.5, (top || 0.35) / t.slot), ortBec = b.cal.length ? U.ort(b.cal.map((c) => c.beceri)) : 30;
    const yon = U.clamp(0.75 + 0.25 * (b.yonetim / 60) * 1, 0.75, 1.17), yonE = 1 + (yon - 1) * (t.yonetim || 1);
    const itb = 1 + ((b.itibar - 50) / 100) * 0.6 * (t.itibar || 1);
    const sezon = t.sezon ? 1 + 0.25 * Math.sin((((S.gun - 1) % 360) / 360) * 2 * Math.PI - Math.PI / 2) : 1;
    const rek = S.rekabet[b.tur] || 0, eko = 1 + (S.eko.talep - 1) * kriz, isinma = Math.min(1, 0.6 + (S.gun - b.acilis) * 0.04);
    const fpT = b.fiyat === 'yuksek' && b.itibar >= fp.esik ? 0.9 : fp.talep;
    let talep = t.mus * sube * sv.mus * sh.talep * (sh.bonus[b.tur] || 1) * eko * itb * (1 + rk.etki * (t.reklam || 1)) * fpT * (1 - rek) * sezon * isinma * (1 + 0.025 * SM.hol('marka')) * SM.sok('isletme', b.tur) * SM.sok('isletmeId', b.id) * SM.sok('talep', '*');
    if (t.konut) talep *= U.clamp(1 + (S.eko.konut - 1) * 0.5, 0.75, 1.3);
    if (rast) talep *= Math.max(0.5, 1 + U.normal() * 0.09 * (t.dalga || 1));
    const kap = t.mus * 1.3 * sube * sv.mus * personel * yonE * (1 + 0.02 * SM.hol('merkez'));
    const mus = Math.min(talep, kap), ref = SM.refCiro(t), taban = (ref / t.mus) * sv.sepet * P;
    let sepet = taban * fp.sepet * (1 + ((ortBec - 45) / 100) * ((t.beceri || 1) - 1)) * (1 + 0.025 * SM.hol('arge'));
    if (t.urun) sepet *= 1 + (SM.kategoriEndeks(t.urun) - 1) * 0.5;
    const ciro = mus * sepet, tas = SM.isletmeVar('fabrika') && ['market', 'telefoncu', 'bufe', 'insaat'].includes(b.tur) ? 0.96 : 1, mba = S.egitim.mba ? 0.98 : 1, olcek = ref * b.sube * P;
    const g = {
      mal: mus * taban * t.mal * (fp.mal || 1) * (1 - 0.015 * SM.hol('satinalma')) * tas * mba,
      kira: olcek * t.kira * sh.konut ** 0.5 * (1 + 0.16 * b.seviye) * mba,
      personel: b.cal.reduce((a, c) => a + c.maas, 0) * t.ekip * b.sube * Math.pow(sv.mus, 0.72),
      bakim: olcek * t.bakim * Math.pow(sv.mus, 0.8) * bk.oran * (b.bakim < 40 ? 1.4 : 1) * mba,
      reklam: olcek * rk.oran * sv.mus,
    };
    const gider = g.mal + g.kira + g.personel + g.bakim + g.reklam, brut = ciro - gider, vergi = brut > 0 ? brut * Math.max(0.08, C.ayar.kurumlarVergisi - 0.006 * SM.hol('hukuk')) : 0;
    return { ciro, ...g, vergi, gider: gider + vergi, net: brut - vergi, mus, talep, kap, kadro: personel, yon: yonE, doluluk: talep > 0 ? Math.min(1, mus / talep) : 1 };
  };
  SM.kategoriEndeks = (k) => U.ort(Object.keys(C.urunler).filter((i) => C.urunler[i].k === k).map((i) => SM.S.pazar[i].f));
  SM.isletmeOrt = (b) => (b.durum !== 'acik' ? 0 : b.hist.length >= 3 ? U.ort(b.hist.slice(-10)) : SM.isletmeHesap(b).net);
  SM.isletmeGunluk = () => SM.S.isletme.reduce((a, b) => a + SM.isletmeOrt(b), 0);
  SM.isletmeDegeri = (b) => { const y = b.yatirim * SM.P(), k = U.ort(b.hist.slice(-20)) * 52 * (0.7 + b.itibar / 170); return Math.round(U.clamp(b.hist.length >= 10 ? k : y * 0.85, y * 0.4, y * 2.2)); };

  SM.isletmeSat = (id) => {
    const S = SM.S, b = SM.isletmeBul(id); if (!b) return U.hata('İşletme bulunamadı.'); const d = Math.round(SM.isletmeDegeri(b) * 0.95);
    SM.gelir(d, 'isletmeSatis'); S.isletme = S.isletme.filter((x) => x !== b); SM.arttir('isletmeSat'); const kar = d - b.yatirim * SM.P(); if (kar > 0) SM.arttir('karliDevir'); SM.haber(b.ad + ' ' + U.tl(d) + ' karşılığında devredildi.', 'poz', 'handshake'); return U.tamam(b.ad + ' satıldı.', { para: d });
  };
  SM.subeMaliyet = (b) => Math.round(T(b).maliyet * 0.8 * SM.P() * (1 + 0.35 * b.seviye) * (SM.hedef().kurulus || 1) * (1 + b.sube * 0.015));
  SM.subeAc = (id) => {
    const b = SM.isletmeBul(id); if (!b) return U.hata('İşletme bulunamadı.'); if (SM.S.asama < 4) return U.hata('Şube açma “İşletme sahibi” aşamasında açılır.'); const m = C.seviyeler[b.seviye].sube; if (b.sube >= m) return U.hata('Bu seviyede en fazla ' + m + ' şube. Önce seviye yükselt.');
    const f = SM.subeMaliyet(b); if (!SM.ode(f, 'isletmeYatirim')) return SM.yetersiz(f); b.sube++; b.yatirim += f / SM.P(); b.yonetim = Math.max(30, b.yonetim - 8); SM.arttir('sube'); return U.tamam(b.ad + ' ' + b.sube + '. şubesini açtı.', { kutla: b.sube % 5 === 0 });
  };
  SM.subeKapat = (id) => { const b = SM.isletmeBul(id); if (!b || b.sube < 2) return U.hata('Kapatılacak şube yok.'); const g = Math.round(SM.isletmeDegeri(b) / b.sube * 0.7); b.yatirim *= (b.sube - 1) / b.sube; b.sube--; SM.gelir(g, 'isletmeSatis'); return U.tamam('Bir şube kapatıldı.', { para: g }); };
  SM.seviyeMaliyet = (b) => { const s = C.seviyeler[b.seviye + 1]; return s ? Math.round(T(b).maliyet * s.maliyet * Math.pow(b.sube, 0.92) * SM.P()) : 0; };
  SM.seviyeYukselt = (id) => {
    const b = SM.isletmeBul(id); if (!b) return U.hata('İşletme bulunamadı.'); const s = C.seviyeler[b.seviye + 1]; if (!s) return U.hata('En üst seviyede.');
    const es = 45 + b.seviye * 8; if (b.itibar < es) return U.hata('İtibar en az ' + es + ' olmalı (şu an ' + Math.floor(b.itibar) + ').');
    const f = SM.seviyeMaliyet(b); if (!SM.ode(f, 'isletmeYatirim')) return SM.yetersiz(f); b.seviye++; b.yatirim += f / SM.P(); b.bakim = Math.min(100, b.bakim + 20); SM.arttir('seviye'); return U.tamam(b.ad + ' artık “' + s.ad + '” seviyesinde!', { kutla: true });
  };
  SM.denetle = (id) => {
    const S = SM.S, b = SM.isletmeBul(id); if (!b) return U.hata('İşletme bulunamadı.'); if (S.saat < 2) return U.hata('Denetim 2 saat sürer.'); if (S.iht.enerji < 6) return U.hata('Çok yorgunsun.');
    S.saat -= 2; S.iht.enerji -= 6; b.yonetim = Math.min(100, b.yonetim + 22 + S.beceri.yonetim * 0.2); b.cal.forEach((c) => (c.motiv = Math.min(100, c.motiv + 4 * (SM.profil().sosyal || 1)))); SM.beceriEkle({ yonetim: 0.5 }); SM.arttir('denetim'); return U.tamam(b.ad + ' denetlendi. Yönetim: ' + Math.floor(b.yonetim));
  };
  SM.isletmeAyar = (id, k, v) => { const b = SM.isletmeBul(id); if (!b) return U.hata('İşletme bulunamadı.'); if (k === 'fiyat' && C.fiyatPolitikasi[v]) b.fiyat = v; else if (k === 'reklam' && C.reklamlar[v]) b.reklam = +v; else if (k === 'bakimP' && C.bakimlar[v]) b.bakimP = +v; else if (k === 'durum') b.durum = v === 'acik' ? 'acik' : 'kapali'; else return U.hata('Geçersiz ayar.'); return U.tamam('Kaydedildi.'); };

  /* ---------- Çalışanlar ---------- */
  SM.calisanUret = (tur, a = 22, z = 70) => {
    const bec = Math.round(U.ara(a, z)), n = C.calisanAdlari; return { id: U.id(), ad: U.sec(n.on) + ' ' + U.sec(n.soy), beceri: bec, yon: Math.round(U.ara(10, 80)), motiv: Math.round(U.ara(62, 82)), sadakat: Math.round(U.ara(40, 75)), gun: U.tam(0, 240), maas: Math.round(SM.piyasaMaas(tur) * (0.62 + bec / 118) * U.ara(0.93, 1.08)) };
  };
  SM.adilMaas = (b, c) => SM.piyasaMaas(b.tur) * (0.62 + c.beceri / 118);
  SM.adayYenile = () => { SM.S.aday = Array.from({ length: 5 }, () => ({ id: U.id(), b: Math.round(U.ara(20, 45 + Math.min(40, SM.S.asama * 5 + SM.S.prestij / 60))), o: U.ara(0.92, 1.1), y: Math.round(U.ara(10, 85)), ad: U.sec(C.calisanAdlari.on) + ' ' + U.sec(C.calisanAdlari.soy) })); SM.S.adayGun = SM.S.gun; };
  SM.adayMaas = (a, tur) => Math.round(SM.piyasaMaas(tur) * (0.62 + a.b / 118) * a.o);
  SM.iseAl = (bid, aid) => {
    const S = SM.S, b = SM.isletmeBul(bid), a = S.aday.find((x) => x.id === aid); if (!b || !a) return U.hata('Aday bulunamadı.'); if (b.cal.length >= T(b).slot) return U.hata('Kadro dolu.');
    b.cal.push({ id: a.id, ad: a.ad, beceri: a.b, yon: a.y, motiv: 76, sadakat: 55, gun: 0, maas: SM.adayMaas(a, b.tur) }); S.aday = S.aday.filter((x) => x !== a); SM.arttir('iseAlim'); return U.tamam(a.ad + ' ekibe katıldı.');
  };
  const bul = (bid, cid) => { const b = SM.isletmeBul(bid); return [b, b && b.cal.find((c) => c.id === cid)]; };
  SM.tazminat = (b, c) => Math.round(c.maas * T(b).ekip * b.sube * Math.min(15, 3 + c.gun / 60));
  SM.istenCikar = (bid, cid) => { const [b, c] = bul(bid, cid); if (!c) return U.hata('Çalışan bulunamadı.'); const t = SM.tazminat(b, c); if (!SM.ode(t, 'personel')) return SM.yetersiz(t); b.cal = b.cal.filter((x) => x !== c); if (b.yonetici === cid) b.yonetici = null; b.cal.forEach((x) => (x.motiv = Math.max(0, x.motiv - 6))); SM.arttir('cikarma'); return U.tamam(c.ad + ' ile yollar ayrıldı. Tazminat: ' + U.tl(t)); };
  SM.zamYap = (bid, cid) => { const [b, c] = bul(bid, cid); if (!c) return U.hata('Çalışan bulunamadı.'); c.maas = Math.round(c.maas * 1.1); c.motiv = Math.min(100, c.motiv + 14); c.sadakat = Math.min(100, c.sadakat + 9 * (SM.profil().sosyal || 1)); SM.arttir('zam'); return U.tamam(c.ad + ' zamdan memnun.'); };
  SM.egitimUcret = (b, c) => Math.round(c.maas * T(b).ekip * 9 * (1 + c.beceri / 60) * Math.sqrt(b.sube));
  SM.calisanEgit = (bid, cid) => { const [b, c] = bul(bid, cid); if (!c) return U.hata('Çalışan bulunamadı.'); if (c.beceri >= 98) return U.hata('En üst beceride.'); if (c.egt === SM.S.gun) return U.hata('Bugün zaten eğitim aldı.'); const f = SM.egitimUcret(b, c); if (!SM.ode(f, 'personel')) return SM.yetersiz(f); c.egt = SM.S.gun; c.beceri = Math.min(100, Math.round(c.beceri + U.ara(4, 8) * (1.15 - c.beceri / 115) + 1)); c.yon = Math.min(100, c.yon + 4); c.motiv = Math.min(100, c.motiv + 6); SM.arttir('calisanEgitim'); return U.tamam(c.ad + ' eğitildi. Beceri: ' + c.beceri); };
  SM.yoneticiAta = (bid, cid) => { const [b, c] = bul(bid, cid); if (!c) return U.hata('Çalışan bulunamadı.'); if (b.yonetici === cid) { b.yonetici = null; return U.tamam('Yöneticilik görevi alındı.'); } b.yonetici = cid; c.maas = Math.max(c.maas, Math.round(SM.adilMaas(b, c) * 1.25)); c.motiv = Math.min(100, c.motiv + 10); SM.arttir('yonetici'); return U.tamam(c.ad + ' yönetici oldu. İşletme artık kendi kendini daha iyi yönetir.'); };

  SM.isletmeGunu = () => {
    const S = SM.S; let topN = 0;
    if (S.gun - S.adayGun >= 3) SM.adayYenile();
    for (const b of S.isletme.slice()) {
      const t = T(b); if (b.durum !== 'acik') { b.hist.push(0); if (b.hist.length > 60) b.hist.shift(); b.itibar = Math.max(15, b.itibar - 0.25); continue; }
      const h = SM.isletmeHesap(b, true); b.son = {}; for (const k in h) b.son[k] = Math.round(h[k] * 100) / 100;
      SM.gelir(h.ciro, 'isletme'); const ek = SM.zorunlu(h.gider - h.vergi, 'isletmeGider') + SM.zorunlu(h.vergi, 'vergi');
      b.hist.push(Math.round(h.net)); if (b.hist.length > 60) b.hist.shift(); b.toplam += Math.round(h.net); topN += h.net;
      const y = b.cal.find((c) => c.id === b.yonetici);
      if (y) { const hd = 48 + y.yon * 0.35 + y.beceri * 0.2 + 2 * SM.hol('merkez'); b.yonetim += (Math.min(100, hd) - b.yonetim) * 0.12; } else b.yonetim = Math.max(20, b.yonetim - 2.6 * (t.yonetim || 1));
      b.bakim = U.clamp(b.bakim + C.bakimlar[b.bakimP].hiz * (b.bakimP === 0 ? t.bakimKritik || 1 : 1), 0, 100);
      let hd = 22 + Math.min(1.25, h.kadro) * 20 + b.yonetim * 0.22 + b.bakim * 0.16 * (t.bakimKritik ? 1.1 : 1) + C.fiyatPolitikasi[b.fiyat].itibar + Math.min(6, Math.sqrt(S.prestij) / 6) + b.seviye * 2 + (b.cal.length ? (U.ort(b.cal.map((c) => c.beceri)) - 45) * 0.15 : -8);
      if (h.doluluk < 0.85) hd -= 8; const hiz = hd > b.itibar ? 0.035 * (SM.profil().sosyal || 1) : 0.04 * (1 - (t.sadik || 0)); b.itibar = U.clamp(b.itibar + (hd - b.itibar) * hiz, 0, 100);
      for (const c of b.cal.slice()) {
        c.gun++; const adil = c.maas / SM.adilMaas(b, c), md = U.clamp(30 + adil * 38 + b.yonetim * 0.1 - (h.doluluk < 0.85 ? 8 : 0), 5, 96); c.motiv += (md - c.motiv) * 0.05; c.sadakat = U.clamp(c.sadakat + (c.motiv - 58) * 0.012, 0, 100);
        if (U.sans(0.02)) c.beceri = Math.min(100, c.beceri + 1);
        /* Yönetici ekibi güncel tutar: maaşı piyasaya yaklaştırır, ayrılanın yerini doldurur */
        if (y && adil < 0.93) c.maas = Math.round(SM.adilMaas(b, c) * 0.98);
        if (c.sadakat < 22 && U.sans(0.025)) { b.cal = b.cal.filter((x) => x !== c); if (b.yonetici === c.id) b.yonetici = null; SM.haber(c.ad + ', ' + b.ad + ' işletmesinden istifa etti.', 'neg', 'user-minus'); SM.arttir('ayrilan'); }
      }
      if (y && b.cal.length < t.slot && U.sans(0.4)) { b.cal.push(SM.calisanUret(b.tur, 34, 34 + y.yon * 0.45)); }
      if (ek > 0) { b.durum = 'kapali'; SM.haber(b.ad + ' giderleri karşılanamadığı için geçici olarak kapandı. İstediğinde yeniden açabilirsin.', 'neg', 'circle-alert'); }
    }
    for (const i of S.istirak) { const ev = { buyume: 0.0011, zirve: 0.0006, durgunluk: -0.0018, toparlanma: 0.0009 }[S.eko.evre]; i.deger = Math.max(1, i.deger * (1 + ev + U.normal() * 0.004)); i.gun = Math.round(i.deger * 0.0016 * S.eko.talep); SM.gelir(i.gun, 'istirak'); topN += i.gun; }
    S.isletmeNet = Math.round(topN); SM.rekor('isletmeGun', S.isletmeNet);
  };

  /* ---------- Holding ---------- */
  SM.holdingKur = (ad) => { const S = SM.S; if (S.holding) return U.hata('Holdingin zaten var.'); if (S.asama < 7) return U.hata('“Holding sahibi” aşamasında açılır.'); const f = C.holding.kurulus * SM.P(); if (!SM.ode(f, 'holding')) return SM.yetersiz(f); S.holding = { ad: (ad || S.oyuncu.ad + ' Holding').slice(0, 24), birim: {}, deger: f }; SM.arttir('holding'); SM.haber(S.holding.ad + ' kuruldu.', 'poz', 'building-2'); return U.tamam(S.holding.ad + ' kuruldu!', { kutla: true }); };
  SM.holdingMaliyet = (k) => Math.round(C.holding.temel * Math.pow(C.holding.carpan, SM.hol(k)) * SM.P());
  SM.holdingGelistir = (k) => { const S = SM.S; if (!S.holding || !C.holding.birimler[k]) return U.hata('Önce holding kur.'); if (SM.hol(k) >= C.holding.birimler[k].azami) return U.hata('En üst seviyede.'); const f = SM.holdingMaliyet(k); if (!SM.ode(f, 'holding')) return SM.yetersiz(f); S.holding.birim[k] = SM.hol(k) + 1; S.holding.deger += f; SM.arttir('holdingGelisim'); return U.tamam(C.holding.birimler[k].ad + ' seviye ' + S.holding.birim[k]); };
  SM.istirakSat = (id) => { const S = SM.S, i = S.istirak.find((x) => x.id === id); if (!i) return U.hata('Bulunamadı.'); const d = Math.round(i.deger * 0.95); SM.gelir(d, 'isletmeSatis'); S.istirak = S.istirak.filter((x) => x !== i); return U.tamam(i.ad + ' satıldı.', { para: d }); };
})(globalThis.SM);
/* ==== engine/yatirim.js ==== */
/* Borsa, fonlar, değerli metaller ve gayrimenkul */
(function (SM) {
  const { C, U } = SM;
  SM.motorlar.push({ kur(S) {
    for (const k in C.hisseler) { const h = C.hisseler[k]; let f = h.fiyat * 0.9; const g = []; for (let i = 0; i < 60; i++) { f *= 1 + U.normal() * h.oyn * 0.8 + 0.0018; g.push(+f.toPrecision(5)); } S.hisse[k] = { f: g[59], a: h.fiyat * U.ara(0.95, 1.1), h: g, t: 0 }; }
    SM.ilanYenile();
  } });
  SM.hisseAcik = (k) => SM.S.asama >= (C.hisseler[k].asama || 2);
  SM.portfoyDegeri = () => Object.entries(SM.S.portfoy).reduce((a, [k, p]) => a + p.n * SM.S.hisse[k].f, 0);
  SM.borsaKom = () => (SM.profil().analiz ? 0 : C.ayar.borsaKomisyonu);
  SM.hisseTeklif = (k, n, yon) => { const h = C.hisseler[k], f = SM.S.hisse[k].f, e = Math.min(0.9, (f * n) / (h.hacim * SM.P()) * 0.08), ort = yon > 0 ? f * (1 + e / 2) : f * (1 - e / 2), br = ort * n, kom = br * SM.borsaKom(); return { ort, kom: Math.round(kom), etki: e, toplam: yon > 0 ? Math.ceil(br + kom) : Math.floor(br - kom) }; };
  SM.hisseAzami = (k) => { let a = 0, b = Math.floor(SM.harcanabilir() / SM.S.hisse[k].f); while (a < b) { const m = Math.ceil((a + b) / 2); if (SM.hisseTeklif(k, m, 1).toplam <= SM.harcanabilir()) a = m; else b = m - 1; } return a; };
  const kayit = (k, y, n, t, kar) => { const S = SM.S; S.islem.unshift({ g: S.gun, k, y, n, t, kar }); if (S.islem.length > 60) S.islem.length = 60; };
  SM.hisseAl = (k, n) => {
    const S = SM.S; n = Math.floor(n); if (!C.hisseler[k] || !(n > 0)) return U.hata('Adet seç.'); if (!SM.hisseAcik(k)) return U.hata('Bu araç henüz açılmadı.');
    const t = SM.hisseTeklif(k, n, 1); if (!SM.ode(t.toplam, 'borsaAlis')) return SM.yetersiz(t.toplam);
    const p = S.portfoy[k] || (S.portfoy[k] = { n: 0, mal: 0 }); p.n += n; p.mal += t.toplam; S.hisse[k].f *= 1 + t.etki; kayit(k, 'al', n, t.toplam); SM.arttir('hisseAl'); return U.tamam(U.sayi(n) + ' ' + k + ' alındı.', { para: -t.toplam });
  };
  SM.hisseSat = (k, n) => {
    const S = SM.S, p = S.portfoy[k]; n = Math.floor(n); if (!p || !(n > 0) || n > p.n) return U.hata('Bu kadar payın yok.');
    const t = SM.hisseTeklif(k, n, -1), mal = Math.round((p.mal * n) / p.n), kar = t.toplam - mal; SM.gelir(t.toplam, 'borsaSatis'); p.n -= n; p.mal -= mal; if (p.n <= 0) delete S.portfoy[k];
    S.hisse[k].f *= 1 - t.etki; S.gerceklesen += kar; kayit(k, 'sat', n, t.toplam, kar); SM.arttir('hisseSat'); if (kar > 0) { SM.arttir('karliHisse'); SM.arttir('borsaKar', kar); } SM.rekor('borsa', kar); SM.beceriEkle({ finans: 0.2 }); return U.tamam((kar >= 0 ? 'Kâr: ' : 'Zarar: ') + U.tl(Math.abs(kar)), { para: t.toplam, kar });
  };
  SM.adilAralik = (k) => (SM.profil().analiz || SM.S.egitim.yatirimkurs) && !C.hisseler[k].sepet ? [SM.S.hisse[k].a * 0.9, SM.S.hisse[k].a * 1.1] : null;
  SM.borsaGunu = () => {
    const S = SM.S, ev = C.evreler[S.eko.evre], m = ev.hisse * SM.sok('piyasa', '*') + U.normal() * 0.0085, sek = {}, get = {}; S.eko.piyasa = m;
    for (const s in C.sektorler) sek[s] = U.normal() * 0.006 + (SM.sok('sektor', s) - 1) * 0.05;
    for (const k in C.hisseler) {
      const h = C.hisseler[k], x = S.hisse[k]; if (h.sepet) continue;
      x.a *= 1 + ev.hisse * 0.45 * h.beta + 0.00035 + U.normal() * h.oyn * 0.22; if (h.s === 'emtia') x.a *= 1 + 0.0005;
      const r = U.clamp(m * h.beta + sek[h.s] + U.normal() * h.oyn * 0.8 + Math.log(x.a / x.f) * 0.022, -0.22, 0.22); get[k] = r; x.f = Math.max(0.01, x.f * (1 + r));
    }
    const ort = (f) => U.ort(Object.keys(get).filter(f).map((k) => get[k])), his = ort((k) => C.hisseler[k].s !== 'emtia'), tek = ort((k) => C.hisseler[k].s === 'teknoloji');
    for (const k in C.hisseler) { const h = C.hisseler[k], x = S.hisse[k]; if (h.sepet) { const r = (h.sepet === 'hisse' ? his : h.sepet === 'teknoloji' ? tek : his * 0.35 + (get.ALTN || 0) * 0.3 + 0.0003) - 0.00003; x.f = Math.max(0.01, x.f * (1 + r)); } x.f = +x.f.toPrecision(7); x.h.push(+x.f.toPrecision(5)); if (x.h.length > C.ayar.grafikGun) x.h.shift(); }
    if (S.gun % 30 === 0) { let t = 0; for (const k in S.portfoy) { const h = C.hisseler[k]; if (h.tem) t += S.portfoy[k].n * S.hisse[k].f * h.tem / 4 * (SM.hedef().temettu || 1) * (S.eko.evre === 'durgunluk' ? 0.6 : 1); } t = SM.gelir(t, 'temettu'); if (t) { S.temettu += t; SM.arttir('temettu'); SM.haber('Temettü ödemesi: ' + U.tl(t), 'poz', 'hand-coins'); } }
  };

  /* ---------- Gayrimenkul ---------- */
  const M = (m) => C.mulkler[m.tur];
  SM.mulkDegeri = (m) => M(m).fiyat * SM.P() * SM.konutCarpan(m.sehir) * m.dg * (0.75 + m.kon / 400) * (1 + 0.12 * m.yen);
  SM.kiraPol = { dusuk: { ad: 'Uygun', c: 0.88, b: 0.5 }, normal: { ad: 'Piyasa', c: 1, b: 1 }, yuksek: { ad: 'Yüksek', c: 1.14, b: 2.1 } };
  SM.mulkKira = (m) => Math.round(M(m).fiyat * M(m).kira * SM.P() * Math.sqrt(SM.konutCarpan(m.sehir)) * Math.sqrt(C.sehirler[m.sehir].konut) * m.dg * (0.7 + m.kon * 0.003) * (1 + 0.12 * m.yen) * SM.kiraPol[m.pol].c * (SM.hedef().kira || 1));
  SM.mulkBakim = (m) => Math.round(M(m).fiyat * M(m).bakim * SM.P() * m.dg * 1.8);
  SM.mulkAcik = (t) => SM.S.asama >= C.mulkler[t].asama;
  SM.kiraGunluk = () => SM.S.mulk.reduce((a, m) => a + (m.mod === 'kira' && m.kiraci ? SM.mulkKira(m) : 0) - SM.mulkBakim(m) - SM.mulkDegeri(m) * C.ayar.emlakVergisiAylik / 30, 0);
  SM.ilanYenile = () => { const S = SM.S; S.ilan = []; for (const t in C.mulkler) if (SM.mulkAcik(t)) for (let i = 0; i < (C.mulkler[t].fiyat < 5e7 ? 2 : 1); i++) S.ilan.push({ id: U.id(), tur: t, semt: U.sec(C.semtler), sehir: S.oyuncu.sehir, dg: +U.ara(0.85, 1.2).toFixed(2), kon: U.tam(45, 100), ind: +U.ara(-0.1, 0.1).toFixed(3) }); S.ilanGun = S.gun; };
  SM.ilanFiyat = (i) => Math.round(SM.mulkDegeri({ ...i, yen: 0 }) * (1 + i.ind) * (1 + C.ayar.emlakKomisyonu));
  SM.mulkAl = (id) => {
    const S = SM.S, i = S.ilan.find((x) => x.id === id); if (!i) return U.hata('İlan kaldırılmış.'); if (S.mulk.length >= 60) return U.hata('En fazla 60 mülk yönetebilirsin.'); const f = SM.ilanFiyat(i); if (!SM.ode(f, 'emlakAlis')) return SM.yetersiz(f);
    S.mulk.push({ id: i.id, tur: i.tur, semt: i.semt, sehir: i.sehir, dg: i.dg, kon: i.kon, yen: 0, mod: 'kira', kiraci: false, pol: 'normal', alis: f, gun: S.gun, tad: 0 }); S.ilan = S.ilan.filter((x) => x !== i); SM.arttir('mulkAl'); S.bayrak['mulk_' + i.tur] = 1; SM.haber(i.semt + ' ' + C.mulkler[i.tur].ad + ' artık senin.', 'poz', 'key-round'); return U.tamam('Tapu senin! Kiracı aranıyor.', { kutla: true, para: -f });
  };
  const mb = (id) => SM.S.mulk.find((m) => m.id === id); SM.mulkBul = mb;
  SM.mulkSat = (id) => { const S = SM.S, m = mb(id); if (!m) return U.hata('Mülk bulunamadı.'); const d = Math.round(SM.mulkDegeri(m) * (1 - C.ayar.emlakKomisyonu)); if (m.mod === 'oturum') S.ev = 'oda'; SM.gelir(d, 'emlakSatis'); S.mulk = S.mulk.filter((x) => x !== m); SM.arttir('mulkSat'); if (d > m.alis) SM.arttir('karliMulk'); SM.rekor('emlak', d - m.alis); return U.tamam('Satıldı. ' + (d >= m.alis ? 'Kâr: ' : 'Zarar: ') + U.tl(Math.abs(d - m.alis)), { para: d }); };
  SM.tadilatUcret = (m) => Math.round(SM.mulkDegeri(m) * (0.07 + (100 - m.kon) / 900) * (SM.isletmeVar('insaat') ? 0.7 : 1));
  SM.mulkYenile = (id) => { const m = mb(id); if (!m) return U.hata('Mülk bulunamadı.'); if (m.yen >= 3 && m.kon > 85) return U.hata('Mülk zaten kusursuz durumda.'); if (m.tad > 0) return U.hata('Tadilat sürüyor.'); const f = SM.tadilatUcret(m); if (!SM.ode(f, 'emlakBakim')) return SM.yetersiz(f); m.tad = 5; m.kiraci = false; SM.arttir('tadilat'); return U.tamam('Tadilat başladı, 5 gün sürecek.', { para: -f }); };
  SM.mulkMod = (id, v) => {
    const S = SM.S, m = mb(id); if (!m) return U.hata('Mülk bulunamadı.');
    if (v === 'oturum') { if (!M(m).konut) return U.hata('Bu mülkte oturulamaz.'); S.mulk.forEach((x) => { if (x.mod === 'oturum') x.mod = 'kira'; }); m.mod = 'oturum'; m.kiraci = false; S.ev = 'mulk'; SM.arttir('tasinma'); return U.tamam('Kendi evine taşındın.', { kutla: true }); }
    if (m.mod === 'oturum') S.ev = 'oda'; m.mod = v === 'kira' ? 'kira' : 'bos'; if (v !== 'kira') m.kiraci = false; return U.tamam('Güncellendi.');
  };
  SM.mulkPol = (id, p) => { const m = mb(id); if (!m || !SM.kiraPol[p]) return U.hata('Geçersiz.'); m.pol = p; return U.tamam('Kira politikası: ' + SM.kiraPol[p].ad); };
  SM.emlakGunu = () => {
    const S = SM.S; let net = 0; if (S.gun - S.ilanGun >= 7) SM.ilanYenile();
    for (const m of S.mulk) {
      const t = M(m), p = SM.kiraPol[m.pol];
      if (m.tad > 0) { if (--m.tad === 0) { m.kon = 100; if (m.yen < 3) m.yen++; SM.haber(m.semt + ' ' + t.ad + ' tadilatı bitti, değeri arttı.', 'poz', 'paint-roller'); } }
      else if (m.mod === 'kira') {
        if (m.kiraci) { const k = SM.mulkKira(m); SM.gelir(k, 'kira'); net += k; if (U.sans(t.bos / 11 * p.b / S.eko.talep)) m.kiraci = false; }
        else if (U.sans(0.22 / p.b * S.eko.talep * (0.5 + m.kon / 200))) m.kiraci = true;
      }
      m.kon = Math.max(20, m.kon - (m.kiraci ? 0.035 : 0.02)); const b = SM.mulkBakim(m); SM.zorunlu(b, 'emlakBakim'); net -= b;
      if (S.gun % 30 === 0) SM.zorunlu(SM.mulkDegeri(m) * C.ayar.emlakVergisiAylik, 'vergi');
    }
    SM.rekor('kiraGun', net);
  };
})(globalThis.SM);
/* ==== engine/banka.js ==== */
/* Banka: hesap, mevduat, kredi, kredi notu, toparlanma */
(function (SM) {
  const { C, U } = SM;
  SM.yatir = (t) => { const S = SM.S; t = Math.floor(t); if (!(t > 0)) return U.hata('Tutar gir.'); if (t > S.nakit) return U.hata('Nakit yetersiz.'); S.nakit -= t; S.banka += t; SM.arttir('yatirma'); return U.tamam(U.tl(t) + ' hesaba yatırıldı.'); };
  SM.cek = (t) => { const S = SM.S; t = Math.floor(t); if (!(t > 0)) return U.hata('Tutar gir.'); if (t > S.banka) return U.hata('Hesapta bu kadar yok.'); S.banka -= t; S.nakit += t; return U.tamam(U.tl(t) + ' çekildi.'); };
  SM.mevduatFaiz = (gun) => C.evreler[SM.S.eko.evre].faiz * C.mevduatlar.find((m) => m.gun === gun).carpan * (SM.hedef().temettu || 1);
  SM.mevduatAc = (t, gun) => { const S = SM.S; t = Math.floor(t); if (S.asama < 1) return U.hata('“Çalışan” aşamasında açılır.'); if (!C.mevduatlar.some((m) => m.gun === gun)) return U.hata('Vade seç.'); if (!(t >= 100)) return U.hata('En az 100 TL gerekli.'); if (S.mevduat.length >= 12) return U.hata('En fazla 12 vadeli hesap açılabilir.'); const f = SM.mevduatFaiz(gun); if (!SM.ode(t, 'mevduat')) return SM.yetersiz(t); S.mevduat.push({ id: U.id(), ana: t, faiz: f, gun, bas: S.gun, son: S.gun + gun }); SM.arttir('mevduat'); return U.tamam('Vadeli hesap açıldı.', { para: -t }); };
  SM.mevduatKazanc = (m) => Math.round((m.ana * m.faiz * m.gun) / 360);
  SM.mevduatBoz = (id) => { const S = SM.S, m = S.mevduat.find((x) => x.id === id); if (!m) return U.hata('Bulunamadı.'); S.mevduat = S.mevduat.filter((x) => x !== m); SM.gelir(m.ana, 'mevduatDonus'); return U.tamam('Vade bozuldu, anapara iade edildi. Faiz ödenmedi.', { para: m.ana }); };

  SM.notAd = (n) => (n >= 1600 ? 'Çok iyi' : n >= 1300 ? 'İyi' : n >= 900 ? 'Orta' : n >= 600 ? 'Zayıf' : 'Riskli');
  SM.gelirOrt = () => { const d = SM.S.defter.slice(-14); if (!d.length) return 0; return d.reduce((a, x) => a + ['maas', 'bahsis', 'gundelik', 'kira', 'temettu', 'istirak', 'faiz'].reduce((p, k) => p + (x.g[k] || 0), 0) + Math.max(0, (x.g.isletme || 0) - (x.c.isletmeGider || 0)), 0) / d.length; };
  SM.krediLimit = (tur) => {
    const S = SM.S, nf = U.clamp((S.not - 350) / 900, 0, 1.6), b = SM.bilanco(), borc = b.borc;
    if (tur === 'ihtiyac') return Math.max(0, Math.floor((SM.gelirOrt() * 32 * nf + 1500 * SM.P() * Math.min(1, nf) - borc) / 100) * 100);
    const teminat = b.isletme * 0.55 + b.mulk * 0.6 + b.istirak * 0.4 + (b.nakit + b.banka + b.portfoy + b.stok) * 0.45; return Math.max(0, Math.floor((teminat * nf - borc) / 1000) * 1000);
  };
  SM.krediFaiz = (tur) => { const S = SM.S; return C.evreler[S.eko.evre].faiz / 12 * 0.72 + C.krediTurleri[tur].marj + ((1900 - S.not) / 1900) * 0.012; };
  SM.taksit = (ana, faiz, n) => Math.ceil((ana * faiz) / (1 - Math.pow(1 + faiz, -n)));
  SM.krediCek = (tur, tutar, vade) => {
    const S = SM.S, t = C.krediTurleri[tur]; tutar = Math.floor(tutar); if (!t) return U.hata('Kredi türü seç.'); if (S.asama < t.asama) return U.hata('“' + C.asamalar[t.asama].ad + '” aşamasında açılır.'); if (!t.vadeler.includes(vade)) return U.hata('Vade seç.');
    if (!(tutar >= 500)) return U.hata('En az 500 TL.'); if (tutar > SM.krediLimit(tur)) return U.hata('Limitin: ' + U.tl(SM.krediLimit(tur))); if (S.kredi.some((k) => k.gec > 0) || S.birikmis > 0) return U.hata('Gecikmiş borcun varken yeni kredi alınamaz.'); if (S.kredi.length >= 6) return U.hata('En fazla 6 açık kredi.');
    const f = SM.krediFaiz(tur), tk = SM.taksit(tutar, f, vade); S.kredi.push({ id: U.id(), tur, ana: tutar, kalan: tutar, faiz: f, taksit: tk, n: vade, son: S.gun + 30, gec: 0, gunF: S.gun }); S.not = Math.max(0, S.not - 15); SM.gelir(tutar, 'kredi'); SM.arttir('kredi'); SM.haber(U.tl(tutar) + ' kredi kullandın. Taksit: ' + U.tl(tk) + ' × ' + vade, 'alt', 'landmark'); return U.tamam('Kredi hesabında. Aylık taksit ' + U.tl(tk), { para: tutar });
  };
  SM.islemisFaiz = (k) => Math.round((k.kalan * k.faiz * (SM.S.gun - k.gunF)) / 30);
  SM.krediKapat = (id) => { const S = SM.S, k = S.kredi.find((x) => x.id === id); if (!k) return U.hata('Kredi bulunamadı.'); const t = k.kalan + SM.islemisFaiz(k); if (!SM.ode(t, 'krediOdeme')) return SM.yetersiz(t); S.kredi = S.kredi.filter((x) => x !== k); S.not = Math.min(1900, S.not + 25); SM.arttir('krediBitti'); return U.tamam('Kredi kapatıldı.', { para: -t }); };
  /* Ara ödeme: önce işlemiş faiz, sonra anapara düşer, taksit yeniden hesaplanır */
  SM.araOdeme = (id, t) => { const S = SM.S, k = S.kredi.find((x) => x.id === id); t = Math.floor(t); if (!k) return U.hata('Kredi bulunamadı.'); const fz = SM.islemisFaiz(k); if (t >= k.kalan + fz) return SM.krediKapat(id); if (!(t > fz)) return U.hata('En az ' + U.tl(fz + 1) + ' ödemelisin.'); if (!SM.ode(t, 'krediOdeme')) return SM.yetersiz(t); k.kalan -= t - fz; k.gunF = S.gun; k.taksit = SM.taksit(k.kalan, k.faiz, k.n); return U.tamam('Yeni taksit: ' + U.tl(k.taksit), { para: -t }); };
  SM.birikmisOde = () => { const S = SM.S, t = Math.min(S.birikmis, SM.harcanabilir()); if (t <= 0) return U.hata('Ödenecek bakiye yok.'); SM.ode(t, 'borcOdeme'); S.birikmis -= t; if (!S.birikmis) SM.arttir('toparlandi'); return U.tamam(S.birikmis ? 'Kalan birikmiş borç: ' + U.tl(S.birikmis) : 'Birikmiş borcun kalmadı.'); };
  SM.yapilandir = () => {
    const S = SM.S; if (!S.kredi.length && !S.birikmis) return U.hata('Yapılandırılacak borç yok.'); if (S.yapilandirma && S.gun - S.yapilandirma < 60) return U.hata('Yeniden yapılandırma için ' + (60 - S.gun + S.yapilandirma) + ' gün beklemelisin.');
    if (S.birikmis > 0) { S.kredi.push({ id: U.id(), tur: 'ihtiyac', ana: S.birikmis, kalan: S.birikmis, faiz: 0.018, taksit: 0, n: 12, son: S.gun + 30, gec: 0, gunF: S.gun }); S.birikmis = 0; }
    S.kredi.forEach((k) => { k.kalan += SM.islemisFaiz(k); k.gunF = S.gun; k.n = Math.min(36, Math.max(12, k.n * 2)); k.faiz = Math.max(0.012, k.faiz * 0.9); k.taksit = SM.taksit(k.kalan, k.faiz, k.n); k.gec = 0; k.son = S.gun + 30; }); S.yapilandirma = S.gun; S.not = Math.max(250, S.not - 90); SM.arttir('yapilandirma'); SM.haber('Borçların daha uzun vadeye yayıldı.', 'alt', 'refresh-ccw'); return U.tamam('Borçların yapılandırıldı. İlk ödeme 30 gün sonra.');
  };
  SM.destekUygun = () => SM.S.gun - SM.S.destekGun >= 30 && SM.harcanabilir() < 250 * SM.P() && SM.servet() < 20000 * SM.P();
  SM.destekAl = () => { const S = SM.S; if (!SM.destekUygun()) return U.hata('Destek, zor durumdayken 30 günde bir alınabilir.'); S.destekGun = S.gun; SM.gelir(700 * SM.P(), 'destek'); SM.arttir('destek'); return U.tamam('Sosyal destek hesabına geçti.'); };
  /* Konkordato: geri dönüşsüz çıkmazı önleyen son çare */
  SM.konkordatoUygun = () => { const b = SM.bilanco(); return b.borc > 0 && (b.net < 0 || SM.S.kredi.some((k) => k.gec >= 2)); };
  SM.konkordatoIlan = () => {
    const S = SM.S; if (!SM.konkordatoUygun()) return U.hata('Konkordato yalnızca borçlar ödenemez hâldeyken ilan edilebilir.');
    const b = SM.bilanco(); let v = b.nakit + b.banka + b.mevduat + (b.portfoy + b.stok + b.isletme + b.istirak + b.mulk + b.arac + b.luks) * 0.75; const kalan = Math.max(1500 * SM.P(), v - b.borc);
    const d = S.bugun, once = S.nakit + S.banka; S.nakit = 0; S.banka = 0; S.mevduat = []; S.portfoy = {}; S.stok = {}; S.isletme = []; S.istirak = []; S.mulk = []; S.arac = S.arac.filter((a) => a === 'bisiklet'); S.luks = []; S.kredi = []; S.birikmis = 0; S.holding = null; S.not = 400; S.konkordato++; S.depo = 0; S.ev = 'pansiyon'; S.beslenme = 'ekonomik';
    d.c.tasfiye = (d.c.tasfiye || 0) + once; SM.gelir(kalan, 'tasfiye'); SM.arttir('konkordato'); SM.haber('Konkordato ilan edildi. Borçlar silindi, varlıklar tasfiye edildi. Becerilerin ve deneyimin seninle.', 'neg', 'scale'); return U.tamam('Temiz bir sayfa açıldı. ' + U.tl(kalan) + ' ile yeniden başlıyorsun.');
  };
  SM.bankaGunu = () => {
    const S = SM.S; if (S.banka > 0) SM.gelirBanka(Math.floor(S.banka * C.ayar.vadesizFaizGunluk + U.rnd()), 'faiz');
    for (const m of S.mevduat.slice()) if (S.gun >= m.son) { const f = SM.mevduatKazanc(m); S.mevduat = S.mevduat.filter((x) => x !== m); SM.gelirBanka(m.ana, 'mevduatDonus'); SM.gelirBanka(f, 'faiz'); SM.arttir('vadeDoldu'); SM.haber('Vadeli hesap doldu: +' + U.tl(f) + ' faiz.', 'poz', 'piggy-bank'); }
    for (const k of S.kredi.slice()) {
      if (S.gun < k.son) continue; const fz = SM.islemisFaiz(k), od = Math.min(k.taksit, k.kalan + fz);
      if (SM.ode(od, 'krediOdeme')) { k.kalan = Math.max(0, k.kalan + fz - od); k.gunF = S.gun; k.n--; k.son = S.gun + 30; k.gec = 0; S.not = Math.min(1900, S.not + 10); SM.arttir('taksit'); if (k.n <= 0 && k.kalan > 0 && k.kalan <= k.taksit * 0.05 && SM.ode(k.kalan, 'krediOdeme')) k.kalan = 0; if (k.kalan <= 0) { S.kredi = S.kredi.filter((x) => x !== k); SM.arttir('krediBitti'); SM.haber('Bir kredi tamamen ödendi.', 'poz', 'check-check'); } else if (k.n <= 0) k.n = 1; }
      else { k.gec++; const ceza = Math.round(k.taksit * 0.03); k.kalan += fz + ceza; k.gunF = S.gun; k.son = S.gun + 10; S.not = Math.max(0, S.not - 55); SM.arttir('gecikme'); SM.haber('Kredi taksiti ödenemedi. Gecikme cezası: ' + U.tl(ceza) + '. Bankadan yapılandırma isteyebilirsin.', 'neg', 'circle-alert'); if (k.gec >= 4) { S.yapilandirma = 0; SM.yapilandir(); } }
    }
    if (S.birikmis > 0 && SM.harcanabilir() > 150 * SM.P()) { const t = Math.min(S.birikmis, Math.floor((SM.harcanabilir() - 150 * SM.P()) * 0.5)); if (t > 0) { SM.ode(t, 'borcOdeme'); S.birikmis -= t; if (!S.birikmis) SM.arttir('toparlandi'); } }
  };
  SM.gelirBanka = (t, k) => { t = SM.gelir(t, k); SM.S.nakit -= t; SM.S.banka += t; return t; };
})(globalThis.SM);
