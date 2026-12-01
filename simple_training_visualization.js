"use strict";

function simple_visualization_kind (x_shape, y_shape, model_input_shape) {
	if(!Array.isArray(x_shape) || !Array.isArray(y_shape) || !Array.isArray(model_input_shape)) {
		return null;
	}

	if(x_shape.length != 2 || y_shape.length != 2 || model_input_shape.length != 2) {
		return null;
	}

	var x_dim = x_shape[1];
	var y_dim = y_shape[1];

	if(!(x_dim >= 1) || !(y_dim >= 1)) {
		return null;
	}

	if(model_input_shape[1] !== x_dim) {
		return null;
	}

	if(x_dim == 1 && y_dim == 1) {
		return "2d";
	}

	if(x_dim == 2 && y_dim == 1) {
		return "3d_xy_z";
	}

	if(x_dim == 1 && y_dim == 2) {
		return "3d_x_yz";
	}

	return null;
}

function _simple_visualization_to_number (value) {
	if(typeof(value) == "number") {
		return isFinite(value) ? value : null;
	}

	if(typeof(value) == "string" && value.trim() !== "") {
		var number = Number(value);
		return isFinite(number) ? number : null;
	}

	return null;
}

function _simple_visualization_vector (row, dim) {
	if(dim == 1 && (typeof(row) == "number" || typeof(row) == "string")) {
		var single = _simple_visualization_to_number(row);
		return single === null ? null : [single];
	}

	if(!Array.isArray(row) || row.length != dim) {
		return null;
	}

	var out = [];
	for(var i = 0; i < dim; i++) {
		var value = _simple_visualization_to_number(row[i]);
		if(value === null) {
			return null;
		}
		out.push(value);
	}

	return out;
}

function _simple_visualization_clean_samples (x_data, y_data, x_dim, y_dim) {
	if(!Array.isArray(x_data) || !Array.isArray(y_data)) {
		return null;
	}

	var xs = [];
	var ys = [];
	var count = Math.min(x_data.length, y_data.length);

	for(var i = 0; i < count; i++) {
		var x = _simple_visualization_vector(x_data[i], x_dim);
		var y = _simple_visualization_vector(y_data[i], y_dim);

		if(!x || !y) {
			continue;
		}

		xs.push(x);
		ys.push(y);
	}

	if(xs.length == 0) {
		return null;
	}

	return { xs: xs, ys: ys };
}

function _simple_visualization_bounds (values) {
	var min = Infinity;
	var max = -Infinity;

	for(var i = 0; i < values.length; i++) {
		if(values[i] < min) {
			min = values[i];
		}
		if(values[i] > max) {
			max = values[i];
		}
	}

	if(!isFinite(min) || !isFinite(max)) {
		return null;
	}

	var span = max - min;

	if(span > 0) {
		var margin = span * 0.12;
		return [min - margin, max + margin];
	}

	var pad = Math.max(1, Math.abs(min) * 0.5);
	return [min - pad, max + pad];
}

function _simple_visualization_linspace (min, max, count) {
	var out = [];

	if(count < 2) {
		out.push((min + max) / 2);
		return out;
	}

	for(var i = 0; i < count; i++) {
		out.push(min + (max - min) * i / (count - 1));
	}

	return out;
}

function _simple_visualization_cap_indices (count, max_count) {
	var indices = [];

	if(count <= max_count) {
		for(var i = 0; i < count; i++) {
			indices.push(i);
		}
		return indices;
	}

	for(var k = 0; k < max_count; k++) {
		indices.push(Math.floor(k * count / max_count));
	}

	return indices;
}

function simple_visualization_idw (grid_points, sample_points, sample_values, power, epsilon) {
	if(!grid_points.length || !sample_points.length) {
		return null;
	}

	power = power || 2;
	epsilon = epsilon || 1e-6;

	var out = new Array(grid_points.length);

	for(var g = 0; g < grid_points.length; g++) {
		var grid_point = grid_points[g];
		var weighted_sum = 0;
		var weight_sum = 0;
		var exact = null;

		for(var s = 0; s < sample_points.length; s++) {
			var sample_point = sample_points[s];
			var distance_sq = 0;

			for(var d = 0; d < grid_point.length; d++) {
				var diff = grid_point[d] - sample_point[d];
				distance_sq += diff * diff;
			}

			if(distance_sq <= epsilon * epsilon) {
				exact = sample_values[s];
				break;
			}

			var weight = 1 / Math.pow(distance_sq, power / 2);
			weighted_sum += weight * sample_values[s];
			weight_sum += weight;
		}

		out[g] = exact !== null ? exact : (weight_sum > 0 ? weighted_sum / weight_sum : 0);
	}

	return out;
}

function _simple_visualization_predict (predict_batch, points, expected_out_dim) {
	var raw = predict_batch(points);

	if(!Array.isArray(raw) || raw.length != points.length) {
		return null;
	}

	var out = [];

	for(var i = 0; i < raw.length; i++) {
		var vector = _simple_visualization_vector(raw[i], expected_out_dim);
		if(!vector) {
			return null;
		}
		out.push(vector);
	}

	return out;
}

