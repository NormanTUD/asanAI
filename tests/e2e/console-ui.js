const isTTY = Boolean(process.stdout && process.stdout.isTTY) || process.env.E2E_CONSOLE_TTY === '1';
const useColor = isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb';
const useTransient = isTTY
	&& process.env.E2E_TRANSIENT_PROGRESS !== '0'
	&& process.env.E2E_VERBOSE_LOGS !== '1';

let progressVisible = false;
let cursorHidden = false;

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
	process.stdout.write('\r\x1b[2K');
	progressVisible = false;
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

function drawProgress(line) {
	if (!useTransient) return;
	const columns = Math.max(40, Number(process.stdout.columns) || 120);
	process.stdout.write(`\r\x1b[2K${truncateAnsi(line, columns - 1)}`);
	progressVisible = true;
}

function logPermanent(message) {
	if (useTransient) process.stdout.write('\r\x1b[2K');
	progressVisible = false;
	process.stdout.write(`${String(message)}\n`);
}

function logProblem(kind, message) {
	const color = kind === 'warning' ? 'yellow' : 'red';
	logPermanent(wrap(color, String(message)));
}

function barCell(index, width) {
	if (!useColor) return '█';
	const ratio = width > 1 ? Math.min(1, Math.max(0, index / (width - 1))) : 0;
	const start = [56, 189, 248];
	const end = [52, 211, 153];
	const rgb = start.map((value, channel) => Math.round(value + (end[channel] - value) * ratio));
	if (/truecolor|24bit/i.test(process.env.COLORTERM || '')) {
		return `\x1b[38;2;${rgb[0]};${rgb[1]};${rgb[2]}m█`;
	}
	const levels = [45, 44, 43, 42, 41, 40, 39];
	const colorIndex = levels[Math.min(levels.length - 1, Math.round(ratio * (levels.length - 1)))];
	return `\x1b[38;5;${colorIndex}m█`;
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
	barCell
};

process.on('exit', () => {
	if (cursorHidden && process.stdout && typeof process.stdout.write === 'function') {
		try { process.stdout.write('\x1b[?25h'); } catch (e) {}
	}
});
