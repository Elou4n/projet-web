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
