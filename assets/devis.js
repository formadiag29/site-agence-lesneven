// Formulaire de devis de sas-liberge.fr : description du bien et du projet.
// formBien(form, { codes }) remplit les zones [data-zone=bien|projet|details] du formulaire. Une question masquée n'est ni exigée ni envoyée.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BIENS = [['appartement', 'Appartement', ''], ['maison', 'Maison', ''], ['local_commercial', 'Local commercial ou professionnel', 'Commerce, bureaux, entrepôt…'],
    ['batiment', 'Immeuble entier', 'Un seul propriétaire, plusieurs logements ou locaux'], ['copropriete', 'Copropriété', 'DTG, PPPT, DPE collectif, parties communes'], ['dependance', 'Autre bien', 'Garage, hangar, bâtiment agricole, terrain…']];
  const PROJETS = [['vente', 'Vendre', ''], ['location', 'Louer', ''], ['travaux', 'Faire des travaux', 'Repérages amiante et plomb'], ['demolition', 'Démolir', 'Repérage avant démolition'], ['precis', 'Un diagnostic précis', 'Je sais ce qu\'il me faut']];
  const MISSIONS = [['DTG', 'Diagnostic technique global (DTG)'], ['PPPT', 'Projet de plan pluriannuel de travaux (PPPT)'], ['DPE_COLLECTIF', 'DPE collectif'], ['AUDIT', 'Audit énergétique'], ['AMIANTE_PC', 'Amiante des parties communes (DTA)'], ['PLOMB_PC', 'Plomb des parties communes (CREP)']];
  const SOUHAITS = [['DPE', 'DPE'], ['AUDIT', 'Audit énergétique'], ['AMIANTE', 'Amiante'], ['PLOMB', 'Plomb (CREP)'], ['ELEC', 'Électricité'], ['GAZ', 'Gaz'], ['MERULE', 'État parasitaire (mérule, insectes du bois)'], ['CARREZ', 'Surface loi Carrez'], ['BOUTIN', 'Surface habitable (loi Boutin)'], ['ERP', 'État des risques (ERP)'],
    ['DPE_COLLECTIF', 'DPE collectif'], ['AMIANTE_PC', 'Amiante des parties communes (DTA)'], ['PLOMB_PC', 'Plomb des parties communes'], ['AMIANTE_TRAVAUX', 'Amiante avant travaux'], ['PLOMB_TRAVAUX', 'Plomb avant travaux'], ['AMIANTE_DEMOL', 'Amiante avant démolition']];
  const DEPS = ['Garage', 'Cave', 'Grenier', 'Atelier ou remise', 'Abri de jardin', 'Autre'];
  const opts = l => l.map(x => Array.isArray(x) ? `<option value="${x[0]}">${x[1]}</option>` : `<option>${x}</option>`).join('');
  const tuiles = (nom, l) => `<div class="bf-t">${l.map(([v, t, s]) => `<label><input type="radio" name="${nom}" value="${v}" required><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
  const coches = (attr, l) => `<div class="bf-c">${l.map(([v, t]) => `<label><input type="checkbox" ${attr} value="${v}"> <span>${t}</span></label>`).join('')}</div>`;

  if (!document.getElementById('bf-css')) { const st = document.createElement('style'); st.id = 'bf-css';
    st.textContent = `.bf-q{font-weight:700;font-size:15px;margin:0 0 8px}.bf-t{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bf-t label{position:relative;display:block}.bf-t label:last-child:nth-child(odd){grid-column:1/-1}.bf-t input{position:absolute;opacity:0;width:1px;height:1px}
      .bf-t span{display:flex;flex-direction:column;justify-content:center;min-height:58px;height:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;cursor:pointer;line-height:1.3}.bf-t small{color:var(--gris);font-size:12px;margin-top:2px}
      .bf-t input:checked+span{border-color:var(--accent);background:#eef6e2;box-shadow:inset 0 0 0 1px var(--accent)}.bf-t input:focus-visible+span{outline:3px solid #cfe3b3;outline-offset:2px}
      .bf-c{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:2px 14px}.bf-c label{display:flex;gap:10px;align-items:center;min-height:40px;cursor:pointer}.bf-c input{width:20px;height:20px;flex:none;margin:0}
      .bf-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;align-items:end}.bf-b{padding:12px;border:1px solid var(--bord);border-radius:12px}.bf-n{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:8px}`;
    document.head.appendChild(st); }

  const DETAILS = `
    <div class="bf-g" data-bien="local_commercial"><label class="f">Activité du local<select name="local_usage"><option value="">À préciser</option>${opts(['Commerce', 'Bureaux', 'Restaurant ou hôtel', 'Entrepôt ou atelier', 'Établissement recevant du public', 'Autre'])}</select></label></div>
    <div class="bf-g" data-bien="dependance"><label class="f">Quel bien ?<select name="autre_type" required><option value="">Choisissez</option>${opts(['Garage ou box', 'Cave', 'Hangar ou grange', 'Bâtiment agricole', 'Bâtiment public', 'Terrain', 'Autre'])}</select></label></div>
    <label class="f" data-pj="travaux demolition"><span data-lt>Quels travaux sont prévus ?</span><textarea name="travaux" required maxlength="1000" style="min-height:70px" placeholder="Ex. : changement des fenêtres, salle de bains, toiture…"></textarea></label>
    <div class="bf-b stack" data-bien="copropriete"><b>Votre copropriété</b>
      <div class="bf-g"><label class="f">Nombre de lots *<input name="copro_lots" type="number" inputmode="numeric" min="1" max="5000" required></label><label class="f">Nombre de bâtiments<input name="copro_batiments" type="number" inputmode="numeric" min="1"></label>
        <label class="f">Vous êtes<select name="copro_role"><option value="syndic">Le syndic</option><option value="conseil">Membre du conseil syndical</option><option value="coproprietaire">Copropriétaire</option></select></label>
        <label class="f">Nom de la copropriété (facultatif)<input name="copro_nom" maxlength="120"></label></div></div>
    <div class="bf-g"><label class="f">Époque de construction<select name="year_range"><option value="">Je ne sais pas</option><option value="avant_1949">Avant 1949</option><option value="1949_1997">Entre 1949 et juillet 1997</option><option value="apres_1997">Après juillet 1997</option></select></label>
      <label class="f">Année précise, si vous la connaissez<input name="build_year" type="number" inputmode="numeric" min="1000" max="2100" placeholder="ex. 1974"></label>
      <label class="f" data-bien="appartement maison local_commercial batiment dependance">Surface approximative (m²)<input name="surface" type="number" inputmode="decimal" min="1" step="any"></label>
      <label class="f" data-bien="appartement maison" data-pj="vente location precis">Nombre de pièces<input name="rooms" type="number" inputmode="numeric" min="1"></label>
      <label class="f" data-bien="appartement maison local_commercial" data-pj="vente location precis">En copropriété ?<select name="copro"><option value="non">Non</option><option value="oui">Oui</option></select></label></div>
    <div class="bf-b stack" data-bien="batiment" data-pj="vente location precis"><div><b>Composition de l'immeuble</b><br><span class="muted small">Nombre de logements de chaque type.</span></div>
      <div class="bf-n">${['Studio', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6 et +'].map(t => `<label class="f">${t}<input type="number" inputmode="numeric" min="0" data-imm="${t}" placeholder="0"></label>`).join('')}</div>
      <div class="bf-g"><label class="f">Locaux commerciaux ou bureaux<input name="imm_locaux" type="number" inputmode="numeric" min="0" placeholder="0"></label><label class="f">Nombre de niveaux<input name="imm_nb_etages" type="number" inputmode="numeric" min="1"></label>
        <label class="f" data-pj="vente location">DPE souhaité<select name="imm_dpe"><option value="collectif">DPE collectif de l'immeuble</option><option value="logements">Un DPE par logement</option><option value="les_deux">Les deux</option></select></label></div></div>
    <div class="bf-g" data-bien="appartement maison" data-pj="vente location"><label class="f">Installation électrique de plus de 15 ans ?<select name="elec_over15" required><option value="">Choisissez</option><option value="oui">Oui</option><option value="non">Non</option><option value="nsp">Je ne sais pas</option></select></label>
      <label class="f">Gaz dans le logement ?<select name="has_gas" required><option value="">Choisissez</option><option value="oui">Oui</option><option value="non">Non</option><option value="nsp">Je ne sais pas</option></select></label>
      <label class="f" data-gaz>Installation gaz de plus de 15 ans ?<select name="gas_over15"><option value="nsp">Je ne sais pas</option><option value="oui">Oui</option><option value="non">Non</option></select></label></div>
    <div class="bf-g" data-bien="appartement maison local_commercial batiment" data-pj="vente location precis"><label class="f">Chauffage<select name="chauffage_choix"><option value="">À préciser</option>${opts(['Électrique', 'Gaz', 'Fioul', 'Bois ou granulés', 'Pompe à chaleur', 'Chauffage collectif', 'Autre'])}<option value="aucun">Aucun chauffage</option></select></label></div>
    <div class="stack" data-bien="appartement maison local_commercial batiment" data-pj="vente location precis"><div><b>Dépendances</b> <span class="muted small">Garage, cave, grenier, atelier…</span></div><div data-deps class="stack"></div><button type="button" class="btn clair" data-depadd>+ Ajouter une dépendance</button></div>`;

  window.formBien = function (form, { codes = null } = {}) {
    const z = n => form.querySelector(`[data-zone="${n}"]`), dispo = l => codes ? l.filter(([c]) => ['DTG', 'PPPT'].includes(c) || codes.includes(c)) : l;
    z('bien').innerHTML = `<div class="bf-q">Quel est le bien concerné ?</div>${tuiles('property_type', BIENS)}`;
    z('projet').innerHTML = `<div data-bien="appartement maison local_commercial batiment dependance"><div class="bf-q">Quel est votre projet ?</div>${tuiles('transaction', PROJETS)}
        <div data-pj="precis" style="margin-top:14px"><div class="bf-q">Quels diagnostics voulez-vous ?</div>${coches('data-souhait', dispo(SOUHAITS))}</div></div>
      <div data-bien="copropriete"><div class="bf-q">De quoi votre copropriété a-t-elle besoin ?</div>${coches('data-mission', dispo(MISSIONS))}</div>`;
    z('details').innerHTML = DETAILS;
    const q = s => form.querySelector(s), val = n => (q(`[name="${n}"]:checked`) || {}).value || '', all = s => [...form.querySelectorAll(s)];
    let coproTouche = false; q('[name=copro]').addEventListener('change', () => { coproTouche = true; });
    const affiche = () => {
      const b = val('property_type'), p = b === 'copropriete' ? '' : val('transaction');
      const terrain = b === 'dependance' && q('[name=autre_type]').value === 'Terrain';
      for (const el of all('[data-bien],[data-pj],[data-gaz]')) {
        const on = (!el.dataset.bien || el.dataset.bien.split(' ').includes(b)) && (!el.dataset.pj || el.dataset.pj.split(' ').includes(p)) && (el.dataset.gaz === undefined || q('[name=has_gas]').value === 'oui');
        el.classList.toggle('hidden', !on);
      }
      for (const n of ['year_range', 'build_year']) q(`[name=${n}]`).closest('label').classList.toggle('hidden', terrain);
      for (const n of ['bien', 'projet', 'details']) for (const x of z(n).querySelectorAll('input,select,textarea')) x.disabled = !!x.closest('.hidden[data-bien],.hidden[data-pj],.hidden[data-gaz],label.hidden');
      q('[data-lt]').textContent = p === 'demolition' ? 'Que voulez-vous démolir ?' : 'Quels travaux sont prévus ?';
      q('[name=travaux]').placeholder = p === 'demolition' ? 'Ex. : maison entière, garage, appentis…' : 'Ex. : changement des fenêtres, salle de bains, toiture…';
      if (!coproTouche) q('[name=copro]').value = b === 'appartement' ? 'oui' : 'non';
    };
    form.addEventListener('change', e => { if (['property_type', 'transaction', 'has_gas', 'autre_type'].includes(e.target.name)) affiche(); });
    q('[data-depadd]').onclick = () => { const box = q('[data-deps]'); if (box.children.length >= 10) return;
      const r = document.createElement('div'); r.className = 'row'; r.style.gap = '8px';
      r.innerHTML = `<select data-dt aria-label="Type de dépendance" style="flex:1">${opts(DEPS)}</select><input data-ds type="number" inputmode="decimal" min="1" placeholder="m² environ" aria-label="Surface approximative" style="flex:1"><button type="button" class="btn clair" aria-label="Retirer">✕</button>`;
      r.querySelector('button').onclick = () => r.remove(); box.appendChild(r); };
    affiche();
    const cochees = a => all(`[${a}]:checked`).filter(x => !x.disabled).map(x => x.value);
    return {
      affiche,
      /** Texte de l'erreur s'il manque un choix à cocher, sinon '' */
      manque: () => val('property_type') === 'copropriete' ? (cochees('data-mission').length ? '' : 'Cochez au moins une prestation')
        : val('transaction') === 'precis' && !cochees('data-souhait').length ? 'Cochez au moins un diagnostic' : '',
      /** Complète les champs lus dans le formulaire avec ce que le serveur attend */
      corps: body => {
        const b = val('property_type'), p = val('transaction');
        if (b === 'copropriete') Object.assign(body, { demande: 'dtg', transaction: 'gestion', property_type: 'batiment', missions: cochees('data-mission') });
        else if (p === 'precis') Object.assign(body, { demande: 'precis', souhaits: cochees('data-souhait') });
        if (body.chauffage_choix) { body.chauffage = body.chauffage_choix === 'aucun' ? 'non' : 'oui'; if (body.chauffage === 'oui') body.chauffage_type = body.chauffage_choix; } delete body.chauffage_choix;
        if (!q('[data-deps]').closest('.hidden[data-bien],.hidden[data-pj]')) body.deps = all('[data-deps] > div').map(r => ({ type: r.querySelector('[data-dt]').value, surface: r.querySelector('[data-ds]').value }));
        if (b === 'batiment') body.imm_apparts = all('[data-imm]').filter(x => !x.disabled && Number(x.value) > 0).map(x => ({ t: x.dataset.imm, n: x.value }));
        return body;
      },
      /** « Appartement · Vendre » : rappel avant l'envoi */
      resume: () => { const b = val('property_type'), nom = (BIENS.find(x => x[0] === b) || [])[1] || '', lib = (l, c) => (l.find(x => x[0] === c) || [])[1];
        const quoi = b === 'copropriete' ? cochees('data-mission').map(c => lib(MISSIONS, c)).join(', ') : val('transaction') === 'precis' ? cochees('data-souhait').map(c => lib(SOUHAITS, c)).join(', ') : lib(PROJETS, val('transaction'));
        return [nom, quoi].filter(Boolean).map(esc).join(' · '); },
    };
  };
})();

