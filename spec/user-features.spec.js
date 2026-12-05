const { test, expect } = require('@playwright/test');

test.use({ video: 'off' });

const INDEX_URL = 'file:///C:/Users/bubib/Desktop/orari/index.html';

test.describe('Registrazione stipendio, Rubrica condivisa e Giorni pre-registrazione', () => {
  test.beforeEach(async ({ page }) => {
    // Intercetta tutte le chiamate al Google Apps Script per test isolati e deterministici
    await page.route('**://script.google.com/**', async route => {
      const url = route.request().url();
      if (url.includes('action=ping')) {
        return route.fulfill({ status: 200, contentType: 'text/plain', body: 'pong' });
      }
      if (url.includes('action=getData')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            reports: [],
            contacts: [
              {
                id: 'c_admin_1',
                company: 'Azienda Admin Srl',
                person: 'Mario Admin',
                phone: '030123456',
                city: 'Brescia',
                street: 'Via Roma',
                number: '10',
                userId: 'fabio_sandrini'
              }
            ],
            settings: {},
            users: [],
            quote: { text: 'Test quote', author: 'Test' }
          })
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true })
      });
    });

    await page.goto(INDEX_URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Stipendio mensile e paga oraria inseriti in registrazione vengono usati nella pagina Stipendio (inclusi 2000/1500)', async ({ page }) => {
    await page.evaluate(() => window.app.navigate('register'));

    await page.fill('#reg-name', 'Luca Bianchi');
    await page.fill('#reg-password', 'test123');
    await page.fill('#reg-base-salary', '2000');
    await page.fill('#reg-hourly-rate', '15.50');
    await page.click('button[type="submit"]');

    // Attendi navigazione a home
    await expect(page.locator('#home-dashboard')).toBeVisible();

    // Vai alla pagina Stipendio
    await page.evaluate(() => window.app.navigate('salary'));
    await expect(page.locator('#salary-stats')).toContainText('2.000,00');

    // Verifica che i campi nel modale Impostazioni abbiano 2000 e 15.5
    const formValues = await page.evaluate(() => {
      const form = document.querySelector('#settings-modal form');
      return {
        baseSalary: form.elements['baseSalary'].value,
        hourlyRate: form.elements['hourlyRate'].value
      };
    });
    expect(parseFloat(formValues.baseSalary)).toBe(2000);
    expect(parseFloat(formValues.hourlyRate)).toBe(15.5);
  });

  test('2. Giorni prima della registrazione non appaiono come ancora da compilare', async ({ page }) => {
    await page.evaluate(() => window.app.navigate('register'));
    await page.fill('#reg-name', 'Marco Verdi');
    await page.fill('#reg-password', 'test123');
    await page.fill('#reg-base-salary', '1500');
    await page.fill('#reg-hourly-rate', '12');
    await page.click('button[type="submit"]');

    await expect(page.locator('#home-dashboard')).toBeVisible();

    // Nessun giorno passato mancante per utente appena registrato oggi
    const pastPillsCount = await page.locator('.missing-day-pill').count();
    expect(pastPillsCount).toBe(0);
  });

  test('3. Rubrica condivisa: utente vede, modifica ed elimina contatto creato dall\'amministratore', async ({ page }) => {
    await page.evaluate(() => window.app.navigate('register'));
    await page.fill('#reg-name', 'Giulia Neri');
    await page.fill('#reg-password', 'test123');
    await page.fill('#reg-base-salary', '1800');
    await page.fill('#reg-hourly-rate', '14');
    await page.click('button[type="submit"]');

    await expect(page.locator('#home-dashboard')).toBeVisible();
    // Forza sync per scaricare contatto admin dal mock cloud
    await page.evaluate(() => window.app.sync());

    await page.evaluate(() => window.app.navigate('contacts'));
    await expect(page.locator('#contacts-list-view')).toContainText('Azienda Admin Srl');

    // Modifica contatto dell'admin
    await page.evaluate(() => window.app.editContact('c_admin_1'));
    await page.fill('#contact-company', 'Azienda Modificata Srl');
    await page.click('#contact-form button[type="submit"]');
    await expect(page.locator('#contacts-list-view')).toContainText('Azienda Modificata Srl');

    // Elimina contatto dell'admin
    page.once('dialog', dialog => dialog.accept());
    await page.evaluate(() => window.app.deleteContact('c_admin_1'));
    await expect(page.locator('#contacts-list-view')).not.toContainText('Azienda Modificata Srl');
  });
});
