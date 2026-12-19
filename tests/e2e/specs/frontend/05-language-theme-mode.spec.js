const { test, expect } = require('../../fixtures');
const { gotoApp, withNoNewAppErrors } = require('../../helpers');

test.describe('Toolkit: Sprache, Theme und Darstellung', () => {
	test('Sprachwechsel aktualisiert DOM und Cookie; Themes wechseln Stylesheets und Dark-Mode', async ({ page }) => {
		test.setTimeout(240000);
		await gotoApp(page);

		await withNoNewAppErrors(page, async () => {
			const englishText = await page.evaluate(() => language.en.start_training);
			const germanText = await page.evaluate(() => language.de.start_training);
			expect(englishText).toBeTruthy();
			expect(germanText).toBeTruthy();
			expect(germanText).not.toBe(englishText);

			await page.evaluate(async () => { await update_lang('de'); });
			const germanState = await page.evaluate(() => {
				const element = document.querySelector('.TRANSLATEME_start_training');
				return {
					lang: window.lang,
					text: element ? element.textContent.trim() : '',
					dataLang: element ? element.getAttribute('data-lang') : '',
					cookie: get_cookie('language_cookie')
				};
			});
			expect(germanState.lang).toBe('de');
			expect(germanState.text).toBe(germanText);
			expect(germanState.dataLang).toBe('de');
			expect(germanState.cookie).toBe('de');

			await page.evaluate(async () => { await update_lang('en'); });
			const englishState = await page.evaluate(() => ({
				lang: window.lang,
				text: document.querySelector('.TRANSLATEME_start_training').textContent.trim()
			}));
			expect(englishState.lang).toBe('en');
			expect(englishState.text).toBe(englishText);

			const darkState = await page.evaluate(async () => {
				$('#theme_choser').val('darkmode');
				await theme_choser();
				return {
					cssMode: document.getElementById('css_mode').getAttribute('href'),
					cssRibbon: document.getElementById('css_ribbon').getAttribute('href'),
					isDark: window.is_dark_mode,
					bodyClass: document.body.classList.contains('darkmode')
				};
			});
			expect(darkState.cssMode).toContain('css/darkmode.css');
			expect(darkState.cssRibbon).toContain('css/ribbondarkmode.css');
			expect(darkState.isDark).toBe(true);
			expect(darkState.bodyClass).toBe(true);

			const naturalState = await page.evaluate(async () => {
				$('#theme_choser').val('naturalmode');
				await theme_choser();
				return {
					cssMode: document.getElementById('css_mode').getAttribute('href'),
					cssRibbon: document.getElementById('css_ribbon').getAttribute('href'),
					isDark: window.is_dark_mode,
					bodyClass: document.body.classList.contains('darkmode')
				};
			});
			expect(naturalState.cssMode).toContain('css/naturalmode.css');
			expect(naturalState.cssRibbon).toContain('css/ribbonnaturalmode.css');
			expect(naturalState.isDark).toBe(false);
			expect(naturalState.bodyClass).toBe(false);

			const lightState = await page.evaluate(async () => {
				$('#theme_choser').val('lightmode');
				await theme_choser();
				return {
					cssMode: document.getElementById('css_mode').getAttribute('href'),
					cssRibbon: document.getElementById('css_ribbon').getAttribute('href'),
					isDark: window.is_dark_mode,
					bodyClass: document.body.classList.contains('darkmode')
				};
			});
			expect(lightState.cssMode).toContain('css/lightmode.css');
			expect(lightState.cssRibbon).toContain('css/ribbonlightmode.css');
			expect(lightState.isDark).toBe(false);
			expect(lightState.bodyClass).toBe(false);
			return true;
		}, 'Sprache/Theme');
	});
});
