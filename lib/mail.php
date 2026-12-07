<?php
declare(strict_types=1);
// Prévient Jimmy par e-mail (destination contact@jimmybomy.fr, redirigée par Cloudflare) à chaque message du site (formulaire Contact, Devis express).
// Envoi par le serveur SMTP d'iCloud avec un mot de passe pour app, rangé HORS docroot
// dans /etc/portfolio/mail.php (écrit par l'Action « Configurer l'e-mail »).
// Sans ce fichier, on tente la fonction mail() du serveur.

const LEAD_TO = 'contact@jimmybomy.fr';

function mail_cfg(): ?array {
    $f = '/etc/portfolio/mail.php';
    if (!is_readable($f)) return null;
    $c = require $f;
    return (is_array($c) && !empty($c['user']) && !empty($c['pass'])) ? $c : null;
}

function mail_header(string $s): string {
    return preg_match('/[^\x20-\x7E]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s;
}

function mail_clean(string $s): string {
    return trim(str_replace(["\r", "\n"], ' ', $s));
}

/** Envoie un e-mail texte à Jimmy. Renvoie true si le serveur l'a accepté. */
function send_to_jimmy(string $subject, string $body, string $replyTo = ''): bool {
    $subject = mail_clean($subject);
    $replyTo = filter_var(mail_clean($replyTo), FILTER_VALIDATE_EMAIL) ? mail_clean($replyTo) : '';
    $c = mail_cfg();
    $from = $c['user'] ?? LEAD_TO;
    $headers = [
        'From: ' . mail_header('Site jimmybomy.fr') . " <$from>",
        'To: <' . LEAD_TO . '>',
        'Subject: ' . mail_header($subject),
        'Date: ' . date('r'),
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@jimmybomy.fr>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    if ($replyTo !== '') $headers[] = "Reply-To: <$replyTo>";
    $data = chunk_split(base64_encode($body), 76, "\r\n");

    if ($c === null) {
        $extra = array_filter($headers, fn($h) => !preg_match('/^(To|Subject):/', $h));
        return @mail(LEAD_TO, mail_header($subject), $data, implode("\r\n", $extra));
    }
    return smtp_send($c, $from, LEAD_TO, implode("\r\n", $headers) . "\r\n\r\n" . $data);
}

function smtp_send(array $c, string $from, string $to, string $msg): bool {
    $host = $c['host'] ?? 'smtp.mail.me.com';
    $port = (int)($c['port'] ?? 587);
    $fp = @stream_socket_client("tcp://$host:$port", $errno, $errstr, 10);
    if (!$fp) { error_log("smtp: connexion impossible ($errstr)"); return false; }
    stream_set_timeout($fp, 15);
    $read = function () use ($fp): string {
        $out = '';
        while (($l = fgets($fp, 515)) !== false) { $out .= $l; if (isset($l[3]) && $l[3] === ' ') break; }
        return $out;
    };
    $cmd = function (string $line, string $want) use ($fp, $read): bool {
        if ($line !== '') fwrite($fp, $line . "\r\n");
        $r = $read();
        if (strpos($r, $want) !== 0) { error_log('smtp: ' . trim($r)); return false; }
        return true;
    };
    $ok = $cmd('', '220') && $cmd('EHLO jimmybomy.fr', '250') && $cmd('STARTTLS', '220')
        && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)
        && $cmd('EHLO jimmybomy.fr', '250') && $cmd('AUTH LOGIN', '334')
        && $cmd(base64_encode($c['user']), '334') && $cmd(base64_encode($c['pass']), '235')
        && $cmd("MAIL FROM:<$from>", '250') && $cmd("RCPT TO:<$to>", '25')
        && $cmd('DATA', '354')
        && $cmd(preg_replace('/^\./m', '..', $msg) . "\r\n.", '250');
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $ok;
}
