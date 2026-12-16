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

// Donne à chaque carte sa place dans le paquet, selon la photo affichée.
// Les cartes déjà vues sont parties ; les autres forment le paquet, la photo affichée au-dessus.
function placerCartes() {
  diapos.forEach(function (diapo, i) {
    const rang = i - numero; // 0 = dessus du paquet, 1 = juste dessous, etc.
    diapo.classList.toggle("carte-partie", rang < 0);
    diapo.classList.toggle("carte-dessus", rang === 0);
    // Les cartes du dessus passent devant celles du dessous
    diapo.style.zIndex = rang < 0 ? 200 : 100 - rang;
    // Chaque carte du paquet dépasse un peu, de plus en plus vers le fond,
    // et est un peu de travers (toujours le même petit angle pour une carte donnée)
    const fond = Math.max(rang, 0);
    const angle = rang <= 0 ? 0 : ((i * 47) % 7 - 3) * 0.45;
    diapo.style.setProperty("--x", fond * 0.65 + "px");
    diapo.style.setProperty("--y", fond * 0.65 + "px");
    diapo.style.setProperty("--angle", angle + "deg");
    // Plus la carte est au fond, plus elle est sombre
    diapo.style.setProperty("--lumiere", rang <= 0 ? 1 : Math.max(0.45, 0.9 - fond * 0.015));
    // Seule la carte du dessus est lue par les lecteurs d'écran et utilisable
    diapo.inert = rang !== 0;
  });
}

// Montre la photo « nouveau ». Les cartes entre l'ancienne et la nouvelle
// s'envolent (on avance) ou reviennent (on recule), l'une après l'autre.
// Entre la dernière et la première photo, tout le paquet part ou revient.
function montrerDiapo(nouveau) {
  nouveau = (nouveau + diapos.length) % diapos.length; // revient au début après la dernière
  // Pendant l'animation, ou si c'est déjà cette photo, on ne fait rien
  if (enAnimation || nouveau === numero) {
    return;
  }
  enAnimation = true;
  const ancien = numero;
  numero = nouveau;

  // Les cartes qui changent de côté reçoivent un petit retard chacune
  const premiere = Math.min(ancien, nouveau);
  const derniere = Math.max(ancien, nouveau);
  const nombre = derniere - premiere;
  const ecart = Math.min(60, 500 / nombre); // au plus une demi-seconde de décalage en tout
  diapos.forEach(function (diapo, i) {
    if (i >= premiere && i < derniere) {
      // en avançant, la plus proche part d'abord ; en reculant, la plus proche revient d'abord
      const rang = nouveau > ancien ? i - premiere : derniere - 1 - i;
      diapo.style.transitionDelay = rang * ecart + "ms";
    }
  });
  placerCartes();

  miniatures[ancien].removeAttribute("aria-current");
  miniatures[numero].setAttribute("aria-current", "true");

  // Quand toutes les cartes sont arrivées, on enlève les retards et on débloque
  setTimeout(function () {
    diapos.forEach(function (diapo) {
      diapo.style.transitionDelay = "";
    });
    enAnimation = false;
  }, 500 + (nombre - 1) * ecart);
}

// Au chargement : on range le paquet
placerCartes();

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
    // Dans un champ de texte, les flèches servent à déplacer le curseur.
    // Et quand la newsletter est ouverte, la photo derrière ne doit pas bouger
    if (event.target.tagName === "INPUT" || document.querySelector("#newsletter").open) {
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

// Vrai pendant qu'on tient Sam avec la souris, ou pendant qu'il tombe
let attrape = false;

// Sam n'a le droit de bouger tout seul que si la discussion est fermée et qu'on ne le tient pas
function peutBouger() {
  return ranger.hidden && !attrape;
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
  // S'il est à gauche de l'écran, il part vers la droite (sinon il sortirait de l'écran)
  const versDroite = boutonRanger.classList.contains("a-gauche");
  const decalage = versDroite ? "decale-droite" : "decale";
  // À l'aller, il regarde où il va : retourné en miroir s'il va à gauche
  boutonRanger.classList.add(decalage);
  boutonRanger.classList.toggle("vers-gauche", !versDroite);
  await alterner(pas, 200, 8);
  if (!peutBouger()) {
    return;
  }
  // Il s'arrête, se tourne vers nous et réfléchit
  boutonRanger.classList.remove("vers-gauche");
  poseFlottant("pense");
  await pause(1500);
  if (!peutBouger()) {
    return;
  }
  // Au retour, il regarde dans l'autre sens
  boutonRanger.classList.remove(decalage);
  boutonRanger.classList.toggle("vers-gauche", versDroite);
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
      // Si on l'a attrapé pendant son action, c'est la chute qui gère ses poses
      if (!attrape) {
        boutonRanger.classList.remove("decale", "decale-droite", "rebond", "vers-gauche");
        poseFlottant("repos");
      }
    }
  }
}

