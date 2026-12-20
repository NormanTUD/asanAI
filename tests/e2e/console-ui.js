const isTTY = Boolean(process.stdout && process.stdout.isTTY) || process.env.E2E_CONSOLE_TTY === '1';
const useColor = isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb';
const useTransient = isTTY
	&& process.env.E2E_TRANSIENT_PROGRESS !== '0'
	&& process.env.E2E_VERBOSE_LOGS !== '1';

let progressVisible = false;
let renderedLines = 0;
let cursorHidden = false;
const GRADIENT_STOPS = [
	[168, 85, 247],
	[59, 130, 246],
	[6, 182, 212],
	[34, 197, 94],
	[132, 204, 22]
];

const code = (value) => (useColor ? `\x1b[${value}m` : '');
const wrap = (value, text) => (useColor ? `${code(value)}${text}${code(0)}` : String(text));

function stripAnsi(text) {
	return String(text || '').replace(/\x1b\[[0-9;]*m/g, '');
}

function truncateAnsi(text, maxColumns) {
	const raw = String(text || '');
	const max = Math.max(8, Number(maxColumns) || 0);
	if (!raw) return '';
	if (stripAnsi(raw).length <= max) return raw;
	let output = '';
	let visible = 0;
	let index = 0;
	while (index < raw.length && visible < max - 1) {
		if (raw[index] === '\x1b') {
			const match = raw.slice(index).match(/^\x1b\[[0-9;]*m/);
			if (match) {
				output += match[0];
				index += match[0].length;
				continue;
			}
		}
		output += raw[index++];
		visible++;
	}
	return `${output}…${useColor ? code(0) : ''}`;
}

function clearProgress() {
	if (!useTransient || !progressVisible) return;
	const count = Math.max(1, renderedLines);
	process.stdout.write('\r');
	for (let index = 1; index < count; index++) process.stdout.write('\x1b[1A');
	process.stdout.write('\x1b[J');
	progressVisible = false;
	renderedLines = 0;
}

function start() {
	if (!useTransient || cursorHidden) return;
	process.stdout.write('\x1b[?25l');
	cursorHidden = true;
}

function stop() {
	if (!useTransient) return;
	clearProgress();
	if (cursorHidden) {
		process.stdout.write('\x1b[?25h');
		cursorHidden = false;
	}
}

function drawProgress(lines) {
	if (!useTransient) return;
	const columns = Math.max(40, Number(process.stdout.columns) || 120);
	const items = (Array.isArray(lines) ? lines : [lines]).map((line) => truncateAnsi(line, columns - 1));
	clearProgress();
	process.stdout.write(items.join('\n'));
	renderedLines = items.length;
	progressVisible = true;
}

function logPermanent(message) {
	if (useTransient) clearProgress();
	process.stdout.write(`${String(message)}\n`);
}

function logProblem(kind, message) {
	const color = kind === 'warning' ? 'yellow' : 'red';
	logPermanent(wrap(color, String(message)));
}

function gradientRgb(ratio) {
	const t = Math.max(0, Math.min(1, Number(ratio) || 0)) * (GRADIENT_STOPS.length - 1);
	const index = Math.min(GRADIENT_STOPS.length - 2, Math.floor(t));
	const local = t - index;
	return GRADIENT_STOPS[index].map((value, channel) => Math.round(value + (GRADIENT_STOPS[index + 1][channel] - value) * local));
}

function rgbTo256(rgb) {
	const levels = [0, 95, 135, 175, 215, 255];
	const nearest = (value) => {
		let best = 0;
		for (let i = 1; i < levels.length; i++) {
			if (Math.abs(levels[i] - value) < Math.abs(levels[best] - value)) best = i;
		}
		return best;
	};
	return 16 + 36 * nearest(rgb[0]) + 6 * nearest(rgb[1]) + nearest(rgb[2]);
}

function barCell(index, width) {
	if (!useColor) return '█';
	const ratio = width > 1 ? Math.min(1, Math.max(0, index / (width - 1))) : 0;
	const rgb = gradientRgb(ratio);
	if (/truecolor|24bit/i.test(process.env.COLORTERM || '')) {
		return `\x1b[38;2;${rgb[0]};${rgb[1]};${rgb[2]}m█`;
	}
	return `\x1b[38;5;${rgbTo256(rgb)}m█`;
}

module.exports = {
	useColor,
	bold: (text) => wrap(1, text),
	dim: (text) => wrap(2, text),
	red: (text) => wrap(31, text),
	green: (text) => wrap(32, text),
	yellow: (text) => wrap(33, text),
	cyan: (text) => wrap(36, text),
	reset: () => (useColor ? code(0) : ''),
	start,
	stop,
	clearProgress,
	drawProgress,
	logPermanent,
	logProblem,
	stripAnsi,
	barCell
};

process.on('exit', () => {
	if (cursorHidden && process.stdout && typeof process.stdout.write === 'function') {
		try { process.stdout.write('\x1b[?25h'); } catch (e) {}
	}
});
