"use strict";

async function check_low_filter_warning() {
	var layer_types = $(".layer_type");
	var all_layer_settings = $(".layer_setting");

	const number_of_layers = get_number_of_layers();

	for (var layer_idx = 0; layer_idx < number_of_layers; layer_idx++) {
		var type = $(layer_types[layer_idx]).val();

		if (type && (type.includes("conv") && !type.includes("Transpose"))) {
			var filters_val = get_item_value(layer_idx, "filters");

			var warn_key = "conv_low_filter_warning";

			if (looks_like_number(filters_val) && parse_int(filters_val) <= 1) {
				layer_warning_container(layer_idx, '<span class="TRANSLATEME_' + warn_key + '"></span>');
			} else {
				remove_layer_warning(layer_idx, warn_key);
			}
		}

		var $units_input = $(all_layer_settings[layer_idx]).find(".units");
		if ($units_input.length) {
			var units_val = $units_input.val();
			var warn_key = "layer_low_units_warning";

			if (looks_like_number(units_val) && parse_int(units_val) <= 1 && layer_idx < number_of_layers - 1) {
				layer_warning_container(layer_idx, '<span class="TRANSLATEME_' + warn_key + '"></span>');
			} else {
				remove_layer_warning(layer_idx, warn_key);
			}
		}
	}

	await update_translations();
}

async function except (errname, e) {
	remove_overlay();

	await write_descriptions();
	await enable_everything();

	if(Object.keys(e).includes("message")) {
		e = e.message;
	}

	wrn(errname + ": " + e + ". Resetting model.");
	console.trace();
	await write_error(e, null, null);
	throw new Error(e);
}

async function get_model_config_hash () {
	var arr = [];
	$("#layers_container").find("input, checkbox, select").each(function (i, x) {
		if($(x).attr("type") == "checkbox") {
			arr.push($(x).is(":checked"));
		} else {
			arr.push($(x).val());
		}
	});

	// Include training config (loss / optimizer / metric / epochs) so that
	// changing any of these triggers a real model.compile() instead of the
	// compile_model() fast-path. Without this, set_loss/set_metric change
	// model.optimizer's DOM inputs but not the hash — the fast-path skips
	// the actual compile, model.optimizer stays stale, and the next
	// training run dies with "Model or optimizer is null/undefined after
	// await compile_model()".
	var $loss = $("#loss");
	var $optimizer = $("#optimizer");
	var $metric = $("#metric");
	var $epochs = $("#epochs");
	if ($loss.length)     arr.push("loss=" + $loss.val());
	if ($optimizer.length) arr.push("optimizer=" + $optimizer.val());
	if ($metric.length)   arr.push("metric=" + $metric.val());
	if ($epochs.length)   arr.push("epochs=" + $epochs.val());

	var str = arr.join(";;;;;;;;;");

	var res = await md5(str);

	return res;
}

async function dispose_model_before_creating_a_new_one() {
	try {
		await dispose_model_data_tensors();
		await dispose_model_tensors();
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err(e);
	}

	try {
		if (typeof reset_math_caches === "function") {
			reset_math_caches();
		}
	} catch(e) {}
}

async function dispose_model_data_tensors() {
	if(global_model_data) {
		var model_data_tensors = find_tensors_with_is_disposed_internal(global_model_data);
		for (var tensor_idx = 0; tensor_idx < model_data_tensors.length; tensor_idx++) {
			await dispose(model_data_tensors[tensor_idx]);
		}
	}
}

async function dispose_model_tensors() {
	if(model && Object.keys(model).includes("layers") && model?.layers?.length) {
		if (model && model.length >= 0) {
			for (var layer_idx = 0; layer_idx < model?.layers?.length; layer_idx++) {
				await dispose(model?.layers[layer_idx]?.bias);
				await dispose(model?.layers[layer_idx]?.kernel);
			}
		}

		if (model) {
			await dispose(model);
		}
	}
}

async function _create_model () {
	var _create_model_uuid = uuidv4();

	// Bounded wait: a leaked queue entry (see the has_missing_values early
	// return below) must never block model creation forever — that stalled
	// every later compile_model()/updated_page() and froze the page.
	var _wait_start = Date.now();
	while (create_model_queue.length) {
		if (Date.now() - _wait_start > 15000) {
			dbg("[_create_model] create_model_queue did not drain within 15 s; clearing it to avoid a permanent stall");
			create_model_queue = [];
			break;
		}
		await delay(50);
	}

	create_model_queue.push(_create_model_uuid);

	if(has_missing_values) {
		l(language[lang]["not_creating_model_because_values_are_missing"]);
		create_model_queue = create_model_queue.filter(function(ee) { return ee !== _create_model_uuid; });
		return model;
	}

	try {
		await dispose_model_before_creating_a_new_one();

		model = await create_model(model);
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		create_model_queue = create_model_queue.filter(function(ee) { return ee !== _create_model_uuid; });

		if(("" + e).includes("undefined has no properties")) {
			wrn("[create_model] Trying to work on undefined model. This may be the case when this function is called, but the model is currently being rebuilt.");
			return;
		} else if(("" + e).includes("Input 0 is incompatible with layer")) {
			throw new Error("[create_model] " + e);
		} else if(("" + e).includes("BaseConv expects config.kernelSize to be number")) {
			throw new Error("[create_model] " + e);
		} else if(("" + e).includes("targetShape is undefined")) {
			wrn("[create_model] " + e);
		} else if(("" + e).includes("ReferenceError")) {
			wrn("[create_model] " + e);
		} else if(("" + e).includes("The channel dimension of the input should be defined")) {
			wrn("[create_model] " + e);
		} else if(("" + e).includes("model is undefined")) {
			wrn("[create_model] Currently, the model is undefined. This may be fatal, but may also not be");
		} else if(("" + e).includes("model.layers[i] is undefined")) {
			wrn("[create_model] " + e);
		} else if(("" + e).includes("Inputs to DepthwiseConv2D should have rank") || ("" + e).includes("Inputs to SeparableConv2D should have rank")) {
			wrn("[create_model] " + e);
		} else if(("" + e).includes("Cannot read properties of undefined (reading 'layers')")) {
			wrn("[create_model] " + e);
			return;
		} else if(("" + e).includes("Cannot read properties of undefined")) {
			wrn("[create_model] " + e);
			return;
		} else if(("" + e).includes("identifier starts immediately after numeric literal")) {
			wrn("[create_model] " + e);
			return;
		} else if(
			("" + e).includes("Convolution layer expected config.filters to be a 'number' > 0 but got undefined") ||
			("" + e).includes("The kernelSize argument must be an integer or tuple of 2 integers") ||
			("" + e).includes("The strides argument must be an integer or tuple of 2 integers") ||
			("" + e).includes("Expected units to be a positive integer, but got undefined") ||
			("" + e).includes("have a defined dimension but the layer received an input with shape")
		) {
			wrn("[create_model] " + e);
			return;
		} else if (("" + e).includes("Improper config format") || ("" + e).includes("not in config")) {
			err(`[create_model] ${e}`);
			return;
		} else if (("" + e).includes(`expected config.filters to be a 'number' > 0 but got`) || ("" + e).includes(`Tensor must have a shape comprised of positive integers but got shape`)) {
			err(`[create_model] ${e} (this will usually auto-correct!)`);
			return;
		} else {
			await except("ERROR1", "" + e);
			if(mode == "beginner") {
				Swal.fire({
					icon: "error",
					title: language[lang]["oops"],
					text: "" + e
				});
			} else {
				l(language[lang]["error"] + ": " + e);
			}
		}
	}

	create_model_queue = create_model_queue.filter(function(ee) { return ee !== _create_model_uuid; });

	await add_layer_debugger_if_model();

	reset_math_history();
}

async function add_layer_debugger_if_model () {
	if(!disable_layer_debuggers && model) {
		await add_layer_debuggers();
	}
}

async function _get_recreate_model(new_model_config_hash) {
	var recreate_model = false;

	if(model_config_hash != new_model_config_hash || no_weights_current_status_hash != await get_current_status_hash(0)) {
		recreate_model = true;
	}

	if(model_is_trained) {
		if(model_config_hash == new_model_config_hash) {
			recreate_model = false;
		} else {
			recreate_model = true;
			if(recreate_model) {
				model_is_trained = false;
			}
		}
	}

	return recreate_model;
}

function find_tensors_with_is_disposed_internal(obj, tensorList = []) {
	if (typeof obj === "object") {
		if (obj.isDisposedInternal !== undefined) {
			tensorList.push(obj);
		}
		for (const key in obj) {
			find_tensors_with_is_disposed_internal(obj[key], tensorList);
		}
	}

	return tensorList;
}

async function create_model_or_throw () {
	try {
		if (!has_usable_input_shape()) {
			debug_input_shape_context("create_model_or_throw");
			return;
		}

		model = await create_model(model, await get_model_structure());
	} catch (e) {
		throw new Error(e);
	}
}

async function recreate_model_if_needed (new_model_config_hash) {
	// Don't recreate model if training is in progress or about to start
	if (started_training) {
		return;
	}

	if (!has_usable_input_shape()) {
		debug_input_shape_context("recreate_model_if_needed");
		return;
	}

	var recreate_model = await _get_recreate_model(new_model_config_hash);
	if(recreate_model) {
		model_is_trained = false;
		reset_summary();
		await _create_model();
		await last_shape_layer_warning();
	}
}

async function _compile_model_ensure_exists() {
	if (!model) {
		if (finished_loading) {
			dbg("compile_model: " + language[lang]["model_not_given"]);
		}

		if (global_model_data) {
			var model_data_tensors = find_tensors_with_is_disposed_internal(global_model_data);
			for (var tensor_idx = 0; tensor_idx  < model_data_tensors.length; tensor_idx++) {
				await dispose(model_data_tensors[tensor_idx]);
			}
		}

		await create_model_or_throw();
	}
}

