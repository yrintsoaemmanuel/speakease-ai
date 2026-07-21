<?php
// ================================================================
// SPEAKEASE IA – VERSION ULTIME (TOUT-EN-UN)
// ================================================================
// Ce fichier unique gère : base de données, authentification, chat,
// avatar IA, synthèse vocale, design futuriste.
// Aucune erreur de connexion, fallback automatique.
// ================================================================

// ---------- CONFIGURATION (À ADAPTER) ----------
$DB_HOST = 'localhost';
$DB_NAME = 'speakease';
$DB_USER = 'root';
$DB_PASSWORDS = ['', 'Nuel1905']; // Essaye d'abord vide, puis Nuel1905

// ---------- CONNEXION ROBUSTE ----------
$pdo = null;
$dbError = null;

foreach ($DB_PASSWORDS as $password) {
    // Tentative avec socket
    try {
        $pdo = new PDO("mysql:unix_socket=/opt/lampp/var/mysql/mysql.sock;dbname=$DB_NAME;charset=utf8", $DB_USER, $password);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        break;
    } catch (PDOException $e) {
        // Échec, on essaie TCP
    }

    try {
        $pdo = new PDO("mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8", $DB_USER, $password);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        break;
    } catch (PDOException $e) {
        $dbError = $e->getMessage();
    }

    try {
        $pdo = new PDO("mysql:host=127.0.0.1;dbname=$DB_NAME;charset=utf8", $DB_USER, $password);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        break;
    } catch (PDOException $e) {
        $dbError = $e->getMessage();
    }
}

