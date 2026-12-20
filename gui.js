"use strict";

function mark_start_stop_training() {
	var el = document.getElementById('start_stop_training');
	if (!el) return console.error('no element #start_stop_training');
	el.classList.add('mark_red_and_blink');
}

function unmark_start_stop_training() {
	var el = document.getElementById('start_stop_training');
	if (!el) return console.error('no element #start_stop_training');
	el.classList.remove('mark_red_and_blink');
}

function enable_train() {
	if(!is_custom_data_and_has_custom_data()) {
		return;
	}

	$(".train_neural_network_button").prop("disabled", false);
	$(".retrain_neural_network_button").prop("disabled", false);
}

function disable_train() {
	$(".train_neural_network_button").prop("disabled", true);
	$(".retrain_neural_network_button").prop("disabled", true);
}

function get_key_from_path(_array, keypath) {
	if (keypath.length == 0) {
		return _array;
	}

	var this_key = undefined;
	var tmp = _array;

	for (var keypath_idx = 0; keypath_idx < keypath.length; keypath_idx++) {
		this_key = keypath[keypath_idx];
		tmp = tmp[this_key];
		if(!tmp) {
			return null;
		}
	}

	return tmp;
}

async function md5 (content) {
	try {
		var res = await hashwasm.md5(content);

		return res;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err("[md5] " + e);
	}
}

async function get_current_layer_container_status_hash() {
	var html = $("#layers_container").html();

	html = html.replaceAll(" disabled=\"\"", "");

	var res = await md5(html);

	return res;
}

async function get_current_status_hash(use_weights=1) {
	var html_code = "";

	var allitems = [];
	allitems = Array.prototype.concat.apply(allitems, document.getElementsByTagName("input"));
	allitems = Array.prototype.concat.apply(allitems, document.getElementsByTagName("checkbox"));
	allitems = Array.prototype.concat.apply(allitems, document.getElementsByTagName("select"));
	allitems = Array.prototype.concat.apply(allitems, document.getElementsByTagName("textarea"));

	allitems.forEach(function (x) {
		var item = $(x);
		var id = x.id ?? "";
		var cls = x.className ?? "";
		var val = x.value ?? "";
		var chk = (typeof x.checked !== "undefined" ? x.checked : "");
		html_code += ";;;;;;;" + id + ";;;;" + cls + "=" + val + ";;;;" + chk;
	});

	if(use_weights) {
		html_code += get_weights_as_string();
	}

	var new_status_hash = await md5(html_code);

	last_status_hash = new_status_hash;

	return new_status_hash;
}

function set_last_layer_activation_function (activation_function) {
	assert(Object.keys(activations).includes(activation_function), "activation function " + activation_function + " is invalid. Must be one of these: " + Object.keys(activations).join(", "));

	var last_layer_nr = $(".layer_type").length - 1;
	var activation_item = $($(".layer_options_internal")[last_layer_nr]).find(".activation");
	if(activation_item.val() != activation_function) {
		activation_item.val(activation_function).trigger("change");
	}
}

var _offline_data_message_shown = "";

function show_offline_data_message (dataset_name, detail) {
	var dataset = dataset_name || ($("#dataset").val() || "");
	var key = "offline-data:" + dataset;

	if (_offline_data_message_shown === key) {
		return;
	}

	_offline_data_message_shown = key;

	var title = (typeof language !== "undefined" && language[lang] && language[lang]["offline_data_title"]) || "Offline: data not cached";
	var text = (typeof language !== "undefined" && language[lang] && language[lang]["offline_data_text"]) || "The training data for \"%s\" is not cached yet. Reconnect, reload the page and open this dataset once while online.";
	text = text.replace("%s", dataset || "?");

	try {
		if (typeof Swal !== "undefined" && typeof Swal.fire === "function") {
			Swal.fire({
				icon: "info",
				title: title,
				text: text
			});
		} else if (window.console && console.warn) {
			console.warn("[offline] " + title + " " + text + (detail ? " (" + detail + ")" : ""));
		}
	} catch (e) {
		// Never let the notification break the page.
	}
}

if (typeof window !== "undefined") {
	window.addEventListener("online", function () {
		_offline_data_message_shown = "";
	});
}

async function get_json(url) {
	try {
		var data = await $.getJSON(url);
		return data;
	} catch (e) {
		assert(false, `${url}: ${e.statusText}`);
	}
}

async function get_cached_json(url) {
	if (Object.keys(_cached_json).includes(url)) {
		return _cached_json[url];
	}

	try {
		var worked = 1;

		// Cache-Busting: ? oder & je nach URL-Aufbau
		var separator = url.includes('?') ? '&' : '?';
		var fetchUrl = url + separator + 'cache_id=' + Math.random().toString(36).substring(2);

		var data = await $.getJSON(fetchUrl).fail(function() {
			worked = 0;
			log_once("Could not get " + url);
		});
		if (worked) {
			_cached_json[url] = data;
		} else if (typeof navigator !== "undefined" && navigator.onLine === false && typeof show_offline_data_message === "function") {
			show_offline_data_message($("#dataset").val(), url);
		}

		return data;
	} catch (e) {
		if (Object.keys(e).includes("message")) {
			e = e.message;
		}

		if (Object.keys(e).includes("statusText")) {
			e = e.statusText;
		}

		log_once("Probably harmless error getting url: " + url + ": " + e);
	}
}

async function repredict_last_image () {
	if(!finished_loading || is_setting_config || !model || !input_shape_is_image()) {
		return false;
	}

	if(typeof started_training !== "undefined" && started_training) {
		return false;
	}

	if(typeof currently_running_change_data_origin !== "undefined" && currently_running_change_data_origin) {
		return false;
	}

	if(waiting_updated_page_uuids.length || _predict_running || _predict_full_running || _draw_heatmap_running) {
		return false;
	}

	var last_input = window._last_predicted_image_input_arr;

	if(!Array.isArray(last_input) || !last_input.length) {
		return false;
	}

	var input_tensor = null;
	var predictions_tensor = null;

	try {
		input_tensor = tensor(last_input);

		if(!tensor_shape_matches_model(input_tensor)) {
			dbg("[repredict_last_image] The remembered image does not match the current model; not repredicting.");
			return false;
		}

		predictions_tensor = await __predict(input_tensor);

		if(!predictions_tensor) {
			dbg("[repredict_last_image] Repredicting the remembered image returned no predictions.");
			return false;
		}

		if($("#show_grad_cam").is(":checked")) {
			await draw_heatmap(predictions_tensor, input_tensor);
		}

		return true;
	} catch (e) {
		dbg("[repredict_last_image] Could not repredict the remembered image: " + extract_error_message(e));
		return false;
	} finally {
		await dispose(predictions_tensor, input_tensor);
	}
}

async function repredict_last_image_for_grad_cam () {
	if(!$("#show_grad_cam").is(":checked") || _grad_cam_has_heatmap) {
		return false;
	}

	var repredicted = await repredict_last_image();

	return repredicted && _grad_cam_has_heatmap;
}

function enable_disable_grad_cam(auto_repredict = true) {
	if ($("#show_grad_cam").is(":checked") && _grad_cam_has_heatmap) {
		$("#grad_cam_panel").show();
		$("#grad_cam_heatmap").show();
	} else {
		$("#grad_cam_panel").hide();
		$("#grad_cam_heatmap").hide();

		if ($("#show_grad_cam").is(":checked") && auto_repredict) {
			setTimeout(async function () {
				await repredict_last_image_for_grad_cam();
			}, 0);
		}
	}

	if($("#show_layer_data").is(":checked")) {
		wrn("[enable_disable_grad_cam] You can either use grad CAM or the internal layer states, but not both. Disabling internal layer states.");
		$("#show_layer_data").prop("checked", false).trigger("change");
	}

	hide_empty_tabs("visualization_ribbon");
}

function enable_disable_kernel_images(auto_repredict = true) {
	if ($("#show_layer_data").is(":checked")) {
$("#show_kernel_images").prop("disabled", false);
		show_data_plotter();
		show_layer_visualization_tab();

		if(auto_repredict) {
			setTimeout(async function () {
				if($("#show_layer_data").is(":checked")) {
					await repredict_last_image();
				}
			}, 0);
		}
	} else {
		$("#show_kernel_images").prop("disabled", true);
		hide_data_plotter();
		hide_layer_visualization_tab();
	}

	if($("#show_grad_cam").is(":checked")) {
		wrn("[enable_disable_kernel_images] You can either use grad CAM or the internal layer states, but not both. GradCAM.");
		$("#show_grad_cam").prop("checked", false).trigger("change");
	}

	$("#grad_cam_panel").hide();
	$("#grad_cam_heatmap").hide();

	hide_empty_tabs("visualization_ribbon");
}

function change_kernel_pixel_size() {
	kernel_pixel_size = parse_int($("#kernel_pixel_size").val());
}

function change_pixel_size() {
	pixel_size = parse_int($("#pixel_size").val());
}

function get_data_origin() {
	return $("#data_origin").val();
}

function show_python_container() {
	$("#pythoncontainer").show();
}

function set_code(selector, code) {
	var el = $(selector);

	if (!el.data("original")) {
		el.data("original", code);
	}

	el.text(code).show();
}

function init_highlight_observer() {
	if (_highlight_observer) return;
	_highlight_observer = new IntersectionObserver(function(entries) {
		entries.forEach(function(e) {
			if (!e.isIntersecting) return;
			var sel = e.target.getAttribute("data-highlight-sel");
			if (!_highlight_debounce[sel]) return;

			clearTimeout(_highlight_debounce[sel]);
			_highlight_debounce[sel] = setTimeout(function() {
				highlight_code().then(function() { // await not possible here
					$(sel).addClass("highlighted");
				});
			}, 100);

			_highlight_observer.unobserve(e.target);
		});
	});
}

async function highlight_if_needed(selector) {
	var el = $(selector);
	if (!el.length) return;

	if (!el.hasClass("highlighted") || el.data("original") !== el.text()) {
		init_highlight_observer();
		el[0].setAttribute("data-highlight-sel", selector);

		clearTimeout(_highlight_debounce[selector]);
		_highlight_debounce[selector] = setTimeout(function() {
			_highlight_observer.observe(el[0]);
		}, 80);
	}
}

function hide_no_conv_stuff() {
	var any_conv_visualizations = 0;

	if(model) {
		if(Object.keys(model).includes("layers")) {
			var nr_of_layer = model?.layers?.length;
			if(!nr_of_layer) {
				return null;
			}

			for (var layer_idx = 0; layer_idx < nr_of_layer; layer_idx++) {
				if (model?.layers[layer_idx].name.startsWith("conv")) {
					any_conv_visualizations++;
				}
			}
		}
	}

	if (any_conv_visualizations) {
		hide_conv_visualizations();
	} else {
		show_conv_visualizations();
		hide_data_plotter();
	}

	if(input_shape_is_image()) {
		$(".hide_when_no_image").show();
		$("[aria-labelledby='activation_atlas_tab_label']").show();
		$("[aria-labelledby='adversarial_tab_label']").show();
		$(".hide_when_image").hide();
	} else {
		$("[aria-labelledby='activation_atlas_tab_label']").hide();
		$("[aria-labelledby='adversarial_tab_label']").hide();
		show_hide_augment_tab();
		$(".hide_when_no_image").hide();
		$(".hide_when_image").show();
	}

	$('[aria-controls="gradient_flow"]').children().show();
	$('[aria-controls="topological_data_analysis"]').children().show();

	hide_empty_tabs("visualization_ribbon");

	return any_conv_visualizations;
}

function _focused_layer_number_input_is_empty () {
	var ae = document.activeElement;

	if (!ae || ae.tagName !== "INPUT" || ae.type !== "number") {
		return false;
	}

	if (!$(ae).closest(".layer_setting").length) {
		return false;
	}

	if ($(ae).hasClass("no_red_bg_when_empty")) {
		return false;
	}

	return $(ae).val() === "";
}

function _has_any_warning () {
	if(_focused_layer_number_input_is_empty()) {
		return true;
	}

	if($("#width").val() == "" || $("#height").val() == "") {
		//wrn("[_has_any_warning] Width or height is empty string, returning from updated_page");
		return true;
	}

	if (disable_show_python_and_create_model) {
		//info("[_has_any_warning] disable_show_python_and_create_model, returning from updated_page");
		return true;
	}

	if (is_setting_config) {
		//info("Currently running is_setting_config, returning from updated_page");
		return true;
	}

	if(has_missing_values) {
		l(language[lang]["not_creating_model_because_values_are_missing"]);
		return true;
	}

	return false;
}

function _reset_prev_layer_data() {
	prev_layer_data = [];
}

function _invalidate_layer_structure_cache() {
	layer_structure_cache = null;
}

async function _maybe_write_latex(no_update_initializers) {
	if (!no_update_math) {
		return await write_model_to_latex_to_page();
	}
	return Promise.resolve(1);
}

async function _write_descriptions_safe() {
	try {
		await write_descriptions();
	} catch (e) {
		wrn(e);
	}
}

function _maybe_show_prediction(no_prediction) {
	if (!no_prediction) {
		show_prediction(1, 1); // await not desired here
	}
}

async function _maybe_predict_handdrawn() {
	if (atrament_data.sketcher && input_shape_is_image()) {
		try {
			await predict_handdrawn();
		} catch (e) {
			if (("" + e).includes("but got array with shape")) {
				var _err = "This may have happened when you change the model input size while prediction. In which case, it is a harmless error.";
				wrn("[updated_page_internal] " + _err);
				l(_err);
			} else {
				throw new Error(e);
			}
		}
	}
}

async function _maybe_update_initializers(no_update_initializers) {
	if (!no_update_initializers) {
		await update_initializers();
	}
}

async function identify_layers_or_error () {
	try {
		await identify_layers();
	} catch (e) {
		var stack = e.stack;
		if(e && e.message) {
			e = e.message;
		}

		err("identify_layers() failed with: " + e + ". Stack: ");
		console.log(stack);
	}
}

function show_or_hide_beginner_or_expert_mode_stuff() {
	if(mode == "beginner") {
		$(".expert_mode_only").hide();
	} else {
		$(".expert_mode_only").show();
	}
	if(typeof update_ribbon_compactness === "function") {
		update_ribbon_compactness();
	}
}

function update_expert_visualization_tabs () {
	var is_expert = mode !== "beginner";

	$("#visualization_tab .expert_visualization_tab").each(function () {
		var $li = $(this);
		var $a = $li.children("a");
		var needs_image = $a.hasClass("hide_when_no_image");

		var has_image = false;
		if (needs_image) {
			try {
				has_image = typeof input_shape_is_image === "function" && input_shape_is_image();
			} catch (e) {
				has_image = false;
			}
		}

		var show = is_expert && (!needs_image || has_image);

		if (show) {
			$li.show();
		} else {
			$li.hide();
		}
	});
}

