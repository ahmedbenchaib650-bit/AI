/**
 * StudyQuest - Core Application Logic
 * Implements SPA Router, Gamification Engine, Client-side NLP Analyzer,
 * Quiz Game Loops, LocalStorage persistence, and UI micro-animations.
 */

// --- Constants & Configs ---
const VIEW_CONFIGS = {
    dashboard: {
        title: "Mon Hub de Révision",
        subtitle: "Gère ton profil, relève des défis et observe tes progrès."
    },
    creator: {
        title: "Le Laboratoire IA",
        subtitle: "Colle ton cours et laisse l'IA synthétiser tes outils de révision."
    },
    quiz: {
        title: "L'Arène de Quiz",
        subtitle: "Teste tes connaissances en temps limité et gagne des récompenses d'XP."
    },
    leaderboard: {
        title: "Le Panthéon des Élèves",
        subtitle: "Observe ton classement et mesure-toi aux meilleurs étudiants."
    }
};

const LEVEL_TITLES = {
    1: "Novice Scolaire",
    2: "Scribe Curieux",
    3: "Disciple du Savoir",
    4: "Érudit Discipliné",
    5: "Explorateur de l'Esprit",
    6: "Maître de Synthèse",
    7: "Quantum Scholar",
    8: "Légende Académique"
};

const BADGES_DATABASE = [
    {
        id: "first_guide",
        name: "Alchimiste Curieux",
        desc: "Génère ta première fiche de révision avec l'IA.",
        icon: "🧪"
    },
    {
        id: "first_quiz",
        name: "Combattant de l'Arène",
        desc: "Termine un quiz d'entraînement dans l'Arène.",
        icon: "⚔️"
    },
    {
        id: "perfect_quiz",
        name: "Savoir Absolu",
        desc: "Obtiens un score parfait de 5/5 dans un quiz.",
        icon: "👑"
    },
    {
        id: "streak_5",
        name: "Régularité Sacrée",
        desc: "Révise avec une série active de 5 jours ou plus.",
        icon: "🔥"
    },
    {
        id: "level_5",
        name: "Savant Suprême",
        desc: "Atteins le niveau 5 sur ton compte StudyQuest.",
        icon: "🧙‍♂️"
    },
    {
        id: "speed_demon",
        name: "Éclair de Génie",
        desc: "Réponds correctement à une question en moins de 3 secondes.",
        icon: "⚡"
    }
];

// --- Application State ---
let state = {
    // Player Stats
    username: "Étudiant",
    level: 1,
    xp: 0,
    xpNeeded: 100,
    totalXp: 0,
    quizzesCompleted: 0,
    guidesGenerated: 0,
    streak: 3,
    studyTime: 0, // In minutes
    unlockedBadges: [],
    
    // Quests
    quests: [
        { id: "quest_guide", title: "Créer une fiche de révision IA", reward: 30, completed: false, progress: 0, target: 1, type: "create_guide" },
        { id: "quest_quiz", title: "Réaliser 2 quiz dans l'arène", reward: 50, completed: false, progress: 0, target: 2, type: "complete_quiz" },
        { id: "quest_flashcards", title: "Parcourir 5 flashcards", reward: 25, completed: false, progress: 0, target: 5, type: "study_flashcards" }
    ],

    // Active study guide
    currentGuide: null,
    currentFlashcardIndex: 0,
    
    // Active quiz state
    quiz: {
        active: false,
        questions: [],
        currentQuestionIndex: 0,
        score: 0,
        xpEarned: 0,
        questionTimer: null,
        timeRemaining: 15,
        startTime: 0
    }
};

// Mock Leaderboard users
const LEADERBOARD_TEMPLATES = [
    { name: "EinsteinJr", xpOffset: 1250, title: "Légende Académique", avatarText: "EJ" },
    { name: "NoSleepStudent", xpOffset: 980, title: "Major de Promotion", avatarText: "NS" },
    { name: "NoteTaker99", xpOffset: 850, title: "Érudit Confirmé", avatarText: "NT" },
    { name: "CaffeineWizard", xpOffset: 620, title: "Scribe Curieux", avatarText: "CW" },
    { name: "Brainiac_3000", xpOffset: 450, title: "Disciple du Savoir", avatarText: "B3" },
    { name: "StudyBuddy", xpOffset: 240, title: "Novice Scolaire", avatarText: "SB" }
];

// --- App Initialization ---
document.addEventListener("DOMContentLoaded", () => {
    loadState();
    setupEventListeners();
    setupRouter();
    renderAll();
});

// --- State Persistence ---
function saveState() {
    localStorage.setItem("studyquest_player_state", JSON.stringify(state));
}

function loadState() {
    const saved = localStorage.getItem("studyquest_player_state");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            // Deep copy to prevent losing structure in updates
            state = { ...state, ...parsed };
            // Ensure array allocations
            if (!state.unlockedBadges) state.unlockedBadges = [];
            if (!state.quests) state.quests = [];
        } catch (e) {
            console.error("Error loading saved state: ", e);
        }
    }
}