async function _compile_model_save_restore_weights(config_changed, new_model_config_hash) {
	var saved_weights_json = null;
	if (!config_changed && !started_training && model && model.layers && model.layers.length) {
		saved_weights_json = await get_weights_as_json(model);
	}

	await recreate_model_if_needed(new_model_config_hash);

	if (saved_weights_json && !started_training && model && model.layers && model.layers.length) {
		try {
			var current_weights_json = await get_weights_as_json(model);
			if (current_weights_json && saved_weights_json &&
				JSON.stringify(saved_weights_json.map(w => Array.isArray(w) ? get_shape_from_array(w) : null)) ===
				JSON.stringify(current_weights_json.map(w => Array.isArray(w) ? get_shape_from_array(w) : null))) {
				await set_weights_from_json_object(saved_weights_json, true, true, model);
			} else {
				math_clear_editables();
			}
		} catch (e) {
			dbg("[compile_model] Could not restore weights after recreation: " + e);
		}
	}

	if (config_changed) {
		math_clear_editables();
	}
}

async function _compile_model_do_compile(new_model_config_hash) {
	if(!model) {
		dbg(`[compile_model] ${language[lang]["no_model_to_compile"]}!`);
		return false;
	}

	// Bounded wait: if a concurrent _create_model() leaks its queue entry the
	// old unbounded loop ran forever and updated_page() never finished — the
	// page stayed on the wait cursor and looked hung.
	var _compile_wait_start = Date.now();
	while (create_model_queue.length || !model) {
		if (Date.now() - _compile_wait_start > 15000) {
			if (create_model_queue.length) {
				dbg("[_compile_model_do_compile] clearing stale create_model_queue after 15 s");
				create_model_queue = [];
			}
			if (!model) {
				dbg("[_compile_model_do_compile] no model after 15 s; aborting compile");
				return false;
			}
			break;
		}
		await delay(10);
	}

	if (!global_model_data) {
		wrn(language[lang]["global_model_data_is_empty"]);
	}

	var model_to_compile = model;

	if (typeof model_to_compile.compile !== "function") {
		dbg("model has no compile() method");
		return false;
	}

	try {
		await get_model_data();

		// The global model can be replaced (or set to undefined) by a concurrent
		// create_model/compile_model while we were awaiting get_model_data().
		// In that case compiling the stale reference would throw
		// "Cannot read properties of undefined (reading 'compile')", so abort
		// gracefully instead. The new model will be compiled by its own caller.
		if (!model || model !== model_to_compile || typeof model_to_compile.compile !== "function") {
			dbg("[compile_model] model changed while getting model data, skipping compile");
			return false;
		}

		const compile_data = {
			optimizer: global_model_data.optimizer,
			loss: global_model_data.loss,
			metrics: [global_model_data.metric]
		};

		model_to_compile.compile(compile_data);
		model_config_hash = new_model_config_hash;

		if (typeof pyodideOnModelChanged === "function") {
			pyodideOnModelChanged();
			pyodideEditorStop();
		}
	} catch (e) {
		return e;
	}

	return true;
}

async function compile_model(recursion_level=0) {
	var __cm_t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
	function __cm_log(label) {
		if (!window.__boot_profile) return;
		var now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
		try { console.log("[BOOT/COMPILE +" + Math.round(now - __cm_t0) + "ms] " + label); } catch (e) {}
	}
	__cm_log("enter (recursion=" + recursion_level + ")");

	l(language[lang]["compiling_model"]);

	if(recursion_level > 3) {
		err(language[lang]["recursion_level_for_compile_model_too_high"]);
		return;
	}

	assert(get_number_of_layers() >= 1, "Need at least 1 layer.");

	var new_model_config_hash = await get_model_config_hash();
	__cm_log("get_model_config_hash done");
	assert(typeof(new_model_config_hash) == "string", "new model config has is not a string");

	var config_changed = (model_config_hash != new_model_config_hash);

	await _compile_model_ensure_exists();
	__cm_log("_compile_model_ensure_exists done");

	await _compile_model_save_restore_weights(config_changed, new_model_config_hash);
	__cm_log("_compile_model_save_restore_weights done");

	var compile_result = await _compile_model_do_compile(new_model_config_hash);
	__cm_log("_compile_model_do_compile done");

	if (compile_result === false) return;
	if (compile_result !== true) {
		var ret = await handle_model_compile_error(compile_result, recursion_level);
		if(ret === true) return;
		if(ret !== false) return ret;
	}

	reset_background_color_for_all_layers();
	try_to_set_output_shape_from_model();
	write_model_summary_wait();
	await plot_model_plot(true);
}

async function plot_model_plot(force=false) {
	if (_plot_done && !force) return ModelPlotter.plot("plotly_predict", force);

	var el = $("#plotly_predict")[0];
	if (!el) return;

	clearTimeout(_plot_timer);
	_plot_timer = setTimeout(function(){
		trigger_plot_when_visible(el, force);
	}, 150);
}

function trigger_plot_when_visible (el, force) {
	if (el.__plot_visibility_observer) {
		el.__plot_visibility_observer.disconnect();
		el.__plot_visibility_observer = null;
	}

	if (_plot_interval) {
		clearInterval(_plot_interval);
		_plot_interval = null;
	}

	if (typeof ResizeObserver === "undefined") {
		if (check_visible(el)) {
			trigger_plot(force);
			return;
		}

		if (!_plot_interval) {
			_plot_interval = setInterval(function(){
				if (check_visible(el)) {
					clearInterval(_plot_interval);
					_plot_interval = null;
					trigger_plot(force);
				}
			}, 100);
		}
		return;
	}

	var observer = new ResizeObserver(function(entries) {
		var entry = entries[entries.length - 1];
		if (!entry) return;

		var box = entry.borderBoxSize;
		if (Array.isArray(box)) box = box[0];
		var width = box ? box.inlineSize : entry.contentRect.width;
		var height = box ? box.blockSize : entry.contentRect.height;

		if (width <= 0 || height <= 0) return;

		observer.disconnect();
		if (el.__plot_visibility_observer === observer) {
			el.__plot_visibility_observer = null;
		}
		trigger_plot(force);
	});

	el.__plot_visibility_observer = observer;
	observer.observe(el);
}

function check_visible(el) {
	return el.offsetWidth > 0 && el.offsetHeight > 0;
}

function trigger_plot(force) {
	_plot_done = true;
	ModelPlotter.plot("plotly_predict", force);
}

async function handle_model_compile_error (e, recursion_level) {
	if(Object.keys(e).includes("message")) {
		e = e.message;
	}

	if(("" + e).includes("model is empty")) {
		set_model_layer_warning(0, "" + e);

		for (var layer_idx = 0; layer_idx < $("#layer_setting").length; layer_idx++) {
			set_layer_background(layer_idx, "red");
			has_missing_values = true;
		}
	} else if (("" + e).includes("e is null")) {
		err("[compile_model] " + e);
		await delay(1000);
		return await compile_model(recursion_level + 1);
	} else if (("" + e).includes("model.compile is not a function") || ("" + e).includes("Cannot read properties of undefined (reading 'compile')")) {
		// The model was replaced or disposed (set to undefined) while we were about
		// to compile it. This is a harmless race during rapid model re-creation.
		dbg("[compile_model] " + e);
		return true;
	} else {
		if(e) {
			err("" + e);
		} else {
			await except("ERROR2", "Unknown error");
		}

		return true;
	}

	return false;
}

function try_to_set_output_shape_from_model () {
	try {
		$("#outputShape").val(JSON.stringify(model.outputShape));
	} catch (e) {
		if(("" + e).includes("model is undefined")) {
			wrn("[compile_model] model is undefined while compile_model");
		} else {
			throw new Error(e);
		}
	}
}

function reset_background_color_for_all_layers () {
	for (var layer_idx = 0; layer_idx < $("#layer_setting").length; layer_idx++) {
		set_layer_background(layer_idx, "");
	}
}

function get_weight_type_name_from_option_name (option_name) {
	if(typeof(option_name) != "string") {
		wrn(`[get_weight_type_name_from_option_name] get_weight_type_name_from_option_name(option_name = ${option_name}), typeof(option_name) = ${typeof(option_name)}`);
		return;
	}

	if(option_name.match(/_/)) {
		for (var valid_initializer_idx = 0; valid_initializer_idx < valid_initializer_types.length; valid_initializer_idx++) {
			var v = valid_initializer_types[valid_initializer_idx];
			var re = new RegExp("^" + v + "(?:_.*)?$");
			if(option_name.match(re)) {
				return v;
			}
		}
	} else {
		return option_name;
	}

	return option_name;
}

function get_data_for_conv_option(data, type, option_name, layer_idx) {
	const js_name = get_js_name(option_name);

	if(typeof type != "string") {
		err(`get_data_for_conv_option: type is not a string, but ${typeof type} (type: >${type}<)`);
		return;
	}

	if (type.endsWith("1d")) {
		const val_x = get_item_value(layer_idx, option_name + "_x");
		if(looks_like_number(val_x)) {
			const int_x = parse_int(val_x);
			data[js_name] = [int_x];
		} else {
			wrn(`Invalid option for ${option_name} in layer ${layer_idx} (${type}). Does not look like a number.`);
		}
	} else if (type.endsWith("2d") || type.endsWith("2dTranspose")) {
		const val_x = get_item_value(layer_idx, option_name + "_x");
		const val_y = get_item_value(layer_idx, option_name + "_y");

		if(!looks_like_number(val_x) || !looks_like_number(val_y)) {
			wrn(`Invalid option for ${option_name} in layer ${layer_idx} (${type}). At least one value does not look like a number.`);
		} else {
			const int_x = parse_int(val_x);
			const int_y = parse_int(val_y);
			data[js_name] = [int_x, int_y];
		}
	} else if (type.endsWith("3d")) {
		const val_x = get_item_value(layer_idx, option_name + "_x");
		const val_y = get_item_value(layer_idx, option_name + "_y");
		const val_z = get_item_value(layer_idx, option_name + "_z");
		if(!looks_like_number(val_x) || !looks_like_number(val_y) || !looks_like_number(val_z)) {
			wrn(`Invalid option for ${option_name} in layer ${layer_idx} (${type}). At least one value does not look like a number.`);
		} else {
			const int_x = parse_int(val_x);
			const int_y = parse_int(val_y);
			const int_z = parse_int(val_z);
			data[js_name] = [int_x, int_y, int_z];
		}
	} else {
		alert("Unknown layer type: " + type);
	}

	return data;
}

