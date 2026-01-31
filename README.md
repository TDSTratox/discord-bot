# 🤖 Bot Discord FiveM - Complet & Professionnel

Un bot Discord ultra-complet pour serveur FiveM avec gestion de tickets, whitelist, modération, logs, système XP et bien plus !

## 📋 Fonctionnalités

### 🔐 Administration / Staff
- ✅ Gestion des rôles (staff, whitelist, gangs, jobs)
- ✅ Commandes staff (kick / warn / mute / ban / info)
- ✅ Logs automatiques (bans, kicks, connexions, crash serveur)
- ✅ Sync rôles Discord ↔ permissions FiveM
- ✅ Mode staff ON/OFF
- ✅ Système de sanctions avec durées

### 🎮 Liaison FiveM ↔ Discord
- ✅ Affichage du status serveur (ON/OFF, joueurs connectés)
- ✅ Liste des joueurs en ligne en temps réel
- ✅ Notifications reboot / restart / crash
- ✅ Whitelist via Discord (bouton ou commande)
- ✅ Liaison Discord ID ↔ FiveM license
- ✅ Vérification automatique toutes les 30s

### 🧾 RP / Communauté
- ✅ Système de tickets complet (support, report joueur, whitelist)
- ✅ Candidatures (staff, faction, gang)
- ✅ Commandes /rules /help
- ✅ Sondages (votes communautaires)
- ✅ Messages de bienvenue personnalisés
- ✅ Système de vérification

### 🚓 Sécurité / Anti-abus
- ✅ Détection double compte (basique via IP)
- ✅ Anti-spam / anti-flood automatique
- ✅ Logs messages supprimés / modifiés
- ✅ Alertes actions sensibles (ban, wipe, sanctions)
- ✅ Mute automatique en cas de spam

### ⭐ Bonus
- ✅ Liaison avec txAdmin (API)
- ✅ Webhooks FiveM → Discord
- ✅ Logs séparés par salon
- ✅ Système de niveaux / XP Discord
- ✅ Dashboard web (Express.js) - optionnel
- ✅ Transcripts de tickets
- ✅ Système de cooldowns
- ✅ Gestion gangs/factions

## 🚀 Installation