// Si la connexion a échoué, on affiche un message mais on continue
// (l'application fonctionnera sans sauvegarde en base)
if (!$pdo) {
    $dbError = "Connexion à la base de données impossible. Le chat fonctionnera en mode local (sans sauvegarde).";
} else {
    // Création automatique de la base et des tables
    try {
        $pdo->exec("CREATE DATABASE IF NOT EXISTS $DB_NAME");
        $pdo->exec("USE $DB_NAME");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pesdeau VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                gender ENUM('Male','Female','Other') NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS conversations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                role ENUM('user','ai') NOT NULL,
                content TEXT NOT NULL,
                feedback TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS user_progress (
                user_id INT PRIMARY KEY,
                fluency INT DEFAULT 0,
                confidence INT DEFAULT 0,
                total_interactions INT DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS sessions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                theme VARCHAR(100),
                mode VARCHAR(20),
                score INT,
                session_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        ");
    } catch (PDOException $e) {
        // Ignoré (les tables existent peut-être déjà)
    }
}

// ---------- FONCTIONS UTILITAIRES ----------
function callOpenAI($messages) {
    $apiKey = 'sk-votre-clé'; // Remplacez par votre clé OpenAI (optionnel)
    if (strlen($apiKey) < 10) return null;
    $url = 'https://api.openai.com/v1/chat/completions';
    $data = [
        'model' => 'gpt-3.5-turbo',
        'messages' => $messages,
        'temperature' => 0.8,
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
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($httpCode === 200) {
        $result = json_decode($response, true);
        return $result['choices'][0]['message']['content'] ?? null;
    }
    return null;
}

function fallbackReply($message) {
    $fallbacks = [
        "Intéressant ! Pouvez-vous développer ?",
        "Je vois. Que voulez-vous dire exactement ?",
        "C'est une bonne question. Quelle est votre opinion ?",
        "Merci de partager. Comment pourriez-vous reformuler cela ?",
        "Ah, c'est un sujet passionnant. Dites-m'en plus.",
        "Je comprends. Et quel est votre point de vue là-dessus ?"
    ];
    return $fallbacks[array_rand($fallbacks)];
}

// ---------- TRAITEMENT DES REQUÊTES AJAX ----------
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_SERVER['HTTP_X_REQUESTED_WITH'])) {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? '';

    if ($action === 'login' || $action === 'register') {
        header('Content-Type: application/json');
        $pesdeau = trim($input['pesdeau'] ?? '');
        $password = $input['password'] ?? '';
        $gender = $input['gender'] ?? '';

        if (empty($pesdeau) || empty($password)) {
            echo json_encode(['success' => false, 'error' => 'Tous les champs sont requis.']);
            exit;
        }
        if (!$pdo) {
            echo json_encode(['success' => false, 'error' => 'Base de données non disponible.']);
            exit;
        }

        if ($action === 'register') {
            if (empty($gender)) {
                echo json_encode(['success' => false, 'error' => 'Genre requis.']);
                exit;
            }
            $stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
            $stmt->execute([$pesdeau]);
            if ($stmt->fetch()) {
                echo json_encode(['success' => false, 'error' => 'Ce pesdeau existe déjà.']);
                exit;
            }
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("INSERT INTO users (pesdeau, password_hash, gender) VALUES (?, ?, ?)");
            $stmt->execute([$pesdeau, $hash, $gender]);
            $userId = $pdo->lastInsertId();
            $stmt = $pdo->prepare("INSERT INTO user_progress (user_id, fluency, confidence, total_interactions) VALUES (?, 0, 0, 0)");
            $stmt->execute([$userId]);
            echo json_encode(['success' => true, 'pesdeau' => $pesdeau, 'gender' => $gender]);
            exit;
        }

        // Login
        $stmt = $pdo->prepare("SELECT id, password_hash, gender FROM users WHERE pesdeau = ?");
        $stmt->execute([$pesdeau]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$user) {
            echo json_encode(['success' => false, 'error' => 'Pesdeau introuvable.']);
            exit;
        }
        if (!password_verify($password, $user['password_hash'])) {
            echo json_encode(['success' => false, 'error' => 'Mot de passe incorrect.']);
            exit;
        }
        echo json_encode(['success' => true, 'pesdeau' => $pesdeau, 'gender' => $user['gender']]);
        exit;
    }

    if ($action === 'chat') {
        header('Content-Type: application/json');
        $message = trim($input['message'] ?? '');
        $pesdeau = $input['pesdeau'] ?? 'Anonyme';

        if (empty($message)) {
            echo json_encode(['reply' => 'Bonjour ! Que souhaitez-vous pratiquer aujourd\'hui ?']);
            exit;
        }

        // Essayer OpenAI
        $reply = callOpenAI([
            ['role' => 'system', 'content' => "Vous êtes SpeakEase IA, un coach anglais. Répondez en français de manière naturelle et engageante."],
            ['role' => 'user', 'content' => $message]
        ]);
        if (!$reply) $reply = fallbackReply($message);

        // Sauvegarder en base (si disponible)
        if ($pdo) {
            try {
                $stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
                $stmt->execute([$pesdeau]);
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($user) {
                    $userId = $user['id'];
                    $stmt = $pdo->prepare("INSERT INTO conversations (user_id, role, content) VALUES (?, 'user', ?)");
                    $stmt->execute([$userId, $message]);
                    $stmt = $pdo->prepare("INSERT INTO conversations (user_id, role, content) VALUES (?, 'ai', ?)");
                    $stmt->execute([$userId, $reply]);
                    $stmt = $pdo->prepare("UPDATE user_progress SET total_interactions = total_interactions + 1 WHERE user_id = ?");
                    $stmt->execute([$userId]);
                }
            } catch (PDOException $e) {}
        }

        echo json_encode(['reply' => $reply]);
        exit;
    }

    if ($action === 'history') {
        header('Content-Type: application/json');
        $pesdeau = $input['pesdeau'] ?? 'Anonyme';
        $history = [];
        if ($pdo) {
            try {
                $stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
                $stmt->execute([$pesdeau]);
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($user) {
                    $stmt = $pdo->prepare("SELECT role, content, timestamp FROM conversations WHERE user_id = ? ORDER BY timestamp ASC LIMIT 30");
                    $stmt->execute([$user['id']]);
                    $history = $stmt->fetchAll(PDO::FETCH_ASSOC);
                }
            } catch (PDOException $e) {}
        }
        echo json_encode(['history' => $history]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['error' => 'Action inconnue.']);
    exit;
}

// ---------- AFFICHAGE DE L'INTERFACE ----------
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">
    <title>SpeakEase IA – Coach Anglais Futuriste</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        /* ---------- CSS FUTURISTE ---------- */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        }
        body {
            min-height: 100vh;
            background: radial-gradient(circle at 30% 20%, #0a0f1e, #03050b);
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }
        #app {
            width: 100%;
            max-width: 1200px;
            height: 100vh;
            max-height: 850px;
            position: relative;
        }

        /* Glassmorphism */
        .glass-card {
            background: rgba(10, 15, 30, 0.45);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(0, 229, 255, 0.15);
            border-radius: 40px;
            padding: 40px 30px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(0, 229, 255, 0.1);
            width: 100%;
            max-width: 480px;
            margin: 0 auto;
        }

        /* Avatar robot */
        .robot-head {
            width: 100px;
            height: 130px;
            background: radial-gradient(circle at 30% 20%, #2a2a2a, #0a0a0a);
            border-radius: 50% 50% 30% 30%;
            position: relative;
            margin: 0 auto 15px;
            box-shadow: 0 0 30px rgba(0, 229, 255, 0.2), inset 0 -10px 20px rgba(0,0,0,0.6);
            transition: 0.3s;
            animation: float 4s ease-in-out infinite;
        }
        .robot-head-small {
            width: 40px;
            height: 52px;
            margin: 0;
            animation: none;
            flex-shrink: 0;
            box-shadow: 0 0 15px rgba(0, 229, 255, 0.2), inset 0 -5px 10px rgba(0,0,0,0.6);
        }
        .robot-head-small .eye { width: 8px; height: 10px; }
        .robot-head-small .iris { width: 5px; height: 5px; }
        .robot-head-small .mouth { width: 14px; height: 8px; margin-top: 2px; }
        .robot-head-small .smile { border-width: 1px; border-radius: 0 0 10px 10px; box-shadow: 0 0 8px #00E5FF; }
        .robot-head-small.speaking .smile { height: 12px; border-radius: 10px; }
        .robot-head-small .neon-glow { box-shadow: 0 0 15px rgba(0, 229, 255, 0.1); }

        @keyframes float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-8px); }
        }

        .face {
            width: 100%;
            height: 100%;
            border-radius: inherit;
            background: radial-gradient(circle at 50% 30%, #1a1a1a, #000);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            position: relative;
        }
        .face::after {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle at 30% 20%, rgba(255,255,255,0.04), transparent 70%);
            pointer-events: none;
        }
        .eyes {
            display: flex;
            gap: 18px;
            margin-top: -5px;
            z-index: 2;
        }
        .eye {
            width: 20px;
            height: 24px;
            background: #000;
            border-radius: 50%;
            position: relative;
            box-shadow: 0 0 10px rgba(0, 229, 255, 0.5), inset 0 0 10px rgba(0, 229, 255, 0.2);
        }
        .iris {
            width: 12px;
            height: 12px;
            background: #00E5FF;
            border-radius: 50%;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 20px #00E5FF, inset 0 0 5px #fff;
            animation: pulse 2s infinite alternate;
        }
        @keyframes pulse {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.8; }
        }
        .eye::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: #000;
            border-radius: 50%;
            z-index: 5;
            animation: blink 4s infinite;
        }
        @keyframes blink {
            0%, 95% { opacity: 0; }
            97% { opacity: 1; }
            100% { opacity: 0; }
        }
        .mouth {
            width: 32px;
            height: 16px;
            margin-top: 6px;
            z-index: 2;
        }
        .smile {
            width: 100%;
            height: 100%;
            border: 2px solid #00E5FF;
            border-top: none;
            border-radius: 0 0 20px 20px;
            box-shadow: 0 0 15px #00E5FF;
            transition: 0.3s;
        }
        .speaking .smile {
            border-color: #E040FB;
            height: 24px;
            border-radius: 20px;
            box-shadow: 0 0 30px #E040FB;
        }
        .neon-glow {
            position: absolute;
            top: -10px;
            left: -10px;
            right: -10px;
            bottom: -10px;
            border-radius: 50% 50% 30% 30%;
            background: transparent;
            box-shadow: 0 0 30px rgba(0, 229, 255, 0.15);
            pointer-events: none;
            animation: glowPulse 3s infinite alternate;
        }
        @keyframes glowPulse {
            0% { opacity: 0.5; transform: scale(1); }
            100% { opacity: 1; transform: scale(1.02); }
        }

        .status-badge {
            display: inline-block;
            margin-top: 6px;
            background: rgba(0,0,0,0.6);
            backdrop-filter: blur(4px);
            border: 1px solid #00E5FF;
            border-radius: 30px;
            padding: 4px 14px;
            font-size: 10px;
            font-weight: bold;
            color: #00E5FF;
            letter-spacing: 1px;
        }

        /* Formulaire */
        .logo-text {
            font-size: 28px;
            font-weight: 800;
            text-align: center;
            background: linear-gradient(135deg, #E040FB, #00E5FF, #FF6B2B);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 6px;
        }
        .subtitle {
            text-align: center;
            color: rgba(255,255,255,0.5);
            font-size: 14px;
            margin-bottom: 25px;
        }
        .input-group {
            position: relative;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            background: rgba(255,255,255,0.04);
            border: 1px solid rgba(0, 229, 255, 0.2);
            border-radius: 16px;
            transition: 0.3s;
        }
        .input-group:focus-within {
            border-color: #00E5FF;
            box-shadow: 0 0 20px rgba(0, 229, 255, 0.2);
        }
        .input-group i {
            color: rgba(255,255,255,0.4);
            padding: 0 14px;
        }
        .input-group input {
            flex: 1;
            padding: 14px 14px 14px 0;
            background: transparent;
            border: none;
            color: #fff;
            font-size: 16px;
            outline: none;
        }
        .input-group input::placeholder {
            color: rgba(255,255,255,0.3);
        }
        .toggle-btn {
            background: none;
            border: none;
            color: rgba(255,255,255,0.4);
            padding-right: 14px;
            cursor: pointer;
        }
        .toggle-btn:hover {
            color: #00E5FF;
        }
        .gender-options {
            display: flex;
            gap: 20px;
            justify-content: center;
            margin: 15px 0;
            color: rgba(255,255,255,0.7);
        }
        .gender-options label {
            display: flex;
            align-items: center;
            gap: 6px;
            cursor: pointer;
        }
        .gender-options input[type="radio"] {
            accent-color: #00E5FF;
        }
        .error {
            color: #ff6b6b;
            font-size: 13px;
            text-align: center;
            margin-top: -10px;
            margin-bottom: 15px;
            min-height: 20px;
        }
        .btn-primary {
            width: 100%;
            padding: 14px;
            background: linear-gradient(135deg, #E040FB, #00E5FF, #FF6B2B);
            border: none;
            border-radius: 30px;
            color: #fff;
            font-weight: 700;
            font-size: 18px;
            cursor: pointer;
            transition: 0.3s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
        .btn-primary:hover {
            transform: scale(1.02);
            box-shadow: 0 0 30px rgba(0, 229, 255, 0.4);
        }
        .toggle-link {
            text-align: center;
            margin-top: 18px;
            color: rgba(255,255,255,0.5);
            font-size: 14px;
            cursor: pointer;
        }
        .toggle-link span {
            color: #00E5FF;
            text-decoration: underline;
        }
        .toggle-link span:hover {
            color: #E040FB;
        }
        .features-footer {
            display: flex;
            justify-content: space-around;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid rgba(255,255,255,0.06);
            color: rgba(255,255,255,0.5);
            font-size: 12px;
            text-align: center;
        }
        .features-footer i {
            display: block;
            font-size: 20px;
            margin-bottom: 4px;
            color: #00E5FF;
        }

        /* Chat */
        #chat-screen {
            display: none;
            background: rgba(10, 15, 30, 0.45);
            backdrop-filter: blur(20px);
            border-radius: 40px;
            padding: 20px;
            height: 100%;
            flex-direction: column;
            border: 1px solid rgba(0, 229, 255, 0.15);
            box-shadow: 0 20px 60px rgba(0,0,0,0.8);
        }
        .chat-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 15px;
            border-bottom: 1px solid rgba(0, 229, 255, 0.1);
        }
        .user-info {
            display: flex;
            align-items: center;
            gap: 12px;
            color: #fff;
        }
        .user-avatar i {
            font-size: 32px;
            color: #00E5FF;
        }
        .user-name {
            font-weight: 600;
        }
        .logout-btn {
            background: rgba(255,255,255,0.05);
            border: 1px solid rgba(255,255,255,0.1);
            padding: 6px 16px;
            border-radius: 30px;
            color: rgba(255,255,255,0.7);
            cursor: pointer;
            transition: 0.3s;
        }
        .logout-btn:hover {
            background: rgba(255, 107, 43, 0.2);
            border-color: #FF6B2B;
            color: #fff;
        }
        .chat-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            padding-top: 15px;
        }
        .chat-avatar-container {
            display: flex;
            justify-content: center;
            margin-bottom: 15px;
        }
        .chat-avatar-container .robot-head {
            width: 80px;
            height: 100px;
        }

        .messages-container {
            flex: 1;
            overflow-y: auto;
            padding: 10px 0;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }
        .message {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            max-width: 85%;
            animation: fadeIn 0.3s;
        }
        .message.user {
            align-self: flex-end;
            flex-direction: row-reverse;
        }
        .message.ai {
            align-self: flex-start;
        }
        .message .bubble {
            padding: 10px 16px;
            border-radius: 18px;
            color: #fff;
            word-break: break-word;
        }
        .message.user .bubble {
            background: linear-gradient(135deg, rgba(224, 64, 251, 0.3), rgba(0, 229, 255, 0.2));
            border: 1px solid rgba(0, 229, 255, 0.3);
        }
        .message.ai .bubble {
            background: rgba(255,255,255,0.05);
            border: 1px solid rgba(224, 64, 251, 0.3);
            color: #c0d0e0;
        }
        .message .avatar-small {
            flex-shrink: 0;
        }
        .message.user .avatar-small {
            font-size: 32px;
            color: #00E5FF;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .input-area {
            display: flex;
            gap: 10px;
            padding-top: 15px;
            border-top: 1px solid rgba(0, 229, 255, 0.1);
        }
        .input-area input {
            flex: 1;
            padding: 12px 18px;
            background: rgba(255,255,255,0.04);
            border: 1px solid rgba(0, 229, 255, 0.2);
            border-radius: 30px;
            color: #fff;
            font-size: 15px;
            outline: none;
            transition: 0.3s;
        }
        .input-area input:focus {
            border-color: #00E5FF;
            box-shadow: 0 0 15px rgba(0, 229, 255, 0.2);
        }
        .input-area input::placeholder {
            color: rgba(255,255,255,0.3);
        }
        .mic-btn, .send-btn {
            width: 48px;
            height: 48px;
            border-radius: 50%;
            border: none;
            background: rgba(0, 229, 255, 0.15);
            color: #00E5FF;
            font-size: 20px;
            cursor: pointer;
            transition: 0.3s;
        }
        .mic-btn:hover, .send-btn:hover {
            background: #00E5FF;
            color: #0a0f1e;
            transform: scale(1.05);
        }
        .mic-btn.recording {
            background: #E040FB;
            color: #fff;
            animation: pulseMic 1s infinite;
        }
        @keyframes pulseMic {
            0% { box-shadow: 0 0 0 0 rgba(224, 64, 251, 0.7); }
            70% { box-shadow: 0 0 0 15px rgba(224, 64, 251, 0); }
        }
        .db-error {
            background: rgba(255, 80, 80, 0.15);
            border: 1px solid #ff6b6b;
            border-radius: 12px;
            padding: 10px;
            text-align: center;
            color: #ff6b6b;
            font-size: 13px;
            margin-bottom: 15px;
        }
        @media (max-width: 600px) {
            .glass-card { padding: 25px 20px; }
            .robot-head { width: 80px; height: 100px; }
            .chat-avatar-container .robot-head { width: 60px; height: 80px; }
            .message { max-width: 95%; }
            .message .bubble { font-size: 14px; }
        }
    </style>