// On ne bouge pas tout seul si la personne préfère moins de mouvement
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  vivre();
}

// ----- On peut attraper Sam avec la souris (ou le doigt) -----
const bulleSam = document.querySelector(".bulle-ranger");
const texteBulle = bulleSam.textContent;
let depart = null; // où on a appuyé sur Sam
let glisse = false; // vrai si on l'a vraiment déplacé (et pas juste cliqué)
let ancienX = 0;
let minuteurChoc;
// Les dernières positions de la souris, pour calculer la vitesse au moment du lâcher
let traces = [];
// Vrai pendant que Sam vole après avoir été lancé
let enVol = false;
// Change à chaque nouvelle chute : une ancienne chute (KO, relevé) s'arrête alors d'elle-même
let sequence = 0;

// Arrête tout ce que fait Sam (vol, KO, relevé) pour qu'on puisse le reprendre
function arreterChute() {
  sequence = sequence + 1;
  enVol = false;
  clearInterval(minuteurChoc);
  boutonRanger.classList.remove("ecrase", "releve", "attrape");
  boutonRanger.style.rotate = "";
}

// La fenêtre de discussion s'ouvre toujours au-dessus de Sam, sans sortir de l'écran
function placerFenetre() {
  if (ranger.hidden) {
    return;
  }
  const sam = boutonRanger.getBoundingClientRect();
  const largeur = ranger.offsetWidth;
  // centrée au-dessus de lui
  let gauche = sam.left + sam.width / 2 - largeur / 2;
  gauche = Math.min(Math.max(8, gauche), window.innerWidth - largeur - 8);
  // aussi haute que la place au-dessus de lui le permet (480 px au plus)
  const hauteur = Math.min(480, Math.max(220, sam.top - 18));
  let haut = sam.top - hauteur - 10;
  haut = Math.max(8, haut);
  ranger.style.left = gauche + "px";
  ranger.style.top = haut + "px";
  ranger.style.height = hauteur + "px";
  ranger.style.right = "auto";
  ranger.style.bottom = "auto";
}

// Place Sam (son coin en haut à gauche) sans qu'il sorte de l'écran
function placerSam(x, y) {
  const largeur = boutonRanger.offsetWidth;
  const hauteur = boutonRanger.offsetHeight;
  x = Math.min(Math.max(0, x), window.innerWidth - largeur);
  y = Math.min(Math.max(0, y), window.innerHeight - hauteur);
  boutonRanger.style.left = x + "px";
  boutonRanger.style.top = y + "px";
  boutonRanger.style.right = "auto";
  boutonRanger.style.bottom = "auto";
  // À gauche de l'écran, sa bulle passe de l'autre côté pour rester visible
  boutonRanger.classList.toggle("a-gauche", x + largeur / 2 < window.innerWidth / 2);
  // Si la discussion est ouverte, elle le suit
  placerFenetre();
}

// La hauteur du sol : tout en bas de l'écran
function hauteurSol() {
  return window.innerHeight - boutonRanger.offsetHeight - 6;
}

boutonRanger.addEventListener("pointerdown", function (event) {
  // seulement le bouton gauche de la souris (ou un doigt)
  if (event.button !== 0) {
    return;
  }
  // On peut le rattraper à tout moment : en plein vol, KO ou en train de se relever
  if (attrape) {
    boutonRanger.classList.remove("atterrit");
    arreterChute();
    attrape = false;
    poseFlottant("repos");
  }
  const cadre = boutonRanger.getBoundingClientRect();
  depart = { x: event.clientX, y: event.clientY, dx: event.clientX - cadre.left, dy: event.clientY - cadre.top };
  glisse = false;
  ancienX = event.clientX;
  traces = [];
  // Sam continue de suivre la souris même si elle sort de lui
  boutonRanger.setPointerCapture(event.pointerId);
});