### Prérequis
- Node.js v18+ 
- MySQL 8.0+
- Serveur FiveM
- Bot Discord créé ([Discord Developer Portal](https://discord.com/developers/applications))

### Étapes

1. **Cloner / Télécharger le projet**
```bash
cd fivem-discord-bot
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configuration**
```bash
cp .env.example .env
```

Éditez le fichier `.env` et remplissez toutes les variables :

```env
# Discord
DISCORD_TOKEN=votre_token_bot
DISCORD_CLIENT_ID=votre_client_id
GUILD_ID=votre_server_id

# Base de données
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=votre_mdp
DB_NAME=fivem_bot

# FiveM
FIVEM_SERVER_IP=127.0.0.1
FIVEM_SERVER_PORT=30120

# txAdmin (optionnel)
TXADMIN_URL=http://localhost:40120
TXADMIN_API_KEY=votre_cle_api

# Rôles & Salons (IDs Discord)
ROLE_ADMIN=...
ROLE_STAFF=...
ROLE_MODERATOR=...
ROLE_WHITELIST=...
ROLE_VERIFIED=...

CHANNEL_TICKETS=...
CHANNEL_LOGS=...
CHANNEL_STATUS=...
# ... etc
```

4. **Créer la base de données**
```sql
CREATE DATABASE fivem_bot CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Les tables seront créées automatiquement au démarrage du bot.

5. **Déployer les commandes slash**
```bash
npm run deploy
```

6. **Démarrer le bot**
```bash
npm start
```

En développement :
```bash
npm run dev
```

## 📝 Configuration des Salons

### Créer les catégories
1. Créez une catégorie "📋 TICKETS"
2. Créez une catégorie "📊 LOGS"

### Créer les salons
- `#📝-tickets` - Pour créer des tickets
- `#📊-logs` - Pour les logs généraux
- `#🎮-status-serveur` - Pour le status FiveM
- `#📖-règlement` - Pour les règles
- `#📝-candidatures` - Pour les candidatures staff
- `#📢-annonces` - Pour les annonces RP
- `#📊-sondages` - Pour les votes

### Créer les rôles
- `@Admin`
- `@Staff`
- `@Moderator`
- `@Whitelist`
- `@Verified`
- `@Muted` (sera créé automatiquement)

**Important:** Copiez les IDs de tous ces éléments dans le `.env`

## 🎯 Commandes Disponibles

### 👮 Modération
- `/kick <user> [raison]` - Expulser un membre
- `/ban <user> [raison] [durée]` - Bannir un membre
- `/unban <user_id>` - Débannir un membre
- `/mute <user> <durée> [raison]` - Mute un membre
- `/unmute <user>` - Unmute un membre
- `/warn <user> <raison>` - Avertir un membre
- `/warnings <user>` - Voir les avertissements
- `/clear <nombre>` - Supprimer des messages
- `/userinfo <user>` - Infos sur un utilisateur

### 🎮 FiveM
- `/status` - Status du serveur FiveM
- `/players` - Liste des joueurs connectés
- `/restart [temps]` - Redémarrer le serveur (staff)
- `/whitelist <user>` - Whitelist un joueur (staff)
- `/removewhitelist <user>` - Retirer la whitelist (staff)
- `/link <user> <license>` - Lier Discord ↔ FiveM (staff)

### 🎫 Tickets & Support
- `/ticket [catégorie]` - Créer un ticket
- `/close` - Fermer le ticket actuel
- `/claim` - Prendre en charge un ticket

### 📊 Utilitaires
- `/help` - Liste des commandes
- `/rules` - Afficher le règlement
- `/serverinfo` - Infos sur le serveur Discord
- `/rank [user]` - Voir le niveau XP
- `/leaderboard` - Top XP du serveur
- `/poll <question> <choix1> <choix2> ...` - Créer un sondage

### 👔 Staff
- `/staffmode` - Activer/désactiver le mode staff
- `/announce <message>` - Faire une annonce
- `/logs [type] [user]` - Consulter les logs
- `/sanctions <user>` - Historique des sanctions

### 🏆 Gangs/Factions
- `/gang create <nom>` - Créer un gang (admin)
- `/gang invite <user>` - Inviter dans le gang
- `/gang remove <user>` - Retirer d'un gang
- `/gang info` - Infos sur le gang
- `/gang list` - Liste des gangs

## 🌐 Dashboard Web (Optionnel)

Le bot inclut un dashboard web basique accessible via Express.js.

Pour l'activer, définissez `WEB_PORT` dans le `.env` :

```env
WEB_PORT=3000
WEB_SECRET=un_secret_aleatoire
WEB_DOMAIN=http://localhost:3000
```

Le dashboard sera accessible sur `http://localhost:3000`

**Fonctionnalités du dashboard:**
- Vue d'ensemble des stats
- Liste des tickets
- Gestion des whitelist
- Logs en temps réel
- Gestion des sanctions

## 🔗 Webhooks

Le bot supporte les webhooks Discord pour envoyer les logs dans différents salons :

```env
WEBHOOK_LOGS_ADMIN=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_JOINS=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_ACTIONS=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_MODERATION=https://discord.com/api/webhooks/...
WEBHOOK_LOGS_SERVER=https://discord.com/api/webhooks/...
```

Pour créer un webhook :
1. Paramètres du salon → Intégrations → Webhooks
2. Créer un webhook
3. Copier l'URL

## 🎮 Intégration FiveM

### Configuration FiveM

Dans votre `server.cfg` :

```cfg
# Activer les endpoints requis
set sv_enableHttpServer true
set sv_hostname "Votre Serveur RP"
set sv_maxclients 32
```

### Récupérer la License FiveM

Dans votre ressource FiveM, ajoutez :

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

### Webhook FiveM → Discord

Vous pouvez envoyer des événements FiveM au bot Discord via webhooks.

Exemple (Lua) :
```lua
PerformHttpRequest(WEBHOOK_URL, function(err, text, headers) end, 'POST', json.encode({
    content = "Un joueur vient de se connecter",
    embeds = {{
        title = "Connexion Joueur",
        description = GetPlayerName(source),
        color = 3066993
    }}
}), { ['Content-Type'] = 'application/json' })
```

## 📊 Base de Données

### Structure

Le bot crée automatiquement 11 tables :

1. **users** - Utilisateurs Discord/FiveM
2. **tickets** - Système de tickets
3. **sanctions** - Historique des sanctions
4. **logs** - Logs de toutes les actions
5. **applications** - Candidatures staff/faction
6. **xp_system** - Système de niveaux
7. **gangs** - Gangs/factions
8. **gang_members** - Membres des gangs
9. **whitelist_requests** - Demandes de whitelist
10. **server_stats** - Statistiques serveur FiveM
11. **deleted_messages** - Messages supprimés

### Backup

Pour faire un backup de la base de données :

```bash
mysqldump -u root -p fivem_bot > backup.sql
```

Pour restaurer :

```bash
mysql -u root -p fivem_bot < backup.sql
```

## 🐛 Dépannage

### Le bot ne se connecte pas

1. Vérifiez que le token est correct
2. Vérifiez que tous les intents sont activés dans le Developer Portal
3. Vérifiez la connexion à la base de données

### Les commandes ne fonctionnent pas

1. Exécutez `npm run deploy` pour déployer les commandes
2. Attendez quelques minutes (propagation Discord)
3. Vérifiez les permissions du bot

### Le serveur FiveM n'est pas détecté

1. Vérifiez que l'IP et le port sont corrects
2. Vérifiez que le serveur FiveM est démarré
3. Vérifiez que les endpoints HTTP sont activés

### Erreurs de base de données

1. Vérifiez les identifiants MySQL
2. Vérifiez que la base de données existe
3. Vérifiez que l'utilisateur MySQL a les permissions

## 📄 Licence

Ce projet est sous licence MIT. Vous êtes libre de l'utiliser, le modifier et le distribuer.

## 🤝 Support

Pour toute question ou problème :
1. Vérifiez la documentation
2. Consultez les logs du bot
3. Vérifiez les issues GitHub

## 📝 Crédits

Développé par [Votre Nom]
- Discord.js v14
- MySQL2
- Express.js
- Node-cron

## 🔄 Mises à jour

Le bot est régulièrement mis à jour. Pour mettre à jour :

```bash
git pull
npm install
npm run deploy
```

---

## ⚙️ Configuration Avancée

### Système XP

Personnalisez le système XP dans `.env` :

```env
XP_ENABLED=true
XP_PER_MESSAGE=10      # XP par message
XP_COOLDOWN=60         # Secondes entre chaque gain
```

### Anti-Spam

Configurez l'anti-spam :

```env
ANTI_SPAM_MESSAGES=5   # Nombre de messages
ANTI_SPAM_TIME=10      # Dans X secondes
MAX_ACCOUNTS_PER_IP=2  # Multi-comptes max
```

### Sécurité

```env
ENCRYPTION_KEY=votre_cle_32_caracteres
```

Générez une clé sécurisée :
```bash
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

---

**Bon jeu ! 🎮**
