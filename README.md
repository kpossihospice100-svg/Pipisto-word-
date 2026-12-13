# PIPISTO WORLD — Pack Complet (Interface + Serveur + Base de Données)

## Contenu du dossier
- `server.js` : Serveur API Node.js + Express + création automatique de la base SQLite (`pipisto_world.db`).
- `package.json` : Liste des dépendances nécessaires.
- `public/index.html` : Interface web complète connectée au serveur (Inscription 4 étapes, Discussions, Vocaux, Pièces jointes, Actus du pays, Communautés, Menu complet, File hors-ligne et compteur de Ko).

## Comment démarrer sur votre ordinateur ou serveur
1. Décompressez le fichier `pipisto_world_complet.zip`.
2. Ouvrez un terminal dans le dossier `pipisto_world_package`.
3. Installez les dépendances :
   ```bash
   npm install
   ```
4. Lancez le serveur :
   ```bash
   npm start
   ```
5. Ouvrez votre navigateur sur : `http://localhost:3000`

## Partage avec vos amis
- **Sur le même Wi-Fi / point d'accès local (0 Mo Internet) :** Vos amis ouvrent `http://VOTRE_IP_LOCALE:3000` depuis leur téléphone connecté à votre point d'accès.
- **À distance via Internet :** Hébergez ce dossier sur un serveur Node.js (VPS, Render, Railway, etc.) pour obtenir un lien `https://...` partagé entre tous vos amis.