function _simple_visualization_traces (x2d, y2d, z_pred, z_target, error, max_error, markers) {
	var color_max = max_error > 1e-9 ? max_error : 1e-9;

	var target_surface = {
		type: "surface",
		x: x2d,
		y: y2d,
		z: z_target,
		opacity: 0.16,
		showscale: false,
		colorscale: [[0, "#1275ac"], [1, "#1275ac"]],
		lighting: { ambient: 1, diffuse: 0, specular: 0 },
		hovertemplate: "x: %{x}<br>y: %{y}<br>target: %{z}<extra>Target</extra>"
	};

	var prediction_surface = {
		type: "surface",
		x: x2d,
		y: y2d,
		z: z_pred,
		surfacecolor: error,
		colorscale: [[0, "#2e7d32"], [0.5, "#f2b705"], [1, "#c62828"]],
		cmin: 0,
		cmax: color_max,
		opacity: 0.92,
		showscale: true,
		colorbar: {
			title: { text: "Error", side: "right" },
			thickness: 12
		},
		hovertemplate: "x: %{x}<br>y: %{y}<br>prediction: %{z}<br>error: %{surfacecolor}<extra>Prediction</extra>"
	};

	var data_trace = {
		type: "scatter3d",
		mode: "markers",
		x: markers.x,
		y: markers.y,
		z: markers.z,
		name: "Training data",
		marker: {
			size: 3.5,
			color: "#1275ac",
			line: { color: "#ffffff", width: 0.5 }
		},
		hovertemplate: "x: %{x}<br>y: %{y}<br>z: %{z}<extra>Data</extra>"
	};

	return [target_surface, prediction_surface, data_trace];
}

function _simple_visualization_3d_layout (x_title, y_title, z_title) {
	var dark = (typeof(is_dark_mode) != "undefined") && is_dark_mode === true;
	var text_color = dark ? "#d7dde7" : "#3a3a3a";
	var grid_color = dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)";

	return {
		paper_bgcolor: "rgba(0,0,0,0)",
		plot_bgcolor: "rgba(0,0,0,0)",
		font: {
			family: "Arial, Helvetica, sans-serif",
			size: 14,
			color: text_color
		},
		margin: { l: 0, r: 0, b: 0, t: 0 },
		uirevision: "simple_training_visualization_3d",
		showlegend: false,
		scene: {
			xaxis: { title: x_title, color: text_color, gridcolor: grid_color, zerolinecolor: grid_color },
			yaxis: { title: y_title, color: text_color, gridcolor: grid_color, zerolinecolor: grid_color },
			zaxis: { title: z_title, color: text_color, gridcolor: grid_color, zerolinecolor: grid_color },
			camera: { eye: { x: 1.35, y: 1.35, z: 0.9 } },
			aspectmode: "cube"
		}
	};
}

function _simple_visualization_build_xy_z (xs, ys, predict_batch, grid_n, max_target_samples) {
	var x1_values = xs.map(function (row) { return row[0]; });
	var x2_values = xs.map(function (row) { return row[1]; });
	var y_values = ys.map(function (row) { return row[0]; });

	var x1_bounds = _simple_visualization_bounds(x1_values);
	var x2_bounds = _simple_visualization_bounds(x2_values);

	if(!x1_bounds || !x2_bounds) {
		return null;
	}

	var x1_grid = _simple_visualization_linspace(x1_bounds[0], x1_bounds[1], grid_n);
	var x2_grid = _simple_visualization_linspace(x2_bounds[0], x2_bounds[1], grid_n);

	var grid_points = [];
	for(var i = 0; i < grid_n; i++) {
		for(var j = 0; j < grid_n; j++) {
			grid_points.push([x1_grid[i], x2_grid[j]]);
		}
	}

	var predictions = _simple_visualization_predict(predict_batch, grid_points, 1);
	if(!predictions) {
		return null;
	}

	var capped_indices = _simple_visualization_cap_indices(xs.length, max_target_samples);
	var target_points = capped_indices.map(function (index) { return xs[index]; });
	var target_values = capped_indices.map(function (index) { return y_values[index]; });
	var target_flat = simple_visualization_idw(grid_points, target_points, target_values);

	if(!target_flat) {
		return null;
	}

	var x2d = [];
	var y2d = [];
	var z_pred = [];
	var z_target = [];
	var error = [];
	var max_error = 0;

	for(var gi = 0; gi < grid_n; gi++) {
		var x_row = [];
		var y_row = [];
		var pred_row = [];
		var target_row = [];
		var error_row = [];

		for(var gj = 0; gj < grid_n; gj++) {
			var offset = gi * grid_n + gj;
			var pred = predictions[offset][0];
			var target = target_flat[offset];
			var cell_error = Math.abs(pred - target);

			x_row.push(x1_grid[gi]);
			y_row.push(x2_grid[gj]);
			pred_row.push(pred);
			target_row.push(target);
			error_row.push(cell_error);

			if(cell_error > max_error) {
				max_error = cell_error;
			}
		}

		x2d.push(x_row);
		y2d.push(y_row);
		z_pred.push(pred_row);
		z_target.push(target_row);
		error.push(error_row);
	}

	return {
		data: _simple_visualization_traces(x2d, y2d, z_pred, z_target, error, max_error, {
			x: x1_values,
			y: x2_values,
			z: y_values
		}),
		layout: _simple_visualization_3d_layout("Input 1", "Input 2", "Output")
	};
}

