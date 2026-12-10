// Le script de tout le site, chargé par chaque page avec defer.

// ----- Carrousel de la page Voyage -----

// On récupère toutes les photos et les deux flèches
const diapos = document.querySelectorAll(".diapo");
const precedent = document.querySelector("#precedent");
const suivant = document.querySelector("#suivant");

// Numéro de la photo affichée (la première porte le numéro 0)
let numero = 0;

// Les petites photos sous le carrousel
const miniatures = document.querySelectorAll(".miniature");

// Vrai pendant l'animation : on ignore alors les clics et les touches (anti-spam)
let enAnimation = false;

// Cache la photo actuelle et montre la nouvelle, avec une animation
// sens = 1 : la photo arrive de la droite, sens = -1 : de la gauche
function montrerDiapo(nouveau, sens) {
  // Pendant l'animation, ou si c'est déjà cette photo, on ne fait rien
  if (enAnimation || nouveau === numero) {
    return;
  }
  enAnimation = true;
  diapos[numero].hidden = true;
  miniatures[numero].removeAttribute("aria-current");
  // Le reste de la division fait revenir au début après la dernière photo
  numero = (nouveau + diapos.length) % diapos.length;
  const diapo = diapos[numero];
  diapo.hidden = false;
  diapo.classList.add(sens === 1 ? "entre-droite" : "entre-gauche");
  miniatures[numero].setAttribute("aria-current", "true");
  // Quand l'animation (0,45 s) est finie, on la retire et on débloque
  setTimeout(function () {
    diapo.classList.remove("entre-droite", "entre-gauche");
    enAnimation = false;
  }, 450);
}

// Un clic sur une miniature affiche la photo qui a le même numéro
miniatures.forEach(function (miniature, i) {
  miniature.addEventListener("click", function () {
    montrerDiapo(i, i > numero ? 1 : -1);
  });
});

// Ce code ne s'exécute que sur les pages qui ont un carrousel
if (diapos.length > 0) {
  precedent.addEventListener("click", function () {
    montrerDiapo(numero - 1, -1);
  });

  suivant.addEventListener("click", function () {
    montrerDiapo(numero + 1, 1);
  });

  // Les flèches du clavier marchent aussi
  document.addEventListener("keydown", function (event) {
    // Dans un champ de texte, les flèches servent à déplacer le curseur.
    // Et quand la newsletter est ouverte, la photo derrière ne doit pas bouger
    if (event.target.tagName === "INPUT" || document.querySelector("#newsletter").open) {
      return;
    }
    if (event.key === "ArrowLeft") {
      montrerDiapo(numero - 1, -1);
    }
    if (event.key === "ArrowRight") {
      montrerDiapo(numero + 1, 1);
    }
  });
}

// ----- Newsletter fictive (dark pattern volontaire) -----

const popup = document.querySelector("#newsletter");
const formulaire = document.querySelector("#newsletter-form");
const revelation = document.querySelector("#newsletter-revelation");

// La case « me laisser tranquille »
const caseTranquille = document.querySelector("#newsletter-tranquille");

// Heure avant laquelle la fenêtre ne doit pas revenir.
// Gardée dans sessionStorage pour valoir aussi sur les autres pages (ce n'est qu'une heure, pas une donnée personnelle)
let pasAvant = Number(sessionStorage.getItem("newsletterPasAvant")) || 0;

// Dernière fois où on a vu la fenêtre ouverte (sert à savoir depuis quand elle est fermée)
let derniereFois = 0;

// Laisse la personne tranquille pendant « ms » millisecondes (on ne raccourcit jamais une pause)
function laisserTranquille(ms) {
  pasAvant = Math.max(pasAvant, Date.now() + ms);
  sessionStorage.setItem("newsletterPasAvant", pasAvant);
}

// La case promet « moins de 30 minutes »… mais on ne laisse tranquille que 10 minutes
function appliquerCase() {
  if (caseTranquille.checked) {
    laisserTranquille(10 * 60 * 1000);
  }
}

// Ouvre la fenêtre, sauf si elle est déjà ouverte ou si on est dans une pause
function ouvrirNewsletter() {
  if (popup.open || Date.now() < pasAvant) {
    return;
  }
  // On remet la fenêtre à zéro : formulaire visible, case décochée
  formulaire.hidden = false;
  revelation.hidden = true;
  caseTranquille.checked = false;
  popup.showModal();
  voixArretee = false; // nouvelle ouverture : la voix peut reprendre
  lancerVoix();
}

// La voix qui répète « Mettez votre e-mail ! » (générée avec MiniChat)
const voix = new Audio(document.documentElement.lang === "en" ? "audio/enter-email.mp3" : "audio/mettez-email.mp3");
// Vrai dès que la personne a cliqué « Continuer » ou « non merci » : plus aucun son
let voixArretee = false;
let minuteurVoix;