function show_or_hide_download_with_data() {
	let show = true;
	let messages = [];

	try {
		if (get_loss() !== "categoricalCrossentropy") {
			messages.push(language[lang]["download_with_data_disabled_because_the_loss_is_not_categorical_cross_entropy"]);
			show = false;
		}
		if (!is_classification) {
			messages.push(language[lang]["download_with_data_disabled_because_not_classification_problem"]);
			show = false;
		}
		if (!model) {
			messages.push(language[lang]["download_with_data_disabled_because_no_model"]);
			show = false;
		}
		if (!model?.layers?.length) {
			messages.push(language[lang]["download_with_data_disabled_because_no_layers"]);
			show = false;
		}
		if (model?.layers?.[0]?.input?.shape?.length !== 4) {
			messages.push(`${language[lang]["download_with_data_disabled_input_shape_doesnt_have_four_elements"]}: ${JSON.stringify(model?.layers?.[0]?.input?.shape)}`);
			show = false;
		}
		if (model?.layers?.[model?.layers?.length - 1]?.input?.shape?.length !== 2) {
			messages.push(`${language[lang]["download_with_data_disabled_input_shape_doesnt_have_two_elements"]}: ${JSON.stringify(model?.layers?.[model?.layers?.length - 1]?.input?.shape)}`);
			show = false;
		}

		const merged_msg = messages.join("\n");

		if(merged_msg != last_show_or_hide_msg) {
			if (messages.length) dbg(merged_msg);

			last_show_or_hide_msg = merged_msg;
		}

	} catch (e) {
		wrn((e?.message || e) + ". Disabling 'download with data'-button");
		show = false;
	}

	$("#download_with_data").toggle(show);
}

function set_validation_split(val) {
	assert(typeof(val) == "number" || is_numeric(val), val + " is not an number but " + typeof(number));
	val = parse_int(val);

	l(language[lang]["set_val_split_to"] + val);
	$("#validationSplit").val(val);

	//set_get("validation_split", val);
}

function get_epochs() {
	return parse_int($("#epochs").val());
}

function get_batch_size() {
	return parse_int($("#batchSize").val());
}

function set_batch_size(val) {
	assert(typeof(val) == "number" || is_numeric(val), val + " is not numeric but " + typeof(val));
	val = parse_int(val);

	l(language[lang]["setting_batch_size_to"] + " " + val);
	$("#batchSize").val(val);

	//set_get("batch_size", val);
}

function set_epochs(val) {
	assert(typeof(val) == "number" || is_numeric(val), val + " is not numeric but " + typeof(val));
	val = parse_int(val);
	dbg(`[set_epochs] ${language[lang]["setting_epochs_to"]} ${val}`);
	document.getElementById("epochs").value = val;
	$(document.getElementById("epochs")).trigger("change");

	//set_get("epochs", val);
}

function init_epochs(val) {
	assert(typeof(val) == "number", "init_epochs(" + val + ") is not an integer but " + typeof(val));
	l(language[lang]["initializing_epochs_to"] + " " + val);
	set_epochs(val);
}

async function init_number_of_layers(val) {
	assert(typeof(val) == "number", "init_number_of_layers(" + val + ") is not an integer but " + typeof(val));

	await set_number_of_layers(val);

	await show_layers(val);

	number_of_initialized_layers = val;
	//updated_page();
}

function make_pooling_visual_explanation() { 
	make_pooling_visualizer(".maxpooling_visual_explanation", {poolingType: "max"}); 
	make_pooling_visualizer(".averagepooling_visual_explanation", { poolingType: 'avg' }); 
}

function make_layer_normalization_visual_explanation() {
	window.make_layernorm_visual_explanation('.layernorm_visual_explanation', {
		gridRows: 3,
		gridCols: 3
	});
}

function _make_upsampling_visualizer() {
	make_upsampling_visualizer('.upsampling_visual_explanation', {
		gridSize: 2,
		upFactor: 2,
		maxWidth: 200
	});
}

async function show_visual_explanations(wd) {
	make_conv_visual_explanation();
	make_flatten_visual_explanation();
	make_dense_visual_explanation();
	make_dropout_visual_explanation();
	make_pooling_visual_explanation();
	make_layer_normalization_visual_explanation();
	_make_upsampling_visualizer();
	make_activation_visual_explanation();
	make_conv_transpose_visualizer();
	make_gaussian_noise_visualizer(".gaussiannoise_visualizer");
	make_depthwise_conv_visualizer(".depthwise_conv_visualizer");
	make_separable_conv_visualizer(".separable_conv_visualizer");

	make_reshape_visualizer('.reshape_demo');

	if(wd) {
		await write_descriptions(1);
	}
}

function get_element_xpath(element) {
	assert(typeof(element) == "object", "item is not an object but " + typeof(element));

	var idx = (sib, name) => sib
		? idx(sib.previousElementSibling, name || sib.localName) + (sib.localName == name)
		: 1;
	var segs = elm => !elm || elm.nodeType !== 1
		? [""]
		: elm.id && document.getElementById(elm.id) === elm
			? [`id("${elm.id}")`]
			: [...segs(elm.parentNode), `${elm.localName.toLowerCase()}[${idx(elm)}]`];
	return segs(element).join("/");
}

function reset_photo_gallery() {
	$("#photoscontainer").hide();

	if (typeof _photo_gallery_reset === "function") {
		_photo_gallery_reset();
	} else {
		document.getElementById("photos").innerHTML = "";
	}
}

function remove_confusion_matrix () {
	$("#confusion_matrix").remove();
	$("#confusion_matrix_training").html("");
}

async function dispose_if_exists(element) {
	if(element) {
		await dispose(element);
	}
}

function show_or_hide_photos_depending_on_if_index(index) {
	if(!index) {
		reset_xy_display_data();

		if(input_shape_is_image()) {
			$("#photos").show();
			$("#xy_display_data").hide();
		} else {
			$("#photos").hide();
			$("#xy_display_data").show();
		}
	}
}

function init_download_link() {
	let html = "";
	html = "Download the training data <a alt='Download Training Data as ZIP' href='traindata/zip.php?dataset=" + $("#dataset").val() + "'>here</a>.";
	var d = $("#download_data").html(html).show;
}

async function get_number_of_categories() {
	var training_data_info = await _get_training_data();
	var num = Object.keys(training_data_info).length;
	return num;
}

function hide_prediction_non_image () {
	$("#prediction_non_image").html("").hide();
}

function init_weight_file_list() {
	$("#model_dataset").find("option").remove();

	var chosen_dataset = $("#dataset").val();

	var this_struct = (traindata_struct[chosen_dataset] || {})["weights_file"] || {};

	var weight_files = Object.keys(this_struct);

	for (var weight_idx = 0; weight_idx < weight_files.length; weight_idx++) {
		var new_option = $("<option>", { value: weight_files[weight_idx], text: weight_files[weight_idx] });
		$("#model_dataset").append(new_option);
	}

	hide_dataset_when_only_one();
}

function set_x_file (val) {
	//logt(`Setting X file to ${val}`)
	x_file = val;
}

function set_y_file (val) {
	//logt(`Setting Y file to ${val}`)
	y_file = val;
}

function toggle_items(items, visible) {
	for (var item_idx = 0; item_idx < items.length; item_idx++) {
		var item_name = items[item_idx];
		var target = item_name.endsWith(".parent")
			? $("#" + item_name.replace(/\.parent/, "")).parent()
			: $("#" + item_name);
		visible ? target.show() : target.hide();
	}
}

async function clean_gui() {
	reset_summary();
	await write_descriptions();
}

function change_favicon(path) {
	assert(typeof(path) == "string", "Path for change_favicon(" + path + ") is not a string, but " + typeof(path));

	var link = document.querySelector("link[rel~='icon']");
	if (!link) {
		link = document.createElement("link");
		link.rel = "icon";
		document.getElementsByTagName("head")[0].appendChild(link);
	}
	link.href = path;
}

function favicon_default() {
	change_favicon("favicon.ico");
}

function favicon_spinner() {
	change_favicon("_gui/loading_favicon.gif");
}

async function disable_everything() {
	document.body.style.cursor = "wait";
	$("#layers_container").sortable("disable");
	$("#ribbon,select,input,checkbox,.add_remove_layer_button").prop("disabled", true);
	$(".show_data").prop("disabled", false);
	await write_descriptions();
	await highlight_code();
}

async function enable_everything() {
	document.body.style.cursor = get_cursor_or_none("default");
	$("#layers_container").sortable("enable");
	$("#ribbon,select,input,checkbox,.add_remove_layer_button").prop("disabled", false);
	await write_descriptions();
	await highlight_code();

	disable_everything_in_last_layer_enable_everyone_else_in_beginner_mode();
}

async function set_all_activation_functions_except_last_layer() {
	var chosen_value = $("#set_all_activation_functions_except_last_layer").val();
	l(language[lang]["setting_all_activation_functions_except_last_layer_to"] + " " + chosen_value);
	var keys = Object.keys(activations);
	if (keys.includes(chosen_value)) {
		var activations_setting = $(".activation");
		for (var activations_setting_idx = 0; activations_setting_idx < activations_setting.length - 1; activations_setting_idx++) {
			$(activations_setting[activations_setting_idx]).val(chosen_value).trigger("change");
		}
	}

	$("#set_all_activation_functions_except_last_layer").val("none");

	await updated_page();
}

async function set_all_activation_functions() {
	var chosen_value = $("#set_all_activation_functions").val();
	l(language[lang]["setting_all_activation_functions_to"] + " " + chosen_value);
	var keys = Object.keys(activations);
	if (keys.includes(chosen_value)) {
		$(".activation").val(chosen_value).trigger("change");
	}

	$("#set_all_activation_functions").val("none");

	await updated_page();
}

function last_index(_array) {
	assert(typeof(_array) == "object", "last_index(" + _array + ") is not an _array but " + typeof(_array));
	return _array.length - 1;
}

function enable_symbol(name) {
	assert(typeof(name) == "string", name + " is not a string but " + typeof(name));
	var el = document.getElementById(name);

	typeassert(el, object, "el");
	assert(typeof(el) == "object", "document.getElementById(" + name + ") is not an object");

	el.classList.remove("disabled_symbol");
	el.classList.add("enabled_symbol");
}

function disable_symbol(name) {
	assert(typeof(name) == "string", name + " is not a string but " + typeof(name));

	var el = document.getElementById(name);

	typeassert(el, object, "el");
	assert(typeof(el) == "object", "document.getElementById(" + name + ") is not an object");

	el.classList.remove("enabled_symbol");
	el.classList.add("disabled_symbol");
}

function sources_popup() {
	open_popup("sources_popup");
}

async function manage_download() {
	if(!get_cookie("session_id") === null) {
		await save_model();
	} else {
		open_save_model_dialog();
	}
}

function has_network_name(elem) {
	var name = elem.value;
	$(elem).val(name.replaceAll(/\s/g, ""));
	name = elem.value;

	if(!network_name_is_empty(name)) {
		$.ajax({
			url: "php_files/get_number_of_model_names.php?name=" + name,
			success: function (data) {
				log(data["number"]);
				if(data["number"] == 0) {
					document.getElementById("save_model_msg").innerHTML = "";
				} else {
					color_msg_red("save_model_msg");
					document.getElementById("save_model_msg").innerText = "Please choose a different network name. There is already a network with this name.";
				}
			}
		});
	}
}

function color_msg_green(id) {
	document.getElementById(id).style = "background-color: green";
}

function color_msg_red(id) {
	document.getElementById(id).style = "background-color: red";
}

function network_name_is_empty(name) {
	typeassert(name, string, "name");

	if(name.match(/^ *$/) || (name == "")) {
		return true;
	} else {
		return false;
	}
}

function open_save_model_dialog() {
	open_popup("save_model_dialog");
}

function open_upload_dialog() {
	open_popup("upload_dialog");
}

async function upload_model(evt) {
	let files = evt.target.files;

	let f = files[0];

	let reader = new FileReader();

	// Closure to capture the file information.
	reader.onload = (function (theFile) {
		return async function (e) {
			await wait_for_updated_page(3);

			uploaded_model = e.target.result;

			try {
				await set_config();
			} catch (e) {
				if(Object.keys(e).includes("message")) {
					e = e.message;
				}

				err("[upload_model] " + e);
			}
			is_setting_config = false;

			remove_overlay();
		};
	})(f);

	reader.readAsText(f);
}

async function upload_weights(evt) {
	let files = evt.target.files;

	let f = files[0];

	let reader = new FileReader();

	// Closure to capture the file information.
	reader.onload = (() => function (theFile) {
		return function (e) {

		};
	})(f);

	reader.readAsText(f);

	var modelUpload = document.getElementById("upload_model");
	var weightsUpload = document.getElementById("upload_weights");

	model = await loadLayersModel(iobrowserFiles([modelUpload.files[0], weightsUpload.files[0]]));

	$("#predictcontainer").show();
	$("a[href=\"#predict_tab\"]").click();

	await repredict();
}

async function get_custom_tensor_string_x (evt) {
	if(debug_custom_tensor_x == "") {
		return evt.target.files[0].text();
	}

	return debug_custom_tensor_x;
}

async function get_custom_tensor_string_y (evt) {
	if(debug_custom_tensor_y == "") {
		return evt.target.files[0].text();
	}

	return debug_custom_tensor_y;
}

function get_chosen_dataset() {
	var val = $("#model_dataset").val();
	if (!val) {
		val = $("#dataset").val();
	}
	return val;
}

function attr_change_name(elem, attr, new_attr) {
	var data = $(elem).attr(attr);
	$(elem).attr(new_attr, data);
	$(elem).removeAttr(attr);
}

function is_hidden_or_has_hidden_parent(element) {
	if ($(element).css("display") == "none") {
		return true;
	}

	var parents = $(element).parents();

	for (var parent_idx = 0; parent_idx < parents.length; parent_idx++) {
		if ($(parents[parent_idx]).css("display") == "none") {
			return true;
		}
	}

	return false;
}

function auto_adjust_number_of_neurons(n) {
	if ($("#auto_adjust_number_of_neurons").is(":checked")) {
		var last_layer_type = $($(".layer_type")[$(".layer_type").length - 1]).val();

		if (last_layer_type == "dense") {
			var original_no_update_math = no_update_math;
			no_update_math = true;
			click_on_graphs = 0;
			if(n != $($(".layer_setting")[$(".layer_setting").length - 1]).find(".units").val()) {
				$($(".layer_setting")[$(".layer_setting").length - 1]).find(".units").val(n).trigger("change");
			}
			no_update_math = original_no_update_math;
		} else {
			log(language[lang]["last_layer_not_dense"]);
		}
	}
}

// last_shape_layer_warning runs on a 1 s interval. Blindly calling
// $("#last_layer_shape_warning").html("") every tick — even when the content is
// already empty — invalidates the DOM and forces a reflow of the (expensive,
// especially 1-layer) page layout. Only write when the content actually
// changes.
function _set_last_layer_shape_warning_html (html) {
	var el = document.getElementById("last_layer_shape_warning");
	if (el && (el.innerHTML || "") !== html) {
		el.innerHTML = html;
	}
}

async function last_shape_layer_warning() {
	if ($("#data_origin").val() == "image") {
		if (!model) {
			log("last_layer_shape_warning is waiting for the model...");
			await wait_for_model();
		}

		if (model.outputShape.length == 2) {
			delete_custom_drawing_layer();
			_set_last_layer_shape_warning_html("");
		} else {
			if (model.outputShape.length != 4) {
				var n = $(".own_image_label").length;
				_set_last_layer_shape_warning_html("<h3>" + language[lang]["last_layer_shape_warning"].replace("{n}", n) + "</h3>");
			} else {
				_set_last_layer_shape_warning_html("");

				await ensure_custom_image_layers();

				set_loss_and_metric_if_not_already_set("meanSquaredError");

				await change_last_responsible_layer_for_image_output();

				$("#validationSplit").val(0);
			}
		}
	} else {
		_set_last_layer_shape_warning_html("");
	}

	set_is_classification();
}

