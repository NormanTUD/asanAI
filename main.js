"use strict";

Array.prototype.last = function() { return this[this.length - 1]; };

function blobToBase64(blobString) {
	const blob = new Blob([blobString]);

	const reader = new FileReader();

	return new Promise((resolve, reject) => {
		reader.onloadend = () => {
			if (reader.error) {
				wrn("Error reading a blob: ", reader.error);
				reject(reader.error);
			} else {
				const _base64String = reader?.result?.split(",")[1];
				if(_base64String) {
					resolve(_base64String);
				} else {
					err(`reader.result was empty`);
				}
			}
		};

		reader.readAsDataURL(blob);
	});
}

function getBase64(file) {
	var fileReader = new FileReader();
	if (file) {
		fileReader.readAsDataURL(file);
	}
	return new Promise((resolve, reject) => {
		fileReader.onloadend = function(event) {
			resolve(event.target.result);
		};
	});
}

function check_all_tabs () {
	function removeLeftOfHash(inputString) {
		const hashIndex = inputString.indexOf("#");
		if (hashIndex !== -1) {
			return inputString.slice(hashIndex + 1);
		} else {
			return inputString;
		}
	}

	var _tab_labels = $("[id$='_tab_label']");

	for (var tab_idx = 0; tab_idx < _tab_labels.length; tab_idx++) {
		var _l = _tab_labels[tab_idx];

		var tab_link = "" + _l;
		var tab_name = removeLeftOfHash(tab_link);

		var _item = $("#" + tab_name);

		if(_item.length != 1) {
			console.error(tab_name + " does not have exactly 1 element!");
		}
	}
}

async function on_resize () {
	if(_website_shown) {
		_update_mobile_bottom_nav();
	}

	// Close mobile panels/drawer FIRST so layer positions are correct
	if(!is_mobile_view()) {
		mobile_close_all();
		mobile_close_drawer();
	}

	await write_descriptions(1);

	if(!is_mobile_view()) {
		if(!$("#ribbon").is(":visible")) {
			$("#ribbon_shower").show();
		}
	}

	await restart_fcnn();
}

function layer_types_that_dont_have_default_options() {
	var no_options = [];
	var all_options = [];
	var keys = Object.keys(layer_options);

	// 1. Collect all unique option keys from all layer types
	for (var key_idx = 0; key_idx < keys.length; key_idx++) {
		var layer_name = keys[key_idx];
		var options_list = layer_options[layer_name]["options"];

		for (var j = 0; j < options_list.length; j++) {
			var this_option = options_list[j];
			if (!all_options.includes(this_option)) {
				all_options.push(this_option);
			}
		}
	}

	// 2. Check each unique option against the defaults object
	for (var option_idx = 0; option_idx < all_options.length; option_idx++) {
		var key = all_options[option_idx];

		if (!(key in layer_options_defaults)) {
			no_options.push(key);

			// Trigger the error reporting for the missing key
			err("Missing default value for option: " + key);
		}
	}

	return no_options;
}

async function has_front_back_camera() {
	let result = {
		hasBack: false,
		hasFront: false,
		videoDevices: []
	};

	try {
		const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
		const devices = await navigator.mediaDevices.enumerateDevices();

		const videoDevices = devices.filter(device => device.kind === "videoinput");
		for (let device of videoDevices) {
			l(language[lang]["found_camera"] + ": " + device.label);
			const label = device.label ? device.label.toLowerCase() : "";
			if (label.includes("back") || label.includes("rück")) {
				result.hasBack = true;
			} else if (label.includes("front")) {
				result.hasFront = true;
			}
		}

		result.videoDevices = videoDevices;

		const tracks = stream.getTracks();
		for (let t of tracks) t.stop();

		return result;
	} catch (e) {
		const msg = "[has_front_back_camera] ";
		if (("" + e).includes("NotAllowedError")) {
			info(msg + language[lang]["webcam_access_denied"]);
		} else if (("" + e).includes("Starting videoinput failed")) {
			err(trm("could_not_start_video_is_it_already_in_use"));
		} else {
			err(msg + e);
		}
		return result;
	}
}