function get_data_for_layer (type, layer_idx, first_layer) {
	assert(typeof(type) == "string", type + " is not a string but " + typeof(type));
	assert(typeof(layer_idx) == "number", layer_idx + " is not a number but " + typeof(layer_idx));
	assert(typeof(first_layer) == "boolean", first_layer + " is not a boolean but " + typeof(first_layer));

	var data = {
		"name": type + "_" + (layer_idx + 1)
	};

	if(layer_idx == 0 || first_layer) {
		data["inputShape"] = get_input_shape();
	}

	for (let j = 0; j < layer_options[type]["options"].length; j++) {
		var option_name = layer_options[type]["options"][j];
		assert(typeof(option_name) == "string", option_name + " is not string but " + typeof(option_name));

		if(["pool_size", "kernel_size", "strides"].includes(option_name)) {
			data = get_data_for_conv_option(data, type, option_name, layer_idx);
		} else if(["trainable", "use_bias"].includes(option_name) ) {
			try {
				data[get_js_name(option_name)] = get_item_value(layer_idx, option_name);
			} catch (e) {
				if(Object.keys(e).includes("message")) {
					e = e.message;
				}

				if(("" + e).includes("identifier starts immediately after numeric literal")) {
					err("" + e);
				} else {
					throw new Error(e);
				}
			}
		} else if(["size", "dilation_rate"].includes(option_name)) {
			var value = get_item_value(layer_idx, option_name);

			if(isCommaSeparatedIntegers(value)) {
				var code_str = "[" + value + "]";

				data[get_js_name(option_name)] = eval(code_str);
			} else {
				err(`${option_name} for layer ${layer_idx} (type: ${type}) is not a comma-seperated list of values, but ${value}`);
			}
		} else if(option_name == "rate") {
			data["rate"] = parse_float(get_item_value(layer_idx, "dropout"));
		} else if(["epsilon", "momentum", "dropout_rate"].includes(option_name)) {
			var this_val = get_item_value(layer_idx, option_name);
			if(looks_like_number(this_val)) {
				data[get_js_name(option_name)] = parse_float(this_val);
			} else {
				const potential_wrn = `${option_name} did not look like a number at layer ${layer_idx}`;

				wrn(potential_wrn);
			}
		} else if(option_name == "activation" && $($($($(".layer_setting")[layer_idx]).find("." + option_name)[0])).val() == "None") {
			// Do nothing if activation = None
			data["activation"] = null;
		} else if (valid_initializer_types.includes(get_key_name_camel_case(get_weight_type_name_from_option_name(option_name))) && option_name.includes("nitializer")) {
			let weight_type = get_weight_type_name_from_option_name(option_name);

			let initializer_name = get_item_value(layer_idx, weight_type + "_initializer");
			if(initializer_name) {
				let initializer_config = get_layer_initializer_config(layer_idx, weight_type);
				let initializer_config_string = JSON.stringify(initializer_config);
				data[get_key_name_camel_case(weight_type) + "Initializer"] = {"name": initializer_name, "config": initializer_config};
			}
		} else if (valid_initializer_types.includes(get_key_name_camel_case(get_weight_type_name_from_option_name(option_name))) && option_name.includes("egularizer")) {
			let weight_type = get_weight_type_name_from_option_name(option_name);
			let regularizer_name = get_item_value(layer_idx, weight_type + "_regularizer");
			if(regularizer_name) {
				let regularizer_config = get_layer_regularizer_config(layer_idx, weight_type);
				let regularizer_config_string = JSON.stringify(regularizer_config);
				data[get_key_name_camel_case(weight_type) + "Regularizer"] = {"name": regularizer_name, "config": regularizer_config};
			}
		} else {
			let elem = $($($(".layer_setting")[layer_idx]).find("." + option_name)[0]);
			let value = $(elem).val();

			if($(elem).is(":checkbox")) {
				data[get_js_name(option_name)] = value == "on" ? true : false;
			} else {
				if(value == "") {
					if(!option_name.includes("constraint")) {
						wrn("[get_data_for_layer] Something may be wrong here! Value for '" + option_name.toString() + "' is ''");
					}
				} else {
					data[get_js_name(option_name)] = is_numeric(value) ? parse_float(value) : value;
				}
			}
		}
	}

	delete data["visualize"];

	return data;
}

async function get_model_structure(is_fake_model = 0) {
	var first_layer = true; // seperate from i because first layer may be input layer (which is not a "real" layer)
	var structure = [];

	var num_of_layers = get_number_of_layers();

	assert(num_of_layers >= 1, "number of layers must be at least 1 or more");

	for (var layer_idx  = 0; layer_idx < num_of_layers; layer_idx++) {
		var layer_type = $($($(".layer_setting")[layer_idx]).find(".layer_type")[0]);
		var type = $(layer_type).val();
		if(typeof(type) !== "undefined" && type) {
			var data = get_data_for_layer(type, layer_idx, first_layer);

			try {
				var layer_info = {
					"type": type,
					"data": data
				};
				structure.push(layer_info);

				first_layer = false;
			} catch (e) {
				wrn("[get_model_structure] " + language[lang]["failed_to_add_layer_type"] + type + ": " + e);
				header("DATA:");
				log(data);
				$($(".warning_container")[layer_idx]).show();
				$($(".warning_layer")[layer_idx]).html(e);

			}

			traindebug("tf.layers." + type + "(", data, ")");
		} else {
			if(finished_loading) {
				wrn(`${language[lang]["get_model_structure_is_empty_for_layer"]} ${layer_idx}`);
			}
		}
	}

	await write_descriptions();

	layer_structure_cache = JSON.stringify(structure);

	assert(typeof(structure) == "object", `structure is not an object, but of type '${typeof structure}'`);

	return structure;
}

function is_number_array (value) {
	if(typeof(value) == "object") {
		for (var val_idx = 0; val_idx < value.length; val_idx++) {
			if(typeof(value[val_idx]) != "number") {
				return false;
			}
		}
		return true;
	}

	return false;
}

function is_valid_parameter (keyname, value, layer) {
	assert(typeof(keyname) == "string", "keyname " + keyname + " is not a string but " + typeof(keyname));
	assert(["string", "number", "boolean", "object"].includes(typeof(value)), value + " is not a string/number/boolean but " + typeof(value));
	assert(typeof(layer) == "number", layer + " is not a number but " + typeof(layer));

	if(
		(["units", "filters", "beta"].includes(keyname) && typeof(value) == "number") ||
		(["pointwiseRegularizer", "depthwiseRegularizer", "kernelRegularizer", "biasRegularizer", "activityRegularizer", "kernelInitializer", "biasInitializer", "gammaInitializer", "gammaRegularizer", "betaInitializer", "depthwiseInitializer", "pointwiseInitializer", "betaRegularizer", "gammaRegularizer"].includes(keyname) && (typeof(value) == "object") || ["zeros", "ones"].includes(value)) ||
		(["unitForgetBias", "center", "scale", "unroll", "trainable", "useBias", "stateful", "returnSequences", "returnState", "goBackwards"].includes(keyname) && typeof(value) == "boolean") ||
		(["name", "betaConstraint", "gammaConstraint"].includes(keyname) && typeof(value) == "string") ||
		(["recurrentInitializer", "depthwiseInitializer", "pointwiseInitializer", "movingMeanInitializer", "movingVarianceInitializer", "betaInitializer", "gammaInitializer"].includes(keyname) && ["constant", "glorotNormal", "glorotUniform", "heNormal", "heUniform", "identity", "leCunNormal", "leCunUniform", "ones", "orthogonal", "randomNormal", "randomUniform", "truncatedNormal", "varianceScaling", "zeros", "string", "l1", "l2", "l1l2"].includes(value)) ||
		(keyname == "dtype" && ["float32", "int32", "bool", "complex64", "string"].includes(value)) ||
		(keyname == "padding" && ["valid", "same", "causal"].includes(value)) ||
		(["activation", "recurrentActivation"].includes(keyname) && ["LeakyReLU", "elu", "hardSigmoid", "linear", "relu", "relu6",  "selu", "sigmoid", "softmax", "softplus", "softsign", "tanh", "swish", "mish"].includes(value)) ||
		(["kernelSize", "poolSize", "strides", "dilationRate", "size"].includes(keyname) && (is_number_array(value) || typeof(value) == "number")) ||
		(keyname == "implementation" && [1, 2].includes(value)) ||
		(keyname == "biasConstraint" && ["maxNorm", "minNorm"].includes(value)) ||
		(keyname == "interpolation" && ["nearest", "bilinear"].includes(value)) ||
		(keyname == "inputShape" && layer == 0 && (typeof(value) == "object" || is_number_array(value))) ||
		(keyname == "targetShape" && is_number_array(value)) ||
		(["alpha", "stddev", "depthMultiplier"].includes(keyname) && typeof(value) == "number") ||
		(keyname == "axis" && typeof(value) == "number" && parse_int(value) == value) ||
		(["recurrentDropout", "dropout", "rate", "dropout_rate"].includes(keyname) && typeof(value) == "number" && value >= 0 && value <= 1) ||
		(["epsilon"].includes(keyname) && typeof(value) == "number" && value >= 0) ||
		(["theta"].includes(keyname) && typeof(value) == "number") ||
		(["maxValue", "momentum"].includes(keyname) && typeof(value) == "number") ||
		(["seed"].includes(keyname) && typeof(value) == "number") ||
		(["kernelConstraint", "biasConstraint", "pointwiseConstraint", "depthwiseConstraint"].includes(keyname) && ["maxNorm", "minMaxNorm", "nonNeg", "unitNorm"].includes(value)) ||
		(["cell"].includes(keyname) && typeof(value).includes("object"))
	) {
		return true;
	}

	//log("keyname: ", keyname, "value: ", value, "layer:", layer);

	return false;
}

