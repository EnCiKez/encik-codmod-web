<?php
// Odpytuje serwer CS 1.6 (A2S_INFO, UDP). Adres pochodzi wyłącznie z config.json.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function read_string(string $data, int &$pos): string
{
    $end = strpos($data, "\0", $pos);
    if ($end === false) {
        throw new RuntimeException('bad packet');
    }
    $value = substr($data, $pos, $end - $pos);
    $pos = $end + 1;
    return $value;
}

function parse_info(string $data): array
{
    $type = $data[4] ?? '';
    $pos = 5;
    if ($type === 'I') {            // format Source (ReHLDS)
        $pos++;                     // protokół
        read_string($data, $pos);   // nazwa
        $map = read_string($data, $pos);
        read_string($data, $pos);   // folder
        read_string($data, $pos);   // gra
        $pos += 2;                  // app id
        if (strlen($data) < $pos + 3) {
            throw new RuntimeException('short packet');
        }
        $players = ord($data[$pos]);
        $max = ord($data[$pos + 1]);
        $bots = ord($data[$pos + 2]);
    } elseif ($type === 'm') {      // stary format GoldSrc
        read_string($data, $pos);   // adres
        read_string($data, $pos);
        $map = read_string($data, $pos);
        read_string($data, $pos);
        read_string($data, $pos);
        if (strlen($data) < $pos + 2) {
            throw new RuntimeException('short packet');
        }
        $players = ord($data[$pos]);
        $max = ord($data[$pos + 1]);
        $bots = 0;
    } else {
        throw new RuntimeException('unknown packet');
    }
    return [
        'online' => true,
        'players' => max(0, $players - $bots),
        'max' => $max,
        'map' => preg_replace('/[^a-zA-Z0-9_\-]/', '', $map),
    ];
}

function query_server(string $ip, int $port): array
{
    $socket = @fsockopen('udp://' . $ip, $port, $errno, $error, 2);
    if (!$socket) {
        return ['online' => false];
    }
    stream_set_timeout($socket, 2);
    $request = "\xFF\xFF\xFF\xFFTSource Engine Query\0";
    fwrite($socket, $request);
    $data = (string) fread($socket, 4096);
    // Serwer może najpierw zażądać potwierdzenia (challenge).
    if (strlen($data) >= 9 && $data[4] === 'A') {
        fwrite($socket, $request . substr($data, 5, 4));
        $data = (string) fread($socket, 4096);
    }
    fclose($socket);
    try {
        return parse_info($data);
    } catch (RuntimeException $e) {
        return ['online' => false];
    }
}

$config = json_decode((string) @file_get_contents(__DIR__ . '/../config.json'), true);
$ip = trim((string) ($config['server']['ip'] ?? ''));
$port = (int) ($config['server']['port'] ?? 0);
if (!preg_match('/^[a-z0-9.\-]+$/i', $ip) || $port < 1 || $port > 65535) {
    echo json_encode(['configured' => false]);
    exit;
}

// Pamięć podręczna 15 s, żeby odwiedzający nie zalewali serwera gry zapytaniami.
$cache = sys_get_temp_dir() . '/codmod_' . md5("$ip:$port") . '.json';
if (is_file($cache) && time() - filemtime($cache) < 15) {
    readfile($cache);
    exit;
}
$json = json_encode(query_server($ip, $port));
@file_put_contents($cache, $json, LOCK_EX);
echo $json;
