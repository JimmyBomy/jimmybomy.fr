<?php
declare(strict_types=1);
// Avis Google de la fiche « Jimmy Bomy » pour la page d'accueil.
// Interroge l'API Google Places (New) avec la clé rangée HORS docroot dans
// /etc/portfolio/google.php (écrit par l'Action « Configurer les avis Google »),
// puis garde la réponse 12 h en cache : quelques appels par mois, dans le gratuit de Google.
// Sans clé ou en cas d'erreur : {"ok":false}, et la page garde simplement le bouton « Laisser un avis ».

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const AVIS_TTL = 43200; // 12 h
const AVIS_CACHE = '/tmp/jimmybomy-avis-google.json';

function avis_out(array $d, int $maxAge): void {
    foreach (($d['reviews'] ?? []) as $i => $r) {
        $d['reviews'][$i]['text'] = avis_typo((string)($r['text'] ?? ''));
    }
    header('Cache-Control: public, max-age=' . $maxAge);
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function avis_cfg(): ?array {
    $f = '/etc/portfolio/google.php';
    if (!is_readable($f)) return null;
    $c = require $f;
    return (is_array($c) && !empty($c['key']) && !empty($c['place_id'])) ? $c : null;
}

/** Espace insécable avant ! ? ; : » (et après «) : la ponctuation ne passe plus seule à la ligne. */
function avis_typo(string $t): string {
    $t = preg_replace('/[ \t\x{00A0}]+([!?;»])/u', "\u{202F}$1", $t);
    $t = preg_replace('/[ \t\x{00A0}]+:/u', "\u{00A0}:", $t);
    return preg_replace('/«[ \t\x{00A0}]+/u', "«\u{202F}", $t);
}

/** Appelle Google et renvoie les données nettoyées, ou null. */
function avis_fetch(array $c): ?array {
    $url = 'https://places.googleapis.com/v1/places/' . rawurlencode($c['place_id']) . '?languageCode=fr';
    $ctx = stream_context_create(['http' => [
        'method' => 'GET',
        'timeout' => 6,
        'ignore_errors' => true,
        'header' => "X-Goog-Api-Key: {$c['key']}\r\nX-Goog-FieldMask: rating,userRatingCount,reviews,googleMapsUri\r\n",
    ]]);
    $raw = @file_get_contents($url, false, $ctx);
    if ($raw === false) return null;
    $j = json_decode($raw, true);
    if (!is_array($j) || isset($j['error'])) {
        error_log('avis.php : ' . substr((string)$raw, 0, 300));
        return null;
    }
    $reviews = [];
    foreach (($j['reviews'] ?? []) as $r) {
        $text = trim((string)($r['originalText']['text'] ?? $r['text']['text'] ?? ''));
        $reviews[] = [
            'author' => mb_substr(trim((string)($r['authorAttribution']['displayName'] ?? 'Client Google')), 0, 60),
            'rating' => (int)($r['rating'] ?? 0),
            'text'   => mb_substr($text, 0, 600),
            'date'   => substr((string)($r['publishTime'] ?? ''), 0, 10),
            'url'    => (string)($r['googleMapsUri'] ?? ''),
            'photo'  => preg_replace('#^//#', 'https://', (string)($r['authorAttribution']['photoUri'] ?? '')),
        ];
    }
    return [
        'ok'      => true,
        'rating'  => round((float)($j['rating'] ?? 0), 1),
        'count'   => (int)($j['userRatingCount'] ?? 0),
        'url'     => (string)($j['googleMapsUri'] ?? ''),
        'reviews' => $reviews,
    ];
}

$cached = is_readable(AVIS_CACHE) ? json_decode((string)file_get_contents(AVIS_CACHE), true) : null;
if (is_array($cached) && (time() - (int)($cached['at'] ?? 0)) < AVIS_TTL) {
    avis_out($cached['data'], 3600);
}

$c = avis_cfg();
$fresh = $c ? avis_fetch($c) : null;
if ($fresh !== null) {
    @file_put_contents(AVIS_CACHE, json_encode(['at' => time(), 'data' => $fresh], JSON_UNESCAPED_UNICODE), LOCK_EX);
    avis_out($fresh, 3600);
}
// Google indisponible : on ressert l'ancienne réponse plutôt que rien.
if (is_array($cached) && isset($cached['data'])) avis_out($cached['data'], 600);
avis_out(['ok' => false], 600);