function get_key_name_camel_case(keyname) {
	assert(typeof(keyname) == "string", `keyname "${keyname}" is not a string, but ${typeof(keyname)}`);

	var letters = keyname?.split("");

	if (!letters) {
		return "";
	}

	var results = [];

	var next_is_camel_case = false;
	for (var letter_idx = 0; letter_idx < letters.length; letter_idx++) {
		if(letters[letter_idx] == "_") {
			next_is_camel_case = true;
		} else {
			if(next_is_camel_case) {
				results.push(letters[letter_idx].toUpperCase());
				next_is_camel_case = false;
			} else {
				results.push(letters[letter_idx]);
			}
		}
	}

	return results.join("");
}

function remove_empty(obj) {
	var res = Object.fromEntries(Object.entries(obj).filter(([_, v]) => v != null));

	return res;
}

async function get_html_from_model () {
	var html = "";

	html += "<html>" + "\n";
	html += "	<head>\n";
	html += "		<meta charset='UTF-8'>\n";
	html += "		<title>Example Network</title>\n";
	html += `		<script src='https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@${tf.version["tfjs-core"]}/dist/tf.min.js'></script>\n`;
	html += `		<script src='https://code.jquery.com/jquery-${$().jquery}.js'></script>\n`;
	html += "		<!--<link href='main.css' rel='stylesheet' />-->\n";
	html += "	</head>\n";
	html += "	<body>\n";
	html += "		<script type='text/javascript'>\n";
	html += "			var model;\n";
	html += "			var labels = ['" + labels.join("', '") + "'];\n";
	html += "			var divide_by = " + $("#divide_by").val() + ";\n";
	html += "			async function load_model () {\n";
	html += "				model = await tf.loadLayersModel('./model.json');\n";
	html += "			}\n";
	var input_shape_is_image_val = input_shape_is_image();
	if(input_shape_is_image_val) {
		html += "			var load_file = (function(event) {\n";
		html += "				var output = document.getElementById('output');\n";
		html += "				$('#output').removeAttr('src');\n";
		html += "				output.src = URL.createObjectURL(event.target.files[0]);\n";
		html += "				output.onload = async function() {\n";
		html += "					await load_model();\n";
		html += "					URL.revokeObjectURL(output.src);\n";
		html += "					var img = $('#output')[0];\n";
		html += "					img.height = model?.layers[0]?.input?.shape[1];\n";
		html += "					img.width = model?.layers[0]?.input?.shape[2];\n";
		html += "					var tensor = tf.browser.fromPixels(img);\n";
		html += "					tensor = tf.divNoNan(tensor, divide_by);\n";
		html += "					var results_tensor = await model.predict(tensor.expandDims());\n";
		html += "					var results = results_tensor.dataSync();\n";
		html += "					var html = '<pre>';\n";
		html += "					for (var result_idx = 0; result_idx < results.length; result_idx++) {\n";
		html += "						var label = labels[result_idx % labels.length];\n";
		html += "						html += label + ': ' + results[result_idx] + \"\\n\";\n";
		html += "					}\n";
		html += "					html += '</pre>';\n";
		html += "					$('#results').html(html);\n";
		html += "					$('#results_container').show();\n";
		html += "				};\n";
		html += "				$('#output').show();\n";
		html += "			});\n";
	} else {
		html += "			async function predict() {\n";
		html +=	"				await load_model();\n";
		html += "				var input = $('#inputtensor').val()\n";
		html += "				var tensor = tf.tensor(eval(input));\n";
		html += "				tensor = tf.divNoNan(tensor, divide_by);\n";
		html += "				var prediction_tensor = await model.predict(tensor);\n";
		html += "				var results = await prediction_tensor.dataSync();\n";
		html += "				var html = '<pre>';\n";
		html += "				for (var result_idx = 0; result_idx < results.length; result_idx++) {\n";
		html += "					var label = labels[result_idx % labels.length];\n";
		html += "					if(label) {\n";
		html += "						html += label + ': ' + results[result_idx] + \"\\n\";\n";
		html += "					} else {\n";
		html += "						html += results[result_idx] + '\\n';\n";
		html += "					}\n";
		html += "				}\n";
		html += "				html += '</pre>';\n";
		html += "				$('#results').html(html);\n";
		html += "			}\n";
	}
	html += "			</script>\n";
	if(input_shape_is_image_val) {
		html += "				<input type='file' id='upload_img' onchange='load_file(event)' />\n";
		html += "			<div id='results_container' style='display: none'>\n";
		html += "				<img id='output' />\n";
		html += "				<div id='results'></div>\n";
		html += "			</div>\n";
	} else {
		html += "			<textarea style='width: 500px; height: 200px;' id='inputtensor'></textarea><br>\n";
		html += "			<button onclick='predict()'>Predict</button>\n";
		html += "			<div id='results'></div>\n";
		html +=	"			<script>\n";
		html +=	"				async function write_placeholder() {\n";
		html +=	"					await load_model();\n";
		html +=	"					var shape = model?.layers[0]?.input.shape;\n";
		html +=	"					shape.shift();\n";
		html += "					$('#inputtensor').attr('placeholder', 'Shape: [[' + shape.join(', ') + ']]');\n";
		html +=	"				}\n";
		html +=	"				write_placeholder();\n";
		html +=	"			</script>\n";
	}
	html += "        </body>\n";
	html += "</html>" + "\n";

	return html;
}

function check_initializers(data, has_keys) {
	for (var i = 0; i < valid_initializer_types.length; i++) {
		var init_type = valid_initializer_types[i];

		// Initializer (keeps original behaviour exactly)
		var keynameInit = get_key_name_camel_case(init_type + "Initializer");
		if (has_keys.includes(keynameInit)) {
			let original_name = data[keynameInit]["name"];
			if (typeof(original_name) == "string") {
				var options_stringified = JSON.stringify(data[keynameInit]["config"]);
				if (original_name) {
					var execute_this_string = "tf.initializers." + original_name + "(" + options_stringified + ")";
					try {
						data[keynameInit] = eval(execute_this_string);
					} catch (e) {
						void(0); err("Error: ", e, "execute_this_string:", execute_this_string);
						console.trace();
					}
				} else {
					data[keynameInit] = null;
				}
			}
		}

		var keynameReg = get_key_name_camel_case(init_type + "Regularizer");
		if (has_keys.includes(keynameReg)) {
			var reg_data = data[keynameReg];
			if (reg_data && typeof reg_data === "object" && "name" in reg_data) {
				let original_name = reg_data.name;
				if (typeof original_name === "string" && original_name && original_name != "none") {
					try {
						data[keynameReg] = eval("tf.regularizers." + original_name + "(" + JSON.stringify(reg_data.config) + ")");
					} catch (e) {
						err(e);
						console.trace();
					}
				} else {
					data[keynameReg] = null;
				}
			} else {
				// kein "name"-Feld oder reg_data null/undefined
				data[keynameReg] = null;
			}
		}
	}

	return data;
}

function isCommaSeparatedIntegers(ts) {
	try {
		if (typeof ts !== 'string') {
			return false;
		}

		var regex = /^\s*\d+(\s*,\s*\d+)*\s*$/;

		return regex.test(ts);
	} catch (error) {
		console.error("Error in isCommaSeparatedIntegers:", error);
		return false;
	}
}

function _check_data(data, type, layer_idx) {
	if (!data) {
		err(language[lang]["data_is_undefined"]);
		return;
	}

	const no_units_error_layer_types = ["flatten", "conv", "reshape", "dropout", "elu", "leakyrelu", "softmax", "thresholdedrelu", "layernormalization", "depthwise", "seperable", "up", "average", "max", "alpha", "gaussian", "debug"];

	const rules = [
		{
			condition: (d) => d.dropout_rate !== undefined && type === "dropout",
			transform: (d) => { d.rate = d.dropout_rate; delete d.dropout_rate; }
		},
		{
			condition: (d) => ["lstm", "gru", "simpleRNN"].includes(type) && d.rate !== undefined,
			transform: (d) => { d.dropout = d.rate; delete d.rate; }
		},
		{
			condition: (d) => typeof d.targetShape === "string" || typeof d.targetShape === "number",
			transform: (d) => {
				if(isCommaSeparatedIntegers(d.targetShape.toString())) {
					d.targetShape = eval("[" + d.targetShape + "]");
				} else {
					const default_target_shape = calculate_default_target_shape(layer_idx);
					err(`Target shape "${d.targetShape}" is not a valid comma-seperated integer-list. Will default to [${default_target_shape.join(",")}]`);
					d.targetShape = default_target_shape;
				}
			}
		},
		{
			condition: (d) => typeof d.size === "string",
			transform: (d) => { d.size = eval("[" + d.size + "]"); }
		},
		{
			condition: (d) => Array.isArray(d.dilationRate) && d.dilationRate.length === 0,
			transform: (d) => { d.dilationRate = null; }
		},
		{
			condition: (d) => d.name && !no_units_error_layer_types.some(prefix => d.name.startsWith(prefix)) && d.units === undefined,
			transform: (d) => {
				var base_name = d.name;
				base_name = base_name.replace(/_\d+$/, "");

				if(Object.keys(layer_options[base_name]["options"]).includes("units")) {
					if(finished_loading) {
						wrn(`[_check_data] units was not defined. Using 2 as default. Layer type: ${d.name}, d: ${JSON.stringify(d)}`);
					}

					d.units = 2;
				}
			}
		},
		{
			condition: (d) => ["strides","kernelSize"].some(k => d[k] !== undefined),
			transform: (d) => {
				["strides","kernelSize"].forEach(k => {
					if (d[k] && (isNaN(d[k][0]) || d[k][0] === undefined)) {
						d[k] = d[k].map(() => 1);
					}
				});
			}
		}
	];

	for (const rule of rules) {
		try {
			if (rule.condition(data)) {
				rule.transform(data);
			}
		} catch (e) {
			err(e);
		}
	}

	try {
		data = check_initializers(data, Object.keys(data));
	} catch(e){
		log("====================");
		console.log(e);
		log("====================");
		err(e);
	}

	if(type === "rnn") {
		try {
			const lstm_cells = [];
			for (let data_idx = 0; data_idx < data.units; data_idx++) {
				lstm_cells.push(tf.layers.RNNCell({units: data.units}));
			}
			data.cell = lstm_cells;
			log(data);
		} catch(e) { err(e); }
	}

	try { data = remove_empty(data); } catch(e){ err(e); }

	return data;
}