// Les 5 étapes, puis l'envoi : la demande s'ouvre dans la messagerie du visiteur, toute rédigée. Rien n'est transmis à un service extérieur.
(function () {
  const F = document.getElementById('dv'); if (!F) return;
  const A = 'accueil@sas-liberge.fr', $ = s => F.querySelector(s), val = n => ($(`[name="${n}"]:checked`) || {}).value || '';
  const PROFILS = [['particulier', 'Un particulier'], ['agence', 'Une agence immobilière'], ['notaire', 'Un notaire'], ['syndic', 'Un syndic de copropriété'], ['pro', 'Une entreprise ou un commerce'], ['bailleur', 'Un bailleur ou une collectivité']];
  const SOC = { agence: 'Nom de l\'agence', notaire: 'Nom de l\'étude', syndic: 'Nom du cabinet de syndic', pro: 'Nom de l\'entreprise', bailleur: 'Nom de l\'organisme' };
  const BIEN = { local_commercial: 1, batiment: 1, copropriete: 1, dependance: 1 };
  $('#dv-profils').innerHTML = PROFILS.map(([v, t]) => `<label><input type="radio" name="profil" value="${v}" required><span><b>${t}</b></span></label>`).join('');
  const BF = formBien(F), E = [...F.querySelectorAll('[data-etape]')], err = $('#dv-err'); let pas = 0;
  const profil = () => { const p = val('profil'); $('#dv-soc').classList.toggle('hidden', !SOC[p]); F.societe.disabled = !SOC[p]; $('#dv-lsoc').textContent = SOC[p] || '';
    const client = ['agence', 'notaire'].includes(p); $('#dv-client').classList.toggle('hidden', !client); $('#dv-client').querySelectorAll('input').forEach(x => { x.disabled = !client; });
    F.copro_role.value = p === 'particulier' ? 'coproprietaire' : 'syndic'; };
  F.addEventListener('change', e => { err.textContent = ''; if (e.target.name === 'profil') profil(); });
  $('#dv-prog').innerHTML = E.map(() => '<i></i>').join('');
  const montre = (n, haut = true) => { pas = n; err.textContent = ''; E.forEach((x, i) => x.classList.toggle('hidden', i !== n)); F.querySelectorAll('#dv-prog i').forEach((x, i) => x.classList.toggle('on', i <= n));
    $('#dv-pas').textContent = `Étape ${n + 1} sur ${E.length} : ${E[n].dataset.etape}`; $('#dv-prec').classList.toggle('hidden', !n); $('#dv-suiv').textContent = n === E.length - 1 ? 'Préparer mon e-mail' : 'Continuer';
    if (haut) F.scrollIntoView({ block: 'start' }); };
  const RADIOS = { profil: 'Indiquez qui vous êtes', property_type: 'Choisissez le bien concerné', transaction: 'Choisissez votre projet' };
  const valide = n => { err.textContent = '';
    for (const x of E[n].querySelectorAll('input,select,textarea')) { if (x.disabled || x.checkValidity()) continue; if (RADIOS[x.name]) err.textContent = RADIOS[x.name]; else x.reportValidity(); x.focus(); return false; }
    if (n === 1 && BF.manque()) { err.textContent = BF.manque(); return false; } return true; };
  // La demande en clair : chaque réponse donnée, avec le libellé de sa question
  const reponses = zone => [...zone.querySelectorAll('input[name],select,textarea,input[data-imm]')].filter(x => !x.disabled && !/radio|checkbox/.test(x.type) && !x.matches('[data-dt],[data-ds]') && (x.name === 'year_range' ? !F.build_year.value : x.value.trim() && x.value !== '0')).map(x => {
    const l = x.dataset.imm ? 'Logements ' + x.dataset.imm : (x.closest('label').querySelector('span') || x.closest('label').firstChild).textContent.replace(/ \*$| \(facultatif\)$|, si vous la connaissez$/, '').trim();
    return `${l}${/\?$/.test(l) ? '' : ' :'} ${x.tagName === 'SELECT' ? x.selectedOptions[0].text : x.value.trim()}`; });
  const texte = document.createElement('textarea');
  const redige = () => { texte.innerHTML = BF.resume(); const deps = BF.corps({}).deps || [];
    return ['Bonjour,', '', 'Je souhaite un devis.', '', 'DEMANDE : ' + texte.value, 'Demandeur : ' + PROFILS.find(x => x[0] === val('profil'))[1].replace(/ ou une? /, ' ou ').replace(/^Une? /, ''), '', 'LE BIEN', ...reponses(E[2]),
      ...(deps.length ? ['Dépendances : ' + deps.map(d => d.type + (d.surface ? ` (${d.surface} m²)` : '')).join(', ')] : []), ...reponses(E[3]), '', 'COORDONNÉES', ...reponses(E[4])].join('\n'); };
  const fin = document.getElementById('dv-fin');
  $('#dv-prec').onclick = () => montre(pas - 1);
  F.onsubmit = e => { e.preventDefault(); if (!valide(pas)) return; if (pas < E.length - 1) return montre(pas + 1);
    for (let n = 0; n < pas; n++) if (E[n].querySelector(':invalid')) { montre(n); valide(n); return; }
    const corps = redige(), lien = `mailto:${A}?subject=${encodeURIComponent('Demande de devis : ' + [F.city.value.trim(), F.name.value.trim()].filter(Boolean).join(', '))}&body=${encodeURIComponent(corps.replace(/\n/g, '\r\n'))}`;
    fin.querySelector('a').href = lien; fin.querySelector('textarea').value = corps; F.classList.add('hidden'); fin.classList.remove('hidden'); fin.scrollIntoView({ block: 'start' }); fin.querySelector('h2').focus({ preventScroll: true }); location.href = lien; };
  fin.querySelector('[data-copie]').onclick = async e => { const t = fin.querySelector('textarea'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } e.target.textContent = 'Demande copiée'; };
  fin.querySelector('[data-modif]').onclick = () => { fin.classList.add('hidden'); F.classList.remove('hidden'); montre(4); };
  // Lien direct vers un besoin : /devis/#copropriete, #local_commercial, #batiment, #dependance
  const depart = () => { const h = location.hash.slice(1); if (!BIEN[h]) return; $(`[name=property_type][value=${h}]`).checked = true; BF.affiche(); F.classList.remove('hidden'); fin.classList.add('hidden'); montre(0); };
  F.classList.remove('hidden'); BF.affiche(); profil(); montre(0, false); depart(); addEventListener('hashchange', depart);
})();
