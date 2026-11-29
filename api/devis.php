<?php
declare(strict_types=1);
// Message du site (formulaire Contact ou « Devis express ») : enregistré en base pour /admin
// et envoyé par e-mail à Jimmy (lib/mail.php).
require __DIR__ . '/../lib/db.php';
require __DIR__ . '/../lib/mail.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method']);
    exit;
}

$d = json_body();

// Honeypot anti-bot : champ invisible « website ». Rempli => on fait semblant d'accepter.
if (!empty($d['website'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$clip = fn($v, $n) => mb_substr(trim((string)($v ?? '')), 0, $n);
$name    = $clip($d['name'] ?? '', 120);
$contact = $clip($d['contact'] ?? '', 160);
$objective = $clip($d['objective'] ?? '', 60);
$kind    = $clip($d['kind'] ?? '', 60);
$need    = $clip($d['need'] ?? '', 160);
$message = $clip($d['message'] ?? '', 2000);
$source  = $clip($d['source'] ?? 'devis', 40);

// Un contact est requis pour que le lead soit exploitable.
if ($contact === '') {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'contact']);
    exit;
}

$saved = false;
try {
    $pdo = pdo();
    $ip  = client_ip();

    // Rate-limit : 5 leads / IP / heure.
    $rl = $pdo->prepare("SELECT COUNT(*) FROM leads WHERE ip = ? AND created_at > (NOW() - INTERVAL 1 HOUR)");
    $rl->execute([$ip]);
    if ((int)$rl->fetchColumn() >= 5) {
        http_response_code(429);
        echo json_encode(['ok' => false, 'error' => 'rate']);
        exit;
    }

    $st = $pdo->prepare(
        "INSERT INTO leads (name, contact, objective, kind, need, message, source, ip, ua)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $st->execute([
        $name, $contact, $objective, $kind, $need, $message, $source, $ip,
        mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
    ]);
    $saved = true;

    // Conservation (cf. /confidentialite/) : IP effacée après 30 jours,
    // demandes sans suite supprimées 3 ans après leur envoi.
    try {
        $pdo->exec("UPDATE leads SET ip = '' WHERE ip <> '' AND created_at < (NOW() - INTERVAL 30 DAY)");
        $pdo->exec("DELETE FROM leads WHERE created_at < (NOW() - INTERVAL 3 YEAR)");
    } catch (Throwable $e) { /* la purge ne doit jamais bloquer l'envoi */ }
} catch (Throwable $e) {
    error_log('devis: base indisponible : ' . $e->getMessage());
}

// E-mail à Jimmy : Répondre écrit directement à la personne si elle a laissé une adresse e-mail.
$lines = [
    $source === 'contact' ? 'Nouveau message depuis le formulaire de contact.' : 'Nouvelle demande depuis le Devis express.',
    '',
    'Nom : ' . ($name !== '' ? $name : '(non indiqué)'),
    'Contact : ' . $contact,
];
foreach (['Objectif' => $objective, 'Activité' => $kind, 'Besoin' => $need] as $k => $v) if ($v !== '') $lines[] = "$k : $v";
if ($message !== '') { $lines[] = ''; $lines[] = $message; }
$lines[] = '';
$lines[] = 'Tous les messages : https://jimmybomy.fr/admin/';
$subject = ($source === 'contact' ? 'Message de ' : 'Demande de devis de ') . ($name !== '' ? $name : $contact);

if ($saved) {
    // On répond tout de suite au visiteur, l'e-mail part juste après.
    echo json_encode(['ok' => true]);
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    try { send_to_jimmy($subject, implode("\n", $lines), $contact); } catch (Throwable $e) { error_log('devis: e-mail : ' . $e->getMessage()); }
    exit;
}

// Base indisponible : le message n'est perdu que si l'e-mail échoue aussi.
$sent = false;
try { $sent = send_to_jimmy($subject, implode("\n", $lines), $contact); } catch (Throwable $e) { error_log('devis: e-mail : ' . $e->getMessage()); }
if ($sent) {
    echo json_encode(['ok' => true]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'server']);
}