function add_kernel_and_bias_to_custom_tensors(added_layer, model_uuid) {
	if(added_layer === undefined || added_layer === null) {
		err(`[add_kernel_and_bias_to_custom_tensors] added_layer was undefined or null`);
		return;
	}

	if(!model_uuid) {
		err(`[add_kernel_and_bias_to_custom_tensors] model_uuid was empty`);
		return;
	}

	if(added_layer["bias"]) {
		_custom_tensors["" + added_layer.bias.id] = ["UUID:" + model_uuid, added_layer.bias, "[bias in _add_layer_to_model]"];
		_clean_custom_tensors();
	}

	if(added_layer["kernel"]) {
		_custom_tensors["" + added_layer.kernel.id] = ["UUID:" + model_uuid, added_layer.kernel, "[kernel in _add_layer_to_model]"];
		_clean_custom_tensors();
	}
}

async function _add_layers_to_model(model_structure, fake_model_structure, model_uuid) {
	var inputShape = get_input_shape();

	if (!Array.isArray(inputShape) || inputShape.length === 0) {
		debug_input_shape_context("_add_layers_to_model");
		return null;
	}

	var inputLayer = tf.input({shape: inputShape});

	if (!fake_model_structure) {
		_custom_tensors["" + inputLayer.id] = ["UUID:" + model_uuid, inputLayer, "[model in tf_sequential]"];
		_clean_custom_tensors();
	}

	var currentOutput = inputLayer;
	var tensor_history = [inputLayer]; // tensor_history[k] = tensor feeding into layer k

	for (let model_structure_idx = 0; model_structure_idx < model_structure.length; model_structure_idx++) {
		var type = model_structure[model_structure_idx]["type"];
		var data = model_structure[model_structure_idx]["data"];

		data = _check_data(data, type, model_structure_idx);

		// Remove inputShape from data since the functional API handles it via the input tensor
		delete data["inputShape"];

		_set_layer_gui(data, fake_model_structure, model_structure_idx);

		try {
			var result = await _add_layer_to_model(type, data, fake_model_structure, model_structure_idx, currentOutput, model_uuid);

			if (result === false) {
				if (!fake_model_structure) {
					err(`[_add_layers_to_model] ${language[lang]["failed_to_add_layer_type"]} ${type}`);
				} else {
					dbg(`[_add_layers_to_model] ${language[lang]["failed_to_add_layer_type"]} ${type} (${language[lang]["but_ok_because_fake_model"]})`);
				}
				return null;
			}

			currentOutput = result;

			// === SKIP CONNECTION LOGIC (forward) ===
			// A skip enabled on layer j with count n targets layer (j + n).
			// If this layer is the target, add the source layer's tensor to the output.
			for (var j = 0; j < model_structure_idx; j++) {
				var skip_info_j = get_skip_connection_info(j);
				if (skip_info_j.enabled && !skip_connection_excluded_types.includes(type)) {
					var skip_n_j = skip_info_j.skip_count || 1;
					if (j + skip_n_j === model_structure_idx) {
						try {
							var skip_source = tensor_history[j];
							currentOutput = apply_skip_connection(skip_source, currentOutput, skip_info_j.strength, type, j);
						} catch (skip_err) {
							var skip_msg = skip_err.message || skip_err;
							wrn(`[_add_layers_to_model] Skip failed: layer ${j} -> layer ${model_structure_idx}: ${skip_msg}. Continuing without skip.`);
						}
					}
				}
			}

			tensor_history.push(currentOutput);
		} catch (e) {
			var msg = "" + e;
			msg = msg.replace(/^(Error:\s*)+/, "Error: ");
			layer_warning_container(model_structure_idx, msg);
			await write_descriptions();
			throw new Error(e);
		}
	}

	var new_model = tf.model({inputs: inputLayer, outputs: currentOutput});

	// Filter out BOTH InputLayer AND internal skip-connection layers
	// so that model.layers.length matches the GUI layer count
	var allLayers = new_model.layers;
	var visibleLayers = allLayers.filter(function(l) {
		if (l.getClassName() === "InputLayer") return false;
		var lname = l.name || "";
		if (lname.includes("skip_proj_") || lname.includes("skip_add_") || lname.includes("skip_scale_")) return false;
		return true;
	});

	Object.defineProperty(new_model, "layers", {
		get: function() { return visibleLayers; },
		configurable: true,
		enumerable: true
	});

	new_model._allLayers = allLayers;
	new_model["uuid"] = model_uuid;

	if (!fake_model_structure) {
		_custom_tensors["" + new_model.id] = ["UUID:" + model_uuid, new_model, "[model in tf_sequential]"];
		_clean_custom_tensors();
	}

	return new_model;
}

/**
 * Reads the skip connection initializer setting from skip_connection_settings
 * for the given layer index. Returns a TF.js initializer object or null.
 */
function _get_skip_initializer_config(layer_idx) {
	if (!skip_connection_settings[layer_idx]) {
		return null;
	}

	var initializer_name = skip_connection_settings[layer_idx].initializer;
	if (!initializer_name || initializer_name === "none") {
		return null;
	}

	var initializer_params = skip_connection_settings[layer_idx].initializer_params || {};

	try {
		var execute_string = "tf.initializers." + initializer_name + "(" + JSON.stringify(initializer_params) + ")";
		return eval(execute_string);
	} catch (e) {
		wrn("[_get_skip_initializer_config] Could not create initializer '" + initializer_name + "': " + e);
		return null;
	}
}

async function _add_layer_to_model (type, data, fake_model_structure, model_structure_idx, currentOutput, model_uuid) {
	try {
		var new_layer;
		if(layer_options[type]["custom"]) {
			new_layer = new (eval(type))(data);
		} else {
			new_layer = tf.layers[type](data);
		}

		var layerOutput = new_layer.apply(currentOutput);

		add_kernel_and_bias_to_custom_tensors(new_layer, model_uuid);

		// Check output shape for issues
		var new_output_shape = layerOutput.shape;
		if(new_output_shape) {
			throw_if_output_shape_contains_0(new_output_shape);
		}

		set_layer_background(model_structure_idx, "");

		return layerOutput;
	} catch (e) {
		if (!fake_model_structure) {
			var original_error = e && e.message ? e.message : ("" + e);
			var layer_data_json = "";
			var input_shape_json = "";

			try { layer_data_json = JSON.stringify(data); } catch (json_error) { layer_data_json = String(data); }
			try { input_shape_json = JSON.stringify(currentOutput && currentOutput.shape); } catch (json_error) { input_shape_json = String(currentOutput && currentOutput.shape); }

			console.error(`[_add_layers_to_model] layer ${model_structure_idx} (${type}) failed: ${original_error}`);
			console.error(`[_add_layers_to_model] layer data: ${layer_data_json}`);
			console.error(`[_add_layers_to_model] input shape: ${input_shape_json}`);
			console.error(`[_add_layers_to_model] raw input shape: ${$("#inputShape").val()}, dataset: ${$("#dataset").val()}, model dataset: ${$("#model_dataset").val()}, data origin: ${$("#data_origin").val()}`);
			debug_input_shape_context("add_layer_failed");

			if (e && e.stack) {
				console.error(e.stack);
			}
		}

		await handle_add_to_layer_model_catch(fake_model_structure, e, model_structure_idx, type, data, currentOutput, model_uuid);

		return false;
	}
}

async function handle_add_to_layer_model_catch (fake_model_structure, e, model_structure_idx, type, data, currentOutput, model_uuid) {
	if(Object.keys(e).includes("message")) {
		e = e.message;
	}

	if(!fake_model_structure && !("" + e).includes("nodeIndex is not a number")) {
		if(
			("" + e).includes("Negative dimension size caused by adding layer") ||
			("" + e).includes("Has Multi-Output") ||
			("" + e).includes("Input shape contains 0") ||
			("" + e).includes("is incompatible with layer") ||
			("" + e).includes("targetShape is undefined") ||
			("" + e).includes("is not fully defined") ||
			("" + e).includes("The dilationRate argument must be an integer") ||
			("" + e).includes("The first layer in a Sequential model must get an `inputShape` or `batchInputShape` argument")
		) {
			set_layer_background(model_structure_idx, "red");
			set_model_layer_warning(model_structure_idx, "" + e);
			has_missing_values = true;
		} else {
			set_model_layer_warning(model_structure_idx, "" + e);
			l(language[lang]["error"] + ": " + e);
			dbg("type:");
			dbg(type);
			dbg("data:");
			dbg(data);
			throw new Error(e);
		}
	}
}

