# THIAP EVENTS – Guide de mise en ligne (pas à pas)

Temps estimé : 45 minutes. Tout est gratuit à cette échelle (60 tickets).

## Étape 1 – Installer Node.js (une fois)
Téléchargez la version « LTS » sur https://nodejs.org et installez-la.
Ouvrez ensuite un terminal (Windows : « Invite de commandes » ; Mac : « Terminal »), tapez `node -v` : un numéro doit s'afficher.

## Étape 2 – Créer la base de données (Supabase)
1. Créez un compte sur https://supabase.com puis cliquez « New project ». Nom : `thiap-events`. Choisissez un mot de passe de base de données (notez-le) et une région proche (ex. Europe).
2. Quand le projet est prêt, ouvrez **SQL Editor** > « New query ».
3. Copiez tout le contenu du fichier `supabase/schema.sql`, collez-le, cliquez **Run**. Message attendu : « Success ».
4. Ouvrez **Project Settings > API** et notez :
   - **Project URL** (ex. `https://abcd.supabase.co`)
   - la clé **service_role** (secrète : ne la partagez jamais, ne la mettez jamais dans une page web).

## Étape 3 – Créer les tickets et les comptes (sur votre ordinateur)
1. Dézippez ce dossier. Dans le terminal, placez-vous dedans : `cd chemin/vers/thiap-verif`.
2. Copiez `.env.example` en `.env` et remplissez `SUPABASE_URL` et `SUPABASE_SERVICE_KEY` (laissez SITE_URL pour plus tard).
3. Tapez `npm install` puis `npm run setup`.
4. Le dossier `output/` contient :
   - `comptes-agents.txt` : mots de passe de admin, agent1, agent2, agent3, agent4.
   - `distribution-mots-de-passe.xlsx` : les 60 tickets + mots de passe + lien WhatsApp.
   ⚠️ Ces mots de passe ne sont stockés que sous forme hachée en base : ces fichiers sont la seule copie lisible. Sauvegardez-les en lieu sûr, supprimez-les après distribution.
   Le script refuse de s'exécuter deux fois (pour ne pas écraser les mots de passe).

## Étape 4 – Mettre le site en ligne (Netlify)
1. Créez un compte sur https://app.netlify.com.
2. Le plus simple avec ce dossier : installez l'outil Netlify (`npm install -g netlify-cli`), puis `netlify login`, `netlify init` (« Create & configure a new project »), puis `netlify deploy --prod`.
   (Alternative : mettre le dossier sur GitHub et choisir « Import from Git » dans Netlify.)
3. Dans Netlify > **Site configuration > Environment variables**, ajoutez 3 variables :
   - `SUPABASE_URL` = votre Project URL
   - `SUPABASE_SERVICE_KEY` = la clé service_role
   - `JWT_SECRET` = une longue phrase aléatoire (40 caractères minimum)
4. Relancez un déploiement : `netlify deploy --prod`.
5. Notez l'adresse du site (ex. `https://thiap-events.netlify.app`). Vous pouvez la personnaliser dans **Domain management** (« Edit site name »). **Choisissez-la définitivement avant d'imprimer les QR Codes.**

## Étape 4b – Générer les 60 QR Codes
Dans `.env`, mettez `SITE_URL=https://votre-adresse.netlify.app` puis `npm run qr`.
Les images sont dans `output/qrcodes/` (QR_01_MOMO-2026-1.png, etc., 1000 × 1000 px).
Chaque QR contient seulement `https://votre-adresse/verify/MOMO-2026-N`, jamais le mot de passe.

## Étape 5 – Premiers tests
1. Ouvrez `/login`, connectez-vous en `admin`, vérifiez le tableau de bord (60 tickets).
2. Scannez un QR avec un téléphone, connectez-vous en `agent1`, entrez le mot de passe du ticket : « TICKET VALIDE ».
3. Rescannez : « DÉJÀ UTILISÉ ». Pour rejouer les tests, utilisez « Nouveau mot de passe » ou testez sur les derniers numéros que vous réserverez aux tests, puis conservez des tickets neufs pour l'événement (un ticket UTILISÉ ne se réactive pas, volontairement).
   Astuce : pour tester sans brûler de vrais tickets, créez 3 tickets de test (MOMO-2026-61 à 63) via SQL Editor : `select create_ticket('MOMO-2026-61','TEST22');`

## Étape 6 – Checklist de test avant le 25 décembre
☐ 60 tickets présents (admin > Tickets)
☐ Chaque QR ouvre le bon ticket
☐ Mot de passe correct → valide
☐ Mauvais mot de passe → invalide (5 erreurs = blocage 15 min)
☐ Ticket déjà utilisé → refusé avec heure et agent
☐ Identifiant inexistant refusé (ex. /verify/MOMO-2026-99)
☐ Deux agents valident le même ticket en même temps : un seul « valide »
☐ 4 agents connectés en même temps
☐ Test sur Android et iPhone
☐ Tableau de bord et historique corrects
☐ Coupure Internet : message orange « vérification impossible »

## Le jour J
- Chaque agent se connecte une fois (session de 7 jours) avec son compte.
- Scan avec l'appareil photo du téléphone, ou page « Scanner » du site.
- Prévoyez des batteries externes et un partage de connexion de secours.
- Si Internet tombe : aucune validation n'est affichée ; contacter l'organisateur.

## Sécurité – rappels
- La clé `service_role` n'existe que dans Netlify et votre `.env` (ne le publiez pas sur GitHub : `.gitignore` l'exclut).
- Changez les mots de passe des comptes depuis Admin > Agents si besoin.
