============================================================
  📄 Speech-to-Text.php — COPIER-COLLER LE CODE CI-DESSOUS
============================================================
<?php
// ──────────────────────────────────────────────────────────────────────
// speech-to-text.php — Transcription audio via l'API Whisper d'OpenAI
// Attend une requête POST multipart/form-data avec le champ « audio » (WebM/MP4/WAV/MP3)
// Retourne : { "transcript": "..." }
// ──────────────────────────────────────────────────────────────────────
require_once 'config.php';
si ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'POST requis']);
    sortie;
}
si (vide($_FILES['audio']) || $_FILES['audio']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Aucun fichier audio reçu ou erreur de téléchargement : ' . ($_FILES['audio']['error'] ?? 'unknown')]);
    sortie;
}
$tmpPath = $_FILES['audio']['tmp_name'];
$origName = $_FILES['audio']['name'] ?? 'audio.webm';
$mimeType = $_FILES['audio']['type'] ?? 'audio/webm';
// Associer le MIME à l'extension Whisper accepte
$extMap = [
    'audio/webm' => 'webm',
    'audio/ogg' => 'ogg',
    'audio/mp4' => 'mp4',
    'audio/mpeg' => 'mp3',
    'audio/wav' => 'wav',
    'audio/x-wav' => 'wav',
    'video/webm' => 'webm', // les navigateurs définissent souvent cette valeur pour MediaRecorder
];
$ext = $extMap[$mimeType] ?? pathinfo($origName, PATHINFO_EXTENSION) ?: 'webm';
// ── Envoyer à l'API Whisper ────────────────────────────────────────────────────────
$curlFile = new CURLFile($tmpPath, $mimeType, "enregistrement.$ext");
$ch = curl_init('https://api.openai.com/v1/audio/transcriptions');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => vrai,
    CURLOPT_POST => vrai,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_POSTFIELDS => [
        'fichier' => $curlFile,
        'modèle' => 'whisper-1',
        'language' => 'en', // supprimez cette ligne pour détecter automatiquement la langue
    ],
    CURLOPT_HTTPHEADER => [
        'Autorisation : Porteur'. CLÉ_API_OPENAI,
    ],
]);
$raw = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);
si ($curlErr) {
    http_response_code(502);
    echo json_encode(['error' => 'erreur cURL : ' . $curlErr]);
    sortie;
}
$décodé = json_decode($raw, true);
si ($httpCode !== 200 || empty($decoded['text'])) {
    http_response_code(502);
    echo json_encode([
        'erreur' => 'Erreur de l'API Whisper',
        'http_code' => $httpCode,
        'détails' => $decoded['error']['message'] ?? $raw,
    ]);
    sortie;
}
echo json_encode(['transcript' => trim($decoded['text'])]);
