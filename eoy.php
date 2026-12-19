<?php
date_default_timezone_set('Europe/Berlin');

function eoy_root_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function eoy_root_date($raw, $year) {
    if (!is_string($raw) && !is_int($raw)) return null;
    $raw = trim((string) $raw);
    if ($raw === '' || strlen($raw) > 64) return null;

    // Prüft auf reine Ganzzahlen (z. B. ?date=1, ?date=2, ?date=15, ?date=0)
    if (preg_match('/^-?\d+$/', $raw)) {
        $day = (int) $raw;
        if ($day < -3660 || $day > 3660) return null;
        $base = new DateTimeImmutable($year . '-12-01');
        // Verschiebt vom 1. Dezember aus um ($day - 1) Tage
        // ?date=1 -> 1. Dez | ?date=2 -> 2. Dez | ?date=0 -> 30. Nov | ?date=32 -> 1. Jan
        return $base->modify(($day - 1) . ' days');
    }

    foreach (['!Y-m-d', '!d.m.Y', '!j.n.Y', '!d/m/Y', '!Y/m/d', '!j.n.y'] as $format) {
        $date = DateTimeImmutable::createFromFormat($format, $raw);
        if (!$date instanceof DateTimeImmutable) continue;
        $errors = DateTimeImmutable::getLastErrors();
        if ($errors === false || ($errors['warning_count'] === 0 && $errors['error_count'] === 0)) return $date;
    }
    return null;
}

$year = 2026;
$raw_lang = $_GET['lang'] ?? 'de';
$lang = is_string($raw_lang) ? strtolower($raw_lang) : 'de';
$lang = $lang === 'en' ? 'en' : 'de';
$isDe = $lang === 'de';
$today = new DateTimeImmutable('today');
$simDate = eoy_root_date($_GET['datum'] ?? $_GET['date'] ?? '', $year);
if ($simDate instanceof DateTimeImmutable) $today = $simDate;

$start = new DateTimeImmutable($year . '-12-01');
$end = new DateTimeImmutable($year . '-12-31');
if ($today < $start) {
    $unlocked = 0;
} elseif ($today > $end) {
    $unlocked = 31;
} else {
    $unlocked = (int) $start->diff($today)->days + 1;
}

if ($unlocked < 1) {
    $siteCss = __DIR__ . '/blog/eoy/assets/site.css';
    $adventCss = __DIR__ . '/blog/eoy/advent.css';
    $themeCss = __DIR__ . '/blog/eoy/scads-theme.css';
    ?>
<!DOCTYPE html>
<html lang="<?php echo eoy_root_h($lang); ?>" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <title><?php echo eoy_root_h($isDe ? '31 Kapitel · One Word at a Time' : '31 chapters · One Word at a Time'); ?></title>
    <link rel="stylesheet" href="blog/eoy/assets/site.css?v=<?php echo (int) @filemtime($siteCss); ?>">
    <link rel="stylesheet" href="blog/eoy/advent.css?v=<?php echo (int) @filemtime($adventCss); ?>">
    <link rel="stylesheet" href="blog/eoy/scads-theme.css?v=<?php echo (int) @filemtime($themeCss); ?>">
    <style>
        .eoy-empty-page .adv-hero { margin-bottom: 18px; }
        .eoy-empty-page .adv-dek { max-width: 62ch; }
        .eoy-empty-note { margin: 0; padding: 18px 0 10px; color: var(--adv-soft); font: 13px/1.55 var(--tm-ui, "Open Sans", sans-serif); }
        .eoy-empty-note b { color: var(--adv-ink); }
    </style>
</head>
<body class="adv-page eoy-empty-page">
    <main class="adv-shell">
        <section class="adv-hero">
            <div class="adv-hero-copy">
                <div class="adv-brand-row">
                    <a class="adv-brand" href="blog/">asanAI</a>
                    <span class="adv-brand-sep"></span>
                    <span class="adv-kicker">One Word at a Time</span>
                </div>
                <h1><?php echo eoy_root_h($isDe ? 'Der erste Tag öffnet am 1. Dezember 2026.' : 'The first day opens on 1 December 2026.'); ?></h1>
                <p class="adv-dek"><?php echo eoy_root_h($isDe ? 'Diese Seite lädt nur die Kapitel, die schon freigeschaltet sind. Bis dahin bleibt sie leer.' : 'This page loads only the chapters that are already open. Until then it stays empty.'); ?></p>
            </div>
            <div class="adv-hero-mark" aria-hidden="true">
                <span class="adv-mark-ring"></span>
                <span class="adv-mark-ring adv-mark-ring--inner"></span>
                <span class="adv-mark-star">✦</span>
                <small>Dezember <?php echo $year; ?></small>
            </div>
        </section>
        <section class="adv-calendar">
            <div class="adv-calendar-head"><span><b><?php echo eoy_root_h($isDe ? 'Kapitel' : 'Chapters'); ?></b></span><span class="adv-calendar-rule" aria-hidden="true"></span></div>
            <p class="eoy-empty-note"><?php echo $isDe ? '<b>Noch kein Kapitel frei.</b> Ab dem 1. Dezember erscheint hier jeden Tag ein weiteres Kapitel.' : '<b>No chapter open yet.</b> From 1 December, one more chapter appears here each day.'; ?></p>
        </section>
        <footer class="adv-footer">
            <span><?php echo eoy_root_h($isDe ? 'Nach dem 31. Dezember bleiben alle Kapitel dauerhaft sichtbar.' : 'After 31 December all chapters stay visible permanently.'); ?></span>
            <a href="blog/"><?php echo eoy_root_h($isDe ? 'Zum Kurs →' : 'To the course →'); ?></a>
        </footer>
    </main>
</body>
</html>
    <?php
    exit;
}

$eoyDay = null;
$eoyMaxDay = $unlocked;
$eoyBaseHref = 'blog/eoy/';
$eoyRootCredit = $unlocked >= 19;
$_GET['lang'] = $lang;
require __DIR__ . '/blog/eoy/_page.php';