// --- Navigation & Router ---
function setupRouter() {
    const navItems = document.querySelectorAll(".nav-item");
    const views = document.querySelectorAll(".view");

    function navigateTo(viewId) {
        // Toggle view classes
        views.forEach(v => v.classList.remove("active"));
        navItems.forEach(n => n.classList.remove("active"));

        const targetView = document.getElementById(`view-${viewId}`);
        const targetNav = document.querySelector(`.nav-item[data-view="${viewId}"]`);

        if (targetView && targetNav) {
            targetView.classList.add("active");
            targetNav.classList.add("active");
            
            // Update Headers
            const headerTitle = document.getElementById("current-view-title");
            const headerSubtitle = document.getElementById("current-view-subtitle");
            if (VIEW_CONFIGS[viewId]) {
                headerTitle.textContent = VIEW_CONFIGS[viewId].title;
                headerSubtitle.textContent = VIEW_CONFIGS[viewId].subtitle;
            }
            
            // Trigger specific view renders
            if (viewId === "dashboard") {
                renderQuests();
                renderBadges();
            } else if (viewId === "leaderboard") {
                renderLeaderboard();
            } else if (viewId === "quiz") {
                setupQuizView();
            }
        }
    }

    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const viewId = item.getAttribute("data-view");
            navigateTo(viewId);
        });
    });

    // Initial navigation based on URL hash or default
    const hash = window.location.hash.substring(1);
    if (VIEW_CONFIGS[hash]) {
        navigateTo(hash);
    } else {
        navigateTo("dashboard");
    }

    // Expose navigate globally
    window.appNavigate = navigateTo;
}

// --- Core Event Listeners ---
function setupEventListeners() {
    // Creator: Style chips
    const styleChips = document.querySelectorAll(".style-chip");
    styleChips.forEach(chip => {
        chip.addEventListener("click", () => {
            styleChips.forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
        });
    });

    // Creator: Synthesize action
    const btnSynthesize = document.getElementById("btn-synthesize");
    btnSynthesize.addEventListener("click", handleSynthesis);

    // Creator: Result Tabs switcher
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            const tabId = btn.getAttribute("data-tab");
            const tabContents = document.querySelectorAll(".tab-content");
            tabContents.forEach(c => c.classList.remove("active"));
            
            const activeContent = document.getElementById(`tab-${tabId}`);
            if (activeContent) activeContent.classList.add("active");
            
            // If Flashcard tab, refresh counter/display
            if (tabId === "flashcards") {
                renderFlashcard();
            }
        });
    });

    // Flashcards: navigation
    document.getElementById("flashcard-stage").addEventListener("click", () => {
        const stage = document.getElementById("flashcard-stage");
        stage.classList.toggle("flipped");
        
        // Count study progress
        incrementQuestProgress("study_flashcards", 1);
    });

    document.getElementById("btn-card-prev").addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.currentGuide && state.currentGuide.flashcards.length > 0) {
            document.getElementById("flashcard-stage").classList.remove("flipped");
            setTimeout(() => {
                state.currentFlashcardIndex = (state.currentFlashcardIndex - 1 + state.currentGuide.flashcards.length) % state.currentGuide.flashcards.length;
                renderFlashcard();
            }, 150);
        }
    });

    document.getElementById("btn-card-next").addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.currentGuide && state.currentGuide.flashcards.length > 0) {
            document.getElementById("flashcard-stage").classList.remove("flipped");
            setTimeout(() => {
                state.currentFlashcardIndex = (state.currentFlashcardIndex + 1) % state.currentGuide.flashcards.length;
                renderFlashcard();
            }, 150);
        }
    });

    // Start generated quiz
    document.getElementById("btn-start-generated-quiz").addEventListener("click", () => {
        window.appNavigate("quiz");
        startQuiz();
    });

    // Quiz redirect fallback
    document.getElementById("btn-redirect-creator").addEventListener("click", () => {
        window.appNavigate("creator");
    });

    // Quiz finish buttons
    document.getElementById("btn-quiz-re-study").addEventListener("click", () => {
        window.appNavigate("creator");
        // Trigger tab to flashcard
        const fcTab = document.querySelector('.tab-btn[data-tab="flashcards"]');
        if (fcTab) fcTab.click();
    });

    document.getElementById("btn-quiz-to-dashboard").addEventListener("click", () => {
        window.appNavigate("dashboard");
    });

    // Modal closers
    document.getElementById("btn-close-level-modal").addEventListener("click", () => {
        document.getElementById("modal-level-up").style.display = "none";
    });
    document.getElementById("btn-close-badge-modal").addEventListener("click", () => {
        document.getElementById("modal-badge-unlocked").style.display = "none";
    });
}

// --- Gamification Engine ---
function gainXP(amount) {
    state.xp += amount;
    state.totalXp += amount;
    
    // Floating text notification
    triggerFloatingXpNotification(amount);
    
    // Check level up
    let leveledUp = false;
    while (state.xp >= state.xpNeeded) {
        state.xp -= state.xpNeeded;
        state.level += 1;
        state.xpNeeded = state.level * 50 + 50; // scaled formula
        leveledUp = true;
    }
    
    saveState();
    renderProfileSection();
    
    if (leveledUp) {
        triggerLevelUpEffects();
    }
}