// Joue la phrase une fois, seulement si le formulaire est encore affiché
function direPhrase() {
  if (popup.open && !formulaire.hidden && !voixArretee) {
    // Le navigateur refuse le son avant le premier clic sur le site : on ignore l'erreur
    voix.play().catch(function () {});
  }
}

// À la fin de la phrase, on attend 1 seconde puis on la redit.
// Une seule voix à la fois : on ne relance jamais pendant qu'elle parle
voix.addEventListener("ended", function () {
  clearTimeout(minuteurVoix);
  minuteurVoix = setTimeout(direPhrase, 1000);
});

function lancerVoix() {
  if (voix.paused) {
    clearTimeout(minuteurVoix);
    direPhrase();
  }
}

// Arrête tout : la phrase en cours et la prochaine répétition
function couperVoix() {
  voixArretee = true;
  clearTimeout(minuteurVoix);
  voix.pause();
  voix.currentTime = 0;
}

// Si la fenêtre s'est ouverte avant tout clic, la voix démarre au premier clic sur le site
document.addEventListener("click", lancerVoix);

// Accepter ou refuser coupe la voix tout de suite (même si l'e-mail n'est pas valable)
document.querySelector("#newsletter-form .bouton-piege").addEventListener("click", couperVoix);
document.querySelector("#newsletter-refus").addEventListener("click", couperVoix);

// Fermée (bouton ou touche Échap) : la voix s'arrête et la case compte
popup.addEventListener("close", function () {
  couperVoix();
  appliquerCase();
});

// Moment 1 : 5 secondes après l'arrivée, en pleine lecture
setTimeout(ouvrirNewsletter, 5000);

// Moment 2 : toutes les secondes on regarde la fenêtre.
// Fermée depuis plus de 20 secondes ? Elle revient (c'est le dark pattern).
setInterval(function () {
  if (popup.open) {
    derniereFois = Date.now();
  } else if (derniereFois > 0 && Date.now() - derniereFois > 20000) {
    ouvrirNewsletter();
  }
}, 1000);

// Moment 3 : quand la souris sort par le haut, pour quitter la page
document.documentElement.addEventListener("mouseleave", function (event) {
  // Au moins 5 secondes après la dernière fois, pour ne pas harceler tout de suite
  if (event.clientY <= 0 && Date.now() - derniereFois > 5000) {
    ouvrirNewsletter();
  }
});

// Moment 4 : tous les 3 clics sur la flèche, quand on clique sans réfléchir
let clics = 0;
if (suivant) {
  suivant.addEventListener("click", function () {
    clics = clics + 1;
    if (clics % 3 === 0) {
      ouvrirNewsletter();
    }
  });
}

// Clic sur « Continuer » : on montre la révélation
formulaire.addEventListener("submit", function (event) {
  event.preventDefault(); // empêche tout envoi du formulaire
  formulaire.reset(); // efface l'adresse tapée
  // Après une adresse (vraie ou fausse) : 2 min 30 de pause, puis elle revient
  laisserTranquille(150 * 1000);
  couperVoix(); // un des boutons a été cliqué : la voix s'arrête
  formulaire.hidden = true;
  revelation.hidden = false;
});

// Les deux boutons qui ferment la fenêtre
// (l'événement « close » ci-dessus coupe la voix et applique la case)
document.querySelector("#newsletter-refus").addEventListener("click", function () {
  appliquerCase();
  popup.close();
});

document.querySelector("#newsletter-fermer").addEventListener("click", function () {
  appliquerCase();
  popup.close();
});

// ----- Chatbot : Sam, le ranger de safari -----

// Attention : cette clé est visible par tout le monde, car le site est public.
// Elle est écrite directement dans le HTML de chaque page (balise <script> juste avant celle-ci).
// Elle est limitée (quota par semaine) et devra être supprimée après le projet.
const CLE_API = window.CLE_API_MINICHAT;
const ADRESSE_API = "https://e.dinatox.ch/api/v1/chat";

// La langue de la page : "fr" ou "en"
const anglais = document.documentElement.lang === "en";