// On l'attrape : il panique, se balance, et la bulle crie
function attraper() {
  glisse = true;
  attrape = true;
  boutonRanger.classList.remove("decale", "decale-droite", "rebond", "vers-gauche", "ecrase", "releve");
  boutonRanger.classList.add("attrape");
  bulleSam.textContent = anglais ? "Put me down!" : "Lâche-moi !";
  clearTimeout(minuteurFlottant);
  let image = 0;
  poseFlottant("choc1");
  minuteurChoc = setInterval(function () {
    image = image + 1;
    poseFlottant(image % 2 === 0 ? "choc1" : "choc2");
  }, 180);
}

boutonRanger.addEventListener("pointermove", function (event) {
  if (!depart) {
    return;
  }
  // Un tout petit mouvement compte encore comme un clic
  if (!glisse && Math.hypot(event.clientX - depart.x, event.clientY - depart.y) < 6) {
    return;
  }
  if (!glisse) {
    attraper();
  }
  placerSam(event.clientX - depart.dx, event.clientY - depart.dy);
  // On garde les dernières positions de la souris, pour connaître sa vitesse au moment du lâcher
  traces.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
  traces = traces.slice(-6);
  // Il penche dans le sens où on le tire, plus ou moins selon la vitesse
  const vitesse = event.clientX - ancienX;
  ancienX = event.clientX;
  boutonRanger.style.rotate = Math.max(-25, Math.min(25, -vitesse * 1.5)) + "deg";
});

// On le lâche : il tombe jusqu'en bas de l'écran
function lacher(event) {
  depart = null;
  if (!glisse) {
    // C'était un simple clic : il ouvre la discussion.
    // S'il était en l'air (rattrapé en plein vol), il retombe quand même
    const y = parseFloat(boutonRanger.style.top);
    if (boutonRanger.style.top !== "" && y < hauteurSol() - 1) {
      attrape = true;
      lancer(0, 0);
    }
    return;
  }
  clearInterval(minuteurChoc);
  boutonRanger.classList.remove("attrape");
  boutonRanger.style.rotate = "";
  poseFlottant("choc2");
  // Seule la force du tout dernier moment compte : les mouvements des 50 dernières
  // millisecondes avant le lâcher. Si la souris était arrêtée, il tombe tout droit.
  const recentes = traces.filter(function (trace) {
    return event.timeStamp - trace.t < 50;
  });
  let vx = 0;
  let vy = 0;
  if (recentes.length >= 2) {
    const premiere = recentes[0];
    const derniere = recentes[recentes.length - 1];
    const duree = Math.max(derniere.t - premiere.t, 1);
    // en pixels par image (une image dure environ 16 ms)
    vx = ((derniere.x - premiere.x) / duree) * 16;
    vy = ((derniere.y - premiere.y) / duree) * 16;
  }
  // On limite la force, pour qu'il ne parte pas trop vite
  vx = Math.max(-40, Math.min(40, vx));
  vy = Math.max(-40, Math.min(40, vy));
  lancer(vx, vy);
}

boutonRanger.addEventListener("pointerup", lacher);
boutonRanger.addEventListener("pointercancel", lacher);