function triggerFloatingXpNotification(amount) {
    const avatar = document.querySelector(".status-avatar");
    if (!avatar) return;

    const popup = document.createElement("div");
    popup.textContent = `+${amount} XP`;
    popup.style.position = "absolute";
    popup.style.color = "var(--color-secondary)";
    popup.style.fontWeight = "800";
    popup.style.fontFamily = "'Outfit', sans-serif";
    popup.style.fontSize = "1.2rem";
    popup.style.pointerEvents = "none";
    popup.style.zIndex = "100";
    popup.style.animation = "floatUpFade 1s forwards ease-out";
    
    // Style definition for animations dynamically
    if (!document.getElementById("dynamic-styles-xp")) {
        const style = document.createElement("style");
        style.id = "dynamic-styles-xp";
        style.textContent = `
            @keyframes floatUpFade {
                0% { transform: translateY(0); opacity: 1; }
                100% { transform: translateY(-40px); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    avatar.appendChild(popup);
    setTimeout(() => popup.remove(), 1000);
}

function triggerLevelUpEffects() {
    // Show Modal
    const modal = document.getElementById("modal-level-up");
    const modalSub = document.getElementById("modal-level-sub");
    const modalDesc = document.getElementById("modal-level-desc");
    
    modalSub.textContent = `Niveau ${state.level}`;
    
    const currentTitle = LEVEL_TITLES[state.level] || LEVEL_TITLES[8];
    modalDesc.innerHTML = `Félicitations, tu as franchi un nouveau cap d'apprentissage ! Tu débloques le titre de <strong>"${currentTitle}"</strong>. Continue comme ça !`;
    
    modal.style.display = "flex";
    
    // Check level badges
    if (state.level >= 5) {
        unlockBadge("level_5");
    }
    
    // Big Confetti explosion
    spawnConfetti(80);
}

function unlockBadge(badgeId) {
    if (state.unlockedBadges.includes(badgeId)) return;
    
    state.unlockedBadges.push(badgeId);
    saveState();
    
    // Find badge info
    const badge = BADGES_DATABASE.find(b => b.id === badgeId);
    if (badge) {
        // Show Badge Modal
        const bModal = document.getElementById("modal-badge-unlocked");
        document.getElementById("badge-modal-icon").textContent = badge.icon;
        document.getElementById("badge-modal-name").textContent = badge.name;
        document.getElementById("badge-modal-desc").textContent = badge.desc;
        
        bModal.style.display = "flex";
        
        // Mini Confetti
        spawnConfetti(40);
        renderBadges();
    }
}

// Quest System Actions
function incrementQuestProgress(type, count = 1) {
    state.quests.forEach(quest => {
        if (quest.type === type && !quest.completed) {
            quest.progress += count;
            if (quest.progress >= quest.target) {
                quest.progress = quest.target;
                quest.completed = true;
                gainXP(quest.reward);
                
                // Show achievement alert in bottom-right corner
                showQuestCompletedToast(quest.title, quest.reward);
            }
            saveState();
            renderQuests();
        }
    });
}

function showQuestCompletedToast(title, xpReward) {
    const toast = document.createElement("div");
    toast.style.position = "fixed";
    toast.style.bottom = "24px";
    toast.style.right = "24px";
    toast.style.backgroundColor = "var(--bg-card)";
    toast.style.border = "1px solid var(--color-success)";
    toast.style.borderRadius = "var(--border-radius-md)";
    toast.style.padding = "16px";
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.gap = "14px";
    toast.style.boxShadow = "var(--shadow-lg)";
    toast.style.zIndex = "10000";
    toast.style.animation = "slideInRight 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards";

    // SVG icon checkmark
    toast.innerHTML = `
        <div style="background-color: var(--color-success); width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div>
            <div style="font-weight: 700; font-size: 0.85rem; text-transform: uppercase; color: var(--color-success);">Quête Accomplie !</div>
            <div style="font-size: 0.9rem; font-weight: 500; color: white; margin-top: 2px;">${title}</div>
            <div style="font-size: 0.75rem; color: var(--color-xp); font-weight: 700; margin-top: 2px;">+${xpReward} XP</div>
        </div>
    `;
    
    if (!document.getElementById("dynamic-styles-toast")) {
        const style = document.createElement("style");
        style.id = "dynamic-styles-toast";
        style.textContent = `
            @keyframes slideInRight {
                from { transform: translateX(120%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes fadeOutRight {
                to { transform: translateX(120%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = "fadeOutRight 0.3s ease forwards";
        setTimeout(() => toast.remove(), 300);
    }, 4500);
}

// --- Confetti particle generator ---
function spawnConfetti(count) {
    const container = document.getElementById("confetti-container");
    if (!container) return;
    
    const colors = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"];
    
    for (let i = 0; i < count; i++) {
        const p = document.createElement("div");
        p.className = "confetti-particle";
        p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        p.style.left = Math.random() * 100 + "vw";
        p.style.top = "-10px";
        
        // Random size
        const size = Math.random() * 8 + 6;
        p.style.width = size + "px";
        p.style.height = size + "px";
        
        // Physics and timing
        const duration = Math.random() * 2 + 2;
        p.style.animationDuration = duration + "s";
        p.style.animationDelay = Math.random() * 0.5 + "s";
        p.style.transform = `rotate(${Math.random() * 360}deg)`;
        
        container.appendChild(p);
        
        // Cleanup particle after animation
        setTimeout(() => p.remove(), (duration + 0.6) * 1000);
    }
}

// --- AI Text Synthesizer Engine ---
function handleSynthesis() {
    const textarea = document.getElementById("course-input");
    const text = textarea.value.trim();
    
    if (text.length < 30) {
        alert("S'il te plaît, saisis un texte de cours plus significatif (minimum 30 caractères) pour que l'IA puisse travailler correctement !");
        return;
    }
    
    // Show Synthesis Loader UI
    const loader = document.getElementById("synthesis-loading");
    const outputSec = document.getElementById("creator-outputs");
    const statusText = document.getElementById("loader-status");
    
    loader.style.display = "flex";
    outputSec.classList.remove("ready");
    
    const statusMessages = [
        "Analyse de la structure textuelle...",
        "Extraction des concepts clés...",
        "Génération des fiches mémorielles (flashcards)...",
        "Création de l'arène de quiz personnalisée...",
        "Optimisation de la synthèse..."
    ];
    
    let messageIndex = 0;
    statusText.textContent = statusMessages[0];
    
    const statusInterval = setInterval(() => {
        messageIndex++;
        if (messageIndex < statusMessages.length) {
            statusText.textContent = statusMessages[messageIndex];
        }
    }, 600);
    
    // Simulate compilation time
    setTimeout(() => {
        clearInterval(statusInterval);
        loader.style.display = "none";
        
        // Synthesize actual guide
        const style = document.querySelector(".style-chip.active").getAttribute("data-style");
        state.currentGuide = synthesizeTextNLP(text, style);
        state.currentFlashcardIndex = 0;
        state.guidesGenerated += 1;
        
        // Increment Quests
        incrementQuestProgress("create_guide", 1);
        
        // First guide badge
        if (state.guidesGenerated >= 1) {
            unlockBadge("first_guide");
        }
        
        saveState();
        
        // Render generated layouts
        renderGeneratedGuide();
        outputSec.classList.add("ready");
        
        // Scroll to outputs
        outputSec.scrollIntoView({ behavior: 'smooth' });
    }, 3200);
}

/**
 * High-fidelity Client-side Natural Language Heuristics
 * Analyzes pasted course material to extract terms, build clean summaries, flashcards and multiple choice quizzes.
 */
function synthesizeTextNLP(text, style) {
    // 1. Sentence splitting and filtering
    const cleanText = text.replace(/\s+/g, ' ');
    const sentences = cleanText.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 8);
    
    // 2. Identify key terms and definitions
    // Regex for: Term is/are definition.
    const definitionRegex = /([A-ZÀ-ÖØ-ß][a-zA-ZÀ-ÖØ-öø-ÿ\s'-]{3,24})\s+(est\s+un[e]?|est\s+le|est\s+la|désigne|sont\s+des|représente[nt]?|se\s+définit\s+comme)\s+([^,.;]+)/gi;
    
    const extractedGlossary = [];
    let match;
    
    // Scan text for definitions
    while ((match = definitionRegex.exec(cleanText)) !== null) {
        const term = match[1].trim();
        const definition = match[3].trim();
        // Skip common duplicates or overly long titles
        if (term.split(" ").length < 5 && definition.length > 10 && definition.length < 150) {
            // Capitalize first letter of term
            const formattedTerm = term.charAt(0).toUpperCase() + term.slice(1).toLowerCase();
            if (!extractedGlossary.find(g => g.term.toLowerCase() === formattedTerm.toLowerCase())) {
                extractedGlossary.push({
                    term: formattedTerm,
                    def: definition.charAt(0).toLowerCase() + definition.slice(1)
                });
            }
        }
    }
    
    // Standard Scholarly backup glossary list if text didn't match patterns
    const defaultTerms = [
        { term: "Photosynthèse", def: "processus par lequel les plantes vertes transforment l'énergie lumineuse en sucres" },
        { term: "Démocratie", def: "régime politique dans lequel le pouvoir est exercé par le peuple ou ses représentants" },
        { term: "Molécule", def: "structure constituée d'atomes liés entre eux par des liaisons chimiques" },
        { term: "Gravité", def: "force attractive qui s'exerce entre deux corps dotés d'une masse" },
        { term: "Révolution", def: "changement brusque et profond dans la structure sociale et politique d'un État" },
        { term: "Algorithme", def: "suite finie et non ambiguë d'instructions permettant de résoudre un problème" }
    ];
    
    // Fill up glossary from default words if empty
    if (extractedGlossary.length < 3) {
        defaultTerms.forEach(item => {
            if (extractedGlossary.length < 5 && cleanText.toLowerCase().includes(item.term.toLowerCase())) {
                extractedGlossary.push(item);
            }
        });
    }
    // General fallback terms if still empty
    if (extractedGlossary.length < 3) {
        extractedGlossary.push(
            { term: "Concept Majeur", def: "le sujet central présenté dans ce paragraphe de cours" },
            { term: "Méthodologie", def: "ensemble des démarches suivies pour mener à bien cette leçon" },
            { term: "Analyse", def: "étude minutieuse visant à décomposer et comprendre les éléments du cours" }
        );
    }
    
    // 3. Build Summary bullet points
    let summaryHTML = "";
    const styleLength = style === "concise" ? 3 : (style === "detailed" ? 6 : 4);
    
    // Capture headings or bullet points
    const headerSentences = sentences.filter(s => s.length > 20 && s.length < 100).slice(0, 3);
    const mainBodySentences = sentences.filter(s => s.length >= 40).slice(0, styleLength);
    
    summaryHTML += `<h3>💡 Résumé du cours</h3><ul>`;
    mainBodySentences.forEach(s => {
        summaryHTML += `<li>${s}.</li>`;
    });
    summaryHTML += `</ul>`;
    
    if (extractedGlossary.length > 0) {
        summaryHTML += `<h3>🔑 Notions fondamentales</h3><p>Ce cours met l'accent sur plusieurs notions majeures, en particulier : <strong>${extractedGlossary.map(g => g.term).join(", ")}</strong>.</p>`;
    }
    
    // 4. Generate Flashcards (Questions based on glossary & statements)
    const flashcards = [];
    extractedGlossary.forEach(g => {
        flashcards.push({
            question: `Qu'est-ce que la notion de <strong>"${g.term}"</strong> ?`,
            answer: `C'est ${g.def}.`
        });
    });
    
    if (sentences.length > 4) {
        flashcards.push({
            question: "Quel est l'un des points essentiels abordés dans ce document ?",
            answer: sentences[Math.floor(sentences.length / 2)] + "."
        });
    }
    
    // Limit to max 6 flashcards for readability
    const finalFlashcards = flashcards.slice(0, 6);
    
    // 5. Generate multiple choice Quiz
    const quizQuestions = [];
    
    // Q1: Term 1 Definition
    if (extractedGlossary[0]) {
        const correct = `C'est ${extractedGlossary[0].def}.`;
        const distractors = [
            extractedGlossary[1] ? `C'est ${extractedGlossary[1].def}.` : "C'est un sous-produit chimique inerte.",
            extractedGlossary[2] ? `C'est ${extractedGlossary[2].def}.` : "Une théorie obsolète du XIXème siècle.",
            "C'est la conséquence inverse de ce phénomène physique."
        ];
        quizQuestions.push(buildQuizQuestionObject(`Quelle est la définition exacte de : <strong>"${extractedGlossary[0].term}"</strong> ?`, correct, distractors));
    }
    
    // Q2: True or False swap
    if (extractedGlossary[1] && extractedGlossary[0]) {
        // sometimes correct is true, sometimes false
        const isTrue = Math.random() > 0.5;
        const term = extractedGlossary[1].term;
        const def = isTrue ? extractedGlossary[1].def : extractedGlossary[0].def;
        
        quizQuestions.push({
            question: `Vrai ou Faux ? La définition de <strong>"${term}"</strong> est : "C'est ${def}".`,
            options: ["Vrai", "Faux"],
            correctIndex: isTrue ? 0 : 1
        });
    } else {
        quizQuestions.push({
            question: `Parmi les options, laquelle caractérise le mieux le sujet principal du cours ?`,
            options: [
                sentences[0] || "C'est un processus complexe.",
                "C'est une notion de base obsolète.",
                "C'est un calcul purement théorique.",
                "Aucune de ces options."
            ],
            correctIndex: 0
        });
    }

    // Q3: Fill in the blank
    if (extractedGlossary[2] || extractedGlossary[0]) {
        const refObj = extractedGlossary[2] || extractedGlossary[0];
        const snippet = refObj.def;
        const sentence = `Un concept clé se définit comme : "... ${snippet.substring(0, Math.min(snippet.length, 40))}..."`;
        
        quizQuestions.push({
            question: `À quel concept important fait référence cette définition ? <br><em>${sentence}</em>`,
            options: [
                refObj.term,
                extractedGlossary[0] ? extractedGlossary[0].term : "Notion B",
                extractedGlossary[1] ? extractedGlossary[1].term : "Notion C",
                "Une variable non spécifiée"
            ].filter((v, idx, self) => self.indexOf(v) === idx).slice(0, 4), // filter duplicates
            correctIndex: 0
        });
    } else {
        quizQuestions.push(buildQuizQuestionObject(
            "Quelle est la principale utilité d'étudier ce chapitre scolaire ?",
            "Mieux comprendre les mécanismes et applications concrètes associés.",
            ["Obtenir uniquement une note sans comprendre.", "Mémoriser des dates aléatoires.", "Remplacer l'expérimentation réelle."]
        ));
    }
    
    // Q4: Extract a detail sentence
    if (sentences.length > 2) {
        const sentence = sentences[Math.floor(sentences.length / 2)];
        const words = sentence.split(" ");
        if (words.length > 5) {
            const blankWord = words[Math.floor(words.length / 2)].replace(/[,.;()]/g, '');
            const blankedSentence = sentence.replace(new RegExp(`\\b${blankWord}\\b`, 'i'), "_______");
            
            quizQuestions.push({
                question: `Complète cette phrase issue du cours : <br><em>"${blankedSentence}."</em>`,
                options: [
                    blankWord,
                    "négligeable",
                    "identique",
                    "contraire"
                ],
                correctIndex: 0
            });
        }
    }
    
    if (quizQuestions.length < 4) {
        quizQuestions.push(buildQuizQuestionObject(
            "Quel comportement un étudiant sur StudyQuest doit-il adopter ?",
            "Réviser activement, faire des quiz réguliers et comprendre les notions.",
            ["Copier-coller sans lire.", "Générer des fiches sans jamais les relire.", "Abandonner au premier quiz incorrect."]
        ));
    }
    
    // Q5: General synthesis
    quizQuestions.push(buildQuizQuestionObject(
        "Quel élément caractérise le mieux une révision efficace sur StudyQuest ?",
        "Pratiquer activement avec le rappel des flashcards et se tester via le quiz.",
        ["Lire passivement le cours de nombreuses fois.", "Rechercher uniquement des badges esthétiques.", "Attendre la veille des examens pour commencer."]
    ));
    
    // Ensure all question options are shuffled so the correct answer isn't always A/0
    const finalQuizQuestions = quizQuestions.slice(0, 5).map(q => {
        // True/False does not need shuffling
        if (q.options.length === 2 && (q.options[0] === "Vrai" || q.options[0] === "Vrai")) {
            return q;
        }
        
        // Shuffle helper
        const correctVal = q.options[q.correctIndex];
        const shuffled = [...q.options].sort(() => Math.random() - 0.5);
        const newCorrectIdx = shuffled.indexOf(correctVal);
        
        return {
            question: q.question,
            options: shuffled,
            correctIndex: newCorrectIdx
        };
    });
    
    return {
        summary: summaryHTML,
        glossary: extractedGlossary,
        flashcards: finalFlashcards,
        quiz: finalQuizQuestions
    };
}

// Utility to build quiz question
function buildQuizQuestionObject(question, correctVal, distractors) {
    const options = [correctVal, ...distractors.slice(0, 3)];
    return {
        question: question,
        options: options,
        correctIndex: 0 // Will be shuffled later
    };
}

// --- Render Generated Outputs ---
function renderGeneratedGuide() {
    if (!state.currentGuide) return;
    
    // Render Summary HTML
    document.getElementById("summary-result").innerHTML = state.currentGuide.summary;
    
    // Render Glossary
    const glossaryContainer = document.getElementById("glossary-result");
    glossaryContainer.innerHTML = "";
    state.currentGuide.glossary.forEach(g => {
        glossaryContainer.innerHTML += `
            <div class="glossary-card">
                <div class="term-name">${g.term}</div>
                <div class="term-def">C'est ${g.def}.</div>
            </div>
        `;
    });
    
    // Trigger reset flashcard view
    renderFlashcard();
}

function renderFlashcard() {
    if (!state.currentGuide || state.currentGuide.flashcards.length === 0) return;
    
    const fcList = state.currentGuide.flashcards;
    const current = fcList[state.currentFlashcardIndex];
    
    document.getElementById("card-front-text").innerHTML = current.question;
    document.getElementById("card-back-text").innerHTML = current.answer;
    document.getElementById("card-counter").textContent = `${state.currentFlashcardIndex + 1} / ${fcList.length}`;
}

// --- Quiz Game Engine Loop ---
function setupQuizView() {
    const activeState = document.getElementById("quiz-active-state");
    const fallbackState = document.getElementById("quiz-fallback-state");
    const finishedState = document.getElementById("quiz-finished-state");
    
    finishedState.style.display = "none";
    
    if (state.currentGuide && state.currentGuide.quiz && state.currentGuide.quiz.length > 0) {
        fallbackState.style.display = "none";
        activeState.style.display = "block";
    } else {
        fallbackState.style.display = "block";
        activeState.style.display = "none";
    }
}

function startQuiz() {
    if (!state.currentGuide || !state.currentGuide.quiz || state.currentGuide.quiz.length === 0) return;
    
    state.quiz.active = true;
    state.quiz.questions = state.currentGuide.quiz;
    state.quiz.currentQuestionIndex = 0;
    state.quiz.score = 0;
    state.quiz.xpEarned = 0;
    
    setupQuizQuestion();
}

function setupQuizQuestion() {
    if (state.quiz.currentQuestionIndex >= state.quiz.questions.length) {
        finishQuiz();
        return;
    }
    
    const q = state.quiz.questions[state.quiz.currentQuestionIndex];
    
    document.getElementById("quiz-progress-text").textContent = `Question ${state.quiz.currentQuestionIndex + 1} sur ${state.quiz.questions.length}`;
    document.getElementById("quiz-current-rewards").textContent = `+10 XP (+ Bonification)`;
    document.getElementById("quiz-question-display").innerHTML = q.question;
    
    const optionsContainer = document.getElementById("quiz-options-container");
    optionsContainer.innerHTML = "";
    
    const alphabet = ["A", "B", "C", "D"];
    q.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "option-card";
        btn.innerHTML = `
            <div class="option-letter">${alphabet[idx] || idx + 1}</div>
            <div class="option-text">${opt}</div>
        `;
        btn.addEventListener("click", () => handleQuizAnswer(idx, btn));
        optionsContainer.appendChild(btn);
    });
    
    // Question Timer Reset
    clearInterval(state.quiz.questionTimer);
    state.quiz.timeRemaining = 15;
    state.quiz.startTime = Date.now();
    
    const timerBar = document.getElementById("quiz-timer-bar");
    timerBar.style.width = "100%";
    
    state.quiz.questionTimer = setInterval(() => {
        state.quiz.timeRemaining -= 0.1;
        timerBar.style.width = (state.quiz.timeRemaining / 15 * 100) + "%";
        
        if (state.quiz.timeRemaining <= 0) {
            clearInterval(state.quiz.questionTimer);
            // Time's up handles as wrong
            handleQuizAnswer(-1, null);
        }
    }, 100);
}

