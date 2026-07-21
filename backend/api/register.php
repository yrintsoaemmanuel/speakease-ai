<?php
// register.php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
$pesdeau = trim($input['pesdeau'] ?? '');
$password = $input['password'] ?? '';
$gender = $input['gender'] ?? '';

if (empty($pesdeau) || empty($password) || empty($gender)) {
    echo json_encode(['success' => false, 'error' => 'Tous les champs sont requis']);
    exit;
}

// Vérifier si le pesdeau existe déjà
$stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
$stmt->execute([$pesdeau]);
if ($stmt->fetch()) {
    echo json_encode(['success' => false, 'error' => 'Ce pesdeau existe déjà']);
    exit;
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $pdo->prepare("INSERT INTO users (pesdeau, password_hash, gender) VALUES (?, ?, ?)");
$stmt->execute([$pesdeau, $hash, $gender]);
$userId = $pdo->lastInsertId();

// Créer la progression par défaut
$stmt = $pdo->prepare("INSERT INTO user_progress (user_id, fluency, confidence, total_interactions) VALUES (?, 0, 0, 0)");
$stmt->execute([$userId]);

$token = bin2hex(random_bytes(32));
echo json_encode([
    'success' => true,
    'token' => $token,
    'gender' => $gender,
    'pesdeau' => $pesdeau
]);
?>
