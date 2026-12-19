import tls from 'tls';
import dns from 'dns';
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.E2E_TLS_HOST || 'asanai.scads.ai';
const PORT = Number(process.env.E2E_TLS_PORT || 443);
const TIMEOUT_MS = Number(process.env.E2E_TLS_TIMEOUT || 12000);
const ARTIFACT_DIR = process.env.E2E_ARTIFACT_DIR || path.resolve(__dirname, '../../e2e-artifacts');
const REPORT_JSON = path.join(ARTIFACT_DIR, 'tls-security-report.json');
const REPORT_MD = path.join(ARTIFACT_DIR, 'tls-security-report.md');

function withTimeout(promise, ms, message) {
	let timer;
	return Promise.race([
		promise.finally(() => clearTimeout(timer)),
		new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message || `Timeout nach ${ms}ms`)), ms); })
	]);
}
function tlsConnect({ rejectUnauthorized, minVersion, maxVersion }) {
	return new Promise((resolve, reject) => {
		const socket = tls.connect({
			host: HOST, port: PORT, servername: HOST, rejectUnauthorized,
			...(minVersion ? { minVersion } : {}), ...(maxVersion ? { maxVersion } : {}), timeout: TIMEOUT_MS
		});
		let settled = false;
		const done = (fn, value) => { if (settled) return; settled = true; fn(value); };
		socket.once('secureConnect', () => {
			const out = {
				authorized: socket.authorized,
				authorizationError: socket.authorizationError ? String(socket.authorizationError) : '',
				protocol: socket.getProtocol(),
				cipher: socket.getCipher(),
				ephemeralKey: socket.getEphemeralKeyInfo ? socket.getEphemeralKeyInfo() : null,
				peerCertificate: socket.getPeerCertificate(true),
				alpn: socket.alpnProtocol || ''
			};
			socket.end(); done(resolve, out);
		});
		socket.once('timeout', () => { socket.destroy(); done(reject, new Error(`TLS-Timeout nach ${TIMEOUT_MS}ms`)); });
		socket.once('error', (err) => done(reject, err));
	});
}
function httpRequest(protocol, port) {
	return new Promise((resolve) => {
		const lib = protocol === 'https' ? https : http;
		const req = lib.request({
			host: HOST, port, path: '/', method: 'GET', servername: protocol === 'https' ? HOST : undefined,
			rejectUnauthorized: false, timeout: TIMEOUT_MS,
			headers: { Host: HOST, 'User-Agent': 'asanai-e2e-tls-audit/1.0' }
		}, (res) => {
			let body = '';
			res.setEncoding('utf8');
			res.on('data', (chunk) => { if (body.length < 4096) body += chunk; });
			res.on('end', () => resolve({ ok: true, statusCode: res.statusCode, headers: res.headers, body: body.slice(0, 1000) }));
		});
		req.on('timeout', () => req.destroy(new Error(`HTTP-Timeout nach ${TIMEOUT_MS}ms`)));
		req.on('error', (err) => resolve({ ok: false, error: String(err && err.message ? err.message : err), code: err && err.code }));
		req.end();
	});
}
function describeCert(cert, depth = 0, seen = new Set(), out = []) {
	if (!cert || !cert.raw) return out;
	const x509 = new crypto.X509Certificate(cert.raw);
	const fp = x509.fingerprint256;
	if (seen.has(fp)) return out;
	seen.add(fp);
	out.push({ depth, subject: x509.subject, issuer: x509.issuer, validFrom: x509.validFrom, validTo: x509.validTo, subjectAltName: x509.subjectAltName || cert.subjectaltname || '', fingerprint256: fp, serialNumber: x509.serialNumber, ca: x509.ca, keyUsage: x509.keyUsage || '' });
	if (cert.issuerCertificate && cert.issuerCertificate !== cert) describeCert(cert.issuerCertificate, depth + 1, seen, out);
	return out;
}
function opensslInspect(certPem) {
	const tmp = path.join(os.tmpdir(), `asanai-e2e-cert-${process.pid}-${Date.now()}.pem`);
	try {
		fs.writeFileSync(tmp, certPem);
		const ver = spawnSync('openssl', ['version'], { encoding: 'utf8', timeout: 5000 });
		if (ver.error || ver.status !== 0) return { available: false, version: '', error: ver.error ? String(ver.error.message) : String(ver.stderr || ver.stdout || '') };
		const text = spawnSync('openssl', ['x509', '-in', tmp, '-noout', '-text'], { encoding: 'utf8', timeout: 8000 });
		const out = String(text.stdout || '');
		const sig = (out.match(/Signature Algorithm:\s*([^\n]+)/i) || [])[1] || '';
		const key = (out.match(/Public-Key:\s*\((\d+)\s*bit\)/i) || [])[1] || '';
		const curve = (out.match(/ASN1 OID:\s*([^\n]+)/i) || [])[1] || '';
		const issuer = (out.match(/Issuer:\s*([^\n]+)/i) || [])[1] || '';
		return { available: true, version: String(ver.stdout || '').trim(), signatureAlgorithm: sig.trim(), publicKeyBits: key ? Number(key) : null, curve: curve.trim(), issuer: issuer.trim() };
	} finally { try { fs.unlinkSync(tmp); } catch (e) {} }
}
function checkPostQuantum() {
	const ver = spawnSync('openssl', ['version'], { encoding: 'utf8', timeout: 5000 });
	if (ver.error || ver.status !== 0) return { tested: false, supported: null, client: '', reason: 'openssl ist nicht verfügbar' };
	const clientVersion = String(ver.stdout || '').trim();
	const r = spawnSync('openssl', ['s_client', '-connect', `${HOST}:${PORT}`, '-servername', HOST, '-tls1_3', '-groups', 'X25519MLKEM768', '-brief'], { input: '', encoding: 'utf8', timeout: 15000 });
	const output = `${r.stdout || ''}\n${r.stderr || ''}`;
	const clientUnsupported = /(?:unknown group|no such group|unsupported group|Failed to set groups|SSL_CTX_set1_groups|invalid group|Error setting up SSL_CTX|no cipher match)/i.test(output);
	if (clientUnsupported) return { tested: false, supported: null, client: clientVersion, reason: 'Client-OpenSSL unterstützt die Gruppe X25519MLKEM768 nicht (zu alt für Post-Quanten-Hybrid-TLS).', output: output.slice(0, 1200) };
	if (r.status === 0 && /(?:X25519MLKEM768|MLKEM|ML-KEM)/i.test(output)) return { tested: true, supported: true, client: clientVersion, negotiatedGroup: 'X25519MLKEM768', output: output.slice(0, 1200) };
	if (r.status === 0) {
		const groupMatch = output.match(/(?:Negotiated TLS1\.3 group|Temp Key|Server Temp Key)[:\s]+([^\n,]+)/i);
		return { tested: true, supported: false, client: clientVersion, negotiatedGroup: groupMatch ? groupMatch[1].trim() : '', reason: 'Server hat keinen Post-Quanten-Hybridschlüssel (X25519MLKEM768) verhandelt.', output: output.slice(0, 1200) };
	}
	return { tested: true, supported: false, client: clientVersion, reason: 'TLS-1.3-Handshake mit X25519MLKEM768 ist fehlgeschlagen.', output: output.slice(0, 1200) };
}
function checkLegacyTls() {
	const ver = spawnSync('openssl', ['version'], { encoding: 'utf8', timeout: 5000 });
	if (ver.error || ver.status !== 0) return { tested: false, reason: 'openssl nicht verfügbar' };
	const r = spawnSync('openssl', ['s_client', '-connect', `${HOST}:${PORT}`, '-servername', HOST, '-tls1_1', '-brief'], { input: '', encoding: 'utf8', timeout: 12000 });
	const output = `${r.stdout || ''}\n${r.stderr || ''}`;
	const accepted = r.status === 0 && /(?:Protocol version|Negotiated TLS|Server certificate|Cipher\s*:)/i.test(output) && !/handshake failure|no protocols available|wrong version number|unsupported protocol|alert protocol version/i.test(output);
	return { tested: true, tls11Accepted: accepted, output: output.slice(0, 800) };
}
function buildMarkdown(report) {
	const lines = [];
	lines.push('# TLS-/HTTPS-Sicherheitsprüfung', '', `- Zeit: ${report.time}`, `- Host: \`${report.host}:${report.port}\``, `- Erreichbar: ${report.reachable ? 'ja' : 'nein'}`);
	if (report.resolved) lines.push(`- DNS: ${report.resolved.map((r) => `${r.address} (IPv${r.family})`).join(', ')}`);
	if (report.tls) {
		lines.push(`- TLS: ${report.tls.protocol || '?'}`);
		lines.push(`- Cipher: ${report.tls.cipher ? report.tls.cipher.name + ' / ' + report.tls.cipher.standardName : '?'}`);
		lines.push(`- Key-Exchange: ${report.tls.ephemeralKey ? JSON.stringify(report.tls.ephemeralKey) : '?'}`);
		lines.push(`- Zertifikat gültig bis: ${report.certificate ? report.certificate.validTo : '?'} (${report.certificate && report.certificate.daysUntilExpiry != null ? report.certificate.daysUntilExpiry + ' Tage' : '?'})`);
		lines.push(`- Zertifikat-SAN: ${report.certificate ? report.certificate.subjectAltName : '?'}`);
		lines.push(`- Zertifikat-Issuer: ${report.certificate ? report.certificate.issuer : '?'}`);
		lines.push(`- SHA-256: ${report.certificate ? report.certificate.fingerprint256 : '?'}`);
		lines.push(`- Signaturalgorithmus: ${report.openssl && report.openssl.signatureAlgorithm || 'nicht ermittelt'}`);
		lines.push(`- Chain verifiziert: ${report.verified ? 'ja' : 'nein'}`);
	}
	if (report.postQuantum) lines.push(`- Post-Quanten (X25519MLKEM768): ${report.postQuantum.supported === true ? 'ja' : report.postQuantum.supported === false ? 'nein' : 'nicht prüfbar'}${report.postQuantum.reason ? ' — ' + report.postQuantum.reason : ''}`);
	if (report.hsts) lines.push(`- HSTS: ${report.hsts.value || 'fehlt'}`);
	if (report.httpRedirect) lines.push(`- HTTP→HTTPS: ${report.httpRedirect.location || report.httpRedirect.error || 'kein Redirect'}`);
	lines.push('');
	if (report.findings.length) {
		lines.push('## Findings');
		for (const f of report.findings) lines.push('', `### [${f.severity.toUpperCase()}] ${f.code}`, `- Problem: ${f.message}`, `- Aktion: ${f.action}`);
	} else lines.push('Keine Findings.');
	lines.push('');
	return lines.join('\n');
}
function emit(report) {
	fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
	fs.writeFileSync(REPORT_JSON, JSON.stringify(report, null, 2));
	fs.writeFileSync(REPORT_MD, buildMarkdown(report));
	for (const f of report.findings) {
		const logger = f.severity === 'critical' ? console.error : console.warn;
		logger(`[tls-security][${f.severity.toUpperCase()}] ${f.code}: ${f.message}`);
		logger(`  → Aktion: ${f.action}`);
	}
	console.log(`[tls-security] Bericht: ${REPORT_JSON}`);
	console.log(`[tls-security] Zusammenfassung: ${REPORT_MD}`);
}
const report = { time: new Date().toISOString(), host: HOST, port: PORT, reachable: false, resolved: null, tls: null, verified: false, certificate: null, chain: [], openssl: null, postQuantum: null, legacyTls: null, hsts: null, httpRedirect: null, findings: [] };
const addFinding = (severity, code, message, action) => report.findings.push({ severity, code, message, action });
(async () => {
	try {
		try {
			report.resolved = await withTimeout(dns.promises.lookup(HOST, { all: true }), Math.min(TIMEOUT_MS, 8000), `DNS-Timeout für ${HOST}`);
		} catch (e) {
			addFinding('warning', 'TLS_HOST_UNREACHABLE', `DNS-Auflösung für ${HOST} fehlgeschlagen (${e.code || e.message}); Host ist offline, nicht erreichbar oder DNS/Netzwerk blockiert.`, 'Netzwerk/DNS oder E2E_TLS_HOST prüfen; für Pflicht-Check E2E_TLS_REQUIRED=1 setzen.');
			emit(report);
			process.exit(process.env.E2E_TLS_REQUIRED === '1' ? 1 : 0);
		}
		let tlsInfo;
		try {
			tlsInfo = await withTimeout(tlsConnect({ rejectUnauthorized: false }), TIMEOUT_MS + 2000, `TLS-Verbindung zu ${HOST}:${PORT} timeout`);
		} catch (e) {
			addFinding('warning', 'TLS_CONNECT_FAILED', `TLS-Verbindung zu ${HOST}:${PORT} fehlgeschlagen (${e.code || e.message}).`, 'Firewall/Port 443/Proxy prüfen oder ob der Server offline ist.');
			emit(report);
			process.exit(process.env.E2E_TLS_REQUIRED === '1' ? 1 : 0);
		}
		report.reachable = true;
		report.tls = { protocol: tlsInfo.protocol, cipher: tlsInfo.cipher, ephemeralKey: tlsInfo.ephemeralKey, alpn: tlsInfo.alpn, authorized: tlsInfo.authorized, authorizationError: tlsInfo.authorizationError };
		const protocol = String(tlsInfo.protocol || '');
		if (!/^TLSv1\.[23]$/.test(protocol)) addFinding('critical', 'TLS_PROTOCOL_INSECURE', `Server verhandelt veraltetes/unsicheres Protokoll: ${protocol || 'unbekannt'}.`, 'TLS 1.2/1.3 erzwingen und TLS 1.0/1.1/SSLv3 deaktivieren.');
		const cipher = tlsInfo.cipher || {};
		const cipherName = `${cipher.name || ''} ${cipher.standardName || ''}`;
		if (/RC4|3DES|DES|NULL|EXPORT|MD5|ADH|AECDH/i.test(cipherName)) addFinding('critical', 'TLS_CIPHER_WEAK', `Schwache/unsichere Cipher-Suite verhandelt: ${cipherName.trim()}.`, 'In Apache/OpenSSL moderne Cipher-Suiten konfigurieren.');
		const x509 = new crypto.X509Certificate(tlsInfo.peerCertificate.raw);
		const cert = { subject: x509.subject, issuer: x509.issuer, validFrom: x509.validFrom, validTo: x509.validTo, subjectAltName: x509.subjectAltName || '', fingerprint256: x509.fingerprint256, serialNumber: x509.serialNumber, validFromDate: new Date(x509.validFrom).toISOString(), validToDate: new Date(x509.validTo).toISOString(), daysUntilExpiry: Math.floor((new Date(x509.validTo).getTime() - Date.now()) / 86400000), hostMatch: x509.checkHost(HOST, { subject: 'default', wildcards: true }) || '' };
		report.certificate = cert;
		report.chain = describeCert(tlsInfo.peerCertificate);
		if (!cert.hostMatch) addFinding('critical', 'TLS_CERT_HOSTNAME_MISMATCH', `Zertifikat passt nicht zu ${HOST} (SAN: ${cert.subjectAltName || 'leer'}).`, 'Zertifikat mit passendem CN/SAN ausstellen/installieren.');
		if (cert.daysUntilExpiry < 0) addFinding('critical', 'TLS_CERT_EXPIRED', `Zertifikat ist abgelaufen seit ${cert.validTo} (${Math.abs(cert.daysUntilExpiry)} Tage).`, 'Zertifikat sofort erneuern und Renewal-Automation prüfen.');
		else if (cert.daysUntilExpiry < 30) addFinding('warning', 'TLS_CERT_EXPIRING_SOON', `Zertifikat läuft in ${cert.daysUntilExpiry} Tagen ab (${cert.validTo}).`, 'Renewal-Automation/certbot rechtzeitig prüfen.');
		report.openssl = opensslInspect(x509.toString());
		if (report.openssl.available) {
			const alg = String(report.openssl.signatureAlgorithm || '');
			if (/sha1|md5/i.test(alg)) addFinding('critical', 'TLS_CERT_WEAK_SIGNATURE', `Zertifikat nutzt schwachen Signaturalgorithmus: ${alg}.`, 'Zertifikat mit SHA-256/ECDSA neu ausstellen.');
			const bits = report.openssl.publicKeyBits;
			if (bits && bits < 2048 && /RSA/i.test(report.openssl.issuer + ' ' + alg)) addFinding('warning', 'TLS_CERT_SMALL_KEY', `Zertifikat/Key nutzt nur ${bits} Bit.`, 'Mindestens 2048-Bit-RSA oder ECDSA P-256 verwenden.');
		} else addFinding('warning', 'TLS_OPENSSL_UNAVAILABLE', `OpenSSL nicht verfügbar (${report.openssl.error || 'unbekannt'}); Signatur-/PQ-Prüfung eingeschränkt.`, 'openssl installieren.');
		try {
			const verified = await withTimeout(tlsConnect({ rejectUnauthorized: true }), TIMEOUT_MS + 2000);
			report.verified = !!verified.authorized;
			if (!verified.authorized) addFinding('critical', 'TLS_CERT_CHAIN_INVALID', `Zertifikatskette nicht vertrauenswürdig: ${verified.authorizationError || 'unbekannter Fehler'}.`, 'Gültige CA-Kette/Intermediate ausliefern und CA-Bundle prüfen.');
		} catch (e) {
			report.verified = false;
			addFinding('critical', 'TLS_CERT_VERIFY_FAILED', `Zertifikatsprüfung fehlgeschlagen: ${e.code || ''} ${e.message}`.trim(), 'Zertifikatskette, Hostname und Ablauf prüfen; Intermediate/CA korrekt einbinden.');
		}
		report.postQuantum = checkPostQuantum();
		if (report.postQuantum.tested === false) addFinding('warning', 'TLS_PQ_NOT_TESTABLE', `Post-Quanten-Prüfung nicht möglich: ${report.postQuantum.reason} (Client: ${report.postQuantum.client || 'unbekannt'}).`, 'CI-Image mit OpenSSL >= 3.5 / ML-KEM-Unterstützung ausstatten.');
		else if (report.postQuantum.supported === false) addFinding('warning', 'TLS_PQ_NOT_NEGOTIATED', `Server verhandelt keinen Post-Quanten-Hybridschlüssel X25519MLKEM768${report.postQuantum.negotiatedGroup ? ' (verhandelt: ' + report.postQuantum.negotiatedGroup + ')' : ''}.`, 'Apache/OpenSSL/Proxy auf Version mit TLS-1.3-Hybridgruppe X25519MLKEM768 aktualisieren.');
		report.legacyTls = checkLegacyTls();
		if (report.legacyTls.tested && report.legacyTls.tls11Accepted) addFinding('critical', 'TLS_LEGACY_11_ACCEPTED', 'Server akzeptiert noch TLS 1.1 (veraltet/unsicher).', 'SSLProtocol in Apache auf -all +TLSv1.2 +TLSv1.3 setzen.');
		const hstsResp = await httpRequest('https', PORT);
		if (!hstsResp.ok) addFinding('warning', 'TLS_HTTPS_REQUEST_FAILED', `HTTPS-GET / fehlgeschlagen: ${hstsResp.code || ''} ${hstsResp.error || ''}`.trim(), 'HTTP-/TLS-Konfiguration und Server-Logs prüfen.');
		else {
			const hsts = String(hstsResp.headers['strict-transport-security'] || '');
			report.hsts = { value: hsts, statusCode: hstsResp.statusCode };
			if (!hsts) addFinding('warning', 'HSTS_MISSING', 'Kein Strict-Transport-Security-Header auf HTTPS-Antwort.', 'Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" aktivieren.');
			else {
				const maxAge = Number((hsts.match(/max-age=(\d+)/i) || [])[1] || 0);
				if (maxAge < 15552000) addFinding('warning', 'HSTS_MAX_AGE_SHORT', `HSTS max-age ist zu kurz (${maxAge}s): ${hsts}.`, 'max-age mindestens 15552000, empfohlen 31536000 setzen.');
				if (!/includeSubDomains/i.test(hsts)) addFinding('warning', 'HSTS_NO_SUBDOMAINS', `HSTS enthält kein includeSubDomains: ${hsts}.`, 'includeSubDomains ergänzen, sofern alle Subdomains HTTPS unterstützen.');
			}
		}
		const httpResp = await httpRequest('http', 80);
		if (!httpResp.ok) addFinding('warning', 'HTTP_REDIRECT_NOT_TESTABLE', `HTTP-Port-80-Prüfung fehlgeschlagen: ${httpResp.code || ''} ${httpResp.error || ''}`.trim(), 'Prüfen, ob Port 80 erreichbar ist und auf HTTPS umleitet.');
		else {
			const loc = String(httpResp.headers.location || '');
			report.httpRedirect = { statusCode: httpResp.statusCode, location: loc };
			if (![301, 302, 307, 308].includes(Number(httpResp.statusCode)) || !/^https:\/\//i.test(loc)) addFinding('warning', 'HTTP_NO_HTTPS_REDIRECT', `HTTP leitet nicht sauber auf HTTPS um (Status ${httpResp.statusCode}, Location: ${loc || 'leer'}).`, 'Apache RewriteRule auf https:// einrichten.');
		}
	} catch (e) {
		addFinding('warning', 'TLS_AUDIT_ERROR', `TLS-Prüfung abgebrochen: ${e && e.stack ? e.stack : e}`, 'Testumgebung/Netzwerk und Bericht prüfen.');
	} finally {
		emit(report);
	}
	const critical = report.findings.filter((f) => f.severity === 'critical');
	if (critical.length) {
		console.error(`[tls-security] ${critical.length} kritische(s) Problem(e) gefunden.`);
		process.exit(1);
	}
	process.exit(0);
})();
