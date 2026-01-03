# Application VoIP Web

##  Description
Application de messagerie instantanée et d'appels vocaux en temps réel utilisant WebRTC et Socket.IO.

##  Technologies
- **Backend** : Node.js, Express, Socket.IO
- **Base de données** : MySQL
- **Authentification** : JWT, bcrypt
- **Temps réel** : Socket.IO, WebRTC
- **Frontend** : HTML, CSS, JavaScript

##  Installation

### Prérequis
- Node.js 
- MySQL 

### Configuration

### 1. Cloner le projet
```bash
git clone https://github.com/miaiina/Voip_web_group
cd Voip_web_group
```

### 2. Installer les dépendances
```bash
npm install 
```

### 3. Créer la base de données
```bash
mysql -u root -p < database.sql
```

### 4. créer et configurer un fichier `.env`
```env
PORT=3000
DB_HOST=localhost
DB_USER=voip_user
DB_PASSWD=passwd_au_choix
DB_NAME=voip_app
JWT_SECRET=ton_secret_genere (generé par la commande sur le terminal: $ openssl rand -hex 32 )
```

### 5. Lancer le serveur
```bash
npm run dev
```
### 6. taper:
http://localhost:3000/login.html

#### - Inscris toi

### 7. Test sur dans le navigateur
utilise 2 navigateur différent (ex: chrome et firefox)
utilisateur dans chrome (ex: Pablo)
utilisateur dans firefox (ex: Emi)
voir même 3 navigateur différent ou plusieurs 
utilisateur dans chrome (ex: Gabrielle)

#### teste le messsage de groupe et appel et message privé.

De vita ny chocolat!

##  Équipe
#### PABLO Y IARIVO 
      *** Responsable de l'appel vocaux ***
#### RABESON FENITRA EMILIAH
      *** Responsable de l'inscription et l'authentification ***
#### RAZAFIMAHARO TIAVINA HERIMIAINA GABRIELLE
      *** Responsable de la messagerie instatanée ***


## Fonctionnalités
-  Inscription/Connexion
-  Authentification JWT
-  Messagerie temps réel
-  Appels vocaux WebRTC