function init_tabs () {
	dbg("[init_tabs] " + language[lang]["initializing_tabs"]);

	var tabs_settings = {
		activate: function (event, ui) {
			if (ui.newPanel.attr("id") == "cnn3d_tab") {
				load_cnn3d_lazily();
			}

			// Charts that were built while their tab was hidden keep Plotly's
			// placeholder width. Resize them as soon as the panel is visible.
			schedule_plotly_resize_after_tab_show(ui.newPanel && ui.newPanel[0]);

			if (ui.newPanel.attr("id") == "weight_surfaces") {
				window.__weight_surfaces_visible = true;
				if (typeof render_weight_surfaces_if_dirty === "function") {
					render_weight_surfaces_if_dirty();
				}
			}

			if (ui.newPanel.attr("id") == "gradient_flow") {
				window.__gradient_flow_visible = true;
				gradientFlowToSummary();
			}

			if (ui.newPanel.attr("id") == "health_status") {
				if (typeof enableAutoRecord === "function" && typeof layerIOStats !== "undefined") {
					layerIOStats.enabled = true;
					enableAutoRecord();
				}
				if (typeof renderLayerIOStats === "function") {
					renderLayerIOStats("health_status");
				}
			}

			if (ui.newPanel.attr("id") == "weight_analysis" && typeof WeightAnalysis !== "undefined") {
				WeightAnalysis.startAutoRefresh("weight_analysis", 5000);
			}

			if (ui.newPanel.attr("id") == "predict_tab" && window._demo_predictions_pending) {
				// The activate event fires before the panel's fade-in applies, so
				// show_prediction's visibility guard would still see the tab as
				// hidden and defer again. Run the (now deduped) workhorse directly.
				$("#example_predictions").html("<div style='display:flex;justify-content:center;align-items:center;min-height:100px;'><div class='spinner'></div></div>");
				if (boot_settled) {
					window._demo_predictions_pending = false;
					_print_example_predictions(); // cannot be await
				}
				// else: boot's final updated_page() is still rebuilding the model.
				// Keep the pending flag; the boot settle code runs the batch once
				// the model is stable (see _init_app_finalization).
			}
		},
		deactivate: function (event, ui) {
			if (ui.panel.attr("id") == "weight_analysis" && typeof WeightAnalysis !== "undefined") {
				WeightAnalysis.stopAutoRefresh();
			}

			// Leaving the weight-surfaces tab: stop its #right_side ResizeObservers
			// from firing (and forcing layout flushes) while the tab is hidden.
			if (ui.panel.attr("id") == "weight_surfaces") {
				window.__weight_surfaces_visible = false;
				if (typeof destroy_weight_surfaces_resizers === "function") destroy_weight_surfaces_resizers();
			}

			// Leaving the gradient_flow tab: stop tf.variableGrads() (a full
			// backward pass) from running on every epoch boundary while the
			// heatmap is offscreen.
			if (ui.panel.attr("id") == "gradient_flow") {
				window.__gradient_flow_visible = false;
			}
		},
		hide: { effect: "fade", duration: 0 },
		show: { effect: "fade", duration: 0 }
	};

	var tablist = $("#tablist");
	$("#ribbon").children().each(function (i, e) {
		var title = $(e).prop("title");
		if(title) {
			var named_id = $(e).prop("id");
			tablist.append(`<li><a href='#${named_id}' data-tr-title='ribbon_tab_${title}_description'><span class='TRANSLATEME_${title}'></span></a></li>`);
		}
	});

	$("#tiny_graph_li").appendTo(tablist);

	$("#ribbon").tabs(tabs_settings);
	$("#right_side").tabs(tabs_settings);
	$("#visualization_tab").tabs(tabs_settings);
	$("#training_tab").tabs(tabs_settings);
	$("#code_tab").tabs(tabs_settings);

	setup_ribbon_compactness();

}

var _cnn3d_lazily_loading = 0;

function _set_cnn3d_loading (loading) {
	var container = document.getElementById("cnn3d");
	if(!container) return;

	if(!loading) {
		if(container._cnn3dLoadingObserver) {
			container._cnn3dLoadingObserver.disconnect();
			container._cnn3dLoadingObserver = null;
		}
		if(container._cnn3dLoadingTimeout) {
			clearTimeout(container._cnn3dLoadingTimeout);
			container._cnn3dLoadingTimeout = null;
		}
		container.querySelectorAll(".cnn3d-loading-placeholder").forEach(function (placeholder) {
			placeholder.remove();
		});
		container.removeAttribute("aria-busy");
		return;
	}

	if(container.querySelector(".cnn3d-loading-placeholder")) {
		return;
	}

	var text = (typeof language !== "undefined" && language[lang] && language[lang]["cnn3d_loading"]) || "Loading 3D network...";
	var placeholder = document.createElement("div");
	placeholder.className = "cnn3d-loading-placeholder";
	placeholder.innerHTML = '<div class="spinner"></div><div class="cnn3d-loading-text" data-tr-text="cnn3d_loading"></div>';
	placeholder.querySelector(".cnn3d-loading-text").textContent = text;
	container.setAttribute("aria-busy", "true");
	container.appendChild(placeholder);

	if(typeof MutationObserver === "undefined") {
		return;
	}

	var observer = new MutationObserver(function () {
		if(container.querySelector(".cnn3d-canvas-wrapper")) {
			_set_cnn3d_loading(false);
		}
	});
	container._cnn3dLoadingObserver = observer;
	observer.observe(container, { childList: true, subtree: true });
	container._cnn3dLoadingTimeout = setTimeout(function () {
		container._cnn3dLoadingTimeout = null;
		_set_cnn3d_loading(false);
	}, 20000);
}

function load_cnn3d_lazily () {
	if (typeof CNN3D !== "undefined") {
		CNN3D.render("cnn3d");
		return;
	}

	if (_cnn3d_lazily_loading) {
		return;
	}

	_cnn3d_lazily_loading = 1;
	_set_cnn3d_loading(true);

	function load_script (src, next) {
		var s = document.createElement("script");
		s.src = src;
		s.onload = function () {
			next();
		};
		s.onerror = function () {
			_cnn3d_lazily_loading = 0;
			_set_cnn3d_loading(false);
			err("Failed to load " + src);
		};
		document.head.appendChild(s);
	}

	load_script("libs/CSS2DRenderer.js", function () {
		load_script("cnn3d.js", function () {
			CNN3D.render("cnn3d");
		});
	});
}

