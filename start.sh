#!/bin/bash
echo "🟢 Nettoyage des ports..."
sudo fuser -k 8000/tcp 2>/dev/null
sudo fuser -k 3000/tcp 2>/dev/null

echo "🟢 Démarrage de MySQL..."
sudo /opt/lampp/lampp startmysql

echo "🟢 Lancement du serveur PHP (port 8000)..."
cd /home/nuel/Images/speakease-ai/backend
php -S localhost:8000 &

echo "✅ SpeakEase IA est lancé !"
echo "   ➤ Ouvrez http://localhost:8000 dans votre navigateur."
echo "   ➤ Pour arrêter : appuyez sur Ctrl+C (puis tuez le processus PHP)."
wait
