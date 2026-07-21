<?php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    echo json_encode(['error' => 'Invalid input']);
    exit;
}

$message = trim($input['message'] ?? '');
$theme = $input['theme'] ?? 'General Conversation';
$mode = $input['mode'] ?? 'normal';
$pesdeau = $input['user'] ?? 'Anonymous';
$history = $input['history'] ?? [];

if (empty($message)) {
    echo json_encode([
        'reply' => "Hello $pesdeau! What would you like to talk about?",
        'feedback' => "Let's start!",
        'fluency_score' => 10,
        'confidence_score' => 5
    ]);
    exit;
}

// Récupération utilisateur (MySQL) – optionnel, mais on garde
global $pdo;
$userId = null;
$stmt = $pdo->prepare("SELECT id FROM users WHERE pesdeau = ?");
$stmt->execute([$pesdeau]);
$userRow = $stmt->fetch(PDO::FETCH_ASSOC);
if ($userRow) $userId = $userRow['id'];

// ---------- GÉNÉRATION DE LA RÉPONSE ----------
$reply = getAIResponse($message, $pesdeau, $theme, $mode, $history);
$feedback = generateFeedback($message);
$fluencyScore = calculateFluencyScore($message);
$confidenceScore = calculateConfidenceScore($message);

// Sauvegarde en base (si utilisateur existe)
if ($userId) {
    $stmt = $pdo->prepare("INSERT INTO conversations (user_id, role, content, feedback, timestamp) VALUES (?, 'user', ?, '', NOW())");
    $stmt->execute([$userId, $message]);
    $stmt = $pdo->prepare("INSERT INTO conversations (user_id, role, content, feedback, timestamp) VALUES (?, 'ai', ?, ?, NOW())");
    $stmt->execute([$userId, $reply, $feedback]);
    $stmt = $pdo->prepare("UPDATE user_progress SET fluency = LEAST(100, fluency + ?), confidence = LEAST(100, confidence + ?), total_interactions = total_interactions + 1 WHERE user_id = ?");
    $stmt->execute([$fluencyScore/10, $confidenceScore/10, $userId]);
    $stmt = $pdo->prepare("INSERT INTO sessions (user_id, theme, mode, score) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $theme, $mode, ($fluencyScore+$confidenceScore)/2]);
}

echo json_encode([
    'reply' => $reply,
    'feedback' => $feedback,
    'fluency_score' => $fluencyScore,
    'confidence_score' => $confidenceScore,
    'timestamp' => date('c')
]);

// =====================================================
// FONCTIONS
// =====================================================

function getAIResponse($message, $user, $theme, $mode, $history) {
    // 1. Essayer OpenAI
    $systemPrompt = "You are SpeakEase AI, a friendly English coach. Respond in natural English. Keep answers short (2‑4 sentences). Correct gently. If the user says a single word, expand it into a conversation. Topic: $theme. Mode: $mode. User: $user.";
    $messages = [['role' => 'system', 'content' => $systemPrompt]];
    foreach (array_slice($history, -5) as $msg) {
        $messages[] = ['role' => $msg['role'] === 'user' ? 'user' : 'assistant', 'content' => $msg['content']];
    }
    $messages[] = ['role' => 'user', 'content' => $message];
    $reply = callOpenAI($messages, 0.85, 3); // timeout 3s
    if ($reply && !preg_match('/sorry|unavailable|loading|error/i', $reply)) {
        return $reply;
    }

    // 2. Fallback local (intelligent)
    return intelligentFallback($message, $user);
}

function intelligentFallback($message, $user) {
    $msg = strtolower(trim($message));
    
    // Mots isolés → expansion
    if (str_word_count($msg) === 1) {
        $topic = ucfirst($msg);
        return "Interesting! Let's talk about **$topic**. What do you think about it?";
    }
    
    // Salutations
    if (preg_match('/\b(hello|hi|hey|good morning|good afternoon|good evening)\b/', $msg)) {
        $greetings = [
            "Hello $user! Nice to see you. How can I help you today?",
            "Hi $user! Ready to practice English?",
            "Hey $user! What would you like to discuss?"
        ];
        return $greetings[array_rand($greetings)];
    }
    
    // Comment ça va ?
    if (strpos($msg, 'how are you') !== false) {
        return "I'm doing great, $user! Thanks for asking. How about you?";
    }
    
    // Remerciements
    if (strpos($msg, 'thank') !== false) {
        return "You're welcome, $user! 😊 Keep up the good work.";
    }
    
    // Questions (détection de '?', 'what', 'why', etc.)
    if (preg_match('/\?$/', $msg) || preg_match('/^(what|why|how|where|when|who|which)/', $msg)) {
        return "That's a great question, $user! Let me think... What's your own perspective on this? I'd love to hear it first.";
    }
    
    // Réponse par défaut (variée)
    $replies = [
        "That's interesting, $user! Could you tell me more?",
        "I see what you mean. What else comes to mind?",
        "Great point! Why do you think that is?",
        "Thanks for sharing! Your English is improving. Let's continue."
    ];
    return $replies[array_rand($replies)];
}

function generateFeedback($message) {
    if (strlen($message) < 5) return "Try to write longer sentences – it's great practice!";
    if (substr($message, -1) === '?') return "Great question! Asking questions helps you learn.";
    return "Good effort! Keep going.";
}

function calculateFluencyScore($message) {
    $words = str_word_count($message);
    if ($words >= 15) return 90;
    if ($words >= 10) return 75;
    if ($words >= 5) return 60;
    return 40;
}

function calculateConfidenceScore($message) {
    return preg_match('/[.!?]$/', $message) ? 75 : 50;
}
?>