function init_set_all_options () {
	dbg("[init_set_all_options] " + language[lang]["initializing_set_options_for_all"]);
	var initializer_keys = Object.keys(initializers);
	var activation_functions = Object.keys(activations);

	var set_all_bias_initializers = $("#set_all_bias_initializers");
	var set_all_kernel_initializers = $("#set_all_kernel_initializers");
	var set_all_activation_functions = $("#set_all_activation_functions");
	var set_all_activation_functions_except_last_layer = $("#set_all_activation_functions_except_last_layer");

	for (var init_idx = 0; init_idx < initializer_keys.length; init_idx++) {
		set_all_bias_initializers.append($("<option>", {
			value: initializer_keys[init_idx],
			text: initializer_keys[init_idx]
		}));

		set_all_kernel_initializers.append($("<option>", {
			value: initializer_keys[init_idx],
			text: initializer_keys[init_idx]
		}));
	}

	for (var activation_idx = 0; activation_idx < activation_functions.length; activation_idx++) {
		set_all_activation_functions.append($("<option>", {
			value: activation_functions[activation_idx],
			text: activation_functions[activation_idx]
		}));

		set_all_activation_functions_except_last_layer.append($("<option>", {
			value: activation_functions[activation_idx],
			text: activation_functions[activation_idx]
		}));
	}

	document.addEventListener("keyup", function(event) {
		if(shift_pressed && event.key == "Shift") {
			shift_pressed = false;
		}
	});

	function _isTyping() {
		var tag = document.activeElement && document.activeElement.tagName;
		return tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable);
	}

	document.addEventListener("keydown", function(event) {
		if(event.key == "Shift") {
			shift_pressed = true;
		}

		if (event.ctrlKey && event.key === ";") {
			$("#jump_to_interesting_tab").click();
			train_neural_network(); // cannot be async
		} else if (event.ctrlKey && event.key === ",") {
			train_neural_network(); // cannot be async
		} else if (event.ctrlKey && event.key === "L") {
			$("#jump_to_interesting_tab").click();
		} else if (event.ctrlKey && event.altKey && event.key === "h") {
			$("[href='#home_ribbon']").click();
		} else if (event.altKey && event.key === "t") {
			$("[href='#tf_ribbon']").click();
		} else if (event.altKey && event.key === "m") {
			$("#visualization_tab_label").click();
			$("#math_tab_label").click();
		} else if (event.altKey && event.key === "v") {
			$("[href='#visualization_ribbon']").click();
		} else if (!event.ctrlKey && !event.altKey && !event.metaKey && !_isTyping()) {
			if (event.key === "t" || event.key === "T") {
				train_neural_network(); // cannot be await
			} else if (event.key === "p" || event.key === "P") {
				$("#predict_tab_label").click();
				repredict(); // cannot be await
			} else if (event.key === "s" || event.key === "S") {
				$("#summary_tab_label").click();
				write_model_summary_wait();
			} else if (event.key === "v" || event.key === "V") {
				$("#visualization_tab_label").click();
			} else if (event.key === "e" || event.key === "E") {
				$("#code_tab_label").click();
				show_python_container();
			} else if (event.key === " ") {
				event.preventDefault();
				$("#start_stop_training").click();
			} else if (event.key >= "1" && event.key <= "9") {
				var idx = parseInt(event.key) - 1;
				var $dataset = $("#dataset");
				if ($dataset.length && $dataset[0].options.length > idx) {
					$dataset[0].selectedIndex = idx;
					$dataset.trigger("change");
				}
			}
		}
	});

}

function add_mouse_position_tracker () {
	document.addEventListener('mousemove', e => {
		last_mouse_x = e.clientX;
		last_mouse_y = e.clientY;
	});
}

async function init_page_contents (chosen_dataset=false) {
	try {
		dbg("[init_page_contents] " + language[lang]["initializing_page_contents"]);
		skip_predictions = true;
		disabling_saving_status = true;
		global_disable_auto_enable_valid_layer_types = true;
		disable_show_python_and_create_model = true;

		$("#width").val(width);
		$("#height").val(height);

		await init_dataset_category();
		global_disable_auto_enable_valid_layer_types = true;

		try {
			document.getElementById("upload_x_file").addEventListener("change", handle_x_file, false);
			document.getElementById("upload_y_file").addEventListener("change", handle_y_file, false);
			document.getElementById("upload_model").addEventListener("change", upload_model, false);
			document.getElementById("predict_tab_label").addEventListener("click", repredict);
		} catch (e) {
			if(Object.keys(e).includes("message")) {
				e = e.message;
			}

			err("" + e);
		}

		add_mouse_position_tracker();

		await determine_input_shape();

		$("#layers_container").sortable({
			placeholder: "sortable_placeholder",
			axis: "y",
			opacity: 0.6,
			revert: true,
			update: function( ) {
				updated_page(); // cannot be async
			}
		});

		$("#tablist").show();

		is_setting_config = false;

		global_disable_auto_enable_valid_layer_types = false;
		disable_show_python_and_create_model = false;

		if(chosen_dataset) {
			$("#dataset").val(chosen_dataset).trigger("change");
		} else {
			set_architecture_from_url();
			await set_config();
		}

		rename_tmp_onchange();

		disabling_saving_status = false;
		skip_predictions = false;

		hide_dataset_when_only_one();
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		assert(false, e);
	}
}

function dataset_already_there (dataset_name) {
	var already_there = false;
	$("#dataset").children().each(
		function (id, e) {
			if(e.text == dataset_name) {
				already_there = true;
				return;
			}
		}
	);

	return already_there;
}

function init_categories () {
	dbg("[init_categories] " + language[lang]["initializing_categories"]);
	$("#dataset").html("");

	var dataset_names = Object.keys(traindata_struct);
	for (var j = 0; j < dataset_names.length; j++) {
		var dataset_name = dataset_names[j];
		if(!dataset_already_there(dataset_name)) {
			var dataset_value = traindata_struct[dataset_name]["name"];
			var translation_key = "dataset_" + dataset_name;
			var display_name = (language[lang] && language[lang][translation_key]) || traindata_struct[dataset_name]["display"] || dataset_value;

			$("#dataset").append(`<option value="${dataset_value}" data-tr-option="${translation_key}">${display_name}</option>`);
		}
	}

	number_of_initialized_layers = 0;

}

async function hasBothFrontAndBack () {
	if(hasBothFrontAndBackCached === undefined) {
		var has_front_and_back_facing_camera = await has_front_back_camera();
		hasBothFrontAndBackCached = has_front_and_back_facing_camera.hasBack && has_front_and_back_facing_camera.hasFront;
	}

	return hasBothFrontAndBackCached;
}