function handleQuizAnswer(selectedIdx, btnElement) {
    clearInterval(state.quiz.questionTimer);
    
    // Disable all options
    const options = document.querySelectorAll(".option-card");
    options.forEach(opt => opt.classList.add("disabled"));
    
    const q = state.quiz.questions[state.quiz.currentQuestionIndex];
    const correctIdx = q.correctIndex;
    
    const deltaSeconds = (Date.now() - state.quiz.startTime) / 1000;
    
    if (selectedIdx === correctIdx) {
        // Correct Answer
        if (btnElement) btnElement.classList.add("correct");
        state.quiz.score += 1;
        
        // Base reward
        let gain = 10;
        
        // Speed demon reward check (under 3s)
        if (deltaSeconds < 3.0) {
            gain += 5;
            unlockBadge("speed_demon");
        }
        
        state.quiz.xpEarned += gain;
    } else {
        // Wrong Answer
        if (btnElement) btnElement.classList.add("incorrect");
        // highlight correct answer in green
        if (correctIdx !== -1 && options[correctIdx]) {
            options[correctIdx].classList.add("correct");
        }
    }
    
    // Brief timeout before next question
    setTimeout(() => {
        state.quiz.currentQuestionIndex += 1;
        setupQuizQuestion();
    }, 1800);
}

