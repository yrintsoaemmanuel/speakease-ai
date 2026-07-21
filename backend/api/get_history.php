<?php
require_once 'config.php';

$pesdeau = $_GET['user'] ?? '';
if (empty($pesdeau)) {
    echo json_encode(['error' => 'User required']);
    exit;
}

global $pdo;
$stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
$stmt->execute([$pesdeau]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user) {
    echo json_encode(['history' => [], 'progress' => ['fluency'=>0, 'confidence'=>0, 'totalInteractions'=>0]]);
    exit;
}
$userId = $user['id'];

$stmt = $pdo->prepare("SELECT role, content, feedback, timestamp FROM conversations WHERE user_id = ? ORDER BY timestamp ASC LIMIT 50");
$stmt->execute([$userId]);
$history = $stmt->fetchAll(PDO::FETCH_ASSOC);

$stmt = $pdo->prepare("SELECT fluency, confidence, total_interactions FROM user_progress WHERE user_id = ?");
$stmt->execute([$userId]);
$progress = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$progress) $progress = ['fluency'=>0, 'confidence'=>0, 'totalInteractions'=>0];

echo json_encode(['history' => $history, 'progress' => $progress]);
?>
