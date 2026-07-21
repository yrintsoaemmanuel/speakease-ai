<?php
// login.php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
$pesdeau = trim($input['pesdeau'] ?? '');
$password = $input['password'] ?? '';

if (empty($pesdeau) || empty($password)) {
    echo json_encode(['success' => false, 'error' => 'Veuillez remplir tous les champs']);
    exit;
}

$stmt = $pdo->prepare("SELECT id, password_hash, gender FROM users WHERE pesdeau = ?");
$stmt->execute([$pesdeau]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    echo json_encode(['success' => false, 'error' => 'Pesdeau introuvable']);
    exit;
}

if (!password_verify($password, $user['password_hash'])) {
    echo json_encode(['success' => false, 'error' => 'Mot de passe incorrect']);
    exit;
}

// Génération d'un token simple (pour la session)
$token = bin2hex(random_bytes(32));

echo json_encode([
    'success' => true,
    'token' => $token,
    'gender' => $user['gender'],
    'pesdeau' => $pesdeau
]);
?>
