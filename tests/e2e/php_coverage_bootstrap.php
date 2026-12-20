<?php
$asanai_e2e_cov_dir = getenv('ASANAI_E2E_COVERAGE_DIR');
if (!$asanai_e2e_cov_dir && isset($_SERVER['ASANAI_E2E_COVERAGE_DIR'])) {
	$asanai_e2e_cov_dir = $_SERVER['ASANAI_E2E_COVERAGE_DIR'];
}
if (PHP_SAPI === 'cli' || !$asanai_e2e_cov_dir || !extension_loaded('xdebug') || !function_exists('xdebug_start_code_coverage')) {
	return;
}
if (!is_dir($asanai_e2e_cov_dir)) {
	@mkdir($asanai_e2e_cov_dir, 0777, true);
}
$asanai_e2e_flags = 0;
if (defined('XDEBUG_CC_UNUSED')) $asanai_e2e_flags |= XDEBUG_CC_UNUSED;
if (defined('XDEBUG_CC_DEAD_CODE')) $asanai_e2e_flags |= XDEBUG_CC_DEAD_CODE;
xdebug_start_code_coverage($asanai_e2e_flags);
register_shutdown_function(function () use ($asanai_e2e_cov_dir) {
	if (!function_exists('xdebug_get_code_coverage')) return;
	$data = xdebug_get_code_coverage();
	$file = rtrim($asanai_e2e_cov_dir, '/') . '/coverage-e2e-' . getmypid() . '-' . bin2hex(random_bytes(4)) . '.json';
	@file_put_contents($file, json_encode($data));
});
