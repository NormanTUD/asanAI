const { test, expect } = require('../../fixtures');
const {
	gotoApp,
	waitForAppReady,
	withNoNewAppErrors,
	assertNoPhpText
} = require('../../helpers');

const CLICK_TIMEOUT = 15000;

async function clickIfVisible(page, selector, timeout = CLICK_TIMEOUT) {
	const locator = page.locator(selector).first();
	try {
		if (!(await locator.isVisible())) return false;
		await locator.click({ timeout });
		return true;
	} catch (e) {
		return false;
	}
}

async function misclickNearThenClick(page, selector) {
	const locator = page.locator(selector).first();
	try {
		if (!(await locator.isVisible())) return false;
		const box = await locator.boundingBox();
		if (!box) return false;
		await page.mouse.click(box.x + box.width + 4, box.y + box.height / 2);
		await page.waitForTimeout(30);
		await locator.click({ timeout: CLICK_TIMEOUT });
		return true;
	} catch (e) {
		return false;
	}
}

test.describe('Toolkit: ungeduldige, hektische Nutzer und echte Klicks', () => {
	test('klickt schon beim Booten und hetzt danach durch Ribbon, Popups, Tabs und Eingaben', async ({ page }) => {
		test.setTimeout(300000);
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });

		const response = await page.goto('index.php?architecture=and_xor&epochs=1&no_jump_to_interesting_tab=1', {
			waitUntil: 'domcontentloaded',
			timeout: 60000
		});
		expect(response && response.status(), 'Startseite während Boot').toBeLessThan(500);

		for (let i = 0; i < 8; i++) {
			await page.mouse.click(520 + (i % 3) * 160, 420 + (i % 4) * 90, { delay: 5 });
			if (i % 2 === 0) await page.keyboard.press('Escape');
		}
		await page.keyboard.press('Tab');
		await page.keyboard.press('Escape');

		await waitForAppReady(page, 180000);
		await page.waitForFunction(() => (
			document.querySelectorAll('.overlay').length === 0
			&& window.is_setting_config === false
			&& window.currently_running_change_data_origin === 0
		), null, { timeout: 60000 }).catch(() => {});
		const bootState = await page.evaluate(() => ({
			bootSettled: window.boot_settled,
			finishedLoading: window.finished_loading,
			mainVisible: $('#mainsite').is(':visible'),
			layerCount: model && model.layers ? model.layers.length : 0,
			errors: Number(window.num_errs || 0),
			warnings: Number(window.num_wrns || 0)
		}));
		expect(bootState.bootSettled).toBe(true);
		expect(bootState.finishedLoading).toBe(true);
		expect(bootState.mainVisible).toBe(true);
		expect(bootState.layerCount).toBeGreaterThan(0);
		expect(bootState.errors).toBe(0);
		expect(bootState.warnings).toBe(0);
		assertNoPhpText(await page.locator('body').innerText(), 'Boot mit frühen Klicks');

		const clicked = await withNoNewAppErrors(page, async () => {
			const actions = [];

			for (const href of ['#tf_ribbon_settings', '#visualization_ribbon', '#home_ribbon', '#tf_ribbon_settings']) {
				if (await clickIfVisible(page, `#tablist a[href="${href}"]`)) actions.push(href);
				await page.waitForTimeout(45);
			}

			for (const label of ["label[for='expert']", "label[for='beginner']", "label[for='expert']"]) {
				if (await clickIfVisible(page, label)) actions.push(label);
				await page.waitForTimeout(55);
			}

			await clickIfVisible(page, "#tablist a[href='#home_ribbon']");

			for (let i = 0; i < 3; i++) {
				if (await clickIfVisible(page, '#upload_file_dialog')) actions.push('upload');
				await page.waitForTimeout(80);
				if (i % 2 === 0) {
					if (await clickIfVisible(page, '#upload_dialog .close_button')) actions.push('upload-close');
				} else {
					await page.keyboard.press('Escape');
				}
				await page.waitForTimeout(220);
			}

			const layerToggle = '#toggle_layers_button button';
			if (await clickIfVisible(page, layerToggle)) {
				actions.push('layers-toggle');
				if (await clickIfVisible(page, layerToggle)) actions.push('layers-toggle-back');
				await page.waitForTimeout(100);
			}

			for (const id of [
				'training_data_tab_label',
				'visualization_tab_label',
				'summary_tab_label',
				'predict_tab_label',
				'code_tab_label',
				'training_tab_label',
				'visualization_tab_label'
			]) {
				if (await clickIfVisible(page, '#' + id)) actions.push(id);
				await page.waitForTimeout(55);
			}

			if (await misclickNearThenClick(page, '#visualization_tab_label')) actions.push('misclick-visualization');
			if (await clickIfVisible(page, '#predict_tab_label')) actions.push('predict-tab');
			await page.waitForTimeout(150);

			let predictInputFocused = false;
			if (await clickIfVisible(page, '#predict_own_data')) {
				predictInputFocused = true;
			} else {
				predictInputFocused = await page.evaluate(() => {
					const element = document.getElementById('predict_own_data');
					if (!element || !element.offsetParent) return false;
					element.focus();
					return document.activeElement === element;
				}).catch(() => false);
			}
			if (predictInputFocused) {
				await page.keyboard.insertText('1,1');
				await page.keyboard.press('End');
				actions.push('type-predict');
				await page.waitForTimeout(250);
			}

			await page.keyboard.press('Escape');
			await clickIfVisible(page, '#training_data_tab_label');
			await page.evaluate(async () => { await wait_for_updated_page(3); });
			return actions.length;
		}, 'Ungeduldige Klickhatz');

		expect(clicked).toBeGreaterThan(8);
		const finalState = await page.evaluate(() => ({
			mainVisible: $('#mainsite').is(':visible'),
			layerCount: model && model.layers ? model.layers.length : 0,
			uploadOpen: $('#upload_dialog').is(':visible'),
			stuckOverlays: document.querySelectorAll('.overlay').length
		}));
		expect(finalState.mainVisible).toBe(true);
		expect(finalState.layerCount).toBeGreaterThan(0);
		expect(finalState.uploadOpen).toBe(false);
		expect(finalState.stuckOverlays).toBe(0);
	});

	test('tippt auf schmalem Bildschirm wild auf Navigation, Overlays und Panels', async ({ page }) => {
		test.setTimeout(240000);
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		await page.setViewportSize({ width: 390, height: 844 });
		await gotoApp(page);
		await page.waitForFunction(
			() => document.getElementById('mobile_bottom_nav').classList.contains('mobile-visible'),
			null,
			{ timeout: 15000 }
		);

		const clicked = await withNoNewAppErrors(page, async () => {
			const actions = [];
			for (const id of ['mobile_nav_dataset', 'mobile_nav_settings', 'mobile_nav_layers', 'mobile_nav_dataset', 'mobile_nav_more']) {
				if (await clickIfVisible(page, '#' + id)) actions.push(id);
				await page.waitForTimeout(80);
			}

			const overlay = page.locator('#mobile_overlay');
			if (await overlay.isVisible().catch(() => false)) {
				await overlay.click({ position: { x: 12, y: 12 }, timeout: CLICK_TIMEOUT }).catch(() => {});
				actions.push('overlay-close');
			}
			await page.waitForTimeout(450);

			if (await clickIfVisible(page, '#mobile_nav_dataset')) actions.push('dataset-open');
			await page.waitForTimeout(120);
			if (await clickIfVisible(page, '#mobile_panel_dataset .mobile-panel-close')) actions.push('dataset-close');
			await page.waitForTimeout(450);

			if (await clickIfVisible(page, '#mobile_nav_layers')) actions.push('drawer-open');
			await page.waitForTimeout(450);
			expect(await page.evaluate(() => document.getElementById('layers_container_left').classList.contains('drawer-open'))).toBe(true);

			const drawerOverlay = page.locator('#mobile_drawer_overlay');
			if (await drawerOverlay.isVisible().catch(() => false)) {
				await drawerOverlay.click({ position: { x: 370, y: 100 }, timeout: CLICK_TIMEOUT }).catch(() => {});
				actions.push('drawer-close');
			}
			await page.waitForTimeout(450);

			const settings = page.locator('#mobile_nav_settings');
			const box = await settings.boundingBox();
			if (box) {
				await page.mouse.click(box.x + box.width + 5, box.y + box.height / 2);
				actions.push('nav-misclick');
				await page.waitForTimeout(30);
			}
			if (await clickIfVisible(page, '#mobile_nav_settings')) actions.push('settings-open');
			await page.waitForTimeout(100);
			if (await clickIfVisible(page, '#mobile_nav_settings')) actions.push('settings-toggle');
			await page.waitForTimeout(60);
			if (await clickIfVisible(page, '#mobile_nav_settings')) actions.push('settings-reopen');
			await page.keyboard.press('Escape');
			await page.evaluate(() => mobile_close_all());
			await page.waitForTimeout(450);
			return actions.length;
		}, 'Mobile Ungeduld');

		expect(clicked).toBeGreaterThan(4);
		const state = await page.evaluate(() => ({
			mainVisible: $('#mainsite').is(':visible'),
			overlayVisible: document.getElementById('mobile_overlay').classList.contains('visible'),
			drawerOpen: document.getElementById('layers_container_left').classList.contains('drawer-open'),
			openPanels: document.querySelectorAll('.mobile-panel.open').length
		}));
		expect(state.mainVisible).toBe(true);
		expect(state.overlayVisible).toBe(false);
		expect(state.drawerOpen).toBe(false);
		expect(state.openPanels).toBe(0);
	});
});
