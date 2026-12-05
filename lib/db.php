<?php
declare(strict_types=1);
// Connexion partagée — lit les secrets HORS docroot (/etc/portfolio/config.php).
// Sans effet si le fichier est appelé directement (ne produit aucune sortie).

function cfg(string $k) {
    static $c = null;
    if ($c === null) $c = require '/etc/portfolio/config.php';
    return $c[$k] ?? null;
}

function pdo(): PDO {
    static $p = null;
    if ($p instanceof PDO) return $p;
    $p = new PDO(
        "mysql:unix_socket=" . cfg('db_socket') . ";dbname=" . cfg('db_name') . ";charset=utf8mb4",
        cfg('db_user'), cfg('db_pass'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
    return $p;
}

// Plages IP de Cloudflare (https://www.cloudflare.com/ips/, relevées le 05/12/2026).
const CF_RANGES = [
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22',
    '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
    '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
    '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32',
    '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

function ip_in_cidr(string $ip, string $cidr): bool {
    [$net, $bits] = explode('/', $cidr) + [1 => ''];
    $a = @inet_pton($ip);
    $b = @inet_pton($net);
    if ($a === false || $b === false || strlen($a) !== strlen($b)) return false;
    $bits = (int)$bits;
    $bytes = intdiv($bits, 8);
    if (strncmp($a, $b, $bytes) !== 0) return false;
    $rest = $bits % 8;
    if ($rest === 0) return true;
    $mask = (0xFF << (8 - $rest)) & 0xFF;
    return (ord($a[$bytes]) & $mask) === (ord($b[$bytes]) & $mask);
}

function from_cloudflare(string $ip): bool {
    foreach (CF_RANGES as $r) if (ip_in_cidr($ip, $r)) return true;
    return false;
}

// IP réelle du visiteur. L'en-tête CF-Connecting-IP n'est cru que si la
// requête arrive vraiment d'un serveur Cloudflare : sinon n'importe qui
// joignant le serveur en direct pourrait inventer son adresse.
function client_ip(): string {
    $remote = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    $cf = (string)($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '');
    $ip = $remote;
    if ($cf !== '' && from_cloudflare($remote) && filter_var($cf, FILTER_VALIDATE_IP)) {
        $ip = $cf;
    }
    return substr($ip, 0, 45);
}

function json_body(): array {
    $raw = file_get_contents('php://input');
    $d = json_decode((string)$raw, true);
    return is_array($d) ? $d : [];
}