async function restart_webcams () {
	show_overlay(getCameraSearchHTML());

	if(cam) {
		await show_webcam(1);
	}

	if(cam) {
		await get_data_from_webcam(1);
	}

	if (cam && typeof _webcam_stream_is_active === "function" && !_webcam_stream_is_active()) {
		const wait_start = Date.now();
		while (!_webcam_stream_is_active() && Date.now() - wait_start < 3000) {
			await delay(50);
		}
	}

	remove_overlay();
}

function init_losses_and_metrics () {
	dbg("[init_losses_and_metrics] " + language[lang]["initializing_losses"]);
	for (var loss_idx = 0; loss_idx < losses.length; loss_idx++) {
		$("#loss").append($("<option>", {
			value: losses[loss_idx],
			text: losses[loss_idx]
		}));
	}

	dbg("[init_losses_and_metrics] " + language[lang]["initializing_metrics"]);
	for (var metric_idx = 0; metric_idx < metrics.length; metric_idx++) {
		$("#metric").append($("<option>", {
			value: metrics[metric_idx],
			text: metrics[metric_idx]
		}));
	}

}

async function set_backend() {
	if(!Object.keys(language).includes(lang)) {
		err(`${lang} is not in languages!`);
		return;
	}

	dbg("[set_backend] " + language[lang]["setting_backend"]);
	var backend = get_backend();

	if(!has_webgl) {
		backend = "cpu";
		$("#cpu_backend").prop("checked", true);
		l(language[lang]["no_webgl_using_cpu"]);
	}

	await setBackend(backend);
}

function show_login_stuff_when_session_id_is_set() {
	if(get_cookie("session_id") != null) {
		$("#register").hide();
		$("#logout").show();
		$(".show_when_logged_in").show();
	}
}

function upload_labels_function(evt) {
	if(!window.FileReader) return;
	var reader = new FileReader();

	reader.onloadend = async function(evt) {
		if(evt.target.readyState != 2) return;
		if(evt.target.error) {
			alert("Error while reading labels file");
			return;
		}

		var filecontent = evt.target.result;
		await load_labels_from_json_string(filecontent);
	};

	reader.readAsText(evt.target.files[0]);
}

function upload_custom_images_function (evt) {
	if (!window.FileReader) {
		assert(false, "Your browser may be outdated, as it lacks FileReader. Cannot load zip files without.");
		return;
	}

	if(get_input_shape().length != 3 || get_input_shape()[2] != 3 || get_last_layer_activation_function() != "softmax") {
		err(language[lang]["uploading_custom_images_is_only_supported_for_image_models"]);
		return;
	}

	var reader = new FileReader();

	reader.onloadend = async function(evt) {
		if (evt.target.readyState !== FileReader.DONE) {
			return;
		}

		if (evt.target.error) {
			wrn(language[lang]["error_while_loading_custom_images_zip_file"] + ": " + evt.target.error);
			return;
		}

		var base64String = null;

		try {
			base64String = reader.result;
		} catch (e) {
			if (e.hasOwnProperty("message")) {
				e = e.message;
			}

			err(language[lang]["error_while_getting_reader_result"] + ": " + e);
			return;
		}

		try {
			await read_zip(base64String);
		} catch (e) {
			if (e.hasOwnProperty("message")) {
				e = e.message;
			}

			if (("" + e).includes("Corrupted zip")) {
				Swal.fire({
					icon: "error",
					title: language[lang]["oops"],
					text: language[lang]["the_zip_file_you_uploaded_seems_to_be_corrupt_or_partially_uploaded"]
				});
				return;
			} else if (("" + e).includes("is this a zip file")) {
				Swal.fire({
					icon: "error",
					title: language[lang]["oops"],
					text: language[lang]["it_seems_like_uploading_the_file_has_failed"] + "..."
				});
				return;
			} else {
				throw new Error("Error while reading zip: " + e);
			}
		}
	};

	reader.readAsArrayBuffer(evt.target.files[0]);

}

function upload_tfjs_weights_function (evt) {
	if(!window.FileReader) return;
	var reader = new FileReader();

	reader.onloadend = async function(evt) {
		if(evt.target.readyState != 2) return;
		if(evt.target.error) {
			alert("Error while reading weights file");
			return;
		}

		var filecontent = evt.target.result;
		await set_weights_from_string(filecontent, 0, 1);

		//add_layer_debuggers();

		$("#predictcontainer").show();
	};

	reader.readAsText(evt.target.files[0]);
}

function set_upload_functions_onchange_handlers () {
	document.getElementById("upload_labels").onchange = upload_labels_function;
	document.getElementById("upload_custom_images").onchange = upload_custom_images_function;
	document.getElementById("upload_tfjs_weights").onchange = upload_tfjs_weights_function;
}

function set_check_number_vales_interval() {
	try {
		setInterval(check_number_values, 500);
	} catch (e) {
		wrn("[document.ready] Function check_number_values not found: " + e);
	}

}

function set_last_layer_shape_test_interval() {
	try {
		setInterval(function () {
			if (!model) return;
			last_shape_layer_warning(); // cannot be async
		}, 1000);
	} catch (e) {
		wrn("[document.ready] Function write_model_summary_wait not found: " + e);
	}
}

function set_write_model_summary_interval () {
	try {
		setInterval(write_model_summary_wait, 1000);
	} catch (e) {
		wrn("[document.ready] Function write_model_summary_wait not found: " + e);
	}
}

// Circuit-breaker watchdog: measures the real delta between ticks. If the
// main thread repeatedly takes >3 s for a 1 s tick, something (layout flush
// storm, stuck update) is starving the event loop — suspend the periodic
// layout readers for 10 s so the browser can drain the queue.
var _layout_stall_last_tick = 0;
var _layout_stall_slow_count = 0;