function finishQuiz() {
    state.quiz.active = false;
    state.quizzesCompleted += 1;
    
    // Streak check
    if (state.streak < 5 && state.quizzesCompleted % 3 === 0) {
        state.streak += 1;
        if (state.streak >= 5) {
            unlockBadge("streak_5");
        }
    }
    
    // Finalize rewards
    // Perfect score extra bonus
    if (state.quiz.score === state.quiz.questions.length) {
        state.quiz.xpEarned += 25;
        unlockBadge("perfect_quiz");
    }
    
    // Gain XP
    gainXP(state.quiz.xpEarned);
    
    // Quest triggers
    incrementQuestProgress("complete_quiz", 1);
    unlockBadge("first_quiz");
    
    // Update Finished view recap values
    const finishedState = document.getElementById("quiz-finished-state");
    const activeState = document.getElementById("quiz-active-state");
    
    activeState.style.display = "none";
    finishedState.style.display = "flex";
    
    // Adjust reaction
    const emoji = document.getElementById("finish-reaction-emoji");
    const title = document.getElementById("finish-headline");
    
    if (state.quiz.score === 5) {
        emoji.textContent = "🏆";
        title.textContent = "Parfait ! Légende Académique !";
    } else if (state.quiz.score >= 3) {
        emoji.textContent = "⭐";
        title.textContent = "Très bonne performance !";
    } else {
        emoji.textContent = "📚";
        title.textContent = "Continue d'étudier !";
    }
    
    document.getElementById("finish-xp-value").textContent = state.quiz.xpEarned;
    document.getElementById("finish-stat-score").textContent = `${state.quiz.score} / ${state.quiz.questions.length}`;
    document.getElementById("finish-stat-streak").textContent = `${state.streak}x Multi.`;
    
    saveState();
    renderStats();
}

