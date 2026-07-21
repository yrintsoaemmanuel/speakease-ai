<?php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    echo json_encode(['success' => false, 'error' => 'Invalid request']);
    exit;
}

$pesdeau = trim($input['pesdeau'] ?? '');
$password = $input['password'] ?? '';
$gender = $input['gender'] ?? '';
$action = $input['action'] ?? 'login';

if (empty($pesdeau) || empty($password)) {
    echo json_encode(['success' => false, 'error' => 'Pesdeau and password required']);
    exit;
}

global $pdo;

if ($action === 'register') {
    // Vérifier si le pesdeau existe déjà
    $stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
    $stmt->execute([$pesdeau]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'error' => 'Pesdeau already exists. Please login.']);
        exit;
    }
    if (empty($gender)) {
        echo json_encode(['success' => false, 'error' => 'Gender required']);
        exit;
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("INSERT INTO users (pesdeau, password_hash, gender) VALUES (?, ?, ?)");
    $stmt->execute([$pesdeau, $hash, $gender]);
    $userId = $pdo->lastInsertId();
    // Progression par défaut
    $stmt = $pdo->prepare("INSERT INTO user_progress (user_id, fluency, confidence, total_interactions) VALUES (?, 0, 0, 0)");
    $stmt->execute([$userId]);
    echo json_encode([
        'success' => true,
        'token' => bin2hex(random_bytes(16)),
        'gender' => $gender
    ]);
    exit;
}

// Login
$stmt = $pdo->prepare("SELECT id, password_hash, gender FROM users WHERE pesdeau = ?");
$stmt->execute([$pesdeau]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user) {
    echo json_encode(['success' => false, 'error' => 'Pesdeau not found. Please register first.']);
    exit;
}
if (!password_verify($password, $user['password_hash'])) {
    echo json_encode(['success' => false, 'error' => 'Invalid password.']);
    exit;
}
echo json_encode([
    'success' => true,
    'token' => bin2hex(random_bytes(16)),
    'gender' => $user['gender']
]);
?>