function throw_if_output_shape_contains_0(new_output_shape) {
	for (let j in new_output_shape) {
		if(new_output_shape[j] === 0) {
			if(new_output_shape.shape) {
				void(0); log("New output-shape:", new_output_shape.shape);
			}
			throw new Error("Input shape contains 0 at layer " + j);
		}
	}
}

function _set_layer_gui (data, fake_model_structure, model_structure_idx) {
	assert(typeof(data) == "object", "data is not an object");
	assert(typeof(model_structure_idx) == "number", "model_structure_idx is not a number");

	var data_keys = Object.keys(data);
	for (var k = 0; k < data_keys.length; k++) {
		var this_key = data_keys[k];
		var layer_setting = $($(".layer_setting")[model_structure_idx]);
		var current_setting = layer_setting.find("." + js_names_to_python_names[this_key]);
		if(!fake_model_structure && !is_valid_parameter(this_key, data[this_key], model_structure_idx)) {
			header("=================");
			void(0); log(`INVALID PARAMETER FOR LAYER ${model_structure_idx}: ` + this_key + ": ", data[this_key], " (" + typeof(data[this_key]) + ")");
			header("<<<<<<<<<<<<<<<<<");
			current_setting.css("background-color", "red");
		} else {
			current_setting.css("background-color", "");
		}
	}

}

function handle_create_model_error (e) {
	if(("" + e).includes("Negative dimension size caused by adding layer")) {
		wrn(`[create_model] Trying to layer failed, probably because the input size is too small or there are too many stacked layers.`);
	} else if(("" + e).includes("Input shape contains 0")) {
		wrn("[create_model] " + e);
	} else if(("" + e).includes("is not fully defined")) {
		wrn("[create_model] " + e);
	} else if(("" + e).includes("Input 0 is incompatible with layer")) {
		wrn("[create_model] Model could not be created because of problems with the input layer.");
	} else {
		throw new Error("[create_model] " +e);
	}
}

function remove_layer_warning(layer_idx, msg) {
	var something_changed = false;
	try {
		var container = $($(".warning_container")[layer_idx]);
		if (container.length === 0) {
			return;
		}

		var list = container.find("ul");
		if (list.length === 0) {
			return;
		}

		var removed = false;
		list.find("li").each(function() {
			var warnKey = $(this).data("warn-key");
			if (warnKey) {
				if (warnKey === msg) {
					$(this).remove();
					removed = true;
					return false;
				}
			} else {
				if ($(this).text() === msg) {
					$(this).remove();
					removed = true;
					return false;
				}
			}
		});

		if (removed) {
			something_changed = true;
		}

		if (list.find("li").length === 0) {
			container.html("").hide();
			something_changed = true;
		}
	} catch (e) {
		console.error("Error in remove_layer_warning:", e);
	}

	// write_descriptions(1) bypasses the hash gate and forces layout reads
	// (offset().top); this function runs from every check_if_val_is_* pass
	// several times per second, so only re-layout when something changed.
	if (something_changed) {
		write_descriptions(1); // await not needed here
	}
}

function debug_input_shape_context (label) {
	var context = {
		label: label,
		input_shape_raw: $("#inputShape").val(),
		input_shape: get_input_shape(),
		dataset: $("#dataset").val(),
		model_dataset: $("#model_dataset").val(),
		data_origin: $("#data_origin").val(),
		layer_types: $(".layer_type").map(function () { return $(this).val(); }).get(),
		model_layers: model && model.layers ? model.layers.length : null,
		has_missing_values: typeof has_missing_values !== "undefined" ? has_missing_values : null,
		finished_loading: typeof finished_loading !== "undefined" ? finished_loading : null,
		started_training: typeof started_training !== "undefined" ? started_training : null,
		is_setting_config: typeof is_setting_config !== "undefined" ? is_setting_config : null,
		running_change_data_origin: typeof currently_running_change_data_origin !== "undefined" ? currently_running_change_data_origin : null
	};

	try {
		dbg("[input-shape-guard] " + label + " " + JSON.stringify(context));
	} catch (e) { /* diagnostics must never throw */ }

	try {
		if (window.console && console.debug) console.debug("[input-shape-guard]", context);
	} catch (e) { /* diagnostics must never throw */ }

	return context;
}

function has_usable_input_shape () {
	try {
		var shape = get_input_shape();

		if (!Array.isArray(shape) || shape.length === 0) return false;

		return shape.every(function (value) {
			return typeof value === "number" && isFinite(value) && value > 0;
		});
	} catch (e) {
		return false;
	}
}

async function create_model (old_model = model, fake_model_structure = undefined, force = 0) {
	if(has_missing_values) {
		l(`${language[lang]["not_creating_model_because_some_values_are_missing"]} (create model)`);
		if(old_model) {
			return old_model;
		}

		err(language[lang]["no_model_found_but_has_missing_values"]);

		return [old_model, null];
	}

	if(!has_usable_input_shape()) {
		debug_input_shape_context("create_model");
		return old_model;
	}

	var new_layers_container_md5 = await get_layers_container_md5();
	if(!layers_container_md5 || force) {
		layers_container_md5 = new_layers_container_md5;
	}

	var new_current_status_hash = await get_current_status_hash(fake_model_structure ? 0 : 1);

	if(!force && disable_show_python_and_create_model) {
		return [old_model, null];
	}

	current_status_hash = new_current_status_hash;
	no_weights_current_status_hash = await get_current_status_hash(0);

	var model_structure = fake_model_structure;
	if(model_structure === undefined) {
		model_structure = await get_model_structure();
	}

	var model_uuid = "";

	if(fake_model_structure) {
		model_uuid = "FAKE_MODEL";
	} else {
		model_uuid = uuidv4();
	}

	var new_model;
	try {
		new_model = await _add_layers_to_model(model_structure, fake_model_structure, model_uuid);

		await dispose_old_model_tensors(model_uuid);
	} catch (e) {
		handle_create_model_error(e);

		return;
	}

	$(".warning_container").html("").hide();
	await check_low_filter_warning();

	enable_train();

	if(typeof(fake_model_structure) == "undefined") {
		$("#html").text(await get_html_from_model());
	}

	current_layer_status_hash = await get_current_layer_container_status_hash();

	if(!fake_model_structure) {
		if(currently_predicting_webcam) {
			currently_predicting_webcam = false;

			await restart_webcams();
		}
	}

	await dispose_old_model_weights(old_model);

	await get_model_data();

	set_last_known_good_input_shape(fake_model_structure);

	return new_model;
}

async function dispose_old_model_weights (old_model) {
	if(old_model) {
		var old_model_has_layers = 1;
		try {
			var x = old_model.layers;
		} catch (e) {
			old_model_has_layers = 0;
		}

		try {
			if(old_model_has_layers && old_model.layers && old_model.layers.length) {
				for (var k = 0; k < old_model.layers.length; k++) {
					for (var j = 0; j < old_model.layers[k].weights.length; j++) {
						await dispose(old_model.layers[k].weights[j].val);
					}
				}
			} else {
				if(finished_loading) {
					dbg(language[lang]["old_model_had_no_layers"]);
				}
			}
		} catch (e) {
			throw new Error(e);
		}

		await dispose(old_model);
	}
}

function set_last_known_good_input_shape (fake_model_structure) {
	if(!fake_model_structure) {
		last_known_good_input_shape = get_input_shape_as_string();
	}
}

async function dispose_old_model_tensors (model_uuid) {
	var disposable = [];

	Object.keys(_custom_tensors).forEach((idx, e) => {
		if(
			(_custom_tensors[idx][2].match(/(?:kernel|bias) in _add_layer_to_model/) ||
			_custom_tensors[idx][2].match(/model in tf_sequential/)) &&
			!_custom_tensors[idx][2].match(/FAKE/)
		) {
			if(_custom_tensors[idx][0].match(/UUID:/) && !_custom_tensors[idx][0].includes(model_uuid)) {
				disposable.push(_custom_tensors[idx][1]);
			}
		}
	});

	for (var disposable_idx in disposable) {
		if(disposable_idx != "last") {
			await dispose(disposable[disposable_idx]);
		}
	}

	_clean_custom_tensors();
}

function layer_warning_container(layer_idx, msg) {
	try {
		var container = $($(".warning_container")[layer_idx]);
		if (container.length === 0) {
			console.error("layer_warning_container: invalid layer index", layer_idx);
			return;
		}

		var list = container.find("ul");
		if (list.length === 0) {
			list = $("<ul></ul>");
			container.html(list);
		}

		var keyMatch = msg.match(/TRANSLATEME_(\w+)/);
		var exists = false;
		list.find("li").each(function() {
			if (keyMatch) {
				if ($(this).data("warn-key") === keyMatch[1]) {
					exists = true;
					return false;
				}
			} else {
				if ($(this).text() === msg) {
					exists = true;
					return false;
				}
			}
		});

		if (!exists) {
			var li;
			if (keyMatch) {
				li = $('<li data-warn-key="' + keyMatch[1] + '">' + msg + '</li>');
			} else {
				li = $("<li></li>").text(msg);
			}
			list.append(li);
		}

		container.show();

	} catch (e) {
		console.error("Error in layer_warning_container:", e);
	}

	write_descriptions(1); // await not needed here
}