function set_shown_advanced(shown) {
	for (var shown_idx = 0; shown_idx < shown.length; shown_idx++) {
		if (shown[shown_idx]) {
			$($(".layer_options_internal")[shown_idx]).css("display", "table-row-group");
		} else {
			$($(".layer_options_internal")[shown_idx]).css("display", "none");
		}
	}
}

function tensor_print_to_string(_tensor) {
	if(!debug) {
		return "Set variable debug to true to enable tensor printing";
	}

	return _tensor_print_to_string(_tensor);
}

function _tensor_print_to_string (_tensor) {
	try {
		var logBackup = console.log;
		var logMessages = [];

		console.log = function () {
			logMessages.push.apply(logMessages, arguments);
		};

		_tensor.print(1);

		console.log = logBackup;

		return logMessages.join("\n");
	} catch (e) {
		if(("" + e).includes("Error: Tensor is disposed")) {
			dbg("[_tensor_print_to_string] tensor to be printed was already disposed");
		} else {
			err("[_tensor_print_to_string] _tensor_print_to_string failed:", e);

		}
		return "<span class='error_msg'>Error getting tensor as string</span>";
	}
}

function contains_convolution() {
	var number_of_layers = get_number_of_layers();
	for (var j = 0; j < number_of_layers; j++) {
		var layer_type = $($(".layer_type")[j]).val();

		if (layer_type.includes("conv")) {
			return true;
		}
	}

	return false;
}

async function write_error(e, fn, hide_swal) {
	if (e) {
		var msg = e;

		if(Object.keys(e).includes("message")) {
			msg = e.message;
		}

		msg = "" + msg;
		var explanation = explain_error_msg(msg);
		var log_msg = msg;
		var swal_html = _escape_html(msg);

		if (explanation) {
			log_msg = msg + " " + explanation.replace(/<br\s*\/?>/gi, " ");
			swal_html = swal_html + "\n<br><br>\n" + explanation;
		}

		$(".train_neural_network_button").html("<span class='TRANSLATEME_start_training'></span>").removeClass("stop_training").addClass("start_training");
		$(".retrain_neural_network_button").html("<span class='TRANSLATEME_start_training_from_scratch'></span>").removeClass("stop_training").addClass("start_training");

		await update_translations();
		await write_descriptions();
		err("[write_error] "+ log_msg);
		console.trace();

		if(!hide_swal) {
			Swal.fire({
				icon: "error",
				title: language[lang]["oops"],
				html: swal_html
			});
		} else {
			l(msg);
		}

		await send_bug_report();
	} else {
		$("#error").html(language[lang]["no_error_something_wrong"]).show().parent().hide();
	}

	if(typeof(fn) == "function") {
		fn();
	}

	await enable_everything();
	await write_descriptions();
}

async function hide_error() {
	$("#error").html("").hide().parent().hide();
	await enable_everything();
	await write_descriptions();
}

function get_layer_regularizer_config(layer_nr, regularizer_type) {
	assert(valid_initializer_types.includes(regularizer_type), "insert_regularizer_trs(layer_nr, " + regularizer_type + ") is not a valid regularizer_type (2nd option)");
	assert(typeof(layer_nr) == "number", `get_layer_regularizer_config(${layer_nr}, ${regularizer_type}), layer_nr is not an integer but ${typeof(layer_nr)}`);

	var starts_with_string = regularizer_type + "_regularizer_";

	var this_regularizer_options = $($(".layer_setting")[layer_nr]).find("." + regularizer_type + "_regularizer_tr").find(".input_data");

	var option_hash = {};

	for (var regularizer_idx = 0; regularizer_idx < this_regularizer_options.length; regularizer_idx++) {
		var this_option = this_regularizer_options[regularizer_idx];
		var classList = this_option?.className?.split(/\s+/);

		if(classList) {
			for (var j = 0; j < classList.length; j++) {
				if (classList[j].startsWith(starts_with_string)) {
					var option_name = classList[j];
					option_name = option_name.replace(starts_with_string, "");
					var value = get_item_value(layer_nr, classList[j]);

					if (looks_like_number(value)) {
						value = parse_float(value);
					}

					if (value != "") {
						option_hash[option_name] = value;
					}
				}
			}
		} else {
			err(`classList was empty`);
		}
	}

	return option_hash;
}

function set_this_option_or_error (this_option) {
	if(this_option.type == "number") {
		wrn("Wrong value for element, using default = 1");
		$(this_option).val(1);
	} else {
		err("ERROR in ", this_option);
	}
}

function allow_training() {
	if (_allow_training()) {
		enable_train();
	} else {
		disable_train();
	}
}

function _allow_training() {
	if(has_missing_values) {
		return false;
	}

	if(has_zero_output_shape) {
		return false;
	}

	var data_origin = $("#data_origin").val();

	if (data_origin == "default") {
		return true;
	}

	data_origin = $("#data_origin").val();
	if (data_origin == "image") {
		var number_of_training_images = $(".own_images").children().length;
		if (number_of_training_images) {
			return true;
		} else {
			return false;
		}
	} else if (data_origin == "csv") {
		return csv_allow_training;
	} else if (data_origin == "tensordata") {
		if (special_reason_disable_training) {
			return false;
		} else {
			if (x_file && y_file) {
				return true;
			} else {
				return false;
			}
		}
	}

}

async function show_layer_view() {
	$("#layers_container_left").show();
	$(".descriptions_of_layers").show();
	await write_descriptions();
	$("#toggle_layer_view_button").html("<img class='invert_in_dark_mode' src='_gui/maximize.svg' width=20 />");
}

function hide_layer_view () {
	$("#layers_container_left").hide();
	$(".descriptions_of_layers").hide();
	$("#toggle_layer_view_button").html("<img class='invert_in_dark_mode' src='_gui/minimize.svg' width=20 />");
}

async function toggle_layer_view() {
	if (is_hidden_or_has_hidden_parent($("#layers_container_left"))) {
		await show_layer_view();
	} else {
		hide_layer_view();
	}

	await write_descriptions();

	await restart_fcnn();
}

// Returns: old parent div
function move_element_to_another_div(element, new_element_id) {
	var old_parent = $(element).parent();

	$(element).detach().appendTo(new_element_id);

	return old_parent;
}

function allow_edit_input_shape() {
	if ($("#auto_input_shape").is(":checked")) {
		dbg("[allow_edit] " + language[lang]["input_shape_is_read_only"]);
		$("#inputShape").attr("readonly", true);
	} else {
		dbg("[allow_edit] " + language[lang]["input_shape_is_writable"]);
		$("#inputShape").attr("readonly", false);
	}
}

function show_ribbon() {
	if (is_mobile_view()) {
		mobile_open_panel('dataset');
		return;
	}
	$("#ribbon").show();
	$("#ribbon_shower").hide();
	$("#status_bar").show();
	update_status_bar_log_tooltip();
	update_ribbon_compactness();
}

function hide_ribbon() {
	if (is_mobile_view()) {
		mobile_close_all();
		return;
	}
	$("#ribbon").hide();
	$("#ribbon_shower").show();
	$("#status_bar").hide();

	close_all_popups();
	close_ribbon_more_menu();
}

function toggle_ribbon_and_status_bar() {
	if($("#ribbon").is(":visible")) {
		hide_ribbon();
	} else {
		show_ribbon();
	}
}

/* ============================================================
   MOBILE UI FUNCTIONS
   Bottom nav, slide-up panels, layers drawer
   ============================================================ */

var _mobile_current_panel = null;
var _mobile_drawer_open = false;

function is_mobile_view() {
	return window.innerWidth <= 1100;
}

function mobile_open_panel(panel_name) {
	if (!is_mobile_view()) return;

	// TOGGLE: if same panel is already open, close it
	if (_mobile_current_panel === panel_name) {
		mobile_close_all();
		return;
	}

	// Close any open panel first
	mobile_close_all();
	mobile_close_drawer();

	var panel = document.getElementById('mobile_panel_' + panel_name);
	var overlay = document.getElementById('mobile_overlay');
	if (!panel || !overlay) return;

	overlay.style.display = 'block';
	panel.classList.add('open');

	// Force reflow then animate
	void panel.offsetHeight;
	overlay.classList.add('visible');

	_mobile_current_panel = panel_name;

	// Sync mobile controls with current ribbon values
	if (panel_name === 'dataset') {
		_sync_mobile_dataset_panel();
	} else if (panel_name === 'settings') {
		_sync_mobile_settings_panel();
	}

	// Highlight active nav item
	mobile_set_active_nav('mobile_nav_' + panel_name);
}

function mobile_close_all() {
	var panels = document.querySelectorAll('.mobile-panel');
	var overlay = document.getElementById('mobile_overlay');

	panels.forEach(function(p) {
		p.classList.remove('open');
	});

	if (overlay) {
		overlay.classList.remove('visible');
		setTimeout(function() {
			if (!overlay.classList.contains('visible')) {
				overlay.style.display = 'none';
			}
		}, 350);
	}

	_mobile_current_panel = null;
	mobile_clear_active_nav();
}

function mobile_toggle_drawer() {
	if (!is_mobile_view()) return;

	// TOGGLE: if already open, close it
	if (_mobile_drawer_open) {
		mobile_close_drawer();
		return;
	}

	// Close any open panels first
	mobile_close_all();

	var drawer = document.getElementById('layers_container_left');
	var drawer_overlay = document.getElementById('mobile_drawer_overlay');

	if (!drawer) return;

	drawer_overlay.style.display = 'block';
	void drawer.offsetHeight;
	drawer_overlay.classList.add('visible');
	drawer.classList.add('drawer-open');

	_mobile_drawer_open = true;

	// Update descriptions AFTER the drawer slide-in transition (0.35s) so
	// layer offsets are read while the drawer is fully open.
	setTimeout(function () {
		if (typeof write_descriptions === 'function') {
			write_descriptions(1); // await not possible here
		}
	}, 380);
	mobile_set_active_nav('mobile_nav_layers');
}

function mobile_close_drawer() {
	var drawer = document.getElementById('layers_container_left');
	var drawer_overlay = document.getElementById('mobile_drawer_overlay');

	if (drawer) {
		drawer.classList.remove('drawer-open');
	}

	if (drawer_overlay) {
		drawer_overlay.classList.remove('visible');
		setTimeout(function() {
			if (!drawer_overlay.classList.contains('visible')) {
				drawer_overlay.style.display = 'none';
			}
		}, 350);
	}

	_mobile_drawer_open = false;
	mobile_clear_active_nav();

	// Descriptions only make sense next to the open drawer
	if(typeof write_descriptions === "function") {
		write_descriptions(1); // await not possible here
	}
}

function mobile_open_tab(label) {
	if (!is_mobile_view()) return;

	mobile_close_all();
	mobile_close_drawer();

	if (typeof show_tab_label === "function") {
		show_tab_label(label, 1);
	}
}

function mobile_train_action() {
	if (!is_mobile_view()) return;

	mobile_close_all();
	mobile_close_drawer();

	// Toggle training
	if (typeof train_neural_network === 'function') {
		train_neural_network(); // await not possible
	}

	// Visual feedback
	var trainBtn = document.getElementById('mobile_nav_train');
	if (trainBtn) {
		trainBtn.classList.add('training');
		setTimeout(function() {
			trainBtn.classList.remove('training');
		}, 2000);
	}
}

function mobile_set_active_nav(id) {
	mobile_clear_active_nav();
	var el = document.getElementById(id);
	if (el) {
		el.classList.add('active');
	}
}

function mobile_clear_active_nav() {
	var items = document.querySelectorAll('.mobile-nav-item');
	items.forEach(function(item) {
		item.classList.remove('active');
	});
}

/* Sync mobile panel controls with actual ribbon values */
function _sync_mobile_dataset_panel() {
	var ds = document.getElementById('mobile_dataset');
	var ds_ribbon = document.getElementById('dataset');
	if (ds && ds_ribbon) {
		// Copy options
		if (ds.options.length !== ds_ribbon.options.length) {
			ds.innerHTML = ds_ribbon.innerHTML;
		}
		ds.value = ds_ribbon.value;
	}

	var md = document.getElementById('mobile_model_dataset');
	var md_ribbon = document.getElementById('model_dataset');
	if (md && md_ribbon) {
		if (md.options.length !== md_ribbon.options.length) {
			md.innerHTML = md_ribbon.innerHTML;
		}
		md.value = md_ribbon.value;
	}

	var do_ = document.getElementById('mobile_data_origin');
	var do_ribbon = document.getElementById('data_origin');
	if (do_ && do_ribbon) {
		if (do_.options.length !== do_ribbon.options.length) {
			do_.innerHTML = do_ribbon.innerHTML;
		}
		do_.value = do_ribbon.value;
	}

	// Sync hyperparameters
	var epochs = document.getElementById('mobile_epochs');
	var epochs_ribbon = document.getElementById('epochs');
	if (epochs && epochs_ribbon) epochs.value = epochs_ribbon.value;

	var bs = document.getElementById('mobile_batchSize');
	var bs_ribbon = document.getElementById('batchSize');
	if (bs && bs_ribbon) bs.value = bs_ribbon.value;

	var vs = document.getElementById('mobile_validationSplit');
	var vs_ribbon = document.getElementById('validationSplit');
	if (vs && vs_ribbon) vs.value = vs_ribbon.value;

	var runs = document.getElementById('mobile_number_of_runs');
	var runs_ribbon = document.getElementById('number_of_runs');
	if (runs && runs_ribbon) runs.value = runs_ribbon.value;

	// Image options
	var height = document.getElementById('mobile_height');
	var height_ribbon = document.getElementById('height');
	if (height && height_ribbon) height.value = height_ribbon.value;

	var width = document.getElementById('mobile_width');
	var width_ribbon = document.getElementById('width');
	if (width && width_ribbon) width.value = width_ribbon.value;

	var maxf = document.getElementById('mobile_max_number_of_files_per_category');
	var maxf_ribbon = document.getElementById('max_number_of_files_per_category');
	if (maxf && maxf_ribbon) maxf.value = maxf_ribbon.value;

	var ar = document.getElementById('mobile_augment_rotate_images');
	var ar_ribbon = document.getElementById('augment_rotate_images');
	if (ar && ar_ribbon) ar.checked = ar_ribbon.checked;

	var nr = document.getElementById('mobile_number_of_rotations');
	var nr_ribbon = document.getElementById('number_of_rotations');
	if (nr && nr_ribbon) nr.value = nr_ribbon.value;

	var ai = document.getElementById('mobile_augment_invert_images');
	var ai_ribbon = document.getElementById('augment_invert_images');
	if (ai && ai_ribbon) ai.checked = ai_ribbon.checked;

	var fl = document.getElementById('mobile_augment_flip_left_right');
	var fl_ribbon = document.getElementById('augment_flip_left_right');
	if (fl && fl_ribbon) fl.checked = fl_ribbon.checked;

	_sync_mobile_check('mobile_augment_brightness', 'augment_brightness');
	_sync_mobile_value('mobile_augment_brightness_amount', 'augment_brightness_amount');
	_sync_mobile_check('mobile_augment_contrast', 'augment_contrast');
	_sync_mobile_value('mobile_augment_contrast_amount', 'augment_contrast_amount');
	_sync_mobile_check('mobile_augment_saturation', 'augment_saturation');
	_sync_mobile_value('mobile_augment_saturation_amount', 'augment_saturation_amount');
	_sync_mobile_check('mobile_augment_grayscale', 'augment_grayscale');
	_sync_mobile_check('mobile_augment_noise', 'augment_noise');
	_sync_mobile_value('mobile_augment_noise_amount', 'augment_noise_amount');

	// The augmentation section is always available; only the individual
	// options decide whether images are augmented.
	var augSection = document.getElementById('mobile_augmentation_section');
	if (augSection) augSection.style.display = '';

	// Training extras
	var jt = document.getElementById('mobile_jump_to_interesting_tab');
	var jt_ribbon = document.getElementById('jump_to_interesting_tab');
	if (jt && jt_ribbon) jt.checked = jt_ribbon.checked;

	var db = document.getElementById('mobile_divide_by');
	var db_ribbon = document.getElementById('divide_by');
	if (db && db_ribbon) db.value = db_ribbon.value;
}