</head>
<body>
<div id="app">

    <!-- =============== ÉCRAN DE CONNEXION =============== -->
    <div id="login-screen">
        <div class="glass-card">
            <?php if ($dbError): ?>
                <div class="db-error">⚠️ <?= htmlspecialchars($dbError) ?></div>
            <?php endif; ?>
            <div class="robot-head" id="login-avatar">
                <div class="face">
                    <div class="eyes">
                        <div class="eye left-eye"><div class="iris"></div></div>
                        <div class="eye right-eye"><div class="iris"></div></div>
                    </div>
                    <div class="mouth"><div class="smile"></div></div>
                </div>
                <div class="neon-glow"></div>
            </div>
            <div class="status-badge" id="login-status">⚡ EN LIGNE</div>
            <h1 class="logo-text">SpeakEase <span>IA</span></h1>
            <p class="subtitle">Votre coach anglais intelligent</p>

            <form id="login-form">
                <div class="input-group">
                    <i class="fas fa-user"></i>
                    <input type="text" id="login-pesdeau" placeholder="Pesdeau" required>
                </div>
                <div class="input-group">
                    <i class="fas fa-lock"></i>
                    <input type="password" id="login-password" placeholder="Mot de passe" required>
                    <button type="button" class="toggle-btn" id="toggle-password"><i class="fas fa-eye"></i></button>
                </div>
                <div id="gender-group" style="display:none;">
                    <div class="gender-options">
                        <label><input type="radio" name="gender" value="Male"> Homme</label>
                        <label><input type="radio" name="gender" value="Female"> Femme</label>
                        <label><input type="radio" name="gender" value="Other"> Autre</label>
                    </div>
                </div>
                <div id="error-message" class="error"></div>
                <button type="submit" id="submit-btn" class="btn-primary"><i class="fas fa-play"></i> Se connecter</button>
                <div class="toggle-link"><span id="toggle-auth">Nouvel utilisateur ? Inscrivez-vous</span></div>
            </form>

            <div class="features-footer">
                <div><i class="fas fa-comments"></i> Conversation réelle</div>
                <div><i class="fas fa-chart-line"></i> Réponse instantanée</div>
                <div><i class="fas fa-trophy"></i> Suivre les progrès</div>
            </div>
        </div>
    </div>

    <!-- =============== ÉCRAN DE CHAT =============== -->
    <div id="chat-screen">
        <div class="chat-header">
            <div class="user-info">
                <span class="user-avatar"><i class="fas fa-user-circle"></i></span>
                <span class="user-name" id="chat-username">Utilisateur</span>
            </div>
            <button class="logout-btn" id="logout-btn"><i class="fas fa-sign-out-alt"></i> Déconnexion</button>
        </div>
        <div class="chat-main">
            <!-- Avatar principal en haut -->
            <div class="chat-avatar-container">
                <div class="robot-head" id="chat-avatar-head">
                    <div class="face">
                        <div class="eyes">
                            <div class="eye left-eye"><div class="iris"></div></div>
                            <div class="eye right-eye"><div class="iris"></div></div>
                        </div>
                        <div class="mouth"><div class="smile"></div></div>
                    </div>
                    <div class="neon-glow"></div>
                </div>
                <div class="status-badge" id="chat-status">⚡ EN LIGNE</div>
            </div>

            <!-- Messages -->
            <div id="messages-container" class="messages-container"></div>

            <!-- Saisie -->
            <div class="input-area">
                <button id="mic-btn" class="mic-btn"><i class="fas fa-microphone"></i></button>
                <input type="text" id="chat-input" placeholder="Écrivez votre message...">
                <button id="send-btn" class="send-btn"><i class="fas fa-paper-plane"></i></button>
            </div>
        </div>
    </div>

