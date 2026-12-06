// Surveillance de www.sas-liberge.fr et du simulateur DPE 2027 (arliane-lesneven.sas-liberge.fr).
const { test, expect } = require('@playwright/test');

const SITE = 'https://www.sas-liberge.fr';
const SIMULATEUR = 'https://arliane-lesneven.sas-liberge.fr';
const ADEME = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';

test('sas-liberge.fr : toutes les pages du plan du site répondent', async ({ request }) => {
  const plan = await request.get(SITE + '/sitemap.xml', { failOnStatusCode: true });
  const urls = [...(await plan.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  expect(urls.length, 'plan du site presque vide').toBeGreaterThan(50);

  const echecs = [];
  for (let i = 0; i < urls.length; i += 10) {           // par lots de 10, pour ne pas surcharger l'hébergement
    const lot = await Promise.all(urls.slice(i, i + 10).map(async (u) => {
      try { return [u, (await request.get(u, { maxRetries: 2 })).status()]; } catch (e) { return [u, 'injoignable']; }
    }));
    for (const [u, statut] of lot) if (statut !== 200) echecs.push(`${statut} ${u}`);
  }
  expect(echecs, 'Pages en erreur :\n' + echecs.join('\n')).toEqual([]);
});

test('affichage : accueil sas-liberge.fr', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(SITE + '/');
  await expect(page).toHaveTitle(/Diagnostic immobilier/);
  await expect(page.locator('a[href="tel:+33298463901"]').first()).toBeVisible();
  await expect(page.locator('a[href="/devis/"]').first()).toBeVisible();
  expect(erreurs, 'Erreurs JavaScript : ' + erreurs.join(' | ')).toEqual([]);
});

test('affichage : simulateur DPE 2027', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(SIMULATEUR + '/');
  await expect(page.locator('#dpe2027-num')).toBeVisible();
  await expect(page.locator('#dpe2027-btn')).toBeEnabled();
  expect(erreurs, 'Erreurs JavaScript : ' + erreurs.join(' | ')).toEqual([]);
});

test('simulateur DPE 2027 : un numéro mal formé est refusé proprement', async ({ page }) => {
  await page.goto(SIMULATEUR + '/');
  await page.locator('#dpe2027-num').fill('1234');
  await page.locator('#dpe2027-btn').click();
  await expect(page.locator('#dpe2027-out .msg.erreur')).toContainText('bon format');
});

test('simulateur DPE 2027 : calcul complet avec un vrai DPE de la base ADEME', async ({ page, request }) => {
  // Quelques DPE récents de Lesneven, pris directement dans la base publique de l'ADEME
  const rep = await request.get(ADEME, { params: { size: 8, select: 'numero_dpe', qs: 'code_postal_ban:29260', sort: '-date_etablissement_dpe' } });
  expect(rep.ok(), 'API ADEME injoignable (statut ' + rep.status() + ') : le simulateur ne peut pas fonctionner').toBeTruthy();
  const numeros = ((await rep.json()).results || []).map((r) => r.numero_dpe).filter(Boolean);
  expect(numeros.length, 'aucun DPE renvoyé par l’ADEME').toBeGreaterThan(0);

  await page.goto(SIMULATEUR + '/');
  const sortie = page.locator('#dpe2027-out');
  const constats = [];
  for (const n of numeros) {                              // certains DPE de la base sont incomplets : on en essaie plusieurs
    await page.locator('#dpe2027-num').fill(n);
    await page.locator('#dpe2027-btn').click();
    await expect(sortie.locator('.res, .msg.erreur')).toBeVisible({ timeout: 45_000 });
    if (await sortie.locator('.res').count()) {
      await expect(sortie.locator('.res .lettre')).toHaveCount(2);   // étiquette actuelle et étiquette 2027
      return;
    }
    const msg = (await sortie.textContent()) || '';
    expect(msg, 'Le simulateur n’arrive plus à interroger l’ADEME').not.toContain('ne répond pas');
    expect(msg, 'Le simulateur ne trouve pas un DPE pourtant présent dans la base ADEME (' + n + ')').not.toContain('Aucun DPE trouvé');
    constats.push(n + ' : ' + msg.slice(0, 80));
  }
  throw new Error('Aucun calcul abouti sur ' + numeros.length + ' DPE :\n' + constats.join('\n'));
});
