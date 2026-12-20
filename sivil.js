/* SCU Okul Yönetim Sistemi — İSG modülü: Sivil savunma planı sekmesi.
   Bu dosyada plan içeriği yoktur; plan S.sivil içinde (İSG verisiyle birlikte) saklanır.
   İSG modülünün kapsamında (S, U, V, kaydet, ciz, esc, toast, onay, pdfVer, dosyaKaydet, nrm, trUp) çalışır. */
(function () {
  const SERV = ["kontrol", "itfaiye", "kurtarma", "ilkyardim", "emniyet", "sosyal", "teknik"];
  const SERV_AD = { kontrol: "Kontrol merkezi ve karargah", itfaiye: "İtfaiye", kurtarma: "Kurtarma", ilkyardim: "İlk yardım", emniyet: "Emniyet ve kılavuz", sosyal: "Sosyal yardım", teknik: "Teknik onarım" };
  const ISG_ESLE = { itfaiye: "sondurme", kurtarma: "kurtarma", ilkyardim: "ilkyardim", emniyet: "koruma" };
  const ISG_AD = { sondurme: "Söndürme", kurtarma: "Kurtarma", ilkyardim: "İlk yardım", koruma: "Koruma" };
  const SU = window.__svU || (window.__svU = { alt: "sayfa", sid: "", ara: "", yuk: false });
  const D = () => S.sivil;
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
    d.servis = d.servis || {}; SERV.forEach(k => { const s = d.servis[k] = d.servis[k] || { ad: SERV_AD[k], kisi: [] }; s.kisi = s.kisi || []; });
    d.siginak = d.siginak || []; d.protokol = d.protokol || []; d.sayfalar = d.sayfalar || []; d.basim = d.basim || {};
    d.sayfalar.forEach((p, i) => { if (!p.id) p.id = "s" + Date.now().toString(36) + i; });
    return d;
  }
  async function planYukle(zorla) {
    if (S.sivil && !zorla) return true;
    if (GOM && GOM.plan) { S.sivil = duzenle(JSON.parse(JSON.stringify(GOM.plan.veri || GOM.plan))); hepsiBasildi(); kaydet(); return true; }
    try {
      const r = await fetch("sivil/plan.json", { cache: "no-store" });
      if (!r.ok) return false;
      const j = await r.json(); const v = j && (j.veri || j); if (!v || !v.sayfalar) return false;
      S.sivil = duzenle(v); hepsiBasildi(); kaydet(); return true;
    } catch (e) { return false; }
  }
  function planAl(j) {
    const v = j && (j.veri || (j.durum && j.durum.sivil) || j);
    if (!v || !Array.isArray(v.sayfalar)) { toast("Bu dosyada sivil savunma planı bulunamadı."); return; }
    S.sivil = duzenle(JSON.parse(JSON.stringify(v))); if (!Object.keys(S.sivil.basim).length) hepsiBasildi(); kaydet(); ciz(); toast("Plan yüklendi: " + S.sivil.sayfalar.length + " sayfa.");
  }

  /* ---------- işleme ---------- */
  const basMi = g => /başı|başkan|amiri|amir$/i.test(g || "") && !/yrd|yard/i.test(g || "");
  function kurulus(k) {
    const L = (D().servis[k] || {}).kisi || [], b = L.filter(x => basMi(x.gorev)).length, y = L.filter(x => /yrd|yard/i.test(x.gorev || "")).length, p = L.length - b - y;
    return (b ? b + " kişi Ekip Başı, " : "") + (y ? y + " kişi Ekip Başı Yardımcısı, " : "") + p + " kişi ise Servis Personeli olarak toplam " + L.length + " kişi görevlendirilmiştir.";
  }
  function deger(t) {
    const d = D(), K = d.kurum, a = t.split(":");
    if (a[0] === "k") { if (a[1] === "ilceBuyuk") return TU(K.ilce); if (a[1] === "okulBuyuk") return TU(K.okul); if (a[1] === "ilBuyuk") return TU(K.il); return K[a[1]] || ""; }
    if (a[0] === "p") { const p = d.protokol[+a[1]] || {}; return p[a[2]] || ""; }
    if (a[0] === "yer" || a[0] === "saklama") return (d.servis[a[1]] || {})[a[0]] || "";
    if (a[0] === "kurulus") return kurulus(a[1]);
    if (a[0] === "sayfasayisi") return String(d.sayfalar.length);
    if (a[0] === "donem") return d.donem || "";
    return null;
  }
  const satirIci = s => E(s.replace(/\{\{([^}]+)\}\}/g, (m, t) => { const v = deger(t); return v == null ? m : v; })).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const imzaKutu = (ad, unvan, ek, dis) => '<div class="svi"><div class="sva">' + (dis ? E(ad) : adH(ad)) + '</div><div>' + E(unvan) + "</div>" + (ek ? "<div>" + E(ek) + "</div>" : "") + "</div>";
  function mudur() { const d = D(); const k = d.komisyon.find(x => /başkan/i.test(x.gorev)) || d.komisyon[0] || d.onay[0] || {}; return k; }
  function tablo(rows, bas, cls) { return '<table class="' + (cls || "ct") + '">' + (bas ? "<thead><tr>" + bas.map(h => "<th>" + h + "</th>").join("") + "</tr></thead>" : "") + "<tbody>" + rows.map(r => "<tr>" + r.map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table>"; }
  function blok(t) {
    const d = D(), a = t.split(":");
    if (t === "kapak") {
      const K = d.kurum;
      return '<div class="kapak"><div class="kb1">T.C.<br>' + E(TU(K.il)) + " VALİLİĞİ<br>" + E(TU(K.ilce)) + " KAYMAKAMLIĞI<br>" + E(K.okul) + " Müdürlüğü</div><div class=\"kb2\">SİVİL SAVUNMA PLANI</div><div class=\"kb3\">" + E(d.donem) + '</div><div class="kb4">' + E(TU(K.il)) + "</div></div>";
    }
    if (t === "imza") { const m = mudur(); return '<div class="svz sag">' + (d.tarih ? '<div class="svdt">' + E(d.tarih) + "</div>" : "") + imzaKutu(m.ad, m.unvan) + "</div>"; }
    if (t === "imza:komisyon") return '<div class="svz izg">' + d.komisyon.map(k => imzaKutu(k.ad, k.unvan, k.gorev)).join("") + "</div>";
    if (a[0] === "imza" && a[1] === "protokol") {
      const p = d.protokol[+a[2] || 0] || {}, m = mudur();
      return '<div class="svz iki">' + imzaKutu(m.ad, d.kurum.okul + " Müdürü", "İmza – Mühür") + imzaKutu(p.mudur || "……………………", (p.kurum || "") + " Müdürü", "İmza – Mühür", true) + "</div>";
    }
    if (t === "tablo:onay") return tablo(d.onay.map(o => ["<b>" + E(o.makam) + "</b>", E(o.ad) + "<br>" + E(o.unvan), '<div style="height:24mm"></div>', E(o.tarih || "")]), ["MAKAM", "ADI SOYADI / UNVANI", "İMZA", "TARİH"], "ct onay");
    if (t === "tablo:komisyon") return tablo(d.komisyon.map(k => [E(k.gorev), adH(k.ad), E(k.unvan), E(k.dyy)]), ["GÖREVİ", "ADI SOYADI", "UNVANI", "DOĞUM YERİ VE TARİHİ"]);
    if (t === "tablo:sayilar") {
      const s = d.sayilar, ks = ["mudur", "mdy", "ogretmen", "memur", "hizmetli", "isci", "ogrenci"], top = ks.reduce((a, k) => a + (parseInt(s[k], 10) || 0), 0);
      return tablo([ks.map(k => E(s[k] || "-")).concat("<b>" + top + "</b>")], ["Müdür", "Müdür Yrd.", "Öğretmen", "Memur", "Hizmetli", "İşçi", "Öğrenci", "Toplam"]);
    }
    if (t === "tablo:servisler") {
      let tb = 0, tp = 0; const R = SERV.map((k, i) => { const L = d.servis[k].kisi, b = L.filter(x => basMi(x.gorev)).length; tb += b; tp += L.length - b; return [String(i + 1), E(d.servis[k].ad), String(b), String(L.length - b), String(L.length)]; });
      R.push(["", "<b>TOPLAM</b>", "<b>" + tb + "</b>", "<b>" + tp + "</b>", "<b>" + (tb + tp) + "</b>"]);
      return tablo(R, ["S.No", "SERVİSİN ADI", "EKİP BAŞI / AMİR", "PERSONEL", "TOPLAM"]);
    }
    if (t === "liste:kontrol") return d.servis.kontrol.kisi.map((x, i) => "<p>" + "abcdefghijklmnoprstuvyz"[i] + ") <b>" + E(x.gorev) + ":</b> " + adH(x.ad, x.gorev) + "</p>").join("");
    if (a[0] === "tablo" && a[1] === "personel") {
      const L = (d.servis[a[2]] || {}).kisi || [];
      return tablo(L.map((x, i) => [String(i + 1), adH(x.ad, x.gorev), E(x.gorev), E(x.dogum), E(x.adres), "", ""]), ["S.No", "ADI VE SOYADI", "SERVİSTEKİ GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ", "İMZA", "TARİH"], "ct per");
    }
    if (t === "tablo:siginak") return tablo(d.siginak.map((x, i) => [String(i + 1), adH(x.ad), E(x.gorev), E(x.dogum), E(x.adres)]), ["S.No", "ADI SOYADI", "GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ"], "ct per");
    if (t === "tablo:yangin") {
      const R = [];
      ["sondurme", "kurtarma", "ilkyardim", "koruma"].forEach(k => { const L = (S.gorev && S.gorev[k] && S.gorev[k].kisi) || []; L.forEach((x, i) => R.push([i ? "" : "<b>" + ISG_AD[k] + " Ekibi</b>", adH(x.ad), E(x.gorev || ""), E(x.unvan || "")])); });
      return R.length ? tablo(R, ["EKİBİ", "ADI SOYADI", "EKİPTEKİ GÖREVİ", "UNVANI"]) : '<p class="bos">(İSG sekmesindeki acil durum ekipleri burada listelenir.)</p>';
    }
    if (t === "envanter:yangin") return "";
    if (a[0] === "resim") return a.slice(1).join(":").split("|").map(f => '<img class="rs" src="' + E(resimUrl(f)) + '" alt="' + E(f) + '" onerror="this.outerHTML=\'<p class=bos>Çizim dosyası yok: ' + E(f) + '</p>\'">').join("");
    return null;
  }
  function govdeHtml(m) {
    const L = String(m || "").split("\n"); let h = "", tb = null;
    const tbBit = () => {
      if (!tb) return;
      const kv = tb.every(r => r.length === 2 && /^\s*:/.test(r[1]));
      if (kv) h += '<table class="kv">' + tb.map(r => "<tr><td>" + satirIci(r[0]) + "</td><td>" + satirIci(r[1]) + "</td></tr>").join("") + "</table>";
      else h += '<table class="ct"><thead><tr>' + tb[0].map(c => "<th>" + satirIci(c) + "</th>").join("") + "</tr></thead><tbody>" + tb.slice(1).map(r => "<tr>" + r.map(c => "<td>" + satirIci(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table>";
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
      else h += "<p>" + satirIci(s) + "</p>";
    });
    tbBit(); return h;
  }
  const sayfaIc = (p, i) => '<div class="gz">GİZLİ</div><div class="ic">' + govdeHtml(p.metin) + '</div><div class="ga"><span>GİZLİ</span><b>' + (i + 1) + "</b></div>";
  function ozet(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); }
  const sayfaOzet = (p, i) => ozet(sayfaIc(p, i).replace(/ onerror="[^"]*"/g, ""));
  function degisenler() { const d = D(); return d.sayfalar.map((p, i) => ({ p, i })).filter(o => { const b = d.basim[o.p.id]; return !b || b.h !== sayfaOzet(o.p, o.i); }); }
  function hepsiBasildi(ids) { const d = D(), t = new Date().toISOString().slice(0, 10); d.sayfalar.forEach((p, i) => { if (!ids || ids.includes(p.id)) d.basim[p.id] = { h: sayfaOzet(p, i), t }; }); }

  const SCSS = ".sy.ss{font-family:'Times New Roman',Times,serif;color:#000;box-sizing:border-box;width:182mm;height:268mm;position:relative;overflow:hidden;padding:9mm 0 11mm;font-size:var(--fs,11pt);line-height:1.28}" +
    ".ss .gz{position:absolute;top:0;left:0;right:0;text-align:center;font-weight:bold;letter-spacing:5px;font-size:15pt;color:#C00000}" +
    ".ss .ga{position:absolute;bottom:0;left:0;right:0;text-align:center;font-weight:bold;letter-spacing:5px;font-size:15pt;color:#C00000}.ss .ga b{position:absolute;right:0;letter-spacing:0;font-size:11pt;color:#000;bottom:2px}" +
    ".ss .ic p{margin:0 0 .28em;text-align:justify}.ss .h1{text-align:center!important;font-weight:bold;margin:.3em 0 .45em!important}.ss .h2{font-weight:bold;margin:.45em 0 .25em!important}.ss .sg{text-align:right!important}.ss .li{padding-left:1.2em;text-indent:-.8em}" +
    ".ss table{width:100%;border-collapse:collapse;margin:.3em 0 .6em;font-size:.93em}.ss table.ct th,.ss table.ct td{border:1px solid #000;padding:2px 4px;vertical-align:middle}.ss table.ct th{font-weight:bold;text-align:center;background:#f2f2f2;font-size:1em}" +
    ".ss table.per td{height:9mm}.ss table.onay td{text-align:center;height:30mm}.ss table.kv{width:auto}.ss table.kv td{border:0;padding:1px 6px 1px 0;font-weight:bold}" +
    ".ss .svz{margin-top:8mm;page-break-inside:avoid}.ss .svz.sag{display:flex;flex-direction:column;align-items:flex-end}.ss .svz.izg{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm 6mm}.ss .svz.iki{display:flex;justify-content:space-between}" +
    ".ss .svi{text-align:center;min-width:52mm}.ss .sva{padding-top:12mm}.ss .svdt{text-align:center;min-width:52mm}.ss .rs{display:block;max-width:100%;max-height:242mm;margin:0 auto}.ss .bos{color:#777;font-style:italic;text-align:center}" +
    ".ss .kapak{border:3px solid #000;height:240mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:12mm 6mm;text-align:center;font-weight:bold;box-sizing:border-box}.ss .kb1{font-size:17pt;line-height:1.3}.ss .kb2{font-size:20pt}.ss .kb3{font-size:15pt}.ss .kb4{font-size:16pt}";
  const ON_CSS = "#svA .sy.ss{background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.18);padding-left:0;margin:0 auto;transform-origin:top left}" +
    ".svd{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:14px;align-items:start}@media(max-width:860px){.svd{grid-template-columns:1fr}}" +
    ".svl{max-height:78vh;overflow:auto;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.svl button{display:flex;gap:8px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;padding:7px 10px;cursor:pointer;font:inherit;font-size:13.5px;color:var(--ink)}" +
    ".svl button[aria-current=true]{background:var(--tmz-soft);font-weight:700}.svl .n{min-width:26px;color:var(--muted);text-align:right}.svl .dg{margin-left:auto;color:var(--warn);font-weight:700}" +
    "#svA{background:var(--surface2);border:1px solid var(--line);border-radius:8px;padding:14px;overflow:auto}.svt{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.svt button[aria-pressed=true]{background:var(--ink);color:var(--paper,#fff);border-color:var(--ink)}" +
    ".svk table input{width:100%;min-width:90px;border:1px solid var(--line);border-radius:4px;padding:4px 6px;font:inherit;font-size:13.5px;background:var(--surface)}.svk h3{margin:18px 0 6px;font-size:17px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.svk h3 .sp{flex:1}" +
    ".svk .yer{font-size:12.5px;color:var(--muted);margin:0 0 6px}.svk .yer button{border:0;background:none;color:var(--info,#2563A8);cursor:pointer;text-decoration:underline;padding:0 3px;font:inherit}.svtas{color:var(--err);font-weight:700}" +
    ".sved textarea{width:100%;min-height:52vh;font:13px/1.45 ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:6px;padding:8px;box-sizing:border-box}.svipu{font-size:12.5px;color:var(--muted);line-height:1.5}.svipu code{background:var(--surface2);padding:0 3px;border-radius:3px}" +
    ".ss .svyok{background:#FFE08A;box-shadow:0 0 0 1px #D97706;color:#7A2E00;border-radius:2px}.svyokI{background:#FFF3C4!important;border-color:#D97706!important}.svrozet{display:inline-block;font-size:11.5px;font-weight:700;color:#7A2E00;background:#FFE08A;border-radius:10px;padding:1px 8px;margin-left:6px;white-space:nowrap}.svuyari{border:1px solid #D97706;background:#FFF8E1;border-radius:8px;padding:10px 12px;margin:0 0 12px;font-size:14px;color:#3d2a00}.svuyari button{margin:3px 4px 0 0}.svl .uy{color:#B45309;font-weight:700}.svyan{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}@media(max-width:1100px){.svyan{grid-template-columns:1fr}}.svyanI{min-width:0}.svyanA{position:sticky;top:8px;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:12px;max-height:calc(100vh - 24px);display:flex;flex-direction:column}.gdb{margin:0 0 4px;font-size:16px}.gdf{display:flex;flex-wrap:wrap;gap:4px}.gdf button{font:inherit;font-size:12px;border:1px solid var(--line);background:var(--surface2);border-radius:12px;padding:2px 8px;cursor:pointer;color:var(--ink)}.gdf button[aria-pressed=true]{background:var(--ink);color:var(--paper,#fff);border-color:var(--ink)}.gdt{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}.gdl{list-style:none;margin:0;padding:0;overflow:auto;flex:1;min-height:120px;border-top:1px solid var(--line)}.gdl>li{border-bottom:1px solid var(--line)}.gdl>li>button{display:flex;gap:8px;align-items:center;width:100%;border:0;background:none;padding:6px 2px;cursor:pointer;font:inherit;font-size:13.5px;text-align:left;color:var(--ink)}.gdl>li.ac>button{font-weight:700}.gdn{min-width:24px;height:22px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}.gdn.c0{background:#FBD5D5;color:#8A1C1C}.gdn.c1{background:#DCF2E3;color:#1D5E33}.gdn.c3{background:#FFE7B3;color:#7A4A00}.gda{flex:1}.gda.svyok{background:#FFE08A;color:#7A2E00;border-radius:3px;padding:0 3px}.gdk{font-size:11.5px;color:var(--muted);white-space:nowrap}.gdd{font-size:12.5px;padding:0 4px 8px 34px}.gdd ul{margin:2px 0 6px;padding-left:16px}.svaday{margin:8px 0;padding:8px;border:1px dashed var(--line);border-radius:8px}.svaday div{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.svaday small{color:var(--muted);font-weight:400}.svdeg li{margin:3px 0}.svfark ins{background:var(--ok-soft);text-decoration:none}.svfark del{background:var(--err-soft)}";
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
    SERV.forEach(k => d.servis[k].kisi.forEach((x, i) => R.push([d.servis[k].ad, i + 1, x.ad, x.gorev, x.unvan || "", x.dogum, x.adres])));
    d.siginak.forEach((x, i) => R.push(["Sığınak amirleri", i + 1, x.ad, x.gorev, "", x.dogum, x.adres]));
    d.onay.forEach((x, i) => R.push(["Onay makamları", i + 1, x.ad, x.makam, x.unvan, "", ""]));
    d.protokol.forEach((x, i) => R.push(["Protokol (komşu kurum)", i + 1, x.mudur, x.kurum + " Müdürü", "", "", x.tel]));
    if (window.XLSX) {
      const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(R); ws["!cols"] = [28, 6, 24, 22, 22, 18, 44].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, "Sivil savunma");
      if (await dosyaKaydet("Sivil_Savunma_Gorevlileri.xlsx", new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) toast("Excel indirildi.");
    } else {
      const csv = "\ufeff" + R.map(r => r.map(c => '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"').join(";")).join("\r\n");
      if (await dosyaKaydet("Sivil_Savunma_Gorevlileri.csv", csv, "text/csv")) toast("Excel aracı yüklenemedi; CSV indirildi (Excel açar).");
    }
  }
  function gorevliBelge() {
    const d = D(); let h = "";
    const grup = (b, bas, rows) => { if (rows.length) h += '<p class="h2">' + E(b) + "</p>" + tablo(rows, bas); };
    grup("SİVİL SAVUNMA KOMİSYONU", ["GÖREVİ", "ADI SOYADI", "UNVANI", "DOĞUM YERİ VE TARİHİ"], d.komisyon.map(k => [E(k.gorev), E(k.ad), E(k.unvan), E(k.dyy)]));
    SERV.forEach(k => grup(TU(d.servis[k].ad), ["S.No", "ADI SOYADI", "GÖREVİ", "DOĞUM TARİHİ", "EV ADRESİ"], d.servis[k].kisi.map((x, i) => [String(i + 1), E(x.ad), E(x.gorev), E(x.dogum), E(x.adres)])));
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
    const ad = tek ? "Sivil_Savunma_Sayfa_" + (liste[0].i + 1) : deg ? "Sivil_Savunma_Degisen_Sayfalar" : "Sivil_Savunma_Plani_" + (d.donem || "");
    const h = await htmlOlustur(liste, (d.kurum.okul || "") + " Sivil Savunma Planı " + (d.donem || ""));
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
  function ustBar() {
    const n = degisenler().length;
    const b = (k, t) => '<button class="btn sm" data-sv="alt" data-k="' + k + '" aria-pressed="' + (SU.alt === k) + '">' + t + "</button>";
    return '<div class="svt">' + b("sayfa", "Plan sayfaları") + b("ekip", "Ekipler ve görevliler") + b("kurum", "Kurum ve plan bilgileri") + b("degisen", "Değişen sayfalar" + (n ? " (" + n + ")" : "")) + "</div>";
  }
  function yabancilar() {
    const d = D(), M = new Map();
    const ek = (x, yer) => { const du = persDurum(x.ad, x.gorev); if (!du) return; const k = AN(x.ad); if (!M.has(k)) M.set(k, { ad: x.ad, du, yer: [] }); M.get(k).yer.push(yer); };
    d.komisyon.forEach(x => ek(x, "Komisyon")); SERV.forEach(k => d.servis[k].kisi.forEach(x => ek(x, SERV_AD[k]))); d.siginak.forEach(x => ek(x, "Sığınak"));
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
    const uyS = uyariSayfalari();
    const liste = L.map((x, j) => ({ x, j })).filter(o => !ara || NR(o.x.baslik + " " + o.x.ek + " " + o.x.metin).includes(ara))
      .map(o => '<button data-sv="git" data-id="' + o.x.id + '" aria-current="' + (o.x.id === SU.sid) + '"><span class="n">' + (o.j + 1) + "</span><span>" + E(o.x.baslik) + "</span>" + (uyS.has(o.x.id) ? '<span class="uy" title="Personel listesinde olmayan isim var">!</span>' : "") + (deg.has(o.x.id) ? '<span class="dg" title="Son basımdan sonra değişti">●</span>' : "") + "</button>").join("");
    let on = "";
    if (p) { EKRAN = true; let r; try { r = sigdir(p, i); } finally { EKRAN = false; } on = (r.tas ? '<p class="svtas">Bu sayfa A4\'e sığmıyor; metni kısaltın ya da sayfayı ikiye bölün.</p>' : "") + '<div id="svOlc"><section class="sy ss" style="--fs:' + r.fs + 'pt">' + r.html + "</section></div>"; }
    return uyariKutu() + '<div class="toolbar"><input type="search" id="svAra" placeholder="Sayfalarda ara (ör. itfaiye, EK-16, sığınak)" value="' + E(SU.ara) + '" style="flex:1;min-width:200px">' +
      '<button class="btn sm" data-sv="tumYaz" data-h="1">Tüm planı yazdır</button><button class="btn sm" data-sv="tumYaz">Tüm planı PDF</button><button class="btn sm" data-sv="htmlVer">HTML indir</button><button class="btn sm" data-sv="excel">Excel indir</button></div>' +
      '<div class="svd"><div class="svl">' + (liste || '<p style="padding:10px">Eşleşen sayfa yok.</p>') + "</div><div>" +
      (p ? '<div class="toolbar"><button class="btn sm" data-sv="kay" data-y="-1"' + (i ? "" : " disabled") + '>‹ Önceki</button><span class="say"><b>' + (i + 1) + ". sayfa</b> · " + E(p.ek ? p.ek + " · " : "") + E(p.baslik) + (deg.has(p.id) ? ' · <span style="color:var(--warn)">son basımdan sonra değişti</span>' : "") + "</span>" +
        '<button class="btn sm" data-sv="kay" data-y="1"' + (i < L.length - 1 ? "" : " disabled") + '>Sonraki ›</button><button class="btn sm pri" data-sv="duzen">Düzenle</button><button class="btn sm" data-sv="tekYaz" data-h="1">Bu sayfayı yazdır</button><button class="btn sm" data-sv="tekYaz">PDF indir</button><button class="btn sm" data-sv="htmlVer" data-tek="1">HTML</button></div><div id="svA">' + on + "</div>" : "") + "</div></div>";
  }
  function satirlar(g, L, alan) {
    const kont = g !== "onay" && g !== "protokol"; SU.gh = null;
    return L.map((x, n) => { const du = kont ? persDurum(x.ad, x.gorev) : ""; return "<tr>" + alan.map(a => '<td><input data-svf="' + g + "|" + n + "|" + a[0] + '" value="' + E(x[a[0]]) + '"' + (a[0] === "ad" ? ' list="' + (ogrMu(x.gorev) ? "svOgrDl" : "kisiDl") + '"' + (du ? ' class="svyokI" title="' + DURUM_AD[du] + '"' : "") : "") + ' aria-label="' + a[1] + '"></td>').join("") + '<td style="white-space:nowrap">' + (kont && x.ad ? gorevRozet(x.ad) : "") + ((x.ad || x.mudur) ? '<button class="btn sm' + (du ? " pri" : "") + '" data-sv="kisiDeg" data-ad="' + E(x.ad || x.mudur) + '" title="' + (du ? DURUM_AD[du] + " – " : "") + 'Yerine başka birini koy; yeni kişinin bilgileri kendiliğinden gelir">Değiştir</button> ' : "") + '<button class="btn sm dng" data-sv="satSil" data-g="' + g + '" data-n="' + n + '" aria-label="Satırı sil">Sil</button></td></tr>'; }).join("");
  }
  function gorevRozet(ad) { if (!SU.gh) SU.gh = gorevHarita(); const g = SU.gh.get(AN(ad)); const n = g ? g.isg.length + g.sivil.length : 0; return '<span class="svrozet" style="background:' + (n >= 3 ? "#FBD5D5;color:#7A1F1F" : "#E6EEF7;color:#1F3A5F") + '" title="' + E(g ? g.isg.concat(g.sivil).join("\n") : "") + '">' + n + " görev</span> "; }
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
    h += grupTab("komisyon", "Sivil savunma komisyonu", d.komisyon, [["gorev", "Görevi"], ["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["dyy", "Doğum yeri-tarihi"]]);
    SERV.forEach(k => { const s = d.servis[k]; h += grupTab("servis." + k, s.ad + " (" + s.kisi.length + " kişi)", s.kisi, KA, ISG_ESLE[k] ? '<span class="yer" style="margin:0">İSG karşılığı: ' + ISG_AD[ISG_ESLE[k]] + " ekibi</span>" : ""); });
    h += grupTab("siginak", "Sığınak amirleri", d.siginak, KA);
    h += grupTab("onay", "Onay makamları (2. sayfa)", d.onay, [["makam", "Makam"], ["ad", "Adı soyadı"], ["unvan", "Unvanı"], ["tarih", "Onay tarihi"]]);
    h += grupTab("protokol", "Karşılıklı yardımlaşma protokolü – komşu kurumlar", d.protokol, [["kurum", "Kurum"], ["mudur", "Müdürü"], ["tel", "Telefonu"]]);
    return yanaKoy(ogrDl() + h + "</div>");
  }

  /* ---------- görev dağılımı (İSG görevlendirmeleri + sivil savunma) ---------- */
  function gorevHarita() {
    const M = new Map(), ek = (ad, kay, gor) => { const k = AN(ad); if (!k) return; if (!M.has(k)) M.set(k, { ad, isg: [], sivil: [] }); M.get(k)[kay].push(gor); };
    try { (typeof ROLLER !== "undefined" ? ROLLER : []).forEach(r => ((S.gorev && S.gorev[r.k] && S.gorev[r.k].kisi) || []).forEach(x => ek(x.ad, "isg", r.ad + (x.gorev ? " – " + x.gorev : "")))); } catch (e) { }
    if (S.sivil) {
      const d = duzenle(D());
      d.komisyon.forEach(x => ek(x.ad, "sivil", "Sivil savunma komisyonu – " + (x.gorev || "Üye")));
      SERV.forEach(k => d.servis[k].kisi.forEach(x => { if (!/öğrenci/i.test(x.gorev || "")) ek(x.ad, "sivil", d.servis[k].ad + " – " + (x.gorev || "")); }));
      d.siginak.forEach(x => ek(x.ad, "sivil", (x.gorev || "Sığınak amiri")));
    }
    return M;
  }
  function gorevSatirlari() {
    const M = gorevHarita(), R = [], gor = new Set();
    if (SU.pers) SU.pers.forEach((v, k) => { if (v.ayr) return; const g = M.get(k) || { isg: [], sivil: [] }; gor.add(k); R.push({ k, ad: v.p.ad, isg: g.isg, sivil: g.sivil, dis: "" }); });
    M.forEach((g, k) => { if (!gor.has(k)) R.push({ k, ad: g.ad, isg: g.isg, sivil: g.sivil, dis: SU.pers && SU.pers.size ? persDurum(g.ad) || "yok" : "" }); });
    R.forEach(r => r.n = r.isg.length + r.sivil.length);
    return R.sort((a, b) => a.n - b.n || a.ad.localeCompare(b.ad, "tr"));
  }
  const GF = { hepsi: "Hepsi", yok: "Hiç görevi yok", sivilyok: "Sivil savunmada yok", isgyok: "İSG'de yok", cok: "3 ve üzeri görev" };
  function gorevFiltre(R) {
    const f = SU.gf || "hepsi", a = NR(SU.ga || "");
    return R.filter(r => (f === "hepsi" || (f === "yok" && !r.n) || (f === "sivilyok" && !r.sivil.length) || (f === "isgyok" && !r.isg.length) || (f === "cok" && r.n >= 3)) && (!a || NR(r.ad).includes(a)));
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
      return '<li class="' + (ac ? "ac" : "") + '"><button data-sv="gdAc" data-k="' + E(r.k) + '"><span class="gdn ' + c + '">' + r.n + '</span><span class="gda' + (r.dis ? " svyok" : "") + '"' + (r.dis ? ' title="' + DURUM_AD[r.dis] + '"' : "") + ">" + E(r.ad) + '</span><span class="gdk">' + (r.isg.length ? "İSG " + r.isg.length : "") + (r.isg.length && r.sivil.length ? " · " : "") + (r.sivil.length ? "SS " + r.sivil.length : "") + "</span></button>" +
        (ac ? '<div class="gdd">' + (r.n ? (r.isg.length ? "<b>İSG</b><ul>" + r.isg.map(x => "<li>" + E(x) + "</li>").join("") + "</ul>" : "") + (r.sivil.length ? "<b>Sivil savunma</b><ul>" + r.sivil.map(x => "<li>" + E(x) + "</li>").join("") + "</ul>" : "") : "<i>Görevi yok.</i>") + "</div>" : "") + "</li>";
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
    return { R, bas: ["S.No", "Adı soyadı", "Görev sayısı", "İSG görevleri", "Sivil savunma görevleri"], rows: R.map((r, i) => [i + 1, r.ad + (r.dis ? " (" + DURUM_AD[r.dis] + ")" : ""), r.n, r.isg.join("; "), r.sivil.join("; ")]) };
  }
  async function gdYaz(el) {
    const T = gorevTablo(), f = GF[SU.gf || "hepsi"];
    const g = '<section class="sy ss" style="height:auto;overflow:visible;--fs:10pt"><p class="h1">PERSONEL GÖREV DAĞILIMI (İSG ve Sivil Savunma)</p><p class="sg">' + E(f) + " · " + T.R.length + " kişi · " + isoTr(new Date().toISOString().slice(0, 10)) + "</p>" +
      tablo(T.rows.map(r => r.map((c, j) => j > 2 ? E(String(c)).replace(/; /g, "<br>") : E(String(c)))), T.bas) + "</section>";
    await pdfVer("Gorev_Dagilimi", g, false, SCSS, !!el.dataset.h);
  }
  async function gdXls() {
    const T = gorevTablo(), A = [T.bas].concat(T.rows);
    if (window.XLSX) { const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(A); ws["!cols"] = [6, 26, 12, 60, 60].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, "Görev dağılımı"); if (await dosyaKaydet("Gorev_Dagilimi.xlsx", new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) toast("Excel indirildi."); }
    else { const csv = "\ufeff" + A.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(";")).join("\r\n"); if (await dosyaKaydet("Gorev_Dagilimi.csv", csv, "text/csv")) toast("CSV indirildi (Excel açar)."); }
  }
  /* İSG Görevlendirmeler ve Kurul sekmelerine de yan panel */
  ["gorev", "kurul"].forEach(t => { const o = V[t]; if (typeof o === "function" && !o.__yan) { const y = function () { cssEkle(); return yanaKoy(o.apply(this, arguments)); }; y.__yan = true; V[t] = y; } });
  function vKurum() {
    const d = D(), K = d.kurum, s = d.sayilar;
    const f = (yol, l, v, ip) => '<label style="display:block;margin:0 0 10px"><span style="display:block;font-size:13px;color:var(--muted);font-weight:600">' + l + '</span><input data-svf="' + yol + '" value="' + E(v) + '" style="width:100%"' + (ip ? ' placeholder="' + E(ip) + '"' : "") + "></label>";
    let h = '<div class="toolbar"><span class="say">Bu alanlar sayfalardaki <b>okul adı, adres, sayılar, toplanma yeri</b> gibi yerlere kendiliğinden yazılır.</span><button class="btn sm" data-sv="kurumDoldur">Okul bilgilerini sistemden al</button><button class="btn sm" data-sv="jsonVer">Planı dosyaya kaydet</button><button class="btn sm" data-sv="jsonAl">Plan dosyası yükle</button></div>';
    h += '<section class="panel"><h2>Kurum</h2><div class="grid3">' + f("kurum.okul", "Okul adı", K.okul) + f("kurum.il", "İl", K.il) + f("kurum.ilce", "İlçe", K.ilce) + f("kurum.tel", "Telefon", K.tel) + f("kurum.mesai", "Mesai saatleri", K.mesai) + f("kurum.komsu", "Komşu kurumlar", K.komsu) + "</div>" + f("kurum.adres", "Adres", K.adres) +
      '<div class="grid3">' + f("donem", "Plan dönemi", d.donem, "2024-2028") + f("tarih", "İmza tarihi (boş bırakılabilir)", d.tarih, "gg/aa/yyyy") + "</div></section>";
    h += '<section class="panel"><h2>Personel ve öğrenci sayısı</h2><div class="grid3">' + [["mudur", "Müdür"], ["mdy", "Müdür yardımcısı"], ["ogretmen", "Öğretmen"], ["memur", "Memur"], ["hizmetli", "Hizmetli"], ["isci", "İşçi"], ["ogrenci", "Öğrenci"]].map(a => f("sayilar." + a[0], a[1], s[a[0]])).join("") + "</div></section>";
    h += '<section class="panel"><h2>Servislerin toplanma ve malzeme saklama yerleri</h2>' + SERV.filter(k => k !== "kontrol").map(k => '<div class="grid3" style="grid-template-columns:1fr 2fr"><b style="padding-top:22px">' + E(d.servis[k].ad) + "</b><div>" + f("servis." + k + ".yer", "Görev ve toplanma yeri", d.servis[k].yer) + f("servis." + k + ".saklama", "Malzeme saklama yeri ve sorumlusu", d.servis[k].saklama) + "</div></div>").join("") + "</section>";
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
  V.sivil = function () {
    cssEkle();
    if (!S.sivil) {
      if (!SU.yuk) { SU.yuk = true; planYukle().then(ok => { if (U.tab === "sivil") ciz(); }); }
      return '<section class="panel"><h2>Sivil savunma planı</h2><p>Plan bu cihazda yok. Daha önce kaydettiğiniz plan dosyasını (.json) yükleyin; plan İSG verisiyle birlikte saklanır ve eşitlenir.</p><div class="toolbar"><button class="btn pri" data-sv="jsonAl">Plan dosyası yükle</button></div></section>';
    }
    const d = duzenle(D());
    if (!SU.persYuk) { SU.persYuk = true; persYukle().then(async L => { if (L.length && !SU.esit) { SU.esit = true; await esitle(true); } if (U.tab === "sivil") ciz(); }); }
    const v = { sayfa: vSayfa, ekip: vEkip, kurum: vKurum, degisen: vDegisen }[SU.alt] || vSayfa;
    setTimeout(onizOlcek, 0);
    return '<section class="panel" style="padding-bottom:6px"><h2>Sivil savunma planı ' + E(d.donem || "") + ' <span style="font-size:13px;color:var(--err);letter-spacing:2px">GİZLİ</span></h2>' + ustBar() + "</section>" + v();
  };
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
    d.komisyon.forEach(x => ek(x.ad)); SERV.forEach(k => d.servis[k].kisi.forEach(x => ek(x.ad))); d.siginak.forEach(x => ek(x.ad)); d.onay.forEach(x => ek(x.ad)); d.protokol.forEach(x => ek(x.mudur));
    return [...M.values()].sort((a, b) => a.localeCompare(b, "tr"));
  }
  function kisiGorevleri(ad) {
    const d = D(), n = NR(ad), R = [];
    d.komisyon.forEach(x => { if (NR(x.ad) === n) R.push("Komisyon – " + x.gorev); });
    SERV.forEach(k => d.servis[k].kisi.forEach(x => { if (NR(x.ad) === n) R.push(d.servis[k].ad + " – " + x.gorev); }));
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
  function plandakiOgr() { const d = D(), P = new Set(); SERV.forEach(k => d.servis[k].kisi.forEach(x => P.add(AN(x.ad)))); d.siginak.forEach(x => P.add(AN(x.ad))); return P; }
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
    SERV.forEach(k => d.servis[k].kisi.forEach((x, n) => { if (persDurum(x.ad, x.gorev) === "ogryok") R.push({ k, n, x }); }));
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
  function planda(ad) { const d = D(), n = NR(ad); let r = null; SERV.concat(["_s"]).forEach(k => (k === "_s" ? d.siginak : d.servis[k].kisi).forEach(x => { if (!r && NR(x.ad) === n && (x.dogum || x.adres)) r = x; })); return r || {}; }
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
    SERV.forEach(k => d.servis[k].kisi.forEach(x => { if (NR(x.ad) === n) kisiYaz(x); }));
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
    Object.keys(ISG_ESLE).forEach(k => {
      const L = (G[ISG_ESLE[k]] && G[ISG_ESLE[k]].kisi || []).filter(x => x.ad);
      const eski = new Set(d.servis[k].kisi.map(x => NR(x.ad))), yeni = new Set(L.map(x => NR(x.ad)));
      const gir = L.filter(x => !eski.has(NR(x.ad))).map(x => x.ad), cik = d.servis[k].kisi.filter(x => !yeni.has(NR(x.ad)) && !/öğrenci/i.test(x.gorev || "")).map(x => x.ad);
      sat.push('<tr><td><label><input type="checkbox" data-svisg="' + k + '"' + (L.length && (gir.length || cik.length) ? " checked" : "") + (L.length ? "" : " disabled") + "> <b>" + E(d.servis[k].ad) + "</b></label><br><small>← İSG " + ISG_AD[ISG_ESLE[k]] + " ekibi (" + L.length + " kişi)</small></td><td>" + (gir.map(E).join(", ") || "–") + "</td><td>" + (cik.map(E).join(", ") || "–") + "</td></tr>");
    });
    const isv = G.isveren && G.isveren.kisi && G.isveren.kisi[0], vk = G.vekil && G.vekil.kisi && G.vekil.kisi[0];
    const ka = d.servis.kontrol.kisi;
    sat.push('<tr><td><label><input type="checkbox" data-svisg="kontrol"> <b>' + E(d.servis.kontrol.ad) + "</b></label><br><small>Servis amiri ← işveren, amir yrd. ← işveren vekili</small></td><td>" + E([isv && isv.ad, vk && vk.ad].filter(Boolean).join(", ") || "–") + "</td><td>" + E(ka.filter(x => basMi(x.gorev) || /yrd/i.test(x.gorev)).map(x => x.ad).join(", ")) + "</td></tr>");
    dlg("İSG acil durum ekiplerinden al", '<p>İSG sekmesindeki ekiplerle sivil savunma servisleri karşılaştırıldı. İşaretli servislerin listesi İSG ekibine göre yeniden kurulur; aynı kişilerin doğum tarihi ve adresi korunur, yeni kişilerinki personel bilgilerinden doldurulur. Servisteki öğrenciler listede kalır. Görev adları: ekip başkanı → <b>Ekip Başı</b>, başkan yardımcısı → <b>Ekip Başı Yrd.</b>, üye → <b>Personel</b>.</p><table class="l"><thead><tr><th>Servis</th><th>Eklenecek</th><th>Çıkarılacak</th></tr></thead><tbody>' + sat.join("") + "</tbody></table>",
      '<button class="btn" data-a="dlgKapat">Vazgeç</button><button class="btn pri" data-sv="isgUygula">Seçilenleri aktar</button>', true);
  }
  async function isgUygula() {
    const sec = [...document.querySelectorAll("[data-svisg]:checked")].map(e => e.dataset.svisg); if (!sec.length) return toast("Servis seçmediniz.");
    const d = D(), G = S.gorev || {}, P = await personelListe(), once = new Map(d.sayfalar.map((p, i) => [p.id, sayfaOzet(p, i)]));
    const pb = ad => { const p = P.find(x => NR(x.ad) === NR(ad)), o = planda(ad), b = p ? persBilgi(p) : {}; return { dogum: o.dogum || b.dogum, adres: o.adres || b.adres }; };
    const gAd = g => /yard/i.test(g || "") ? "Ekip Başı Yrd." : /başkan/i.test(g || "") ? "Ekip Başı" : "Personel";
    sec.forEach(k => {
      const eski = d.servis[k].kisi, bul = ad => eski.find(x => NR(x.ad) === NR(ad)) || {};
      if (k === "kontrol") {
        const isv = G.isveren && G.isveren.kisi && G.isveren.kisi[0], vk = G.vekil && G.vekil.kisi && G.vekil.kisi[0];
        const yap = (x, gor) => { const o = bul(x.ad), b = pb(x.ad); return { ad: x.ad, gorev: gor, dogum: o.dogum || b.dogum || "", adres: o.adres || b.adres || "" }; };
        const dig = eski.filter(x => !basMi(x.gorev) && !/yrd/i.test(x.gorev) && (!isv || NR(x.ad) !== NR(isv.ad)) && (!vk || NR(x.ad) !== NR(vk.ad)));
        d.servis.kontrol.kisi = [isv && yap(isv, "Servis Amiri"), vk && yap(vk, "Amir Yrd.")].filter(Boolean).concat(dig);
        return;
      }
      const L = (G[ISG_ESLE[k]] && G[ISG_ESLE[k]].kisi || []).filter(x => x.ad);
      const sira = x => /yard/i.test(x.gorev || "") ? 1 : /başkan/i.test(x.gorev || "") ? 0 : 2;
      d.servis[k].kisi = L.slice().sort((a, b) => sira(a) - sira(b)).map(x => { const o = bul(x.ad), b = pb(x.ad); return { ad: x.ad, gorev: gAd(x.gorev), unvan: x.unvan || "", dogum: o.dogum || b.dogum || "", adres: o.adres || b.adres || "" }; }).concat(eski.filter(x => /öğrenci/i.test(x.gorev || "") && !L.some(y => NR(y.ad) === NR(x.ad))));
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
    const tam = x => { const p = bul(x.ad); if (!p) return; const b = persBilgi(p); if (!x.dogum && b.dogum) { x.dogum = b.dogum; n++; } if (!x.adres && b.adres) { x.adres = b.adres; n++; } };
    SERV.forEach(k => d.servis[k].kisi.forEach(tam)); d.siginak.forEach(tam);
    if (SU.ogr) SERV.forEach(k => d.servis[k].kisi.forEach(x => { if (ogrMu(x.gorev) && !x.dogum) { const o = SU.ogr.get(AN(x.ad)); if (o && o.dogum) { x.dogum = o.dogum; n++; } } }));
    d.komisyon.forEach(x => { const p = bul(x.ad); if (!p) return; const b = persBilgi(p); if (!x.unvan && b.unvan) { x.unvan = b.unvan; n++; } if (!x.dyy && b.dyy && p.dyeri) { x.dyy = b.dyy; n++; } else if (x.dyy && !dyyAyir(x.dyy).yer && p.dyeri) { x.dyy = p.dyeri + "-" + x.dyy; n++; } });
    /* plandaki bilgileri personel kayıtlarına aktar */
    const Y = new Map();
    const topla = (ad, o) => { const k = AN(ad); if (!k) return; const v = Y.get(k) || {}; Object.keys(o).forEach(a => { if (o[a] && !v[a]) v[a] = o[a]; }); Y.set(k, v); };
    SERV.forEach(k => d.servis[k].kisi.forEach(x => { if (!/öğrenci/i.test(x.gorev || "")) topla(x.ad, { dogum: trIso(x.dogum), adres: x.adres }); }));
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
    if (sessiz) { if (n || m) toast("Sivil savunma: " + msj); return; }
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
    tekYaz: el => { const id = el.dataset.id || SU.sid, o = sec([id])[0]; if (o) yazdir([o], "Sivil_Savunma_Sayfa_" + (o.i + 1), !!el.dataset.h); },
    tumYaz: el => yazdir(D().sayfalar.map((p, i) => ({ p, i })), "Sivil_Savunma_Plani_" + (D().donem || ""), !!el.dataset.h),
    degYaz: el => yazdir(degisenler(), "Sivil_Savunma_Degisen_Sayfalar", !!el.dataset.h),
    sonYaz: el => { dlgKapa(); yazdir(sec(window.__svSon || []), "Sivil_Savunma_Degisen_Sayfalar", !!el.dataset.h); },
    grupYaz: el => { const L = sayfalarda(grupRx(el.dataset.g)); yazdir(L, "Sivil_Savunma_" + el.dataset.g, true); },
    basildi: async () => { if (await onay("Değişen sayfaların hepsi basılmış (plana konmuş) sayılsın mı?")) { hepsiBasildi(); kaydet(); ciz(); } },
    gYaz: el => pdfVer("Sivil_Savunma_Gorevlileri", gorevliBelge(), false, SCSS, !!el.dataset.h),
    excel: excelVer, htmlVer, gdYaz, gdXls,
    gdF: el => { SU.gf = el.dataset.f; panelYenile(); },
    gdAc: el => { SU.gac = SU.gac === el.dataset.k ? "" : el.dataset.k; panelYenile(); },
    satEkle: el => { const L = listeAl(el.dataset.g); L.push(el.dataset.g === "protokol" ? { kurum: "", mudur: "", tel: "" } : el.dataset.g === "onay" ? { makam: "", ad: "", unvan: "", tarih: "" } : el.dataset.g === "komisyon" ? { gorev: "Üye", ad: "", unvan: "", dyy: "" } : { ad: "", gorev: "Personel", dogum: "", adres: "" }); kaydet(); ciz(); },
    satSil: async el => { const L = listeAl(el.dataset.g), x = L[+el.dataset.n]; if (!x || !await onay((x.ad || x.mudur || "Bu satır") + " listeden çıkarılsın mı?", true)) return; L.splice(+el.dataset.n, 1); kaydet(); ciz(); },
    kisiDeg: kisiDegAc, kisiDegUygula, ogrYenile: ogrYenileAc, ogrYenileUygula,
    adaySec: el => { const y = document.getElementById("svYeni"); if (y) { y.value = el.dataset.ad; yeniDoldur(); } }, isgAl: isgAlAc, isgUygula, persAl: () => esitle(false), kurumDoldur,
    jsonVer: async () => { const j = JSON.stringify({ app: "scu-sivil-plan", v: 1, at: new Date().toISOString(), veri: D() }); if (await dosyaKaydet("Sivil_Savunma_Plani_" + (D().donem || "") + ".json", j, "application/json")) toast("Plan dosyası kaydedildi (GİZLİ – paylaşmayın)."); },
    jsonAl: () => { let i = document.getElementById("svDosya"); if (!i) { i = document.createElement("input"); i.type = "file"; i.id = "svDosya"; i.accept = ".json,application/json"; i.hidden = true; document.body.appendChild(i); i.addEventListener("change", async () => { const f = i.files[0]; i.value = ""; if (!f) return; try { const j = JSON.parse(await f.text()); if (S.sivil && !await onay("Mevcut plan bu dosyadakiyle değiştirilsin mi?", true)) return; planAl(j); } catch (e) { toast("Dosya okunamadı."); } }); } i.click(); }
  };
  if (!window.__svOlay) {
    window.__svOlay = true;
    document.addEventListener("click", e => { const el = e.target.closest("[data-sv]"); if (el && H[el.dataset.sv] && !el.disabled) { e.preventDefault(); H[el.dataset.sv](el); } });
    document.addEventListener("change", () => { if (document.querySelector(".svyanA")) setTimeout(panelYenile, 350); });
    document.addEventListener("change", e => { const el = e.target; if (el.dataset && el.dataset.svf && S.sivil) { const ea = eskiDeger(el.dataset.svf); yolYaz(el.dataset.svf, el.value.trim()); adTamamla(el.dataset.svf, ea); const ust = document.querySelector(".svt"); if (ust) ust.outerHTML = ustBar(); } });
    document.addEventListener("input", e => { const el = e.target; if (el.id === "gdAra") { SU.ga = el.value; clearTimeout(SU.t2); SU.t2 = setTimeout(panelYenile, 200); return; } if (el.id === "svAra") { SU.ara = el.value; clearTimeout(SU.t); SU.t = setTimeout(() => { const a = document.activeElement === el; ciz(); const y = document.getElementById("svAra"); if (a && y) { y.focus(); y.setSelectionRange(y.value.length, y.value.length); } }, 250); } });
  }
  window.__sivil = { html: htmlOlustur, yukle: planYukle, al: planAl, degisenler: () => S.sivil ? degisenler().length : 0 };
  if (U.tab === "sivil" || U.tab === "gorev" || U.tab === "kurul") ciz();
})();