/* Render the per-optimizer parameter inputs (LR, momentum, rho, ...)
   into the mobile settings panel, mirroring the hidden desktop inputs
   inside `#X_metadata` so values stay in await sync with get_model_data(). */
function _render_mobile_optimizer_params() {
	var container = document.getElementById('mobile_optimizer_params');
	if (!container) return;

	var type = (typeof get_optimizer === 'function') ? get_optimizer() : '';
	var source = type ? document.getElementById(type + '_metadata') : null;

	if (!source) {
		container.innerHTML = '';
		return;
	}

	var sourceInputs = source.querySelectorAll('input.optimizer_metadata_input');
	var html = '';

	sourceInputs.forEach(function(src) {
		var desktopId = src.id;
		if (!desktopId) return;

		// Map desktop id (e.g. "learningRate_sgd") to a TRANSLATEME key
		// (e.g. "learning_rate"). Strip the trailing "_<optimizer>" first.
		var underscoreIdx = desktopId.lastIndexOf('_');
		var camelBase = underscoreIdx >= 0 ? desktopId.substring(0, underscoreIdx) : desktopId;
		var labelKey = camelBase.replace(/([A-Z])/g, '_$1').toLowerCase();

		var min = src.getAttribute('min');
		var max = src.getAttribute('max');
		var step = src.getAttribute('step') || '0.000001';
		var value = (src.value !== undefined && src.value !== null) ? src.value : '';

		var attrs = ' type="number" step="' + step + '" value="' + String(value).replace(/"/g, '&quot;') + '"';
		if (min !== null) attrs += ' min="' + min + '"';
		if (max !== null) attrs += ' max="' + max + '"';

		// Writing the value back to the hidden desktop input and triggering
		// its `change` event makes the existing set_optimizer_metadata_input_change
		// handler refresh the model via updated_page().
		var onchange = "$('#" + desktopId + "').val(this.value).trigger('change');";

		html += '<div class="mobile-panel-row">';
		html += '<span class="mobile-panel-label"><span class="TRANSLATEME_' + labelKey + '"></span></span>';
		html += '<div class="mobile-panel-control">';
		html += '<input id="mobile_' + desktopId + '"' + attrs + ' onchange="' + onchange + '">';
		html += '</div>';
		html += '</div>';
	});

	container.innerHTML = html;
}

function _sync_mobile_settings_panel() {
	// Mode
	var modeEl = document.getElementById('mobile_mode');
	if (modeEl) {
		if ($('#expert').is(':checked')) {
			modeEl.value = 'expert';
		} else {
			modeEl.value = 'beginner';
		}
	}

	// Theme
	var themeEl = document.getElementById('mobile_theme');
	var themeRibbon = document.getElementById('theme_choser');
	if (themeEl && themeRibbon) {
		themeEl.value = themeRibbon.value;
	}

	// Backend (CPU / WebGL)
	var backendEl = document.getElementById('mobile_backend');
	if (backendEl) {
		var currentBackend = get_backend();
		if (currentBackend) {
			backendEl.value = currentBackend;
		}
	}

	// Loss
	var lossEl = document.getElementById('mobile_loss');
	var lossRibbon = document.getElementById('loss');
	if (lossEl && lossRibbon) {
		if (lossEl.options.length !== lossRibbon.options.length) {
			lossEl.innerHTML = lossRibbon.innerHTML;
		}
		lossEl.value = lossRibbon.value;
	}

	// Metric
	var metricEl = document.getElementById('mobile_metric');
	var metricRibbon = document.getElementById('metric');
	if (metricEl && metricRibbon) {
		if (metricEl.options.length !== metricRibbon.options.length) {
			metricEl.innerHTML = metricRibbon.innerHTML;
		}
		metricEl.value = metricRibbon.value;
	}

	// Optimizer
	var optEl = document.getElementById('mobile_optimizer');
	var optRibbon = document.getElementById('optimizer');
	if (optEl && optRibbon) {
		if (optEl.options.length !== optRibbon.options.length) {
			optEl.innerHTML = optRibbon.innerHTML;
		}
		optEl.value = optRibbon.value;
	}

	// Weights / shuffle / resize
	var shuffleEl = document.getElementById('mobile_shuffle_before_each_epoch');
	var shuffleRibbon = document.getElementById('shuffle_before_each_epoch');
	if (shuffleEl && shuffleRibbon) shuffleEl.checked = shuffleRibbon.checked;

	var tfdbgEl = document.getElementById('mobile_enable_tf_debug');
	var tfdbgRibbon = document.getElementById('enable_tf_debug');
	if (tfdbgEl && tfdbgRibbon) {
		tfdbgEl.checked = tfdbgRibbon.checked;
		tfdbgEl.disabled = tfdbgRibbon.disabled;
	}

	var rmEl = document.getElementById('mobile_default_resize_method');
	var rmRibbon = document.getElementById('default_resize_method');
	if (rmEl && rmRibbon) rmEl.value = rmRibbon.value;

	// Set all initializers
	_sync_mobile_select_from_ribbon('mobile_set_all_kernel_initializers', 'set_all_kernel_initializers');
	_sync_mobile_select_from_ribbon('mobile_set_all_bias_initializers', 'set_all_bias_initializers');
	_sync_mobile_select_from_ribbon('mobile_set_all_activation_functions', 'set_all_activation_functions');
	_sync_mobile_select_from_ribbon('mobile_set_all_activation_functions_except_last_layer', 'set_all_activation_functions_except_last_layer');

	var initTypeEl = document.getElementById('mobile_change_initializers_selector');
	var initTypeRibbon = document.getElementById('change_initializers_selector');
	if (initTypeEl && initTypeRibbon) initTypeEl.value = initTypeRibbon.value;

	['mean','value','distribution','mode','scale','maxval','minval','stddev','seed'].forEach(function(k) {
		var m = document.getElementById('mobile_set_all_initializers_value_' + k);
		var r = document.getElementById('set_all_initializers_value_' + k);
		if (m && r) m.value = r.value;
	});

	// Keep the dynamic sub-rows visible on mobile in sync with the desktop.
	// Desktop `change_all_initializers` shows rows via the class
	// `set_all_initializers_<k>`; we mirror the visibility here.
	['mean','value','distribution','mode','scale','maxval','minval','stddev','seed'].forEach(function(k) {
		var r = document.getElementById('set_all_initializers_value_' + k);
		if (!r) return;
		var visible = window.getComputedStyle(r.closest('tr')).display !== 'none';
		var mr = document.querySelector('.mobile_set_all_initializers_tr.set_all_initializers_' + k);
		if (mr) mr.style.display = visible ? '' : 'none';
	});

	// Visualization
	_sync_mobile_value('mobile_max_activation_iterations', 'max_activation_iterations');
	_sync_mobile_value('mobile_max_activation_lr', 'max_activation_lr');
	_sync_mobile_value('mobile_max_activated_neuron_image_size', 'max_activated_neuron_image_size');
	_sync_mobile_value('mobile_max_neurons_fcnn', 'max_neurons_fcnn');
	_sync_mobile_value('mobile_min_time_between_batch_plots', 'min_time_between_batch_plots');
	_sync_mobile_value('mobile_max_number_of_images_in_grid', 'max_number_of_images_in_grid');
	_sync_mobile_value('mobile_pixel_size', 'pixel_size');
	_sync_mobile_value('mobile_kernel_pixel_size', 'kernel_pixel_size');

	_sync_mobile_check('mobile_show_bars_instead_of_numbers', 'show_bars_instead_of_numbers');
	_sync_mobile_check('mobile_visualize_images_in_grid', 'visualize_images_in_grid');
	_sync_mobile_check('mobile_show_raw_data', 'show_raw_data');
	_sync_mobile_check('mobile_show_input_layer_fcnn', 'show_input_layer_fcnn');

	_render_mobile_optimizer_params();
}

function _sync_mobile_value(mobileId, ribbonId) {
	var m = document.getElementById(mobileId);
	var r = document.getElementById(ribbonId);
	if (m && r) m.value = r.value;
}

function _sync_mobile_check(mobileId, ribbonId) {
	var m = document.getElementById(mobileId);
	var r = document.getElementById(ribbonId);
	if (m && r) m.checked = r.checked;
}

function _sync_mobile_select_from_ribbon(mobileId, ribbonId) {
	var m = document.getElementById(mobileId);
	var r = document.getElementById(ribbonId);
	if (!m || !r) return;
	if (m.options.length !== r.options.length) {
		m.innerHTML = r.innerHTML;
	}
	m.value = r.value;
}

/* Override show_ribbon / hide_ribbon for mobile */
var _orig_show_ribbon = typeof show_ribbon === 'function' ? show_ribbon : null;
var _orig_hide_ribbon = typeof hide_ribbon === 'function' ? hide_ribbon : null;

function human_readable_time(seconds, start="", end="") {
	if (!seconds) {
		return language[lang]["one_second"];
	}

	seconds = parse_int(seconds);

	if(seconds > 86400 * 365) {
		var params = [];
		if(start != "") {
			params.push("Start:");
			params.push(start);
		}

		if(end != "") {
			params.push("End:");
			params.push(end);
		}

		wrn("[human_readable_time] Seconds is very large:", seconds, "Please check the source of that", params);
		console.trace();

		return null;
	}

	var levels = [
		[Math.floor(seconds / 31536000), language[lang]["years"]],
		[Math.floor((seconds % 31536000) / 86400), language[lang]["days"]],
		[Math.floor(((seconds % 31536000) % 86400) / 3600), language[lang]["hours"]],
		[Math.floor((((seconds % 31536000) % 86400) % 3600) / 60), language[lang]["minutes"]],
		[(((seconds % 31536000) % 86400) % 3600) % 60, language[lang]["seconds"]],
	];

	var returntext = "";

	if (levels[0][0] !== 0) {
		returntext += levels[0][0] + " " + (levels[0][0] === 1 ? levels[0][1].substr(0, levels[0][1].length - 1) : levels[0][1]);
	}

	if (levels[1][0] !== 0) {
		if (returntext) {
			returntext += ", ";
		}
		returntext += levels[1][0] + " " + (levels[1][0] === 1 ? levels[1][1].substr(0, levels[1][1].length - 1) : levels[1][1]);
	}

	if (levels[2][0] !== 0) {
		if (returntext) {
			returntext += ", ";
		}
		returntext += levels[2][0] + " " + (levels[2][0] === 1 ? levels[2][1].substr(0, levels[2][1].length - 1) : levels[2][1]);
	}

	if (levels[3][0] !== 0) {
		if (returntext) {
			returntext += ", ";
		}
		returntext += levels[3][0] + " " + (levels[3][0] === 1 ? levels[3][1].substr(0, levels[3][1].length - 1) : levels[3][1]);
	}

	if (levels[4][0] !== 0) {
		if (returntext) {
			returntext += ", ";
		}
		returntext += levels[4][0] + " " + (levels[4][0] === 1 ? levels[4][1].substr(0, levels[4][1].length - 1) : levels[4][1]);
	}

	return returntext;
}

async function get_layers_container_md5() {
	await delay(1);
	var layers_container_str = "";
	$("#layers_container").find("select,input,checkbox").each(function (i, x) {
		x = $(x);
		layers_container_str += x.attr("class") + "=" + x.val() + ";;;";
	});

	var res = await md5(layers_container_str);

	return res;
}

function hide_tab_label(label) {
	assert(typeof(label) == "string", "label is not a string");

	$("#" + label).parent().hide();
	var children = $("#" + label).parent().parent().children();

	var currently_selected = null;
	var first_displayable = null;

	for (var child_idx = 0; child_idx <= children.length; child_idx++) {
		if (!currently_selected && $(children[child_idx]).attr("aria-expanded") == "true") {
			currently_selected = children[child_idx];
		}

		if (!first_displayable && $(children[child_idx]).css("display") != "none") {
			first_displayable = children[child_idx];
		}
	}

	if (first_displayable && is_hidden_or_has_hidden_parent(currently_selected)) {
		$($(first_displayable).children()[0]).click();
	}

	try {
		update_translations(); // await not possible
	} catch (e) {
		err(e);
	}
}

function tab_already_open (to_open) {
	var is_already_open = 0;

	$(".ui-state-active").each((i, e) => {
		if(is_already_open) {
			return;
		}
		var href = $(e).is(":visible") && $($(e).children()[0]).prop("href").replace(/.*#/, "");
		var id = $(e).is(":visible") && $($(e).children()[0]).prop("id");

		if(href == to_open || id == to_open) {
			is_already_open = 1;
		}

		if(!$("#" + href).is(":visible")) {
			is_already_open = 0;
		}
	});

	return is_already_open;
}

function show_specific_tab_content (label) {
	$("#right_side").find(".ui-tab").each((i, e) => {
		var href = $(e).find("a").attr("href").replace(/.*#/, "");
		var id = $(e).find("a").attr("id").replace(/.*#/, "");
		if(href == label || id == label) {
			$("#" + href).show();
		} else {
			$("#" + href).hide();
		}
	});
}

function show_tab_label(label, click=0) {
	assert(typeof(label) == "string", "label is not a string");

	var auto_skip_click = label == "math_tab_label" && tab_already_open(label);

	var $item = $("#" + label);
	assert($item && $item.length == 1, "Invalid or double $item for label " + label);

	$item.show().parent().show();

	if(click && !auto_skip_click) {
		$item.trigger("click");
	}

	update_translations(); // await not possible
}

function copy_options () {
	var selects = $(".copy_options");
	for (var select_idx = 0; select_idx < selects.length; select_idx ++) {
		var sink = $(selects[select_idx]);
		var sink_id = sink.attr("id");

		var origin = $("#" + $(selects[select_idx]).data("from_and_to"));
		var origin_id = origin.attr("id");

		sink.html("");

		var options = $("#" + origin_id + " > option").clone();
		sink.append(options);

		sink.change(function (o, s) {
			return function (e) {
				$("#" + o).val($("#" + s).val()).trigger("change");
				copy_options();
				$("#" + s).val($("#" + o).val());
			};
		}(origin_id, sink_id));
	}

}

function copy_values() {
	var inputs = $(".copy_values");
	for (var input_idx = 0; input_idx < inputs.length; input_idx++) {
		var sink = $(inputs[input_idx]);
		var origin = $("#" + $(inputs[input_idx]).data("from_and_to"));
		$(sink).val(origin.val());

		var possible_values = ["min", "max", "step"];

		for (var j = 0; j < possible_values.length; j++) {
			if(origin.attr(possible_values[j])) {
				sink.attr(possible_values[j], origin.attr(possible_values[j]));
			}
		}

		var origin_id = origin.attr("id");
		var sink_id = sink.attr("id");

		sink.change(function(o, s){
			return function(e){
				$("#" + o).val($("#" + s).val());
			};
		}(origin_id, sink_id));

	}

}

function real_width(obj) {
	try {
		var clone = obj.clone();
		clone.css("visibility","hidden");
		$("body").append(clone);
		var w = clone.outerWidth();
		clone.remove();
		return w;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		assert(false, e);
	}
}

function real_height(obj) {
	try {
		var h = obj.outerHeight();
		return h;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		assert(false, e);
	}
}

function update_status_bar_log_tooltip() {
	var el = document.getElementById("status_bar_log");
	if (!el) {
		return;
	}

	var text = el.textContent.trim();
	if (text && el.scrollWidth > el.clientWidth + 1) {
		el.setAttribute("title", text);
	} else {
		el.removeAttribute("title");
	}
}

var _status_bar_log_tooltip_scheduled = false;

function schedule_status_bar_log_tooltip_update() {
	if (_status_bar_log_tooltip_scheduled) {
		return;
	}

	_status_bar_log_tooltip_scheduled = true;

	var run = function () {
		_status_bar_log_tooltip_scheduled = false;
		update_status_bar_log_tooltip();
	};

	if (typeof requestAnimationFrame === "function") {
		requestAnimationFrame(run);
	} else {
		setTimeout(run, 0);
	}
}

$(document).ready(function () {
	$(document).on("mouseenter", "#status_bar_log", update_status_bar_log_tooltip);
	window.addEventListener("resize", update_status_bar_log_tooltip);
});

function l(msg) {
	msg = "" + msg;

	if(!msg) {
		dbg("[l] msg is empty");
		return;
	}

	if(msg == "[object Object]") {
		log("[object Object] found:");
		console.log(msg);
		console.trace();
	}

	try {
		if(last_l != msg) {
			var _load_time = new Date().toLocaleString();
			_load_time = _load_time.replace(/ GMT.*/, "");
			msg = ("" + msg).replace(/^(Error:\s*)+/, "Error: ");
			$("#log").prepend(document.createTextNode(_load_time + ": " + msg + "\n"));
			last_l = msg;
			var display_msg = _escape_html(msg);
			if(msg.toString().startsWith("ERROR:") || msg.toString().startsWith("TypeError:")) {
				err(msg);
				display_msg = "<span style='color: red'>" + display_msg + "</span>";
			}
			$("#status_bar_log").html(display_msg);
			schedule_status_bar_log_tooltip_update();
		}
	} catch (e) {
		err("Some thing went wrong with the `l` function: " + e);
	}
}

async function set_custom_image_training () {
	close_popups();

	labels = [];

	if($("#data_origin").val() != "image") {
		$("#data_origin").val("image").trigger("change");
	}

	await rename_labels();
}

async function toggle_layers() {
	if (is_mobile_view()) {
		mobile_toggle_drawer();
		return;
	}

	$(".left_side").toggle();

	await write_descriptions(1);
}

async function highlight_code () {
	try {
		const codeBlocks = document.querySelectorAll('code[class*="language-"], [class*="language-"] code, [class*="lang-"] code');
		const promises = [];

		for (const block of codeBlocks) {
			// Prüfen, ob schon Tokens eingefügt wurden
			// (Prism fügt <span class="token ..."> hinzu)
			if (block.querySelector('span.token')) {
				// Schon gehighlighted → überspringen
				continue;
			}

			// Wenn kein Token vorhanden, highlight ausführen
			promises.push(new Promise(resolve => {
				try {
					Prism.highlightElement(block, false, () => {
						block.dataset.highlighted = "true";
						resolve(true);
					});
				} catch (e) {
					console.error("Highlight failed:", e);
					resolve(false);
				}
			}));
		}

		await Promise.all(promises);
		return true;
	} catch (err) {
		console.error("highlight_code_fast failed:", err);
		return false;
	}
}

function show_hide_augment_tab () {
	// Augmentation is always available. Whether anything is augmented is
	// decided by the individual option checkboxes.
	$("a[href*=\"tf_ribbon_augmentation\"]").show().parent().show();
	var s = document.getElementById("mobile_augmentation_section");
	if (s) s.style.display = "";
}

function get_layer_activation_function (nr) {
	var $layers_container = $("#layers_container");

	if(!$layers_container.length) {
		err(`[get_layer_activation_function] $layers_container not found!`);
		return null;
	}

	var $children = $layers_container.children();

	if(nr > $children.length) {
		dbg(`[get_layer_activation_function] nr ${nr} is larger than $children.length ${$children.length}`);
		return null;
	}

	var $activation_layer = $($children[nr]).find(".activation");

	if(!$activation_layer.length) {
		return null;
	}

	return $activation_layer.val();
}

function get_last_layer_activation_function() {
	var container = document.getElementById("layers_container");
	var children = container.children;
	if (!children.length) return null;
	var last_layer = children[children.length - 1];
	var activation = last_layer.querySelector(".activation");
	return activation ? activation.value : null;
}

function invert_elements_in_dark_mode () {
        is_dark_mode = $("#theme_choser").val() == "darkmode" ? true : false;

        if(is_dark_mode != is_already_inverted_in_dark_mode) {
                var el = $(".invert_in_dark_mode");

                el.removeClass("dark_mode_inverted");

                if(is_dark_mode) {
                        el.addClass("dark_mode_inverted");
                }

                if(is_dark_mode) {
                        $("#asanai_main_logo").attr("src", "_gui/logo_small_dark.png");
                        $("body").addClass("darkmode");
                } else {
                        $("#asanai_main_logo").attr("src", "_gui/logo_small.png");
                        $("body").removeClass("darkmode");
                }

                is_already_inverted_in_dark_mode = is_dark_mode;

                create_weight_surfaces(1);

                window.dispatchEvent(new CustomEvent("asanai_theme_change"));
        }
}

async function onclick_math_mode (t, e) {
	await write_model_to_latex_to_page();

	// A running (or deferred) LaTeX write will render and call _temml itself
	// after swapping the new DOM in. Typesetting the old content now can hit
	// nodes that are mid-replacement and was a source of transient failures.
	if (!_write_latex_running && !_write_latex_pending_args) {
		_temml();
	}
}

async function set_all_strides () {
	var n = $("#all_strides_val").val();
	await _set_all_strides(n);
	if(looks_like_number(n)) {
		$("#all_strides_val").val("");
	}

}

async function _set_all_strides (n) {
	assert(typeof(n) == "number" || looks_like_number(n), n + " is not an integer and does not look like one");
	n = parse_int(n);

	$(".strides_z").val(n);
	$(".strides_y").val(n);
	$(".strides_x").val(n);

	$($(".strides_x")[0]).trigger("change");

}

function hide_empty_tabs (name) {
	var c = $("#" + name).children();

	for (var c_idx = 0; c_idx < c.length; c_idx++) {
		if($(c[c_idx]).css("display") != "none") {
			$("[href='#" + name + "']").parent().show();
			return;
		}
	}

	if($("[href='#" + name + "']").parent().hasClass("ui-state-active")) {
		$("[href='#home_ribbon']").click();
	}

	$("[href='#" + name + "']").parent().hide();
}

function get_canvas_blob(canvas) {
	try {
		return new Promise(function(resolve, reject) {
			try {
				canvas.toBlob(function(blob) {
					resolve(blob);
				});
			} catch (e) {
				if(Object.keys(e).includes("message")) {
					e = e.message;
				}

				assert(false, e);
			}
		});
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		assert(false, e);
	}
}

function get_img_blob(img) {
	return new Promise(function(resolve) {
		var canvas = document.createElement("canvas");
		var ctx = canvas.getContext("2d");
		var settled = false;
		var timer = setTimeout(function () {
			finish(null);
		}, 4000);

		function finish(blob) {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			resolve(blob || null);
		}

		function render() {
			try {
				var width = img.naturalWidth || img.width || $(img).width();
				var height = img.naturalHeight || img.height || $(img).height();
				if (!width || !height) {
					finish(null);
					return;
				}

				canvas.width = width;
				canvas.height = height;
				ctx.drawImage(img, 0, 0, width, height);
				get_canvas_blob(canvas).then(finish, function () { finish(null); });
			} catch (e) {
				finish(null);
			}
		}

		if (img.complete) {
			render();
		} else {
			img.addEventListener("load", render, { once: true });
			img.addEventListener("error", function () { finish(null); }, { once: true });
		}
	});
}

function show_bars_instead_of_numbers () {
	if(get_last_layer_activation_function() == "softmax") {
		if($("#show_bars_instead_of_numbers").is(":checked")) {
			return true;
		}
	}

	return false;
}

function disable_everything_in_last_layer_enable_everyone_else_in_beginner_mode () {
	try {
		if(model && !(model.isTraining || started_training)) {
			enable_every_layer();
		}

		if(mode == "beginner") {
			var last_element_nr = $(".layer_setting").length - 1;
			var last_layer_setting = $($(".layer_setting")[last_element_nr]);

			const $last_config_table = $($(".configtable")[$(".configtable").length - 1]);

			$last_config_table.find("input,select,button").prop("disabled", true);

			last_layer_setting.find("button").prop("disabled", true);
			last_layer_setting.find(".show_data").prop("disabled", false);
			last_layer_setting.find(".visualize_layer_button").prop("disabled", false);
			last_layer_setting.find(".remove_layer").prop("disabled", true);
			last_layer_setting.find(".add_layer").prop("disabled", false);

			disable_flatten_layer();

			//l("Disabling last layer in beginner mode");
		}
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err("[disable_everything_in_last_layer_enable_everyone_else_in_beginner_mode] " + e);
	}

}

var load_msg_step = 0;
var load_msg_total_steps = 0;

function load_msg_set_steps(total) {
	load_msg_step = 0;
	load_msg_total_steps = total;
}

function load_msg_advance(msg) {
	load_msg_step++;

	var steps_el = $("#load_msg_steps");
	if (!steps_el.length) return;

	var html = "";

	for (var i = 1; i <= load_msg_total_steps; i++) {
		var cls = "load_step_pending";
		if (i < load_msg_step) cls = "load_step_done";
		else if (i === load_msg_step) cls = "load_step_current";

		html += '<div class="' + cls + '"><span class="load_step_dot"></span></div>';
	}

	steps_el.html(html);

	var msg_el = $("#load_msg");
	if (msg_el.length) {
		msg_el.html(msg);
	}
}

function load_msg(swal_msg_format) {
	remove_overlay();

	var _overlay = null;
	if (started_training && stop_downloading_data) {
		info(language[lang]["training_not_started_anymore_stopped_downloading"]);
		return;
	}

	if (finished_loading) {
		const overlay_msg = swal_msg_format["html"] ? swal_msg_format["html"] : "";
		const overlay_title = swal_msg_format["title"] ? swal_msg_format["title"] : "";

		const overlay_options = {
			spinner: true,
			progress: !!swal_msg_format["progress"],
			cancelable: swal_msg_format["cancelable"] !== false,
			onCancel: swal_msg_format["onCancel"] || null
		};

		_overlay = show_overlay(overlay_msg, overlay_title, overlay_options);
	} else {
		var html_msg = "";
		if (Object.keys(swal_msg_format).includes("title")) {
			html_msg = "<h1 style='font-size: 3vw;'>" + swal_msg_format["title"] + "</h1>";
		}

		if (Object.keys(swal_msg_format).includes("html")) {
			html_msg += swal_msg_format["html"];
		}

		$("#load_msg").html(html_msg);
	}

	return _overlay;
}

function is_tablet () {
	var userAgent = navigator.userAgent.toLowerCase();
	var isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/.test(userAgent);

	return isTablet;
}

function is_touch_device () {
	if(is_touch_device_cache !== null) {
		return is_touch_device_cache;
	}

	var res = (("ontouchstart" in window) ||
		(navigator.maxTouchPoints > 0) ||
		(navigator.msMaxTouchPoints > 0));

	if(!res) {
		res = !!window.matchMedia("(pointer: coarse)").matches;
	}

	is_touch_device_cache = res;

	return res;
}

function get_cursor_or_none (cursorname) {
	try {
		if(is_touch_device() && is_tablet()) {
			return "none";
		}
	} catch (e) {
		if(("" + e).includes("is_touch_device is not defined")) {
			return cursorname;
		}
	}

	return cursorname;
}

function _model_is_ok_check_status () {
	var green = "<img src='_gui/green.svg' height=12 />";
	var red = "<img src='_gui/red.svg' height=12 />";
	var orange = "<img src='_gui/orange.svg' height=12 />";

	var color = green;
	var msg = language[lang]["model_is_ok"];

	try {
		var model_has_input = 1;
		try {
			var x = model.input;
		} catch (e) {
			model_has_input = 0;
		}

		const nr_of_layers_in_gui = $("#layers_container").find("li").length;
		const nr_of_layers_in_model = _count_model_layers_visible_in_gui();

		if(!model) {
			color = red;
			msg = language[lang]["model_is_not_defined"];
		} else if(model && !Object.keys(model).includes("layers")) {
			color = orange;
			msg = "Model does not have any layers.";
		} else if(model && !model_has_input) {
			color = orange;
			msg = "Model has no input.";
		} else if(layer_has_multiple_nodes()) {
			color = red;
			msg = "Model has multiple output nodes.";
		} else if(nr_of_layers_in_gui != nr_of_layers_in_model) {
			color = red;
			msg = `${language[lang]["different_number_layers_gui_model"]} (GUI: ${nr_of_layers_in_gui}, ${language[lang]["model"]}: ${nr_of_layers_in_model}).`;
		}
	} catch (e) {
		color = red;
		msg = "" + e;
		err("model_is_ok: " + msg);
	}

	return {color: color, msg: msg, green: green, red: red, orange: orange};
}

// model_is_ok() runs 3.3x/second. Each offset() read below forces a layout
// flush; with a fresh 1-layer math render the page's layout is expensive
// enough that 3 forced flushes/second kept the flush queue permanently busy.
// The values only change when layers/descriptions are re-laid-out (which
// already re-checks alignment), so a 1 s cache is safe.
var _alignment_y_cache = { d: -1, l: -1, ts: 0 };

function _model_is_ok_alignment_check (_content, green) {
	var now = Date.now();
	if (now - _alignment_y_cache.ts > 1000) {
		_alignment_y_cache.d = parse_int(get_last_description_of_layers_end_y());
		_alignment_y_cache.l = parse_int(get_last_layer_setting_end_y());
		_alignment_y_cache.ts = now;
	}
	var last_description_end_y = _alignment_y_cache.d;
	var last_layer_setting_end_y = _alignment_y_cache.l;

	if(last_description_end_y != 0) {
		if(Math.abs(last_description_end_y - last_layer_setting_end_y) > 3) {
			_content += "&updownarrow;";
			if(finished_loading) {
				dbg(`${language[lang]["desc_boxes_and_layers_different_length"]}: ${last_layer_setting_end_y}/${last_description_end_y}`);
			}
			_maybe_refresh_descriptions_for_alignment();
		}
	}

	return _content;
}

// Guardrail wrapper: model_is_ok() can be called from the prediction path on
// every render, and the auto-fix used to call write_descriptions() directly.
// While the model/GUI are mid-update that never converges and fires the layout
// rebuild in a loop. Defer, throttle, and skip while an update is in flight.
function _maybe_refresh_descriptions_for_alignment () {
	if (typeof finished_loading !== "undefined" && !finished_loading) return;
	if (_model_is_ok_running) return;
	if (waiting_updated_page_uuids.length) return;

	var now = Date.now();
	if (now - _model_is_ok_align_fix_last < _model_is_ok_align_fix_min_interval_ms) return;
	_model_is_ok_align_fix_last = now;
	_model_is_ok_running = true;

	setTimeout(function() {
		try {
			write_descriptions(); // await not possible
		} catch (e) {
			dbg("[_model_is_ok_alignment_check] write_descriptions failed: " + e);
		} finally {
			_model_is_ok_running = false;
		}
	}, 0);
}

// Guardrail: model.layers now also contains internal layers that the GUI does
// not show (skip_proj_/skip_add_/skip_scale_ projections, and input layers),
// so the raw count no longer matches the number of GUI layer rows and
// model_is_ok() was permanently red for skip-connection models.
function _count_model_layers_visible_in_gui () {
	try {
		if (!model || !Array.isArray(model.layers)) return 0;

		var internal_names = ["skip_proj_", "skip_add_", "skip_scale_"];
		var n = 0;
		for (var i = 0; i < model.layers.length; i++) {
			var layer = model.layers[i];
			var name = (layer && layer.name) ? ("" + layer.name) : "";

			var is_internal = false;
			for (var j = 0; j < internal_names.length; j++) {
				if (name.indexOf(internal_names[j]) >= 0) { is_internal = true; break; }
			}
			if (is_internal) continue;

			var cls = "";
			try { cls = (layer && typeof layer.getClassName === "function") ? layer.getClassName() : ((layer && layer.constructor) ? layer.constructor.name : ""); } catch (e) {}
			if (("" + cls).toLowerCase().indexOf("input") >= 0) continue;

			n++;
		}

		// If nothing matched (e.g. unexpected class names), fall back to the
		// raw length so we never report 0 for a model that has layers.
		if (n === 0 && model.layers.length > 0) return model.layers.length;
		return n;
	} catch (e) {
		return (model && model.layers && model.layers.length) ? model.layers.length : 0;
	}
}

function model_is_ok () {
	if(!model_is_ok_icon || !finished_loading) {
		return;
	}

	// Circuit breaker: skip the offset()/cursor work while the event loop is
	// stalled — every forced layout read here re-arms the flush storm.
	if (typeof _layout_stall_suspend_until !== "undefined" && Date.now() < _layout_stall_suspend_until) {
		return;
	}

	if(!lang) {
		err("lang is not defined! Something is seriously wrong here...");
		return;
	}

	if(!language) {
		err("language is not defined! Something is seriously wrong here...");
		return;
	}

	var status = _model_is_ok_check_status();
	var color = status.color;
	var msg = status.msg;
	var green = status.green;
	var red = status.red;
	var orange = status.orange;

	var _content = `${color}`;

	_content = add_symbols_to_model_is_ok_content(_content, color, green);

	_content = _model_is_ok_alignment_check(_content, green);

	if(last_model_ok_status != _content) {
		if(color == red) {
			dbg("[model_is_ok] something may be wrong: " + msg);
		} else if (color == orange) {
			dbg("[model_is_ok] " + msg);
		}

		l(msg);

		var new_html = `<span title='${msg}'>${_content}</span>`;
		if(new_html != model_is_ok_icon.html()) {
			model_is_ok_icon.html(new_html);
		}

		last_model_ok_status = _content;
	}

	ribbon_shower_hack();

	set_model_is_ok_icon_color(color, red, green, orange);

	if(color == red) {
		status_model_is_ok = false;
	} else {
		status_model_is_ok = true;
	}
}

function set_model_is_ok_icon_color (color, red, green, orange) {
	var icon = document.getElementById("model_is_ok_icon");
	if (!icon) return;
	var new_color = color == red ? "red" : color == green ? "green" : color == orange ? "orange" : null;
	if (new_color !== null && icon.style.color !== new_color) {
		icon.style.color = new_color;
	}
}

function add_symbols_to_model_is_ok_content (_content, color, green) {
	_content = add_started_training_symbol_to_content(_content);
	_content = add_waiting_symbol_to_content(_content);
	_content = add_model_is_trained_symbol_to_content(_content, color, green);
	return _content;
}

function add_model_is_trained_symbol_to_content (_content, color, green) {
	if(model_is_trained && color == green) {
		_content += "&#9989;";
	}
	return _content;
}

function add_waiting_symbol_to_content(_content) {
	const body = document.body;

	if (typeof _prune_stale_updated_page_uuids === "function") {
		_prune_stale_updated_page_uuids();
	}

	if (waiting_updated_page_uuids.length) {
		_content += "&#9201;";
		if (body.style.cursor !== "wait") body.style.cursor = "wait";
	} else {
		if (body.style.cursor !== "default") body.style.cursor = "default";
	}

	return _content;
}

function add_started_training_symbol_to_content (_content) {
	if(started_training) {
		_content += "&#129302;&#128214;";
	}
	return _content;
}

function ribbon_shower_hack () {
	// nasty hack to prevent both, ribbon icons and ribbon at the same time
	if (is_mobile_view()) return;
	var ribbon = document.getElementById("ribbon");
	var shower = document.getElementById("ribbon_shower");
	if (!ribbon || !shower) return;
	if (ribbon.style.display !== "none" && shower.style.display !== "none") {
		show_ribbon();
	}
}

/* ============================================================
   COMPACT RIBBON — importance-based collapsing
   Ribbon groups carry a data-importance attribute (1 = most
   important). When there is not enough horizontal space, the
   least important groups that don't fit are moved behind the
   "more" (⋯) button instead of wrapping to extra rows.
   Always enabled so the ribbon fits as well as possible.
   ============================================================ */

var _ribbon_compactness_enabled = true;

function ribbon_compactness_is_enabled() {
	return _ribbon_compactness_enabled;
}

function ribbon_compactness_set_enabled(value) {
	_ribbon_compactness_enabled = !!value;
}

function _ribbon_more_menu() {
	var $menu = $("#ribbon_more_menu");
	if(!$menu.length) {
		$menu = $('<div id="ribbon_more_menu"></div>').appendTo(document.body);
	}
	return $menu;
}

function _ribbon_more_button_li() {
	var $li = $("#ribbon_more_li");
	if($li.length) {
		return $li;
	}

	$li = $('<li id="ribbon_more_li"><span id="ribbon_more_button" class="symbol_button" data-tr-title="more_items" title="More">&#8285;</span></li>');
	$li.appendTo("#tablist");

	$("#ribbon_more_button").on("click", function() {
		var $menu = _ribbon_more_menu();
		var is_open = $menu.hasClass("ribbon_more_open");
		close_ribbon_more_menu();
		if(!is_open) {
			var button = this.getBoundingClientRect();
			$menu.css({
				top: (button.bottom + 6) + "px",
				right: Math.max(10, window.innerWidth - button.right) + "px"
			});
			$menu.addClass("ribbon_more_open");
		}
	});

	$(document).on("click", function(event) {
		var $menu = _ribbon_more_menu();
		if($menu.hasClass("ribbon_more_open") &&
			!$(event.target).closest("#ribbon_more_menu, #ribbon_more_button").length) {
			close_ribbon_more_menu();
		}
	});

	return $li;
}

function close_ribbon_more_menu() {
	_ribbon_more_menu().removeClass("ribbon_more_open");
}

/* the collapsible units of a panel, in their original order */
function _ribbon_panel_units(panel) {
	if(!panel._ribbon_units) {
		panel._ribbon_units = Array.prototype.slice.call(panel.children).filter(function(el) {
			return el.nodeType === 1 && el.hasAttribute("data-importance");
		});
	}
	return panel._ribbon_units;
}

/* put every collapsed group back into its panel, in original order */
function _ribbon_restore_all() {
	$("#ribbon .ui-tabs-panel").each(function() {
		var units = this._ribbon_units || [];
		for (var i = 0; i < units.length; i++) {
			if(units[i].parentNode !== this) {
				this.appendChild(units[i]);
			}
		}
	});
	_ribbon_more_menu().empty();
}

function _ribbon_active_panel() {
	var $panels = $("#ribbon .ui-tabs-panel");
	var $visible = $panels.filter(":visible");
	return $visible.length ? $visible.first() : $panels.first();
}

function update_ribbon_compactness($target_panel = null) {
	if(!ribbon_compactness_is_enabled() || is_mobile_view() || !$("#ribbon").is(":visible")) {
		_ribbon_restore_all();
		_ribbon_more_button_li().hide();
		close_ribbon_more_menu();
		if ($("#ribbon")[0]) $("#ribbon")[0].style.height = "";
		return;
	}

	var $panel = $target_panel || _ribbon_active_panel();
	if(!$panel.length) {
		return;
	}
	var panel = $panel[0];
	var units = _ribbon_panel_units(panel);

	_ribbon_restore_all();

	var budget = panel.clientWidth - 4;
	var height_budget = panel.clientHeight - 6;

	function is_visible(el) {
		return !(el.style && el.style.display === "none") && el.offsetParent !== null;
	}

	function importance(el) {
		return parseInt(el.getAttribute("data-importance") || "5", 10);
	}

	function unit_width(el) {
		return el.offsetWidth + parseFloat(getComputedStyle(el).marginRight || 0);
	}

	var overflow = [];
	var visible_units = [];
	for (var i = 0; i < units.length; i++) {
		if(is_visible(units[i])) {
			visible_units.push(units[i]);
		}
	}

	/* total width of everything that will remain in the panel (units,
	   wrappers and separators all participate in the float run) */
	var total_width = 0;
	for (var k = 0; k < panel.children.length; k++) {
		var child = panel.children[k];
		if(child.nodeType === 1 && is_visible(child)) {
			total_width += unit_width(child);
		}
	}

	/* when there is not enough horizontal room, collapse the least
	   important units first (importance 1 is always kept) */
	var candidates = visible_units.filter(function(el) {
		return importance(el) > 1;
	});
	candidates.sort(function(a, b) {
		var ia = importance(a), ib = importance(b);
		if(ia !== ib) {
			return ib - ia;
		}
		return Array.prototype.indexOf.call(panel.children, a) -
		       Array.prototype.indexOf.call(panel.children, b);
	});

	while(candidates.length && total_width > budget) {
		var el = candidates.shift();
		if(visible_units.length - overflow.length <= 1) {
			break;
		}
		overflow.push(el);
		total_width -= unit_width(el);
	}

	/* a single unit that is taller than the panel is only ever useful
	   inside the overflow menu, unless it is the last thing left */
	for (var j = 0; j < visible_units.length; j++) {
		var el2 = visible_units[j];
		if(overflow.indexOf(el2) !== -1) {
			continue;
		}
		if(el2.offsetHeight > height_budget && importance(el2) > 1 &&
		   visible_units.length - overflow.length > 1) {
			overflow.push(el2);
		}
	}

	var $li = _ribbon_more_button_li();
	if(overflow.length) {
		$li.show();
		var $menu = _ribbon_more_menu();
		for (var m = 0; m < overflow.length; m++) {
			$menu.append(overflow[m]);
		}
	} else {
		$li.hide();
		close_ribbon_more_menu();
	}

	// Groups that cannot be collapsed (importance 1) may wrap onto another
	// row. Give the ribbon enough height to show those rows instead of hiding
	// them behind the panel's inner scrollbar.
	var ribbonEl = $("#ribbon")[0];
	if (ribbonEl) {
		if (panel.scrollHeight > panel.clientHeight + 2) {
			var tablistHeight = $("#tablist").outerHeight() || 0;
			var needed = tablistHeight + panel.scrollHeight + 8;
			var maxHeight = Math.max(220, Math.round(window.innerHeight * 0.55));
			ribbonEl.style.height = Math.min(needed, maxHeight) + "px";
		} else {
			ribbonEl.style.height = "";
		}
	}
}

function setup_ribbon_compactness() {
	_ribbon_more_button_li();

	ribbon_compactness_set_enabled(ribbon_compactness_is_enabled());

	$("#ribbon").on("tabsactivate", function(event, ui) {
		setTimeout(function() {
			update_ribbon_compactness(ui.newPanel);
		}, 50);
	});

	var resize_timer = null;
	$(window).on("resize", function() {
		clearTimeout(resize_timer);
		resize_timer = setTimeout(update_ribbon_compactness, 150);
	});

	window.addEventListener("load", function() {
		setTimeout(update_ribbon_compactness, 100);
	});

	update_ribbon_compactness();
}

function jump_to_interesting_tab () {
	return $("#jump_to_interesting_tab").is(":checked") ? 1 : 0;
}

function can_reload_js (name) {
	if(name.includes("visualization") ||
		name.includes("libs") ||
		name.includes("visualizer") ||
		name.includes("jquery") ||
		name.includes("tf") ||
		name.includes("snake_activation_layer") ||
		name.includes("multi_activation") ||
		name.includes("main.js") ||
		name.includes("debug_layer") ||
		name.includes("debug.js") ||
		name.includes("three") ||
		name.includes("bottom.js") ||
		name.includes("custom")
	) {
		return false;
	}
	return true;
}

async function reload_all_js () {
	var entries = performance.getEntriesByType("resource");
	entries.map(function(entry) {
		if (entry.initiatorType === "script") {
			if(can_reload_js(entry.name)) {
				reload_js(entry.name);
			}
		}
	});

	await create_model(model, undefined);
	await compile_model();
}

function reload_js(src) {
	$("script[src=\"" + src + "\"]").remove();
	$("<script>").attr("src", src).appendTo("head");
}

// reload_all_js();

/* ═══════════════════════════════════════════════════════════════
   LATEX POPUP — right-click any rendered equation to see its
   LaTeX source with syntax highlighting, live preview, and copy.
   Adapted from blog/start.js render_temml() popup system.
   ═══════════════════════════════════════════════════════════════ */
var _lp_popup = (function() {
	var _overlay = null;
	var _mathEl = null;
	var _currentLatex = null;

	function _ensureCSS() {
		if (document.getElementById("lp-popup-css")) return;
		var s = document.createElement("style");
		s.id = "lp-popup-css";
		s.textContent = '\
			.lp-overlay{\
				position:fixed;inset:0;\
				background:rgba(0,0,0,.10);backdrop-filter:blur(2px);\
				z-index:100000;display:flex;align-items:center;justify-content:center;\
				animation:lpFadeIn .18s ease-out;\
				pointer-events:none;\
				touch-action:pan-y;\
				overscroll-behavior:contain}\
			@keyframes lpFadeIn{from{opacity:0}to{opacity:1}}\
			@keyframes lpSlideUp{from{opacity:0;transform:translateY(12px) scale(.97)}\
				to{opacity:1;transform:translateY(0) scale(1)}}\
			\
			.lp-box{\
				background:#ffffff;\
				border:1px solid rgba(0,0,0,.1);border-radius:14px;\
				width:min(560px,90vw);max-height:80vh;\
				display:flex;flex-direction:column;overflow:hidden;\
				box-shadow:0 8px 40px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.04);\
				animation:lpSlideUp .22s ease-out;\
				font-family:\'Inter\',\'Segoe UI\',system-ui,sans-serif;\
				pointer-events:auto}\
			\
			.lp-header{\
				display:flex;align-items:center;justify-content:space-between;\
				padding:14px 20px;\
				border-bottom:1px solid #e5e7eb;\
				background:#fafbfc}\
			.lp-header h3{\
				margin:0;font-size:14px;font-weight:600;color:#1f2937;\
				display:flex;align-items:center;gap:8px}\
			.lp-header h3::before{\
				content:\'\u03A3\';font-size:18px;\
				background:linear-gradient(135deg,#4f46e5,#7c3aed);\
				-webkit-background-clip:text;-webkit-text-fill-color:transparent}\
			\
			.lp-close{\
				background:#f3f4f6;border:1px solid #e5e7eb;\
				color:#6b7280;font-size:18px;width:32px;height:32px;\
				border-radius:8px;cursor:pointer;\
				display:flex;align-items:center;justify-content:center;\
				transition:all .15s ease}\
			.lp-close:hover{\
				background:#fee2e2;border-color:#fca5a5;color:#dc2626}\
			\
			.lp-body{padding:20px;flex:1 1 auto;min-height:0;overflow-y:auto}\
			\
			.lp-preview{\
				background:#f8f9fb;\
				border:1px solid #e5e7eb;\
				border-radius:10px;padding:16px;margin-bottom:16px;\
				text-align:center;\
				overflow:auto;max-height:45vh;\
				color:#1f2937;font-size:1.3em;\
				transition:opacity .2s ease;\
				cursor:grab;\
				scrollbar-width:thin}\
			\
			.lp-code-wrap{\
				position:relative;background:#f9fafb;\
				border:1px solid #e5e7eb;border-radius:10px;overflow:hidden}\
			.lp-code-bar{\
				display:flex;align-items:center;justify-content:space-between;\
				padding:8px 14px;\
				background:#f3f4f6;\
				border-bottom:1px solid #e5e7eb}\
			.lp-code-bar span{\
				font-size:11px;color:#9ca3af;text-transform:uppercase;\
				letter-spacing:.5px;font-weight:600}\
			\
			.lp-copy{\
				background:linear-gradient(135deg,#4f46e5,#7c3aed);\
				color:#fff;border:none;padding:5px 14px;border-radius:6px;\
				font-size:12px;font-weight:600;cursor:pointer;transition:all .2s ease}\
			.lp-copy:hover{transform:translateY(-1px);\
				box-shadow:0 4px 12px rgba(79,70,229,.3)}\
			.lp-copy.copied{\
				background:linear-gradient(135deg,#059669,#10b981)}\
			\
			.lp-code{\
				padding:14px 16px;margin:0;\
				font-family:\'JetBrains Mono\',\'Fira Code\',\'Cascadia Code\',monospace;\
				font-size:13.5px;line-height:1.6;color:#1e293b;\
				white-space:pre-wrap;word-break:break-all;\
				overflow-y:auto;max-height:35vh;tab-size:2;\
				user-select:all;\
				transition:opacity .2s ease}\
			\
			.lp-code .lp-tok-comment{color:#6b7280;font-style:italic}\
			.lp-code .lp-tok-command{color:#7c3aed;font-weight:600}\
			.lp-code .lp-tok-brace{color:#dc2626}\
			.lp-code .lp-tok-special{color:#ea580c}\
			.lp-code .lp-tok-number{color:#059669}\
			\
			.lp-footer{\
				padding:10px 16px;\
				border-top:1px solid #e5e7eb;\
				display:flex;align-items:center;justify-content:center}\
			.lp-footer-hint{font-size:11px;color:#9ca3af;text-align:center}\
			.lp-footer kbd{\
				background:#f3f4f6;\
				border:1px solid #e5e7eb;\
				border-radius:4px;padding:1px 5px;font-size:10px;color:#6b7280}\
			\
			.lp-scroll-btns{display:flex;gap:4px}\
			.lp-scroll-btn{\
				background:#f3f4f6;border:1px solid #e5e7eb;\
				color:#374151;width:30px;height:30px;\
				border-radius:6px;cursor:pointer;\
				display:flex;align-items:center;justify-content:center;\
				font-size:14px;font-weight:600;line-height:1;\
				transition:all .15s ease;font-family:inherit}\
			.lp-scroll-btn:hover{background:#e5e7eb;border-color:#cbd5e1;color:#1f2937}\
			.lp-scroll-btn:active{transform:translateY(1px)}\
			\
			.lp-swap .lp-preview,.lp-swap .lp-code{opacity:.15}\
			\
			@keyframes lpPulse{\
				0%{box-shadow:inset 0 0 0 2px rgba(79,70,229,.2)}\
				100%{box-shadow:inset 0 0 0 2px transparent}}\
			.lp-live-pulse .lp-code-wrap{animation:lpPulse .5s ease-out}\
			.lp-live-pulse .lp-preview{animation:lpPulse .5s ease-out}\
			\
			.lp-dark .lp-box{\
				background:#1e1e2e;\
				border-color:rgba(255,255,255,.08);\
				box-shadow:0 8px 40px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.04)}\
			.lp-dark .lp-header{\
				background:#181825;border-bottom-color:rgba(255,255,255,.08)}\
			.lp-dark .lp-header h3{color:#cdd6f4}\
			.lp-dark .lp-close{\
				background:#313244;border-color:rgba(255,255,255,.08);\
				color:#a6adc8}\
			.lp-dark .lp-close:hover{\
				background:#7f1d1d;border-color:#b91c1c;color:#fecaca}\
			.lp-dark .lp-preview{\
				background:#181825;\
				border-color:rgba(255,255,255,.08);\
				color:#cdd6f4}\
			.lp-dark .lp-code-wrap{\
				background:#181825;\
				border-color:rgba(255,255,255,.08)}\
			.lp-dark .lp-code-bar{\
				background:#313244;\
				border-bottom-color:rgba(255,255,255,.08)}\
			.lp-dark .lp-code{color:#cdd6f4}\
			.lp-dark .lp-code .lp-tok-comment{color:#9ca3af}\
			.lp-dark .lp-code .lp-tok-command{color:#a78bfa}\
			.lp-dark .lp-code .lp-tok-brace{color:#fca5a5}\
			.lp-dark .lp-code .lp-tok-special{color:#fdba74}\
			.lp-dark .lp-code .lp-tok-number{color:#6ee7b7}\
			.lp-dark .lp-footer{border-top-color:rgba(255,255,255,.08)}\
			.lp-dark .lp-footer-hint{color:#a6adc8}\
			.lp-dark .lp-footer kbd{\
				background:#313244;\
				border-color:rgba(255,255,255,.08);\
				color:#a6adc8}\
			.lp-dark .lp-scroll-btn{\
				background:#313244;\
				border-color:rgba(255,255,255,.08);\
				color:#a6adc8}\
			.lp-dark .lp-scroll-btn:hover{\
				background:#45475a;color:#cdd6f4}';
		document.head.appendChild(s);
	}

	function _close() {
		if (!_overlay) return;
		_overlay.remove();
		_overlay = null;
		_mathEl = null;
		_currentLatex = null;
	}

	function _extractLatex(mathEl) {
		if (!mathEl) return null;
		var ann = mathEl.querySelector('annotation[encoding="application/x-tex"]');
		if (ann) return ann.textContent.trim();
		if (mathEl.dataset && mathEl.dataset.tex) return mathEl.dataset.tex.trim();
		var wrapper = mathEl.closest(".temml_me");
		if (wrapper && wrapper.dataset.latex) return wrapper.dataset.latex.trim();
		return null;
	}

	function _highlightLatex(src) {
		var tokens = [];
		var len = src.length;
		var i = 0;
		while (i < len) {
			var c = src[i];
			if (c === "%") {
				var j = i;
				while (j < len && src[j] !== "\n") j++;
				tokens.push({t: "comment", v: src.slice(i, j)});
				i = j;
			} else if (c === "\\") {
				var n = src[i + 1];
				if (n === undefined) {
					tokens.push({t: "command", v: "\\"});
					i++;
				} else if (!/[a-zA-Z@]/.test(n)) {
					tokens.push({t: "command", v: src.slice(i, i + 2)});
					i += 2;
				} else {
					var j2 = i + 1;
					while (j2 < len && /[a-zA-Z]/.test(src[j2])) j2++;
					tokens.push({t: "command", v: src.slice(i, j2)});
					i = j2;
				}
			} else if (c === "{" || c === "}") {
				tokens.push({t: "brace", v: c});
				i++;
			} else if (c === "$" || c === "^" || c === "_" || c === "&") {
				tokens.push({t: "special", v: c});
				i++;
			} else if (c >= "0" && c <= "9") {
				var j3 = i;
				while (j3 < len && ((src[j3] >= "0" && src[j3] <= "9") || src[j3] === ".")) j3++;
				tokens.push({t: "number", v: src.slice(i, j3)});
				i = j3;
			} else {
				tokens.push({t: "plain", v: c});
				i++;
			}
		}
		var esc = function(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
		return tokens.map(function(tok) { return '<span class="lp-tok-' + tok.t + '">' + esc(tok.v) + '</span>'; }).join("");
	}

	function _getScrollPos() {
		return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
	}

	function _scrollPage(dy) {
		if (!dy) return false;
		var before = _getScrollPos();
		try { window.scrollBy({top: dy, behavior: "instant"}); } catch(_) { window.scrollBy(0, dy); }
		if (_getScrollPos() !== before) return true;
		var se = document.scrollingElement || document.documentElement;
		if (se) { se.scrollTop += dy; if (_getScrollPos() !== before) return true; }
		document.documentElement.scrollTop += dy;
		if (_getScrollPos() !== before) return true;
		document.body.scrollTop += dy;
		if (_getScrollPos() !== before) return true;
		return false;
	}

	function _scrollFallback(down) {
		if (!_mathEl) return;
		try { _mathEl.scrollIntoView({behavior: "smooth", block: down ? "end" : "start"}); } catch(_) {}
	}

	function _wireScroll(overlay) {
		var box = overlay.querySelector(".lp-box");
		var pv = function() { return overlay.querySelector(".lp-preview"); };

		box.addEventListener("wheel", function(e) {
			if (e.target.closest && e.target.closest(".lp-code")) return;
			var preview = e.target.closest && e.target.closest(".lp-preview");
			if (preview) {
				var hasX = preview.scrollWidth > preview.clientWidth + 1;
				var hasY = preview.scrollHeight > preview.clientHeight + 1;
				if (!hasX && !hasY) return;
				e.preventDefault();
				e.stopPropagation();
				var dy = e.deltaY, dx = e.deltaX;
				if (e.deltaMode === 1) { dy *= 20; dx *= 20; }
				else if (e.deltaMode === 2) { dy *= preview.clientHeight; dx *= preview.clientWidth; }
				if (e.shiftKey) { if (hasX) preview.scrollLeft += (dx || dy); }
				else if (hasX && hasY) { preview.scrollLeft += dx; preview.scrollTop += dy; }
				else if (hasY) { preview.scrollTop += (dy || dx); }
				else if (hasX) { preview.scrollLeft += (dy || dx); }
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			var dy2 = e.deltaY, dx2 = e.deltaX;
			if (e.deltaMode === 1) { dy2 *= 20; dx2 *= 20; }
			else if (e.deltaMode === 2) { dy2 *= window.innerHeight; dx2 *= window.innerWidth; }
			if (e.shiftKey && dy2 === 0) dy2 = dx2;
			if (dy2 === 0 && dx2 !== 0) dy2 = dx2;
			requestAnimationFrame(function() { if (!_scrollPage(dy2)) _scrollFallback(dy2 > 0); });
		}, {passive: false, capture: true});

		var previewEl = pv();
		previewEl.addEventListener("mousedown", function(e) {
			var startX = e.clientX, startLeft = previewEl.scrollLeft;
			var onMove = function(ev) { previewEl.scrollLeft = startLeft - (ev.clientX - startX); };
			var onUp = function() { document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
			document.addEventListener("mousemove", onMove);
			document.addEventListener("mouseup", onUp);
		});
		previewEl.addEventListener("touchstart", function(e) {
			if (e.touches.length !== 1) return;
			var startX = e.touches[0].clientX, startLeft = previewEl.scrollLeft;
			var onMove = function(ev) { if (!ev.touches.length) return; previewEl.scrollLeft = startLeft - (ev.touches[0].clientX - startX); };
			var onEnd = function() { previewEl.removeEventListener("touchmove", onMove); previewEl.removeEventListener("touchend", onEnd); };
			previewEl.addEventListener("touchmove", onMove, {passive: true});
			previewEl.addEventListener("touchend", onEnd);
		}, {passive: true});

		overlay.querySelectorAll(".lp-scroll-btn").forEach(function(btn) {
			var step = function() {
				var dy = window.innerHeight * Number(btn.dataset.dy);
				if (!_scrollPage(dy)) _scrollFallback(dy > 0);
			};
			btn.addEventListener("click", step);
			var timer;
			var start = function() { step(); timer = setInterval(step, 120); };
			var stop = function() { clearInterval(timer); };
			btn.addEventListener("mousedown", function(e) { e.preventDefault(); start(); });
			btn.addEventListener("mouseup", stop);
			btn.addEventListener("mouseleave", stop);
			btn.addEventListener("touchstart", function(e) { e.preventDefault(); start(); }, {passive: false});
			btn.addEventListener("touchend", stop);
		});
	}

	function _animatedSwap(overlay, latex, mathEl) {
		_mathEl = mathEl;
		_currentLatex = latex;
		var box = overlay.querySelector(".lp-box");
		box.classList.add("lp-swap");
		setTimeout(function() {
			overlay.querySelector(".lp-preview").innerHTML = "";
			overlay.querySelector(".lp-preview").appendChild(mathEl.cloneNode(true));
			overlay.querySelector(".lp-code").innerHTML = _highlightLatex(latex);
			overlay.querySelector(".lp-copy").textContent = "Copy";
			overlay.querySelector(".lp-copy").classList.remove("copied");
			requestAnimationFrame(function() { box.classList.remove("lp-swap"); });
		}, 180);
	}

	function _show(latex, mathEl) {
		if (!latex) return;
		if (_overlay && _mathEl === mathEl && _currentLatex === latex) return;
		if (_overlay) { _animatedSwap(_overlay, latex, mathEl); return; }

		_ensureCSS();

		var dark = (typeof is_dark_mode !== "undefined") ? !!is_dark_mode : false;
		var overlay = document.createElement("div");
		overlay.className = "lp-overlay" + (dark ? " lp-dark" : "");
		overlay.innerHTML = '\
			<div class="lp-box" role="dialog" aria-label="LaTeX Source">\
				<div class="lp-header">\
					<h3>LaTeX Source</h3>\
					<button class="lp-close" aria-label="Close" title="Close">&times;</button>\
				</div>\
				<div class="lp-body">\
					<div class="lp-preview"></div>\
					<div class="lp-code-wrap">\
						<div class="lp-code-bar">\
							<span>LaTeX</span>\
							<button class="lp-copy">Copy</button>\
						</div>\
						<pre class="lp-code"></pre>\
					</div>\
				</div>\
				<div class="lp-footer">\
					<span class="lp-footer-hint"><kbd>Esc</kbd> ' + (typeof language !== "undefined" && language[lang] && language[lang]["esc_to_close"] ? language[lang]["esc_to_close"] : "Esc to close") + '</span>\
				</div>\
			</div>';

		overlay.querySelector(".lp-code").innerHTML = _highlightLatex(latex);
		if (mathEl) overlay.querySelector(".lp-preview").appendChild(mathEl.cloneNode(true));

		overlay.querySelector(".lp-close").addEventListener("click", _close);

		var copyBtn = overlay.querySelector(".lp-copy");
		var copyTimeout;
		copyBtn.addEventListener("click", function() {
			var text = overlay.querySelector(".lp-code").textContent;
			navigator.clipboard.writeText(text).then(function() {
				copyBtn.textContent = "\u2713 Copied!";
				copyBtn.classList.add("copied");
				clearTimeout(copyTimeout);
				copyTimeout = setTimeout(function() {
					copyBtn.textContent = "Copy";
					copyBtn.classList.remove("copied");
				}, 2000);
			});
		});

		_wireScroll(overlay);

		document.body.appendChild(overlay);
		_overlay = overlay;
		_mathEl = mathEl;
		_currentLatex = latex;
	}

	document.addEventListener("contextmenu", function(e) {
		var mathEl = e.target.closest("math");
		if (!mathEl) return;
		if (mathEl.closest(".lp-overlay")) return;
		var latex = _extractLatex(mathEl);
		if (!latex) return;
		e.preventDefault();
		_show(latex, mathEl);
	});

	document.addEventListener("keydown", function(e) {
		if (!_overlay) return;
		if (e.key === "Escape") { _close(); return; }
		var ae = document.activeElement;
		if (ae && ae.closest && ae.closest(".lp-code") &&
		    (e.key.indexOf("Arrow") === 0 || e.key === "Home" || e.key === "End")) {
			if (!e.shiftKey || e.key === "Home" || e.key === "End") return;
		}
		if (e.key === "PageUp" || (e.key === "ArrowUp" && e.altKey)) {
			e.preventDefault();
			if (!_scrollPage(-window.innerHeight * 0.85)) _scrollFallback(false);
		} else if (e.key === "PageDown" || (e.key === "ArrowDown" && e.altKey)) {
			e.preventDefault();
			if (!_scrollPage(window.innerHeight * 0.85)) _scrollFallback(true);
		} else if (e.key === "Home" && !e.shiftKey) {
			e.preventDefault();
			window.scrollTo({top: 0, behavior: "instant"});
		} else if (e.key === "End" && !e.shiftKey) {
			e.preventDefault();
			window.scrollTo({top: document.documentElement.scrollHeight, behavior: "instant"});
		}
	});

	document.addEventListener("mousedown", function(e) {
		if (!_overlay) return;
		if (e.button !== 0) return;
		if (e.target && e.target.closest && e.target.closest(".lp-box")) return;
		_close();
	});

	var _lastDark = (typeof is_dark_mode !== "undefined") ? !!is_dark_mode : false;
	setInterval(function() {
		var cur = (typeof is_dark_mode !== "undefined") ? !!is_dark_mode : false;
		if (cur === _lastDark) return;
		_lastDark = cur;
		if (_overlay) _overlay.classList.toggle("lp-dark", cur);
	}, 250);

	return { close: _close, show: _show };
})();

function create_centered_window_with_text(latex, mathEl) {
	_lp_popup.show(latex, mathEl);
}

function close_math_copiers() {
	_lp_popup.close();
}

function get_last_element_of_class_end_y(name) {
	if(document.body === null) {
		wrn("[get_last_element_of_class_end_y] document.body is null!");
		return;
	}

	assert(typeof(name) == "string", "get_last_element_of_class_end_y(" + name + ") parameter is not a string");
	var descs = $("." + name);

	if (!descs) {
		wrn("[get_last_element_of_class_end_y] descs not defined");
		return 0;
	}

	try {
		var last_desc = descs[descs.length - 1];
		if(!last_desc) {
			return 0;
		}

		var $last_desc = $(last_desc);

		var real_height_last_desc = real_height($last_desc);
		var last_desc_offset = $last_desc.offset();

		if(last_desc_offset && Object.keys(last_desc_offset).includes("top")) {
			var _res = last_desc_offset.top + real_height_last_desc;

			return _res;
		} else {
			return 0;
		}
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		wrn("[get_last_element_of_class_end_y] " + e);
	}

	return 0;
}

function get_last_layer_setting_end_y () {
	return get_last_element_of_class_end_y("layer_setting");
}

function get_last_description_of_layers_end_y () {
	return get_last_element_of_class_end_y("descriptions_of_layers");
}

function set_document_title (t) {
	if(t) {
		if(t != document.title) {
			document.title = t;
		}
	} else {
		err(language[lang]["missing_title"]);
	}
}

function hide_dataset_when_only_one () {
	var num_datasets = $("#model_dataset").children().length;

	if(num_datasets > 1) {
		$("#model_dataset").parent().parent().show();
	} else {
		$("#model_dataset").parent().parent().hide();
	}
}

// get_kernel_images not yet used
function get_kernel_images (layer_nr, all=0) {
	try {
		var _k = model?.layers[layer_nr].kernel.val.shape;
		var transposed_kernel = tidy(() => { return array_sync(tf_transpose(model?.layers[layer_nr].kernel.val, [3, 0, 1, 2])); });

		var kernel_size_x = _k[0];
		var kernel_size_y = _k[1];
		var channels_per_filter = _k[2];
		var filters = _k[3];

		if(all) {
			return transposed_kernel;
		}

		return transposed_kernel[0];
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		assert(false, e);
	}
}

function normalizeArray(array) {
	var min = Math.min(...array);
	var max = Math.max(...array);
	return array.map(value => ((value - min) / (max - min)) * 255);
}

function get_min_max_val(n, m, this_layer_output) {
	var minVal = Infinity;
	var maxVal = -Infinity;

	for (var x = 0; x < n; x++) {
		for (var y = 0; y < m; y++) {
			var value = this_layer_output[x][y];
			if (value < minVal) minVal = value;
			if (value > maxVal) maxVal = value;
		}
	}

	return [minVal, maxVal];
}

function get_last_layer_classname() {
	return get_layer_classname_by_nr(model?.layers?.length - 1);
}

function get_layer_classname_by_nr(layer_idx) {
	if (!model || !model?.layers) {
		err("Model or model.layers is undefined!");
		return null;
	}

	var nr_of_layer = model?.layers?.length;
	if(!nr_of_layer) {
		return null;
	}

	if (layer_idx < 0 || layer_idx >= nr_of_layer) {
		wrn(`layer_idx ${layer_idx} is out of bounds. Valid range: 0-${nr_of_layer - 1}`);
		return null;
	}

	try {
		const className = model?.layers[layer_idx].getClassName();
		return className;
	} catch (e) {
		err(`Error retrieving className for layer ${layer_idx}: ${e.message}`);
		return null;
	}
}

function reset_tiny_graph(hide=0) {
	if(hide) {
		$("#tiny_graph").html("").hide();
	} else {
		$("#tiny_graph").html("");
	}
}

function format_number(n) {
	if(n === null || n === undefined) return "—";
	if(typeof n === "number") {
		if(Math.abs(n) < 0.001 || Math.abs(n) > 1e6) return n.toExponential(4);
		return n.toFixed(6);
	}
	return String(n);
}

function format_duration(ms) {
	if(!ms || ms < 0) return "—";
	var s = Math.floor(ms / 1000);
	var m = Math.floor(s / 60);
	var h = Math.floor(m / 60);
	s = s % 60;
	m = m % 60;
	if(h > 0) return h + "h " + m + "m " + s + "s";
	if(m > 0) return m + "m " + s + "s";
	return s + "s";
}

var _tiny_graph_training_info = {};

function set_tiny_graph_training_info(info) {
	_tiny_graph_training_info = Object.assign(_tiny_graph_training_info, info);
}

function update_tiny_graph_tooltip() {
	var t = _tiny_graph_training_info;
	var loss_vals = t.loss_values || [];
	var val_loss_vals = t.val_loss_values || [];

	var current_loss = loss_vals.length ? loss_vals[loss_vals.length - 1] : null;
	var best_loss = loss_vals.length ? Math.min(...loss_vals) : null;
	var current_val_loss = val_loss_vals.length ? val_loss_vals[val_loss_vals.length - 1] : null;
	var best_val_loss = val_loss_vals.length ? Math.min(...val_loss_vals) : null;

	var elapsed = t.start_time ? Date.now() - t.start_time : null;
	var epoch_time = (elapsed && t.current_epoch > 0) ? elapsed / t.current_epoch : null;
	var epochs_left = (t.total_epochs && t.current_epoch) ? t.total_epochs - t.current_epoch : null;
	var eta = (epoch_time && epochs_left) ? epoch_time * epochs_left : null;

	var loss_class = "tg_value";
	if(loss_vals.length >= 2) {
		var prev = loss_vals[loss_vals.length - 2];
		if(current_loss < prev) loss_class = "tg_value tg_good";
		else if(current_loss > prev * 1.1) loss_class = "tg_value tg_bad";
		else loss_class = "tg_value tg_warn";
	}

	var html = "";
	html += "<div><span class='tg_label'>Epoch:</span> <span class='tg_value'>" + (t.current_epoch || "—") + " / " + (t.total_epochs || "—") + "</span></div>";
	html += "<div class='tg_separator'></div>";
	html += "<div><span class='tg_label'>Loss:</span> <span class='" + loss_class + "'>" + format_number(current_loss) + "</span></div>";
	if(best_loss !== null) {
		html += "<div><span class='tg_label'>Best Loss:</span> <span class='tg_value tg_good'>" + format_number(best_loss) + "</span></div>";
	}
	if(current_val_loss !== null) {
		html += "<div><span class='tg_label'>Val Loss:</span> <span class='tg_value'>" + format_number(current_val_loss) + "</span></div>";
	}
	if(best_val_loss !== null) {
		html += "<div><span class='tg_label'>Best Val:</span> <span class='tg_value tg_good'>" + format_number(best_val_loss) + "</span></div>";
	}
	if(t.batch_size) {
		html += "<div class='tg_separator'></div>";
		html += "<div><span class='tg_label'>Batch Size:</span> <span class='tg_value'>" + t.batch_size + "</span></div>";
	}
	if(t.validation_split !== undefined && t.validation_split !== null) {
		html += "<div><span class='tg_label'>Val Split:</span> <span class='tg_value'>" + parse_int(t.validation_split * 100) + "%</span></div>";
	}
	if(t.dataset_name) {
		html += "<div class='tg_separator'></div>";
		html += "<div><span class='tg_label'>Dataset:</span> <span class='tg_value'>" + t.dataset_name + "</span></div>";
	}
	if(t.model_info) {
		html += "<div><span class='tg_label'>Model:</span> <span class='tg_value'>" + t.model_info + "</span></div>";
	}
	if(elapsed) {
		html += "<div class='tg_separator'></div>";
		html += "<div><span class='tg_label'>Elapsed:</span> <span class='tg_value'>" + format_duration(elapsed) + "</span></div>";
	}
	if(eta) {
		html += "<div><span class='tg_label'>ETA:</span> <span class='tg_value'>" + format_duration(eta) + "</span></div>";
	}
	if(t.num_runs > 1) {
		html += "<div class='tg_separator'></div>";
		html += "<div><span class='tg_label'>Run:</span> <span class='tg_value'>" + (t.current_run || 1) + " / " + t.num_runs + "</span></div>";
	}

	var $tg = $("#tiny_graph");
	var $old = $tg.find(".tiny_graph_tooltip_box");
	if($old.length) {
		$old.html(html);
	} else {
		$tg.append('<span class="tiny_graph_tooltip_box">' + html + '</span>');
	}
}

$(document).on("mouseenter", "#tiny_graph", function() {
	var $box = $(this).find(".tiny_graph_tooltip_box");
	if($box.length) {
		var rect = this.getBoundingClientRect();
		var boxW = $box.outerWidth();
		var boxH = $box.outerHeight();
		var left = rect.right - boxW;
		var top = rect.bottom + 4;
		if(left < 4) left = 4;
		if(top + boxH > window.innerHeight - 4) {
			top = rect.top - boxH - 4;
		}
		$box.css({ top: top + "px", left: left + "px" });
	}
});

function clear_tiny_graph_tooltip() {
	_tiny_graph_training_info = {};
	$("#tiny_graph .tiny_graph_tooltip_box").remove();
}

function hide_training_progress_bar () {
	$("#training_progress_bar").hide();
}

function show_training_progress_bar () {
	$("#training_progress_bar").show();
}

function set_adam_lr (lr) {
	$("#learningRate_adam").val(lr).trigger("change");
}

function set_imgcat (new_nr) {
	// allow empty value: empty = 0 = use the whole dataset
	if (new_nr === "" || new_nr === null || new_nr === undefined) {
		$("#max_number_of_files_per_category").val("").trigger("change");
		return;
	}

	if(!looks_like_number(new_nr)) {
		err(`set_imgcat: ${new_nr} is does not look like a number`);
		return;
	}

	if (!Number.isInteger(Number(new_nr))) {
		err(`set_imgcat: ${new_nr} is does not look like an integer`);
		return;
	}

	$("#max_number_of_files_per_category").val(new_nr).trigger("change");
}

function get_imgcat () {
	var v = $("#max_number_of_files_per_category").val();
	if (v === "" || v === null || v === undefined) return 0;
	var n = Number(v);
	return Number.isNaN(n) ? 0 : n;
}

async function set_data_origin_and_wait(val) {
        $("#data_origin").val(val).trigger("change");
        await wait_for_updated_page(3);
}

async function set_model_dataset(val) {
	$("#model_dataset").val(val).trigger("change");

	await wait_for_updated_page(3);
}

function hide_layer_visualization_tab () {
	$("#layer_visualizations_tab").html("").hide();
}

function get_layer_visualization_tab_str() {
	return $("#layer_visualizations_tab").html();
}

function hide_data_plotter() {
	$("#data_plotter").hide();
	$("#mobile_data_plotter_row, #mobile_pixel_size_row, #mobile_kernel_pixel_size_row").hide();
}

function show_data_plotter() {
	$("#data_plotter").show();
	$("#mobile_data_plotter_row, #mobile_pixel_size_row, #mobile_kernel_pixel_size_row").show();
}

function show_conv_visualizations() {
	$(".hide_when_no_conv_visualizations").hide();
	$(".hide_when_conv_visualizations").show();
}

function hide_conv_visualizations() {
	$(".hide_when_no_conv_visualizations").show();
	$(".hide_when_conv_visualizations").hide();
}

function enabled_saving_history () {
	return $("#save_math_history").is(":checked");
}

function any_trainable_checked() {
	try {
		var checkboxes = document.querySelectorAll('input.input_data.trainable[type="checkbox"]');
		if (!checkboxes || checkboxes.length === 0) {
			return false;
		}
		for (var i = 0; i < checkboxes.length; i++) {
			if (checkboxes[i].checked === true) {
				return true;
			}
		}
		return false;
	} catch (error) {
		return false;
	}
}

function open_help() {
	try {
		var url = 'manual.html';
		var newTab = window.open(url, '_blank');

		if (newTab === null) {
			alert('Popup blocked! Please allow popups for this site to view the manual.');
			console.error('Popup blocked by browser when trying to open: ' + url);
			return false;
		}

		newTab.focus();
		console.log('Manual opened successfully in new tab:', url);
		return true;
	} catch (error) {
		console.error('Error opening manual.html:', error);
		alert('An error occurred while trying to open the manual.');
		return false;
	}
}

function close_popups() {
	close_popup('save_model_dialog');
	close_popup('upload_dialog');
	close_popup('sources_popup');
}