function _layout_stall_watchdog() {
	var now = Date.now();
	if (_layout_stall_last_tick) {
		var delta = now - _layout_stall_last_tick;
		if (delta > 3000) {
			_layout_stall_slow_count++;
			if (_layout_stall_slow_count >= 2) {
				_layout_stall_suspend_until = now + 10000;
				_layout_stall_slow_count = 0;
				dbg("[layout_stall_watchdog] event loop stalled " + delta + " ms; suspending periodic layout readers for 10 s");
			}
		} else {
			_layout_stall_slow_count = 0;
		}
	}
	_layout_stall_last_tick = now;
}

function set_auto_intervals () {
	set_check_number_vales_interval();
	set_write_model_summary_interval();
	set_last_layer_shape_test_interval();

	setInterval(_layout_stall_watchdog, 1000);
	setInterval(model_is_ok, 300);
	setInterval(label_debugger_icon_ok, 300);
	// Pass force=0 so the 2 s rate gate inside _temml() applies. Calling it
	// bare (force defaults to 1) bypassed the gate and forced a :visible
	// layout flush over every formula 2x/second. Skip entirely while the
	// event loop is stalling.
	setInterval(function() { if (Date.now() < _layout_stall_suspend_until) return; _temml(0); }, 500);
	// _clean_custom_tensors disposes tensors that an in-flight predict/fit may
	// still reference. Skip while training is active.
	setInterval(function () {
		if (typeof started_training !== "undefined" && started_training) return;
		_clean_custom_tensors();
	}, 800);
	// force_restart_fcnn reads model.layers and can race with an in-flight
	// fit(); skip while training is active. The :visible check inside forces
	// a layout flush, so skip it while the event loop is stalling too.
	setInterval(function () {
		if (typeof started_training !== "undefined" && started_training) return;
		if (Date.now() < _layout_stall_suspend_until) return;
		force_restart_fcnn(); // await not possible
	}, 500);
	// repredict_if_not_image_but_image_is_shown triggers model.predict() and
	// shares the GPU queue with the training fit(); skip while training.
	setInterval(function () {
		if (typeof started_training !== "undefined" && started_training) return;
		if (Date.now() < _layout_stall_suspend_until) return;
		repredict_if_not_image_but_image_is_shown(); // await not possible
	}, 200);
	// trigger_plot() goes through should_skip_update -> get_weights_as_string(),
	// which serializes every weight tensor of the model. On page load the
	// predict tab is hidden, the plot is invisible, and the work is pure
	// waste (~25 % of load time before this gate).
	//
	// Gate on the predict TAB (#predict_tab) — NOT on #plotly_predict itself.
	// #plotly_predict starts with style="display:none" and only becomes
	// visible after the first render, so gating on it was a chicken-and-egg:
	// the first render never fired (regression that broke
	// test_if_plotter_is_shown). The tab is visible the moment the user
	// clicks its label, before any plot exists.
	setInterval(function () {
		if (Date.now() < _layout_stall_suspend_until) return;
		var tab = document.getElementById("predict_tab");
		if (!tab || !check_visible(tab)) return;
		trigger_plot();
	}, 500);
	setInterval(function () { if (Date.now() < _layout_stall_suspend_until) return; write_descriptions(); }, 500); // await not possible here
	setInterval(function () { if (Date.now() < _layout_stall_suspend_until) return; show_layer_description_when_layer_is_visible(); }, 500);
}

async function try_to_set_backend() {
	dbg("[document.ready] " + language[lang]["trying_to_set_backend"]);
	await set_backend();
	dbg("[document.ready] " + language[lang]["backend_set"]);
}

function set_values_from_url () {
	var urlParams = new URLSearchParams(window.location.search);

	var epochs = urlParams.get("epochs");
	if(epochs && looks_like_number(epochs) && Number.isInteger(Number(epochs))) {
		set_epochs(epochs);
	}

	var imgcat = urlParams.get("imgcat");
	if(imgcat && looks_like_number(imgcat) && Number.isInteger(Number(imgcat))) {
		set_imgcat(imgcat);
	}

	if(urlParams.get("show_layer_data")) {
		$("#show_layer_data").prop("checked", true).trigger("change");
	}

	var valsplit = urlParams.get("valsplit");
	if(valsplit && looks_like_number(valsplit)) {
		$("#validationSplit").val(valsplit).trigger("change");
	}

	if(urlParams.get("no_jump_to_interesting_tab")) {
		$("#jump_to_interesting_tab").prop("checked", false).trigger("change");
	}

	if(urlParams.get("autostart_training")) {
		train_neural_network(); // cannot be async
	}

	var data_source = urlParams.get("data_source");
	if(data_source && $("#data_origin option").filter(function() { return this.value === data_source; }).length > 0) {
		$("#data_origin").val(data_source).trigger("change");
	}
}

function set_architecture_from_url () {
	var urlParams = new URLSearchParams(window.location.search);
	var architecture = urlParams.get("architecture");
	if (architecture && Object.prototype.hasOwnProperty.call(traindata_struct, architecture)) {
		var $option = $("#dataset option").filter(function() { return this.value === architecture; });
		if ($option.length === 0) {
			return;
		}
		// Mark the option with the `selected` content attribute as well, so a
		// browser restoring form state from history keeps this choice instead of
		// falling back to the first option.
		$option.attr("selected", "selected");
		$("#dataset").val(architecture);
		// Re-derive the per-model dataset override (#model_dataset) from the new
		// choice; otherwise it keeps the default dataset's weight-file and the
		// data loader fetches from the wrong directory.
		init_weight_file_list();
	}
}

