window.onresize = () => {
	document.querySelectorAll('.js-plotly-plot').forEach(el => {
		try {
			if (el.offsetParent !== null) Plotly.Plots.resize(el);
		} catch (e) { /* hidden or disposed plot */ }
	});
	if(typeof restart_fcnn === 'function') restart_fcnn(1);
};

window.onload = () => {
	if (typeof initBlock === 'function') {
		initBlock('lin') && initBlock('deep') && initVisionLab();
	}

	const x=[], y=[]; for(let i=-4; i<=4; i+=0.1) { x.push(i); y.push(Math.exp(-0.5*i*i)/Math.sqrt(2*Math.PI)); }

	if (!window.__mnSharedShell) {
		renderMarkdown();
		render_temml();
	}
};