// --- Render Dashboard Views ---
function renderQuests() {
    const container = document.getElementById("quests-container");
    if (!container) return;
    
    container.innerHTML = "";
    state.quests.forEach(quest => {
        container.innerHTML += `
            <div class="quest-item ${quest.completed ? 'completed' : ''}">
                <div class="quest-checkbox-wrapper">
                    <!-- Checkmark SVG -->
                    <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div class="quest-details">
                    <div class="quest-title">${quest.title}</div>
                    <div class="quest-reward">
                        <!-- Lightning SVG -->
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                        +${quest.reward} XP
                    </div>
                </div>
                <div style="font-size: 0.8rem; color: var(--text-secondary); font-weight: 600;">
                    ${quest.progress} / ${quest.target}
                </div>
            </div>
        `;
    });
}

function renderBadges() {
    const container = document.getElementById("badges-container");
    if (!container) return;
    
    container.innerHTML = "";
    BADGES_DATABASE.forEach(badge => {
        const isUnlocked = state.unlockedBadges.includes(badge.id);
        container.innerHTML += `
            <div class="badge-slot ${isUnlocked ? 'unlocked' : ''}">
                <div class="badge-icon">${badge.icon}</div>
                <div class="badge-tooltip">
                    <div class="badge-title">${badge.name}</div>
                    <div class="badge-desc">${badge.desc}</div>
                    <div style="color: ${isUnlocked ? 'var(--color-success)' : 'var(--text-muted)'}; font-weight: 700; margin-top: 4px; font-size: 0.65rem;">
                        ${isUnlocked ? 'DÉBLOQUÉ' : 'VERROUILLÉ'}
                    </div>
                </div>
            </div>
        `;
    });
}

