# 🤖 BOT DISCORD FIVEM - GUIDE COMPLET D'INSTALLATION

## 📦 Contenu du Package

Vous avez téléchargé **fivem-discord-bot.tar.gz** qui contient :

### Structure du projet
```
fivem-discord-bot/
├── src/
│   ├── commands/          # Toutes les commandes slash
│   │   ├── admin/         # Commandes administrateur
│   │   ├── moderation/    # kick, ban, mute, warn...
│   │   ├── fivem/         # status, players, whitelist...
│   │   ├── staff/         # Commandes staff
│   │   └── utility/       # help, rank, leaderboard...
│   ├── events/            # Events Discord (ready, messageCreate...)
│   ├── handlers/          # Gestionnaires (Tickets, Whitelist...)
│   ├── utils/             # XPSystem, AntiSpam
│   ├── database/          # Database.js
│   ├── fivem/             # FiveMConnector.js
│   ├── web/               # WebServer.js (dashboard)
│   ├── index.js           # Point d'entrée principal
│   ├── deploy-commands.js # Script de déploiement
│   └── setup.js           # Script d'initialisation
├── package.json           # Dépendances npm
├── .env.example           # Template de configuration
├── .gitignore
└── README.md              # Documentation complète
```

## 🚀 INSTALLATION RAPIDE

### 1. Extraire l'archive

**Linux/Mac:**
```bash
tar -xzf fivem-discord-bot.tar.gz
cd fivem-discord-bot
```

**Windows:**
- Utilisez 7-Zip ou WinRAR pour extraire le fichier
- Ouvrez le dossier `fivem-discord-bot`

### 2. Installer Node.js

**Téléchargez Node.js v18 ou supérieur:**
- Site officiel: https://nodejs.org/
- Vérifiez l'installation: `node --version`

### 3. Installer les dépendances

```bash
npm install
```

Cette commande installera automatiquement :
- discord.js v14
- mysql2
- express
- axios
- node-cron
- dotenv
- chalk
- canvas
- ws
- moment

### 4. Configurer MySQL

**Créer la base de données:**

```bash
# Connectez-vous à MySQL
mysql -u root -p

# Créez la base de données
CREATE DATABASE fivem_bot CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# (Optionnel) Créer un utilisateur dédié
CREATE USER 'fivembot'@'localhost' IDENTIFIED BY 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON fivem_bot.* TO 'fivembot'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

**Note:** Les tables seront créées automatiquement au premier démarrage du bot.

### 5. Créer le Bot Discord

1. Allez sur https://discord.com/developers/applications
2. Cliquez sur "New Application"
3. Donnez un nom à votre bot
4. Allez dans "Bot" → "Add Bot"
5. Copiez le TOKEN (vous en aurez besoin)
6. Activez ces Intents (très important):
   - ✅ PRESENCE INTENT
   - ✅ SERVER MEMBERS INTENT
   - ✅ MESSAGE CONTENT INTENT
7. Allez dans "OAuth2" → "URL Generator"
8. Sélectionnez les scopes:
   - ✅ bot
   - ✅ applications.commands
9. Sélectionnez ces permissions:
   - ✅ Administrator (ou configurez manuellement)
10. Copiez l'URL et invitez le bot sur votre serveur

### 6. Configuration du fichier .env

```bash
cp .env.example .env
nano .env  # ou utilisez notepad sous Windows
```

**Remplissez TOUS les champs:**

```env
# ===== Discord =====
DISCORD_TOKEN=VoTrE_ToKeN_iCi
DISCORD_CLIENT_ID=123456789012345678
GUILD_ID=987654321098765432

# ===== Base de données =====
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=fivem_bot

# ===== FiveM Server =====
FIVEM_SERVER_IP=127.0.0.1
FIVEM_SERVER_PORT=30120
FIVEM_SERVER_NAME=Mon Serveur RP

# ===== Rôles (IDs Discord) =====
ROLE_ADMIN=ID_ROLE_ADMIN
ROLE_STAFF=ID_ROLE_STAFF
ROLE_MODERATOR=ID_ROLE_MODERATOR
ROLE_WHITELIST=ID_ROLE_WHITELIST
ROLE_VERIFIED=ID_ROLE_VERIFIED

# ===== Salons (IDs Discord) =====
CHANNEL_TICKETS=ID_SALON_TICKETS
CHANNEL_LOGS=ID_SALON_LOGS
CHANNEL_STATUS=ID_SALON_STATUS
CHANNEL_REGLES=ID_SALON_REGLES
CHANNEL_CANDIDATURES=ID_SALON_CANDIDATURES
CHANNEL_ANNONCES=ID_SALON_ANNONCES
CHANNEL_SONDAGES=ID_SALON_SONDAGES