// Le vol : Sam garde l'élan donné par la souris, la gravité le tire vers le bas,
// il rebondit sur les bords de l'écran et tourne sur lui-même pendant qu'il vole
function lancer(vx, vy) {
  let x = parseFloat(boutonRanger.style.left);
  let y = parseFloat(boutonRanger.style.top);
  let angle = 0;
  const maxX = window.innerWidth - boutonRanger.offsetWidth;
  enVol = true;
  function image() {
    // On l'a rattrapé : le vol s'arrête
    if (!enVol) {
      return;
    }
    vy = vy + 1.2; // la gravité
    vx = vx * 0.99; // l'air le freine un peu
    x = x + vx;
    y = y + vy;
    // Rebond sur les murs de gauche et de droite, et sur le plafond
    if (x < 0) {
      x = 0;
      vx = -vx * 0.6;
    }
    if (x > maxX) {
      x = maxX;
      vx = -vx * 0.6;
    }
    if (y < 0) {
      y = 0;
      vy = -vy * 0.5;
    }
    // Il tourne dans le sens où il part
    angle = angle + vx * 2;
    boutonRanger.style.rotate = angle + "deg";
    if (y >= hauteurSol()) {
      // Il touche le sol
      enVol = false;
      boutonRanger.style.rotate = "";
      placerSam(x, hauteurSol());
      // Tombé d'au plus la moitié de l'écran (et pas lancé fort de côté) : il se rattrape sur ses pieds.
      // Plus haut, il s'écrase KO. Vitesse d'une chute d'une demi-hauteur d'écran : racine(2 × gravité × hauteur)
      const vitesseMax = Math.sqrt(2 * 1.2 * (window.innerHeight / 2));
      if (vy < vitesseMax && Math.abs(vx) < 8) {
        retomberSurSesPieds();
      } else {
        ecraser();
      }
    } else {
      placerSam(x, y);
      requestAnimationFrame(image);
    }
  }
  requestAnimationFrame(image);
}

// Il se rattrape : il plie les genoux en touchant le sol, souffle, puis reprend sa place
async function retomberSurSesPieds() {
  const maSequence = ++sequence;
  bulleSam.textContent = texteBulle;
  sessionStorage.setItem("samX", parseFloat(boutonRanger.style.left));
  boutonRanger.classList.add("atterrit");
  poseFlottant("saut");
  await pause(350);
  if (maSequence !== sequence) {
    return;
  }
  boutonRanger.classList.remove("atterrit");
  poseFlottant("soulage");
  await pause(900);
  if (maSequence !== sequence) {
    return;
  }
  poseFlottant("repos");
  attrape = false;
}

// Il s'écrase couché par terre, KO, la jambe pliée qui tremble, les oiseaux tournent ;
// puis il se relève étourdi et soulagé
async function ecraser() {
  const maSequence = ++sequence;
  // Après chaque attente : si on l'a repris entre-temps, cette chute s'arrête
  const interrompu = function () {
    return maSequence !== sequence;
  };
  boutonRanger.classList.add("ecrase");
  bulleSam.textContent = texteBulle;
  // On retient seulement où il est tombé, pour le retrouver sur les autres pages
  sessionStorage.setItem("samX", parseFloat(boutonRanger.style.left));
  // Sa jambe pliée tremble : on alterne les deux poses KO
  for (let i = 0; i < 8; i++) {
    poseFlottant(i % 2 === 0 ? "ko2" : "ko1");
    await pause(i % 2 === 0 ? 350 : 150);
    if (interrompu()) {
      return;
    }
  }
  boutonRanger.classList.remove("ecrase");
  boutonRanger.classList.add("releve");
  poseFlottant("vertige");
  await pause(1200);
  if (interrompu()) {
    return;
  }
  boutonRanger.classList.remove("releve");
  poseFlottant("soulage");
  await pause(1200);
  if (interrompu()) {
    return;
  }
  poseFlottant("repos");
  attrape = false;
}

// Sur une autre page, Sam revient là où il est tombé
const samX = sessionStorage.getItem("samX");
if (samX !== null) {
  placerSam(Number(samX), hauteurSol());
}

// Si la fenêtre change de taille, Sam reste posé sur le sol, dans l'écran
window.addEventListener("resize", function () {
  if (boutonRanger.style.left !== "" && !attrape) {
    placerSam(parseFloat(boutonRanger.style.left), hauteurSol());
  }
  placerFenetre();
});

// Ouvre ou ferme la fenêtre
function afficherRanger(ouvert) {
  ranger.hidden = !ouvert;
  boutonRanger.setAttribute("aria-expanded", ouvert);
  placerFenetre();
  if (ouvert) {
    boutonRanger.classList.remove("decale", "decale-droite", "rebond", "vers-gauche");
    if (!attrape) {
      poseFlottant("repos");
    }
    changerPose("salut", 2500); // Sam salue quand on ouvre la fenêtre
    champQuestion.focus();
  } else {
    boutonRanger.focus();
  }
}

boutonRanger.addEventListener("click", function () {
  // Après l'avoir déplacé, le relâchement ne doit pas ouvrir la discussion
  if (glisse) {
    glisse = false;
    return;
  }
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