function renderProfileSection() {
    const currentTitle = LEVEL_TITLES[state.level] || LEVEL_TITLES[8];
    const username = state.username;
    
    // Sidebar profile
    document.getElementById("sidebar-username").textContent = username;
    document.getElementById("sidebar-level-text").textContent = `Niveau ${state.level}`;
    document.getElementById("sidebar-avatar-text").textContent = username.substring(0, 2).toUpperCase();
    
    // Main profile dashboard card
    const heroAvatar = document.getElementById("hero-avatar-text");
    if (heroAvatar) {
        heroAvatar.textContent = username.substring(0, 2).toUpperCase();
        document.getElementById("hero-username").textContent = username;
        document.getElementById("hero-level-badge").textContent = `LVL ${state.level}`;
        document.getElementById("hero-title-text").textContent = currentTitle;
        
        // XP Progress ratios
        document.getElementById("hero-xp-ratio").textContent = `${state.xp} / ${state.xpNeeded} XP`;
        
        // Progress bar percentage width
        const pct = (state.xp / state.xpNeeded) * 100;
        document.getElementById("hero-xp-bar").style.width = pct + "%";
    }
}

function renderStats() {
    // Total XP earned
    const totalXpDisplay = document.getElementById("stat-xp");
    if (totalXpDisplay) {
        totalXpDisplay.textContent = state.totalXp;
        document.getElementById("stat-quizzes").textContent = state.quizzesCompleted;
        document.getElementById("stat-cards").textContent = state.guidesGenerated;
        document.getElementById("streak-counter").textContent = `${state.streak} Jours`;
    }
}

