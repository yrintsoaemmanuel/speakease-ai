<?php
// config.php – Connexion à la base de données MySQL
// Sécurisé contre les injections et erreurs

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Paramètres de connexion (à adapter selon votre environnement)
$host = 'localhost';
$dbname = 'speakease';
$user = 'root';
$password = '';   // Laissez vide si aucun mot de passe, sinon mettez le vôtre

$pdo = null;

// Tentative de connexion avec plusieurs méthodes
try {
    // 1. Connexion standard via socket (XAMPP)
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    // 2. Si échec, tentative avec 127.0.0.1 (parfois plus fiable)
    try {
        $pdo = new PDO("mysql:host=127.0.0.1;dbname=$dbname;charset=utf8", $user, $password);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    } catch (PDOException $e2) {
        // 3. Dernier recours : socket Unix (XAMPP)
        try {
            $pdo = new PDO("mysql:unix_socket=/opt/lampp/var/mysql/mysql.sock;dbname=$dbname;charset=utf8", $user, $password);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch (PDOException $e3) {
            die(json_encode(['error' => 'Database connection failed: ' . $e3->getMessage()]));
        }
    }
}

// Fonction d'appel à l'API OpenAI (pour les réponses IA)
// Utilisez votre propre clé API
function callOpenAI($messages, $temperature = 0.8) {
    $apiKey = 'sk-...'; // Remplacez par votre clé
    $url = 'https://api.openai.com/v1/chat/completions';
    $data = [
        'model' => 'gpt-3.5-turbo',
        'messages' => $messages,
        'temperature' => $temperature,
        'max_tokens' => 150
    ];
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey
    ]);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5);
    $response = curl_exec($ch);
    curl_close($ch);
    if ($response) {
        $result = json_decode($response, true);
        return $result['choices'][0]['message']['content'] ?? null;
    }
    return null;
}
?>