function _simple_visualization_build_x_yz (xs, ys, predict_batch, grid_n, max_target_samples) {
	var x_values = xs.map(function (row) { return row[0]; });
	var y1_values = ys.map(function (row) { return row[0]; });
	var y2_values = ys.map(function (row) { return row[1]; });

	var x_bounds = _simple_visualization_bounds(x_values);

	if(!x_bounds) {
		return null;
	}

	var x_grid = _simple_visualization_linspace(x_bounds[0], x_bounds[1], grid_n);
	var grid_points = x_grid.map(function (value) { return [value]; });

	var predictions = _simple_visualization_predict(predict_batch, grid_points, 2);
	if(!predictions) {
		return null;
	}

	var capped_indices = _simple_visualization_cap_indices(xs.length, max_target_samples);
	var target_points = capped_indices.map(function (index) { return [x_values[index]]; });
	var target_y1 = capped_indices.map(function (index) { return y1_values[index]; });
	var target_y2 = capped_indices.map(function (index) { return y2_values[index]; });

	var target_grid_y1 = simple_visualization_idw(grid_points, target_points, target_y1);
	var target_grid_y2 = simple_visualization_idw(grid_points, target_points, target_y2);

	if(!target_grid_y1 || !target_grid_y2) {
		return null;
	}

	var x2d = [[], []];
	var y2d = [[], []];
	var z_pred = [[], []];
	var z_target = [[], []];
	var error = [[], []];
	var max_error = 0;

	for(var slot = 0; slot < 2; slot++) {
		var target_grid = slot == 0 ? target_grid_y1 : target_grid_y2;

		for(var i = 0; i < grid_n; i++) {
			var pred = predictions[i][slot];
			var target = target_grid[i];
			var cell_error = Math.abs(pred - target);

			x2d[slot].push(x_grid[i]);
			y2d[slot].push(slot + 1);
			z_pred[slot].push(pred);
			z_target[slot].push(target);
			error[slot].push(cell_error);

			if(cell_error > max_error) {
				max_error = cell_error;
			}
		}
	}

	var marker_x = [];
	var marker_y = [];
	var marker_z = [];

	for(var n = 0; n < x_values.length; n++) {
		marker_x.push(x_values[n], x_values[n]);
		marker_y.push(1, 2);
		marker_z.push(y1_values[n], y2_values[n]);
	}

	return {
		data: _simple_visualization_traces(x2d, y2d, z_pred, z_target, error, max_error, {
			x: marker_x,
			y: marker_y,
			z: marker_z
		}),
		layout: _simple_visualization_3d_layout("Input", "Output index", "Output value")
	};
}

function simple_visualization_build_3d_figure (kind, x_data, y_data, predict_batch, options) {
	options = options || {};

	if(typeof(predict_batch) != "function") {
		return null;
	}

	if(kind != "3d_xy_z" && kind != "3d_x_yz") {
		return null;
	}

	var grid_n = parseInt(options.grid_n, 10);
	if(!(grid_n >= 3)) {
		grid_n = 21;
	}
	grid_n = Math.min(grid_n, 61);

	var max_target_samples = parseInt(options.max_target_samples, 10);
	if(!(max_target_samples >= 1)) {
		max_target_samples = 400;
	}

	var x_dim = kind == "3d_xy_z" ? 2 : 1;
	var y_dim = kind == "3d_xy_z" ? 1 : 2;

	var clean = _simple_visualization_clean_samples(x_data, y_data, x_dim, y_dim);
	if(!clean) {
		return null;
	}

	if(kind == "3d_xy_z") {
		return _simple_visualization_build_xy_z(clean.xs, clean.ys, predict_batch, grid_n, max_target_samples);
	}

	return _simple_visualization_build_x_yz(clean.xs, clean.ys, predict_batch, grid_n, max_target_samples);
}

function simple_visualization_render_live_3d (params) {
	try {
		var tracked_model = window[params.global_model_name];

		if(!tracked_model || typeof(tracked_model.predict) != "function") {
			return false;
		}

		var predict_batch = function (points) {
			var input_tensor = tensor2d(points, [points.length, points[0].length]);
			var output_tensor = tracked_model.predict(input_tensor);
			var values = array_sync(output_tensor);

			dispose(input_tensor); // no await possible
			dispose(output_tensor); // no await possible

			return values;
		};

		var figure = simple_visualization_build_3d_figure(params.kind, params.x_data, params.y_data, predict_batch, params.options);

		if(!figure) {
			return false;
		}

		Plotly.react(params.graph_id, figure.data, figure.layout);

		return true;
	} catch (e) {
		if(Object.keys(e).includes("message")) {
			e = e.message;
		}

		err(e);

		return false;
	}
}
