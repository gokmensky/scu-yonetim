/* SCU Okul Yönetim Sistemi — İSG modülü: Sivil savunma planı sekmesi.
   Bu dosyada plan içeriği yoktur; plan S.sivil içinde (İSG verisiyle birlikte) saklanır.
   İSG modülünün kapsamında (S, U, V, kaydet, ciz, esc, toast, onay, pdfVer, dosyaKaydet, nrm, trUp) çalışır. */
(function () {
  const SERV_SIVIL = ["kontrol", "itfaiye", "kurtarma", "ilkyardim", "emniyet", "sosyal", "teknik"];
  const SERV_AD = { kontrol: "Kontrol merkezi ve karargah", itfaiye: "İtfaiye", kurtarma: "Kurtarma", ilkyardim: "İlk yardım", emniyet: "Emniyet ve kılavuz", sosyal: "Sosyal yardım", teknik: "Teknik onarım" };
  const PLAN = {
    sivil: { ad: "Sivil savunma planı", kapak: "SİVİL SAVUNMA PLANI", dosya: "sivil/plan.json", gom: "plan", dad: "Sivil_Savunma", esle: { itfaiye: "sondurme", kurtarma: "kurtarma", ilkyardim: "ilkyardim", emniyet: "koruma" }, amir: "kontrol", ay: 8, ayAd: "Eylül", gruplar: ["komisyon", "siginak", "onay", "protokol"], kis: "SS", grupAd: "servis", sablon: "zon2027", sablonAd: "Zonguldak İl MEM Lise Sivil Savunma Planı şablonu (2027)" },
    sabotaj: { ad: "Sabotajlara karşı koruma planı", kapak: "SABOTAJLARA KARŞI KORUMA PLANI", dosya: "sivil/sabotaj.json", gom: "sabotaj", dad: "Sabotaj_Koruma", esle: { fiziki: "koruma" }, amir: "amir", ay: 1, ayAd: "Şubat", gruplar: ["onay"], kis: "SB", grupAd: "grup" },
    yangin: { ad: "Yangın önleme ve söndürme iç düzenlemesi", kapak: "YANGIN ÖNLEME VE SÖNDÜRME İÇ DÜZENLEMESİ", dosya: "sivil/yangin.json", gom: "yangin", dad: "Yangin_Ic_Duzenleme", esle: { sondurme: "sondurme", kurtarma: "kurtarma", koruma: "koruma", ilkyardim: "ilkyardim" }, amir: "amir", ay: 8, ayAd: "Eylül", gruplar: ["onay", "protokol"], kis: "YD", grupAd: "ekip", sablon: "zon2027", gizli: false, sablonAd: "Zonguldak İl MEM Yangın Söndürme İç Düzenleme Talimatı şablonu (2027)" }
  };
  const ISG_AD = { sondurme: "Söndürme", kurtarma: "Kurtarma", ilkyardim: "İlk yardım", koruma: "Koruma" };
  const SU = window.__svU || (window.__svU = { alt: "sayfa", sid: "", ara: "", yuk: false });
  const PK = () => (SU.plan === "sabotaj" || SU.plan === "yangin" ? SU.plan : "sivil");
  const PT = () => PLAN[PK()];
  const D = () => S[PK()];
  const SV = () => Object.keys((D() && D().servis) || {});
  const E = s => esc(s == null ? "" : s);
  const TU = s => (typeof trUp === "function" ? trUp(s) : String(s || "").toLocaleUpperCase("tr-TR"));
  const NR = s => String(s || "").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
  const GOM = (() => { try { return window.parent && window.parent.__svGomulu || window.__svGomulu || null; } catch (e) { return null; } })();
  const resimUrl = f => { if (GOM && GOM.resim && GOM.resim[f]) return GOM.resim[f]; try { return new URL("sivil/" + f, document.baseURI).href; } catch (e) { return "sivil/" + f; } };
  const AN = s => String(s || "").toLocaleLowerCase("tr-TR").replace(/[^a-zçğıöşüâîû]/g, "");
  let EKRAN = false;
  const ogrMu = g => /öğrenci/i.test(g || "");
  function persDurum(ad, gorev) {
    if (!ad) return "";
    if (ogrMu(gorev)) { if (!SU.ogr || !SU.ogr.size) return ""; return SU.ogr.has(AN(ad)) ? "" : "ogryok"; }
    if (!SU.pers || !SU.pers.size) return ""; const x = SU.pers.get(AN(ad)); return !x ? "yok" : x.ayr ? "ayrildi" : "";
  }
  const DURUM_AD = { yok: "Personel listesinde yok", ayrildi: "Görevden ayrılmış", ogryok: "Güncel öğrenci listesinde yok (mezun / ayrılmış olabilir)" };
  /* güncel öğrenci listesi: dijital panonun Drive tablosundaki DOGUMGUNLERI sayfası */
  function jsonp(url) {
    return new Promise((ok, red) => {
      const cb = "__svj" + Math.random().toString(36).slice(2), sc = document.createElement("script");
      const bit = (f, v) => { clearTimeout(t); try { delete window[cb]; } catch (e) { } sc.remove(); f(v); };
      window[cb] = d => bit(ok, d); sc.onerror = () => bit(red, new Error("Drive tablosuna ulaşılamadı"));
      const t = setTimeout(() => bit(red, new Error("Drive tablosu yanıt vermedi")), 15000);
      sc.src = url.replace("{cb}", cb).replace("%7Bcb%7D", cb); document.head.appendChild(sc);
    });
  }
  async function ogrYukle() {
    try {
      const UST = window.parent, pn = await UST.__modVeri("pano"), id = pn && pn.durum && pn.durum.ayar && pn.durum.ayar.tabloId;
      if (!id) { SU.ogrHata = "Dijital pano tablosu tanımlı değil"; SU.ogr = new Map(); return; }
      const d = await jsonp("https://docs.google.com/spreadsheets/d/" + encodeURIComponent(id) + "/gviz/tq?sheet=DOGUMGUNLERI&headers=1&tqx=" + encodeURIComponent("out:json;responseHandler:{cb}") + "&_=" + Date.now());
      if (!d || d.status === "error" || !d.table) throw new Error("Tablo okunamadı");
      const lab = d.table.cols.map(c => AN(c.label || "")), iA = lab.findIndex(l => l.includes("adsoyad") || l === "ad"), iS = lab.findIndex(l => l.includes("sınıf") || l.includes("sinif")), iD = lab.findIndex(l => l.includes("doğum") || l.includes("dogum"));
      const hv = c => c ? (c.f != null && /^Date\(/.test(String(c.v)) ? c.f : c.v != null ? String(c.v) : "") : "";
      const M = new Map();
      d.table.rows.forEach(r => { const c = r.c || [], ad = hv(c[iA < 0 ? 0 : iA]).trim(), sn = hv(c[iS < 0 ? 1 : iS]).trim(); let dg = hv(c[iD < 0 ? 2 : iD]).trim();
        const m = /^Date\((\d+),(\d+),(\d+)/.exec(dg); if (m) dg = String(+m[3]).padStart(2, "0") + "/" + String(+m[2] + 1).padStart(2, "0") + "/" + m[1];
        if (ad && /^\d{1,2}\s*[\/\-.]?\s*[A-ZÇĞİÖŞÜ]{1,2}$/i.test(sn)) M.set(AN(ad), { ad, sinif: sn, dogum: dg.replace(/\./g, "/") }); });
      SU.ogr = M; SU.ogrHata = M.size ? "" : "Tabloda öğrenci bulunamadı";
    } catch (e) { SU.ogr = new Map(); SU.ogrHata = e.message; }
  }
  const adH = (ad, gorev) => { const d = EKRAN ? persDurum(ad, gorev) : ""; return d ? '<span class="svyok" title="' + DURUM_AD[d] + '">' + E(ad) + "</span>" : E(ad); };
  const isoTr = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : s || ""; };

  /* ---------- veri ---------- */
  function duzenle(d) {
    d.kurum = d.kurum || {}; d.sayilar = d.sayilar || {}; d.onay = d.onay || []; d.komisyon = d.komisyon || [];
    d.servis = d.servis || {}; if ((d.tur || "sivil") === "sivil") SERV_SIVIL.forEach(k => { d.servis[k] = d.servis[k] || { ad: SERV_AD[k], kisi: [] }; });
    Object.keys(d.servis).forEach(k => { d.servis[k].kisi = d.servis[k].kisi || []; }); d.guncelleme = d.guncelleme || [];
    d.siginak = d.siginak || []; d.protokol = d.protokol || []; d.sayfalar = d.sayfalar || []; d.basim = d.basim || {};
    d.sayfalar.forEach((p, i) => { if (!p.id) p.id = "s" + Date.now().toString(36) + i; });
    return d;
  }
  async function planYukle(zorla) {
    const pk = PK(), pt = PT();
    if (S[pk] && !zorla) return true;
    const kur = v => { S[pk] = duzenle(JSON.parse(JSON.stringify(v))); const yeni = !!S[pk].ilk; if (yeni) ilkDoldur(S[pk]); else hepsiBasildi(); kaydet(); return true; };
    if (GOM && GOM[pt.gom]) return kur(GOM[pt.gom].veri || GOM[pt.gom]);
    try {
      const r = await fetch(pt.dosya, { cache: "no-store" });
      if (!r.ok) return false;
      const j = await r.json(); const v = j && (j.veri || j); if (!v || !v.sayfalar) return false;
      return kur(v);
    } catch (e) { return false; }
  }
  function planAl(j) {
    const pk = PK(), v = j && (j.veri || (j.durum && j.durum[pk]) || j);
    if (!v || !Array.isArray(v.sayfalar) || (v.tur || "sivil") !== pk) { toast("Bu dosyada " + PT().ad.toLocaleLowerCase("tr-TR") + " bulunamadı."); return; }
    S[pk] = duzenle(JSON.parse(JSON.stringify(v))); if (S[pk].ilk) ilkDoldur(S[pk]); if (!Object.keys(S[pk].basim).length) hepsiBasildi(); kaydet(); ciz(); toast("Plan yüklendi: " + S[pk].sayfalar.length + " sayfa.");
  }
  /* sabotaj planı ilk açılışta: okul bilgileri sivil savunma planından, gruplar İSG ve sivil savunma ekiplerinden */
  function ilkDoldur(d) {
    const s = S.sivil, G = S.gorev || {}, ilk = k => (G[k] && G[k].kisi || []).filter(x => x.ad);
    if (s) { d.kurum = Object.assign({}, s.kurum || {}, d.kurum || {}); ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"].forEach(k => { if (d.sayilar[k] == null && s.sayilar && s.sayilar[k] != null) d.sayilar[k] = s.sayilar[k]; });
      d.onay.forEach(o => { const so = (s.onay || []).find(x => /müdürü$/i.test(x.unvan || "") && (AN(x.unvan) === AN(o.unvan) || AN(x.makam).slice(0, 4) === AN(o.makam).slice(0, 4))); if (so && !o.ad) o.ad = so.ad; }); }
    const isv = ilk("isveren")[0], vk = ilk("vekil")[0];
    if (isv && !d.kurum.mudurCep) d.kurum.mudurCep = isv.tel || "";
    if (isv && !d.kurum.mudurAd) d.kurum.mudurAd = isv.ad;
    if (d.servis.amir && !d.servis.amir.kisi.length && vk) d.servis.amir.kisi = [{ ad: vk.ad, gorev: d.tur === "yangin" ? "Koruma Amiri" : "Koruma ve Güvenlik Amiri", unvan: vk.unvan || "Müdür Yardımcısı", tel: vk.tel || "" }];
    const gAd = g => /yard/i.test(g || "") ? "Grup Başı Yrd." : /başkan/i.test(g || "") ? "Grup Başı" : "Üye";
    if (d.servis.fiziki && !d.servis.fiziki.kisi.length) d.servis.fiziki.kisi = ilk("koruma").map(x => ({ ad: x.ad, gorev: gAd(x.gorev), unvan: x.unvan || "", tel: x.tel || "" }));
    if (d.servis.teknik && !d.servis.teknik.kisi.length && s && s.servis && s.servis.teknik) d.servis.teknik.kisi = s.servis.teknik.kisi.filter(x => x.ad && !/öğrenci/i.test(x.gorev || "")).map((x, i) => ({ ad: x.ad, gorev: basMi(x.gorev) ? "Grup Başı" : "Üye", unvan: x.unvan || "", tel: "" }));
    if (d.tur === "yangin") {
      const yd = g => /yard/i.test(g || "") ? "Ekip Başı Yrd." : /başkan/i.test(g || "") ? "Ekip Başı" : "Ekip Personeli", sira = x => /yard/i.test(x.gorev || "") ? 1 : /başkan/i.test(x.gorev || "") ? 0 : 2;
      ["sondurme", "kurtarma", "koruma", "ilkyardim"].forEach(k => { if (d.servis[k] && !d.servis[k].kisi.length) d.servis[k].kisi = ilk(k).sort((a, b) => sira(a) - sira(b)).map(x => { const o = planda(x.ad); return { ad: x.ad, gorev: yd(x.gorev), adres: o.adres || "", isTel: (d.kurum && d.kurum.tel) || "", tel: x.tel || "" }; }); });
      if (s && !d.protokol.length) d.protokol = JSON.parse(JSON.stringify(s.protokol || []));
    }
    delete d.ilk;
  }

  /* ---------- işleme ---------- */
  const basMi = g => /başı|başkan|amiri|amir$/i.test(g || "") && !/yrd|yard/i.test(g || "");
  const ZK = { tali: "ilce", emniyet: "ilce", polis: "", mahalle: "", alan: "", mesaiKis: "mesai", mesaiYaz: "", siginak: "", siginakKap: "", yakitTup: "", emniyetTel: "", memTel: "", sicil: null };
  Object.keys(ZK).forEach(k => { if (ZK[k] === null) delete ZK[k]; });
  const rolu = g => { g = String(g || ""); return /takım/i.test(g) ? "takim" : /amir/i.test(g) && /yrd|yard/i.test(g) ? "amiry" : /amir/i.test(g) ? "amir" : /başı|başkan/i.test(g) && !/yrd|yard/i.test(g) ? "eb" : "p"; };
  function ekipSay(k) { const L = (D().servis[k] || {}).kisi || []; return Math.max(1, L.filter(x => rolu(x.gorev) === "eb").length); }
  function kurulusZ(k) {
    const L = (D().servis[k] || {}).kisi || [], c = { amir: 0, amiry: 0, takim: 0, eb: 0, p: 0 }; L.forEach(x => c[rolu(x.gorev)]++);
    const P = []; if (c.amir) P.push(c.amir + " Kişi Servis Amiri"); if (c.amiry) P.push(c.amiry + " kişi Servis Amir Yardımcısı"); if (c.takim) P.push(c.takim + " Kişi Takım Amiri"); if (c.eb) P.push(c.eb + " kişi Ekip Başı");
    return "**" + (P.length ? P.join(", ") + ", " : "") + c.p + " kişi ise Servis Personeli olarak toplam " + L.length + " kişi görevlendirilmiştir.**";
  }
  function kurulus(k) { if (D().sablon === "zon2027") return kurulusZ(k);
    const L = (D().servis[k] || {}).kisi || [], b = L.filter(x => basMi(x.gorev)).length, y = L.filter(x => /yrd|yard/i.test(x.gorev || "")).length, p = L.length - b - y;
    return (b ? b + " kişi Ekip Başı, " : "") + (y ? y + " kişi Ekip Başı Yardımcısı, " : "") + p + " kişi ise Servis Personeli olarak toplam " + L.length + " kişi görevlendirilmiştir.";
  }
  function deger(t) {
    const d = D(), K = d.kurum, a = t.split(":");
    if (a[0] === "k" && ZK[a[1]] !== undefined && !(K[a[1]] || "").trim()) return ZK[a[1]] ? K[ZK[a[1]]] || "[[……]]" : "[[……]]";
    if (a[0] === "k") { if (a[1] === "ilceBuyuk") return TU(K.ilce); if (a[1] === "okulBuyuk") return TU(K.okul); if (a[1] === "ilBuyuk") return TU(K.il);
      if (a[1] === "mudurAd") return K.mudurAd || mudur().ad || "[[……]]"; if (a[1] === "tarih") return d.tarih || "[[…/…/20…]]"; if (a[1] === "mudurEv" || a[1] === "mudurCep") return K[a[1]] || "[[……]]"; return K[a[1]] || ""; }
    if (a[0] === "say") {
      if (a[1] === "grup") return String(((d.servis[a[2]] || {}).kisi || []).length);
      const sy = d.sayilar, sn = k => parseInt(sy[k], 10) || 0;
      if (a[1] === "toplam") { const t = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"].reduce((x, k) => x + sn(k), 0); return t ? String(t) : "[[……]]"; }
      if (a[1] === "personel") { const t = sy.erkek || sy.kadin ? sn("erkek") + sn("kadin") : ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci"].reduce((x, k) => x + sn(k), 0); return t ? String(t) : "[[……]]"; }
      return sy[a[1]] != null && sy[a[1]] !== "" ? String(sy[a[1]]) : "[[……]]";
    }
    if (a[0] === "grup") { const x = ((d.servis[a[1]] || {}).kisi || [])[0]; return x ? x.ad + (x.unvan ? " (" + x.unvan + ")" : "") : "[[……]]"; }
    if (a[0] === "p") { const p = d.protokol[+a[1]] || {}; return p[a[2]] || ""; }
    if (a[0] === "yer" || a[0] === "saklama") return (d.servis[a[1]] || {})[a[0]] || "";
    if (a[0] === "kurulus") return kurulus(a[1]);
    if (a[0] === "yil") { const y = parseInt(d.donem, 10) || new Date().getFullYear(); return String(y + (+a[1] || 0)); }
    if (a[0] === "uye") return String(((d.servis[a[1]] || {}).kisi || []).length || "[[……]]");
    if (a[0] === "ekip") return String(ekipSay(a[1]));
    if (a[0] === "sayfasayisi") return String(d.sayfalar.length);
    if (a[0] === "donem") return d.donem || "";
    return null;
  }
  const satirIci = s => E(s.replace(/\{\{([^}]+)\}\}/g, (m, t) => { const v = deger(t); return v == null ? m : v; })).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[\[(.+?)\]\]/g, (m, x) => EKRAN ? '<mark class="svdog" title="Doğrulanması/doldurulması gereken bilgi">' + x + "</mark>" : x);
  const imzaKutu = (ad, unvan, ek, dis) => '<div class="svi"><div class="sva">' + (dis ? E(ad) : adH(ad)) + '</div><div>' + E(unvan) + "</div>" + (ek ? "<div>" + E(ek) + "</div>" : "") + "</div>";
  function mudur() { const d = D(); const k = d.komisyon.find(x => /başkan/i.test(x.gorev)) || d.komisyon[0]; if (k) return k; const K = d.kurum || {}; if (K.mudurAd) return { ad: K.mudurAd, unvan: "Okul Müdürü" }; const o = d.onay.find(x => /okul müdürü/i.test(x.unvan || "") && x.ad) || d.onay[0] || {}; return { ad: o.ad || "", unvan: o.unvan || "Okul Müdürü" }; }
  function telBul(x) { if (x.tel) return x.tel; const r = SU.pers && SU.pers.get(AN(x.ad)); return (r && r.p && r.p.tel) || ""; }
  /* EK-8: yangın söndürme malzemeleri — tüp, dolap ve merdiven sayıları Planlar bölümündeki işaretlerden */
  const EK8 = [["YANGIN SÖNDÜRME CİHAZLARI ( Kuru Kimyevi Toz 6 kg.’lık)", "ext"], ["YANGIN SÖNDÜRME CİHAZLARI ( CO2 ( 5kg.’ lık) )"], ["YANGIN SÖNDÜRME CİHAZLARI ( Köpük ( 6 kg’lık) )"], ["YANGIN SÖNDÜRME CİHAZLARI ( Halo Karbon yangın tüpü )"], ["YANGIN SÖNDÜRME CİHAZLARI (Arabalı 50 kg KKT Toz)"], ["Hortumlu Sulu Yangın Dolabı", "hose"], ["Yangın Merdiveni", "ladder"], ["Yangın Alarm Butonu"], ["Yangın Alarm Zili"], ["Duman Algılama Sensörü"], ["Gaz Algılama Sensörü"], ["Afet ve Acil Durum Ekipman (Ekip Teçhizat ) Dolabı"], ["Otomatik Yağmurlama(Su Sisi) Tesisatı"], ["Havagazı Anahtarı (Havagazı Varsa)"], ["Davlumbaz otomatik söndürme sistemi"]];
  function isaretler() { try { return (window.parent.__planIsaretler && window.parent.__planIsaretler()) || []; } catch (e) { return []; } }
  function ek8Oto(tur) {
    const L = isaretler().filter(x => x.kind === tur); if (!L.length) return null; const B = binaListe(), M = new Map();
    L.forEach(x => { const b = B.find(y => y.k === x.b) || { ad: x.b, floors: [] }, f = (b.floors.find(y => y[0] === x.f) || [x.f, x.f])[1]; const k = b.ad + "|" + f; M.set(k, (M.get(k) || 0) + 1); });
    const yer = []; let son = ""; [...M].forEach(([k, n]) => { const [b, f] = k.split("|"); yer.push((b !== son ? b + " " : "") + f.toLocaleLowerCase("tr-TR") + " (" + n + ")"); son = b; });
    return { mevcut: L.length, yer: yer.join(", ") };
  }
  function ek8Satirlar() { const d = D(), V = d.ek8 || {}; return EK8.map((r, i) => { const v = V[i] || {}, o = r[1] ? ek8Oto(r[1]) : null, mev = (v.mevcut || "").trim() || (o ? String(o.mevcut) : ""), kad = (v.kadro || "").trim() || mev, yer = (v.yer || "").trim() || (o ? o.yer : "");
    const ih = (+kad && +mev >= 0 && !isNaN(+mev)) ? Math.max(0, +kad - +mev) : ""; return { ad: r[0], kadro: kad, mevcut: mev, ihtiyac: ih === "" ? "-" : ih ? String(ih) : "-", yer, oto: !!o, var: !!(mev || kad) }; }); }
  function ek8Tablo() { const L = ek8Satirlar().filter(x => x.var); if (!L.length) return '<p class="bos">[Planlar bölümünde yangın tüpü/dolabı işaretlenmemiş; Kurum ve plan bilgileri → EK-8 bölümünden girin.]</p>';
    return tablo(L.map(x => [E(x.ad), '<div style="text-align:center">' + E(x.kadro) + "</div>", '<div style="text-align:center">' + E(x.mevcut) + "</div>", '<div style="text-align:center">' + E(x.ihtiyac) + "</div>", E(x.yer) || (EKRAN ? '<mark class="svdog">yeri yazılmamış</mark>' : "")]), ["CİNSİ", "KADRO", "MEVCUT", "İHTİYAÇ", "BULUNDUĞU YERLER"]); }
  /* ekip listesi: önce planın kendi servisi (kullanıcının düzenlediği), yoksa sivil savunma planı, en son İSG ekibi */
  function ekipL(isg, sv) { const d = D(), dolu = L => (L || []).filter(x => x && x.ad);
    let a = dolu((d.servis[isg] || {}).kisi); if (!a.length && sv) a = dolu((d.servis[sv] || {}).kisi);
    if (!a.length && sv && S.sivil && S.sivil !== d && S.sivil.servis) a = dolu((S.sivil.servis[sv] || {}).kisi);
    if (!a.length) a = dolu(S.gorev && S.gorev[isg] && S.gorev[isg].kisi); return a; }
  /* Yangın iç düzenlemesi EK-1: MEB yangın iç düzenleme talimatı afişi (yatay) */
  function yanginAfis() {
    const d = D(), K = d.kurum, m = mudur(), ES = { sondurme: "itfaiye", kurtarma: "kurtarma", ilkyardim: "ilkyardim", koruma: "emniyet" }, G = k => ekipL(k, ES[k]);
    const lst = (k, n) => { const L = G(k); let h = ""; for (let i = 0; i < Math.max(n, L.length); i++) h += "<div>" + (i + 1) + "- " + (L[i] ? E(L[i].ad) : "") + "</div>"; return h; };
    const ks = ((d.servis.katsorumlu || {}).kisi || []), bs = ks[0] || {}, by = ks[1] || {}, amir = ((d.servis.amir || {}).kisi || [])[0] || {};
    const r = "color:#C00000;font-weight:bold", bl = "color:#1F3F99;font-weight:bold";
    const sol = '<div style="' + r + ';text-decoration:underline">BİR YANGIN HALİNDE</div><div style="font-size:6.1pt;line-height:1.25">1-TELAŞLANMAYINIZ VE YAPACAĞINIZI ÖNCEDEN BİLİNİZ<br>2-BULUNDUĞUNUZ YERDE YANGIN İHBAR DÜĞMESİ VAR İSE BASINIZ SİGORTALARI KAPATINIZ<br>3-YANGINI ÇEVRENİZDEKİLERE, ÇEVRE KAT VE BİNALARA DUYURUNUZ<br>4-İTFAİYE TEŞKİLATINA HABER VERMEK İÇİN (110) NUMARAYA TELEFON EDİNİZ<br>5-' + E(TU(K.okul)) + " YANGINI HABER VERMEK İÇİN " + E(K.tel || "……") + ' NUMARAYI ARAYINIZ<br>6-YANGIN YERİNİN ADRESİNİ EN KISA VE DOĞRU BİLDİRİNİZ<br>7-MÜMKÜN İSE YANGININ CİNSİNİ BİLDİRİNİZ (BİNA, AKARYAKIT, LPG, MOTORLU ARAÇ GİBİ)<br>8-İTFAİYE GELİNCEYE KADAR YANGININ BÜYÜMEMESİ İÇİN YANGIN SÖNDÜRME CİHAZLARI İLE MÜDAHALE EDİNİZ.<br>9-YANGININ YAYILMAMASI İÇİN KAPI VE PENCERELERİ KAPATINIZ<br>10-YANGIN ANINDA KENDİNİZİ VE BAŞKALARINI TEHLİKEYE ATMAYINIZ, PANİK YAPMAYINIZ<br>11-GÖREVLİLERDEN BAŞKASININ YANGIN SAHASINA GİRMESİNE ENGEL OLUNUZ<br>12-TAHLİYE ESNASINDA ÖNCELİK SIRASINI BİLİNİZ, ASANSÖRÜ ASLA KULLANMAYINIZ, KORİDOR VE MERDİVENLERİN SAĞ TARAFINI KULLANINIZ</div>' +
      '<div style="font-size:5.7pt;margin-top:4px;text-align:justify"><b>Bu bölüm binaların yangından korunması hakkında yönetmelik gereğince Millî Eğitim Bakanlığı Yangın Önleme ve Söndürme Yönergesi doğrultusunda hazırlanmıştır.<br><span style="color:#C00000">Amaç:</span> Bina veya kat içerisinde çıkabilecek başlangıç yangınlarının söndürülmesini, itfaiye gelene kadar büyümeden kontrol altında tutulmasını, yayılmasını önlemek can ve mal kaybının azaltılması acil tedbirlerin uygulanmasıdır.<br>Bakanlığımızda çalışan tüm personel ve ziyaretçiler yangına sebebiyet vermemek için tedbirli olmaya ve bildirimde belirtilen hususlara aynen uymaya mecburdur. Yangına karşı bina içinde korunma tedbirlerin aldırılmasından, yangın malzemelerinin korunmasından ve hazır tutulmasından, ekiplerin oluşturulmasından ve yangın esnasında sevk ve idare edilmesinden bu bina veya kattan ' + E(m.ad || "……………") + " sorumludur.</b></div>" +
      '<div style="' + r + ';text-align:center;margin-top:5px">ACİL DURUM EKİPLERİ</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;font-size:5.9pt"><div><b style="' + r + '">1-İTFAİYE(SÖNDÜRME) EKİBİ</b><br><b>Binada çıkacak yangına derhal müdahale ederek söndürmek ve büyümesini önlemek</b>' + lst("sondurme", 6) + '</div><div><b style="' + r + '">2-KURTARMA EKİBİ</b><br><b>Yangın vukuunda can ve mal kurtarma işlemi yürütür</b>' + lst("kurtarma", 6) + '</div><div><b style="' + r + '">3-EMNİYET VE KILAVUZ EKİBİ</b><br><b>Kurtarılan eşyaları korumak, yangından sonra meydana gelen panik ve kargaşaları önlemek</b>' + lst("koruma", 5) + '</div><div><b style="' + r + '">4-İLKYARDIM EKİBİ</b><br><b>Yangın dolayısı ile yaralanan ve hastalananlara acil ilkyardım yapmak ile yükümlüdür</b>' + lst("ilkyardim", 5) + "</div></div>";
    const sag = '<div style="' + r + ';text-align:center">YANGIN ANINDA<br>HABER VERİLECEK MAKAMLAR</div><table class="kv" style="font-size:6.2pt"><tr><td>ŞEHİR İTFAİYESİ</td><td>: 110</td></tr><tr><td>KURUM AMİRİ</td><td>: ' + E(m.ad || "") + " " + E(K.mudurCep || K.tel || "") + "</td></tr><tr><td>KORUMA AMİRİ</td><td>: " + E(amir.ad || "") + " " + E(amir.tel || "") + "</td></tr><tr><td>EMNİYET MÜDÜRLÜĞÜ</td><td>: " + E(K.emniyetTel || "") + '</td></tr></table><div style="' + r + ';text-align:center;margin-top:3px">ACİL DURUMLARDA<br>HABER VERİLECEK DİĞER YETKİLİLER</div><table class="kv" style="font-size:6.2pt"><tr><td>1-HIZIR SERVİS</td><td>:112</td></tr><tr><td>2-SU ARIZA</td><td>:185</td></tr><tr><td>3-ELEKTRİK ARIZA</td><td>:186</td></tr></table>' +
      '<div style="' + r + ';text-align:center;margin-top:3px">KULLANMAYA HAZIR OLARAK BULUNDURULAN<br>YANGIN MALZEMELERİ</div><div style="font-size:5.7pt">* KURU TOZLU SÖNDÜRME CİHAZI (HER TÜRLÜ YANGIN)<br>* CO2 Lİ SÖNDÜRME CİHAZI (ELEKTRİK KONTAĞI)<br>* KÖPÜKLÜ SÖNDÜRME CİHAZI (AKARYAKIT TÜRÜ)<br>* TESİSATA HORTUM VE DOLABI<br>* YETERİ KADAR KUM VE SU KOVASI<br>* MERDİVEN, BALTA, KAZMA, KÜREK, BALYOZ VE DİĞER SÖNDÜRME YÖNERGESİNE UYGUN OLARAK KULLANINIZ</div>' +
      '<div style="' + r + ';text-align:center;margin-top:3px">YANGIN SINIFLARINA GÖRE<br>KULLANMA SÖNDÜRME ÇEŞİTLERİ</div><table class="ct" style="font-size:5.4pt"><tr><th>YANGIN SINIFI</th><th>SU VE SULU ÇÖZELTİ</th><th>ABC KURU KİMYEVİ TOZU</th><th>KARBONDİOKSİT (CO2)</th><th>KÖPÜK</th></tr><tr><td>A-KATI YANICILAR</td><td>+ +</td><td>+ +</td><td>-</td><td>+ +</td></tr><tr><td>B-SIVI YANICILAR</td><td>-</td><td>+ +</td><td>+ +</td><td>+ +</td></tr><tr><td>C-GAZ YANICILAR</td><td>-</td><td>+ +</td><td>+ +</td><td>+ +</td></tr><tr><td>D-METAL YANICILAR</td><td>- -</td><td>+ -</td><td>- -</td><td>- -</td></tr><tr><td>E-ELEKTRİK YANGINLARI</td><td>-</td><td>+ -</td><td>+ +</td><td>-</td></tr></table><div style="font-size:5.4pt">+ + Çok İyi &nbsp; - İyi Değil &nbsp; + - Ancak İyi &nbsp; + İyi &nbsp; - - Tehlikeli</div>' +
      '<div style="' + bl + ';text-align:center;margin-top:3px">BİNA SORUMLUSU</div><div style="font-size:5.9pt">ADI SOYADI: ' + E(bs.ad || "") + "<br>ADRESİ : " + E(bs.adres || "") + "<br>TEL : " + E(bs.tel || "") + '</div><div style="' + bl + ';text-align:center;margin-top:2px">BİNA SORUMLU YARDIMCISI</div><div style="font-size:5.9pt">ADI SOYADI: ' + E(by.ad || "") + "<br>ADRESİ : " + E(by.adres || "") + "<br>TEL : " + E(by.tel || "") + "</div>";
    const kroki = '<div style="font-weight:bold;color:#7030A0;font-size:7.4pt">' + E(TU(K.okul)) + ' YANGIN KROKİSİ</div><div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden">' + (katBlok("okul", "zemin") || "").replace("class=\"rs svkat\"", "class=\"rs\" style=\"max-height:40mm;max-width:100%\"") + "</div>";
    const ic = '<div style="display:grid;grid-template-columns:1fr 1fr;height:100%;border:1.5px solid #C00000"><div style="border-right:1.5px solid #C00000;display:grid;grid-template-rows:108mm 1fr;overflow:hidden"><div style="padding:3px 5px;border-bottom:1.5px solid #C00000;overflow:hidden">' + sol + '</div><div style="padding:3px 5px;display:flex;flex-direction:column;overflow:hidden;height:100%">' + kroki + '</div></div><div style="display:grid;grid-template-rows:108mm 1fr;overflow:hidden"><div style="padding:3px 5px;border-bottom:1.5px solid #C00000;overflow:hidden">' + sag + '</div><div style="padding:4px;display:flex;align-items:center;justify-content:center"><img class="rs" src="' + E(resimUrl("yangin-tup.jpg")) + '" style="max-width:100%;max-height:48mm" alt="Yangın söndürme tüpü nasıl kullanılır"></div></div></div>';
    return '<div style="position:relative;width:100%;height:244mm"><div style="position:absolute;left:50%;top:50%;width:244mm;height:178mm;transform:translate(-50%,-50%) rotate(90deg);font-family:Arial,sans-serif;font-size:6.6pt;line-height:1.2"><div style="text-align:center;font-weight:bold;color:#C00000;font-size:7.4pt;position:relative">T.C.<br>MİLLİ EĞİTİM BAKANLIĞI<br>İL MİLLİ EĞİTİM MÜDÜRLÜĞÜ<br>YANGIN İÇ DÜZENLEME TALİMATI<span style="position:absolute;right:0;top:0;color:#000">EK-1</span></div><div style="height:162mm;margin-top:2px">' + ic + "</div></div></div>";
  }
  /* İl MEM 2027 şablonuna geçiş: veriler korunur, sayfalar yeni şablondan gelir, eski sayfalar yedeklenir */
  async function sablonVerisi() { const pt = PT(); if (GOM && GOM[pt.gom]) { const v = GOM[pt.gom].veri || GOM[pt.gom]; return v && v.sablon === pt.sablon ? v : null; }
    try { const r = await fetch(pt.dosya, { cache: "no-store" }); if (!r.ok) return null; const j = await r.json(), v = j && (j.veri || j); return v && v.sablon === pt.sablon ? v : null; } catch (e) { return null; } }
  async function sablonGecis() {
    const pt = PT(), d = D(); if (!pt.sablon || !d || d.sablon === pt.sablon) return false;
    const v = await sablonVerisi(); if (!v) return false;
    d.eskiSayfalar = d.sayfalar; d.eskiDonem = d.donem; d.sayfalar = JSON.parse(JSON.stringify(v.sayfalar)); d.sablon = v.sablon; d.donem = v.donem; d.basim = {};
    d.kurum = Object.assign({}, v.kurum || {}, d.kurum || {}); Object.keys(v.kurum || {}).forEach(k => { if (!(d.kurum[k] || "").trim() && v.kurum[k]) d.kurum[k] = v.kurum[k]; });
    (v.onay || []).forEach(o => { if (/İL MİLLİ/i.test(o.makam)) { const i = d.onay.findIndex(x => AN(x.unvan) === AN(o.unvan) || (/İL MİLLİ/i.test(x.makam) && AN(x.unvan).slice(0, 8) === AN(o.unvan).slice(0, 8))); if (i >= 0) d.onay[i] = Object.assign({}, d.onay[i], { ad: o.ad, unvan: o.unvan, makam: o.makam }); else d.onay.push(Object.assign({}, o)); } });
    if (v.onay) { const sira = o => /OKUL/i.test(o.makam) ? 0 : /İLÇE/i.test(o.makam) ? 1 : /amiri/i.test(o.unvan) ? 2 : 3; d.onay.sort((a, b) => sira(a) - sira(b)); d.onay = d.onay.filter(o => !(/İL MİLLİ/i.test(o.makam) && !(v.onay.some(x => AN(x.ad) === AN(o.ad))))); }
    kaydet(); return true;
  }
  function katlarAc() { const d = D(); if (!d || !SU.kat || !Object.keys(SU.kat).length) return false; const i = d.sayfalar.findIndex(p => /^\{\{katlar\}\}$/m.test(p.metin)); if (i < 0) return false;
    const p = d.sayfalar[i], ust = p.metin.split("\n").filter(l => !/\{\{katlar\}\}/.test(l)), R = katSayfalari(p.ek, ""); if (!R.length) return false;
    R.forEach((r, j) => { r.metin = ust.join("\n") + "\n" + r.metin; r.baslik = (p.ek ? p.ek + " " : "") + r.baslik.replace(/^EK-\d+\s*/, ""); });
    d.sayfalar.splice(i, 1, ...R); SU.sid = ""; kaydet(); return true; }
  function tablo(rows, bas, cls) { return '<table class="' + (cls || "ct") + '">' + (bas ? "<thead><tr>" + bas.map(h => "<th>" + h + "</th>").join("") + "</tr></thead>" : "") + "<tbody>" + rows.map(r => "<tr>" + r.map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table>"; }
  function blok(t) {
    const d = D(), a = t.split(":");
    if (t === "kapak" && d.sablon === "zon2027") {
      const K = d.kurum, yg = PK() === "yangin";
      return '<div class="kapak zk"><div class="kb1">T.C.<br>' + E(TU(K.il)) + " VALİLİĞİ" + (yg ? "" : "<br>" + E(TU(K.ilce)) + " KAYMAKAMLIĞI") + "<br>" + E(TU(K.okul)) + ' MÜDÜRLÜĞÜ</div><div class="kb2">' + (yg ? "YANGIN ÖNLEME VE SÖNDÜRME<br>İÇ DÜZENLEMESİ" : E(PT().kapak)) + '</div><div class="kb3">' + E(yg ? String(parseInt(d.donem, 10) || "") : d.donem) + "</div>" + (yg ? "" : '<div class="kb4">' + E(TU(K.il)) + "</div>") + "</div>";
    }
    if (t === "imza:tarihli") { const m = mudur(); return '<div class="svz sag"><div class="svdt">' + E(d.tarih || "…./…/20…") + "</div>" + imzaKutu(m.ad, "Okul/Kurum Müdürü") + "</div>"; }
    if (t === "katlar") { if (!SU.kat) katYukle(); return '<p class="bos">[Kat tahliye planları Planlar bölümünden yükleniyor; yüklenince her kat ayrı sayfa olur.]</p>'; }
    if (t === "bina:liste") { const L = binaListe(), kat = b => b.floors.map(x => x[1].toLocaleLowerCase("tr-TR").replace(/\s*\((.+)\)/, "")), birles = a => a.length > 1 ? a.slice(0, -1).join(", ") + " ve " + a[a.length - 1] : a.join("");
      return "<p>c) Bina, " + L.map(b => E(b.ad)).join(", ").replace(/, ([^,]+)$/, " ve $1") + "ndan oluşmaktadır:</p>" + L.map(b => "<p>" + E(b.ad) + ", " + E(birles(kat(b))) + "tan ibarettir.</p>").join(""); }
    if (t === "liste:kontrol" && d.sablon === "zon2027") { const L = d.servis.kontrol.kisi, et = x => { const r = rolu(x.gorev); return r === "amir" ? "Kontrol Merkezi Amiri" : r === "amiry" || /yrd/i.test(x.gorev || "") ? "Kontrol Mrk. Amir Yrd." : "Personel"; };
      return '<table class="kv">' + L.map(x => "<tr><td><b>" + et(x) + "</b></td><td><b>: " + adH(x.ad, x.gorev) + "</b></td></tr>").join("") + "</table>"; }
    if (t === "tablo:yangin9") {
      const al = (isg, sv) => ekipL(isg, sv);
      const K = [al("sondurme", "itfaiye"), al("kurtarma", "kurtarma"), al("ilkyardim", "ilkyardim"), ekipL("kontrol", "kontrol")], n = Math.max(...K.map(x => x.length));
      const hc = x => x ? adH(x.ad, x.gorev) + "<br>(" + (rolu(x.gorev) === "eb" || rolu(x.gorev) === "amir" ? "Ekip Başı" : "Ekip Personeli") + ")" : "";
      const R = []; for (let i = 0; i < n; i++) R.push(["<b>" + (i + 1) + "</b>"].concat(K.map(L => hc(L[i]))));
      return tablo(R, ["S.<br>No", "İtfaiye(Söndürme) Servisi Ekibi<br>Personeli Adı -Soyadı", "Kurtarma Ekibi<br>Personeli Adı -Soyadı", "İlk Yardım Ekibi<br>Personeli Adı -Soyadı", "Kontrol Merkezi ve Karargah Servisi<br>Personeli Adı -Soyadı"], "ct per");
    }
    if (t === "tablo:ek8") return ek8Tablo();
    if (t === "yangin:ek1") return yanginAfis();
    if (t === "kapak") {
      const K = d.kurum;
      return '<div class="kapak"><div class="kb1">T.C.<br>' + E(TU(K.il)) + " VALİLİĞİ<br>" + E(TU(K.ilce)) + " KAYMAKAMLIĞI<br>" + E(K.okul) + " Müdürlüğü</div><div class=\"kb2\">" + E(PT().kapak) + "</div><div class=\"kb3\">" + E(d.donem) + '</div><div class="kb4">' + E(TU(K.il)) + "</div></div>";
    }
    if (t === "imza") { const m = mudur(); return '<div class="svz sag">' + (d.tarih ? '<div class="svdt">' + E(d.tarih) + "</div>" : "") + imzaKutu(m.ad, m.unvan) + "</div>"; }
    if (t === "imza:komisyon") return '<div class="svz izg">' + d.komisyon.map(k => imzaKutu(k.ad, k.unvan, k.gorev)).join("") + "</div>";
    if (a[0] === "imza" && a[1] === "protokol") {
      const p = d.protokol[+a[2] || 0] || {}, m = mudur();
      return '<div class="svz iki">' + imzaKutu(m.ad, d.kurum.okul + " Müdürü", "İmza – Mühür") + imzaKutu(p.mudur || "……………………", (p.kurum || "") + " Müdürü", "İmza – Mühür", true) + "</div>";
    }
    if (t === "tablo:onay" && d.sablon === "zon2027") { const y = parseInt(d.donem, 10) || ""; return tablo(d.onay.map(o => ["<b>" + E(TU(o.makam)) + "</b>", "<b>" + E(TU(o.ad || "……………………")) + "<br>" + E(TU(o.unvan || "")) + "</b>", '<div style="height:20mm"></div>', "<b>" + E(o.tarih || "../.../" + y) + "</b>"]), ["ONAY MAKAMI", "ADI SOYADI", "İMZA MÜHÜR", "TARİH"], "ct onay"); }
    if (t === "tablo:komisyon" && d.sablon === "zon2027") return tablo(d.komisyon.map(k => [/başkan/i.test(k.gorev) ? "Başkan" : "Üye", "<b>" + adH(k.ad) + "</b>", E(k.unvan || "") + (/başkan/i.test(k.gorev) && !/sivil savunma/i.test(k.unvan || "") ? " (Sivil Savunma Amiri)" : ""), '<div style="height:9mm"></div>']), ["KOMİSYONDAKİ GÖREVİ", "ADI VE SOYADI", "ÜNVANI", "İMZA"]);
    if (t === "tablo:onay") return tablo(d.onay.map(o => ["<b>" + E(o.makam) + "</b>", E(o.ad) + "<br>" + E(o.unvan), '<div style="height:24mm"></div>', E(o.tarih || "")]), ["MAKAM", "ADI SOYADI / UNVANI", "İMZA", "TARİH"], "ct onay");
    if (t === "tablo:komisyon") return tablo(d.komisyon.map(k => [E(k.gorev), adH(k.ad), E(k.unvan), E(k.dyy)]), ["GÖREVİ", "ADI SOYADI", "UNVANI", "DOĞUM YERİ VE TARİHİ"]);
    if (t === "tablo:sayilar") {
      const s = d.sayilar, ks = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"], top = ks.reduce((a, k) => a + (parseInt(s[k], 10) || 0), 0);
      return tablo([ks.map(k => E(s[k] || "-")).concat("<b>" + top + "</b>")], ["Müdür", "Müdür Yrd.", "Öğretmen", "Memur", "Hizmetli", "İşçi", "Öğrenci", "Toplam"]);
    }
    if (t === "tablo:servisler") {
      /* örnek plandaki biçim: ekip sayısı, servis amiri, amir yrd., takım amiri, ekip başı, ekip personeli, toplam */
      const T = [0, 0, 0, 0, 0, 0, 0];
      const R = SV().map(k => { const L = d.servis[k].kisi, g = x => String(x.gorev || "");
        const am = L.filter(x => /amir/i.test(g(x)) && !/yrd|yard/i.test(g(x)) && !/takım/i.test(g(x))).length, ay = L.filter(x => /amir/i.test(g(x)) && /yrd|yard/i.test(g(x))).length, ta = L.filter(x => /takım/i.test(g(x))).length;
        const eb = L.filter(x => /başı|başkan/i.test(g(x)) && !/yrd|yard/i.test(g(x))).length, ep = L.length - am - ay - ta - eb, es = Math.max(1, eb);
        const v = [es, am, ay, ta, eb, ep, L.length]; v.forEach((x, i) => T[i] += x); return ["<b>" + E(d.servis[k].ad) + "</b>"].concat(v.map(x => x ? String(x) : "-")); });
      R.push(["<b>TOPLAM</b>"].concat(T.map(x => "<b>" + x + "</b>")));
      return tablo(R, ["SERVİSİN ADI", "EKİP SAYISI", "SERVİS AMİRİ", "SERVİS AMİRİ YRD.", "TAKIM AMİRİ", "EKİP BAŞI", "EKİP PERSONELİ", "TOPLAM PERSONEL SAYISI"]);
    }
    if (t === "tablo:guncelleme") {
      const L = d.guncelleme.slice(-5), R = L.map(x => [E(x.tarih), adH(x.ad), E(x.gorev || "Okul Müdürü"), ""]);
      while (R.length < 5) R.push(["……/……/………", "……………………………", "Okul Müdürü", ""]);
      return tablo(R, ["GÜNCELLEME TARİHİ", "ADI SOYADI", "GÖREVİ", "İMZA"], "ct gnc");
    }
    if (a[0] === "tablo" && a[1] === "ekip" && d.sablon !== "zon2027") {
      const L = (d.servis[a[2]] || {}).kisi || [];
      return tablo(L.map((x, i) => [String(i + 1), adH(x.ad), E(x.gorev || ""), E(x.adres || ""), E(x.isTel || ""), E(x.tel || ""), ""]), ["SIRA NO", "ADI VE SOYADI", "EKİPTEKİ GÖREVİ", "İKAMETGÂH ADRESİ", "İŞ TEL", "CEP TEL", "İMZA"], "ct per");
    }
    if (t === "tablo:periyodik") {
      const L = periyodikler(); if (!L.length) return '<p class="bos">[İSG → Periyodik kontroller bölümüne yangın, elektrik ve kazan kontrolleri girilmemiş.]</p>';
      return tablo(L.map(x => [E(x.ad), E(x.per ? x.per + " ay" : "-"), E(x.son ? isoTr(x.son) : "[[girilmemiş]]"), E(x.sonraki ? isoTr(x.sonraki) : "-"), x.gecti ? "<b>Süresi geçti</b>" : x.son ? "Uygun" : "-"]).map(r => r.map(c => c.replace(/\[\[(.+?)\]\]/g, (m, y) => EKRAN ? '<mark class="svdog">' + y + "</mark>" : y))), ["KONTROL", "PERİYOT", "SON KONTROL", "SONRAKİ", "DURUM"]);
    }
    if (a[0] === "tablo" && a[1] === "grup") {
      const L = (d.servis[a[2]] || {}).kisi || [];
      return L.length ? tablo(L.map((x, i) => [String(i + 1), adH(x.ad), E(x.unvan || ""), E(x.gorev || ""), E(x.tel || "")]), ["S.No", "ADI VE SOYADI", "UNVANI", a[2] === "katsorumlu" ? "SORUMLU OLDUĞU KAT / BİNA" : "GRUPTAKİ GÖREVİ", "İŞ VE EV TELEFONU"]) : '<p class="bos">[Bu gruba henüz kimse yazılmadı]</p>';
    }
    if (t === "liste:kontrol") return d.servis.kontrol.kisi.map((x, i) => "<p>" + "abcdefghijklmnoprstuvyz"[i] + ") <b>" + E(x.gorev) + ":</b> " + adH(x.ad, x.gorev) + "</p>").join("");
    if (a[0] === "tablo" && a[1] === "personel" && d.sablon === "zon2027") {
      const L = (d.servis[a[2]] || {}).kisi || [], bos = v => v ? E(v) : (EKRAN ? '<mark class="svdog">……</mark>' : "");
      return tablo(L.map((x, i) => [String(i + 1).padStart(2, "0"), adH(x.ad, x.gorev), E(ogrMu(x.gorev) ? "Öğrenci" : x.gorev), bos(x.adres), bos(telBul(x)), "", ""]), ["S.<br>NO", "ADI VE SOYADI", "SERVİSTEKİ GÖREVİ", "EV ADRESİ", "CEP TEL", "İMZA", "TARİH"], "ct per");
    }
    if (a[0] === "tablo" && a[1] === "ekip" && d.sablon === "zon2027") {
      const L = (d.servis[a[2]] || {}).kisi || [], bos = v => v ? E(v) : (EKRAN ? '<mark class="svdog">……</mark>' : "");
      return tablo(L.map((x, i) => ["<b>" + (i + 1) + "</b>", adH(x.ad), E(/yrd/i.test(x.gorev || "") ? "Ekip Personeli" : /başı/i.test(x.gorev || "") ? "Ekip Başı" : "Ekip Personeli"), bos(x.adres), bos(telBul(x)), "", ""]), ["SIRA NO", "ADI VE SOYADI", "EKİPTEKİ GÖREVİ", "İKAMETGÂH ADRESİ", "CEP TEL", "İMZA", "TARİH"], "ct per");
    }
    if (a[0] === "tablo" && a[1] === "personel") {
      const L = (d.servis[a[2]] || {}).kisi || [];
      return tablo(L.map((x, i) => [String(i + 1), adH(x.ad, x.gorev), E(x.gorev), E(x.dogum), E(x.adres), "", ""]), ["S.No", "ADI VE SOYADI", "SERVİSTEKİ GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ", "İMZA", "TARİH"], "ct per");
    }
    if (t === "tablo:siginak" && d.sablon === "zon2027") return tablo(d.siginak.map(x => ["<b>" + adH(x.ad) + "</b>", "<b>" + E(x.gorev) + "</b>", E(x.adres || ""), "", ""]), ["ADI VE SOYADI", "GÖREVİ", "EV ADRESİ", "İMZA", "TARİH"], "ct per");
    if (t === "tablo:siginak") return tablo(d.siginak.map((x, i) => [String(i + 1), adH(x.ad), E(x.gorev), E(x.dogum), E(x.adres)]), ["S.No", "ADI SOYADI", "GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ"], "ct per");
    if (t === "tablo:yangin") {
      const R = [];
      ["sondurme", "kurtarma", "ilkyardim", "koruma"].forEach(k => { const L = (S.gorev && S.gorev[k] && S.gorev[k].kisi) || []; L.forEach((x, i) => R.push([i ? "" : "<b>" + ISG_AD[k] + " Ekibi</b>", adH(x.ad), E(x.gorev || ""), E(x.unvan || "")])); });
      return R.length ? tablo(R, ["EKİBİ", "ADI SOYADI", "EKİPTEKİ GÖREVİ", "UNVANI"]) : '<p class="bos">(İSG sekmesindeki acil durum ekipleri burada listelenir.)</p>';
    }
    if (t === "envanter:yangin") return "";
    if (a[0] === "kat") return katBlok(a[1], a[2]);
    if (a[0] === "resim") return a.slice(1).join(":").split("|").map(f => '<img class="rs" src="' + E(resimUrl(f)) + '" alt="' + E(f) + '" onerror="this.outerHTML=\'' + (EKRAN ? '<p class=bos>Çizim dosyası yok: ' + E(f) + '</p>' : '<div style=height:150mm></div>') + '\'">').join("");
    return null;
  }
  function govdeHtml(m) {
    const L = String(m || "").split("\n"); let h = "", tb = null;
    const tbBit = () => {
      if (!tb) return;
      const kv = tb.every(r => r.length === 2 && /^\s*:/.test(r[1]));
      if (kv) h += '<table class="kv">' + tb.map(r => "<tr><td>" + satirIci(r[0]) + "</td><td>" + satirIci(r[1]) + "</td></tr>").join("") + "</table>";
      else { const mx = Math.max(...tb.map(r => r.length)), hz = c => { const m = /^([\^>])/.exec(c); return (m ? ' style="text-align:' + (m[1] === "^" ? "center" : "right") + '"' : "") ; }, ic = c => satirIci(c.replace(/^[\^>]/, "")).replace(/¦[\^>]?/g, "<br>"),
        hd = r => r.filter(c => c.trim()).every(c => /^\s*[\^>]?\s*\*\*/.test(c)), sat = (r, tag) => "<tr>" + r.map((c, j) => "<" + tag + hz(c) + (r.length === 1 && mx > 1 ? ' colspan="' + mx + '"' : j === r.length - 1 && r.length < mx ? ' colspan="' + (mx - r.length + 1) + '"' : "") + ">" + ic(c) + "</" + tag + ">").join("") + "</tr>";
        let i0 = 0; while (i0 < tb.length - 1 && tb[i0].length === 1) i0++; const bas = hd(tb[i0]) && tb.length > 1;
        h += '<table class="ct">' + (bas ? "<thead>" + tb.slice(0, i0 + 1).map(r => sat(r, "th")).join("") + "</thead>" : "") + "<tbody>" + tb.slice(bas ? i0 + 1 : 0).map(r => sat(r, "td")).join("") + "</tbody></table>"; }
      tb = null;
    };
    L.forEach(s => {
      if (/^\|/.test(s)) { (tb = tb || []).push(s.slice(1).split("|")); return; }
      tbBit(); s = s.replace(/\s+$/, ""); if (!s) return;
      const bt = /^\{\{([^}]+)\}\}$/.exec(s); if (bt) { const b = blok(bt[1]); if (b != null) { h += b; return; } }
      if (s === "<<") h += '<div style="height:80mm"></div>';
      else if (/^# /.test(s)) h += '<p class="h1">' + satirIci(s.slice(2)) + "</p>";
      else if (/^## /.test(s)) h += '<p class="h2">' + satirIci(s.slice(3)) + "</p>";
      else if (/^>> /.test(s)) h += '<p class="sg">' + satirIci(s.slice(3)) + "</p>";
      else if (/^\* /.test(s)) h += '<p class="li">• ' + satirIci(s.slice(2)) + "</p>";
      else if (/^\^ /.test(s)) h += '<p style="text-align:center">' + satirIci(s.slice(2)) + "</p>";
      else if (/^> /.test(s)) h += '<p style="text-align:right">' + satirIci(s.slice(2)) + "</p>";
      else h += "<p>" + satirIci(s) + "</p>";
    });
    tbBit(); return h;
  }
  const GIZLI_RENK = "#C00000";
  const gizliRenk = () => { const r = (D() || {}).gizliRenk; return /^#[0-9a-fA-F]{3,8}$/.test(r || "") ? r : GIZLI_RENK; };
  const sayfaIc = (p, i) => PT().gizli === false ? '<div class="ic">' + govdeHtml(p.metin) + '</div><div class="ga"><span></span><b>' + (i + 1) + "</b></div>" : '<div class="gz" style="color:' + gizliRenk() + '">GİZLİ</div><div class="ic">' + govdeHtml(p.metin) + '</div><div class="ga"><span>GİZLİ</span><b>' + (i + 1) + "</b></div>";
  function ozet(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); }
  let OZM = false;
  const sayfaOzet = (p, i) => { OZM = true; try { return ozet(sayfaIc(p, i).replace(/ onerror="[^"]*"/g, "")); } finally { OZM = false; } };
  /* Planlar bölümündeki güncel kat planları (acil kaçış planı) */
  const BINA_VARS = [["okul", "Okul binası", [["bodrum", "Bodrum kat"], ["zemin", "Zemin kat"], ["kat1", "1. kat"], ["kat2", "2. kat"]]], ["pans", "Pansiyon binası", [["bodrum", "Bodrum kat"], ["zemin", "Zemin kat"], ["kat1", "1. kat"], ["kat2", "2. kat"], ["kat3", "3. kat"]]], ["spor", "Spor salonu binası", [["alt", "Alt kat (spor salonu)"], ["ust", "Üst kat (konferans salonu)"]]]];
  function binaListe() { return (SU.katListe && SU.katListe.length ? SU.katListe : BINA_VARS.map(b => ({ k: b[0], ad: b[1], floors: b[2] }))); }
  async function katYukle() {
    if (SU.katYuk) return; SU.katYuk = true;
    try { const P = window.parent; if (P.__planHazirla) await P.__planHazirla(); const L = (P.__planListe && P.__planListe()) || []; const M = {};
      L.forEach(b => b.floors.forEach(([f, fa]) => { const r = P.__planKatSvg && P.__planKatSvg(b.k, f); if (r && r.s && r.w > 0) M[b.k + "/" + f] = { s: r.s, w: r.w, h: r.h, bina: b.ad, kat: fa, oz: ozet(r.s) }; }));
      SU.katListe = L; SU.kat = M; } catch (e) { SU.kat = {}; }
    if (["sivil", "sabotaj", "yangin"].includes(U.tab)) ciz();
  }
  function katBlok(b, f) {
    if (!SU.kat) { katYukle(); return '<p class="bos">Kat planı yükleniyor…</p>'; }
    const r = SU.kat[b + "/" + f]; if (!r) return '<p class="bos">[Kat planı bulunamadı – Planlar bölümünde bu kat çizilmemiş]</p>';
    if (OZM) return "<i>kat:" + b + "/" + f + ":" + r.oz + "</i>";
    let svg = r.s, w = r.w, h = r.h;
    if (w > h * 1.1) { const ic = svg.replace(/^<svg /, '<svg x="0" y="0" '); svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + h + " " + w + '" width="' + h + '" height="' + w + '"><g transform="translate(' + h + ' 0) rotate(90)">' + ic + "</g></svg>"; const t = w; w = h; h = t; }
    return '<img class="rs svkat" width="' + Math.round(w) + '" height="' + Math.round(h) + '" alt="' + E(r.bina + " – " + r.kat) + '" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '">';
  }
  function katSayfalari(ek, bas) {
    const R = []; binaListe().forEach(b => b.floors.forEach(([f, fa]) => { if (SU.kat && !SU.kat[b.k + "/" + f]) return; R.push({ id: "k_" + b.k + "_" + f + "_" + Date.now().toString(36).slice(-3), ek: ek, baslik: (ek ? ek + " " : "") + b.ad + " – " + fa, metin: (bas ? "# " + bas + "\n" : "") + "## " + TU(b.ad) + " – " + TU(fa) + "\n{{kat:" + b.k + ":" + f + "}}" }); }));
    return R;
  }
  function binaMetni() {
    const L = binaListe(), kat = b => b.floors.map(x => x[1].toLocaleLowerCase("tr-TR").replace(/\s*\((.+)\)/, " – $1")), birles = a => a.length > 1 ? a.slice(0, -1).join(", ") + " ve " + a[a.length - 1] : a.join("");
    return "Okul yerleşkesi " + L.length + " binadan oluşmaktadır: " + L.map(b => b.ad + " (" + birles(kat(b)) + ")").join(", ") + ".";
  }
  function degisenler() { const d = D(); return d.sayfalar.map((p, i) => ({ p, i })).filter(o => { const b = d.basim[o.p.id]; return !b || b.h !== sayfaOzet(o.p, o.i); }); }
  function hepsiBasildi(ids) { const d = D(), t = new Date().toISOString().slice(0, 10); d.sayfalar.forEach((p, i) => { if (!ids || ids.includes(p.id)) d.basim[p.id] = { h: sayfaOzet(p, i), t }; }); }

  const SCSS = ".sy.ss{font-family:'Times New Roman',Times,serif;color:#000;box-sizing:border-box;width:182mm;height:268mm;position:relative;overflow:hidden;padding:9mm 0 11mm;font-size:var(--fs,11pt);line-height:1.28}" +
    ".ss .gz{position:absolute;top:0;left:0;right:0;text-align:center;font-weight:bold;letter-spacing:5px;font-size:15pt;color:#C00000;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
    ".ss .ga{position:absolute;bottom:0;left:0;right:0;text-align:center;font-weight:bold;letter-spacing:5px;font-size:15pt;color:#000}.ss .ga b{position:absolute;right:0;letter-spacing:0;font-size:11pt;color:#000;bottom:2px}" +
    ".ss .ic p{margin:0 0 .28em;text-align:justify}.ss .h1{text-align:center!important;font-weight:bold;margin:.3em 0 .45em!important}.ss .h2{font-weight:bold;margin:.45em 0 .25em!important}.ss .sg{text-align:right!important}.ss .li{padding-left:1.2em;text-indent:-.8em}" +
    ".ss table{width:100%;border-collapse:collapse;margin:.3em 0 .6em;font-size:.93em}.ss table.ct th,.ss table.ct td{border:1px solid #000;padding:2px 4px;vertical-align:middle}.ss table.ct th{font-weight:bold;text-align:center;background:#f2f2f2;font-size:1em}" +
    ".ss table.per td{height:9mm}.ss table.onay td{text-align:center;height:30mm}.ss table.kv{width:auto}.ss table.kv td{border:0;padding:1px 6px 1px 0;font-weight:bold}" +
    ".ss .svz{margin-top:8mm;page-break-inside:avoid}.ss .svz.sag{display:flex;flex-direction:column;align-items:flex-end}.ss .svz.izg{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm 6mm}.ss .svz.iki{display:flex;justify-content:space-between}" +
    ".ss .svi{text-align:center;min-width:52mm}.ss .sva{padding-top:12mm}.ss .svdt{text-align:center;min-width:52mm}.ss .rs{display:block;max-width:100%;max-height:205mm;margin:0 auto}.ss img.svkat{width:auto;height:auto;max-width:100%;max-height:212mm;object-fit:contain}.ss .bos{color:#777;font-style:italic;text-align:center}" +
    ".ss .kapak{border:3px solid #000;height:240mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:12mm 6mm;text-align:center;font-weight:bold;box-sizing:border-box}.ss .kb1{font-size:17pt;line-height:1.3}.ss .kb2{font-size:20pt}.ss .kb3{font-size:15pt}.ss .kb4{font-size:16pt}";
  const ON_CSS = "#svA .sy.ss{background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.18);padding-left:0;margin:0 auto;transform-origin:top left}" +
    ".svd{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:14px;align-items:start}@media(max-width:860px){.svd{grid-template-columns:1fr}}" +
    ".svl{max-height:78vh;overflow:auto;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.svl button{display:flex;gap:8px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;padding:7px 10px;cursor:pointer;font:inherit;font-size:13.5px;color:var(--ink)}" +
    ".svl button[aria-current=true]{background:var(--tmz-soft);font-weight:700}.svl .n{min-width:26px;color:var(--muted);text-align:right}.svl .dg{margin-left:auto;color:var(--warn);font-weight:700}" +
    "#svA{background:var(--surface2);border:1px solid var(--line);border-radius:8px;padding:14px;overflow:auto}.svt{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.svt button[aria-pressed=true]{background:var(--ink);color:var(--paper,#fff);border-color:var(--ink)}" +
    ".svk table input{width:100%;min-width:90px;border:1px solid var(--line);border-radius:4px;padding:4px 6px;font:inherit;font-size:13.5px;background:var(--surface)}.svk h3{margin:18px 0 6px;font-size:17px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.svk h3 .sp{flex:1}" +
    ".svk .yer{font-size:12.5px;color:var(--muted);margin:0 0 6px}.svk .yer button{border:0;background:none;color:var(--info,#2563A8);cursor:pointer;text-decoration:underline;padding:0 3px;font:inherit}.svtas{color:var(--err);font-weight:700}" +
    ".sved textarea{width:100%;min-height:52vh;font:13px/1.45 ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:6px;padding:8px;box-sizing:border-box}.svipu{font-size:12.5px;color:var(--muted);line-height:1.5}.svipu code{background:var(--surface2);padding:0 3px;border-radius:3px}" +
    ".ss .svyok{background:#FFE08A;box-shadow:0 0 0 1px #D97706;color:#7A2E00;border-radius:2px}.svyokI{background:#FFF3C4!important;border-color:#D97706!important}.svrozet{display:inline-block;font-size:11.5px;font-weight:700;color:#7A2E00;background:#FFE08A;border-radius:10px;padding:1px 8px;margin-left:6px;white-space:nowrap}.svuyari{border:1px solid #D97706;background:#FFF8E1;border-radius:8px;padding:10px 12px;margin:0 0 12px;font-size:14px;color:#3d2a00}.svuyari button{margin:3px 4px 0 0}.svl .uy{color:#B45309;font-weight:700}.svyan{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}@media(max-width:1100px){.svyan{grid-template-columns:1fr}}.svyanI{min-width:0}.svyanA{position:sticky;top:8px;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:12px;max-height:calc(100vh - 24px);display:flex;flex-direction:column}.gdb{margin:0 0 4px;font-size:16px}.gdf{display:flex;flex-wrap:wrap;gap:4px}.gdf button{font:inherit;font-size:12px;border:1px solid var(--line);background:var(--surface2);border-radius:12px;padding:2px 8px;cursor:pointer;color:var(--ink)}.gdf button[aria-pressed=true]{background:var(--ink);color:var(--paper,#fff);border-color:var(--ink)}.gdt{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}.gdl{list-style:none;margin:0;padding:0;overflow:auto;flex:1;min-height:120px;border-top:1px solid var(--line)}.gdl>li{border-bottom:1px solid var(--line)}.gdl>li>button{display:flex;gap:8px;align-items:center;width:100%;border:0;background:none;padding:6px 2px;cursor:pointer;font:inherit;font-size:13.5px;text-align:left;color:var(--ink)}.gdl>li.ac>button{font-weight:700}.gdn{min-width:24px;height:22px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}.gdn.c0{background:#FBD5D5;color:#8A1C1C}.gdn.c1{background:#DCF2E3;color:#1D5E33}.gdn.c3{background:#FFE7B3;color:#7A4A00}.gda{flex:1}.gda.svyok{background:#FFE08A;color:#7A2E00;border-radius:3px;padding:0 3px}.gdk{font-size:11.5px;color:var(--muted);white-space:nowrap}.gdd{font-size:12.5px;padding:0 4px 8px 34px}.gdd ul{margin:2px 0 6px;padding-left:16px}.svaday{margin:8px 0;padding:8px;border:1px dashed var(--line);border-radius:8px}.svaday div{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.svaday small{color:var(--muted);font-weight:400}.ss mark.svdog{background:#FFD8A8;box-shadow:0 0 0 1px #E8590C;color:#5c2400;border-radius:2px}.ss table.gnc td{height:9mm}.svdn{border-left:4px solid;border-radius:6px;padding:8px 10px;margin:0 0 8px}.svdnB{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.svdnU{margin:0 0 10px}.svdnU .svdn{margin-bottom:6px}.svdeg li{margin:3px 0}.svfark ins{background:var(--ok-soft);text-decoration:none}.svfark del{background:var(--err-soft)}";
  function cssEkle() { if (document.getElementById("svCss")) return; const st = document.createElement("style"); st.id = "svCss"; st.textContent = SCSS + ON_CSS; document.head.appendChild(st); }

  /* sayfaya sığdırma: içerik taşarsa yazı boyutunu küçült */
  let OLC = null;
  function sigdir(p, i) {
    if (!OLC) { OLC = document.createElement("div"); OLC.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden"; document.body.appendChild(OLC); }
    const html = sayfaIc(p, i);
    for (const fs of [11, 10.5, 10, 9.5, 9, 8.5, 8]) {
      OLC.innerHTML = '<section class="sy ss" style="--fs:' + fs + 'pt">' + html + "</section>";
      const ic = OLC.querySelector(".ic"), sy = OLC.firstChild;
      const yer = sy.clientHeight - parseFloat(getComputedStyle(sy).paddingTop) - parseFloat(getComputedStyle(sy).paddingBottom);
      if (ic.scrollHeight <= yer + 1) return { fs, tas: false, html };
    }
    return { fs: 8, tas: true, html };
  }
  const sayfaBolum = (p, i) => { const r = sigdir(p, i); return '<section class="sy ss" style="--fs:' + r.fs + 'pt">' + r.html + "</section>"; };

  /* ---------- yazdırma ---------- */
  async function yazdir(liste, ad, hemen) {
    if (!liste.length) return toast("Yazdırılacak sayfa yok.");
    const g = liste.map(o => sayfaBolum(o.p, o.i)).join("");
    await pdfVer(ad, g, false, SCSS + "@page{size:A4 portrait;margin:14mm}.sy.ss{margin:0 auto}", hemen);
    const d = D(), ids = liste.map(o => o.p.id), deg = degisenler().filter(o => ids.includes(o.p.id));
    if (deg.length && await onay(deg.length + " değişmiş sayfa yazdırıldı. Bu sayfalar \"basıldı\" olarak işaretlensin mi? (Değişen sayfalar listesinden düşer.)")) { hepsiBasildi(deg.map(o => o.p.id)); kaydet(); ciz(); }
  }
  const sec = ids => D().sayfalar.map((p, i) => ({ p, i })).filter(o => ids.includes(o.p.id));
  async function excelVer() {
    const d = D(), R = [["Grup", "S.No", "Adı soyadı", "Görevi", "Unvanı", "Doğum tarihi / yeri", "Ev adresi"]];
    d.komisyon.forEach((x, i) => R.push(["Sivil savunma komisyonu", i + 1, x.ad, x.gorev, x.unvan, x.dyy, ""]));
    SV().forEach(k => d.servis[k].kisi.forEach((x, i) => R.push([d.servis[k].ad, i + 1, x.ad, x.gorev, x.unvan || "", x.dogum, x.adres])));
    d.siginak.forEach((x, i) => R.push(["Sığınak amirleri", i + 1, x.ad, x.gorev, "", x.dogum, x.adres]));
    d.onay.forEach((x, i) => R.push(["Onay makamları", i + 1, x.ad, x.makam, x.unvan, "", ""]));
    d.protokol.forEach((x, i) => R.push(["Protokol (komşu kurum)", i + 1, x.mudur, x.kurum + " Müdürü", "", "", x.tel]));
    if (window.XLSX) {
      const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(R); ws["!cols"] = [28, 6, 24, 22, 22, 18, 44].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, "Sivil savunma");
      if (await dosyaKaydet(PT().dad + "_Gorevlileri.xlsx", new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) toast("Excel indirildi.");
    } else {
      const csv = "\ufeff" + R.map(r => r.map(c => '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"').join(";")).join("\r\n");
      if (await dosyaKaydet(PT().dad + "_Gorevlileri.csv", csv, "text/csv")) toast("Excel aracı yüklenemedi; CSV indirildi (Excel açar).");
    }
  }
  function gorevliBelge() {
    const d = D(); let h = "";
    const grup = (b, bas, rows) => { if (rows.length) h += '<p class="h2">' + E(b) + "</p>" + tablo(rows, bas); };
    grup("SİVİL SAVUNMA KOMİSYONU", ["GÖREVİ", "ADI SOYADI", "UNVANI", "DOĞUM YERİ VE TARİHİ"], d.komisyon.map(k => [E(k.gorev), E(k.ad), E(k.unvan), E(k.dyy)]));
    SV().forEach(k => grup(TU(d.servis[k].ad), ["S.No", "ADI SOYADI", "GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ"], d.servis[k].kisi.map((x, i) => [String(i + 1), E(x.ad), E(x.gorev), E(x.dogum), E(x.adres)])));
    grup("SIĞINAK AMİRLERİ", ["S.No", "ADI SOYADI", "GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ"], d.siginak.map((x, i) => [String(i + 1), E(x.ad), E(x.gorev), E(x.dogum), E(x.adres)]));
    return '<section class="sy ss" style="height:auto;overflow:visible;--fs:10pt"><p class="h1">SİVİL SAVUNMA PLANI GÖREVLİ LİSTESİ (' + E(d.donem) + ")</p>" + h + "</section>";
  }

  /* tek dosya HTML: çizimler içine gömülür, internetsiz açılır */
  const veriUrl = u => fetch(u).then(r => r.ok ? r.blob() : null).then(b => b ? new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(null); f.readAsDataURL(b); }) : null).catch(() => null);
  async function htmlOlustur(liste, baslik) {
    let g = liste.map(o => sayfaBolum(o.p, o.i)).join("");
    const U2 = [...new Set([...g.matchAll(/<img class="rs" src="([^"]+)"/g)].map(m => m[1]))];
    for (const u of U2) { const d = await veriUrl(u.replace(/&amp;/g, "&")); if (d) g = g.split('src="' + u + '"').join('src="' + d + '"'); }
    g = g.replace(/ onerror="[^"]*"/g, "");
    return '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + E(baslik) + '</title><style>@page{size:A4 portrait;margin:14mm}body{margin:0;background:#e9e9e9}' + SCSS +
      '.sy.ss{background:#fff;margin:10mm auto;box-shadow:0 0 0 14mm #fff,0 2px 14px 14mm rgba(0,0,0,.18)}.ust{position:sticky;top:0;z-index:5;background:#1C1F17;color:#fff;font:600 15px Arial,sans-serif;padding:10px 16px;display:flex;gap:12px;align-items:center}.ust span{flex:1}.ust button{font:inherit;padding:6px 14px;border-radius:6px;border:0;cursor:pointer}.ust .gz2{color:#ff6b6b;letter-spacing:3px}' +
      '@media print{body{background:#fff}.ust{display:none}.sy.ss{margin:0 auto;box-shadow:none}.sy+.sy{break-before:page;page-break-before:always}}</style></head><body><div class="ust"><span>' + E(baslik) + ' · ' + liste.length + ' sayfa <b class="gz2">GİZLİ</b></span><button onclick="window.print()">Yazdır / PDF</button></div>' + g + "</body></html>";
  }
  async function htmlVer(el) {
    const d = D(), tek = el && el.dataset.tek, deg = el && el.dataset.deg;
    const liste = tek ? sec([SU.sid]) : deg ? degisenler() : d.sayfalar.map((p, i) => ({ p, i }));
    if (!liste.length) return toast("Sayfa yok.");
    toast("HTML hazırlanıyor…");
    const ad = tek ? PT().dad + "_Sayfa_" + (liste[0].i + 1) : deg ? PT().dad + "_Degisen_Sayfalar" : PT().dad + "_Plani_" + (d.donem || "");
    const h = await htmlOlustur(liste, (d.kurum.okul || "") + " " + PT().ad + " " + (d.donem || ""));
    if (await dosyaKaydet(ad + ".html", h, "text/html")) toast("HTML dosyası indirildi (GİZLİ – paylaşmayın).");
  }

  /* ---------- sayfa-veri ilişkisi ---------- */
  function sayfalarda(rx) { return D().sayfalar.map((p, i) => ({ p, i })).filter(o => rx.test(o.p.metin)); }
  const grupSayfa = { komisyon: /\{\{(tablo|imza):komisyon\}\}|\{\{imza\}\}/, onay: /\{\{tablo:onay\}\}/, siginak: /\{\{tablo:siginak\}\}/, protokol: /\{\{(p:|imza:protokol)/ };
  function grupRx(g) {
    if (grupSayfa[g]) return g === "komisyon" ? /\{\{(tablo|imza):komisyon\}\}/ : grupSayfa[g];
    if (g === "kontrol") return /\{\{(liste:kontrol|tablo:personel:kontrol|tablo:servisler)\}\}/;
    return new RegExp("\\{\\{(tablo:personel:" + g + "|kurulus:" + g + "|tablo:servisler)\\}\\}");
  }
  function yerSatir(g) {
    const L = sayfalarda(grupRx(g)); if (!L.length) return "";
    return '<p class="yer">Bu bilgiler şu sayfalarda: ' + L.map(o => '<button data-sv="git" data-id="' + o.p.id + '">' + (o.i + 1) + ". s. " + E(o.p.ek || o.p.baslik) + "</button>").join(" ") + ' <button data-sv="grupYaz" data-g="' + g + '">Bu sayfaları yazdır</button></p>';
  }

  /* ---------- görünümler ---------- */

  /* ---------- kontrol listesi: örnek plana ve güncel verilere göre uygunluk denetimi ---------- */
  function periyodikler() {
    const R = [], bug = new Date();
    (Array.isArray(S.kontrol) ? S.kontrol : []).forEach(r => { if (!/(yangın|söndür|elektrik|kazan|baca|doğal ?gaz|hidrofor|paratoner|topraklama|yangın dolab)/i.test(r.ad || "")) return;
      let sonraki = "", gecti = false; if (r.son && r.periyot) { const t = new Date(r.son); t.setMonth(t.getMonth() + (+r.periyot || 0)); sonraki = t.toISOString().slice(0, 10); gecti = t < bug; }
      R.push({ ad: r.ad, per: r.periyot, son: r.son || "", sonraki, gecti }); });
    return R;
  }
  const trTarih = t => { const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(String(t || "")); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
  const bugunTr = () => { const d = new Date(); return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(); };
  function persSayilar() {
    if (!SU.pers || !SU.pers.size) return null;
    const c = { mudur: 0, mdy: 0, ogretmen: 0, memur: 0, hizmetli: 0, isci: 0, erkek: 0, kadin: 0 };
    SU.pers.forEach(v => { if (v.ayr) return; const p = v.p, g = String(p.gorev || "").toLocaleLowerCase("tr-TR"), st = p.statu || "";
      if (/müdür/.test(g) && /yard|başyard/.test(g)) c.mdy++; else if (/müdür/.test(g)) c.mudur++;
      else if (/hizmet|yardımcı personel|temizlik|yarcımcı/.test(g)) c.hizmetli++; else if (st === "ogretmen") c.ogretmen++; else if (st === "isci" || st === "gecici") c.isci++; else c.memur++;
      if (p.cins === "E") c.erkek++; if (p.cins === "K") c.kadin++; });
    return c;
  }
  const satirlar2 = (rx, pages) => { const R = []; (pages || D().sayfalar).forEach(p => p.metin.split("\n").forEach((l, j) => { if (rx.test(l)) R.push({ p, j, l }); })); return R; };
  const DUZ = {
    itfaiye110: () => { let n = 0; D().sayfalar.forEach(p => { const y = p.metin.replace(/(Şehir [İi]tfaiyesine \()110( numaraya\))/g, "$1112$2").replace(/110 nolu Şehir İtfaiyesine/g, "112 Acil Çağrı Merkezine").replace(/\|(1\. İtfaiye\|: )110 \(112\)/g, "|$1112"); if (y !== p.metin) { p.metin = y; n++; } }); return n; },
    notSil: () => { let n = 0; D().sayfalar.forEach(p => { const y = p.metin.split("\n").filter(l => !/^\s*\(NOT[:\s]/i.test(l)).join("\n"); if (y !== p.metin) { p.metin = y; n++; } }); return n; },
    gazDepo: () => { let n = 0; D().sayfalar.forEach(p => { const y = p.metin.replace(/Doğal gaz deposunda/g, "Doğal gaz kazan dairesinde").replace(/Doğal gaz deposu/g, "Doğal gaz kazan dairesi").replace(/Yakıt deposunun giriş kısmına/g, "Kazan dairesinin giriş kısmına"); if (y !== p.metin) { p.metin = y; n++; } }); return n; },
    lojman: () => { let n = 0; D().sayfalar.forEach(p => { const y = p.metin.replace(/personele ve lojmanlarda oturanlara/g, "personele ve pansiyonda kalan öğrencilere"); if (y !== p.metin) { p.metin = y; n++; } }); return n; },
    guncTablo: () => { const d = D(), p = d.sayfalar.find(x => /\{\{tablo:onay\}\}/.test(x.metin)); if (!p) return 0; p.metin = p.metin.replace("{{tablo:onay}}", "{{tablo:onay}}\n(Bu Onay Sayfası 3 nüsha olarak hazırlanacaktır.)\n(Plan üzerinde her yıl " + PT().ayAd + " ayında yapılan güncellemeler kurum müdürü tarafından imzalanacaktır.)\n{{tablo:guncelleme}}"); return 1; },
    guncEkle: () => { const m = mudur(); D().guncelleme.push({ tarih: bugunTr(), ad: (D().kurum.mudurAd || m.ad || ""), gorev: "Okul Müdürü" }); return 1; },
    isgSenk: () => { const d = D(), G = S.gorev || {}, yd = g => /yard/i.test(g || "") ? "Ekip Başı Yrd." : /başkan/i.test(g || "") ? "Ekip Başı" : "Ekip Personeli", sira = x => /yard/i.test(x.gorev || "") ? 1 : /başkan/i.test(x.gorev || "") ? 0 : 2; let n = 0;
      ["sondurme", "kurtarma", "koruma", "ilkyardim"].forEach(k => { const L = ((G[k] && G[k].kisi) || []).filter(x => x.ad); if (!L.length || !d.servis[k]) return; const eski = d.servis[k].kisi, bul = ad => eski.find(x => AN(x.ad) === AN(ad)) || planda(ad);
        d.servis[k].kisi = L.slice().sort((a, b) => sira(a) - sira(b)).map(x => { const o = bul(x.ad); return { ad: x.ad, gorev: yd(x.gorev), adres: o.adres || "", isTel: o.isTel || (d.kurum || {}).tel || "", tel: x.tel || o.tel || "" }; }); n++; }); return n; },
    katPlan: () => { const d = D(); let ilk = -1, ek = "", bas = ""; const kalan = [];
      d.sayfalar.forEach((p, i) => { if (/\{\{resim:ek1-[1-4]\.jpg\}\}/.test(p.metin)) { if (ilk < 0) { ilk = kalan.length; ek = p.ek || ""; const m = /^# (.+)$/m.exec(p.metin); bas = m ? m[1] : ""; } } else kalan.push(p); });
      if (ilk < 0) return 0; if (PK() === "sivil" && !bas) bas = "EK-1 BİNA KAT YERLEŞİM PLANI"; kalan.splice(ilk, 0, ...katSayfalari(ek, bas)); d.sayfalar = kalan; SU.sid = ""; return 1; },
    binaDuzelt: () => { let n = 0; const t = binaMetni(); D().sayfalar.forEach(p => { const y = p.metin
        .replace(/Bina, ?Bodrum,? ?zemin kat, 1\. ?kat ve 2\. ?kattan ibaret olmak üzere bir bloktan oluşmaktadır:?/, t + " Pansiyon ve spor salonu binalarının işgal ettiği saha: [[…… m²]].")
        .replace(/Betonarme olup bir blok halinde iki katlıdır ve çok pencerelidir\./, "Okul binası, pansiyon binası ve spor salonu betonarme olup ayrı bloklar halindedir ve çok pencerelidir. " + t)
        .replace(/okul binasının kaç bloktan[^\n]*/i, m => m); if (y !== p.metin) { p.metin = y; n++; } }); return n; },
    sayilar: () => { const c = persSayilar(), d = D(); if (!c) return 0; ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci"].forEach(k => d.sayilar[k] = String(c[k] || "-")); if (SU.ogr && SU.ogr.size) d.sayilar.ogrenci = String(SU.ogr.size); if (c.erkek + c.kadin) { d.sayilar.erkek = String(c.erkek); d.sayilar.kadin = String(c.kadin); } return 1; }
  };
  function denetimler() { if (D().sablon === "zon2027") return sablonDenetim(); return denetimlerEski(); }
  function sablonDenetim() {
    const d = D(), I = [], ek = (sev, baslik, aciklama, ids, fix, fixAd) => I.push({ sev, baslik, aciklama, ids: [...new Set(ids || [])], fix, fixAd }), pk = PK();
    const sy = (rx) => d.sayfalar.filter(p => rx.test(p.metin)).map(p => p.id), yil = new Date().getFullYear();
    const dn = /(\d{4})(?:\s*[-–]\s*(\d{4}))?/.exec(d.donem || ""); if (dn && dn[2] && yil > +dn[2]) ek("hata", "Plan süresi dolmuş (" + d.donem + ")", "Sivil savunma planları 5 yıl geçerlidir; yeni plan hazırlanıp onaya sunulmalı.", []);
    // eksik bilgiler ([[…]] ve boş jetonlar)
    const eks = []; EKRAN = true; try { d.sayfalar.forEach((p, i) => { const h = govdeHtml(p.metin); const n = (h.match(/class="svdog"/g) || []).length; if (n) eks.push({ p, i, n }); }); } finally { EKRAN = false; }
    if (eks.length) ek("hata", "Doldurulmamış bilgiler (" + eks.reduce((a, x) => a + x.n, 0) + " yer, " + eks.length + " sayfa)", "Şablondaki kırmızı alanlardan elimizdeki belgelerde bulunamayanlar turuncu işaretli. Kurum ve plan bilgileri sekmesinden ya da sayfayı Düzenle ile doldurun. Sayfalar: " + eks.map(x => (x.i + 1) + ". " + x.p.baslik).join("; "), eks.map(x => x.p.id));
    // bir kişi bir görev
    if (pk === "sivil") {
      const M = new Map(), yaz = (ad, yer) => { const k = AN(ad); if (!k) return; if (!M.has(k)) M.set(k, { ad, yer: [] }); M.get(k).yer.push(yer); };
      SV().forEach(k => d.servis[k].kisi.forEach(x => yaz(x.ad, d.servis[k].ad))); d.siginak.forEach(x => yaz(x.ad, x.gorev || "Sığınak"));
      const cift = [...M.values()].filter(x => x.yer.length > 1); if (cift.length) ek("hata", cift.length + " kişi birden fazla yerde görevli", "Kural 11 ve 21: bir personel yalnız bir yerde görevlendirilir; sığınak amiri ve yardımcısı servislerde görev almaz. " + cift.map(x => x.ad + " (" + x.yer.join(", ") + ")").join("; "), sy(/\{\{tablo:(personel|siginak)/));
      const ko = d.servis.kontrol.kisi.filter(x => ogrMu(x.gorev)); if (ko.length) ek("hata", "Kontrol merkezi ve karargah servisinde öğrenci var", "Kural 11: öğrenciler karargah servisinde görevlendirilemez: " + ko.map(x => x.ad).join(", "), sy(/tablo:personel:kontrol/));
      if (SU.ogr && SU.ogr.size) { const genc = []; SV().forEach(k => d.servis[k].kisi.filter(x => ogrMu(x.gorev)).forEach(x => { const o = SU.ogr.get(AN(x.ad)); const t = o && trTarih(o.dogum); if (t) { const yas = (new Date() - t) / 31557600000; if (yas < 16) genc.push(x.ad + " (" + Math.floor(yas) + ")"); } })); if (genc.length) ek("hata", genc.length + " öğrenci 16 yaşından küçük", "Kural 11: ekiplere 16 yaşından gün almış öğrenciler yazılabilir: " + genc.join(", "), sy(/tablo:personel/)); }
      const G = S.gorev || {}, ES = { sondurme: "itfaiye", kurtarma: "kurtarma", ilkyardim: "ilkyardim", koruma: "emniyet" }, yok = [];
      Object.keys(ES).forEach(k => ((G[k] && G[k].kisi) || []).filter(x => x.ad).forEach(x => { if (!d.servis[ES[k]].kisi.some(y => AN(y.ad) === AN(x.ad))) yok.push(x.ad + " → " + d.servis[ES[k]].ad); }));
      if (yok.length) ek("hata", "Yangın ekibindeki " + yok.length + " kişi servislerde aynı görevde değil", "Kural 24: yangın iç düzenlemesindeki ekiptekiler sivil savunma servislerinde de aynı görevde yer alır. " + yok.join("; "), sy(/tablo:yangin9|tablo:personel:(itfaiye|kurtarma|ilkyardim|emniyet)/));
      const tsz = [], asz = []; SV().forEach(k => d.servis[k].kisi.forEach(x => { if (!telBul(x)) tsz.push(x.ad); if (!x.adres) asz.push(x.ad); })); d.siginak.forEach(x => { if (!x.adres) asz.push(x.ad); });
      if (tsz.length) ek("hata", tsz.length + " kişinin cep telefonu yok", "Kural 26-32: servis personel listelerinde cep telefonu eksiksiz olmalı. Personel bölümüne girilen telefonlar kendiliğinden gelir; öğrenciler için Ekipler sekmesinden yazın: " + tsz.join(", "), sy(/tablo:personel/));
      if (asz.length) ek("hata", asz.length + " kişinin ev adresi yok", asz.join(", "), sy(/tablo:(personel|siginak)/));
      if (d.siginak.length < 2) ek("hata", "Sığınak amiri ve yardımcısı eksik", "Kural 21: EK-5'te sığınak amiri ve yardımcısı yazılı olmalı.", sy(/tablo:siginak/));
      if (d.komisyon.length < 7) ek("uyari", "Komisyonda " + d.komisyon.length + " kişi var, şablonda 7", "Şablon: Başkan (Müdür), Başmüdür yrd./Md. yrd. (işveren vekili), Md. yrd. (afete hazırlık), Md. yrd. (teknik işler), 2 Afete Hazırlık Kulübü öğretmeni, Rehber öğretmen. Komisyonun tamamı sayfa 3'te imza atar.", sy(/tablo:komisyon/));
      const p0 = d.protokol[0] || {}; if (!p0.kurum || !p0.tel || !p0.mudur) ek("hata", "Protokol bilgileri eksik", "Kural 15: en yakın kurumun adı, telefonu ve müdürünün adı yazılmalı (Ekipler → Protokol).", sy(/EK-27/));
      if (d.protokol.length > 1) ek("bilgi", "Şablonda tek komşu kurum var", "Plana yalnız ilk protokol (" + (p0.kurum || "") + ") basılıyor; diğer " + (d.protokol.length - 1) + " kurum şablonda yer almıyor.", sy(/EK-27/));
      const ki = isaretler(), kinds = new Set(ki.map(x => x.kind)), gerek = [["ext", "yangın söndürme cihazı"], ["hose", "yangın dolabı"], ["exit", "acil çıkış / yön okları"], ["aid", "ilk yardım dolabı"]], eksik = gerek.filter(g => !kinds.has(g[0])).map(g => g[1]);
      ek(eksik.length ? "hata" : "uyari", "EK-1 kat planlarında gösterilmesi gereken semboller", "Kural 17: yangın dolabı, musluk, tüp, ikaz butonu ve zili, acil çıkış kapıları ve yeşil yön okları, yangın merdiveni, elektrik panosu, kamera, doğalgaz vanası, ilk yardım dolabı ve “Buradasınız” sembolü gösterilmeli." + (eksik.length ? " Planlarda hiç işaretlenmemiş: " + eksik.join(", ") + "." : "") + " İkaz butonu/zili, elektrik panosu, kamera, doğalgaz vanası ve Buradasınız işaretlerini Planlar bölümünden kontrol edin.", sy(/\{\{kat:/));
      ek("uyari", "Acil toplanma bölgesi krokisi ve çevre krokisi", "Kural 17-18: bina dışındaki acil toplanma bölgesi ayrı bir krokiyle gösterilmeli (şu an dosya yok). EK-2 çevre krokisinde toplanma alanı, bahçe aydınlatma lambaları, giriş-çıkışlar ve sokak/cadde adları bulunmalı; mevcut krokide toplanma alanı, lambalar ve sokak adları yok.", sy(/resim:(toplanma|ek2)/));
      const ek8 = ek8Satirlar(); if (!ek8.some(x => x.var)) ek("hata", "EK-8 yangın söndürme malzemeleri boş", "Kurum ve plan bilgileri → EK-8 bölümünden girin.", sy(/tablo:ek8/)); else { const ys = ek8.filter(x => x.var && !x.yer); if (ys.length) ek("uyari", "EK-8'de yeri yazılmamış malzeme", ys.map(x => x.ad).join("; "), sy(/tablo:ek8/)); }
      ek("uyari", "Malzeme listelerinde MEVCUT sütunu", "EK-3, EK-4 ve EK-11…EK-25 listelerinde kadro sayıları ekip mevcudunuza göre kendiliğinden hesaplandı; MEVCUT sütunu şablondaki gibi “-” bırakıldı. Kural 19-31: okulda bulunan malzemelerin sayısını yazın (sayfayı açıp Düzenle).", sy(/\{\{(uye|ekip):|SIĞINAK DONATIMI|TIBBİ MALZEMELER/));
      ek("uyari", "VI. Bölüm ödenek tutarları", "Kural 16: tutarlar şablondaki temsili rakamlar; okulun 5 yıllık (" + (d.donem || "") + ") ihtiyacına göre yazılmalı.", sy(/\{\{yil:/));
    }
    if (pk === "yangin") {
      ["sondurme", "kurtarma", "koruma", "ilkyardim"].forEach(k => { const L = (d.servis[k] || { kisi: [] }).kisi, ids = sy(new RegExp("tablo:ekip:" + k));
        if (!L.length) ek("hata", (d.servis[k] || {}).ad + " boş", "İSG → Görevlendirmeler bölümündeki ekipten aktarın.", ids, "isgSenk", "İSG ekiplerinden al");
        else if (!L.some(x => /başı/i.test(x.gorev || "") && !/yrd/i.test(x.gorev || ""))) ek("hata", d.servis[k].ad + ": ekip başı yok", "Her ekipte bir ekip başı bulunur.", ids);
        const isg = ((S.gorev && S.gorev[k] && S.gorev[k].kisi) || []).filter(x => x.ad).map(x => AN(x.ad)).sort().join("|"), pl = L.map(x => AN(x.ad)).sort().join("|"); if (isg && isg !== pl) ek("uyari", d.servis[k].ad + " İSG'deki ekiple aynı değil", "Kural 24 gereği yangın ekibi sivil savunma servisleriyle aynı olmalı.", ids, "isgSenk", "İSG'deki ekiple eşitle");
        const tsz = L.filter(x => !telBul(x) || !x.adres).map(x => x.ad); if (tsz.length) ek("hata", d.servis[k].ad + ": adres/telefon eksik", tsz.join(", "), ids); });
      const ks = (d.servis.katsorumlu || { kisi: [] }).kisi; if (ks.length < 2) ek("uyari", "Bina sorumlusu ve yardımcısı (EK-1 afiş)", "Afişteki bina sorumlusu ve yardımcısı kat yangın güvenliği sorumlularından ilk ikisi olarak alınır.", sy(/yangin:ek1/));
    }
    if (SU.pers && SU.pers.size) { const L = yabancilar(); if (L.length) ek("uyari", L.length + " kişi güncel listelerde yok", L.map(x => x.ad).join(", "), [...uyariSayfalari()]); }
    try { d.sayfalar.forEach((p, i) => { if (sigdir(p, i).tas) ek("uyari", (i + 1) + ". sayfa taşıyor", "İçerik en küçük yazı boyutunda da sayfaya sığmıyor; sayfayı ikiye bölün.", [p.id]); }); } catch (e) { }
    ek("bilgi", "Çıktı kuralları", "Tüm sayfalar (krokiler hariç) siyah-beyaz basılır; her sayfanın sağ altı mühürlenip müdürce paraflanır; bölüm ve ek sonlarında müdürün adı, imzası ve mührü bulunur. Merkez dışı ilçe okulu olduğumuz için 3 dosya hazırlanır, ikisine 4'er onay sayfası konup İlçe MEM'e teslim edilir.", []);
    return I;
  }
  function denetimlerEski() {
    const d = D(), I = [], ek = (sev, baslik, aciklama, ids, fix, fixAd) => I.push({ sev, baslik, aciklama, ids: [...new Set(ids || [])], fix, fixAd });
    const T = d.sayfalar.map(p => p.metin).join("\n"), yil = new Date().getFullYear();
    // plan dönemi
    const dn = /(\d{4})\s*[-–]\s*(\d{4})/.exec(d.donem || ""); if (dn) { if (yil > +dn[2]) ek("hata", "Plan döneminin süresi dolmuş (" + d.donem + ")", "Yeni dönem için plan güncellenmeli ve onaya sunulmalı.", []); else if (yil === +dn[2]) ek("uyari", "Plan döneminin son yılı (" + d.donem + ")", "Yıl içinde yeni dönem planı hazırlanmalı.", []); }
    // yıllık güncelleme
    if (!/\{\{tablo:guncelleme\}\}/.test(T)) ek("uyari", "Onay sayfasında yıllık güncelleme tablosu yok", "Örnek planda onay tablosunun altında \"3 nüsha\" notu ve her yıl " + PT().ayAd + " ayında müdürce imzalanan güncelleme tablosu bulunuyor.", d.sayfalar.filter(p => /\{\{tablo:onay\}\}/.test(p.metin)).map(p => p.id), "guncTablo", "Onay sayfasına ekle");
    else { const bas = new Date(new Date().getMonth() >= PT().ay ? yil : yil - 1, PT().ay, 1), son = d.guncelleme.map(x => trTarih(x.tarih)).filter(Boolean).sort((a, b) => b - a)[0];
      if (!son || son < bas) ek("uyari", "Bu yılın (" + PT().ayAd + " " + bas.getFullYear() + ") güncellemesi işlenmemiş", "Plan gözden geçirildikten sonra güncelleme tablosuna bugünün tarihi ve müdürün adı yazılır; onay sayfası yeniden yazdırılıp imzalanır.", d.sayfalar.filter(p => /\{\{tablo:guncelleme\}\}/.test(p.metin)).map(p => p.id), "guncEkle", "Bugünün güncellemesini işle"); }
    if (d.onay.some(o => !o.tarih)) ek("bilgi", "Onay tarihleri boş", "Onay makamları imzaladıktan sonra tarihleri Ekipler ve görevliler → Onay makamları bölümüne yazın.", d.sayfalar.filter(p => /\{\{tablo:onay\}\}/.test(p.metin)).map(p => p.id));
    // doğrulanacak bilgiler
    const dg = satirlar2(/\[\[/); const dgS = d.sayfalar.filter(p => /\[\[/.test(p.metin) || (/\{\{(k:(mudurEv|mudurCep|tarih|mudurAd)|say:|grup:)/.test(p.metin) && (EKRAN = true, (() => { try { return govdeHtml(p.metin).includes("svdog"); } finally { EKRAN = false; } })())));
    if (dgS.length) ek("uyari", "Doldurulması/doğrulanması gereken bilgiler", "Sayfalarda sarı-turuncu işaretli yerleri okulunuza göre doldurun ya da doğrulayın (işaret çıktıda görünmez). Düzeltmek için sayfayı açıp Düzenle'ye basın veya Kurum ve plan bilgilerini doldurun.", dgS.map(p => p.id));
    // şablon artıkları ve eski bilgiler
    const nt = satirlar2(/^\s*\(NOT[:\s]/i); if (nt.length) ek("hata", "Şablondan kalmış açıklama notları", "\"(NOT: …)\" ile başlayan satırlar örnek plandaki yönlendirmelerdir, plandan çıkarılmalı: " + nt.map(x => "“" + x.l.slice(0, 60) + "…”").join(" "), nt.map(x => x.p.id), "notSil", "Bu notları sil");
    const it = satirlar2(/(İtfaiye|itfaiye)[^|]*\b110\b|\b110\b[^|]*(İtfaiye|itfaiye)/); if (it.length) ek("hata", "İtfaiye numarası 110 olarak yazılmış", "Acil çağrılar 112 tek numarada birleştirildi; talimatlarda 112 yazılmalı.", it.map(x => x.p.id), "itfaiye110", "112 olarak düzelt");
    const gz = satirlar2(/Doğal gaz deposu|Yakıt deposunun giriş/); if (gz.length) ek("uyari", "\"Doğal gaz deposu\" ifadesi", "Doğal gazda depo olmaz; kazan dairesi olarak düzeltilmeli.", gz.map(x => x.p.id), "gazDepo", "Kazan dairesi olarak düzelt");
    const lj = satirlar2(/lojman/i).filter(x => !/lojman bulunmamaktadır/i.test(x.l)); if (lj.length) ek("uyari", "Lojman ifadesi", "Okulda lojman yoksa \"pansiyonda kalan öğrencilere\" olarak değiştirilmeli.", lj.map(x => x.p.id), "lojman", "Pansiyon olarak düzelt");
    if (PK() === "sivil") {
      const jv = satirlar2(/jeneratör[^.]*bulunmaktadır|1 adet jeneratör/i), jy = satirlar2(/jeneratör temin|jeneratör yok/i); if (jv.length && jy.length) ek("uyari", "Jeneratör bilgisi çelişkili", "Bir sayfada jeneratör var, diğerinde temin edilmeli yazıyor. Müessese çevre krokisinde (EK-2) jeneratör J harfiyle gösterildiğinden \"temin edilmelidir\" ifadeleri düzeltilmeli.", jv.concat(jy).map(x => x.p.id));
      const k2 = satirlar2(/iki katlı/i), bd = satirlar2(/Bodrum/); const bb = satirlar2(/bir bloktan oluşmaktadır|bir blok halinde/i); if (bb.length || (k2.length && bd.length)) ek("hata", "Bina bilgileri yalnız okul binasına göre yazılmış", "Plan tek bloklu okul binasına göre hazırlanmış; pansiyon binası ve spor salonu yok, kat sayıları da sayfalar arasında çelişkili. Düğme bina ve kat bilgilerini Planlar bölümündeki üç binaya göre yeniden yazar (pansiyon ve spor salonu alanını siz doldurursunuz).", bb.concat(k2, bd).map(x => x.p.id), "binaDuzelt", "3 binaya göre düzelt");
      const sg = satirlar2(/Sığınak Yeri\s+\d+\s*kişi/i); if (sg.length) { const kap = [...sg[0].l.matchAll(/Sığınak Yeri\s+(\d+)\s*kişi/gi)].reduce((a, m) => a + +m[1], 0), sy = d.sayilar, top = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"].reduce((a, k) => a + (parseInt(sy[k], 10) || 0), 0); if (kap && top && kap < top) ek("hata", "Sığınma yeri kapasitesi yetersiz", "Toplam kapasite " + kap + " kişi, okul mevcudu " + top + " kişi.", sg.map(x => x.p.id)); }
      const top = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"].reduce((a, k) => a + (parseInt(d.sayilar[k], 10) || 0), 0), n3 = satirlar2(/399 kişiye kadar/); if (n3.length && top > 399) ek("uyari", "Servis tablosu notu okul mevcuduyla uyuşmuyor", "Not 399 kişiye kadar olan okullar için; mevcut " + top + " kişi. Örnek planda 400–599 kişilik okullar için daha kalabalık servisler öngörülüyor.", n3.map(x => x.p.id));
      SV().forEach(k => { const L = d.servis[k].kisi; if (!L.some(x => basMi(x.gorev))) ek("hata", d.servis[k].ad + ": ekip başı/amir yok", "Her serviste bir ekip başı (kontrol merkezinde servis amiri) bulunmalı.", sayfalarda(grupRx(k)).map(o => o.p.id)); });
      const kb = d.komisyon.find(x => /başkan/i.test(x.gorev)), isv = S.gorev && S.gorev.isveren && S.gorev.isveren.kisi && S.gorev.isveren.kisi[0]; if (kb && isv && AN(kb.ad) !== AN(isv.ad)) ek("uyari", "Komisyon başkanı ile İSG işvereni farklı", "Komisyon başkanı: " + kb.ad + " · İSG işvereni (okul müdürü): " + isv.ad + ". Okul müdürü değiştiyse Kişi değiştir ile güncelleyin.", sayfalarda(grupRx("komisyon")).map(o => o.p.id));
    }
    if (PK() === "yangin") {
      const sy = d.sayilar, N = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"].reduce((a, k) => a + (parseInt(sy[k], 10) || 0), 0), c200 = Math.max(1, Math.ceil(N / 200));
      const GER = { sondurme: [8, "bir ekip ekip başı ile birlikte 8-10 kişi"], kurtarma: [c200 * 8, "her 200 kişiye 8 kişilik bir ekip"], koruma: [c200 * 4, "her 200 kişiye 4 kişi"], ilkyardim: [c200 * 7, "her 200 kişiye 7 kişilik bir ekip"] };
      Object.keys(GER).forEach(k => { const L = (d.servis[k] || { kisi: [] }).kisi, ids = sayfalarda(new RegExp("\\{\\{tablo:ekip:" + k + "\\}\\}")).map(o => o.p.id);
        if (L.length < GER[k][0]) ek("uyari", d.servis[k].ad + ": " + L.length + " kişi (en az " + GER[k][0] + " olmalı)", "Yönetmeliğe göre " + GER[k][1] + " (okul mevcudu " + (N || "?") + "). Ekibi İSG → Görevlendirmeler bölümünden tamamlayıp \"İSG ekiplerinden al\" ile aktarın.", ids);
        if (L.length && !L.some(x => /başı/i.test(x.gorev || "") && !/yrd/i.test(x.gorev || ""))) ek("hata", d.servis[k].ad + ": ekip başı yok", "Her ekipte bir ekip başı bulunmalı.", ids);
        const isg = ((S.gorev && S.gorev[k] && S.gorev[k].kisi) || []).filter(x => x.ad).map(x => AN(x.ad)).sort().join("|"), pl = L.map(x => AN(x.ad)).sort().join("|");
        if (isg && isg !== pl) ek("uyari", d.servis[k].ad + " İSG'deki ekiple aynı değil", "İSG → Görevlendirmeler bölümündeki ekip değişmiş. Planı İSG ile aynı yapmak için düğmeyi kullanın (adres ve telefonlar korunur).", ids, "isgSenk", "İSG'deki ekiple eşitle"); });
      if (!(d.servis.katsorumlu && d.servis.katsorumlu.kisi.length)) ek("uyari", "Kat yangın güvenliği sorumluları belirlenmemiş", "Okul binasının her katı, pansiyon ve spor salonu için birer sorumlu yazın (Ekipler ve görevliler → Kat yangın güvenliği sorumluları).", sayfalarda(/katsorumlu/).map(o => o.p.id));
      const P = periyodikler(), ps = sayfalarda(/\{\{tablo:periyodik\}\}/).map(o => o.p.id);
      if (!P.length) ek("bilgi", "Periyodik kontrol kayıtları yok", "Yangın söndürme cihazları, elektrik tesisatı, kazan ve baca kontrollerini İSG → Periyodik kontroller bölümüne girerseniz burada ve planda görünür.", ps);
      P.filter(x => x.gecti).forEach(x => ek("hata", "Süresi geçmiş kontrol: " + x.ad, "Son kontrol " + isoTr(x.son) + ", sonraki " + isoTr(x.sonraki) + " olmalıydı.", ps));
      const yz = P.filter(x => !x.son); if (yz.length) ek("bilgi", yz.length + " periyodik kontrolün tarihi girilmemiş", yz.map(x => x.ad).join("; "), ps);
    }
    if (PK() === "sabotaj") {
      const f = (d.servis.fiziki || { kisi: [] }).kisi.length, t = (d.servis.teknik || { kisi: [] }).kisi.length; if (f + t < 7) ek("hata", "Koruma grupları en az 7 kişi olmalı", "Fiziki koruma (" + f + ") ve teknik koruma (" + t + ") grupları birlikte en az 7 kişiden oluşmalı.", sayfalarda(/\{\{tablo:grup:/).map(o => o.p.id));
      if (!(d.servis.amir && d.servis.amir.kisi.length)) ek("hata", "Koruma ve güvenlik amiri belirlenmemiş", "Genellikle bir müdür yardımcısı görevlendirilir (Ekipler ve görevliler bölümünden).", sayfalarda(/\{\{grup:amir\}\}/).map(o => o.p.id));
    }
    const eskiK = d.sayfalar.filter(p => /\{\{resim:ek1-[1-4]\.jpg\}\}/.test(p.metin));
    if (eskiK.length) { if (!SU.kat) katYukle(); const n = SU.kat ? Object.keys(SU.kat).length : 0;
      ek("hata", "Kat planları eski (taranmış, yalnız okul binası)", "Bu sayfalardaki kat planları eski taramalar ve pansiyon ile spor salonunu içermiyor. Düğme bunların yerine Planlar bölümünde hazırladığımız güncel acil kaçış planlarını koyar" + (n ? " (" + n + " kat: okul, pansiyon ve spor salonu)" : "") + "; planlarda yaptığınız değişiklikler bu sayfalara kendiliğinden yansır.", eskiK.map(p => p.id), n ? "katPlan" : null, "Güncel kat planlarını koy"); }
    // kişiler ve sayılar
    if (SU.pers && SU.pers.size) { const L = yabancilar().filter(x => x.du !== "ogryok"), O = yabancilar().filter(x => x.du === "ogryok"), us = uyariSayfalari();
      if (L.length) ek("uyari", L.length + " kişi personel listesinde yok / ayrılmış", L.map(x => x.ad).join(", "), [...us]);
      if (O.length) ek("uyari", O.length + " öğrenci güncel öğrenci listesinde yok", "Mezun ya da ayrılmış olabilirler. \"Eskimiş öğrencileri yenile\" ile 10. sınıf ve yurtta kalanlardan yenilerini yerleştirebilirsiniz.", [...us]);
      const c = persSayilar(); if (c && d.sayilar && (d.sayilar.ogretmen != null || PK() === "sabotaj")) { const fark = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci"].filter(k => (parseInt(d.sayilar[k], 10) || 0) !== c[k]); const og = SU.ogr && SU.ogr.size && (parseInt(d.sayilar.ogrenci, 10) || 0) !== SU.ogr.size;
        if (fark.length || og) ek("uyari", "Personel/öğrenci sayıları güncel değil", "Planda: " + fark.map(k => k + " " + (d.sayilar[k] || "-")).join(", ") + (og ? ", öğrenci " + (d.sayilar.ogrenci || "-") : "") + " · Sistemde: " + fark.map(k => k + " " + c[k]).join(", ") + (og ? ", öğrenci " + SU.ogr.size : "") + ".", sayfalarda(/\{\{(tablo:sayilar|say:)/).map(o => o.p.id), "sayilar", "Sayıları sistemden güncelle"); } }
    return I;
  }
  const SEV = { hata: ["Düzeltilmeli", "#B42318", "#FDECEA"], uyari: ["Kontrol edin", "#B45309", "#FFF4DE"], bilgi: ["Bilgi", "#1F5FA8", "#E8F1FB"] };
  function denetimSayfa() { const M = new Map(); (SU.den || []).forEach((x, i) => x.ids.forEach(id => { if (!M.has(id)) M.set(id, []); M.get(id).push(i); })); return M; }
  function denetimKart(x, i, kisa) {
    const sv = SEV[x.sev], d = D();
    return '<div class="svdn" style="border-left-color:' + sv[1] + ";background:" + sv[2] + '"><div><b style="color:' + sv[1] + '">' + sv[0] + "</b> · <b>" + E(x.baslik) + "</b></div>" + (kisa ? "" : '<div class="svipu" style="color:inherit">' + E(x.aciklama) + "</div>") +
      '<div class="svdnB">' + (kisa ? "" : x.ids.map(id => { const j = d.sayfalar.findIndex(p => p.id === id); return j < 0 ? "" : '<button class="btn sm" data-sv="git" data-id="' + id + '">' + (j + 1) + ". s." + "</button>"; }).join("")) + (x.fix ? '<button class="btn sm pri" data-sv="dnDuz" data-i="' + i + '">' + E(x.fixAd) + "</button>" : "") + "</div></div>";
  }
  function vDenetim() {
    const L = SU.den || [], say = k => L.filter(x => x.sev === k).length;
    let h = '<div class="toolbar"><span class="say">Plan, <b>örnek ' + (PK() === "sabotaj" ? "sabotajlara karşı koruma planı" : "sivil savunma planı") + "</b> ve sistemdeki güncel personel, öğrenci ve İSG bilgileriyle karşılaştırıldı: " + say("hata") + " düzeltilmesi gereken, " + say("uyari") + " kontrol edilmesi gereken, " + say("bilgi") + " bilgi.</span>" +
      '<button class="btn sm" data-sv="dnYaz" data-h="1">Yazdır</button><button class="btn sm" data-sv="dnYaz">PDF indir</button><button class="btn sm" data-sv="dnXls">Excel indir</button></div>';
    if (!L.length) return h + '<section class="panel"><p>Kontrol edilecek bir şey bulunmadı.</p></section>';
    return h + '<section class="panel">' + L.map((x, i) => denetimKart(x, i)).join("") + "</section>";
  }
  function denetimTablo() { const d = D(); return (SU.den || []).map((x, i) => [i + 1, SEV[x.sev][0], x.baslik, x.aciklama, x.ids.map(id => d.sayfalar.findIndex(p => p.id === id) + 1).filter(n => n > 0).join(", ")]); }
  function ustBar() {
    const n = degisenler().length;
    const b = (k, t) => '<button class="btn sm" data-sv="alt" data-k="' + k + '" aria-pressed="' + (SU.alt === k) + '">' + t + "</button>";
    return '<div class="svt">' + b("sayfa", "Plan sayfaları") + b("ekip", "Ekipler ve görevliler") + b("kurum", "Kurum ve plan bilgileri") + b("degisen", "Değişen sayfalar" + (n ? " (" + n + ")" : "")) + b("denetim", "Kontrol listesi" + ((SU.den || []).filter(x => x.sev !== "bilgi").length ? " (" + (SU.den || []).filter(x => x.sev !== "bilgi").length + ")" : "")) + "</div>";
  }
  function yabancilar() {
    const d = D(), M = new Map();
    const ek = (x, yer) => { const du = persDurum(x.ad, x.gorev); if (!du) return; const k = AN(x.ad); if (!M.has(k)) M.set(k, { ad: x.ad, du, yer: [] }); M.get(k).yer.push(yer); };
    d.komisyon.forEach(x => ek(x, "Komisyon")); SV().forEach(k => d.servis[k].kisi.forEach(x => ek(x, d.servis[k].ad))); d.siginak.forEach(x => ek(x, "Sığınak"));
    ["sondurme", "kurtarma", "ilkyardim", "koruma"].forEach(k => ((S.gorev && S.gorev[k] && S.gorev[k].kisi) || []).forEach(x => ek(x, "İSG " + ISG_AD[k] + " ekibi")));
    return [...M.values()];
  }
  function uyariKutu() {
    if (!SU.pers) return "";
    if (!SU.pers.size) return '<div class="svuyari">Personel bilgilerine ulaşılamadı; personel olmayan isimler işaretlenemedi.</div>';
    const oh = SU.ogrHata ? '<p class="svipu" style="margin:6px 0 0">Öğrenci listesi okunamadı (' + E(SU.ogrHata) + '); öğrenciler kontrol edilemedi.</p>' : "";
    const L = yabancilar(); if (!L.length) return oh ? '<div class="svuyari">' + oh + "</div>" : "";
    const no = L.filter(x => x.du === "ogryok").length;
    return '<div class="svuyari"><b>' + L.length + " isim</b> güncel listelerde yok" + (no ? " (" + no + " öğrenci güncel öğrenci listesinde yok, mezun ya da ayrılmış olabilir)" : "") + ". Sayfalarda <span class=\"svrozet\" style=\"margin:0\">sarı</span> görünürler (çıktıda renk olmaz). Değiştirmek için isme tıklayın:<br>" +
      L.map(x => '<button class="btn sm" data-sv="kisiDeg" data-ad="' + E(x.ad) + '" title="' + E(DURUM_AD[x.du] + " · " + x.yer.join(", ")) + '">' + E(x.ad) + (x.du === "ayrildi" ? " (ayrılmış)" : x.du === "ogryok" ? " (öğrenci)" : "") + "</button>").join("") + (no ? '<div style="margin-top:6px"><button class="btn sm pri" data-sv="ogrYenile">Eskimiş ' + no + ' öğrenciyi yenile (10. sınıf ve yurt öncelikli)</button></div>' : "") + oh + "</div>";
  }
  function uyariSayfalari() {
    const S2 = new Set(); if (!SU.pers || !SU.pers.size) return S2;
    EKRAN = true; try { D().sayfalar.forEach(p => { if (/\{\{/.test(p.metin) && govdeHtml(p.metin).includes("svyok")) S2.add(p.id); }); } finally { EKRAN = false; }
    return S2;
  }
  async function persYukle() {
    const L = await personelListe(), bug = new Date().toISOString().slice(0, 10), M = new Map();
    L.forEach(p => { if (p && p.ad) M.set(AN(p.ad), { p, ayr: !!(p.ayrilis && p.ayrilis < bug) }); });
    SU.pers = M; if (!SU.ogr) await ogrYukle(); await yurtYukle(); return L;
  }
  function vSayfa() {
    const d = D(), L = d.sayfalar, ara = NR(SU.ara);
    if (!L.find(p => p.id === SU.sid)) SU.sid = (L[0] || {}).id || "";
    const i = L.findIndex(p => p.id === SU.sid), p = L[i], deg = new Set(degisenler().map(o => o.p.id));
    const uyS = uyariSayfalari(), dnS = denetimSayfa();
    const liste = L.map((x, j) => ({ x, j })).filter(o => !ara || NR(o.x.baslik + " " + o.x.ek + " " + o.x.metin).includes(ara))
      .map(o => '<button data-sv="git" data-id="' + o.x.id + '" aria-current="' + (o.x.id === SU.sid) + '"><span class="n">' + (o.j + 1) + "</span><span>" + E(o.x.baslik) + "</span>" + (dnS.has(o.x.id) ? '<span class="uy" title="Kontrol listesinde bu sayfayla ilgili madde var">⚠</span>' : uyS.has(o.x.id) ? '<span class="uy" title="Personel listesinde olmayan isim var">!</span>' : "") + (deg.has(o.x.id) ? '<span class="dg" title="Son basımdan sonra değişti">●</span>' : "") + "</button>").join("");
    let on = "";
    if (p) { EKRAN = true; let r; try { r = sigdir(p, i); } finally { EKRAN = false; } on = (dnS.has(p.id) ? '<div class="svdnU">' + dnS.get(p.id).map(j => denetimKart(SU.den[j], j, true)).join("") + '<button class="btn sm" data-sv="alt" data-k="denetim">Kontrol listesinin tamamı</button></div>' : "") + (r.tas ? '<p class="svtas">Bu sayfa A4\'e sığmıyor; metni kısaltın ya da sayfayı ikiye bölün.</p>' : "") + '<div id="svOlc"><section class="sy ss" style="--fs:' + r.fs + 'pt">' + r.html + "</section></div>"; }
    return uyariKutu() + '<div class="toolbar"><input type="search" id="svAra" placeholder="Sayfalarda ara (ör. itfaiye, EK-16, sığınak)" value="' + E(SU.ara) + '" style="flex:1;min-width:200px">' +
      '<button class="btn sm" data-sv="tumYaz" data-h="1">Tüm planı yazdır</button><button class="btn sm" data-sv="tumYaz">Tüm planı PDF</button><button class="btn sm" data-sv="htmlVer">HTML indir</button><button class="btn sm" data-sv="excel">Excel indir</button></div>' +
      '<div class="svd"><div class="svl">' + (liste || '<p style="padding:10px">Eşleşen sayfa yok.</p>') + "</div><div>" +
      (p ? '<div class="toolbar"><button class="btn sm" data-sv="kay" data-y="-1"' + (i ? "" : " disabled") + '>‹ Önceki</button><span class="say"><b>' + (i + 1) + ". sayfa</b> · " + E(p.ek ? p.ek + " · " : "") + E(p.baslik) + (deg.has(p.id) ? ' · <span style="color:var(--warn)">son basımdan sonra değişti</span>' : "") + "</span>" +
        '<button class="btn sm" data-sv="kay" data-y="1"' + (i < L.length - 1 ? "" : " disabled") + '>Sonraki ›</button><button class="btn sm pri" data-sv="duzen">Düzenle</button>' + ((m => m ? '<button class="btn sm" data-sv="kacisDuz" data-b="' + E(m[1]) + '" data-f="' + E(m[2]) + '" title="Planlar bölümünde bu katın acil kaçış planı açılır; kaçış yolu ekleyip silebilirsiniz">Kaçış yolu ekle / çıkar</button><button class="btn sm" data-sv="katYenile" title="Planlar bölümünde yaptığınız değişiklikleri bu sayfaya al">Planı yenile</button>' : "")(/\{\{kat:([\w-]+):([\w-]+)\}\}/.exec(p.metin))) + '<button class="btn sm" data-sv="tekYaz" data-h="1">Bu sayfayı yazdır</button><button class="btn sm" data-sv="tekYaz">PDF indir</button><button class="btn sm" data-sv="htmlVer" data-tek="1">HTML</button></div><div id="svA">' + on + "</div>" : "") + "</div></div>";
  }
  function satirlar(g, L, alan) {
    const kont = g !== "onay" && g !== "protokol"; SU.gh = null;
    return L.map((x, n) => { const du = kont ? persDurum(x.ad, x.gorev) : ""; return "<tr>" + alan.map(a => '<td><input data-svf="' + g + "|" + n + "|" + a[0] + '" value="' + E(x[a[0]]) + '"' + (a[0] === "ad" ? ' list="' + (ogrMu(x.gorev) ? "svOgrDl" : "kisiDl") + '"' + (du ? ' class="svyokI" title="' + DURUM_AD[du] + '"' : "") : "") + ' aria-label="' + a[1] + '"></td>').join("") + '<td style="white-space:nowrap">' + (kont && x.ad ? gorevRozet(x.ad) : "") + ((x.ad || x.mudur) ? '<button class="btn sm' + (du ? " pri" : "") + '" data-sv="kisiDeg" data-ad="' + E(x.ad || x.mudur) + '" title="' + (du ? DURUM_AD[du] + " – " : "") + 'Yerine başka birini koy; yeni kişinin bilgileri kendiliğinden gelir">Değiştir</button> ' : "") + '<button class="btn sm dng" data-sv="satSil" data-g="' + g + '" data-n="' + n + '" aria-label="Satırı sil">Sil</button></td></tr>'; }).join("");
  }
  function gorevRozet(ad) { if (!SU.gh) SU.gh = gorevHarita(); const g = SU.gh.get(AN(ad)); const n = g ? g.isg.length + g.sivil.length + g.sabotaj.length : 0; return '<span class="svrozet" style="background:' + (n >= 3 ? "#FBD5D5;color:#7A1F1F" : "#E6EEF7;color:#1F3A5F") + '" title="' + E(g ? g.isg.concat(g.sivil, g.sabotaj).join("\n") : "") + '">' + n + " görev</span> "; }
  function ogrDl() { if (!SU.ogr || !SU.ogr.size) return ""; return '<datalist id="svOgrDl">' + [...SU.ogr.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr")).map(o => '<option value="' + E(o.ad) + '">' + E(o.sinif) + "</option>").join("") + "</datalist>"; }
  function grupTab(g, baslik, L, alan, ek) {
    return '<h3>' + E(baslik) + ' <span class="sp"></span>' + (ek || "") + '<button class="btn sm" data-sv="satEkle" data-g="' + g + '">+ Kişi ekle</button></h3>' + yerSatir(g.split(".")[0] === "servis" ? g.split(".")[1] : g) +
      '<div style="overflow:auto"><table class="l"><thead><tr>' + alan.map(a => "<th>" + a[1] + "</th>").join("") + "<th></th></tr></thead><tbody>" + satirlar(g, L, alan) + "</tbody></table></div>";
  }
  function vEkip() {
    const d = D(), KA = [["ad", "Adı soyadı"], ["gorev", "Görevi"], ["dogum", "Doğum tarihi"], ["adres", "Ev adresi"]];
    let h = uyariKutu() + '<div class="toolbar"><span class="say">Bir ismi değiştirdiğinizde bağlı sayfalar kendiliğinden güncellenir ve <b>Değişen sayfalar</b> listesine düşer.</span>' +
      '<button class="btn sm pri" data-sv="kisiDeg">Kişi değiştir</button><button class="btn sm" data-sv="isgAl">İSG ekiplerinden al</button><button class="btn sm" data-sv="persAl">Personel bilgileriyle eşitle</button>' +
      '<button class="btn sm" data-sv="gYaz" data-h="1">Yazdır</button><button class="btn sm" data-sv="gYaz">PDF indir</button><button class="btn sm" data-sv="excel">Excel indir</button></div><div class="svk">';
    const G = PT().gruplar, KS = PK() === "sabotaj" ? [["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["gorev", "Gruptaki görevi"], ["tel", "İş ve ev telefonu"]] : KA;
    const ALAN = k => PK() !== "yangin" ? KS : (k === "katsorumlu" || k === "amir") ? [["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["gorev", k === "amir" ? "Görevi" : "Sorumlu olduğu kat / bina"], ["tel", "Telefonu"]] : [["ad", "Adı soyadı"], ["gorev", "Ekipteki görevi"], ["adres", "İkametgâh adresi"], ["isTel", "İş tel"], ["tel", "Cep tel"]];
    if (G.includes("komisyon")) h += grupTab("komisyon", "Sivil savunma komisyonu", d.komisyon, [["gorev", "Görevi"], ["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["dyy", "Doğum yeri-tarihi"]]);
    SV().forEach(k => { const s = d.servis[k]; h += grupTab("servis." + k, s.ad + " (" + s.kisi.length + " kişi)", s.kisi, ALAN(k), PT().esle[k] ? '<span class="yer" style="margin:0">İSG karşılığı: ' + ISG_AD[PT().esle[k]] + " ekibi</span>" : ""); });
    if (G.includes("siginak")) h += grupTab("siginak", "Sığınak amirleri", d.siginak, KA);
    h += grupTab("onay", "Onay makamları", d.onay, [["makam", "Makam"], ["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["tarih", "Onay tarihi"]]);
    if (G.includes("protokol")) h += grupTab("protokol", "Karşılıklı yardımlaşma protokolü – komşu kurumlar", d.protokol, [["kurum", "Kurum"], ["mudur", "Müdürü"], ["tel", "Telefonu"]]);
    return yanaKoy(ogrDl() + h + "</div>");
  }

  /* ---------- görev dağılımı (İSG görevlendirmeleri + sivil savunma) ---------- */
  function gorevHarita() {
    const M = new Map(), ek = (ad, kay, gor) => { const k = AN(ad); if (!k) return; if (!M.has(k)) M.set(k, { ad, isg: [], sivil: [], sabotaj: [] }); M.get(k)[kay].push(gor); };
    try { (typeof ROLLER !== "undefined" ? ROLLER : []).forEach(r => ((S.gorev && S.gorev[r.k] && S.gorev[r.k].kisi) || []).forEach(x => ek(x.ad, "isg", r.ad + (x.gorev ? " – " + x.gorev : "")))); } catch (e) { }
    if (S.sivil) {
      const d = duzenle(S.sivil);
      d.komisyon.forEach(x => ek(x.ad, "sivil", "Sivil savunma komisyonu – " + (x.gorev || "Üye")));
      Object.keys(d.servis).forEach(k => d.servis[k].kisi.forEach(x => { if (!/öğrenci/i.test(x.gorev || "")) ek(x.ad, "sivil", d.servis[k].ad + " – " + (x.gorev || "")); }));
      d.siginak.forEach(x => ek(x.ad, "sivil", (x.gorev || "Sığınak amiri")));
    }
    if (S.yangin && S.yangin.servis && S.yangin.servis.katsorumlu) S.yangin.servis.katsorumlu.kisi.forEach(x => ek(x.ad, "isg", "Yangın iç düzenlemesi – kat yangın güvenliği sorumlusu" + (x.gorev ? " (" + x.gorev + ")" : "")));
    if (S.sabotaj) { const d = duzenle(S.sabotaj); Object.keys(d.servis).forEach(k => d.servis[k].kisi.forEach(x => ek(x.ad, "sabotaj", d.servis[k].ad + " – " + (x.gorev || "")))); }
    return M;
  }
  function gorevSatirlari() {
    const M = gorevHarita(), R = [], gor = new Set();
    if (SU.pers) SU.pers.forEach((v, k) => { if (v.ayr) return; const g = M.get(k) || { isg: [], sivil: [], sabotaj: [] }; gor.add(k); R.push({ k, ad: v.p.ad, isg: g.isg, sivil: g.sivil, sabotaj: g.sabotaj, dis: "" }); });
    M.forEach((g, k) => { if (!gor.has(k)) R.push({ k, ad: g.ad, isg: g.isg, sivil: g.sivil, sabotaj: g.sabotaj, dis: SU.pers && SU.pers.size ? persDurum(g.ad) || "yok" : "" }); });
    R.forEach(r => r.n = r.isg.length + r.sivil.length + r.sabotaj.length);
    return R.sort((a, b) => a.n - b.n || a.ad.localeCompare(b.ad, "tr"));
  }
  const GF = { hepsi: "Hepsi", yok: "Hiç görevi yok", sivilyok: "Sivil savunmada yok", sabyok: "Sabotaj planında yok", isgyok: "İSG'de yok", cok: "3 ve üzeri görev" };
  function gorevFiltre(R) {
    const f = SU.gf || "hepsi", a = NR(SU.ga || "");
    return R.filter(r => (f === "hepsi" || (f === "yok" && !r.n) || (f === "sivilyok" && !r.sivil.length) || (f === "sabyok" && !r.sabotaj.length) || (f === "isgyok" && !r.isg.length) || (f === "cok" && r.n >= 3)) && (!a || NR(r.ad).includes(a)));
  }
  function gorevPanel() {
    if (!SU.pers) { if (!SU.persYuk) { SU.persYuk = true; persYukle().then(() => panelYenile()); } return '<h3 class="gdb">Görev dağılımı</h3><p class="svipu">Personel listesi yükleniyor…</p>'; }
    const R = gorevSatirlari(), L = gorevFiltre(R), per = R.filter(r => !r.dis), yok = per.filter(r => !r.n).length, svy = per.filter(r => !r.sivil.length).length;
    let h = '<h3 class="gdb">Görev dağılımı</h3><p class="svipu" style="margin:0 0 6px">' + per.length + " personel · <b>" + yok + "</b> kişinin hiç görevi yok · " + svy + " kişi sivil savunmada görevsiz</p>" +
      '<div class="gdf">' + Object.keys(GF).map(k => '<button data-sv="gdF" data-f="' + k + '" aria-pressed="' + ((SU.gf || "hepsi") === k) + '">' + GF[k] + "</button>").join("") + "</div>" +
      '<input type="search" id="gdAra" placeholder="İsim ara" value="' + E(SU.ga || "") + '" style="width:100%;margin:6px 0">' +
      '<div class="gdt"><button class="btn sm" data-sv="gdYaz" data-h="1">Yazdır</button><button class="btn sm" data-sv="gdYaz">PDF indir</button><button class="btn sm" data-sv="gdXls">Excel indir</button></div><ul class="gdl">';
    h += L.map(r => {
      const ac = SU.gac === r.k, c = r.n ? (r.n >= 3 ? "c3" : "c1") : "c0";
      return '<li class="' + (ac ? "ac" : "") + '"><button data-sv="gdAc" data-k="' + E(r.k) + '"><span class="gdn ' + c + '">' + r.n + '</span><span class="gda' + (r.dis ? " svyok" : "") + '"' + (r.dis ? ' title="' + DURUM_AD[r.dis] + '"' : "") + ">" + E(r.ad) + '</span><span class="gdk">' + (r.isg.length ? "İSG " + r.isg.length : "") + (r.isg.length && r.sivil.length ? " · " : "") + (r.sivil.length ? "SS " + r.sivil.length : "") + (r.sabotaj.length ? (r.isg.length || r.sivil.length ? " · " : "") + "SB " + r.sabotaj.length : "") + "</span></button>" +
        (ac ? '<div class="gdd">' + (r.n ? (r.isg.length ? "<b>İSG</b><ul>" + r.isg.map(x => "<li>" + E(x) + "</li>").join("") + "</ul>" : "") + (r.sivil.length ? "<b>Sivil savunma</b><ul>" + r.sivil.map(x => "<li>" + E(x) + "</li>").join("") + "</ul>" : "") + (r.sabotaj.length ? "<b>Sabotaj koruma planı</b><ul>" + r.sabotaj.map(x => "<li>" + E(x) + "</li>").join("") + "</ul>" : "") : "<i>Görevi yok.</i>") + "</div>" : "") + "</li>";
    }).join("") || '<li class="svipu" style="padding:8px">Eşleşen kişi yok.</li>';
    return h + "</ul>";
  }
  function panelYenile() {
    const A = document.querySelectorAll(".svyanA"); if (!A.length) return;
    const odak = document.activeElement && document.activeElement.id === "gdAra";
    A.forEach(a => { const st = (a.querySelector(".gdl") || {}).scrollTop || 0; a.innerHTML = gorevPanel(); const l = a.querySelector(".gdl"); if (l) l.scrollTop = st; });
    if (odak) { const y = document.getElementById("gdAra"); if (y) { y.focus(); y.setSelectionRange(y.value.length, y.value.length); } }
  }
  const yanaKoy = icerik => '<div class="svyan"><div class="svyanI">' + icerik + '</div><aside class="svyanA">' + gorevPanel() + "</aside></div>";
  function gorevTablo() {
    const R = gorevFiltre(gorevSatirlari());
    return { R, bas: ["S.No", "Adı soyadı", "Görev sayısı", "İSG görevleri", "Sivil savunma görevleri", "Sabotaj koruma planı görevleri"], rows: R.map((r, i) => [i + 1, r.ad + (r.dis ? " (" + DURUM_AD[r.dis] + ")" : ""), r.n, r.isg.join("; "), r.sivil.join("; "), r.sabotaj.join("; ")]) };
  }
  async function gdYaz(el) {
    const T = gorevTablo(), f = GF[SU.gf || "hepsi"];
    const g = '<section class="sy ss" style="height:auto;overflow:visible;--fs:10pt"><p class="h1">PERSONEL GÖREV DAĞILIMI (İSG ve Sivil Savunma)</p><p class="sg">' + E(f) + " · " + T.R.length + " kişi · " + isoTr(new Date().toISOString().slice(0, 10)) + "</p>" +
      tablo(T.rows.map(r => r.map((c, j) => j > 2 ? E(String(c)).replace(/; /g, "<br>") : E(String(c)))), T.bas) + "</section>";
    await pdfVer("Gorev_Dagilimi", g, false, SCSS, !!el.dataset.h);
  }
  async function gdXls() {
    const T = gorevTablo(), A = [T.bas].concat(T.rows);
    if (window.XLSX) { const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(A); ws["!cols"] = [6, 26, 12, 50, 50, 40].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, "Görev dağılımı"); if (await dosyaKaydet("Gorev_Dagilimi.xlsx", new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) toast("Excel indirildi."); }
    else { const csv = "\ufeff" + A.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(";")).join("\r\n"); if (await dosyaKaydet("Gorev_Dagilimi.csv", csv, "text/csv")) toast("CSV indirildi (Excel açar)."); }
  }
  /* İSG Görevlendirmeler ve Kurul sekmelerine de yan panel */
  ["gorev", "kurul"].forEach(t => { const o = V[t]; if (typeof o === "function" && !o.__yan) { const y = function () { cssEkle(); return yanaKoy(o.apply(this, arguments)); }; y.__yan = true; V[t] = y; } });
  function yolOku(yol) { const k = yol.split("."); let o = D(); for (const x of k) { if (o == null) return ""; o = o[x]; } return o == null ? "" : String(o); }
  function vKurum() {
    const d = D(), K = d.kurum, s = d.sayilar;
    const f = (yol, l, v, ip) => '<label style="display:block;margin:0 0 10px"><span style="display:block;font-size:13px;color:var(--muted);font-weight:600">' + l + '</span><input data-svf="' + yol + '" value="' + E(v) + '" style="width:100%"' + (ip ? ' placeholder="' + E(ip) + '"' : "") + "></label>";
    let h = '<div class="toolbar"><span class="say">Bu alanlar sayfalardaki <b>okul adı, adres, sayılar, toplanma yeri</b> gibi yerlere kendiliğinden yazılır.</span><button class="btn sm" data-sv="kurumDoldur">Okul bilgilerini sistemden al</button><button class="btn sm" data-sv="jsonVer">Planı dosyaya kaydet</button><button class="btn sm" data-sv="jsonAl">Plan dosyası yükle</button></div>';
    if (PT().gizli !== false) { const r = gizliRenk(), hz = [["#C00000", "Kırmızı"], ["#000000", "Siyah"]];
      h += '<section class="panel"><h2>Çıktı görünümü</h2><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:13px;color:var(--muted);font-weight:600">Sayfalardaki “GİZLİ” yazısının rengi</span>' + hz.map(([c, a]) => '<button class="btn sm' + (r.toUpperCase() === c ? " pri" : "") + '" data-sv="gizliRenk" data-renk="' + c + '"><span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:' + c + ';margin-right:6px;vertical-align:-1px"></span>' + a + '</button>').join("") + '<label style="display:flex;gap:6px;align-items:center;font-size:13px">Başka renk <input type="color" data-svf="gizliRenk" value="' + E(r) + '" style="width:44px;height:30px;padding:0"></label><b style="color:' + r + ';letter-spacing:4px">GİZLİ</b></div><p class="svipu" style="margin:6px 0 0">Bu plan için geçerlidir; yazdırma, PDF ve HTML çıktılarına da uygulanır. Renkli basılması için yazıcıda renkli baskıyı seçin.</p></section>'; }
    h += '<section class="panel"><h2>Kurum</h2><div class="grid3">' + f("kurum.okul", "Okul adı", K.okul) + f("kurum.il", "İl", K.il) + f("kurum.ilce", "İlçe", K.ilce) + f("kurum.tel", "Telefon", K.tel) + f("kurum.mesai", "Mesai saatleri", K.mesai) + f("kurum.komsu", "Komşu kurumlar", K.komsu) + "</div>" + f("kurum.adres", "Adres", K.adres) +
      '<div class="grid3">' + f("donem", "Plan dönemi", d.donem, "2024-2028") + f("tarih", PK() === "sabotaj" ? "Planın yapılış tarihi" : "İmza tarihi (boş bırakılabilir)", d.tarih, "gg/aa/yyyy") + "</div></section>";
    h += '<section class="panel"><h2>Personel ve öğrenci sayısı</h2><div class="grid3">' + [["mudur", "Müdür"], ["mdy", "Müdür yardımcısı"], ["ogretmen", "Öğretmen"], ["memur", "Memur"], ["hizmetli", "Hizmetli"], ["isci", "İşçi"], ["ogrenci", "Öğrenci"]].map(a => f("sayilar." + a[0], a[1], s[a[0]])).join("") + "</div></section>";
    if (PK() === "sabotaj") h += '<section class="panel"><h2>Sabotaj planına özel bilgiler</h2><div class="grid3">' + f("kurum.mudurAd", "Okul müdürünün adı soyadı", K.mudurAd) + f("kurum.mudurCep", "Müdürün cep telefonu", K.mudurCep) + f("kurum.mudurEv", "Müdürün ev telefonu", K.mudurEv) + f("sayilar.erkek", "Erkek personel sayısı", s.erkek) + f("sayilar.kadin", "Kadın personel sayısı", s.kadin) + "</div></section>";
    if (d.sablon === "zon2027" && PK() === "sivil") {
      h += '<section class="panel"><h2>Şablondaki doldurulacak alanlar</h2><p class="svipu" style="margin-top:0">İl MEM şablonunda kırmızı olan yerler. Boş kalanlar sayfalarda turuncu işaretli görünür ve Kontrol listesinde sayılır.</p><div class="grid3">' +
        [["kurum.tali", "Kaymakamlığı tali bölgesi (… Kaymakamlığı)", "Devrek"], ["kurum.emniyet", "İlçe Emniyet Müdürlüğü korunma bölgesi", "Devrek"], ["kurum.polis", "Polis Merkezi baş kılavuzluğu", "Devrek Karakol"], ["kurum.mahalle", "Mahalle kılavuzluğu (… Mahallesi)", "İsmetpaşa"], ["kurum.sicil", "Sicil no (şablonda boş)", ""], ["kurum.alan", "İşgal ettiği kapalı ve açık saha (m²)", "18.488"],
         ["kurum.mesaiKis", "Kış mesaisi", "08.30-12.30 ile 13.30-17.30 saatleri"], ["kurum.mesaiYaz", "Yaz mesaisi", ""], ["kurum.siginakKap", "Sığınak kaç kişi barındırır", ""], ["kurum.yakitTup", "Yakıt deposu girişindeki tüp sayısı", "1"], ["kurum.emniyetTel", "İlçe Emniyet Müdürlüğü telefonu (EK-9)", "0 372 …"], ["kurum.memTel", "İlçe Milli Eğitim Müdürlüğü telefonu (EK-9)", "0 372 …"]].map(a => f(a[0], a[1], (yolOku(a[0]) || ""), a[2])).join("") + "</div>" +
        f("kurum.siginak", "Sığınak yeri cümlesi (Okulumuzda …)", K.siginak, "sığınak bulunmamaktadır. … sığınma yeri olarak kullanılacaktır") + "</section>";
      h += '<section class="panel"><h2>EK-8 Mevcut yangın söndürme malzemeleri</h2><p class="svipu" style="margin-top:0">Tüp, yangın dolabı ve merdiven sayıları Planlar bölümündeki işaretlerden kendiliğinden gelir; isterseniz üzerine yazın. Diğer satırlar okulda varsa sayısını yazın; boş bırakılan satır plana basılmaz (şablon: olmayan malzemelerin satırları silinir).</p><table class="ct" style="font-size:13px"><thead><tr><th>Cinsi</th><th>Kadro</th><th>Mevcut</th><th>Bulunduğu yerler</th></tr></thead><tbody>' +
        ek8Satirlar().map((x, i) => "<tr><td>" + E(x.ad) + "</td>" + ["kadro", "mevcut", "yer"].map(k => '<td><input data-svf="ek8.' + i + "." + k + '" value="' + E(((d.ek8 || {})[i] || {})[k] || "") + '" placeholder="' + E(x.oto ? (k === "yer" ? x.yer : k === "mevcut" ? x.mevcut : x.kadro) : "") + '" style="width:100%"></td>').join("") + "</tr>").join("") + "</tbody></table></section>";
    }
    if (d.eskiSayfalar && d.eskiSayfalar.length) h += '<section class="panel"><h2>Eski plan</h2><p class="svipu" style="margin-top:0">Plan İl MEM 2027 şablonuna göre yeniden kuruldu. Önceki ' + d.eskiSayfalar.length + " sayfalık plan (" + E(d.eskiDonem || "") + ') yedekte duruyor.</p><button class="btn sm" data-sv="eskiDon">Eski plana geri dön</button> <button class="btn sm" data-sv="yeniSablon">Şablondan yeniden kur</button></section>';
    if (PK() === "sivil") h += '<section class="panel"><h2>Servislerin toplanma ve malzeme saklama yerleri</h2>' + SV().filter(k => k !== "kontrol").map(k => '<div class="grid3" style="grid-template-columns:1fr 2fr"><b style="padding-top:22px">' + E(d.servis[k].ad) + "</b><div>" + f("servis." + k + ".yer", "Görev ve toplanma yeri", d.servis[k].yer) + f("servis." + k + ".saklama", "Malzeme saklama yeri ve sorumlusu", d.servis[k].saklama) + "</div></div>").join("") + "</section>";
    return h;
  }
  function vDegisen() {
    const L = degisenler(), d = D();
    const sonT = Object.values(d.basim).map(b => b.t).sort().pop();
    let h = '<div class="toolbar"><span class="say">' + (L.length ? "<b>" + L.length + " sayfa</b> son basımdan sonra değişti. Sadece bunları yazdırıp plandaki eski sayfaların yerine koyabilirsiniz." : "Son basımdan bu yana değişen sayfa yok.") + (sonT ? " Son basım kaydı: " + isoTr(sonT) + "." : "") + "</span>" +
      (L.length ? '<button class="btn sm pri" data-sv="degYaz" data-h="1">Değişenleri yazdır</button><button class="btn sm" data-sv="degYaz">Değişenleri PDF</button><button class="btn sm" data-sv="htmlVer" data-deg="1">Değişenleri HTML</button><button class="btn sm" data-sv="basildi">Basıldı say</button>' : "") + "</div>";
    if (L.length) h += '<section class="panel"><ul class="svdeg">' + L.map(o => '<li><b>' + (o.i + 1) + ". sayfa</b> – " + E(o.p.ek ? o.p.ek + " · " : "") + E(o.p.baslik) + ' <button class="btn sm" data-sv="git" data-id="' + o.p.id + '">Göster</button> <button class="btn sm" data-sv="tekYaz" data-id="' + o.p.id + '" data-h="1">Yazdır</button></li>').join("") + "</ul></section>";
    return h;
  }
  function planGorunum() {
    cssEkle(); const pk = PK();
    if (!S[pk]) {
      if (!SU["yuk_" + pk]) { SU["yuk_" + pk] = true; planYukle().then(ok => { if (U.tab === pk) ciz(); }); }
      return '<section class="panel"><h2>' + E(PT().ad) + '</h2><p>Plan bu cihazda yok. Daha önce kaydettiğiniz plan dosyasını (.json) yükleyin; plan İSG verisiyle birlikte saklanır ve eşitlenir.</p><div class="toolbar"><button class="btn pri" data-sv="jsonAl">Plan dosyası yükle</button></div></section>';
    }
    const d = duzenle(D());
    if (PT().sablon && d.sablon !== PT().sablon && !SU["gec_" + pk]) { SU["gec_" + pk] = true; sablonGecis().then(ok => { if (ok) { toast(PT().ad + " İl MEM 2027 şablonuna göre yeniden kuruldu. Bilgiler korundu, eski sayfalar yedeklendi."); if (U.tab === pk) ciz(); } }); }
    if (!SU.kat) katYukle(); else if (katlarAc()) setTimeout(() => { if (U.tab === pk) ciz(); }, 0);
    if (!SU.persYuk) { SU.persYuk = true; persYukle().then(() => { if (U.tab === pk) ciz(); }); }
    else if (SU.pers && SU.pers.size && !SU["esit_" + pk]) { SU["esit_" + pk] = true; setTimeout(async () => { if (PK() !== pk) return; await esitle(true); if (U.tab === pk) ciz(); }, 0); }
    try { SU.den = denetimler(); SU.denHata = ""; } catch (e) { SU.den = []; SU.denHata = e && e.stack || String(e); console.warn(e); }
    const v = { sayfa: vSayfa, ekip: vEkip, kurum: vKurum, degisen: vDegisen, denetim: vDenetim }[SU.alt] || vSayfa;
    setTimeout(onizOlcek, 0);
    return '<section class="panel" style="padding-bottom:6px"><h2>' + E(PT().ad) + " " + E(d.donem || "") + ' <span style="font-size:13px;color:var(--err);letter-spacing:2px">GİZLİ</span></h2>' + ustBar() + "</section>" + v();
  };
  V.sivil = function () { SU.plan = "sivil"; return planGorunum(); };
  V.sabotaj = function () { SU.plan = "sabotaj"; return planGorunum(); };
  V.yangin = function () { SU.plan = "yangin"; return planGorunum(); };
  (function sekmeEkle() { const n = document.getElementById("tabs"), b = n && n.querySelector('[data-t="sivil"]'); if (b && !n.querySelector('[data-t="sabotaj"]')) { const y = b.cloneNode(false); y.dataset.t = "sabotaj"; y.textContent = "Sabotaj koruma planı"; y.removeAttribute("aria-selected"); y.classList.remove("on"); b.after(y); }
    const sb2 = n && n.querySelector('[data-t="sabotaj"]'); if (sb2 && !n.querySelector('[data-t="yangin"]')) { const y = sb2.cloneNode(false); y.dataset.t = "yangin"; y.textContent = "Yangın iç düzenlemesi"; y.removeAttribute("aria-selected"); y.classList.remove("on"); sb2.after(y); } })();
  function onizOlcek() {
    const k = document.getElementById("svA"), o = document.getElementById("svOlc"); if (!k || !o) return;
    const sy = o.firstChild; sy.style.transform = ""; const w = k.clientWidth - 30, sw = sy.offsetWidth;
    const kn = 53, z = Math.min(1, w / (sw + 2 * kn)); sy.style.transform = "scale(" + z + ")"; o.style.height = sy.offsetHeight * z + "px"; o.style.width = sw * z + "px"; o.style.margin = kn * z + "px auto"; sy.style.boxShadow = "0 0 0 " + kn + "px #fff,0 0 0 " + (kn + 1) + "px #ccc";
  }
  window.addEventListener("resize", () => { if (U.tab === "sivil") onizOlcek(); });

  /* ---------- düzenleme ---------- */
  function dlg(baslik, govde, alt, gen) {
    const b = document.getElementById("dlgBox"); b.className = "box" + (gen ? " gen" : "");
    b.innerHTML = "<header><h3>" + E(baslik) + '</h3><button class="btn sm" data-a="dlgKapat">Kapat</button></header><div class="gv">' + govde + "</div><footer>" + (alt || "") + "</footer>";
    document.getElementById("dlg").classList.add("on");
  }
  const dlgKapa = () => document.getElementById("dlg").classList.remove("on");
  const IPUCU = '<p class="svipu">Her satır bir paragraf. <code># Başlık</code> ortalı kalın, <code>## Başlık</code> kalın, <code>**kalın**</code>, <code>|a|b|c</code> tablo satırı (ilk satır başlık), <code>&gt;&gt; metin</code> sağa yaslı, <code>* madde</code>.<br>Kendiliğinden dolan alanlar: <code>{{k:okul}}</code> <code>{{k:il}}</code> <code>{{k:ilce}}</code> <code>{{k:adres}}</code> <code>{{k:tel}}</code> <code>{{imza}}</code> <code>{{imza:komisyon}}</code> <code>{{tablo:komisyon}}</code> <code>{{tablo:personel:itfaiye}}</code> <code>{{kurulus:itfaiye}}</code> <code>{{yer:itfaiye}}</code> <code>{{tablo:yangin}}</code> <code>{{tablo:siginak}}</code> <code>{{sayfasayisi}}</code>. İsimleri buraya yazmak yerine <b>Ekipler ve görevliler</b> bölümünden değiştirin.</p>';
  function duzenAc() {
    const d = D(), p = d.sayfalar.find(x => x.id === SU.sid); if (!p) return;
    dlg("Sayfayı düzenle", '<div class="sved"><div class="grid3" style="grid-template-columns:2fr 1fr"><label>Sayfa adı (içindekiler)<input id="svB" value="' + E(p.baslik) + '" style="width:100%"></label><label>Ek no<input id="svEk" value="' + E(p.ek) + '" style="width:100%" placeholder="EK-16"></label></div><textarea id="svM" spellcheck="true">' + E(p.metin) + "</textarea>" + IPUCU + "</div>",
      '<button class="btn dng" data-sv="sayfaSil">Sayfayı sil</button><button class="btn" data-sv="sayfaEkle">Sonrasına boş sayfa ekle</button><button class="btn" data-sv="sayfaKopya">Sayfayı çoğalt</button><span class="sp" style="flex:1"></span><button class="btn" data-a="dlgKapat">Vazgeç</button><button class="btn pri" data-sv="duzenKaydet">Kaydet</button>', true);
  }
  function yolYaz(yol, v) {
    const d = D(), a = yol.split("|");
    if (a.length === 3) { const L = listeAl(a[0]); if (L && L[+a[1]]) { L[+a[1]][a[2]] = v; } }
    else { const k = yol.split("."); let o = d; for (let i = 0; i < k.length - 1; i++) o = o[k[i]] = o[k[i]] || {}; o[k[k.length - 1]] = v; }
    kaydet();
  }
  function eskiDeger(yol) { const a = yol.split("|"); if (a.length !== 3) return ""; const L = listeAl(a[0]), x = L && L[+a[1]]; return x ? x[a[2]] || "" : ""; }
  function adTamamla(yol, eski) {
    const a = yol.split("|"); if (a.length !== 3 || a[2] !== "ad") return;
    const L = listeAl(a[0]), x = L && L[+a[1]]; if (!x || !(a[0].startsWith("servis") || a[0] === "siginak")) return;
    let deg = false; if (eski && AN(eski) !== AN(x.ad)) { x.dogum = ""; x.adres = ""; deg = true; } if (!x.ad) { if (deg) { kaydet(); setTimeout(ciz, 0); } return; }
    const o = SU.ogr && SU.ogr.get(AN(x.ad)), p = SU.pers && SU.pers.get(AN(x.ad)), pl = planda(x.ad); let n = 0;
    if (o && !SU.pers.has(AN(x.ad))) { if (!x.dogum && o.dogum) { x.dogum = o.dogum; n++; } if (!ogrMu(x.gorev)) { x.gorev = "Öğrenci"; n++; } }
    else if (p) { const b = persBilgi(p.p); if (!x.dogum && (pl.dogum || b.dogum)) { x.dogum = pl.dogum || b.dogum; n++; } if (!x.adres && (pl.adres || b.adres)) { x.adres = pl.adres || b.adres; n++; } }
    if (n || deg) { kaydet(); setTimeout(ciz, 0); }
  }
  function listeAl(g) { const d = D(); if (g.startsWith("servis.")) return d.servis[g.slice(7)].kisi; return d[g]; }
  function tumIsimler() {
    const d = D(), M = new Map(), ek = n => { if (n && !M.has(NR(n))) M.set(NR(n), n); };
    d.komisyon.forEach(x => ek(x.ad)); SV().forEach(k => d.servis[k].kisi.forEach(x => ek(x.ad))); d.siginak.forEach(x => ek(x.ad)); d.onay.forEach(x => ek(x.ad)); d.protokol.forEach(x => ek(x.mudur));
    return [...M.values()].sort((a, b) => a.localeCompare(b, "tr"));
  }
  function kisiGorevleri(ad) {
    const d = D(), n = NR(ad), R = [];
    d.komisyon.forEach(x => { if (NR(x.ad) === n) R.push("Komisyon – " + x.gorev); });
    SV().forEach(k => d.servis[k].kisi.forEach(x => { if (NR(x.ad) === n) R.push(d.servis[k].ad + " – " + x.gorev); }));
    d.siginak.forEach(x => { if (NR(x.ad) === n) R.push(x.gorev); }); d.onay.forEach(x => { if (NR(x.ad) === n) R.push("Onay – " + x.makam); }); d.protokol.forEach(x => { if (NR(x.mudur) === n) R.push("Protokol – " + x.kurum); });
    return R;
  }
  function kisiDegAc(el) {
    const on = el && el.dataset && el.dataset.ad || "";
    const ad = tumIsimler(); if (on && !ad.includes(on)) ad.push(on);
    const tdl = '<datalist id="svTumDl">' + [...(SU.pers ? SU.pers.values() : [])].filter(v => !v.ayr).map(v => '<option value="' + E(v.p.ad) + '">Personel</option>').join("") + [...(SU.ogr ? SU.ogr.values() : [])].map(o => '<option value="' + E(o.ad) + '">' + E(o.sinif) + "</option>").join("") + "</datalist>";
    dlg("Kişi değiştir", tdl + '<p>Seçtiğiniz kişi plandaki <b>bütün</b> görevlerinde (komisyon, servisler, sığınak, onay, protokol) ve sayfa metinlerinde yenisiyle değiştirilir. Değişen sayfalar size listelenir; yalnızca onları yazdırabilirsiniz.</p>' +
      '<div class="grid3" style="grid-template-columns:1fr 1fr"><label>Görevden ayrılan<select id="svEski" style="width:100%"><option value="">Seçin…</option>' + ad.map(a => '<option value="' + E(a) + '">' + E(a) + "</option>").join("") + '</select></label><label>Yerine gelen<input id="svYeni" list="svTumDl" style="width:100%" placeholder="Ad SOYAD"></label></div>' +
      '<div id="svGor" class="svipu"></div><div class="grid3"><label>Unvanı (boşsa eskisi kalır)<input id="svYU" style="width:100%"></label><label>Doğum tarihi (gg/aa/yyyy)<input id="svYD" style="width:100%"></label><label>Ev adresi<input id="svYA" style="width:100%"></label></div><p id="svKay" class="svipu" style="color:var(--ok,#1D5E33)"></p><p class="svipu">Unvan, doğum tarihi ve adres boş kalırsa <b>Personel bilgilerinden</b> otomatik doldurulmaya çalışılır.</p>',
      '<button class="btn" data-a="dlgKapat">Vazgeç</button><button class="btn pri" data-sv="kisiDegUygula">Değiştir</button>');
    const se = document.getElementById("svEski"), gos = () => { const g = kisiGorevleri(se.value); document.getElementById("svGor").innerHTML = (g.length ? "Görevleri: " + g.map(E).join(" · ") : "") + (g.some(x => /öğrenci/i.test(x)) ? adayKutu(se.value) : g.length ? persAdayKutu(se.value) : ""); };
    const yi = document.getElementById("svYeni"); yi.addEventListener("input", yeniDoldur); yi.addEventListener("change", yeniDoldur);
    ["svYU", "svYD", "svYA"].forEach(id => document.getElementById(id).addEventListener("input", e => { e.target.dataset.oto = ""; }));
    se.addEventListener("change", gos); if (on) { se.value = on; gos(); document.getElementById("svYeni").focus(); }
  }
  /* yerine öğrenci önerisi: önce 10. sınıf ve yurtta kalanlar (plan dönemi boyunca okulda kalacakları için) */
  const sinifNo = s => parseInt(String(s || ""), 10) || 0;
  async function yurtYukle() { if (SU.yurt) return; try { const L = await window.parent.__pansOgrenciler(); SU.yurt = new Map((L || []).map(o => [AN(o.ad), o])); } catch (e) { SU.yurt = new Map(); } }
  function plandakiOgr() { const d = D(), P = new Set(); SV().forEach(k => d.servis[k].kisi.forEach(x => P.add(AN(x.ad)))); d.siginak.forEach(x => P.add(AN(x.ad))); return P; }
  function adaylar(eskiAd, haric) {
    const P = plandakiOgr(), R = [], ey = SU.yurt && SU.yurt.get(AN(eskiAd || "")), ec = ey && ey.c || "";
    (SU.ogr || new Map()).forEach((o, k) => {
      if (P.has(k) || (haric && haric.has(k)) || (SU.pers && SU.pers.has(k))) return;
      const sn = sinifNo(o.sinif), y = SU.yurt && SU.yurt.get(k), c = (y && y.c) || "";
      let p = sn === 10 ? (y ? 0 : 1) : y ? (sn === 9 ? 2 : sn === 11 ? 2.6 : 5) : sn === 9 ? 3 : sn === 11 ? 4 : 6;
      if (ec && c && c !== ec) p += 0.5;
      R.push(Object.assign({}, o, { k, sn, yurt: !!y, c, p }));
    });
    return R.sort((a, b) => a.p - b.p || a.ad.localeCompare(b.ad, "tr"));
  }
  const adayEtiket = a => E(a.sinif) + (a.yurt ? " · yurtta" : "") + (a.c ? " · " + (a.c === "K" ? "kız" : "erkek") : "");
  function adayKutu(eskiAd) {
    if (!SU.ogr || !SU.ogr.size) return '<p class="svipu">Öğrenci listesi okunamadığı için öneri yapılamıyor.</p>';
    const L = adaylar(eskiAd).slice(0, 14); if (!L.length) return "";
    return '<div class="svaday"><b>Önerilen öğrenciler</b> <span class="svipu">(önce 10. sınıf ve yurtta kalanlar; plana henüz girmemiş olanlar)</span><div>' +
      L.map(a => '<button class="btn sm" data-sv="adaySec" data-ad="' + E(a.ad) + '" data-dg="' + E(a.dogum) + '"' + (a.sn === 10 || a.yurt ? ' style="border-color:#2E7D4F"' : "") + ">" + E(a.ad) + ' <small>' + adayEtiket(a) + "</small></button>").join("") + "</div></div>";
  }
  function persAdayKutu(eskiAd) {
    if (!SU.pers || !SU.pers.size) return "";
    const M = gorevHarita(), ea = AN(eskiAd);
    const L = [...SU.pers.entries()].filter(([k, v]) => !v.ayr && k !== ea).map(([k, v]) => { const g = M.get(k); return { ad: v.p.ad, n: g ? g.isg.length + g.sivil.length : 0, ss: g ? g.sivil.length : 0 }; })
      .sort((a, b) => a.ss - b.ss || a.n - b.n || a.ad.localeCompare(b.ad, "tr")).slice(0, 14);
    return '<div class="svaday"><b>Önerilen personel</b> <span class="svipu">(önce sivil savunmada görevi olmayanlar, sonra en az görevliler)</span><div>' +
      L.map(a => '<button class="btn sm" data-sv="adaySec" data-ad="' + E(a.ad) + '"' + (!a.ss ? ' style="border-color:#2E7D4F"' : "") + ">" + E(a.ad) + " <small>" + a.n + " görev" + (a.ss ? " · SS " + a.ss : "") + "</small></button>").join("") + "</div></div>";
  }
  /* yerine gelen kişi yazılınca/ seçilince bilgileri forma doldur */
  function yeniBilgi(ad) {
    const k = AN(ad), p = SU.pers && SU.pers.get(k), o = SU.ogr && SU.ogr.get(k), pl = planda(ad), b = p ? persBilgi(p.p) : {};
    return { unvan: b.unvan || (o ? o.sinif + " sınıfı öğrencisi" : ""), dogum: pl.dogum || b.dogum || (o && o.dogum) || "", adres: pl.adres || b.adres || "", kaynak: p ? "personel bilgilerinden" : o ? "öğrenci listesinden" : pl.dogum ? "plandaki diğer kaydından" : "" };
  }
  function yeniDoldur() {
    const y = document.getElementById("svYeni"); if (!y) return; const v = y.value.trim(), b = v ? yeniBilgi(v) : {};
    [["svYU", "unvan"], ["svYD", "dogum"], ["svYA", "adres"]].forEach(([id, k]) => { const i = document.getElementById(id); if (!i) return; if (!i.value || i.dataset.oto === "1") { i.value = b[k] || ""; i.dataset.oto = "1"; } });
    const n = document.getElementById("svKay"); if (n) n.textContent = v ? (b.kaynak ? "Bilgiler " + b.kaynak + " getirildi; gerekirse düzeltin." : "Bu isim personel ya da öğrenci listesinde bulunamadı; bilgileri elle yazın.") : "";
  }
  function eskiOgrenciler() {
    const d = D(), R = [];
    SV().forEach(k => d.servis[k].kisi.forEach((x, n) => { if (persDurum(x.ad, x.gorev) === "ogryok") R.push({ k, n, x }); }));
    return R;
  }
  function ogrYenileAc() {
    if (!SU.ogr || !SU.ogr.size) return toast("Öğrenci listesi okunamadı.");
    const L = eskiOgrenciler(); if (!L.length) return toast("Plandaki öğrencilerin hepsi güncel listede.");
    const al = new Set();
    const sat = L.map((o, i) => {
      const A = adaylar(o.x.ad, al), ilk = A[0]; if (ilk) al.add(ilk.k);
      return "<tr><td>" + E(D().servis[o.k].ad) + "</td><td>" + E(o.x.ad) + '</td><td><select data-svoy="' + i + '" style="width:100%"><option value="">— değiştirme —</option>' +
        A.slice(0, 40).map(a => '<option value="' + E(a.ad) + '"' + (ilk && a.k === ilk.k ? " selected" : "") + ">" + E(a.ad) + " (" + adayEtiket(a) + ")</option>").join("") + "</select></td></tr>";
    }).join("");
    window.__svOy = L;
    dlg("Eskimiş öğrencileri yenile", "<p>Güncel öğrenci listesinde bulunmayan <b>" + L.length + " öğrenci</b> için yerine geçecek öğrenciler önerildi. Öneriler önce <b>10. sınıf</b> ve <b>yurtta kalan</b> öğrencilerden, mümkünse aynı cinsiyetten seçilir; aynı öğrenci iki kez önerilmez. İstediğinizi değiştirebilir ya da \"değiştirme\" seçebilirsiniz.</p>" +
      '<div style="overflow:auto;max-height:55vh"><table class="l"><thead><tr><th>Servis</th><th>Listede olmayan öğrenci</th><th>Yerine</th></tr></thead><tbody>' + sat + "</tbody></table></div>",
      '<button class="btn" data-a="dlgKapat">Vazgeç</button><button class="btn pri" data-sv="ogrYenileUygula">Seçilenleri yerleştir</button>', true);
  }
  function ogrYenileUygula() {
    const L = window.__svOy || [], d = D(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)])); let n = 0; const kul = new Set();
    document.querySelectorAll("[data-svoy]").forEach(s2 => { const o = L[+s2.dataset.svoy], yeni = s2.value; if (!o || !yeni || kul.has(AN(yeni))) return; kul.add(AN(yeni)); const og = SU.ogr.get(AN(yeni)) || {}; Object.assign(o.x, { ad: og.ad || yeni, gorev: o.x.gorev || "Öğrenci", dogum: og.dogum || "", adres: "" }); n++; });
    kaydet(); dlgKapa();
    sonucGoster("Öğrenciler yenilendi", n + " öğrenci yerleştirildi. Ev adreslerini Ekipler bölümünden ekleyebilirsiniz.", d.sayfalar.map((p, i) => ({ p, i })).filter(o => once.get(o.p.id) !== sayfaOzet(o.p, o.i)));
  }
  function planda(ad) { const n = NR(ad); let r = null; const chk = x => { if (!r && NR(x.ad) === n && (x.dogum || x.adres)) r = x; }; [D(), S.sivil, S.yangin, S.sabotaj].filter(Boolean).forEach(d => { Object.keys(d.servis || {}).forEach(k => (d.servis[k].kisi || []).forEach(chk)); (d.siginak || []).forEach(chk); }); return r || {}; }
  async function personelListe() {
    try { const P = window.parent && window.parent !== window ? window.parent : null; const v = P && P.__modVeri ? await P.__modVeri("personel") : null; const L = v && v.durum && v.durum.kisi; return Array.isArray(L) ? L : []; } catch (e) { return []; }
  }
  const persBilgi = p => ({ unvan: p.gorev && /öğretmen/i.test(p.gorev) ? p.gorev : p.brans ? p.brans + " Öğretmeni" : p.gorev || "", dogum: isoTr(p.dogum), adres: (p.ek && p.ek.adres) || "", dyy: (p.dyeri || "") + (p.dogum ? "-" + isoTr(p.dogum).replace(/\//g, ".") : "") });
  async function kisiDegUygula() {
    const eski = document.getElementById("svEski").value, yeni = document.getElementById("svYeni").value.trim();
    if (!eski || !yeni) return toast("Ayrılan ve yerine gelen kişiyi yazın.");
    const yu = document.getElementById("svYU").value.trim(), yd = document.getElementById("svYD").value.trim(), ya = document.getElementById("svYA").value.trim();
    const P = await personelListe(), pk = P.find(p => NR(p.ad) === NR(yeni)), pl = planda(yeni), og = SU.ogr && SU.ogr.get(AN(yeni)), pb = Object.assign({}, og ? { dogum: og.dogum } : {}, pk ? persBilgi(pk) : {}, pl.dogum ? { dogum: pl.dogum } : {}, pl.adres ? { adres: pl.adres } : {});
    const d = D(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)])), n = NR(eski); let say = 0;
    const kisiYaz = x => { x.ad = yeni; x.dogum = yd || pb.dogum || ""; x.adres = ya || pb.adres || ""; if ("unvan" in x) x.unvan = yu || pb.unvan || x.unvan; say++; };
    SV().forEach(k => d.servis[k].kisi.forEach(x => { if (NR(x.ad) === n) kisiYaz(x); }));
    d.siginak.forEach(x => { if (NR(x.ad) === n) kisiYaz(x); });
    d.komisyon.forEach(x => { if (NR(x.ad) === n) { x.ad = yeni; x.unvan = yu || pb.unvan || x.unvan; x.dyy = pb.dyy || ""; say++; } });
    d.onay.forEach(x => { if (NR(x.ad) === n) { x.ad = yeni; if (yu) x.unvan = yu; x.tarih = ""; say++; } });
    d.protokol.forEach(x => { if (NR(x.mudur) === n) { x.mudur = yeni; say++; } });
    const rx = new RegExp(eski.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"); d.sayfalar.forEach(p => { if (rx.test(p.metin)) { p.metin = p.metin.replace(rx, yeni); say++; } });
    kaydet(); dlgKapa();
    const deg = d.sayfalar.map((p, i) => ({ p, i })).filter(o => once.get(o.p.id) !== sayfaOzet(o.p, o.i));
    sonucGoster(eski + " → " + yeni, say + " yerde değiştirildi.", deg);
  }
  function sonucGoster(bas, alt, deg) {
    ciz();
    if (!deg.length) return toast(alt + " Sayfalarda değişiklik olmadı.");
    window.__svSon = deg.map(o => o.p.id);
    dlg(bas, "<p>" + E(alt) + " Etkilenen <b>" + deg.length + " sayfa</b>:</p><ul class=\"svdeg\">" + deg.map(o => "<li><b>" + (o.i + 1) + ". sayfa</b> – " + E(o.p.ek ? o.p.ek + " · " : "") + E(o.p.baslik) + "</li>").join("") + "</ul>",
      '<button class="btn" data-a="dlgKapat">Kapat</button><button class="btn" data-sv="sonYaz">PDF indir</button><button class="btn pri" data-sv="sonYaz" data-h="1">Bu sayfaları yazdır</button>');
  }
  function isgAlAc() {
    const d = D(), G = S.gorev || {}, sat = [];
    Object.keys(PT().esle).forEach(k => {
      const L = (G[PT().esle[k]] && G[PT().esle[k]].kisi || []).filter(x => x.ad);
      const eski = new Set(d.servis[k].kisi.map(x => NR(x.ad))), yeni = new Set(L.map(x => NR(x.ad)));
      const gir = L.filter(x => !eski.has(NR(x.ad))).map(x => x.ad), cik = d.servis[k].kisi.filter(x => !yeni.has(NR(x.ad)) && !/öğrenci/i.test(x.gorev || "")).map(x => x.ad);
      sat.push('<tr><td><label><input type="checkbox" data-svisg="' + k + '"' + (L.length && (gir.length || cik.length) ? " checked" : "") + (L.length ? "" : " disabled") + "> <b>" + E(d.servis[k].ad) + "</b></label><br><small>← İSG " + ISG_AD[PT().esle[k]] + " ekibi (" + L.length + " kişi)</small></td><td>" + (gir.map(E).join(", ") || "–") + "</td><td>" + (cik.map(E).join(", ") || "–") + "</td></tr>");
    });
    const isv = G.isveren && G.isveren.kisi && G.isveren.kisi[0], vk = G.vekil && G.vekil.kisi && G.vekil.kisi[0];
    const ka = (d.servis[PT().amir] || { kisi: [] }).kisi;
    if (PK() === "sivil") sat.push('<tr><td><label><input type="checkbox" data-svisg="kontrol"> <b>' + E(d.servis.kontrol.ad) + "</b></label><br><small>Servis amiri ← işveren, amir yrd. ← işveren vekili</small></td><td>" + E([isv && isv.ad, vk && vk.ad].filter(Boolean).join(", ") || "–") + "</td><td>" + E(ka.filter(x => basMi(x.gorev) || /yrd/i.test(x.gorev)).map(x => x.ad).join(", ")) + "</td></tr>");
    if (PK() === "sabotaj") sat.push('<tr><td><label><input type="checkbox" data-svisg="amir"> <b>' + E(d.servis.amir.ad) + "</b></label><br><small>← İSG işveren vekili</small></td><td>" + E((vk && vk.ad) || "–") + "</td><td>" + E(ka.map(x => x.ad).join(", ")) + "</td></tr>");
    dlg("İSG acil durum ekiplerinden al", '<p>İSG sekmesindeki ekiplerle plandaki gruplar karşılaştırıldı. İşaretli servislerin listesi İSG ekibine göre yeniden kurulur; aynı kişilerin doğum tarihi ve adresi korunur, yeni kişilerinki personel bilgilerinden doldurulur. Servisteki öğrenciler listede kalır. Görev adları: ekip başkanı → <b>Ekip Başı</b>, başkan yardımcısı → <b>Ekip Başı Yrd.</b>, üye → <b>Personel</b>.</p><table class="l"><thead><tr><th>Servis</th><th>Eklenecek</th><th>Çıkarılacak</th></tr></thead><tbody>' + sat.join("") + "</tbody></table>",
      '<button class="btn" data-a="dlgKapat">Vazgeç</button><button class="btn pri" data-sv="isgUygula">Seçilenleri aktar</button>', true);
  }
  async function isgUygula() {
    const sec = [...document.querySelectorAll("[data-svisg]:checked")].map(e => e.dataset.svisg); if (!sec.length) return toast("Servis seçmediniz.");
    const d = D(), G = S.gorev || {}, P = await personelListe(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)]));
    const pb = ad => { const p = P.find(x => NR(x.ad) === NR(ad)), o = planda(ad), b = p ? persBilgi(p) : {}; return { dogum: o.dogum || b.dogum, adres: o.adres || b.adres }; };
    const sb = PK() === "sabotaj", yg = PK() === "yangin", gAd = g => /yard/i.test(g || "") ? (sb ? "Grup Başı Yrd." : "Ekip Başı Yrd.") : /başkan/i.test(g || "") ? (sb ? "Grup Başı" : "Ekip Başı") : (sb ? "Üye" : yg ? "Ekip Personeli" : "Personel");
    sec.forEach(k => {
      const eski = d.servis[k].kisi, bul = ad => eski.find(x => NR(x.ad) === NR(ad)) || {};
      if (k === "amir" && PK() !== "sivil") { const vk = G.vekil && G.vekil.kisi && G.vekil.kisi[0]; if (vk) d.servis.amir.kisi = [{ ad: vk.ad, gorev: "Koruma ve Güvenlik Amiri", unvan: vk.unvan || "", tel: vk.tel || "" }]; return; }
      if (k === "kontrol") {
        const isv = G.isveren && G.isveren.kisi && G.isveren.kisi[0], vk = G.vekil && G.vekil.kisi && G.vekil.kisi[0];
        const yap = (x, gor) => { const o = bul(x.ad), b = pb(x.ad); return { ad: x.ad, gorev: gor, dogum: o.dogum || b.dogum || "", adres: o.adres || b.adres || "" }; };
        const dig = eski.filter(x => !basMi(x.gorev) && !/yrd/i.test(x.gorev) && (!isv || NR(x.ad) !== NR(isv.ad)) && (!vk || NR(x.ad) !== NR(vk.ad)));
        d.servis.kontrol.kisi = [isv && yap(isv, "Servis Amiri"), vk && yap(vk, "Amir Yrd.")].filter(Boolean).concat(dig);
        return;
      }
      const L = (G[PT().esle[k]] && G[PT().esle[k]].kisi || []).filter(x => x.ad);
      const sira = x => /yard/i.test(x.gorev || "") ? 1 : /başkan/i.test(x.gorev || "") ? 0 : 2;
      d.servis[k].kisi = L.slice().sort((a, b) => sira(a) - sira(b)).map(x => { const o = bul(x.ad), b = pb(x.ad); return sb ? { ad: x.ad, gorev: gAd(x.gorev), unvan: x.unvan || o.unvan || "", tel: x.tel || o.tel || "" } : yg ? { ad: x.ad, gorev: gAd(x.gorev), adres: o.adres || b.adres || "", isTel: o.isTel || (d.kurum || {}).tel || "", tel: x.tel || o.tel || "" } : { ad: x.ad, gorev: gAd(x.gorev), unvan: x.unvan || "", dogum: o.dogum || b.dogum || "", adres: o.adres || b.adres || "" }; }).concat(eski.filter(x => /öğrenci/i.test(x.gorev || "") && !L.some(y => NR(y.ad) === NR(x.ad))));
    });
    kaydet(); dlgKapa();
    sonucGoster("İSG ekipleri aktarıldı", sec.length + " servis güncellendi.", d.sayfalar.map((p, i) => ({ p, i })).filter(o => once.get(o.p.id) !== sayfaOzet(o.p, o.i)));
  }
  /* personel ⇄ plan: boş alanları iki yönlü tamamlar (dolu alana dokunmaz) */
  const trIso = s => { const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(String(s || "").trim()); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : ""; };
  const dyyAyir = s => { const m = /^(.*?)[\s-]+(\d{1,2}[./]\d{1,2}[./]\d{4})\s*$/.exec(String(s || "").trim()); return m ? { yer: m[1].trim(), dogum: m[2].replace(/\./g, "/") } : { yer: String(s || "").trim(), dogum: "" }; };
  async function esitle(sessiz) {
    const P = await persYukle(); if (!P.length) { if (!sessiz) toast("Personel bilgilerine ulaşılamadı."); return; }
    const d = D(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)])); let n = 0, m = 0;
    const bul = ad => P.find(x => AN(x.ad) === AN(ad));
    const tam = x => { const p = bul(x.ad); if (!p) return; const b = persBilgi(p);
      if ("tel" in x || "unvan" in x) { if ("tel" in x && !x.tel && p.tel) { x.tel = p.tel; n++; } if ("unvan" in x && !x.unvan && b.unvan) { x.unvan = b.unvan; n++; } if (!("dogum" in x)) { if ("adres" in x && !x.adres && b.adres) { x.adres = b.adres; n++; } return; } }
      if (!x.dogum && b.dogum) { x.dogum = b.dogum; n++; } if (!x.adres && b.adres) { x.adres = b.adres; n++; } };
    SV().forEach(k => d.servis[k].kisi.forEach(tam)); d.siginak.forEach(tam);
    if (SU.ogr) SV().forEach(k => d.servis[k].kisi.forEach(x => { if (ogrMu(x.gorev) && !x.dogum) { const o = SU.ogr.get(AN(x.ad)); if (o && o.dogum) { x.dogum = o.dogum; n++; } } }));
    d.komisyon.forEach(x => { const p = bul(x.ad); if (!p) return; const b = persBilgi(p); if (!x.unvan && b.unvan) { x.unvan = b.unvan; n++; } if (!x.dyy && b.dyy && p.dyeri) { x.dyy = b.dyy; n++; } else if (x.dyy && !dyyAyir(x.dyy).yer && p.dyeri) { x.dyy = p.dyeri + "-" + x.dyy; n++; } });
    /* plandaki bilgileri personel kayıtlarına aktar */
    const Y = new Map();
    const topla = (ad, o) => { const k = AN(ad); if (!k) return; const v = Y.get(k) || {}; Object.keys(o).forEach(a => { if (o[a] && !v[a]) v[a] = o[a]; }); Y.set(k, v); };
    SV().forEach(k => d.servis[k].kisi.forEach(x => { if (!/öğrenci/i.test(x.gorev || "")) topla(x.ad, { dogum: trIso(x.dogum), adres: x.adres }); }));
    d.siginak.forEach(x => topla(x.ad, { dogum: trIso(x.dogum), adres: x.adres }));
    d.komisyon.forEach(x => { const a = dyyAyir(x.dyy); topla(x.ad, { dyeri: a.yer, dogum: trIso(a.dogum) }); });
    const ihtiyac = P.some(p => { const v = Y.get(AN(p.ad)); return v && ((v.dogum && !p.dogum) || (v.dyeri && !p.dyeri) || (v.adres && !(p.ek && p.ek.adres))); });
    if (ihtiyac) {
      try {
        const UST = window.parent, ex = await UST.__modVeri("personel");
        (ex.durum.kisi || []).forEach(p => { const v = Y.get(AN(p.ad)); if (!v) return;
          if (v.dogum && !p.dogum) { p.dogum = v.dogum; m++; } if (v.dyeri && !p.dyeri) { p.dyeri = v.dyeri; m++; }
          if (v.adres && !(p.ek && p.ek.adres)) { p.ek = Object.assign({}, p.ek || {}, { adres: v.adres }); m++; } });
        const fr = UST.document.getElementById("f-personel"), w = fr && fr.contentWindow;
        if (m && w && w.__yedek && w.__yedek.import) { await w.__yedek.import(ex); await persYukle(); } else m = 0;
      } catch (e) { m = 0; }
    }
    if (n) kaydet();
    const deg = d.sayfalar.map((p, i) => ({ p, i })).filter(o => once.get(o.p.id) !== sayfaOzet(o.p, o.i));
    const msj = (n ? n + " boş alan personel bilgilerinden plana" : "") + (n && m ? ", " : "") + (m ? m + " bilgi plandan personel kayıtlarına" : "") + " aktarıldı.";
    if (sessiz) { if (n || m) toast(PT().ad + ": " + msj); return; }
    if (!n && !m) { ciz(); return toast("İki taraf da güncel; tamamlanacak boş alan yok."); }
    if (deg.length) sonucGoster("Personel bilgileriyle eşitlendi", msj, deg); else { ciz(); toast(msj); }
  }
  function kurumDoldur() {
    const K = typeof KURUM === "function" ? KURUM() : {}, d = D(); let n = 0;
    [["okul", "okul"], ["il", "il"], ["ilce", "ilce"], ["adres", "adres"], ["tel", "tel"]].forEach(a => { if (K[a[1]] && !d.kurum[a[0]]) { d.kurum[a[0]] = K[a[1]]; n++; } });
    kaydet(); ciz(); toast(n ? n + " alan dolduruldu (dolu alanlara dokunulmadı)." : "Doldurulacak boş alan yok.");
  }

  /* ---------- olaylar ---------- */
  const H = {
    alt: el => { SU.alt = el.dataset.k; ciz(); },
    git: el => { SU.sid = el.dataset.id; SU.alt = "sayfa"; if (document.getElementById("dlg").classList.contains("on")) dlgKapa(); ciz(); const c = document.querySelector('.svl [aria-current="true"]'); if (c) c.scrollIntoView({ block: "nearest" }); },
    kay: el => { const L = D().sayfalar, i = L.findIndex(p => p.id === SU.sid) + +el.dataset.y; if (L[i]) { SU.sid = L[i].id; ciz(); } },
    duzen: duzenAc,
    duzenKaydet: () => { const p = D().sayfalar.find(x => x.id === SU.sid); if (!p) return; p.baslik = document.getElementById("svB").value.trim() || p.baslik; p.ek = document.getElementById("svEk").value.trim(); p.metin = document.getElementById("svM").value; kaydet(); dlgKapa(); ciz(); toast("Sayfa kaydedildi."); },
    sayfaEkle: () => { const L = D().sayfalar, i = L.findIndex(p => p.id === SU.sid), y = { id: "s" + Date.now().toString(36), baslik: "Yeni sayfa", ek: "", metin: "# BAŞLIK\nMetin\n{{imza}}" }; L.splice(i + 1, 0, y); SU.sid = y.id; kaydet(); dlgKapa(); ciz(); duzenAc(); },
    sayfaKopya: () => { const L = D().sayfalar, i = L.findIndex(p => p.id === SU.sid), y = Object.assign({}, L[i], { id: "s" + Date.now().toString(36), baslik: L[i].baslik + " (devam)" }); L.splice(i + 1, 0, y); SU.sid = y.id; kaydet(); dlgKapa(); ciz(); duzenAc(); },
    sayfaSil: async () => { const L = D().sayfalar, i = L.findIndex(p => p.id === SU.sid); if (i < 0 || !await onay("“" + L[i].baslik + "” sayfası silinsin mi? Sonraki sayfaların numaraları değişir.", true)) return; L.splice(i, 1); SU.sid = (L[i] || L[i - 1] || {}).id; kaydet(); dlgKapa(); ciz(); },
    tekYaz: el => { const id = el.dataset.id || SU.sid, o = sec([id])[0]; if (o) yazdir([o], PT().dad + "_Sayfa_" + (o.i + 1), !!el.dataset.h); },
    tumYaz: el => yazdir(D().sayfalar.map((p, i) => ({ p, i })), PT().dad + "_Plani_" + (D().donem || ""), !!el.dataset.h),
    degYaz: el => yazdir(degisenler(), PT().dad + "_Degisen_Sayfalar", !!el.dataset.h),
    sonYaz: el => { dlgKapa(); yazdir(sec(window.__svSon || []), PT().dad + "_Degisen_Sayfalar", !!el.dataset.h); },
    grupYaz: el => { const L = sayfalarda(grupRx(el.dataset.g)); yazdir(L, PT().dad + "_" + el.dataset.g, true); },
    basildi: async () => { if (await onay("Değişen sayfaların hepsi basılmış (plana konmuş) sayılsın mı?")) { hepsiBasildi(); kaydet(); ciz(); } },
    gYaz: el => pdfVer(PT().dad + "_Gorevlileri", gorevliBelge(), false, SCSS, !!el.dataset.h),
    excel: excelVer, htmlVer, gdYaz, gdXls,
    dnDuz: async el => { const x = (SU.den || [])[+el.dataset.i]; if (!x || !DUZ[x.fix]) return; const d = D(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)])); const n = DUZ[x.fix](); kaydet(); if (!n) { ciz(); return toast("Değişiklik yapılamadı."); } sonucGoster(x.fixAd, "Düzeltildi.", d.sayfalar.map((p, i) => ({ p, i })).filter(o => once.get(o.p.id) !== sayfaOzet(o.p, o.i))); },
    dnYaz: el => pdfVer(PT().dad + "_Kontrol_Listesi", '<section class="sy ss" style="height:auto;overflow:visible;--fs:10pt"><p class="h1">' + E(TU(PT().ad)) + " KONTROL LİSTESİ</p>" + tablo(denetimTablo().map(r => r.map(c => E(String(c)))), ["S.No", "Durum", "Konu", "Açıklama", "Sayfalar"]) + "</section>", false, SCSS, !!el.dataset.h),
    dnXls: async () => { const A = [["S.No", "Durum", "Konu", "Açıklama", "Sayfalar"]].concat(denetimTablo()); if (window.XLSX) { const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(A); ws["!cols"] = [6, 14, 40, 80, 14].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, "Kontrol listesi"); if (await dosyaKaydet(PT().dad + "_Kontrol_Listesi.xlsx", new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) toast("Excel indirildi."); } else { const csv = "\ufeff" + A.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(";")).join("\r\n"); if (await dosyaKaydet(PT().dad + "_Kontrol_Listesi.csv", csv, "text/csv")) toast("CSV indirildi."); } },
    gdF: el => { SU.gf = el.dataset.f; panelYenile(); },
    gdAc: el => { SU.gac = SU.gac === el.dataset.k ? "" : el.dataset.k; panelYenile(); },
    satEkle: el => { const L = listeAl(el.dataset.g); L.push(el.dataset.g === "protokol" ? { kurum: "", mudur: "", tel: "" } : el.dataset.g === "onay" ? { makam: "", ad: "", unvan: "", tarih: "" } : el.dataset.g === "komisyon" ? { gorev: "Üye", ad: "", unvan: "", dyy: "" } : (PK() === "sabotaj" ? { ad: "", unvan: "", gorev: "Üye", tel: "" } : PK() === "yangin" ? (/katsorumlu|amir/.test(el.dataset.g) ? { ad: "", unvan: "", gorev: "", tel: "" } : { ad: "", gorev: "Ekip Personeli", adres: "", isTel: (D().kurum || {}).tel || "", tel: "" }) : { ad: "", gorev: "Personel", dogum: "", adres: "" })); kaydet(); ciz(); },
    satSil: async el => { const L = listeAl(el.dataset.g), x = L[+el.dataset.n]; if (!x || !await onay((x.ad || x.mudur || "Bu satır") + " listeden çıkarılsın mı?", true)) return; L.splice(+el.dataset.n, 1); kaydet(); ciz(); },
    kisiDeg: kisiDegAc, kisiDegUygula, ogrYenile: ogrYenileAc, ogrYenileUygula,
    adaySec: el => { const y = document.getElementById("svYeni"); if (y) { y.value = el.dataset.ad; yeniDoldur(); } }, isgAl: isgAlAc, isgUygula, persAl: () => esitle(false), kurumDoldur,
    kacisDuz: el => { const P = window.parent; if (!P || !P.__planRotaAc) { toast("Planlar bölümü bulunamadı."); return; } SU.katBekle = true; P.__planRotaAc(el.dataset.b, el.dataset.f); },
    katYenile: async () => { SU.katYuk = false; SU.katBekle = false; await katYukle(); ciz(); toast("Kat planları Planlar bölümünden yeniden alındı."); },
    gizliRenk: el => { const d = D(); d.gizliRenk = el.dataset.renk; kaydet(); ciz(); toast("“GİZLİ” yazısı " + (el.dataset.renk === "#000000" ? "siyah" : "kırmızı") + " oldu."); },
    eskiDon: async () => { const d = D(); if (!d.eskiSayfalar || !await onay("Plan eski (" + (d.eskiDonem || "") + ") sayfalarına geri dönsün mü? Şablon sayfaları yedeğe alınır.")) return; const y = d.sayfalar, yd = d.donem; d.sayfalar = d.eskiSayfalar; d.donem = d.eskiDonem || d.donem; d.eskiSayfalar = y; d.eskiDonem = yd; d.sablon = "eski"; SU["gec_" + PK()] = true; d.basim = {}; hepsiBasildi(); kaydet(); ciz(); toast("Eski plana dönüldü."); },
    yeniSablon: async () => { const d = D(); if (!await onay("Sayfalar İl MEM 2027 şablonundan yeniden kurulsun mu? Sayfalarda elle yaptığınız değişiklikler yedeğe alınır; ekipler ve bilgiler korunur.")) return; d.sablon = ""; SU["gec_" + PK()] = true; if (await sablonGecis()) { SU.sid = ""; ciz(); toast("Şablondan yeniden kuruldu."); } else toast("Şablon dosyası bulunamadı."); },
    jsonVer: async () => { const j = JSON.stringify({ app: PK() === "sabotaj" ? "scu-sabotaj-plan" : "scu-sivil-plan", v: 1, at: new Date().toISOString(), veri: D() }); if (await dosyaKaydet(PT().dad + "_Plani_" + (D().donem || "") + ".json", j, "application/json")) toast("Plan dosyası kaydedildi (GİZLİ – paylaşmayın)."); },
    jsonAl: () => { let i = document.getElementById("svDosya"); if (!i) { i = document.createElement("input"); i.type = "file"; i.id = "svDosya"; i.accept = ".json,application/json"; i.hidden = true; document.body.appendChild(i); i.addEventListener("change", async () => { const f = i.files[0]; i.value = ""; if (!f) return; try { const j = JSON.parse(await f.text()); if (S.sivil && !await onay("Mevcut plan bu dosyadakiyle değiştirilsin mi?", true)) return; planAl(j); } catch (e) { toast("Dosya okunamadı."); } }); } i.click(); }
  };
  if (!window.__svOlay) {
    window.__svOlay = true;
    window.addEventListener("focus", () => { if (SU.katBekle) { SU.katBekle = false; SU.katYuk = false; katYukle(); } });
    document.addEventListener("click", e => { const el = e.target.closest("[data-sv]"); if (el && H[el.dataset.sv] && !el.disabled) { e.preventDefault(); H[el.dataset.sv](el); } });
    document.addEventListener("change", () => { if (document.querySelector(".svyanA")) setTimeout(panelYenile, 350); });
    document.addEventListener("change", e => { const el = e.target; if (el.dataset && el.dataset.svf && D()) { const ea = eskiDeger(el.dataset.svf); yolYaz(el.dataset.svf, el.value.trim()); adTamamla(el.dataset.svf, ea); if (el.dataset.svf === "gizliRenk") { kaydet(); ciz(); return; } const ust = document.querySelector(".svt"); if (ust) ust.outerHTML = ustBar(); } });
    document.addEventListener("input", e => { const el = e.target; if (el.id === "gdAra") { SU.ga = el.value; clearTimeout(SU.t2); SU.t2 = setTimeout(panelYenile, 200); return; } if (el.id === "svAra") { SU.ara = el.value; clearTimeout(SU.t); SU.t = setTimeout(() => { const a = document.activeElement === el; ciz(); const y = document.getElementById("svAra"); if (a && y) { y.focus(); y.setSelectionRange(y.value.length, y.value.length); } }, 250); } });
  }
  window.__sivil = { html: htmlOlustur, yukle: planYukle, al: planAl, degisenler: () => D() ? degisenler().length : 0 };
  if (U.tab === "sabotaj" || U.tab === "yangin") SU.plan = U.tab;
  if (U.tab === "sivil" || U.tab === "sabotaj" || U.tab === "yangin" || U.tab === "gorev" || U.tab === "kurul") ciz();
})();
