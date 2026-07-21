============================================================
  📄 test_api.php — COPIER-COLLER LE CODE CI-DESSOUS
============================================================
<?php
// ──────────────────────────────────────────────────────────────────────
// test_api.php — Vérification de l'état de santé
// Renvoie un JSON contenant l'état de la base de données, la présence de la clé OpenAI et le modèle utilisé.
// Facultatif : ajoutez ?ping_openai=1 pour vérifier la validité de la clé avec un appel en direct.
// ──────────────────────────────────────────────────────────────────────
require_once 'config.php';
$statut = [
    'statut' => 'ok',
    'timestamp' => date('c'),
    'modèle' => OPENAI_MODEL,
    'openai_key' => (défini('OPENAI_API_KEY') && strlen(OPENAI_API_KEY) > 10) ? 'set' : 'manquant',
    'base de données' => 'ok',
];
// Ping rapide de la base de données
essayer {
    $pdo->query('SELECT 1');
} catch (Throwable $e) {
    $status['database'] = 'erreur : ' . $e->getMessage();
    $status['status'] = 'dégradé';
}
// Facultatif : vérifier la clé OpenAI avec un appel API minimal
si (isset($_GET['ping_openai']) && $_GET['ping_openai'] === '1') {
    $ch = curl_init('https://api.openai.com/v1/models');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => vrai,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . OPENAI_API_KEY],
    ]);
    curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $status['openai_reachable'] = ($code === 200) ? 'oui' : "non (HTTP $code)";
    si ($code !== 200) $status['status'] = 'dégradé';
}
http_response_code($status['status'] === 'ok' ? 200 : 503);
echo json_encode($status, JSON_PRETTY_PRINT);