function set_theme_from_cookie() {
	let cookie_theme = get_cookie("theme");
	if (cookie_theme) {
		let $chooser = $("#theme_choser");
		if ($chooser.find("option[value='" + cookie_theme + "']").length > 0) {
			dbg("[document.ready] " + language[lang]["has_cookie_for"] + " " + cookie_theme);
			$chooser.val(cookie_theme).trigger("change");
			dbg("[document.ready] " + language[lang]["theme_set"]);
		} else {
			dbg("[warning] Invalid theme in cookie: " + cookie_theme + " — falling back to lightmode");
			$chooser.val("lightmode").trigger("change");
		}
	}
}

function set_optimizer_metadata_input_change() {
	$(".optimizer_metadata_input"). change(function(event) {
		updated_page(); // cannot be async
	});
}

function set_webgl_backend() {
	$("#webgl_backend").prop("checked", true).trigger("change");
}

var _website_shown = false;

function _update_mobile_bottom_nav() {
	var bottomNav = document.getElementById('mobile_bottom_nav');
	if(bottomNav) {
		bottomNav.classList.toggle('mobile-visible', is_mobile_view());
	}
}

function show_website_and_hide_loader() {
	$("#mainsite").show();
	$("#status_bar").show();
	if (typeof update_status_bar_log_tooltip === "function") {
		update_status_bar_log_tooltip();
	}
	var loader = document.getElementById("loading_icon_wrapper");
	if(loader) {
		loader.classList.add("is-settled");
		setTimeout(function () {
			loader.classList.add("is-revealing");
		}, 250);
		setTimeout(function () {
			if(window.LoaderNetwork && window._loaderNet) {
				window.LoaderNetwork.destroy(window._loaderNet);
				window._loaderNet = null;
			}
			if(loader.parentNode) loader.parentNode.removeChild(loader);
		}, 850);
	}
	update_ribbon_compactness();
	_website_shown = true;
	_update_mobile_bottom_nav();
}

function set_model_and_label_debugger () {
	model_is_ok_icon = $("#model_is_ok_icon");
	label_debugger_icon = $("#label_debugger_icon");
}

function temml_or_catch() {
	try {
		_temml();
	} catch (e) {
		if(("" + e).includes("not an object")) {
			// ignore
		} else {
			err(e);
		}
	}
}

function show_long_loading_time_message () {
	var end_loading_time = Date.now();

	var __loading_time_seconds = Math.abs(start_loading_time - end_loading_time) / 1000;
	var __loading_time_display = human_readable_time(__loading_time_seconds);
	var __max_loading_time__ = 10;
	if(typeof window.__ASANAI_MAX_LOADING_TIME_SECONDS__ === "number" && window.__ASANAI_MAX_LOADING_TIME_SECONDS__ > 0) {
		__max_loading_time__ = window.__ASANAI_MAX_LOADING_TIME_SECONDS__;
	}

	if(__loading_time_seconds > __max_loading_time__) {
		err(sprintf(language[lang]["loading_time_took_more_than_n_seconds_which_is_too_slow"], __max_loading_time__));
	} else {
		dbg(sprintf(language[lang]["loading_took_n_seconds"], __loading_time_display));
	}

	return __loading_time_display;
}

function autoset_dark_theme_if_user_prefers_it () {
	if(!get_cookie("theme") && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches && get_cookie("theme") != "darkmode") {
		$("#theme_choser").val("darkmode").trigger("change");
	}
}

async function predict_handdrawn_if_applicable () {
	if(atrament_data.sketcher && input_shape_is_image()) {
		await predict_handdrawn();
	}
}

function add_error_event_listener () {
	window.addEventListener("error", async function(e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		try {
			await send_bug_report();
		} catch (error) {
			console.warn("[add_error_event_listener] Could not send bug report:", error);
		}
	});
}

function show_snow_when_applicable () {
	var urlParams = new URLSearchParams(window.location.search);
	var today = new Date();
	var forceSnowParam = urlParams.get("force_snow");

	if (today.getMonth() === 11 && today.getDate() === 24 || forceSnowParam) {
		try {
			show_snow();
		} catch (error) {
			wrn(`${language[lang]["error_at_executing_show_snow"]}: ${error}`);
		}
	}

}

function check_if_lang () {
	if(!Object.keys(language).includes(lang)) {
		err(lang + " is not in languages!");
		return false;
	}
	return true;
}

function show_user_agent_debug_if_applicable() {
	if(Object.keys(navigator).includes("userAgent") && navigator.userAgent) {
		dbg(`User-Agent: ${navigator.userAgent}`);
	}
}

function show_default_tab_labels () {
	show_tab_label("summary_tab_label");
	show_tab_label("predict_tab_label");
	show_tab_label("code_tab_label");
	show_tab_label("training_data_tab_label", 1);
}