// --- Render Leaderboard ranks ---
function renderLeaderboard() {
    const userTotalXp = state.totalXp;
    
    // Create rank list
    const playersList = LEADERBOARD_TEMPLATES.map(p => ({
        name: p.name,
        totalXp: p.xpOffset,
        level: Math.floor(p.xpOffset / 150) + 1,
        title: p.title,
        avatarText: p.avatarText,
        isUser: false
    }));
    
    // Add current user
    const currentTitle = LEVEL_TITLES[state.level] || LEVEL_TITLES[8];
    playersList.push({
        name: `${state.username} (Toi)`,
        totalXp: userTotalXp + 350, // Give user starting score to make it competitive
        level: state.level,
        title: currentTitle,
        avatarText: state.username.substring(0, 2).toUpperCase(),
        isUser: true
    });
    
    // Sort descending by totalXp
    playersList.sort((a, b) => b.totalXp - a.totalXp);
    
    // Render Podium (top 3)
    const podiumContainer = document.getElementById("leaderboard-podium-container");
    if (podiumContainer && playersList.length >= 3) {
        const top1 = playersList[0];
        const top2 = playersList[1];
        const top3 = playersList[2];
        
        podiumContainer.innerHTML = `
            <!-- Rank 2 -->
            <div class="podium-card rank-2 ${top2.isUser ? 'user-card' : ''}" style="${top2.isUser ? 'border-color: var(--color-primary);' : ''}">
                <div class="podium-rank-badge">2</div>
                <div class="podium-avatar" style="${top2.isUser ? 'background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));' : 'background: #9ca3af;'}">
                    <div class="podium-avatar-inner">${top2.avatarText}</div>
                </div>
                <span class="podium-name">${top2.name}</span>
                <span class="podium-title">${top2.title}</span>
                <span class="podium-xp">${top2.totalXp.toLocaleString()} XP</span>
            </div>
            <!-- Rank 1 -->
            <div class="podium-card rank-1 ${top1.isUser ? 'user-card' : ''}" style="${top1.isUser ? 'border-color: var(--color-primary);' : ''}">
                <div class="podium-rank-badge">1</div>
                <div class="podium-avatar" style="${top1.isUser ? 'background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));' : 'background: var(--color-warning);'}">
                    <div class="podium-avatar-inner">${top1.avatarText}</div>
                </div>
                <span class="podium-name">${top1.name}</span>
                <span class="podium-title">${top1.title}</span>
                <span class="podium-xp">${top1.totalXp.toLocaleString()} XP</span>
            </div>
            <!-- Rank 3 -->
            <div class="podium-card rank-3 ${top3.isUser ? 'user-card' : ''}" style="${top3.isUser ? 'border-color: var(--color-primary);' : ''}">
                <div class="podium-rank-badge">3</div>
                <div class="podium-avatar" style="${top3.isUser ? 'background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));' : 'background: #d97706;'}">
                    <div class="podium-avatar-inner">${top3.avatarText}</div>
                </div>
                <span class="podium-name">${top3.name}</span>
                <span class="podium-title">${top3.title}</span>
                <span class="podium-xp">${top3.totalXp.toLocaleString()} XP</span>
            </div>
        `;
    }
    
    // Render ranks table
    const tableBody = document.getElementById("leaderboard-rows-container");
    if (tableBody) {
        tableBody.innerHTML = "";
        playersList.forEach((player, index) => {
            const rank = index + 1;
            
            // Format row styles if current user
            const rowClass = player.isUser ? "user-row" : "";
            
            tableBody.innerHTML += `
                <tr class="${rowClass}">
                    <td class="td-rank">#${rank}</td>
                    <td>
                        <div class="td-player">
                            <div class="td-avatar" style="${player.isUser ? 'border-color: var(--color-primary); color: var(--color-primary); font-weight:800;' : ''}">${player.avatarText}</div>
                            <div class="td-player-info">
                                <span class="td-name">${player.name}</span>
                                <span class="td-title">${player.title}</span>
                            </div>
                        </div>
                    </td>
                    <td class="td-xp" style="text-align: right;">${player.totalXp.toLocaleString()} XP</td>
                </tr>
            `;
        });
    }
}

// Master Render functions
function renderAll() {
    renderProfileSection();
    renderStats();
    renderQuests();
    renderBadges();
    
    // Active guide updates (if one is loaded, restore tabs/results)
    if (state.currentGuide) {
        renderGeneratedGuide();
        document.getElementById("creator-outputs").classList.add("ready");
    }
}