async function get_fake_data_for_layertype (layer_nr, layer_type) {

	assert(typeof(layer_nr) == "number", layer_nr + " is not an number but " + typeof(layer_nr));
	assert(typeof(layer_type) == "string", layer_type + " is not an string but " + typeof(layer_type));
	assert(Object.keys(layer_options).includes(layer_type), "Unknown layer type " + layer_type);

	await write_descriptions();

	var data = {};

	var options = layer_options[layer_type]["options"];

	if(layer_nr == 0) {
		data["inputShape"] = get_input_shape();
	}

	for (var option_idx = 0; option_idx < options.length; option_idx++) {
		var this_option = options[option_idx];

		var js_option_name = undefined;
		if (this_option in python_names_to_js_names) {
			js_option_name = python_names_to_js_names[this_option];
		} else if (this_option.startsWith("strides")) {
			js_option_name = "strides";
		} else if (this_option.startsWith("kernel_size")) {
			js_option_name = "kernelSize";
		} else if (this_option == "dropout") {
			js_option_name = "rate";
		} else if (this_option.startsWith("pool_size")) {
			js_option_name = "poolSize";
		} else if (this_option == "dropout_rate") {
			js_option_name = "dropoutRate";
		} else if(this_option == "visualize") {
			// left empty on purpose
		}

		if(js_option_name) {
			var default_value = get_default_option(layer_type, js_names_to_python_names[js_option_name]);

			if(js_option_name === undefined) {
				void(0); wrn("Cannot map " + this_option + " to js_option_name");
			} else {
				if(js_option_name == "dilationRate") {
					data[js_option_name] = eval(default_value);
				} else if (typeof(default_value) == "function") {
					data[js_option_name] = default_value(option_idx);
				} else {
					data[js_option_name] = default_value;
				}
			}

			data = remove_empty(data);
		}
	}

	return data;
}

function get_default_option (layer_type, option_name) {
	assert(typeof(layer_type) == "string", "layer_type must be string, is " + typeof(layer_type));
	assert(typeof(option_name) == "string", "option_name must be string, is " + typeof(option_name));

	if(layer_type == "number") {
		err(`layer_type is number`);
	}

	var match = layer_type.match(/(\d+)[dD]/);

	if(match) {
		if(typeof(layer_options_defaults[option_name]) == "string" && layer_options_defaults[option_name] == "[]") {
			var number_of_match_items = parse_int(match[1]);
			var number = 1;
			if(option_name == "kernel_size") {
				number = 3;
			}
			var results = [];

			for (var number_idx = 0; number_idx < number_of_match_items; number_idx++) {
				results.push(number);
			}

			return results;
		}
	}

	return layer_options_defaults[option_name];
}

async function create_fake_model_structure (layer_nr, layer_type) {
	assert(typeof(layer_nr) == "number", layer_nr + " is not an number but " + typeof(layer_nr));
	assert(typeof(layer_type) == "string", layer_type + " is not an string but " + typeof(layer_type));

	var fake_model_structure = await get_model_structure();

	fake_model_structure[layer_nr]["type"] = layer_type;
	fake_model_structure[layer_nr]["data"] = await get_fake_data_for_layertype(layer_nr, layer_type);

	return fake_model_structure;
}

async function compile_fake_model(layer_nr, layer_type) {
	assert(typeof(layer_nr) == "number", layer_nr + " is not a number but " + typeof(layer_nr));
	assert(typeof(layer_type) == "string", layer_type + " is not a string but " + typeof(layer_type));

	var fake_model_structure;

	try {
		fake_model_structure = await create_fake_model_structure(layer_nr, layer_type);
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		wrn(e);
		return false;
	}

	var ret = false;

	try {
		var fake_model;

		try {
			fake_model = await create_model(null, fake_model_structure);

			ret = tidy(() => {
				try {
					fake_model.compile(global_model_data);

					return true;
				} catch (e) {
					return false;
				}
			});
		} catch(e) {
			err(e);

			ret = false;
		}

		// Only enforce output shape match if this is the LAST layer.
		// For intermediate layers, it's enough that the model compiles successfully.
		var num_layers = get_number_of_layers();
		if(layer_nr == num_layers - 1) {
			if(model?.output?.shape?.join(",") != fake_model?.output?.shape?.join(",")) {
				ret = false;
			}
		}

		await dispose(fake_model);

	} catch (e) {
		wrn(e);
		ret = false;
	}

	return ret;
}

// Heuristic check of whether layer types are possible at all. Only test if they're possible,
// this saves a lot of time

function _heuristic_layer_possibility_check(layer_type, layer_input_shape, layer_nr) {
	// --- 1D layers: require input shape length == 2 (i.e. [steps, features]) ---
	if(["conv1d", "averagePooling1d", "maxPooling1d", "globalAveragePooling1d", "globalMaxPooling1d"].includes(layer_type)) {
		if(layer_input_shape.length == 2) {
			// Global pooling layers followed by flatten is redundant (already flat output)
			if(["globalAveragePooling1d", "globalMaxPooling1d"].includes(layer_type)) {
				const layer_type_array = get_layer_type_array();
				const next_layer_type = layer_type_array[layer_nr + 1];

				if(["flatten", "conv2d"].includes(next_layer_type)) {
					return false;
				}
			}
			return true;
		}
		return false;
	}

	// --- 2D layers: require input shape length == 3 (i.e. [rows, cols, channels]) ---
	if(["conv2d", "conv2dTranspose", "upSampling2d", "depthwiseConv2d", "separableConv2d", "averagePooling2d", "maxPooling2d", "globalAveragePooling2d", "globalMaxPooling2d", "zeroPadding2d"].includes(layer_type)) {
		if(layer_input_shape.length == 3) {
			// Global pooling layers followed by flatten is redundant (already flat output)
			if(["globalAveragePooling2d", "globalMaxPooling2d"].includes(layer_type)) {
				const layer_type_array = get_layer_type_array();
				const next_layer_type = layer_type_array[layer_nr + 1];

				if(["flatten", "conv2d"].includes(next_layer_type)) {
					return false;
				}
			}
			return true;
		}
		return false;
	}

	// --- 3D layers: require input shape length == 4 (i.e. [depths, rows, cols, channels]) ---
	if(["conv3d", "averagePooling3d", "maxPooling3d"].includes(layer_type)) {
		if(layer_input_shape.length == 4) {
			return true;
		}
		return false;
	}

	// --- RNN layers: require at least 2D input ---
	if(["gru", "lstm", "simpleRNN"].includes(layer_type)) {
		if(layer_input_shape.length < 2) {
			return false;
		}
	}

	return true;
}

function layer_type_always_works(layer_type) {
	var res = !!(
		["dense", "reshape", "dropout", "GaussianNoise", "gaussianDropout", "DebugLayer"].includes(layer_type) ||
		(layer_options[layer_type] && ["Activation", "Noise"].includes(layer_options[layer_type].category))
	);
	return res;
}

function heuristic_layer_possibility_check (layer_nr, layer_type) {
	assert(typeof(layer_nr) == "number", layer_nr + " is not an number but " + typeof(layer_nr));
	assert(typeof(layer_type) == "string", layer_type + " is not an string but " + typeof(layer_type));

	var layer_input_shape = get_output_shape_at_layer(layer_nr);

	if(!layer_input_shape) {
		return false;
	}

	if(layer_type == "flatten") {
		if(layer_input_shape.length > 1) {
			return true;
		}

		return false;
	}

	var res = _heuristic_layer_possibility_check(layer_type, layer_input_shape, layer_nr);

	return res;
}

async function get_valid_layer_types (layer_nr) {
	assert(typeof(layer_nr) == "number", layer_nr + " is not an number but " + typeof(layer_nr));

	//log("last_allowed_layers_update:", last_allowed_layers_update);

	if(typeof(last_allowed_layers_update) != "undefined") {
		if(last_allowed_layers_update == await get_current_status_hash(0)) {
			if(Object.keys(allowed_layer_cache).includes(layer_nr)) {
				return allowed_layer_cache[layer_nr];
			} else {
				//log("Object.keys(allowed_layer_cache) does not include layer_nr");
			}
		} else {
			//log("The Status hash is different");
		}
	} else {
		//log("last_allowed_layers_update is undefined");
	}

	allowed_layer_cache[layer_nr] = null;

	last_allowed_layers_update = await get_current_status_hash(0);

	var valid_layer_types = [];

	$("body").css("cursor", "wait");

	var checked_layers = false;

	for (var layer_idx = 0; layer_idx < layer_names.length; layer_idx++) {
		var layer_type = layer_names[layer_idx];
		if(mode == "expert") {
			if(heuristic_layer_possibility_check(layer_nr, layer_type)) {
				valid_layer_types.push(layer_type);
			}
		} else {
			if(layer_type_always_works(layer_type)) {
				valid_layer_types.push(layer_type);
			} else {
				var percent = (((layer_idx + 1) / layer_names.length) * 100).toFixed(0);
				var pb_string = "Checking " + layer_type + " (" + percent + "%)";
				l(pb_string);
				if(heuristic_layer_possibility_check(layer_nr, layer_type)) {
					//log("Testing " + layer_type);
					var compiled_fake_model = await compile_fake_model(layer_nr, layer_type);
					if(compiled_fake_model) {
						valid_layer_types.push(layer_type);
					}
				}
				checked_layers = true;
			}
			await write_descriptions();
		}
	}
	await write_descriptions();

	if(checked_layers) {
		l(language[lang]["checked_possible_layer_types"]);
	}

	$("body").css("cursor", get_cursor_or_none("default"));

	allowed_layer_cache[layer_nr] = valid_layer_types;

	return valid_layer_types;
}

