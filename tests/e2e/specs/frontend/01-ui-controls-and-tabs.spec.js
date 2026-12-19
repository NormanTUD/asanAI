const { test, expect } = require('../../fixtures');
const { gotoApp, withNoNewAppErrors } = require('../../helpers');

test.describe('Toolkit: UI-Steuerung, Modi, Popups und Tabs', () => {
	test('Ribbon, Expertenmodus, Layer-Panel, Popups und Tabs funktionieren', async ({ page }) => {
		test.setTimeout(240000);
		await gotoApp(page);

		const result = await withNoNewAppErrors(page, async () => {
			const ribbon = await page.evaluate(async () => {
				const initiallyVisible = $('#ribbon').is(':visible');
				toggle_ribbon_and_status_bar();
				const hiddenAfterToggle = !$('#ribbon').is(':visible');
				toggle_ribbon_and_status_bar();
				const visibleAgain = $('#ribbon').is(':visible');
				return { initiallyVisible, hiddenAfterToggle, visibleAgain };
			});
			expect(ribbon.initiallyVisible).toBe(true);
			expect(ribbon.hiddenAfterToggle).toBe(true);
			expect(ribbon.visibleAgain).toBe(true);

			const modes = await page.evaluate(async () => {
				$('#expert').click();
				await delay(100);
				const expertMode = get_mode();
				const expertVisible = $('.expert_mode_only:visible').length;
				$('#beginner').click();
				await delay(100);
				const beginnerMode = get_mode();
				const beginnerVisible = $('.expert_mode_only:visible').length;
				return { expertMode, expertVisible, beginnerMode, beginnerVisible };
			});
			expect(modes.expertMode).toBe('expert');
			expect(modes.expertVisible).toBeGreaterThan(0);
			expect(modes.beginnerMode).toBe('beginner');
			expect(modes.beginnerVisible).toBe(0);

			const layerPanel = await page.evaluate(async () => {
				const initiallyVisible = $('.left_side').is(':visible');
				await toggle_layers();
				const hidden = !$('.left_side').is(':visible');
				await toggle_layers();
				const visibleAgain = $('.left_side').is(':visible');
				return { initiallyVisible, hidden, visibleAgain };
			});
			expect(layerPanel.initiallyVisible).toBe(true);
			expect(layerPanel.hidden).toBe(true);
			expect(layerPanel.visibleAgain).toBe(true);

			const popup = await page.evaluate(async () => {
				open_upload_dialog();
				await delay(100);
				const uploadVisible = $('#upload_dialog').is(':visible');
				close_popup('upload_dialog');
				await delay(250);
				const uploadHiddenAgain = !$('#upload_dialog').is(':visible');
				return { uploadVisible, uploadHiddenAgain };
			});
			expect(popup.uploadVisible).toBe(true);
			expect(popup.uploadHiddenAgain).toBe(true);

			const tabs = await page.evaluate(async () => {
				const visited = [];
				const failures = [];
				const labels = $('#navbar1 .navi_list a[id$="_tab_label"]').filter(function () {
					return $(this).parent().css('display') !== 'none';
				}).map(function () { return this.id; }).get();
				for (const label of labels) {
					const link = $('#' + label);
					const href = link.attr('href');
					link.trigger('click');
					await delay(150);
					if (!$(href).is(':visible')) failures.push(label + ' -> ' + href);
					visited.push(label);
				}
				$('#visualization_tab_label').trigger('click');
				await delay(150);
				const subLabels = ['fcnn_tab_label', 'math_tab_label', 'weight_surfaces_tab_label'];
				for (const label of subLabels) {
					const link = $('#' + label);
					if (!link.length || link.parent().css('display') === 'none') continue;
					const href = link.attr('href');
					link.trigger('click');
					await delay(200);
					if (!$(href).is(':visible')) failures.push(label + ' -> ' + href);
					visited.push(label);
				}
				return { visited, failures };
			});
			expect(tabs.visited.length).toBeGreaterThanOrEqual(4);
			expect(tabs.visited).toEqual(expect.arrayContaining(['visualization_tab_label', 'predict_tab_label', 'summary_tab_label', 'code_tab_label']));
			expect(tabs.failures).toEqual([]);

			const layerChange = await page.evaluate(async () => {
				$('#visualization_tab_label').trigger('click');
				await delay(100);
				const before = $('.layer_setting').length;
				$($('.add_layer')[0]).trigger('click');
				await wait_for_updated_page(5);
				const after = $('.layer_setting').length;
				return { before, after, layerData: get_layer_data().length };
			});
			expect(layerChange.after).toBe(layerChange.before + 1);
			expect(layerChange.layerData).toBe(layerChange.after);
			return true;
		}, 'UI-Steuerung');
		expect(result).toBe(true);
	});
});
