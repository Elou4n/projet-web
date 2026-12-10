// Le script de tout le site, chargé par chaque page avec defer.

// ----- Carrousel de la page Voyage -----

// On récupère toutes les photos et les deux flèches
const diapos = document.querySelectorAll(".diapo");
const precedent = document.querySelector("#precedent");
const suivant = document.querySelector("#suivant");

// Numéro de la photo affichée (la première porte le numéro 0)
let numero = 0;

// Cache la photo actuelle et montre la nouvelle
function montrerDiapo(nouveau) {
  diapos[numero].hidden = true;
  // Le reste de la division fait revenir au début après la dernière photo
  numero = (nouveau + diapos.length) % diapos.length;
  diapos[numero].hidden = false;
}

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