async function set_weights_from_json_object (json, dont_show_weights, no_error, m) {
	if(!json) {
		err(language[lang]["set_weights_from_json_object_json_was_empty"]);
		return false;
	}

	if(!m) {
		//wrn("Model not given. Using model singleton.");
		m = model;
	}

	if(!m) {
		err(language[lang]["no_model"]);
		return;
	}

	var weights_array = [];

	var tensors = [];

	if(typeof(json) == "string") {
		try {
			json = JSON.parse(json);
		} catch (e) {
			l(language[lang]["an_error_occurred_setting_weights_check_dev_console"]);
			err(e);
			return;
		}
	}

	for (let json_idx = 0; json_idx < json.length; json_idx++) {
		tensors.push(tensor(json[json_idx]));
	}

	try {
		var old_model_weights = model.weights;
		try {
			m.setWeights(tensors);

			for (let json_idx = 0; json_idx < json.length; json_idx++) {
				await dispose(tensors[json_idx]);
			}
		} catch (e) {
			//log("" + e);
		}
	} catch (e) {
		if(!no_error) {
			Swal.fire({
				icon: "error",
				title: language[lang]["error_loading_weights"],
				text: e
			});
		}
		err(e);
		return false;
	}

	if(!dont_show_weights) {
		Swal.fire(
			language[lang]["weights_loaded_successfully"],
			"",
			"success"
		);
	}

	return true;
}

async function set_weights_from_string (_string, no_warning, no_error, m=model) {
	try {
		var json = JSON.parse(_string);

		var res = await set_weights_from_json_object(json, no_warning, no_error, m);

		return res;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err("" + e);

		if(("" + e).includes("JSON.parse:")) {
			Swal.fire({
				icon: "error",
				title: language[lang]["oops"],
				text: language[lang]["weights_json_was_not_valid"]
			});
			err("" + e);
		}
	}
}

async function get_weights_as_json (m) {
	if(!m) {
		m = model;
	}

	if(!m) {
		err(language[lang]["cannot_find_model_using_global_one"]);
		return false;
	}

	if(!Object.keys(m).includes("_callHook")) {
		err(language[lang]["model_doesnt_include__call_hook"]);
		return false;
	}

	if(!typeof(m.getWeights) == "function") {
		err(language[lang]["model_get_weights_is_not_a_function"]);
		return false;
	}

	if(m) {
		var weights_array = [];
		tidy(() => {
			try {
				var weights = m.getWeights();

				for (var weight_idx = 0; weight_idx < weights.length; weight_idx++) {
					if(!weights[weight_idx].isDisposed) {
						weights_array[weight_idx] = array_sync(weights[weight_idx]);
					}
				}
			} catch (e) {
				if(("" + e).includes("already disposed")) {
					if(finished_loading) {
						//wrn("Maybe the model was recompiled or changed while predicting. This MAY be the cause of a problem, but it may also not be.");
					}
				} else if(("" + e).includes("e is undefined")) {
					wrn(language[lang]["e_is_undefined_in_get_weights_as_string_probably_harmless"]);
				} else if(("" + e).includes("getWeights is not a function")) {
					wrn(language[lang]["get_weights_is_not_a_function_model_may_have_been_undefined"]);
				} else {
					err(e);
					console.trace();
				}
			}
		});

		return weights_array;
	} else {
		return false;
	}
}

function get_weights_as_string(m = model) {
    if (!m) {
        m = model;
    }

    if (!m) {
        if (finished_loading) {
            dbg("get_weights_as_string: " + language[lang]["could_not_get_model"]);
        }
        return false;
    }

    if (!Object.keys(m).includes("_callHook")) {
        dbg(language[lang]["given_model_is_not_a_model"]);
        return false;
    }

    if (!typeof(m.getWeights) == "function") {
        dbg(language[lang]["get_weights_is_not_defined"]);
        return false;
    }

    var res;

    if (m) {
        tidy(() => {
            try {
                var weights = m.getWeights();

                // Build the JSON string incrementally to avoid
                // holding both the full array AND the full string in memory.
                var parts = new Array(weights.length);

                for (var weight_idx = 0; weight_idx < weights.length; weight_idx++) {
                    if (!weights[weight_idx].isDisposed) {
                        // Stringify each weight tensor immediately,
                        // so the nested array can be GC'd right after.
                        // skip_tracking=true: model weights are persistent
                        // and would otherwise accumulate one entry per
                        // weight per plot tick in _custom_tensors.
                        parts[weight_idx] = JSON.stringify(array_sync(weights[weight_idx], false, true));
                    } else {
                        wrn(sprintf(language[lang]["weights_n_is_disposed"], weight_idx));
                        parts[weight_idx] = "null";
                    }
                }

                last_weights_as_string = "[" + parts.join(",") + "]";
                res = last_weights_as_string;
            } catch (e) {
                if (("" + e).includes("already disposed")) {
                    if (finished_loading) {
                        //wrn("Maybe the model was recompiled...");
                    }
                } else if (("" + e).includes("e is undefined")) {
                    wrn(language[lang]["e_is_undefined_in_get_weights_as_string_probably_harmless"]);
                } else if (("" + e).includes("getWeights is not a function")) {
                    wrn(language[lang]["get_weights_is_not_a_function_model_may_have_been_undefined"]);
                } else {
                    err(e);
                    console.trace();
                }
            }
        });
    } else {
        res = false;
    }

    return res;
}

function download(filename, text) {
	try {
		var blob = new Blob([text], { type: "text/plain" });
		var url = URL.createObjectURL(blob);

		var element = document.createElement("a");
		element.setAttribute("href", url);
		element.setAttribute("download", filename);

		element.style.display = "none";
		document.body.appendChild(element);

		element.click();

		document.body.removeChild(element);

		URL.revokeObjectURL(url);
	} catch (error) {
		err(language[lang]["error_in_download"] + ":", error);
		// You can add additional error handling logic here
	}
}

function download_weights_json () {
	download("weights.json", get_weights_as_string());
}

async function output_size_at_layer (input_size_of_first_layer, layer_nr) {
	if(!model) {
		await compile_model();
	}

	var output_size = input_size_of_first_layer;

	const num_of_layer = model?.layers?.length;

	if(!num_of_layer) {
		return output_size;
	}

	for (var layer_idx = 0; layer_idx < num_of_layer; layer_idx++) {
		output_size = model?.layers[layer_idx]?.getOutputAt(0)["shape"];
		if(layer_idx == layer_nr) {
			return output_size;
		}
	}

	return output_size;
}

async function save_model () {
	try {
		//model.save("downloads://model");
		await saveModelAsSingleZip();
	} catch (e) {
		if(!is_testing_unusual_inputs) {
			Swal.fire({
				icon: "error",
				title: language[lang]["saving_model_failed"],
				text: language[lang]["model_may_be_defective_and_cannot_be_saved"] + ": " + e
			});
		} else {
			wrn(language[lang]["wrong_model_but_thats_ok_because_you_are_testing_unusual_function_inputs"]);
		}
	}
}

function get_current_chosen_object_default_weights_string () {
	var dataset = $("#dataset").val();
	var this_struct = traindata_struct[dataset];

	var response = "";

	var weights_file = (this_struct["weights_file"] || {})[get_chosen_dataset()];

	if(!weights_file) {
		return "";
	}

	if(!weights_files[weights_file]) {
		$.ajax({
			type: "GET",
			url: weights_file,
			async: false,
			success : function(text) {
				response = text;
			}
		});

		weights_files[weights_file] = JSON.stringify(response);
	}

	return weights_files[weights_file];
}

async function get_weights_shape (weights_as_string, m) {
	if(!m) {
		m = model;
	}

	if(weights_as_string === undefined) {
		weights_as_string = get_weights_as_string(m);
	}

	try {
		var weights_array = JSON.parse(weights_as_string);

		var test_tensor = tensor(weights_array);

		var shape = test_tensor.shape;

		await dispose(test_tensor);

		return shape;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err(language[lang]["parsing_error_in_get_weights_shape"] + ": " + e);
	}
}

async function get_tfjs_model () {
	await model.save("localstorage://demo/management/model1");

	var str = localStorage["tensorflowjs_models/demo/management/model1/model_topology"];

	return str;
}

async function _force_reinit() {
	l(language[lang]["starting_reinitializing"]);
	await compile_model(0);
	await updated_page();
	l(language[lang]["done_reinitializing"]);
}

async function force_reinit (no_msg) {
	if(!model) {
		l(language[lang]["tried_reinit_but_no_model_found"]);
		return;
	}

	if(!no_msg) {
		Swal.fire({
			title: language[lang]["are_you_sure"],
			text: language[lang]["this_loses_your_training_process_but_you_can_undo_it"],
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#3085d6",
			cancelButtonColor: "#d33",
			confirmButtonText: language[lang]["yes_reinit"]
		}).then(async (result) => {
			if (result.isConfirmed) {
				await _force_reinit();
			} else {
				l(language[lang]["reinit_cancelled"]);
			}
		});
	} else {
		await _force_reinit();
	}

	await rename_labels();
	await repredict();

}

function input_shape_is_image (is_from_webcam=0) {
	var shape = get_input_shape();
	var is = $(".input_shape_is_image");
	if(shape.length == 3 && shape[2] == 3) {
		is.show();
		return true;
	}
	is.hide();
	return false;
}

function model_output_shape_looks_like_classification () {
	var res = model.outputShape.length == 2;

	return res;
}

function layer_has_multiple_nodes () {
	if(!model) {
		if(finished_loading) {
			wrn("[layer_has_multiple_nodes] no model in layer_has_multiple_nodes");
		}
	}

	if(!Object.keys(model).includes("layers")) {
		if(finished_loading) {
			wrn("[layer_has_multiple_nodes] no model.layers in layer_has_multiple_nodes");
		}
	}

	var failed = 0;

	try {
		for (var x in model?.layers) {
			try {
				var zzz = model?.layers[x].output;
			} catch (e) {
				if(("" + e).includes("multiple inbound nodes")) {
					return true;
				} else {
					throw new Error(e);
				}
			}
		}
	} catch (e) {
		throw new Error(e);
	}

	return false;
}

async function compile_model_if_not_defined () {
	if(!model) {
		if (!has_usable_input_shape()) {
			debug_input_shape_context("compile_model_if_not_defined");
			return;
		}

		model = await create_model();
		await compile_model();
	}

	await write_descriptions(1);
}
