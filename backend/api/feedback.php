<?php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
$message = $input['message'] ?? '';

$score = 100;
if (preg_match('/he go|she go|i is|you is/', $message)) $score -= 20;
if (strlen($message) < 10) $score -= 30;
$score = max(0, min(100, $score));

echo json_encode([
    'success' => true,
    'feedback' => "Keep practicing! You're doing great.",
    'grammar_score' => $score,
    'suggestions' => ["Try to use complete sentences", "Practice daily for best results"]
]);
?>
