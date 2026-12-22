/* sopimusnakyma.js
 * Jaettu käyttäjävalikko sopimuskohtaiselle tarkastelulle (JOLA, ASTY, LUKA).
 * Käyttö sivulla:
 *   <script src="sopimusnakyma.js"></script>
 *   <div id="sopn"></div>
 *   luoSopimusnakyma({ juuri: 'sopn', data: SUORIUTUMINEN.sopimus_jola, varit: VARIT, ... });
 * Data tulee suoriutuminen_data.js:stä (generate_suoriutuminen.py).
 */
function luoSopimusnakyma(cfg) {
    const juuri = document.getElementById(cfg.juuri);
    const SD = cfg.data;
    if (!juuri) return;
    if (!SD) {                                         // ei dataa (vanha data-tiedosto) → osio piiloon
        juuri.style.display = 'none';
        if (juuri.previousElementSibling && juuri.previousElementSibling.classList.contains('osio-otsikko')) juuri.previousElementSibling.style.display = 'none';
        return;
    }
    const ID = cfg.juuri + '-';
    const el = n => document.getElementById(ID + n);

    // ── Tyylit (kerran per sivu) ─────────────────────────────
    if (!document.getElementById('sopn-css')) {
        const st = document.createElement('style');
        st.id = 'sopn-css';
        st.textContent = `
        .sopn-ohjaimet { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px 20px; margin-bottom: 16px; }
        .sopn-ryhma-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.7px; color: var(--muted); margin-bottom: 6px; }
        .sopn-seg { display: inline-flex; flex-wrap: wrap; gap: 4px; }
        .sopn-seg button, .sopn-chip, .sopn-btn { font-family: inherit; font-size: 12px; font-weight: 500; padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: #fff; color: var(--text); cursor: pointer; }
        .sopn-seg button:hover, .sopn-chip:hover, .sopn-btn:hover { background: var(--hsl-light); }
        .sopn-seg button.on, .sopn-chip.on { background: var(--hsl-blue); border-color: var(--hsl-blue); color: #fff; }
        .sopn-chip { display: inline-flex; align-items: center; gap: 6px; }
        .sopn-chip .hero-dot { width: 8px; height: 8px; }
        .sopn-chip.on .hero-dot { box-shadow: 0 0 0 1.5px #fff; }
        .sopn-ohjaimet select, .sopn-ohjaimet input[type=text] { font-family: inherit; font-size: 12px; padding: 5px 8px; border-radius: 6px; border: 1px solid var(--border); background: #fff; color: var(--text); }
        .sopn-ohjaimet input[type=text] { width: 100%; max-width: 220px; }
        .sopn-ohjaimet label.sopn-valinta { display: flex; gap: 6px; align-items: center; font-size: 12px; cursor: pointer; }
        .sopn-rivi { display: flex; flex-wrap: nowrap; gap: 6px; align-items: center; }
        .sopn-yhteenveto { display: flex; flex-wrap: wrap; gap: 24px; font-size: 12px; color: var(--muted); margin: 4px 0 12px; padding: 10px 14px; background: var(--hsl-light); border-radius: 8px; }
        .sopn-yhteenveto b { color: var(--text); font-family: 'DM Mono', monospace; font-size: 13px; }
        .sopn-taulu-wrap { overflow: auto; max-height: 640px; border: 1px solid var(--border); border-radius: 8px; }
        table.sopn { border-collapse: separate; border-spacing: 0; font-size: 12px; min-width: 100%; }
        table.sopn th, table.sopn td { padding: 4px 6px; border-bottom: 1px solid #e6eef6; border-right: 1px solid #eef3f8; text-align: center; white-space: nowrap; font-family: 'DM Mono', monospace; }
        table.sopn thead th { position: sticky; top: 0; background: var(--hsl-dark); color: #fff; font-family: 'Figtree', sans-serif; font-weight: 600; z-index: 2; }
        table.sopn th.nimi, table.sopn td.nimi { position: sticky; left: 0; z-index: 1; text-align: left; background: #fff; min-width: 190px; max-width: 230px; font-family: 'Figtree', sans-serif; border-right: 2px solid var(--border); cursor: pointer; }
        table.sopn thead th.nimi { z-index: 3; background: var(--hsl-dark); }
        table.sopn td.nimi small { display: block; color: var(--muted); font-size: 11px; }
        table.sopn tr.valittu td.nimi { background: #dff0fc; box-shadow: inset 4px 0 0 var(--hsl-blue); }
        table.sopn td.jakso { font-weight: 600; background: #f7fafd; border-right: 2px solid var(--border); }
        table.sopn thead th.jakso { background: var(--hsl-blue); }
        table.sopn td.tyhja { color: #b6c6d6; }
        table.sopn tfoot td { position: sticky; bottom: 0; background: #eef5fb; font-weight: 700; border-top: 2px solid var(--border); }
        table.sopn tfoot td.nimi { z-index: 2; background: #eef5fb; cursor: default; }
        .sopn-kuvaaja { margin-top: 20px; }
        .sopn-kuvaaja canvas { max-height: 340px; }
        .sopn-tyhja { padding: 28px; text-align: center; color: var(--muted); font-size: 13px; }`;
        document.head.appendChild(st);
    }

    // ── Data ─────────────────────────────────────────────────
    const JAKSOT = SD.jaksot;
    const OPER = SD.operaattorit, PAA = SD.paaoperaattorit, SOP = SD.sopimukset, R = SD.rivit;
    const N = R.p.length, NP = JAKSOT.length;
    const MIT = cfg.mittarit;
    const VARIT = cfg.varit || {};
    const KAUSI = cfg.jakso === 'kausi';
    const TAYSI_VUOSI = KAUSI ? 2 : 12;
    const MUUT = 'Muut', MUUT_VARI = '#94a3b8';
    const SARJAVARIT = ['#0071bc', '#e11d48', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#be185d', '#65a30d'];
    const KK_NIMET = ['tammi','helmi','maalis','huhti','touko','kesä','heinä','elo','syys','loka','marras','joulu'];
    const vuosi = i => parseInt(JAKSOT[i].slice(0, 4), 10);
    const osa = i => parseInt(JAKSOT[i].slice(5), 10);
    const lyhyt = i => KAUSI ? `${osa(i) === 1 ? 'kev' : 'syys'} ${String(vuosi(i)).slice(2)}` : `${osa(i)}/${String(vuosi(i)).slice(2)}`;
    const valinta = i => KAUSI ? `${osa(i) === 1 ? 'kev' : 'syys'} ${vuosi(i)}` : `${osa(i)}/${vuosi(i)}`;
    const pitka = i => KAUSI ? `${osa(i) === 1 ? 'kevät' : 'syksy'} ${vuosi(i)}` : `${KK_NIMET[osa(i) - 1]}kuu ${vuosi(i)}`;
    const opRyhma = oi => oi < PAA ? OPER[oi] : MUUT;
    const opVari = n => n === MUUT ? MUUT_VARI : (VARIT[n] || MUUT_VARI);
    const range = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };

    // Puuttuva paino → keskipaino (painot on täydennetty jo generointivaiheessa; tämä on varalla)
    const posW = R.w.filter(w => w > 0);
    const KESKIPAINO = posW.length ? posW.reduce((x, y) => x + y, 0) / posW.length : 1;
    const paino = r => R.w[r] > 0 ? R.w[r] : KESKIPAINO;
    const nykyiset = new Set();
    for (let r = 0; r < N; r++) if (R.p[r] === NP - 1) nykyiset.add(R.s[r]);

    // ── Tila ─────────────────────────────────────────────────
    const S = {
        a: Math.max(0, NP - (cfg.oletusJaksoja || 12)), b: NP - 1,
        tark: 'per', mittari: cfg.oletusMittari || MIT[0].id, nayto: 'arvo',
        oper: new Set([...OPER.slice(0, PAA), MUUT]),
        vainNykyiset: true, lajittelu: 'nro', haku: '', valitut: new Set(),
    };
    let chart = null;
    const mIdx = () => MIT.findIndex(m => m.id === S.mittari);
    const mit = () => MIT[mIdx()];
    const tarkNimi = { per: KAUSI ? 'Kausi' : 'Kuukausi', vuosi: 'Vuosi', jakso: 'Koko jakso' };
    const periodiAvain = i => S.tark === 'per' ? i : (S.tark === 'vuosi' ? vuosi(i) : 0);

    // ── Kasaus ───────────────────────────────────────────────
    const uusiAcc = () => ({ sv: MIT.map(() => 0), sw: MIT.map(() => 0), w: 0, n: 0 });
    function lisaa(acc, r) {
        const w = paino(r);
        MIT.forEach((m, k) => {
            const v = R.v[m.id][r];
            if (v !== null && v !== undefined) { acc.sv[k] += v * w; acc.sw[k] += w; }
        });
        acc.w += R.w[r] > 0 ? R.w[r] : 0; acc.n++;
    }
    const arvoAcc = (acc, k) => acc && acc.sw[k] > 0 ? acc.sv[k] / acc.sw[k] * MIT[k].kerroin : null;

    function suodata() {                                  // sopimus- ja operaattorirajaukset sekä aikaväli
        const q = S.haku.trim().toLowerCase();
        const out = [];
        for (let r = 0; r < N; r++) {
            if (R.p[r] < S.a || R.p[r] > S.b) continue;
            if (!S.oper.has(opRyhma(R.o[r]))) continue;
            if (S.vainNykyiset && !nykyiset.has(R.s[r])) continue;
            if (q) {
                const sp = SOP[R.s[r]];
                if (!(sp.id.toLowerCase().includes(q) || OPER[R.o[r]].toLowerCase().includes(q) || ('k' + sp.nro).includes(q))) continue;
            }
            out.push(r);
        }
        return out;
    }
    function koosta(rivit, ryhmaFn) {
        const m = new Map();
        for (const r of rivit) {
            const g = ryhmaFn(r);
            if (!m.has(g)) m.set(g, { per: new Map(), yht: uusiAcc() });
            const e = m.get(g), pk = periodiAvain(R.p[r]);
            if (!e.per.has(pk)) e.per.set(pk, uusiAcc());
            lisaa(e.per.get(pk), r); lisaa(e.yht, r);
        }
        return m;
    }
    function sarakkeet() {
        if (S.tark === 'jakso') return [{ avain: 0, label: 'Jakso', pitka: `${pitka(S.a)} – ${pitka(S.b)}` }];
        if (S.tark === 'per') return range(S.a, S.b).map(i => ({ avain: i, label: lyhyt(i), pitka: pitka(i) }));
        const v = new Map();
        for (let i = S.a; i <= S.b; i++) { const y = vuosi(i); v.set(y, (v.get(y) || 0) + 1); }
        return [...v.entries()].map(([y, n]) => ({ avain: y, label: String(y) + (n < TAYSI_VUOSI ? '*' : ''),
            pitka: n < TAYSI_VUOSI ? `${y}: vain ${n}/${TAYSI_VUOSI} ${KAUSI ? 'kautta' : 'kuukautta'} valitulla aikavälillä` : String(y) }));
    }

    // ── Värit ────────────────────────────────────────────────
    function interp(stops, x) {
        if (x <= stops[0][0]) return stops[0][1];
        for (let i = 1; i < stops.length; i++) {
            if (x <= stops[i][0]) {
                const t = (x - stops[i-1][0]) / (stops[i][0] - stops[i-1][0]);
                return stops[i-1][1].map((c, k) => Math.round(c + (stops[i][1][k] - c) * t));
            }
        }
        return stops[stops.length - 1][1];
    }
    function vari(v, hsl) {                               // v: näytettävä arvo; hsl: vertailuarvo (ero-tilassa)
        if (v === null) return '';
        const m = mit();
        if (S.nayto === 'ero') {
            if (hsl === null) return '';
            const hyva = (m.parempi === 'pieni' ? -1 : 1) * (v - hsl);
            const t = Math.max(-1, Math.min(1, hyva / m.eroSkaala));
            const c = t >= 0 ? interp([[0, [240,247,243]], [1, [150,215,175]]], t) : interp([[0, [250,243,240]], [1, [240,150,150]]], -t);
            return `background:rgb(${c.join(',')})`;
        }
        return `background:rgb(${interp(m.asteikko, v).join(',')})`;
    }
    const fmtArvo = (v, m) => v === null ? '–' : v.toFixed(m.desim).replace('.', ',');
    const fmtEro = (d, m) => d === null ? '–' : (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(m.desim).replace('.', ',');

    // Solun sisältö. hsl = koko HSL:n arvo samalle sarakkeelle (ero-tilaa varten)
    function solu(acc, hslAcc, tipEtu, luokka) {
        const k = mIdx(), m = MIT[k];
        const v = arvoAcc(acc, k);
        if (v === null) return `<td class="${luokka || ''} tyhja">–</td>`;
        const h = arvoAcc(hslAcc, k);
        const tip = tipEtu + MIT.map((mm, kk) => { const x = arvoAcc(acc, kk); return x === null ? '' : `${mm.nimi}: ${fmtArvo(x, mm)}${mm.yksikko}`; })
            .filter(Boolean).join(' · ') + (acc.w ? ` · ${cfg.painoNimi}: ${Math.round(acc.w).toLocaleString('fi-FI')}` : '')
            + (h !== null ? ` · koko HSL: ${fmtArvo(h, m)}${m.yksikko}` : '');
        const teksti = S.nayto === 'ero' ? (h === null ? '–' : fmtEro(v - h, m)) : fmtArvo(v, m);
        return `<td class="${luokka || ''}" style="${vari(v, h)}" title="${tip}">${teksti}</td>`;
    }

    // ── Piirto ───────────────────────────────────────────────
    function piirra() {
        const rivit = suodata();
        const sar = sarakkeet();
        const per = koosta(rivit, r => R.s[r]);
        // Koko HSL (kaikki sopimukset, ei operaattori-/hakurajauksia) samalle aikavälille
        const kaikki = [];
        for (let r = 0; r < N; r++) if (R.p[r] >= S.a && R.p[r] <= S.b) kaikki.push(r);
        const hslKoko = koosta(kaikki, () => 0).get(0);
        const k = mIdx(), m = MIT[k];
        const yhteensa = koosta(rivit, () => 0).get(0);

        // Yhteenveto
        const yh = el('yhteenveto');
        const vyht = yhteensa ? arvoAcc(yhteensa.yht, k) : null, vhsl = hslKoko ? arvoAcc(hslKoko.yht, k) : null;
        yh.innerHTML = per.size
            ? `<span>Sopimuksia: <b>${per.size}</b></span>
               <span>${m.nimi}, näkyvät sopimukset (painotus: ${cfg.painoNimi}): <b>${fmtArvo(vyht, m)}${m.yksikko}</b></span>
               <span>Koko HSL samalla aikavälillä: <b>${fmtArvo(vhsl, m)}${m.yksikko}</b></span>`
            : '<span>Ei dataa valituilla rajauksilla.</span>';
        el('alateksti').textContent = `${pitka(S.a)} – ${pitka(S.b)} · ${m.nimi} · tiedot ${pitka(NP - 1)} asti`;

        // Järjestys
        const idxs = [...per.keys()];
        const koko = i => arvoAcc(per.get(i).yht, k);
        const huonous = i => { const v = koko(i); return v === null ? null : (m.parempi === 'pieni' ? v : -v); };
        const vertaa = (f, suunta) => (x, y) => { const a = f(x), b = f(y); if (a === null && b === null) return 0; if (a === null) return 1; if (b === null) return -1; return suunta * (a - b); };
        if (S.lajittelu === 'nro') idxs.sort((x, y) => SOP[x].nro - SOP[y].nro || SOP[x].id.localeCompare(SOP[y].id));
        else if (S.lajittelu === 'oper') idxs.sort((x, y) => OPER[SOP[x].op].localeCompare(OPER[SOP[y].op], 'fi') || SOP[x].nro - SOP[y].nro);
        else if (S.lajittelu === 'heikoin') idxs.sort(vertaa(huonous, -1));
        else if (S.lajittelu === 'paras') idxs.sort(vertaa(huonous, 1));
        else idxs.sort((x, y) => per.get(y).yht.w - per.get(x).yht.w);

        // Taulukko
        const t = el('taulu');
        if (!idxs.length) t.innerHTML = '<tbody><tr><td class="sopn-tyhja">Ei sopimuksia valituilla rajauksilla.</td></tr></tbody>';
        else {
            let h = '<thead><tr><th class="nimi">Sopimus</th><th class="jakso">Jakso yht.</th>';
            sar.forEach(c => { h += `<th title="${c.pitka}">${c.label}</th>`; });
            h += '</tr></thead><tbody>';
            const hslPer = hslKoko ? hslKoko.per : new Map();
            idxs.forEach(si => {
                const e = per.get(si), sp = SOP[si];
                const v = opVari(opRyhma(sp.op));
                h += `<tr data-s="${si}" class="${S.valitut.has(si) ? 'valittu' : ''}"><td class="nimi" title="Klikkaa valitaksesi sopimuksen kuvaajaan">
                    <span class="hero-dot" style="display:inline-block;background:${v};margin-right:6px"></span><strong>${sp.id}</strong><small>${OPER[sp.op]}</small></td>`;
                h += solu(e.yht, hslKoko ? hslKoko.yht : null, 'Jakso yhteensä: ', 'jakso');
                sar.forEach(c => { h += solu(e.per.get(c.avain), hslPer.get(c.avain), c.pitka + ': '); });
                h += '</tr>';
            });
            h += '</tbody><tfoot><tr><td class="nimi">Yhteensä (näkyvät sopimukset)</td>';
            h += solu(yhteensa ? yhteensa.yht : null, hslKoko ? hslKoko.yht : null, 'Jakso yhteensä: ', 'jakso');
            sar.forEach(c => { h += solu(yhteensa ? yhteensa.per.get(c.avain) : null, hslPer.get(c.avain), c.pitka + ': '); });
            h += '</tr></tfoot>';
            t.innerHTML = h;
            t.querySelectorAll('tbody tr').forEach(tr => tr.querySelector('td.nimi').addEventListener('click', () => {
                const si = +tr.dataset.s;
                S.valitut.has(si) ? S.valitut.delete(si) : S.valitut.add(si);
                piirra();
            }));
        }
        const ohje = [];
        ohje.push(S.nayto === 'ero'
            ? `Solun luku = ero koko HSL:n painotettuun keskiarvoon samalla jaksolla (vihreä = parempi kuin HSL, punainen = heikompi).`
            : `Väri kuvaa tasoa (vihreä = hyvä, punainen = heikko). ${m.parempi === 'pieni' ? 'Pienempi arvo on parempi.' : 'Suurempi arvo on parempi.'}`);
        ohje.push('Klikkaa sopimusta nimen kohdalta lisätäksesi sen kuvaajaan.');
        el('taulu-ohje').textContent = ohje.join(' ');

        piirraKuvaaja(rivit, sar, per, hslKoko);
    }

    function piirraKuvaaja(rivit, sar, per, hslKoko) {
        const k = mIdx(), m = MIT[k];
        const valitut = [...S.valitut].filter(si => per.has(si));
        const labels = sar.map(c => c.label);
        const ds = [];
        const hslPer = hslKoko ? hslKoko.per : new Map();
        const sarja = (nimi, vari, e, paksu) => {
            const data = sar.map(c => {
                const v = arvoAcc(e.per.get(c.avain), k);
                if (v === null) return null;
                if (S.nayto === 'ero') { const h = arvoAcc(hslPer.get(c.avain), k); return h === null ? null : v - h; }
                return v;
            });
            ds.push({ label: nimi, data, borderColor: vari, backgroundColor: vari, borderWidth: paksu ? 2.6 : 2, pointRadius: sar.length > 40 ? 0 : 3, tension: 0.2, spanGaps: false });
        };
        let otsikko, ohje;
        if (valitut.length) {
            otsikko = 'Valitut sopimukset';
            ohje = valitut.length > 8 ? 'Kuvaajassa näytetään enintään 8 ensimmäistä valittua sopimusta.' : 'Valitse lisää sopimuksia klikkaamalla taulukon rivejä.';
            valitut.slice(0, 8).forEach((si, i) => sarja(SOP[si].id, SARJAVARIT[i % SARJAVARIT.length], per.get(si), true));
        } else {
            otsikko = 'Operaattorit (näkyvien sopimusten painotettu kehitys)';
            ohje = 'Valitse sopimuksia taulukosta nähdäksesi ne tässä erikseen.';
            const op = koosta(rivit, r => opRyhma(R.o[r]));
            [...OPER.slice(0, PAA), MUUT].filter(n => op.has(n)).forEach(n => sarja(n, opVari(n), op.get(n), true));
        }
        if (S.nayto === 'arvo' && hslKoko) {                 // viiteviiva: koko HSL
            sarja('Koko HSL', '#64748b', hslKoko, false);
            ds[ds.length - 1].borderDash = [6, 4]; ds[ds.length - 1].borderWidth = 1.6;
        }
        el('kuvaaja-otsikko').textContent = otsikko + (S.nayto === 'ero' ? ' – ero koko HSL:ään' : '');
        el('kuvaaja-ohje').textContent = ohje + (S.tark === 'jakso' ? ' (Koko jakso -tarkkuudella kuvaajassa on vain yksi piste – valitse ' + (KAUSI ? 'Kausi' : 'Kuukausi') + ' tai Vuosi.)' : '');
        if (chart) chart.destroy();
        const ero = S.nayto === 'ero';
        chart = new Chart(el('chart'), {
            type: 'line',
            data: { labels, datasets: ds },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10, boxWidth: 16 } },
                    tooltip: { callbacks: { label: c => c.parsed.y === null ? null : `${c.dataset.label}: ${ero ? fmtEro(c.parsed.y, m) : fmtArvo(c.parsed.y, m)}${m.yksikko}` } }
                },
                scales: {
                    x: { ticks: { color: '#6b8caa', font: { size: 10 }, maxRotation: 60, autoSkip: true }, grid: { display: false } },
                    y: { ...(!ero && m.ymin !== undefined ? { min: m.ymin } : {}),
                         ticks: { color: '#6b8caa', font: { size: 11 }, callback: v => (ero && v > 0 ? '+' : '') + v.toFixed(m.desim > 1 ? 2 : m.desim === 0 ? 0 : 1).replace('.', ',') + m.yksikko },
                         grid: { color: c => ero && c.tick.value === 0 ? 'rgba(30,58,95,0.55)' : 'rgba(0,113,188,0.08)' },
                         title: { display: true, text: m.parempi === 'pieni' ? 'pienempi = parempi' : 'suurempi = parempi', color: '#6b8caa', font: { size: 10 } } }
                }
            }
        });
    }

    // ── Rakenne ──────────────────────────────────────────────
    juuri.innerHTML = `
    <div class="kortti" style="margin-bottom:24px;">
        <div class="kortti-otsikko">${cfg.otsikko}</div>
        <div class="kortti-alateksti" id="${ID}alateksti"></div>
        <div class="sopn-ohjaimet">
            <div>
                <div class="sopn-ryhma-label">Aikaväli</div>
                <div class="sopn-rivi"><select id="${ID}alku"></select> – <select id="${ID}loppu"></select></div>
                <div class="sopn-seg" id="${ID}pikavalinnat" style="margin-top:6px;"></div>
            </div>
            <div>
                <div class="sopn-ryhma-label">Tarkkuus</div>
                <div class="sopn-seg" id="${ID}tarkkuus">
                    <button data-v="per">${tarkNimi.per}</button><button data-v="vuosi">Vuosi</button><button data-v="jakso">Koko jakso</button>
                </div>
            </div>
            ${MIT.length > 1 ? `<div><div class="sopn-ryhma-label">Mittari</div><div class="sopn-seg" id="${ID}mittari">${MIT.map(x => `<button data-v="${x.id}" title="${x.kuvaus || ''}">${x.nimi}</button>`).join('')}</div></div>` : ''}
            <div>
                <div class="sopn-ryhma-label">Näyttö</div>
                <div class="sopn-seg" id="${ID}nayto">
                    <button data-v="arvo">Arvo</button><button data-v="ero">Ero koko HSL:ään</button>
                </div>
            </div>
            <div>
                <div class="sopn-ryhma-label">Operaattori</div>
                <div class="sopn-seg" id="${ID}oper"></div>
            </div>
            <div>
                <div class="sopn-ryhma-label">Sopimukset</div>
                <label class="sopn-valinta"><input type="checkbox" id="${ID}nykyiset" checked> Vain nykyiset sopimukset</label>
                <div style="font-size:11px;color:var(--muted);margin-top:4px;">Poista valinta nähdäksesi myös päättyneet sopimukset.</div>
            </div>
            <div>
                <div class="sopn-ryhma-label">Lajittelu</div>
                <select id="${ID}lajittelu">
                    <option value="nro">Sopimusnumero</option>
                    <option value="oper">Operaattori</option>
                    <option value="heikoin">Heikoin ensin (jakso)</option>
                    <option value="paras">Paras ensin (jakso)</option>
                    <option value="paino">Suurin ${cfg.painoNimi} ensin</option>
                </select>
            </div>
            <div>
                <div class="sopn-ryhma-label">Haku</div>
                <input type="text" id="${ID}haku" placeholder="esim. K193 tai Nobina">
            </div>
            <div>
                <div class="sopn-ryhma-label">Toiminnot</div>
                <div class="sopn-seg">
                    <button class="sopn-btn" id="${ID}tyhjenna">Tyhjennä valinnat</button>
                    <button class="sopn-btn" id="${ID}csv">Lataa CSV</button>
                </div>
            </div>
        </div>
        <div class="sopn-yhteenveto" id="${ID}yhteenveto"></div>
        <div class="sopn-taulu-wrap"><table class="sopn" id="${ID}taulu"></table></div>
        <div class="kortti-alateksti" style="margin-top:8px;" id="${ID}taulu-ohje"></div>
        <div class="sopn-kuvaaja">
            <div class="kortti-otsikko" id="${ID}kuvaaja-otsikko"></div>
            <div class="kortti-alateksti" id="${ID}kuvaaja-ohje"></div>
            <canvas id="${ID}chart"></canvas>
        </div>
        <div class="info-teksti">${cfg.info}</div>
    </div>`;

    // ── Ohjaimet ─────────────────────────────────────────────
    function asetaSeg(id, avain) {
        const e = el(id); if (!e) return;
        const paivita = () => e.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S[avain]));
        e.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { S[avain] = b.dataset.v; paivita(); piirra(); }));
        paivita();
    }
    asetaSeg('tarkkuus', 'tark'); asetaSeg('mittari', 'mittari'); asetaSeg('nayto', 'nayto');

    const selA = el('alku'), selB = el('loppu');
    JAKSOT.forEach((_, i) => { const o = `<option value="${i}">${valinta(i)}</option>`; selA.insertAdjacentHTML('beforeend', o); selB.insertAdjacentHTML('beforeend', o); });
    const paivitaAika = () => {
        selA.value = S.a; selB.value = S.b;
        el('pikavalinnat').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.a === S.a && +b.dataset.b === S.b));
    };
    selA.addEventListener('change', () => { S.a = +selA.value; if (S.a > S.b) S.b = S.a; paivitaAika(); piirra(); });
    selB.addEventListener('change', () => { S.b = +selB.value; if (S.b < S.a) S.a = S.b; paivitaAika(); piirra(); });
    const pika = el('pikavalinnat');
    const lisaaPika = (teksti, a, b) => { const bt = document.createElement('button'); bt.textContent = teksti; bt.dataset.a = a; bt.dataset.b = b;
        bt.addEventListener('click', () => { S.a = a; S.b = b; paivitaAika(); piirra(); }); pika.appendChild(bt); };
    lisaaPika('Kaikki', 0, NP - 1);
    (cfg.pikavalinnat || [cfg.oletusJaksoja || 12]).forEach(n => lisaaPika(`Viim. ${n} ${KAUSI ? 'kautta' : 'kk'}`, Math.max(0, NP - n), NP - 1));
    [...new Set(JAKSOT.map((_, i) => vuosi(i)))].forEach(y => {
        const idx = JAKSOT.map((_, i) => i).filter(i => vuosi(i) === y);
        lisaaPika(String(y), idx[0], idx[idx.length - 1]);
    });
    paivitaAika();

    const opEl = el('oper');
    [...OPER.slice(0, PAA), MUUT].forEach(n => {
        const b = document.createElement('button');
        b.className = 'sopn-chip on';
        b.innerHTML = `<span class="hero-dot" style="background:${opVari(n)}"></span>${n}`;
        b.title = n === MUUT ? OPER.slice(PAA).join(', ') : n;
        b.addEventListener('click', () => { S.oper.has(n) ? S.oper.delete(n) : S.oper.add(n); b.classList.toggle('on', S.oper.has(n)); piirra(); });
        opEl.appendChild(b);
    });
    el('nykyiset').addEventListener('change', e => { S.vainNykyiset = e.target.checked; piirra(); });
    el('lajittelu').addEventListener('change', e => { S.lajittelu = e.target.value; piirra(); });
    el('haku').addEventListener('input', e => { S.haku = e.target.value; piirra(); });
    el('tyhjenna').addEventListener('click', () => { S.valitut.clear(); piirra(); });

    // CSV: pitkä muoto, nykyiset rajaukset ja tarkkuus; ; erotin ja desimaalipilkku (Excel)
    el('csv').addEventListener('click', () => {
        const rivit = suodata();
        const sar = new Map(sarakkeet().map(c => [c.avain, c]));
        const per = koosta(rivit, r => R.s[r]);
        const d = (v, n) => v === null ? '' : v.toFixed(n).replace('.', ',');
        const out = [['sopimus_id', 'sopimusnro', 'operaattori', 'jakso', ...MIT.map(x => x.csv || x.id), cfg.painoNimi].join(';')];
        [...per.keys()].sort((x, y) => SOP[x].nro - SOP[y].nro).forEach(si => {
            [...per.get(si).per.entries()].sort((x, y) => x[0] - y[0]).forEach(([pk, e]) => {
                out.push([SOP[si].id, SOP[si].nro, OPER[SOP[si].op], S.tark === 'vuosi' ? String(pk) : sar.get(pk).pitka, ...MIT.map((x, kk) => d(arvoAcc(e, kk), x.desim + 1)), Math.round(e.w)].join(';'));
            });
        });
        const blob = new Blob(['\ufeff' + out.join('\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `${cfg.tiedosto || 'sopimukset'}_${JAKSOT[S.a]}_${JAKSOT[S.b]}.csv`; a.click(); URL.revokeObjectURL(a.href);
    });

    piirra();
}