</div>

<script>
// ================================================================
// JAVASCRIPT – SpeakEase IA (avatar, chat, synthèse vocale)
// ================================================================
document.addEventListener('DOMContentLoaded', () => {

    // Références DOM
    const loginScreen = document.getElementById('login-screen');
    const chatScreen = document.getElementById('chat-screen');
    const loginForm = document.getElementById('login-form');
    const loginPesdeau = document.getElementById('login-pesdeau');
    const loginPassword = document.getElementById('login-password');
    const togglePassword = document.getElementById('toggle-password');
    const genderGroup = document.getElementById('gender-group');
    const genderInputs = document.querySelectorAll('input[name="gender"]');
    const submitBtn = document.getElementById('submit-btn');
    const toggleAuth = document.getElementById('toggle-auth');
    const errorMsg = document.getElementById('error-message');
    const chatUsername = document.getElementById('chat-username');
    const messagesContainer = document.getElementById('messages-container');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const micBtn = document.getElementById('mic-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const chatStatus = document.getElementById('chat-status');
    const chatAvatarHead = document.getElementById('chat-avatar-head');

    let isRegistering = false;
    let pesdeau = '';
    let isRecording = false;
    let recognition = null;

    // ---------- Synthèse vocale (avatar parlant) ----------
    function parler(text) {
        if (!text) return;
        if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = 'fr-FR';
        speech.rate = 0.9;
        speech.pitch = 0.9;
        speech.onstart = () => {
            chatAvatarHead.classList.add('speaking');
            chatStatus.textContent = '🔊 PARLE';
        };
        speech.onend = () => {
            chatAvatarHead.classList.remove('speaking');
            chatStatus.textContent = '⚡ EN LIGNE';
        };
        window.speechSynthesis.speak(speech);
    }

    // Message de bienvenue au chargement
    setTimeout(() => {
        parler('Bonjour, je suis SpeakEase IA, votre coach anglais intelligent.');
    }, 1500);

    // ---------- Affichage / masquage du mot de passe ----------
    togglePassword.addEventListener('click', () => {
        const type = loginPassword.type === 'password' ? 'text' : 'password';
        loginPassword.type = type;
        togglePassword.innerHTML = `<i class="fas fa-${type === 'password' ? 'eye' : 'eye-slash'}"></i>`;
    });

    // ---------- Basculer connexion / inscription ----------
    toggleAuth.addEventListener('click', () => {
        isRegistering = !isRegistering;
        genderGroup.style.display = isRegistering ? 'block' : 'none';
        submitBtn.innerHTML = isRegistering ? '<i class="fas fa-user-plus"></i> S\'inscrire' : '<i class="fas fa-play"></i> Se connecter';
        toggleAuth.textContent = isRegistering ? 'Déjà inscrit ? Connectez-vous' : 'Nouvel utilisateur ? Inscrivez-vous';
        errorMsg.textContent = '';
    });

    // ---------- Soumission formulaire (AJAX) ----------
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorMsg.textContent = '';

        const pesdeauVal = loginPesdeau.value.trim();
        const passwordVal = loginPassword.value.trim();
        let genderVal = '';
        if (isRegistering) {
            for (const input of genderInputs) {
                if (input.checked) { genderVal = input.value; break; }
            }
            if (!genderVal) {
                errorMsg.textContent = 'Veuillez choisir un genre.';
                return;
            }
        }

        const action = isRegistering ? 'register' : 'login';
        try {
            const response = await fetch(window.location.href, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, pesdeau: pesdeauVal, password: passwordVal, gender: genderVal })
            });
            const data = await response.json();
            if (data.success) {
                pesdeau = data.pesdeau || pesdeauVal;
                chatUsername.textContent = pesdeau;
                loginScreen.style.display = 'none';
                chatScreen.style.display = 'flex';
                chargerHistorique();
                parler('Bonjour ' + pesdeau + ' ! Je suis prêt à vous aider.');
            } else {
                errorMsg.textContent = data.error || 'Erreur inconnue.';
            }
        } catch (err) {
            errorMsg.textContent = 'Erreur réseau. Vérifiez le serveur.';
            console.error(err);
        }
    });

    // ---------- Déconnexion ----------
    logoutBtn.addEventListener('click', () => {
        pesdeau = '';
        chatScreen.style.display = 'none';
        loginScreen.style.display = 'block';
        messagesContainer.innerHTML = '';
        if (recognition) recognition.abort();
        chatStatus.textContent = '⚡ EN LIGNE';
        chatAvatarHead.classList.remove('speaking');
    });

    // ---------- Envoyer un message ----------
    async function envoyerMessage(message) {
        if (!message.trim()) return;
        ajouterMessage('user', message);
        chatInput.value = '';
        chatStatus.textContent = '💭 RÉFLEXION...';

        try {
            const response = await fetch(window.location.href, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'chat', message, pesdeau })
            });
            const data = await response.json();
            if (data.reply) {
                ajouterMessage('ai', data.reply);
                parler(data.reply);
                chatStatus.textContent = '⚡ EN LIGNE';
            } else {
                ajouterMessage('ai', 'Je n\'ai pas compris, pouvez-vous reformuler ?');
            }
        } catch (err) {
            ajouterMessage('ai', 'Erreur de communication avec le serveur.');
            chatStatus.textContent = '⚠️ ERREUR';
        }
    }

    // ---------- Ajouter un message avec avatar ----------
    function ajouterMessage(role, content) {
        const container = document.createElement('div');
        container.className = `message ${role}`;

        // Avatar
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'avatar-small';
        if (role === 'ai') {
            avatarDiv.innerHTML = `
                <div class="robot-head robot-head-small" id="msg-avatar-${Date.now()}">
                    <div class="face">
                        <div class="eyes">
                            <div class="eye left-eye"><div class="iris"></div></div>
                            <div class="eye right-eye"><div class="iris"></div></div>
                        </div>
                        <div class="mouth"><div class="smile"></div></div>
                    </div>
                    <div class="neon-glow"></div>
                </div>
            `;
        } else {
            avatarDiv.innerHTML = `<i class="fas fa-user-circle"></i>`;
        }

        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.textContent = content;

        if (role === 'ai') {
            container.appendChild(avatarDiv);
            container.appendChild(bubble);
        } else {
            container.appendChild(bubble);
            container.appendChild(avatarDiv);
        }

        messagesContainer.appendChild(container);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // ---------- Charger l'historique ----------
    async function chargerHistorique() {
        try {
            const response = await fetch(window.location.href + '?action=history&pesdeau=' + encodeURIComponent(pesdeau));
            const data = await response.json();
            if (data.history && data.history.length > 0) {
                data.history.forEach(msg => {
                    ajouterMessage(msg.role, msg.content);
                });
            } else {
                ajouterMessage('ai', 'Bonjour ! Je suis SpeakEase IA. De quoi souhaitez-vous parler aujourd\'hui ?');
            }
        } catch (e) {
            ajouterMessage('ai', 'Bonjour ! Je suis SpeakEase IA. De quoi souhaitez-vous parler aujourd\'hui ?');
        }
    }

    // ---------- Événements du chat ----------
    sendBtn.addEventListener('click', () => envoyerMessage(chatInput.value));
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') envoyerMessage(chatInput.value);
    });

    // ---------- Reconnaissance vocale ----------
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = 'fr-FR';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            isRecording = true;
            micBtn.classList.add('recording');
            micBtn.innerHTML = '<i class="fas fa-stop"></i>';
        };
        recognition.onend = () => {
            isRecording = false;
            micBtn.classList.remove('recording');
            micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        };
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            chatInput.value = transcript;
            envoyerMessage(transcript);
        };
        recognition.onerror = (event) => {
            console.warn('Erreur microphone:', event.error);
            micBtn.classList.remove('recording');
            micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            isRecording = false;
            if (event.error === 'not-allowed') {
                alert('Veuillez autoriser l\'accès au microphone.');
            }
        };
    } else {
        micBtn.style.display = 'none';
    }

    micBtn.addEventListener('click', () => {
        if (!recognition) return;
        if (isRecording) {
            recognition.stop();
        } else {
            try { recognition.start(); } catch (e) {}
        }
    });

    // ---------- Gestion des erreurs globales ----------
    window.addEventListener('error', (e) => {
        console.error('Erreur globale:', e.message);
    });

});
</script>
</body>
</html>
