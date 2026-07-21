<?php
// Script to initialize all data directories
echo "========================================\n";
echo "SpeakEase AI - Data Directory Initializer\n";
echo "========================================\n\n";

// Initialize users directory
echo "Initializing users directory...\n";
$usersDir = __DIR__ . '/users';
if (!file_exists($usersDir)) {
    mkdir($usersDir, 0777, true);
    echo "Created users directory\n";
}

// Create users/.gitkeep
$gitkeepUsers = $usersDir . '/.gitkeep';
if (!file_exists($gitkeepUsers)) {
    file_put_contents($gitkeepUsers, "# User data JSON files\n");
    echo "Created users/.gitkeep\n";
}

// Create example user
$exampleUser = $usersDir . '/example_user.json';
if (!file_exists($exampleUser)) {
    $exampleData = [
        'history' => [
            [
                'role' => 'user',
                'content' => 'Hello, I want to practice English',
                'timestamp' => date('c')
            ],
            [
                'role' => 'ai',
                'content' => 'Hello! Welcome to SpeakEase AI! I\'m here to help you practice English. What would you like to talk about today?',
                'feedback' => '👋 Great greeting! Now continue the conversation!',
                'timestamp' => date('c')
            ]
        ],
        'progress' => [
            'fluency' => 25,
            'confidence' => 30,
            'totalInteractions' => 1
        ],
        'sessions' => [],
        'feedback_history' => [],
        'voice_history' => []
    ];
    file_put_contents($exampleUser, json_encode($exampleData, JSON_PRETTY_PRINT));
    echo "Created users/example_user.json\n";
}

// Initialize audio directory
echo "\nInitializing audio directory...\n";
$audioDir = __DIR__ . '/audio';
if (!file_exists($audioDir)) {
    mkdir($audioDir, 0777, true);
    echo "Created audio directory\n";
}

// Create audio/.gitkeep
$gitkeepAudio = $audioDir . '/.gitkeep';
if (!file_exists($gitkeepAudio)) {
    file_put_contents($gitkeepAudio, "# User audio recordings\n");
    echo "Created audio/.gitkeep\n";
}

// Create audio/README.md
$readmeAudio = $audioDir . '/README.md';
if (!file_exists($readmeAudio)) {
    $readmeContent = "# SpeakEase AI - Audio Recordings\n\nThis directory stores user voice recordings.\n\n## File Format\n- Format: WebM\n- Pattern: `{username}_{date}_{time}_{theme}.webm`\n\n## Example\n`Emmanuel_20260513_143022_shopping.webm`\n\n## Security\nDirect access to audio files is blocked by .htaccess\n";
    file_put_contents($readmeAudio, $readmeContent);
    echo "Created audio/README.md\n";
}

// Create .htaccess for audio directory
$htaccessAudio = $audioDir . '/.htaccess';
if (!file_exists($htaccessAudio)) {
    $htaccessContent = "Order Deny,Allow\nDeny from all\nAllow from 127.0.0.1\nAllow from ::1\n";
    file_put_contents($htaccessAudio, $htaccessContent);
    echo "Created audio/.htaccess for security\n";
}

echo "\n========================================\n";
echo "✅ ALL DIRECTORIES INITIALIZED SUCCESSFULLY!\n";
echo "========================================\n";
echo "\nDirectories created:\n";
echo "  - backend/data/users/\n";
echo "  - backend/data/audio/\n";
echo "\nFiles created:\n";
echo "  - users/.gitkeep\n";
echo "  - users/example_user.json\n";
echo "  - audio/.gitkeep\n";
echo "  - audio/README.md\n";
echo "  - audio/.htaccess\n";
echo "\nYou can now use SpeakEase AI!\n";
?>
