#!/bin/bash
# ================================================================
# SPEAKEASE IA – LANCEUR COMPLET (BACKEND + FRONTEND)
# ================================================================

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}   SPEAKEASE IA – DÉMARRAGE 2026   ${NC}"
echo -e "${CYAN}========================================${NC}"

# ---------- 1. Nettoyage des ports ----------
echo -e "${YELLOW}🟢 Nettoyage des ports...${NC}"
sudo fuser -k 8000/tcp 2>/dev/null
sudo fuser -k 3000/tcp 2>/dev/null
sleep 1

# ---------- 2. Démarrage MySQL ----------
echo -e "${YELLOW}🟢 Démarrage de MySQL...${NC}"
sudo /opt/lampp/lampp startmysql
if [ $? -eq 0 ]; then
    echo -e "${GREEN}   ✅ MySQL démarré.${NC}"
else
    echo -e "${RED}   ❌ Échec de MySQL. Assurez-vous que XAMPP est installé.${NC}"
    exit 1
fi

# ---------- 3. Lancement du backend PHP ----------
echo -e "${YELLOW}🟢 Lancement du backend PHP (port 8000)...${NC}"
cd /home/nuel/Images/speakease-ai/backend || { echo -e "${RED}❌ Dossier backend introuvable.${NC}"; exit 1; }
php -S localhost:8000 &
BACKEND_PID=$!
echo -e "${GREEN}   ✅ Backend PHP démarré (PID: $BACKEND_PID)${NC}"

# ---------- 4. Lancement du frontend Next.js ----------
echo -e "${YELLOW}🟢 Lancement du frontend React (port 3000)...${NC}"
cd /home/nuel/Images/speakease-ai/frontend || { echo -e "${RED}❌ Dossier frontend introuvable.${NC}"; exit 1; }

# Installer les dépendances si nécessaire
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}   → Installation des dépendances (npm install)...${NC}"
    npm install
fi

npm start &
FRONTEND_PID=$!
echo -e "${GREEN}   ✅ Frontend démarré (PID: $FRONTEND_PID)${NC}"

# ---------- 5. Ouverture du navigateur ----------
sleep 5
echo -e "${YELLOW}🟢 Ouverture du navigateur...${NC}"
xdg-open http://localhost:3000 2>/dev/null || sensible-browser http://localhost:3000 2>/dev/null || echo -e "${YELLOW}   → Ouvrez manuellement http://localhost:3000${NC}"

# ---------- 6. Informations ----------
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✅ SPEAKEASE IA EST LANCÉ !${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "   ➤ Frontend : ${CYAN}http://localhost:3000${NC}"
echo -e "   ➤ Backend  : ${CYAN}http://localhost:8000${NC}"
echo -e "   ➤ PID PHP   : $BACKEND_PID"
echo -e "   ➤ PID React : $FRONTEND_PID"
echo -e ""
echo -e "${YELLOW}🔴 Pour arrêter : appuyez sur Ctrl+C${NC}"
echo -e "${YELLOW}   (les processus seront automatiquement tués)${NC}"

# ---------- 7. Attente et nettoyage ----------
cleanup() {
    echo -e "\n${YELLOW}🟡 Arrêt des services...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}✅ Services arrêtés.${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM
wait
