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

// Cache la photo actuelle et montre la nouvelle
function montrerDiapo(nouveau) {
  diapos[numero].hidden = true;
  miniatures[numero].removeAttribute("aria-current");
  // Le reste de la division fait revenir au début après la dernière photo
  numero = (nouveau + diapos.length) % diapos.length;
  diapos[numero].hidden = false;
  miniatures[numero].setAttribute("aria-current", "true");
}

// Un clic sur une miniature affiche la photo qui a le même numéro
miniatures.forEach(function (miniature, i) {
  miniature.addEventListener("click", function () {
    montrerDiapo(i);
  });
});

// Ce code ne s'exécute que sur les pages qui ont un carrousel
if (diapos.length > 0) {
  precedent.addEventListener("click", function () {
    montrerDiapo(numero - 1);
  });

  suivant.addEventListener("click", function () {
    montrerDiapo(numero + 1);
  });

  // Les flèches du clavier marchent aussi
  document.addEventListener("keydown", function (event) {
    // Dans un champ de texte, les flèches servent à déplacer le curseur
    if (event.target.tagName === "INPUT") {
      return;
    }
    if (event.key === "ArrowLeft") {
      montrerDiapo(numero - 1);
    }
    if (event.key === "ArrowRight") {
      montrerDiapo(numero + 1);
    }
  });
}

// ----- Newsletter fictive (dark pattern volontaire) -----

const popup = document.querySelector("#newsletter");
const formulaire = document.querySelector("#newsletter-form");
const revelation = document.querySelector("#newsletter-revelation");

// Ouvre la fenêtre une seule fois par visite
function ouvrirNewsletter() {
  if (!sessionStorage.getItem("newsletterVue")) {
    popup.showModal();
    // On retient seulement que la fenêtre a été vue, jamais l'adresse
    sessionStorage.setItem("newsletterVue", "oui");
  }
}

// Moment 1 : après 10 secondes, en pleine lecture
setTimeout(ouvrirNewsletter, 10000);

// Moment 2 : quand la souris sort par le haut, pour quitter la page
document.documentElement.addEventListener("mouseleave", function (event) {
  if (event.clientY <= 0) {
    ouvrirNewsletter();
  }
});

// Moment 3 : au 3e clic sur la flèche, quand on clique sans réfléchir
let clics = 0;
if (suivant) {
  suivant.addEventListener("click", function () {
    clics = clics + 1;
    if (clics === 3) {
      ouvrirNewsletter();
    }
  });
}

// Clic sur « Continuer » : on montre la révélation
formulaire.addEventListener("submit", function (event) {
  event.preventDefault(); // empêche tout envoi du formulaire
  formulaire.reset(); // efface l'adresse tapée
  formulaire.hidden = true;
  revelation.hidden = false;
});

// Les deux boutons qui ferment la fenêtre
document.querySelector("#newsletter-refus").addEventListener("click", function () {
  popup.close();
});

document.querySelector("#newsletter-fermer").addEventListener("click", function () {
  popup.close();
});

// ----- Chatbot : Sam, le ranger de safari -----

// Attention : cette clé est visible par tout le monde, car le site est public.
// Elle est écrite directement dans le HTML de chaque page (balise <script> juste avant celle-ci).
// Elle est limitée (quota par semaine) et devra être supprimée après le projet.
const CLE_API = window.CLE_API_MINICHAT;
const ADRESSE_MINICHAT = "https://e.dinatox.ch/api/v1/chat";
// MiniChat ne nous autorise pas encore (CORS). En attendant, on passe par un
// service public qui relaie la requête : corsproxy.io.
const ADRESSE_API = "https://corsproxy.io/?url=" + encodeURIComponent(ADRESSE_MINICHAT);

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

// Ouvre ou ferme la fenêtre
function afficherRanger(ouvert) {
  ranger.hidden = !ouvert;
  boutonRanger.setAttribute("aria-expanded", ouvert);
  if (ouvert) {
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
  try {
    bulle.textContent = await demanderIA();
    conversation.push({ role: "assistant", content: bulle.textContent });
  } catch (erreur) {
    bulle.textContent = reponseDeSecours(question);
    conversation.pop();
  }
  rangerForm.querySelector("button").disabled = false;
  changerPose("montre", 3000); // Sam montre sa réponse, puis revient au repos
  listeMessages.scrollTop = listeMessages.scrollHeight;
});
