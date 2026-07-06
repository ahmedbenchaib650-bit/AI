# 🎮 StudyQuest — Étudie plus intelligemment, monte en niveau !

**StudyQuest** est une application web moderne et responsive qui ludifie (gamifie) ton expérience d'apprentissage. Grâce à des outils de révision automatisés, tu peux transformer tes cours en fiches synthétiques, flashcards et quiz, tout en gagnant de l'expérience (XP), en débloquant des badges et en progressant dans le classement.

---

## ✨ Fonctionnalités clés

- **🧪 Le Laboratoire IA (Générateur)** : Colle ton cours ou tes notes de révision pour générer automatiquement :
  - Un **Résumé** structuré et clair (style équilibré, ultra-court ou détaillé).
  - Un **Glossaire** de mots-clés interactifs.
  - Des **Flashcards** interactives (recto/verso) pour mémoriser activement.
  - Un **Quiz d'entraînement** personnalisé.
- **⚔️ L'Arène de Quiz** : Teste tes connaissances contre le chronomètre. Chaque bonne réponse rapide augmente ton score et tes gains d'XP.
- **🏆 Système de Progression & Gamification** :
  - **Niveaux et Titres** : Passe du niveau *Novice Scolaire* au rang de *Légende Académique* à mesure que tu accumules de l'XP.
  - **Série (Streak)** : Révise chaque jour pour maintenir ton multiplicateur de série actif.
  - **Quêtes Quotidiennes** : Relève des défis quotidiens (ex. parcourir 5 flashcards, réaliser 2 quiz) pour gagner des bonus d'XP.
  - **Collection de Badges** : Débloque des exploits uniques comme *Alchimiste Curieux* ou *Éclair de Génie*.
- **📊 Tableau de Bord (Dashboard)** : Visualise en un coup d'œil tes statistiques (XP total, quiz réussis, fiches créées, série de jours actifs).
- **🥇 Panthéon des Élèves (Leaderboard)** : Compare ton score et tes progrès avec d'autres étudiants pour rester motivé.

---

## 🛠️ Technologies utilisées

* **HTML5** : Structure sémantique complète pour une expérience Single Page Application (SPA).
* **CSS3 (Vanilla)** : Design system moderne et immersif (effets de flou *glassmorphism*, animations fluides, thème sombre premium).
* **JavaScript (Vanilla)** : Logique applicative, gestion du routeur SPA, moteur de progression, persistance via `LocalStorage`, et algorithme d'analyse textuelle côté client pour simuler l'IA.

---

## 📁 Structure du projet

Le projet se compose de trois fichiers principaux :
* [index.html](file:///c:/Users/HP/.gemini/antigravity-ide/scratch/studyquest/index.html) : Contient la structure HTML de l'application et des modaux.
* [style.css](file:///c:/Users/HP/.gemini/antigravity-ide/scratch/studyquest/style.css) : Regroupe le design system, la mise en page responsive, et les micro-animations.
* [app.js](file:///c:/Users/HP/.gemini/antigravity-ide/scratch/studyquest/app.js) : Gère le routeur SPA, le moteur de progression, les quêtes, les flashcards et le jeu de quiz.

---

## 🚀 Démarrage rapide

Puisque **StudyQuest** est une application entièrement côté client, aucune configuration de serveur ou de base de données n'est requise.

1. Clone ou télécharge ce dépôt.
2. Ouvre le fichier [index.html](file:///c:/Users/HP/.gemini/antigravity-ide/scratch/studyquest/index.html) directement dans ton navigateur web.
3. *Facultatif (Recommandé pour le développement)* : Lance un serveur local à l'aide de l'extension *Live Server* ou en utilisant la commande :
   ```bash
   npx serve .
   ```

---
Fait avec 💖 pour rendre l'étude plus amusante et productive !