function sleep(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkAndRunTests() {
	const params = new URLSearchParams(window.location.search);
	const runTestsParam = params.get('run_tests');

	await sleep(10);

	if (runTestsParam === '0' || runTestsParam === '1') {
		await run_tests(Number(runTestsParam));
	}
}

function create_styled_upload_buttons() {
	var inputs = document.querySelectorAll('input[type="file"]');
	if (!inputs || inputs.length === 0) {
		console.warn("Could not find any upload elements.");
		return;
	}

	inputs.forEach(function(input) {
		if (input.dataset.styled === "true") {
			return;
		}

		// Skip the zip upload input — it has its own button
		if (input.id === "zip_upload_input") {
			input.dataset.styled = "true";
			return;
		}

		input.style.position = "absolute";
		input.style.opacity = "0";
		input.style.pointerEvents = "none";
		input.style.width = "0";
		input.style.height = "0";
		input.dataset.styled = "true";

		var button = document.createElement('button');
		button.type = "button";
		button.className = "styled-upload-btn";
		button.innerHTML = "📤 <span class='TRANSLATEME_upload_images'></span>";

		button.addEventListener('click', function() {
			input.click();
		});

		if (input.parentNode) {
			input.parentNode.insertBefore(button, input.nextSibling);
		} else {
			err("Parent element of file upload element could not be determined");
		}

		update_translations(); // await not possible here
	});
}

async function repredict_if_not_image_but_image_is_shown() {
	if($(".full_example_image_prediction").is(":visible") && !input_shape_is_image()) {
		await predict_own_data_and_repredict();
	}
}

function is_plotly_element_visible(element) {
        if (!element) {
                return false;
        }

        if (!document.body.contains(element)) {
                return false;
        }

        if (element.offsetParent === null) {
                return false;
        }

        if (element.clientWidth === 0) {
                return false;
        }

        if (element.clientHeight === 0) {
                return false;
        }

        return true;
}

function resize_single_plotly_element(element) {
        var resize_result;

        if (!element) {
                console.error("resize_single_plotly_element: element is null");
                return false;
        }

        if (typeof Plotly === "undefined") {
                console.error("resize_single_plotly_element: Plotly not loaded");
                return false;
        }

        if (!is_plotly_element_visible(element)) {
                return false;
        }

        try {
                resize_result = Plotly.Plots.resize(element);
                return true;
        } catch (error) {
                console.error("resize_single_plotly_element: resize failed");
                console.trace(error);
                return false;
        }
}

function resize_all_plotly_elements() {
        var elements;
        var i;
        var element;

        elements = document.querySelectorAll("[id^='plotly_']");

        if (!elements) {
                return false;
        }

        for (i = 0; i < elements.length; i++) {
                element = elements[i];
                resize_single_plotly_element(element);
        }

        return true;
}

// Plots created while their tab was hidden get Plotly's fallback width and do
// not notice that the tab later became visible. Resize once the browser has
// laid the panel out (and once more after fonts/controls settle), otherwise
// the training charts stay at roughly half the screen width.
function schedule_plotly_resize_after_tab_show(panel) {
        if (!panel || typeof resize_all_plotly_elements !== "function") {
                return;
        }

        if (!panel.querySelector("[id^='plotly_']")) {
                return;
        }

        var resize = function() {
                if (typeof resize_all_plotly_elements === "function") {
                        resize_all_plotly_elements();
                }
        };

        if (typeof requestAnimationFrame === "function") {
                requestAnimationFrame(resize);
        } else {
                setTimeout(resize, 0);
        }
        setTimeout(resize, 120);
        setTimeout(resize, 400);
}

function register_plotly_resize_listener() {
        window.addEventListener("resize", function() {
                resize_all_plotly_elements();
        });
}

function register_plotly_mutation_observer() {
        var observer;
        var observer_config;

        observer_config = {
                childList: true,
                subtree: true
        };

        observer = new MutationObserver(function(mutations) {
                var i;
                var j;
                var mutation;
                var added_node;

                for (i = 0; i < mutations.length; i++) {
                        mutation = mutations[i];

                        if (!mutation.addedNodes) {
                                continue;
                        }

                        for (j = 0; j < mutation.addedNodes.length; j++) {
                                added_node = mutation.addedNodes[j];

                                if (!added_node) {
                                        continue;
                                }

                                if (added_node.nodeType !== 1) {
                                        continue;
                                }

                                if (added_node.id && added_node.id.indexOf("plotly_") === 0) {
                                        setTimeout(function(node) {
                                                resize_single_plotly_element(node);
                                        }.bind(null, added_node), 50);
                                }
                        }
                }
        });

        observer.observe(document.body, observer_config);
}

function register_resize_observers() {
        register_plotly_resize_listener();
        register_plotly_mutation_observer();
        resize_all_plotly_elements();

	show_layer_description_when_layer_is_visible();
}

// ============================================================
// boot profiling — opt-in via ?boot_profile=1. Each line is
// "[BOOT <ms since boot>ms <Δms since last line>] <label>".
// ============================================================
window.__boot_profile = /[?&]boot_profile=1(&|$)/.test(window.location.search);
var __boot_t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
var __boot_last = __boot_t0;
function __boot_log(label) {
	if (!window.__boot_profile) return;
	var now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
	var total = String(Math.round(now - __boot_t0)).padStart(6);
	var delta = String(Math.round(now - __boot_last)).padStart(5);
	__boot_last = now;
	try { console.log("[BOOT " + total + "ms Δ" + delta + "ms] " + label); } catch (e) {}
}
__boot_log("main.js: enter");

async function _init_app_backend_and_ui(LM) {
	__boot_log("_init_app_backend_and_ui: enter");
	check_all_tabs();
	__boot_log("check_all_tabs done");

	if(!check_if_lang()) {
		return false;
	}

	load_msg_set_steps(11);
	__boot_log("load_msg_set_steps done");

	load_msg_advance(LM["loading_step_backend"] || "Setting up backend...");
	await try_to_set_backend();
	__boot_log("try_to_set_backend done");

	assert(layer_types_that_dont_have_default_options().length == 0, "There are layer types that do not have default options");

	load_msg_advance(LM["loading_step_losses"] || "Initializing losses & metrics...");
	init_losses_and_metrics();
	__boot_log("init_losses_and_metrics done");

	show_login_stuff_when_session_id_is_set();

	load_msg_advance(LM["loading_step_tabs"] || "Initializing tabs...");
	init_tabs();
	__boot_log("init_tabs done");

	load_msg_advance(LM["loading_step_options"] || "Initializing layer options...");
	init_set_all_options();
	__boot_log("init_set_all_options done");

	load_msg_advance(LM["loading_step_categories"] || "Initializing datasets...");
	init_categories();
	__boot_log("init_categories done");

	load_msg_advance(LM["loading_step_page"] || "Building page contents...");
	await init_page_contents();
	__boot_log("init_page_contents done (this includes set_config -> compile_model #1)");

	load_msg_advance(LM["loading_step_preview"] || "Loading image previews...");
	await force_download_image_preview_data();
	__boot_log("force_download_image_preview_data done");

	set_upload_functions_onchange_handlers();
	return true;
}

async function _init_app_data_and_handlers(LM) {
	__boot_log("_init_app_data_and_handlers: enter");
	load_msg_advance(LM["loading_step_data"] || "Loading training data...");
	await change_data_origin();
	__boot_log("change_data_origin done (this includes compile_model #2 via create_and_compile_model_or_show_error)");

	window.onresize = on_resize;
	set_auto_intervals();
	allow_edit_input_shape();
	copy_options();
	copy_values();
	show_hide_augment_tab();
	set_values_from_url();
	set_theme_from_cookie();

	const predict_handdrawn_canvas = $("#predict_handdrawn_canvas");
	get_drawing_board_on_page(predict_handdrawn_canvas, "sketcher", "predict_handdrawn();", null, null);
	set_optimizer_metadata_input_change();
	alter_text_webcam_series();
	set_webgl_backend();

	void(0); l(`Git-Hash: ${git_hash}, TFJS-Version: ${tf.version["tfjs-core"]}`);
	invert_elements_in_dark_mode();
	click_on_graphs = 0;
	await allow_editable_labels();
}

async function _init_app_finalization(LM) {
	__boot_log("_init_app_finalization: enter");
	load_msg_advance(LM["loading_step_predict"] || "Generating initial prediction...");
	await show_prediction(0, 1);
	__boot_log("show_prediction done (model.predict on example images)");
	await predict_handdrawn_if_applicable();
	__boot_log("predict_handdrawn_if_applicable done");

	change_all_initializers();
	__boot_log("change_all_initializers done");

	load_msg_advance(LM["loading_step_descriptions"] || "Writing layer descriptions...");
	await write_descriptions(1);
	__boot_log("write_descriptions done (DOM layout + MD5)");

	load_msg_advance(LM["loading_step_ready"] || "Almost ready...");
	__boot_log(">>> loader about to hide");
	show_website_and_hide_loader();
	__boot_log("<<< loader hidden (this is the point the user is waiting for)");

	await restart_fcnn(1);
	temml_or_catch();
	set_model_and_label_debugger();
	show_default_tab_labels();
	await change_optimizer();
	add_error_event_listener();
	show_snow_when_applicable();

	finished_loading = true;

	await updated_page();

	// The model is now stable (updated_page above finalized it). Allow the
	// deferred demo-batch prediction to run, and run it now if the user already
	// opened the predict tab while the model was still settling.
	boot_settled = true;
	if (window._demo_predictions_pending && !is_hidden_or_has_hidden_parent($("#predict_tab"))) {
		window._demo_predictions_pending = false;
		_print_example_predictions(); // cannot be await
	}

	autoset_dark_theme_if_user_prefers_it();
	setRibbonTooltips();
	setOptimizerTooltips();

	document.getElementById('navbar1').addEventListener('click', function(event) {
		add_label_sidebar();
	});

	await checkAndRunTests();

	var __loading_time = show_long_loading_time_message();
	show_user_agent_debug_if_applicable();
	create_styled_upload_buttons();
	register_resize_observers();

	// WeightAnalysis auto-refresh is started on first activation of its tab
	// (see tabs_settings in init_tabs) — the full weight analysis must not
	// run on a timer while the tab is hidden.
	dimensionalityRiver("dimensionality_river");
	activationAtlas("activation_atlas");
	gradientFlowToSummary();
	create_loss_landscape();
	create_topological_analyzer();

	// Space Warps parked in todo/ (see todo/space_warps_tab_snippets.txt)
	// if (typeof NeuralSpaceWarps !== "undefined") {
	// 	NeuralSpaceWarps.start({
	// 		debug: true,
	// 		target: "#space_warps_content"
	// 	});
	// }

	dbg(`${language[lang]["loading_the_site_took"]} ${__loading_time}`);
}

function reset_form_controls_to_defaults() {
	document.querySelectorAll('input, select, textarea').forEach(function(el) {
		try {
			if (el.type === 'checkbox' || el.type === 'radio') {
				el.checked = el.defaultChecked;
			} else if (el.tagName === 'SELECT') {
				var defaultOption = el.querySelector('option[selected]');
				if (defaultOption) {
					el.value = defaultOption.value;
				} else {
					el.selectedIndex = 0;
				}
			} else if (el.type === 'file') {
				// File-Inputs können nicht programmatisch gesetzt werden, überspringen
				return;
			} else {
				el.value = el.defaultValue;
			}
		} catch (e) {
			// Manche Elemente (z.B. file inputs) werfen DOMException beim Setzen von value
		}
	});
}

$(document).ready(async function() {
	// Reset values the browser may have restored from history *before* the
	// async boot applies the saved configuration. Doing this on pageshow (which
	// fires after load) raced with boot: on slow pages the reset wiped the
	// config (input shape, width/height, layer count) after set_config() had
	// applied it, so model creation failed. See test_pageshow_does_not_reset_app_state.
	reset_form_controls_to_defaults();

	var LM = language[lang];

	if(window.LoaderNetwork) {
		var canvas = document.getElementById("loader-network-canvas");
		if(canvas) {
			requestAnimationFrame(function () {
				requestAnimationFrame(function () {
					window._loaderNet = window.LoaderNetwork.attach(canvas, {
						targetCount: 50,
						minCount: 24,
						densityDivis: 5000,
						maxLinkPx: 200,
						linkAlpha: 0.5,
						nodeAlpha: 0.8,
						speed: 0.042,
						wobble: 0.032
					});
				});
			});
		}
	}

	var ok = await _init_app_backend_and_ui(LM);
	if (!ok) return;

	await _init_app_data_and_handlers(LM);
	await _init_app_finalization(LM);
});