// Le contexte donné à l'IA : son personnage et les informations du site
const CONTEXTE = `Tu es Sam, un ranger de safari et guide en Afrique du Sud. Tu es chaleureux, un peu drôle et passionné par les animaux.
Tu réponds sur un site qui présente un voyage en Afrique du Sud à des personnes qui ont envie d'y aller.
Réponds en ${anglais ? "anglais" : "français"}, en 3 phrases au maximum, sans mise en forme Markdown.

Informations du site :
- Johannesburg est la plus grande ville d'Afrique du Sud. Elle est née de la ruée vers l'or en 1886 et a été au cœur de la lutte contre l'apartheid.
- En safari, il faut rester dans le véhicule, sauf aux endroits où c'est autorisé.
- On roule à gauche.
- Dans le parc Kruger, l'hiver (de mai à août) est sec et doux.
- Le parc Kruger est une zone à risque pour la malaria, surtout de novembre à mai. Il faut en parler à un médecin avant de partir.
- La monnaie est le rand.
- La page Voyage montre des photos : zèbres, rhinocéros, hyène, autruche, oiseaux, couchers de soleil, canyon, cascades, rochers creusés par l'eau, Johannesburg.
- La page Conseils reprend les conseils pratiques.

Règles : ne parle que du voyage, de l'Afrique du Sud et de la nature. Si tu ne sais pas, dis-le. N'invente pas de prix ni d'horaires.
Pour la santé, la sécurité ou les visas, conseille de vérifier auprès d'une source officielle.`;

// Réponses de secours, utilisées si l'IA ne répond pas
const SECOURS = [
  { mots: ["voiture", "sortir", "safari", "animaux", "car", "animal"], fr: "En safari, reste dans la voiture, sauf aux endroits où c'est autorisé. Les animaux sont sauvages !", en: "On safari, stay in the car, except where it is allowed. These animals are wild!" },
  { mots: ["rouler", "route", "conduire", "gauche", "drive", "road"], fr: "Ici on roule à gauche. Attention aux carrefours, et aux zèbres !", en: "We drive on the left here. Watch the junctions, and the zebras!" },
  { mots: ["quand", "saison", "hiver", "météo", "when", "season", "weather"], fr: "De mai à août, c'est l'hiver : dans le parc Kruger, il est sec et doux.", en: "May to August is winter: in Kruger Park it is dry and mild." },
  { mots: ["malaria", "santé", "médecin", "moustique", "health", "doctor"], fr: "Le parc Kruger est une zone à risque pour la malaria, surtout de novembre à mai. Parles-en à un médecin.", en: "Kruger Park has a malaria risk, mostly from November to May. Talk to a doctor." },
  { mots: ["argent", "monnaie", "rand", "payer", "money", "currency"], fr: "La monnaie est le rand sud-africain.", en: "The currency is the South African rand." },
  { mots: ["johannesburg", "ville", "city", "histoire", "history"], fr: "Johannesburg est la plus grande ville du pays, née de la ruée vers l'or en 1886.", en: "Johannesburg is the largest city, born from the 1886 gold rush." }
];

function reponseDeSecours(question) {
  // On découpe la question en mots pour chercher un mot connu
  const mots = question.toLowerCase().split(/[^a-zà-ÿ]+/);
  const trouve = SECOURS.find(function (sujet) {
    return sujet.mots.some(function (mot) {
      return mots.includes(mot);
    });
  });
  const debut = anglais ? "(My radio is down, here is what I know by heart.) " : "(Ma radio est coupée, voici ce que je sais par cœur.) ";
  if (trouve) {
    return debut + (anglais ? trouve.en : trouve.fr);
  }
  return debut + (anglais ? "Ask me about safari, driving, seasons, malaria, money or Johannesburg." : "Demande-moi des infos sur le safari, la route, les saisons, la malaria, l'argent ou Johannesburg.");
}

const ranger = document.querySelector("#ranger");
const boutonRanger = document.querySelector("#ranger-ouvrir");
const listeMessages = document.querySelector("#ranger-messages");
const rangerForm = document.querySelector("#ranger-form");
const champQuestion = document.querySelector("#ranger-question");

// La conversation, pour que l'IA se souvienne des messages précédents
let conversation = [];

// Le personnage de Sam : une classe CSS par pose (attente, salut, parle, montre)
const personnage = document.querySelector("#ranger-perso");
let minuteurPose;

// Change la pose ; si "retour" est donné, Sam revient au repos après ce délai (ms)
function changerPose(pose, retour) {
  clearTimeout(minuteurPose);
  personnage.className = "ranger-perso pose-" + pose;
  if (retour) {
    minuteurPose = setTimeout(function () {
      personnage.className = "ranger-perso pose-attente";
    }, retour);
  }
}

// ----- Sam, le bouton vivant (12 poses au total) -----
const flottant = document.querySelector("#ranger-flottant");
let minuteurFlottant;

function poseFlottant(nom) {
  flottant.className = "ranger-flottant f-" + nom;
}

function pause(ms) {
  return new Promise(function (fini) {
    setTimeout(fini, ms);
  });
}

// Sam n'a le droit de bouger que si la discussion est fermée
function peutBouger() {
  return ranger.hidden;
}

