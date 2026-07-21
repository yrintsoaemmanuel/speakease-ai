<?php
require_once 'config.php';

$user = $_GET['user'] ?? 'Anonymous';
$data = getUserData($user);
$progress = $data['progress'] ?? ['fluency' => 0, 'confidence' => 0, 'totalInteractions' => 0];
$sessions = $data['sessions'] ?? [];

$overall = ($progress['fluency'] + $progress['confidence']) / 2;
if ($overall >= 80) $level = 'Advanced';
elseif ($overall >= 60) $level = 'Upper Intermediate';
elseif ($overall >= 40) $level = 'Intermediate';
elseif ($overall >= 20) $level = 'Elementary';
else $level = 'Beginner';

echo json_encode([
    'success' => true,
    'progress' => $progress,
    'level' => $level,
    'sessions' => array_slice($sessions, -10)
]);
?>
