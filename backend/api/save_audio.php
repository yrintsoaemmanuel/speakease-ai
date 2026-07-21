<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['audio'])) {
    $user = $_POST['user'] ?? 'Anonymous';
    $theme = $_POST['theme'] ?? 'general';
    $filename = $user . '_' . date('Ymd_His') . '_' . preg_replace('/[^a-z]/i', '_', $theme) . '.webm';
    $filepath = AUDIO_DIR . $filename;
    move_uploaded_file($_FILES['audio']['tmp_name'], $filepath);
    
    echo json_encode(['success' => true, 'filename' => $filename]);
} else {
    echo json_encode(['error' => 'No audio file received']);
}
?>
