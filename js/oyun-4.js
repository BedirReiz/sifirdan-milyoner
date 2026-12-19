/* ==== engine/zaman.js ==== */
/* Gün döngüsü: sistemlerin hangi sırayla işlediği burada belirlenir */
(function (SM) {
  const { C, U } = SM;
  SM.rutinUygula = () => {
    const S = SM.S, r = S.rutin, o = []; if (S.tatil > 0) return o;
    if (r.calis && S.is && !S.calisti) { const x = SM.calis(r.mod); if (x.ok) o.push('calis'); else if (r.mod === 'mesai' && SM.calis('normal').ok) o.push('calis'); }
    for (const p of r.plan) { if (!p) continue; let x;
      if (p === 'ders') x = Object.keys(S.kurs).length ? SM.dersCalis() : null; else if (p === 'gundelik') x = S.gundelik.length ? SM.gundelikYap(S.gundelik[0].id) : null; else if (p === 'denetim') { const b = S.isletme.slice().sort((a, c) => a.yonetim - c.yonetim)[0]; x = b && b.yonetim < 88 ? SM.denetle(b.id) : null; } else if (p === 'aile') x = S.aile.es ? SM.vakitGecir() : null; else x = SM.aktiviteYap(p);
      if (x && x.ok) o.push(p); }
    return o;
  };
  SM.gunuBitir = () => {
    const S = SM.S; if (S.bekleyen.length) return U.hata('Önce bekleyen kararı ver.'); const n0 = SM.servet(); S.gunOzet = []; S.sonOlay = null;
    SM.rutinUygula(); if (S.eko.evre === 'durgunluk') { const x = (S.say.hisseAl || 0) - (S.bayrak.alB || 0); if (x > 0) SM.arttir('krizAlim', x); } S.bayrak.alB = S.say.hisseAl || 0;
    S.bayrak.issizGun = S.is ? 0 : (S.bayrak.issizGun || 0) + 1;
    SM.yasamGunu(); SM.isletmeGunu(); SM.emlakGunu(); SM.bankaGunu(); SM.ekonomiGunu(); SM.ticaretGunu(); SM.borsaGunu(); SM.rakipGunu(); SM.olayGunu();
    /* defteri kapat */
    const d = S.bugun; const top = (o) => Object.values(o).reduce((a, b) => a + b, 0); d.gel = top(d.g); d.gid = top(d.c); S.defter.push(d); if (S.defter.length > C.ayar.defterGun) S.defter.shift(); SM.rekor('gunGelir', SM.faalGelir(d));
    S.gun++; S.bugun = SM.bosGun(S.gun); S.saat = SM.gunSaat(); S.calisti = false; SM.gundelikYenile(); SM.gorevYenile('gun'); if ((S.gun - 1) % 7 === 0) SM.gorevYenile('hafta');
    const n = SM.servet(); S.servetG.push(n); if (S.servetG.length > C.ayar.grafikGun) S.servetG.shift(); SM.rekor('servet', n); SM.kontroller();
    S.sonOzet = { gun: S.gun - 1, d, fark: n - n0, notlar: S.gunOzet, olay: S.sonOlay }; return U.tamam('', { ozet: S.sonOzet });
  };
  /* Yalnızca gerçek gelir/gider kalemleri; varlık dönüşümleri (hisse alımı, kredi vb.) hariç */
  SM.gelirKalem = ['maas', 'bahsis', 'gundelik', 'isletme', 'istirak', 'kira', 'temettu', 'faiz', 'gorev', 'olay', 'destek', 'ticaretSatis'];
  SM.giderKalem = ['yemek', 'barinma', 'depo', 'isletmeGider', 'personel', 'vergi', 'emlakBakim', 'aracBakim', 'sigorta', 'saglik', 'egitim', 'eglence', 'tatil', 'aile', 'olayGider', 'bagis', 'tasinma', 'ticaretAlis'];
  SM.faalGelir = (d) => SM.gelirKalem.reduce((a, k) => a + (d.g[k] || 0), 0) - SM.giderKalem.reduce((a, k) => a + (d.c[k] || 0), 0);
  /* Birden çok gün ilerlet; karar gerektiren olayda durur */
  SM.ilerlet = (n, tatil) => {
    const S = SM.S, b = SM.servet(), o = { gun: 0, gel: 0, gid: 0, kalem: {}, notlar: [], bas: b }; 
    for (let i = 0; i < n; i++) {
      const r = SM.gunuBitir(); if (!r.ok) break; o.gun++; const d = r.ozet.d; for (const k in d.g) { o.kalem[k] = (o.kalem[k] || 0) + d.g[k]; o.gel += d.g[k]; } for (const k in d.c) { o.kalem[k] = (o.kalem[k] || 0) - d.c[k]; o.gid += d.c[k]; } r.ozet.notlar.forEach((x) => o.notlar.push('Gün ' + r.ozet.gun + ': ' + x)); if (tatil) S.tatil = Math.max(0, S.tatil - 1);
      if (S.bekleyen.length || (!tatil && (S.birikmis > 0 || (S.kutlama || []).some((k) => k.t === 'asama')))) { o.durdu = true; break; }
    }
    o.fark = SM.servet() - b; o.son = SM.servet(); return o;
  };
  /* Pasif gelir: günlük beklenen net */
  SM.pasif = () => { const S = SM.S, i = SM.isletmeGunluk(), k = SM.kiraGunluk(), m = S.mevduat.reduce((a, x) => a + (x.ana * x.faiz) / 360, 0), t = Object.entries(S.portfoy).reduce((a, [h, p]) => a + (p.n * S.hisse[h].f * (C.hisseler[h].tem || 0)) / 4 / 30, 0), s = S.istirak.reduce((a, x) => a + (x.gun || x.deger * 0.0016), 0); return { isletme: i, kira: k, mevduat: m, temettu: t, istirak: s, toplam: i + k + m + t + s }; };
})(globalThis.SM);
/* ==== engine/kayit.js ==== */
/* Kayıt: otomatik kayıt, dönen yedekler, dışa/içe aktarma, çevrimdışı gelir */
(function (SM) {
  const { C, U } = SM, A = 'servet-imparatorlugu';
  let depo = null; const bellek = {};
  SM.depoAyarla = (d) => (depo = d);
  const D = () => { if (depo) return depo; try { const l = globalThis.localStorage; l.setItem(A + ':t', '1'); l.removeItem(A + ':t'); return (depo = l); } catch (e) { SM.kaliciDegil = true; return (depo = { getItem: (k) => (k in bellek ? bellek[k] : null), setItem: (k, v) => (bellek[k] = v), removeItem: (k) => delete bellek[k] }); } };
  const ozet = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  SM.paketle = () => { const j = JSON.stringify(SM.S); return ozet(j) + '|' + j; };
  SM.coz = (t) => { const i = t.indexOf('|'); if (i < 1) throw Error('biçim'); const j = t.slice(i + 1); if (ozet(j) !== t.slice(0, i)) throw Error('bozuk'); return SM.dogrula(JSON.parse(j)); };
  /* Eksik alanları tamamlar, sayısal bozulmaları temizler: eski kayıtlar yeni sürümde açılır */
  SM.dogrula = (s) => {
    if (!s || typeof s !== 'object' || !s.oyuncu || !(s.gun >= 1)) throw Error('geçersiz'); const es = SM.S, y = SM.yeniOyun({ tohum: 1 }); SM.S = es;
    for (const k in y) if (s[k] === undefined) s[k] = y[k]; for (const g of ['iht', 'beceri', 'eko', 'ayar', 'rutin', 'aile', 'tic', 'gorev']) s[g] = { ...y[g], ...s[g] };
    for (const g of ['pazar', 'hisse']) for (const k in y[g]) if (!s[g][k]) s[g][k] = y[g][k]; for (const k in s.stok) if (!C.urunler[k]) delete s.stok[k]; for (const k in s.portfoy) if (!C.hisseler[k]) delete s.portfoy[k]; s.isletme = s.isletme.filter((b) => C.isletmeler[b.tur]); s.mulk = s.mulk.filter((m) => C.mulkler[m.tur]); s.bekleyen = s.bekleyen.filter((b) => SM.olayBul(b.id)); s.planli = s.planli.filter((b) => SM.olayBul(b.id)); if (s.is && !C.meslekler[s.is.id]) s.is = null;
    for (const k of ['nakit', 'banka', 'birikmis']) if (!Number.isFinite(s[k]) || s[k] < 0) s[k] = 0; return s;
  };
  SM.kaydet = () => {
    const S = SM.S; if (!S) return false; S.sonGorulme = Math.max(S.sonGorulme || 0, Date.now());
    try { const d = D(), p = SM.paketle(); d.setItem(A, p); if (S.gun - (S.yedekGun || 0) >= 10) { S.yedekGun = S.gun; const n = C.ayar.yedekSayisi; for (let i = n; i > 1; i--) { const e = d.getItem(A + ':y' + (i - 1)); if (e) d.setItem(A + ':y' + i, e); } d.setItem(A + ':y1', SM.paketle()); } return true; } catch (e) { SM.kayitHata = true; return false; }
  };
  SM.yedekler = () => { const o = [], d = D(); for (let i = 1; i <= C.ayar.yedekSayisi; i++) { try { const t = d.getItem(A + ':y' + i); if (t) { const s = JSON.parse(t.slice(t.indexOf('|') + 1)); o.push({ i, gun: s.gun, ad: s.oyuncu.ad, n: s.servetG.at(-1), z: s.sonGorulme }); } } catch (e) {} } return o; };
  SM.yukle = () => { const d = D(); for (const k of [A, A + ':y1', A + ':y2', A + ':y3']) { const t = d.getItem(k); if (!t) continue; try { SM.S = SM.coz(t); SM.S.sonGorulme = Math.min(SM.S.sonGorulme || Date.now(), Date.now()); if (k !== A) SM.yedektenDondu = true; return true; } catch (e) {} } return false; };
  SM.yedekYukle = (i) => { try { SM.S = SM.coz(D().getItem(A + ':y' + i)); SM.S.sonGorulme = Date.now(); SM.kaydet(); return U.tamam('Yedek yüklendi.'); } catch (e) { return U.hata('Yedek okunamadı.'); } };
  const b64 = { e: (s) => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(r); }, d: (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))) };
  SM.disaAktar = () => { SM.S.sonGorulme = Date.now(); return 'SM1.' + b64.e(SM.paketle()); };
  SM.iceAktar = (t) => { const es = SM.S; try { t = String(t).replace(/\s+/g, ''); if (!t.startsWith('SM1.')) return U.hata('Bu bir oyun kaydı değil.'); const s = SM.coz(b64.d(t.slice(4))); s.sonGorulme = Date.now(); SM.S = s; SM.kaydet(); return U.tamam('Kayıt yüklendi.'); } catch (e) { SM.S = es; return U.hata('Kayıt kodu bozuk veya eksik.'); } };
  SM.sifirla = () => { const d = D(); [A, A + ':y1', A + ':y2', A + ':y3'].forEach((k) => d.removeItem(k)); SM.S = null; };

  /* Çevrimdışı gelir: en fazla 12 saat. sonGorulme hesaplandığı anda ilerletilip kaydedilir; aynı süre ikinci kez ödenmez.
     Takvim ilerlemez, yaşam masrafı ve kredi taksiti işlemez, net sonuç eksi olamaz. */
  SM.cevrimdisi = (simdi = Date.now()) => {
    const S = SM.S, A2 = C.ayar.cevrimdisi, ms = simdi - (S.sonGorulme || simdi); if (ms < 0) { S.sonGorulme = simdi; return null; } const dk = ms / 60000; if (dk < A2.asgariDakika) return null;
    S.sonGorulme = simdi; const saat = Math.min(A2.azamiSaat, dk / 60), g = saat * A2.saatBasinaGun, r = { dakika: dk, saat, sinir: dk / 60 > A2.azamiSaat };
    let ig = 0, gd = 0; for (const b of S.isletme) if (b.durum === 'acik') { const h = SM.isletmeHesap(b); const oran = Math.min(1, b.yonetim / 55); ig += h.ciro * g * oran; gd += h.gider * g * oran; } const p = SM.pasif();
    r.isletme = U.yuv(ig + p.istirak * g); let kg = 0, kb = 0; S.mulk.forEach((m) => { if (m.mod === 'kira' && m.kiraci) kg += SM.mulkKira(m); kb += SM.mulkBakim(m) + (SM.mulkDegeri(m) * C.ayar.emlakVergisiAylik) / 30; }); r.kira = U.yuv(kg * g); r.yatirim = U.yuv((p.mevduat + p.temettu) * g); r.gider = U.yuv(gd + kb * g);
    r.net = Math.max(0, r.isletme + r.kira + r.yatirim - r.gider); r.korundu = r.isletme + r.kira + r.yatirim - r.gider < 0; if (r.net > 0) { SM.gelir(r.net, 'cevrimdisi'); SM.haber('Yokluğunda işler yürüdü: +' + U.tl(r.net), 'poz', 'moon'); } SM.arttir('cevrimdisi'); r.servet = SM.servet(); SM.kontroller(); SM.kaydet(); return r;
  };
})(globalThis.SM);
/* ==== ui/ikonlar.js ==== */
/* Lucide simgeleri (ISC lisansı), derleme aracıyla seçildi */
globalThis.SM.IK={
"apple": "<path d=\"M12 6.528V3a1 1 0 0 1 1-1\" /> <path d=\"M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21\" />",
"armchair": "<path d=\"M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3\" /> <path d=\"M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /> <path d=\"M5 18v2\" /> <path d=\"M19 18v2\" />",
"arrow-down-left": "<path d=\"M17 7 7 17\" /> <path d=\"M17 17H7V7\" />",
"arrow-up-right": "<path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" />",
"award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\" /> <circle cx=\"12\" cy=\"8\" r=\"6\" />",
"baby": "<path d=\"M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5\" /> <path d=\"M15 12h.01\" /> <path d=\"M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1\" /> <path d=\"M9 12h.01\" />",
"badge-check": "<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76\" /> <path d=\"m16 9-5.5 5.5L8 12\" />",
"bath": "<path d=\"M10 4 8 6\" /> <path d=\"M17 19v2\" /> <path d=\"M2 12h20\" /> <path d=\"M7 19v2\" /> <path d=\"M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5\" />",
"bell": "<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />",
"bike": "<path d=\"M12 17.5v-2.672a2 2 0 0 0-.586-1.414l-2.006-2.006a.5.5 0 0 1 .053-.754l3.116-2.337a.5.5 0 0 1 .716.123l1.113 1.67a2 2 0 0 0 1.664.89H17\" /> <circle cx=\"16\" cy=\"5\" r=\"1\" fill=\"currentColor\" /> <circle cx=\"18.5\" cy=\"17.5\" r=\"3.5\" /> <circle cx=\"5.5\" cy=\"17.5\" r=\"3.5\" />",
"book-open": "<path d=\"M12 5v16\" /> <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
"brain": "<path d=\"M12 18V5\" /> <path d=\"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4\" /> <path d=\"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294\" /> <path d=\"M17.996 5.125a4 4 0 0 1 2.526 5.77\" /> <path d=\"M18 18a4 4 0 0 0 2-7.465\" /> <path d=\"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517\" /> <path d=\"M6 18a4 4 0 0 1-2-7.465\" /> <path d=\"M6.004 5.125a4 4 0 0 0-2.526 5.77\" />",
"briefcase": "<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\" /> <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />",
"building": "<path d=\"M12 10h.01\" /> <path d=\"M12 14h.01\" /> <path d=\"M12 6h.01\" /> <path d=\"M16 10h.01\" /> <path d=\"M16 14h.01\" /> <path d=\"M16 6h.01\" /> <path d=\"M8 10h.01\" /> <path d=\"M8 14h.01\" /> <path d=\"M8 6h.01\" /> <path d=\"M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3\" /> <rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\" />",
"building-2": "<path d=\"M10 12h4\" /> <path d=\"M10 8h4\" /> <path d=\"M14 21v-3a2 2 0 0 0-4 0v3\" /> <path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\" /> <path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\" />",
"calculator": "<rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\" /> <line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\" /> <line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\" /> <path d=\"M16 10h.01\" /> <path d=\"M12 10h.01\" /> <path d=\"M8 10h.01\" /> <path d=\"M12 14h.01\" /> <path d=\"M8 14h.01\" /> <path d=\"M12 18h.01\" /> <path d=\"M8 18h.01\" />",
"calendar": "<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" />",
"car": "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /> <circle cx=\"7\" cy=\"17\" r=\"2\" /> <path d=\"M9 17h6\" /> <circle cx=\"17\" cy=\"17\" r=\"2\" />",
"car-front": "<path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\" /> <path d=\"M7 14h.01\" /> <path d=\"M17 14h.01\" /> <rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\" /> <path d=\"M5 18v2\" /> <path d=\"M19 18v2\" />",
"car-taxi-front": "<path d=\"M10 2h4\" /> <path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\" /> <path d=\"M7 14h.01\" /> <path d=\"M17 14h.01\" /> <rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\" /> <path d=\"M5 18v2\" /> <path d=\"M19 18v2\" />",
"chart-candlestick": "<path d=\"M9 5v4\" /> <rect width=\"4\" height=\"6\" x=\"7\" y=\"9\" rx=\"1\" /> <path d=\"M9 15v2\" /> <path d=\"M17 3v2\" /> <rect width=\"4\" height=\"8\" x=\"15\" y=\"5\" rx=\"1\" /> <path d=\"M17 13v3\" /> <path d=\"M3 3v16a2 2 0 0 0 2 2h16\" />",
"chart-column": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M18 17V9\" /> <path d=\"M13 17V5\" /> <path d=\"M8 17v-3\" />",
"chart-line": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"m19 9-5 5-4-4-3 3\" />",
"chart-pie": "<path d=\"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z\" /> <path d=\"M21.21 15.89A10 10 0 1 1 8 2.83\" />",
"check": "<path d=\"M20 6 9 17l-5-5\" />",
"check-check": "<path d=\"M18 6 7 17l-5-5\" /> <path d=\"m22 10-7.5 7.5L13 16\" />",
"chef-hat": "<path d=\"M10 11v5\" /> <path d=\"M14 11v5\" /> <path d=\"M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 0 1 7.52 4.034a1.53 1.53 0 0 0 1.367-.547 4 4 0 0 1 6.225 0 1.53 1.53 0 0 0 1.367.547 4 4 0 0 1 2.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z\" /> <path d=\"M6 16h12\" />",
"chevron-left": "<path d=\"m15 18-6-6 6-6\" />",
"chevron-right": "<path d=\"m9 18 6-6-6-6\" />",
"circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\" /> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\" />",
"clipboard-check": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"m9 14 2 2 4-4\" />",
"clock": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 6v6l4 2\" />",
"code": "<path d=\"m16 18 6-6-6-6\" /> <path d=\"m8 6-6 6 6 6\" />",
"coffee": "<path d=\"M10 2v2\" /> <path d=\"M14 2v2\" /> <path d=\"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1\" /> <path d=\"M6 2v2\" />",
"coins": "<path d=\"M13.744 17.736a6 6 0 1 1-7.48-7.48\" /> <path d=\"M15 6h1v4\" /> <path d=\"m6.134 14.768.866-.5 2 3.464\" /> <circle cx=\"16\" cy=\"8\" r=\"6\" />",
"copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />",
"cpu": "<path d=\"M12 20v2\" /> <path d=\"M12 2v2\" /> <path d=\"M17 20v2\" /> <path d=\"M17 2v2\" /> <path d=\"M2 12h2\" /> <path d=\"M2 17h2\" /> <path d=\"M2 7h2\" /> <path d=\"M20 12h2\" /> <path d=\"M20 17h2\" /> <path d=\"M20 7h2\" /> <path d=\"M7 20v2\" /> <path d=\"M7 2v2\" /> <rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" /> <rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" rx=\"1\" />",
"crown": "<path d=\"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z\" /> <path d=\"M5 21h14\" />",
"door-open": "<path d=\"M10 21H2\" /> <path d=\"M10 3H7a2 2 0 0 0-2 2v16\" /> <path d=\"M14 12h.01\" /> <path d=\"M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z\" /> <path d=\"M22 21h-3\" />",
"download": "<path d=\"M12 15V3\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <path d=\"m7 10 5 5 5-5\" />",
"drafting-compass": "<path d=\"m12.99 6.74 1.93 3.44\" /> <path d=\"M19.136 12a10 10 0 0 1-14.271 0\" /> <path d=\"m21 21-2.16-3.84\" /> <path d=\"m3 21 8.02-14.26\" /> <circle cx=\"12\" cy=\"5\" r=\"2\" />",
"droplets": "<path d=\"M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05\" /> <path d=\"M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97\" />",
"dumbbell": "<path d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\" /> <path d=\"m2.5 21.5 1.4-1.4\" /> <path d=\"m20.1 3.9 1.4-1.4\" /> <path d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\" /> <path d=\"m9.6 14.4 4.8-4.8\" />",
"factory": "<path d=\"M12 16h.01\" /> <path d=\"M16 16h.01\" /> <path d=\"M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z\" /> <path d=\"M8 16h.01\" />",
"file-up": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M12 12v6\" /> <path d=\"m15 15-3-3-3 3\" />",
"film": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M7 3v18\" /> <path d=\"M3 7.5h4\" /> <path d=\"M3 12h18\" /> <path d=\"M3 16.5h4\" /> <path d=\"M17 3v18\" /> <path d=\"M17 7.5h4\" /> <path d=\"M17 16.5h4\" />",
"flag": "<path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\" />",
"flame": "<path d=\"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4\" />",
"flask-conical": "<path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\" /> <path d=\"M6.453 15h11.094\" /> <path d=\"M8.5 2h7\" />",
"footprints": "<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0\" /> <path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0\" /> <path d=\"M16 17h4\" /> <path d=\"M4 13h4\" />",
"gauge": "<path d=\"m12 14 4-4\" /> <path d=\"M3.34 19a10 10 0 1 1 17.32 0\" />",
"gem": "<path d=\"M10.5 3 8 9l4 13 4-13-2.5-6\" /> <path d=\"M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z\" /> <path d=\"M2 9h20\" />",
"gift": "<path d=\"M12 7v14\" /> <path d=\"M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8\" /> <path d=\"M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5\" /> <rect x=\"3\" y=\"7\" width=\"18\" height=\"4\" rx=\"1\" />",
"globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /> <path d=\"M2 12h20\" />",
"graduation-cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /> <path d=\"M22 10v6\" /> <path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />",
"hammer": "<path d=\"m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9\" /> <path d=\"m18 15 4-4\" /> <path d=\"m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5\" />",
"hand-coins": "<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\" /> <path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\" /> <path d=\"m2 16 6 6\" /> <circle cx=\"16\" cy=\"9\" r=\"2.9\" /> <circle cx=\"6\" cy=\"5\" r=\"3\" />",
"handshake": "<path d=\"m11 17 2 2a1 1 0 1 0 3-3\" /> <path d=\"m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4\" /> <path d=\"m21 3 1 11h-2\" /> <path d=\"M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3\" /> <path d=\"M3 4h8\" />",
"hard-hat": "<path d=\"M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5\" /> <path d=\"M14 6a6 6 0 0 1 6 6v3\" /> <path d=\"M4 15v-3a6 6 0 0 1 6-6\" /> <rect x=\"2\" y=\"15\" width=\"20\" height=\"4\" rx=\"1\" />",
"headphones": "<path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\" />",
"heart": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />",
"heart-crack": "<path d=\"M12.409 5.824c-.702.792-1.15 1.496-1.415 2.166l2.153 2.156a.5.5 0 0 1 0 .707l-2.293 2.293a.5.5 0 0 0 0 .707L12 15\" /> <path d=\"M13.508 20.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5a5.5 5.5 0 0 1 9.591-3.677.6.6 0 0 0 .818.001A5.5 5.5 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5z\" />",
"heart-handshake": "<path d=\"M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762\" />",
"heart-pulse": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" /> <path d=\"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\" />",
"history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" /> <path d=\"M12 7v5l4 2\" />",
"hospital": "<path d=\"M12 7v4\" /> <path d=\"M14 21v-3a2 2 0 0 0-4 0v3\" /> <path d=\"M14 9h-4\" /> <path d=\"M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2\" /> <path d=\"M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16\" />",
"hotel": "<path d=\"M10 22v-6.57\" /> <path d=\"M12 11h.01\" /> <path d=\"M12 7h.01\" /> <path d=\"M14 15.43V22\" /> <path d=\"M15 16a5 5 0 0 0-6 0\" /> <path d=\"M16 11h.01\" /> <path d=\"M16 7h.01\" /> <path d=\"M8 11h.01\" /> <path d=\"M8 7h.01\" /> <rect x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\" />",
"house": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
"house-plus": "<path d=\"M12.35 21H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v2.35\" /> <path d=\"M14.8 12.4a1 1 0 0 0-.8-.4h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M15 18h6\" /> <path d=\"M18 15v6\" />",
"id-card": "<path d=\"M13 19a4 4 0 0 0-8 0\" /> <path d=\"M16 10h2\" /> <path d=\"M16 14h2\" /> <circle cx=\"9\" cy=\"12\" r=\"3\" /> <rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\" />",
"key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />",
"landmark": "<path d=\"M10 18v-7\" /> <path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\" /> <path d=\"M14 18v-7\" /> <path d=\"M18 18v-7\" /> <path d=\"M3 22h18\" /> <path d=\"M6 18v-7\" />",
"laptop": "<path d=\"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z\" /> <path d=\"M20.054 15.987H3.946\" />",
"life-buoy": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m4.93 4.93 4.24 4.24\" /> <path d=\"m14.83 9.17 4.24-4.24\" /> <path d=\"m14.83 14.83 4.24 4.24\" /> <path d=\"m9.17 14.83-4.24 4.24\" /> <circle cx=\"12\" cy=\"12\" r=\"4\" />",
"lightbulb": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\" /> <path d=\"M9 18h6\" /> <path d=\"M10 22h4\" />",
"lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />",
"lock-open": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path d=\"M7 11V7a5 5 0 0 1 9.9-1\" />",
"log-out": "<path d=\"m16 17 5-5-5-5\" /> <path d=\"M21 12H9\" /> <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />",
"map-pin": "<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" /> <circle cx=\"12\" cy=\"10\" r=\"3\" />",
"medal": "<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\" /> <path d=\"M11 12 5.12 2.2\" /> <path d=\"m13 12 5.88-9.8\" /> <path d=\"M8 7h8\" /> <circle cx=\"12\" cy=\"17\" r=\"5\" /> <path d=\"M12 18v-2h-.5\" />",
"megaphone": "<path d=\"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z\" /> <path d=\"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14\" /> <path d=\"M8 6v8\" />",
"message-circle": "<path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\" />",
"message-circle-warning": "<path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\" /> <path d=\"M12 8v4\" /> <path d=\"M12 16h.01\" />",
"messages-square": "<path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" /> <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />",
"moon": "<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />",
"motorbike": "<path d=\"m18 14-1-3\" /> <path d=\"m3 9 6 2a2 2 0 0 1 2-2h2a2 2 0 0 1 1.99 1.81\" /> <path d=\"M8 17h3a1 1 0 0 0 1-1 6 6 0 0 1 6-6 1 1 0 0 0 1-1v-.75A5 5 0 0 0 17 5\" /> <circle cx=\"19\" cy=\"17\" r=\"3\" /> <circle cx=\"5\" cy=\"17\" r=\"3\" />",
"mouse": "<rect x=\"5\" y=\"2\" width=\"14\" height=\"20\" rx=\"7\" /> <path d=\"M12 6v4\" />",
"music": "<path d=\"M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19\" /> <circle cx=\"18\" cy=\"16\" r=\"3\" /> <circle cx=\"6\" cy=\"19\" r=\"3\" />",
"newspaper": "<path d=\"M15 18h-5\" /> <path d=\"M18 14h-8\" /> <path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2\" /> <rect width=\"8\" height=\"4\" x=\"10\" y=\"6\" rx=\"1\" />",
"package": "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" /> <path d=\"M12 22V12\" /> <polyline points=\"3.29 7 12 12 20.71 7\" /> <path d=\"m7.5 4.27 9 5.15\" />",
"package-check": "<path d=\"M12 22V12\" /> <path d=\"m16 17 2 2 4-4\" /> <path d=\"M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753\" /> <path d=\"M3.29 7 12 12l8.71-5\" /> <path d=\"m7.5 4.27 8.997 5.148\" />",
"package-open": "<path d=\"M12 22v-9\" /> <path d=\"M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z\" /> <path d=\"M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13\" /> <path d=\"M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z\" />",
"paint-roller": "<rect width=\"16\" height=\"6\" x=\"2\" y=\"2\" rx=\"2\" /> <path d=\"M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2\" /> <rect width=\"4\" height=\"6\" x=\"8\" y=\"16\" rx=\"1\" />",
"palette": "<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\" /> <circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\" /> <circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\" /> <circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\" /> <circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />",
"palmtree": "<path d=\"M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4\" /> <path d=\"M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3\" /> <path d=\"M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35\" /> <path d=\"M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14\" />",
"piggy-bank": "<path d=\"M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z\" /> <path d=\"M16 10h.01\" /> <path d=\"M2 8v1a2 2 0 0 0 2 2h1\" />",
"plane": "<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2\" />",
"plus": "<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />",
"refresh-ccw": "<path d=\"M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" /> <path d=\"M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16\" /> <path d=\"M16 16h5v5\" />",
"rocket": "<path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\" /> <path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09\" /> <path d=\"M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z\" /> <path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05\" />",
"scale": "<path d=\"M12 3v18\" /> <path d=\"m19 8 3 8a5 5 0 0 1-6 0zV7\" /> <path d=\"M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1\" /> <path d=\"m5 8 3 8a5 5 0 0 1-6 0zV7\" /> <path d=\"M7 21h10\" />",
"scissors": "<circle cx=\"6\" cy=\"6\" r=\"3\" /> <path d=\"M8.12 8.12 12 12\" /> <path d=\"M20 4 8.12 15.88\" /> <circle cx=\"6\" cy=\"18\" r=\"3\" /> <path d=\"M14.8 14.8 20 20\" />",
"scroll-text": "<path d=\"M15 12h-5\" /> <path d=\"M15 8h-5\" /> <path d=\"M19 17V5a2 2 0 0 0-2-2H4\" /> <path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\" />",
"settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />",
"shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />",
"shield-alert": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"M12 8v4\" /> <path d=\"M12 16h.01\" />",
"shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />",
"shield-off": "<path d=\"m2 2 20 20\" /> <path d=\"M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71\" /> <path d=\"M9.309 3.652A12.3 12.3 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a10 10 0 0 1-.08 1.264\" />",
"ship": "<path d=\"M12 2v2\" /> <path d=\"M12 9.189V13\" /> <path d=\"M19 12V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6\" /> <path d=\"M19.38 19A11.6 11.6 0 0 0 21 13l-8.188-3.639a2 2 0 0 0-1.624 0L3 13.001a11.6 11.6 0 0 0 2.81 7.76\" /> <path d=\"M2 20c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\" />",
"shirt": "<path d=\"M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23\" />",
"shopping-bag": "<path d=\"M16 10a4 4 0 0 1-8 0\" /> <path d=\"M3.103 6.034h17.794\" /> <path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" />",
"shopping-cart": "<path d=\"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18\" /> <path d=\"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25\" /> <circle cx=\"18\" cy=\"20\" r=\"2\" /> <circle cx=\"8\" cy=\"20\" r=\"2\" />",
"smartphone": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path d=\"M12 18h.01\" />",
"smile": "<path d=\"M15 10V9\" /> <path d=\"M16.472 15a6 6 0 0 1-8.943 0\" /> <path d=\"M9 10V9\" /> <circle cx=\"12\" cy=\"12\" r=\"10\" />",
"sofa": "<path d=\"M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3\" /> <path d=\"M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /> <path d=\"M4 18v2\" /> <path d=\"M20 18v2\" /> <path d=\"M12 4v9\" />",
"sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />",
"spray-can": "<path d=\"m12 19 8-3\" /> <path d=\"M14 6h-2\" /> <path d=\"M18 8.172V5a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3.172\" /> <path d=\"m20 11-8 3\" /> <path d=\"M20 20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3z\" /> <path d=\"M4 10h.01\" /> <path d=\"M4 2h.01\" /> <path d=\"M4 6h.01\" /> <path d=\"M8 4h.01\" /> <path d=\"M8 8h.01\" />",
"star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z\" />",
"stethoscope": "<path d=\"M11 2v2\" /> <path d=\"M5 2v2\" /> <path d=\"M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1\" /> <path d=\"M8 15a6 6 0 0 0 12 0v-3\" /> <circle cx=\"20\" cy=\"10\" r=\"2\" />",
"store": "<path d=\"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5\" /> <path d=\"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244\" /> <path d=\"M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05\" />",
"sun": "<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />",
"sunrise": "<path d=\"M12 3v6\" /> <path d=\"M16 17a4 4 0 0 0-8 0\" /> <path d=\"m19.07 9.93-1.41 1.41\" /> <path d=\"M2 17h2\" /> <path d=\"M20 17h2\" /> <path d=\"M22 21H2\" /> <path d=\"m4.93 9.93 1.41 1.41\" /> <path d=\"m9 6 3-3 3 3\" />",
"swords": "<path d=\"m13 19 6-6\" /> <path d=\"M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5\" /> <path d=\"m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586\" /> <path d=\"m16 16 4 4\" /> <path d=\"m19 21 2-2\" /> <path d=\"m5 14 4 4\" /> <path d=\"m5 21-2-2\" /> <path d=\"M7.5 16.5 4 20\" />",
"target": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <circle cx=\"12\" cy=\"12\" r=\"6\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" />",
"tent": "<path d=\"M3.5 21 14 3\" /> <path d=\"M20.5 21 10 3\" /> <path d=\"M15.5 21 12 15l-3.5 6\" /> <path d=\"M2 21h20\" />",
"thermometer": "<path d=\"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0\" />",
"ticket": "<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\" /> <path d=\"M13 5v2\" /> <path d=\"M13 17v2\" /> <path d=\"M13 11v2\" />",
"train-front": "<path d=\"M8 3.1V7a4 4 0 0 0 8 0V3.1\" /> <path d=\"m9 15-1-1\" /> <path d=\"m15 15 1-1\" /> <path d=\"M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z\" /> <path d=\"m8 19-2 3\" /> <path d=\"m16 19 2 3\" />",
"trees": "<path d=\"M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0\" /> <path d=\"M7 16v6\" /> <path d=\"M13 19v3\" /> <path d=\"M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5\" />",
"trending-down": "<path d=\"M16 17h6v-6\" /> <path d=\"m22 17-8.5-8.5-5 5L2 7\" />",
"trending-up": "<path d=\"M16 7h6v6\" /> <path d=\"m22 7-8.5 8.5-5-5L2 17\" />",
"triangle": "<path d=\"M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z\" />",
"trophy": "<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\" /> <path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\" /> <path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\" /> <path d=\"M4 22h16\" /> <path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\" /> <path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\" />",
"truck": "<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /> <path d=\"M15 18H9\" /> <path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /> <circle cx=\"17\" cy=\"18\" r=\"2\" /> <circle cx=\"7\" cy=\"18\" r=\"2\" />",
"tv": "<path d=\"m17 2-5 5-5-5\" /> <rect width=\"20\" height=\"15\" x=\"2\" y=\"7\" rx=\"2\" />",
"umbrella": "<path d=\"M12 13v7a2 2 0 0 0 4 0\" /> <path d=\"M12 2v2\" /> <path d=\"M20.992 13a1 1 0 0 0 .97-1.274 10.284 10.284 0 0 0-19.923 0A1 1 0 0 0 3 13z\" />",
"upload": "<path d=\"M12 3v12\" /> <path d=\"m17 8-5-5-5 5\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />",
"user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle cx=\"12\" cy=\"7\" r=\"4\" />",
"user-cog": "<path d=\"M10 15H6a4 4 0 0 0-4 4v2\" /> <path d=\"m14.305 16.53.923-.382\" /> <path d=\"m15.228 13.852-.923-.383\" /> <path d=\"m16.852 12.228-.383-.923\" /> <path d=\"m16.852 17.772-.383.924\" /> <path d=\"m19.148 12.228.383-.923\" /> <path d=\"m19.53 18.696-.382-.924\" /> <path d=\"m20.772 13.852.924-.383\" /> <path d=\"m20.772 16.148.924.383\" /> <circle cx=\"18\" cy=\"15\" r=\"3\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />",
"user-minus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />",
"user-plus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\" /> <line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />",
"users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />",
"utensils": "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" /> <path d=\"M7 2v20\" /> <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />",
"wallet": "<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />",
"warehouse": "<path d=\"M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11\" /> <path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z\" /> <path d=\"M6 13h12\" /> <path d=\"M6 17h12\" />",
"watch": "<path d=\"M12 10v2.2l1.6 1\" /> <path d=\"m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05\" /> <path d=\"m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05\" /> <circle cx=\"12\" cy=\"12\" r=\"6\" />",
"wrench": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\" />",
"x": "<path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" />",
"zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\" />"
};
/* ==== ui/sanat.js ==== */
/* Çizimler: banknot deseni, portre, işletme ve mülk cepheleri, araçlar. Tamamı kodla üretilir. */
(function (SM) {
  const Z = (SM.sanat = {}), bellek = {};
  const NOT = [['#3a475c', '#1f2937'], ['#24616b', '#12333f'], ['#2b6a50', '#123629'], ['#1b7a58', '#0a3b2e'], ['#2a5c98', '#132a4d'], ['#3d4b9c', '#1a1f4f'], ['#7a3550', '#3a1428'], ['#7d6224', '#33270c'], ['#23262d', '#08090c'], ['#b88d33', '#5d420e']];
  Z.notRenk = (a) => NOT[a];
  /* Guilloche: aşama yükseldikçe desen yoğunlaşır */
  Z.gilos = (a) => {
    if (bellek['g' + a]) return bellek['g' + a];
    const c = NOT[a], g = a >= 7 ? '#f0d79a' : '#ffffff'; let s = '';
    /* Faz kaydırmalı dalgalı halkalar: gerçek banknotlardaki ince gül deseni */
    const gul = (cx, cy, R, n, genlik, kat, op, ol = 1) => { for (let j = 0; j < kat; j++) { let p = ''; for (let i = 0; i <= 240; i++) { const t = (i / 240) * Math.PI * 2, r = R * (0.62 + 0.38 * (j / kat)) + genlik * Math.sin(n * t + j * 0.62) * (0.5 + j / kat); p += (i ? 'L' : 'M') + (cx + r * Math.cos(t) * ol).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); } s += `<path d="${p}Z" opacity="${op}"/>`; } };
    gul(312, 88, 104, 12 + a, 9 + a * 0.6, 9, 0.2, 1.08); gul(312, 88, 152, 24, 7, 5, 0.1, 1.2); gul(70, 92, 62, 9 + a, 7, 5 + (a >> 1), 0.09, 1.5);
    for (let j = 0; j < 5 + (a >> 1); j++) { let p = ''; for (let x = -4; x <= 404; x += 5) p += (x < 0 ? 'M' : 'L') + x + ' ' + (178 + Math.sin(x / (19 + a) + j * 0.55) * (13 - j) + Math.sin(x / 47) * 8).toFixed(1); s += `<path d="${p}" opacity="${0.12 + j * 0.02}"/>`; }
    return (bellek['g' + a] = `<svg class="gil" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ng${a}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="400" height="220" fill="url(#ng${a})"/><g fill="none" stroke="${g}" stroke-width=".8">${s}</g><rect x="6" y="6" width="388" height="208" rx="12" fill="none" stroke="${g}" stroke-opacity=".28"/></svg>`);
  };
  Z.TEN = ['#f1c7a3', '#dfa878', '#b97b50', '#7c4c31']; Z.SAC = ['#2b2320', '#5b3a24', '#a8743c', '#8b8f99'];
  Z.SACAD = ['Kısa', 'Uzun', 'Kıvırcık', 'Topuz', 'Başörtülü', 'Dökülmüş'];
  Z.portre = (o, a) => {
    const t = Z.TEN[o.ten % 4], sr = Z.SAC[(o.sac >> 3) % 4], st = (o.sac & 7) % 6, g = '#0002';
    const sacA = [``, `<path d="M28 52Q26 22 50 21 74 22 72 52L76 92H62V60H38V92H24Z" fill="${sr}"/>`, `<circle cx="50" cy="39" r="25" fill="${sr}"/><circle cx="29" cy="50" r="9" fill="${sr}"/><circle cx="71" cy="50" r="9" fill="${sr}"/>`, `<circle cx="50" cy="17" r="9" fill="${sr}"/>`, `<path d="M22 100Q22 22 50 20 78 22 78 100Z" fill="#3f7f86"/>`, ``][st];
    const sacO = [`<path d="M31 48Q28 23 51 23 73 23 69 48 66 36 56 35 40 37 31 48Z" fill="${sr}"/>`, `<path d="M31 52Q29 24 50 24 71 24 69 52 68 38 52 33 40 40 31 52Z" fill="${sr}"/>`, `<path d="M31 46Q31 28 50 28 69 28 69 46 62 36 50 37 38 36 31 46Z" fill="${sr}"/>`, `<path d="M31 47Q31 25 50 25 69 25 69 47 62 33 50 33 38 33 31 47Z" fill="${sr}"/>`, `<path d="M50 24Q29 25 30 56 31 76 50 84 69 76 70 56 71 25 50 24ZM50 31Q65 32 65 52 64 70 50 75 36 70 35 52 35 32 50 31Z" fill="#4d959c" fill-rule="evenodd"/>`, `<path d="M31 50Q30 38 33 35L34 48ZM69 50Q70 38 67 35L66 48Z" fill="${sr}"/>`][st];
    const giysi = a < 1 ? `<path d="M10 130Q12 94 40 88L50 96 60 88Q88 94 90 130Z" fill="#8a94a6"/>` : a < 3 ? `<path d="M10 130Q12 94 40 87L50 98 60 87Q88 94 90 130Z" fill="#5d8fc4"/><path d="M40 87L50 99 43 106 36 90ZM60 87L50 99 57 106 64 90Z" fill="#7aa9da"/>` : (() => { const ck = a < 5 ? '#39506f' : a < 7 ? '#1d2c4a' : a < 9 ? '#15171d' : '#3a2c0c', kr = a < 5 ? '' : `<path d="M47 98H53L55 104 52 130H48L45 104Z" fill="${a < 7 ? '#a13a45' : '#cfa64d'}"/>`; return `<path d="M8 130Q10 94 40 87L50 96 60 87Q90 94 92 130Z" fill="${ck}"/><path d="M40 87L50 128 60 87 50 95Z" fill="#f3f5f8"/>${kr}<path d="M40 86L34 100 41 104 38 108 50 130 42 100ZM60 86L66 100 59 104 62 108 50 130 58 100Z" fill="${a >= 9 ? '#d9b25f' : ck}" stroke="#fff2" stroke-width=".8"/>${a >= 7 ? `<path d="M70 108l9-3 1 6-9 2z" fill="#e7cf93"/>` : ''}`; })();
    return `<svg viewBox="0 0 100 130" width="100%" height="100%" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Karakter portresi"><rect width="100" height="130" fill="#cfdae8"/><rect width="100" height="130" fill="#20406a" opacity=".35"/><g transform="translate(0 4)">${sacA}${giysi}${st === 4 ? '<path d="M30 76Q50 100 70 76L76 100Q50 112 24 100Z" fill="#4d959c"/>' : `<path d="M41 72H59V88L50 97 41 88Z" fill="${t}"/><path d="M41 76Q50 86 59 76V80Q50 90 41 80Z" fill="${g}"/>`}<path d="M32 46Q32 28 50 28 68 28 68 46 68 66 60 74 50 82 40 74 32 66 32 46Z" fill="${t}"/>${st === 4 ? '' : `<circle cx="31.5" cy="53" r="4.5" fill="${t}"/><circle cx="68.5" cy="53" r="4.5" fill="${t}"/>`}${sacO}<circle cx="42" cy="52" r="2.1" fill="#1d2026"/><circle cx="58" cy="52" r="2.1" fill="#1d2026"/><path d="M37.500 46.500Q42 44 46 46.500M54 46.500Q58 44 62.500 46.500" stroke="${st === 4 ? '#4a372c' : sr}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M50 53L48.500 60H51.500" stroke="#0004" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M43 66Q50 ${a > 1 ? 72 : 69.5} 57 66" stroke="#7b2f2f" stroke-width="2" fill="none" stroke-linecap="round"/></g></svg>`;
  };

  /* Cepheler */
  const pen = (x, y, w, h, nx, ny, r, dol = 0.6, sd = 1) => { let s = ''; const gw = w / nx, gh = h / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const l = ((i * 7 + j * 13 + sd * 5 + ((i * j) % 5) * 3) % 10) / 10 < dol; s += `<rect x="${(x + i * gw + gw * 0.18).toFixed(1)}" y="${(y + j * gh + gh * 0.2).toFixed(1)}" width="${(gw * 0.64).toFixed(1)}" height="${(gh * 0.6).toFixed(1)}" fill="${l ? r : '#0d1726'}" opacity="${l ? 0.92 : 0.55}"/>`; } return s; };
  const koyu = (h, k) => { const n = parseInt(h.slice(1), 16); return 'rgb(' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k)).join() + ')'; };
  const KIND = {
    dukkan: (c, ik) => `<rect x="92" y="22" width="136" height="88" fill="${koyu(c, 0.42)}"/>${pen(96, 24, 128, 24, 6, 1, '#ffd98a', 0.5)}<rect x="84" y="50" width="152" height="60" rx="2" fill="${koyu(c, 0.7)}"/><rect x="94" y="72" width="88" height="34" fill="#ffe2a0"/><path d="M94 96h88v10H94z" fill="#0003"/><path d="M123 72v34M152 72v34" stroke="${koyu(c, 0.7)}" stroke-width="2.500"/><rect x="194" y="70" width="28" height="40" fill="#ffcf7a"/><path d="M208 70v40" stroke="${koyu(c, 0.7)}" stroke-width="2"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${80 + i * 16} 56h16l1 13a8.500 7 0 0 1-17 0z" fill="${i % 2 ? '#f4efe4' : c}"/>`).join('')}<rect x="80" y="53" width="160" height="5" fill="${koyu(c, 0.55)}"/>${ik(146, 24, '#fff')}`,
    garaj: (c, ik) => `<path d="M64 46L160 26 256 46V110H64Z" fill="${koyu(c, 0.6)}"/><path d="M60 48L160 26 260 48" fill="none" stroke="${c}" stroke-width="5"/>${[76, 136, 196].map((x, i) => `<rect x="${x}" y="66" width="48" height="44" fill="${i === 1 ? '#ffe2a0' : '#d7dfe9'}"/><path d="M${x} 75h48M${x} 84h48${i === 1 ? '' : `M${x} 93h48M${x} 102h48`}" stroke="#0003" stroke-width="1.5"/>`).join('')}${ik(146, 36, '#fff')}`,
    ofis: (c, ik) => `<path d="M112 12h96v98h-96z" fill="${koyu(c, 0.55)}"/><path d="M208 34h44v76h-44z" fill="${koyu(c, 0.38)}"/><path d="M76 48h36v62H76z" fill="${koyu(c, 0.4)}"/>${pen(114, 30, 92, 66, 8, 7, '#bfe3ff', 0.66)}${pen(210, 38, 40, 68, 3, 7, '#ffe2a0', 0.5, 2)}${pen(78, 52, 32, 54, 3, 5, '#ffe2a0', 0.4, 3)}<rect x="146" y="96" width="28" height="14" fill="#ffe2a0"/>${ik(148, 12, '#fff', 0.75)}`,
    fabrika: (c, ik) => `<path d="M222 12h12v98h-12zM240 24h11v86h-11z" fill="${koyu(c, 0.8)}"/><path d="M222 18h12v5h-12zM240 30h11v5h-11z" fill="#d8574b"/><path d="M60 110V58l34-18v18l34-18v18l34-18v18l34-18v70Z" fill="${koyu(c, 0.62)}"/><path d="M94 58V44L70 57zM128 58V44l-24 13zM162 58V44l-24 13zM196 58V44l-24 13z" fill="#ffe2a0"/><rect x="196" y="62" width="64" height="48" fill="${koyu(c, 0.45)}"/>${pen(198, 66, 60, 24, 5, 2, '#ffe2a0', 0.6)}<path d="M70 82h34v28H70zM114 82h34v28h-34z" fill="#1a2433"/><path d="M158 72h28v28h-28z" fill="${c}"/>${ik(160, 74, '#fff', 0.85)}<g fill="#fff" opacity=".13"><circle cx="232" cy="6" r="9"/><circle cx="246" cy="-1" r="12"/></g>`,
    otel: (c, ik) => `<path d="M86 18h148v92H86z" fill="${koyu(c, 0.62)}"/><path d="M80 14h160v6H80z" fill="${c}"/>${pen(90, 38, 140, 52, 10, 4, '#ffdf98', 0.72)}<path d="M134 88h52l6 8h-64z" fill="${c}"/><rect x="142" y="96" width="36" height="14" fill="#ffe9b8"/>${ik(148, 17, '#fff', 0.75)}`,
    apartman: (c, ik, s) => `<path d="M108 20h104v90H108z" fill="${koyu(c, 0.6)}"/><path d="M104 16h112v6H104z" fill="${koyu(c, 0.85)}"/>${pen(112, 26, 96, 66, 5, 4, '#ffdf98', 0.6, s)}<rect x="150" y="94" width="20" height="16" fill="#ffe2a0"/>`,
    ev: (c) => `<path d="M96 60L160 26 224 60Z" fill="${c}"/><path d="M106 60h108v50H106z" fill="${koyu(c, 0.65)}"/>${pen(112, 66, 96, 22, 4, 1, '#ffdf98', 0.9)}<rect x="150" y="86" width="20" height="24" fill="#5b3a24"/><path d="M190 32h10v18h-10z" fill="${koyu(c, 0.8)}"/><g fill="#1f5f48"><circle cx="78" cy="94" r="15"/><circle cx="242" cy="96" r="13"/></g>`,
    villa: (c) => `<path d="M70 62h104v48H70z" fill="#d9dee6"/><path d="M150 40h92v70h-92z" fill="#eef1f5"/><path d="M144 36h104v6H144zM64 58h86v6H64z" fill="${koyu(c, 0.8)}"/><path d="M78 70h62v28H78zM160 50h72v20h-72zM160 78h40v26h-40z" fill="#ffe2a0"/><path d="M98 70v28M120 70v28M196 50v20M180 78v26" stroke="#8b94a3" stroke-width="1.500"/><path d="M56 106h100v5H56z" fill="#4fc0e6"/><g fill="#1f5f48"><circle cx="50" cy="94" r="13"/><circle cx="264" cy="92" r="16"/></g>`,
    avm: (c, ik) => `<path d="M40 50h240v60H40z" fill="${koyu(c, 0.5)}"/><path d="M128 28h64v82h-64z" fill="${koyu(c, 0.8)}"/><path d="M134 46h52v64h-52z" fill="#cdeaff"/><path d="M134 62h52M134 78h52M134 94h52M160 46v64" stroke="${koyu(c, 0.6)}" stroke-width="2"/>${pen(44, 56, 80, 24, 4, 1, '#ffdf98', 0.9)}${pen(196, 56, 80, 24, 4, 1, '#ffb7a0', 0.9)}${pen(44, 84, 80, 26, 3, 1, '#bfe3ff', 0.9)}${pen(196, 84, 80, 26, 3, 1, '#ffe2a0', 0.9)}${ik(149, 27, '#fff', 0.7)}`,
    gokdelen: (c) => `<path d="M140 18L160 2 180 18V110H140Z" fill="${koyu(c, 0.6)}"/><path d="M160 2V-8" stroke="#fff" stroke-width="1.500"/>${pen(142, 20, 36, 88, 4, 13, '#bfe3ff', 0.7)}<path d="M104 46h30v64h-30zM188 36h32v74h-32z" fill="${koyu(c, 0.4)}"/>${pen(106, 50, 26, 58, 3, 8, '#ffdf98', 0.5, 2)}${pen(190, 40, 28, 68, 3, 9, '#ffdf98', 0.5, 4)}`,
  };
  Z.cephe = (tur, renk, ikon, ek = 0, sonuk = false) => {
    const k = tur + renk + ikon + Math.min(5, ek) + sonuk; if (bellek[k]) return bellek[k]; const ik = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s * 1.15})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SM.IK[ikon] || ''}</g>`;
    let ark = ''; const n = 9; for (let i = 0; i < n; i++) { const h = 22 + ((i * 37) % 41), x = i * 46 - 40; ark += `<rect x="${x}" y="${110 - h}" width="38" height="${h}" fill="#1a2a47"/>` + (i < 2 + Math.min(5, ek) * 1.4 ? pen(x + 3, 112 - h, 32, h - 4, 4, Math.max(2, Math.round(h / 12)), '#e9c877', 0.35, i) : ''); }
    return (bellek[k] = `<svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"${sonuk ? ' style="filter:grayscale(.9) brightness(.6)"' : ''}><rect x="-40" y="-40" width="400" height="200" fill="#14233f"/><rect x="-40" y="58" width="400" height="60" fill="#1d3357"/><circle cx="292" cy="50" r="8" fill="#f3e3b5" opacity=".9"/>${ark}${(KIND[tur] || KIND.dukkan)(renk, ik, ek)}<path d="M-40 110h400v30H-40z" fill="#0c1626"/><path d="M-40 110h400" stroke="#2c4468" stroke-width="1.500"/></svg>`);
  };
  /* Araçlar */
  const tk = (x, r = 10) => `<circle cx="${x}" cy="62" r="${r}" fill="#10151d"/><circle cx="${x}" cy="62" r="${r * 0.5}" fill="#aab4c3"/>`, ct = (d) => `<path d="${d}" fill="#bfe3ff"/>`;
  const AR = {
    bisiklet: '<g fill="none" stroke="#35c48f" stroke-width="3.500" stroke-linejoin="round"><circle cx="48" cy="54" r="16" stroke="#aab4c3"/><circle cx="112" cy="54" r="16" stroke="#aab4c3"/><path d="M48 54L64 30H100L80 54H48M64 30L80 54M100 30L112 54M96 22h10l-6 8M58 26h12"/></g>',
    motosiklet: tk(44, 14) + tk(116, 14) + '<path d="M44 62L64 40h26l10-12h12l-6 8 10 26-22-8-12 12H66z" fill="#c9483f"/><path d="M52 34h30l-6 8H60z" fill="#20262f"/>',
    ikinciel: '<path d="M18 60V46l22-6 14-16h42l18 16 26 6v14z" fill="#7f8ea3"/>' + ct('M46 40l12-12h16v12zM78 28h16l14 12H78z') + tk(46) + tk(112),
    otomobil: '<path d="M12 60V46l24-5 18-17h46l22 17 24 5q4 2 4 8v6z" fill="#3d74b8"/>' + ct('M42 41l15-13h20v13zM81 28h16l17 13H81z') + tk(42) + tk(116),
    spor: '<path d="M8 60l2-12 30-6 26-14h30l26 14 28 5 4 13z" fill="#cf3f3a"/>' + ct('M50 42l18-11h10v11zM82 31h12l17 11H82z') + tk(38) + tk(122),
    super: '<path d="M4 60l3-8 36-10 28-12h22l34 16 27 6 2 8z" fill="#e0a92e"/>' + ct('M52 43l22-10h14l22 10z') + '<path d="M6 44h22v3H6z" fill="#20262f"/>' + tk(36, 11) + tk(124, 11),
    yat: '<path d="M6 48h148l-16 20H24z" fill="#f1f4f8"/><path d="M36 48l8-14h66l14 14zM56 34l6-11h32l8 11z" fill="#dbe3ec"/>' + ct('M46 44l5-7h56l7 7zM64 32l3-6h24l4 6z') + '<path d="M0 68h160v4H0z" fill="#3d8fc4"/>',
    jet: '<path d="M10 46q4-8 24-8h82q26 2 34 10-8 8-34 8H34Q14 56 10 46z" fill="#f1f4f8"/><path d="M14 40L6 18h12l18 20zM66 52L44 72h14l36-20z" fill="#c9d3df"/><path d="M18 38h22v7H22z" fill="#dcb766"/>' + ct('M128 41l12 5h-12zM60 43h5v4h-5zM72 43h5v4h-5zM84 43h5v4h-5zM96 43h5v4h-5z'),
  };
  Z.arac = (id) => `<svg viewBox="0 0 160 78" width="104" height="52" aria-hidden="true">${AR[id] || ''}</svg>`;
})(globalThis.SM);
