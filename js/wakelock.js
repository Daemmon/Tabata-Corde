/* =========================================================
   TABATA CORDE — js/wakelock.js
   ---------------------------------------------------------
   Module « Tabata.wakelock » : empêche l'écran de se mettre
   en veille pendant la séance (API « Screen Wake Lock »).

   Disponible sur :
   - Android (Chrome, Edge, Firefox récent, Samsung Internet)
   - iPhone / iPad : Safari à partir d'iOS 16.4 ; pour une
     application installée sur l'écran d'accueil, à partir
     d'iOS 18.4 seulement.
   Si l'API n'existe pas, ce module ne fait simplement rien.

   API publique :
     Tabata.wakelock.request()  → demande de garder l'écran allumé
     Tabata.wakelock.release()  → rend la main au système
   ========================================================= */

(function () {
  "use strict";

  const Tabata = window.Tabata;

  // Verrou actuellement détenu (null si aucun)
  let sentinel = null;

  // Le chronomètre a-t-il besoin du verrou en ce moment ?
  let wanted = false;

  // Une demande est-elle déjà en cours ? (évite les demandes en double)
  let pending = false;


  /* -------------------------------------------------------
     Obtient le verrou auprès du navigateur.
     Un refus (économie d'énergie, batterie faible…) n'est pas
     grave : la séance continue, l'écran pourra simplement
     s'éteindre.
     ------------------------------------------------------- */
  async function acquire() {
    if (!("wakeLock" in navigator) || sentinel || pending) {
      return;
    }

    pending = true;

    try {
      sentinel = await navigator.wakeLock.request("screen");

      // Le système peut retirer le verrou de lui-même
      // (changement d'onglet, verrouillage de l'écran…)
      sentinel.addEventListener("release", () => {
        sentinel = null;
      });
    } catch (error) {
      /* ignoré : voir commentaire ci-dessus */
    }

    pending = false;

    // La séance s'est arrêtée pendant la demande : on rend le verrou
    if (!wanted) {
      release();
    }
  }


  /* -------------------------------------------------------
     Demande de garder l'écran allumé (début de séance)
     ------------------------------------------------------- */
  function request() {
    wanted = true;
    acquire();
  }


  /* -------------------------------------------------------
     Rend le verrou (pause, réinitialisation, fin de séance)
     ------------------------------------------------------- */
  function release() {
    wanted = false;

    if (sentinel) {
      sentinel.release().catch(() => { /* ignoré */ });
      sentinel = null;
    }
  }


  /* -------------------------------------------------------
     Le navigateur retire automatiquement le verrou quand la
     page passe en arrière-plan. Au retour, si la séance est
     toujours en cours, on le redemande.
     ------------------------------------------------------- */
  document.addEventListener("visibilitychange", () => {
    if (wanted && document.visibilityState === "visible") {
      acquire();
    }
  });


  Tabata.wakelock = { request, release };

})();
