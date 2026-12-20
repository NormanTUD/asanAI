const { test, expect } = require('../../fixtures');
const { gotoApp, withNoNewAppErrors } = require('../../helpers');

test.describe('Toolkit: Responsive/Mobile und Barrierefreiheits-Basics', () => {
	test('Mobile-Navigation, Panels und Layer-Drawer funktionieren bei kleiner Viewport-Breite', async ({ page }) => {
		test.setTimeout(240000);
		await page.setViewportSize({ width: 390, height: 844 });
		await gotoApp(page);
		await page.waitForFunction(() => document.getElementById('mobile_bottom_nav').classList.contains('mobile-visible'), null, { timeout: 15000 });

		await withNoNewAppErrors(page, async () => {
			const initial = await page.evaluate(() => ({
				isMobile: is_mobile_view(),
				bottomNavDisplay: getComputedStyle(document.getElementById('mobile_bottom_nav')).display,
				bottomNavVisibleClass: document.getElementById('mobile_bottom_nav').classList.contains('mobile-visible')
			}));
			expect(initial.isMobile).toBe(true);
			expect(initial.bottomNavVisibleClass).toBe(true);
			expect(initial.bottomNavDisplay).not.toBe('none');

			await page.locator('#mobile_nav_dataset').click();
			await page.waitForFunction(() => document.getElementById('mobile_panel_dataset').classList.contains('open'), null, { timeout: 10000 });
			const panel = await page.evaluate(() => ({
				open: document.getElementById('mobile_panel_dataset').classList.contains('open'),
				visible: $('#mobile_panel_dataset').is(':visible'),
				overlayVisible: document.getElementById('mobile_overlay').classList.contains('visible'),
				activeNav: document.querySelectorAll('.mobile-nav-item.active').length
			}));
			expect(panel.open).toBe(true);
			expect(panel.visible).toBe(true);
			expect(panel.overlayVisible).toBe(true);
			expect(panel.activeNav).toBe(1);

			await page.evaluate(() => mobile_close_all());
			await page.waitForTimeout(450);
			const closed = await page.evaluate(() => ({
				open: document.getElementById('mobile_panel_dataset').classList.contains('open'),
				overlayVisible: document.getElementById('mobile_overlay').classList.contains('visible')
			}));
			expect(closed.open).toBe(false);
			expect(closed.overlayVisible).toBe(false);

			await page.locator('#mobile_nav_layers').click();
			await page.waitForFunction(() => document.getElementById('layers_container_left').classList.contains('drawer-open'), null, { timeout: 10000 });
			expect(await page.evaluate(() => document.getElementById('layers_container_left').classList.contains('drawer-open'))).toBe(true);
			await page.evaluate(() => mobile_close_drawer());
			await page.waitForTimeout(450);
			expect(await page.evaluate(() => document.getElementById('layers_container_left').classList.contains('drawer-open'))).toBe(false);
			return true;
		}, 'Mobile-Navigation');
	});

	test('Metadaten, Manifest, Theme-Farbe und beschriftete Kernfelder sind vorhanden', async ({ page }) => {
		test.setTimeout(240000);
		await gotoApp(page);
		const meta = await page.evaluate(() => {
			const attr = (selector, name) => {
				const element = document.querySelector(selector);
				return element ? element.getAttribute(name) : null;
			};
			return {
				title: document.title,
				lang: document.documentElement.lang,
				viewport: attr('meta[name="viewport"]', 'content'),
				description: attr('meta[name="description"]', 'content'),
				themeColor: attr('meta[name="theme-color"]', 'content'),
				appleIcon: attr('link[rel="apple-touch-icon"]', 'href'),
				favicon: attr('link[rel="shortcut icon"]', 'href'),
				manifest: attr('link[rel="manifest"]', 'href'),
				epochsTitle: attr('#epochs', 'title'),
				datasetLabel: $('#dataset').closest('table').find('.TRANSLATEME_examples').text().trim(),
				themeOptions: $('#theme_choser option').map((i, el) => el.value).get(),
				focusableCount: document.querySelectorAll('button, a[href], input, select, textarea').length
			};
		});
		expect(meta.title).toContain('asanAI');
		expect(meta.lang).toBeTruthy();
		expect(meta.viewport).toContain('width=device-width');
		expect(meta.description).toContain('Neural Networks');
		expect(meta.themeColor).toMatch(/^#/);
		expect(meta.appleIcon).toContain('apple-touch-icon');
		expect(meta.favicon).toContain('favicon.ico');
		expect(meta.manifest).toContain('manifest.json');
		expect(meta.epochsTitle).toBeTruthy();
		expect(meta.datasetLabel).toBeTruthy();
		expect(meta.themeOptions).toEqual(expect.arrayContaining(['lightmode', 'darkmode', 'naturalmode']));
		expect(meta.focusableCount).toBeGreaterThan(50);
	});
});