# ===== Catégories (IDs Discord) =====
CATEGORY_TICKETS=ID_CATEGORIE_TICKETS
CATEGORY_LOGS=ID_CATEGORIE_LOGS

# ===== Configuration =====
PREFIX=!
LANGUAGE=fr
TIMEZONE=Europe/Paris

# ===== Système XP =====
XP_ENABLED=true
XP_PER_MESSAGE=10
XP_COOLDOWN=60

# ===== Anti-Spam =====
ANTI_SPAM_MESSAGES=5
ANTI_SPAM_TIME=10
MAX_ACCOUNTS_PER_IP=2

# ===== Web Dashboard (optionnel) =====
WEB_PORT=3000
WEB_SECRET=changez_ce_secret_aleatoire
WEB_DOMAIN=http://localhost:3000

# ===== txAdmin (optionnel) =====
TXADMIN_URL=http://localhost:40120
TXADMIN_API_KEY=votre_cle_api_txadmin

# ===== Webhooks Discord (optionnel) =====
WEBHOOK_LOGS_ADMIN=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_JOINS=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_MODERATION=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_SERVER=https://discord.com/api/webhooks/...
```

### 7. Obtenir les IDs Discord

**Mode Développeur Discord:**
1. Discord → Paramètres → Apparence
2. Activez "Mode Développeur"
3. Faites un clic droit sur n'importe quel élément → "Copier l'identifiant"

**Pour copier les IDs:**
- **Rôles:** Serveur → Paramètres → Rôles → Clic droit sur le rôle
- **Salons:** Clic droit sur le salon
- **Catégories:** Clic droit sur la catégorie

### 8. Créer la structure Discord

**Créez ces salons:**
```
📋 TICKETS (Catégorie)
├── 📝-créer-ticket

📊 LOGS (Catégorie)  
├── 📊-logs-admin
├── 📥-logs-joins
└── 🛡️-logs-moderation

🎮 SERVEUR
├── 📢-annonces
├── 📖-règlement
├── 🎮-status-serveur
└── 📝-candidatures

💬 GÉNÉRAL
└── (vos salons habituels)
```

**Créez ces rôles:**
- 🔴 @Admin
- 🟠 @Staff
- 🟡 @Moderator
- 🟢 @Whitelist
- 🔵 @Verified

### 9. Déployer les commandes

```bash
npm run deploy
```

Attendez le message "✅ X commandes déployées avec succès !"

### 10. Démarrer le bot

```bash
npm start
```

Vous devriez voir :
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  🤖 FiveM Discord Bot v2.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Connexion à la base de données...
✓ Base de données connectée

⚡ Chargement des commandes...
✓ 25 commandes chargées

📡 Chargement des events...
✓ Events chargés

🔐 Connexion à Discord...
✓ Bot connecté en tant que VotreBot#1234
```

### 11. Initialiser les panneaux (IMPORTANT)

Le bot est maintenant en ligne, mais vous devez créer les panneaux interactifs.

**Dans Discord, tapez:**
```
/setup
```

Cela créera automatiquement:
- ✅ Le panneau de création de tickets
- ✅ Le panneau de demande de whitelist
- ✅ Le panneau de vérification

**Ou exécutez manuellement:**
```bash
# Ouvrez Node.js dans le dossier du bot
node

# Puis tapez:
const { setupAll } = await import('./src/setup.js');
// Attendez que le bot soit prêt, puis:
// setupAll(client);
```

## 🎯 UTILISATION

### Commandes Disponibles

**Modération:**
- `/kick @user [raison]` - Expulser un membre
- `/ban @user [raison] [durée]` - Bannir (temporaire ou permanent)
- `/mute @user <durée> [raison]` - Mute un membre
- `/unmute @user` - Unmute
- `/warn @user <raison>` - Avertir
- `/clear <nombre>` - Supprimer des messages

**FiveM:**
- `/status` - Status du serveur
- `/players` - Liste des joueurs
- `/whitelist @user` - Whitelist un joueur
- `/link @user <license>` - Lier Discord ↔ FiveM

**Utilitaires:**
- `/help` - Aide
- `/userinfo [@user]` - Infos utilisateur
- `/rank [@user]` - Niveau XP
- `/leaderboard` - Top XP

**Tickets:**
- Utilisez les boutons/menus dans le salon tickets

## 🔧 DÉPANNAGE

### Le bot ne démarre pas

**Erreur: "Cannot find module"**
```bash
rm -rf node_modules
npm install
```

**Erreur: "Invalid token"**
- Vérifiez votre token Discord dans `.env`
- Générez un nouveau token si nécessaire