// Il alterne deux poses pendant une durée donnée
async function alterner(poses, delai, fois) {
  for (let i = 0; i < fois && peutBouger(); i++) {
    poseFlottant(poses[i % poses.length]);
    await pause(delai);
  }
}

async function danser() {
  boutonRanger.classList.add("rebond");
  await alterner(["danse1", "saut", "danse2", "saut"], 320, 12);
  boutonRanger.classList.remove("rebond");
}

async function marcher() {
  const pas = ["pas1", "pas2", "pas3", "pas4"];
  // Il part vers la gauche : on le retourne pour qu'il regarde où il va
  boutonRanger.classList.add("decale", "vers-gauche");
  await alterner(pas, 200, 8);
  // Il s'arrête, se tourne vers nous et réfléchit
  boutonRanger.classList.remove("vers-gauche");
  if (peutBouger()) {
    poseFlottant("pense");
    await pause(1500);
  }
  // Il revient vers la droite, sans miroir : il regarde à droite
  boutonRanger.classList.remove("decale");
  await alterner(pas, 200, 8);
}

async function appeler() {
  await alterner(["appel", "repos"], 500, 6);
}

// Toutes les 5 à 9 secondes, Sam fait quelque chose au hasard
async function vivre() {
  const actions = [marcher, danser, appeler, danser];
  while (true) {
    await pause(5000 + Math.random() * 4000);
    if (peutBouger() && !document.hidden) {
      await actions[Math.floor(Math.random() * actions.length)]();
      boutonRanger.classList.remove("decale", "rebond", "vers-gauche");
      poseFlottant("repos");
    }
  }
}

// On ne bouge pas tout seul si la personne préfère moins de mouvement
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  vivre();
}

// Ouvre ou ferme la fenêtre
function afficherRanger(ouvert) {
  ranger.hidden = !ouvert;
  boutonRanger.setAttribute("aria-expanded", ouvert);
  if (ouvert) {
    boutonRanger.classList.remove("decale", "rebond", "vers-gauche");
    poseFlottant("repos");
    changerPose("salut", 2500); // Sam salue quand on ouvre la fenêtre
    champQuestion.focus();
  } else {
    boutonRanger.focus();
  }
}

boutonRanger.addEventListener("click", function () {
  afficherRanger(ranger.hidden);
});

document.querySelector("#ranger-fermer").addEventListener("click", function () {
  afficherRanger(false);
});

// La touche Échap ferme aussi la discussion
ranger.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    afficherRanger(false);
  }
});

// Ajoute une bulle de message dans la fenêtre
function ajouterMessage(texte, classe) {
  const bulle = document.createElement("p");
  bulle.className = classe;
  // textContent affiche le texte tel quel, sans exécuter de code
  bulle.textContent = texte;
  listeMessages.appendChild(bulle);
  listeMessages.scrollTop = listeMessages.scrollHeight;
  return bulle;
}

// Envoie la conversation à l'IA et renvoie sa réponse
async function demanderIA() {
  const reponse = await fetch(ADRESSE_API, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + CLE_API,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "qwen4:35b-a3b",
      effort: "low", // moins de réflexion, donc une réponse plus rapide
      system: CONTEXTE,
      // On envoie seulement les derniers messages
      messages: conversation.slice(-7)
    })
  });
  if (!reponse.ok) {
    throw new Error("Erreur " + reponse.status);
  }
  const donnees = await reponse.json();
  return donnees.text.replaceAll("*", "");
}

rangerForm.addEventListener("submit", async function (event) {
  event.preventDefault(); // la page ne se recharge pas
  const question = champQuestion.value.trim();
  if (question === "") {
    return;
  }
  champQuestion.value = "";
  ajouterMessage(question, "message-voyageur");
  conversation.push({ role: "user", content: question });

  const bulle = ajouterMessage("…", "message-ranger");
  // Pas de deuxième question tant que la réponse n'est pas arrivée
  rangerForm.querySelector("button").disabled = true;
  changerPose("parle"); // Sam parle pendant qu'il réfléchit
  poseFlottant("pense");
  try {
    bulle.textContent = await demanderIA();
    conversation.push({ role: "assistant", content: bulle.textContent });
  } catch {
    bulle.textContent = reponseDeSecours(question);
    conversation.pop();
  }
  rangerForm.querySelector("button").disabled = false;
  changerPose("montre", 3000); // Sam montre sa réponse, puis revient au repos
  poseFlottant("montre");
  clearTimeout(minuteurFlottant);
  minuteurFlottant = setTimeout(function () {
    poseFlottant("repos");
  }, 3000);
  listeMessages.scrollTop = listeMessages.scrollHeight;
});