**Erreur: "Cannot connect to MySQL"**
```bash
# Vérifiez que MySQL est démarré
sudo service mysql status
# Ou sous Windows:
net start MySQL80

# Testez la connexion
mysql -u root -p -h localhost
```

### Les commandes ne s'affichent pas

1. Attendez 5-10 minutes (propagation Discord)
2. Relancez `/deploy-commands`
3. Kick et re-invitez le bot
4. Vérifiez les permissions du bot

### Le serveur FiveM n'est pas détecté

1. Vérifiez l'IP et le port dans `.env`
2. Dans votre `server.cfg` FiveM, ajoutez:
   ```cfg
   set sv_enableHttpServer true
   ```
3. Redémarrez le serveur FiveM

### Les tickets ne se créent pas

1. Vérifiez que `CATEGORY_TICKETS` est défini
2. Vérifiez les permissions du bot:
   - Gérer les salons
   - Voir les salons
   - Envoyer des messages
3. Relancez le script setup

## 🌐 DASHBOARD WEB (Optionnel)

Le bot inclut un dashboard web basic.

**Pour l'activer:**
1. Définissez `WEB_PORT=3000` dans `.env`
2. Redémarrez le bot
3. Accédez à `http://localhost:3000`

**Endpoints disponibles:**
- `/` - Status
- `/api/stats` - Statistiques
- `/api/tickets` - Liste des tickets
- `/api/logs` - Logs récents

## 🔗 WEBHOOKS DISCORD

**Pour créer un webhook:**
1. Paramètres du salon
2. Intégrations → Webhooks
3. Créer un webhook
4. Copier l'URL dans `.env`

Les webhooks permettent d'envoyer des logs détaillés dans différents salons.

## 📊 BASE DE DONNÉES

Le bot crée automatiquement 11 tables:
1. **users** - Utilisateurs Discord/FiveM
2. **tickets** - Tickets support
3. **sanctions** - Historique sanctions
4. **logs** - Tous les logs
5. **applications** - Candidatures
6. **xp_system** - Niveaux XP
7. **gangs** - Gangs/factions
8. **gang_members** - Membres gangs
9. **whitelist_requests** - Demandes whitelist
10. **server_stats** - Stats FiveM
11. **deleted_messages** - Messages supprimés

**Backup de la DB:**
```bash
mysqldump -u root -p fivem_bot > backup.sql
```

**Restaurer:**
```bash
mysql -u root -p fivem_bot < backup.sql
```

## 🎮 INTÉGRATION FIVEM

### Configuration FiveM

**Dans votre `server.cfg`:**
```cfg
set sv_enableHttpServer true
set sv_hostname "Votre Serveur RP"
set sv_maxclients 32
```

### Récupérer la License

**Créez une ressource FiveM:** `discord_sync`

**server.lua:**
```lua
RegisterServerEvent('discord:sendLicense')
AddEventHandler('discord:sendLicense', function()
    local src = source
    local license = nil
    
    for k,v in ipairs(GetPlayerIdentifiers(src)) do
        if string.sub(v, 1, string.len("license:")) == "license:" then
            license = v
        end
    end
    
    TriggerClientEvent('discord:receiveLicense', src, license)
end)
```

### Webhooks FiveM → Discord

**Envoyer des événements au bot:**
```lua
local webhook = "VOTRE_WEBHOOK_URL"

function SendToDiscord(title, message, color)
    PerformHttpRequest(webhook, function(err, text, headers) end, 'POST', 
        json.encode({
            embeds = {{
                title = title,
                description = message,
                color = color,
                footer = {text = "FiveM Server"}
            }}
        }), 
        {['Content-Type'] = 'application/json'}
    )
end

-- Exemple: joueur connecté
AddEventHandler('playerConnecting', function(name, setKickReason, deferrals)
    SendToDiscord("Joueur Connecté", name .. " rejoint le serveur", 3066993)
end)
```

## 🔄 MISES À JOUR

Pour mettre à jour le bot:
```bash
# Sauvegardez votre .env
cp .env .env.backup

# Mettez à jour
git pull  # Si vous utilisez git
npm install

# Redéployez les commandes
npm run deploy

# Redémarrez
npm start
```

## 📝 SUPPORT

**En cas de problème:**
1. Consultez les logs: `console` du bot
2. Vérifiez la configuration: `.env`
3. Testez la connexion MySQL
4. Vérifiez les permissions Discord
5. Consultez README.md pour plus d'infos

## ⚖️ LICENCE

Ce projet est sous licence MIT.
Vous pouvez l'utiliser, le modifier et le distribuer librement.

## 📫 CRÉDITS

Bot développé avec:
- Discord.js v14
- Node.js v18+
- MySQL 8
- Express.js

---

**Bon développement et bon jeu ! 🎮**

Pour toute question, vérifiez la documentation complète dans README.md
