/*
  StreamFlix + Pomfy Player
  Integração com a API de reprodução da Pomfy (https://api.pomfy.stream/).

  A Pomfy funciona apenas com IDs do TMDB, embutidos via <iframe>:
    Filme:  https://api.pomfy.stream/filme/{ID_TMDB}
    Série:  https://api.pomfy.stream/serie/{ID_TMDB}/{TEMPORADA}/{EPISODIO}

  Os itens vindos da TMDBAPI (js/api.js) já carregam "tmdbId" e "type"
  ("filme" ou "serie"), então basta repassá-los para o player.
*/

console.log("player.js carregou!");

const PomfyPlayer = (() => {
  const POMFY_BASE_URL = "https://api.pomfy.stream";

  let currentItem = null;
  let currentSeason = 1;
  let currentEpisode = 1;

  const els = () => ({
    overlay: document.getElementById("player-modal"),
    frame: document.getElementById("player-frame"),
    title: document.getElementById("player-title"),
    subtitle: document.getElementById("player-subtitle"),
    controls: document.getElementById("player-episode-controls"),
    seasonInput: document.getElementById("player-season"),
    episodeInput: document.getElementById("player-episode"),
    loadBtn: document.getElementById("player-load-ep"),
    errorBox: document.getElementById("player-error")
  });

  const isSerie = (item) => item.type === "serie";

  // A Pomfy aceita apenas uma hash por vez na URL (#eplist exibe o menu
  // de temporadas/episódios dentro do próprio player de séries).
  const buildUrl = (item, season, episode) => {
    if (isSerie(item)) {
      return `${POMFY_BASE_URL}/serie/${item.tmdbId}/${season}/${episode}#eplist`;
    }
    return `${POMFY_BASE_URL}/filme/${item.tmdbId}`;
  };

  const injectFrame = (url) => {
    const { frame, errorBox } = els();
    if (!frame) return;
    errorBox?.classList.add("hidden");
    frame.src = url;
  };

  const open = (item) => {
    if (!item) return;

    const { overlay, title, subtitle, controls, seasonInput, episodeInput, errorBox } = els();
    if (!overlay) {
      console.warn("Elemento #player-modal não encontrado nesta página.");
      return;
    }

    if (!item.tmdbId) {
      UI.showToast(
        "Esse conteúdo não possui um ID do TMDB cadastrado, então não pode ser reproduzido pela Pomfy.",
        "error"
      );
      return;
    }

    currentItem = item;
    currentSeason = 1;
    currentEpisode = 1;

    if (title) title.textContent = item.title || "Reproduzindo";
    if (subtitle) {
      subtitle.textContent = isSerie(item)
        ? `Série · T${currentSeason} E${currentEpisode}`
        : "Filme";
    }

    if (controls) controls.classList.toggle("hidden", !isSerie(item));
    if (seasonInput) seasonInput.value = currentSeason;
    if (episodeInput) episodeInput.value = currentEpisode;
    if (errorBox) errorBox.classList.add("hidden");

    injectFrame(buildUrl(item, currentSeason, currentEpisode));

    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const loadEpisode = () => {
    if (!currentItem || !isSerie(currentItem)) return;

    const { seasonInput, episodeInput, subtitle } = els();
    const season = Math.max(1, parseInt(seasonInput?.value, 10) || 1);
    const episode = Math.max(1, parseInt(episodeInput?.value, 10) || 1);

    currentSeason = season;
    currentEpisode = episode;

    if (subtitle) subtitle.textContent = `Série · T${season} E${episode}`;

    injectFrame(buildUrl(currentItem, season, episode));
  };

  const close = () => {
    const { overlay, frame } = els();
    if (!overlay) return;

    overlay.classList.remove("open");
    document.body.style.overflow = "";

    // Para a reprodução ao fechar, evitando áudio tocando em segundo plano.
    if (frame) frame.src = "";
    currentItem = null;
  };

  const setupModalEvents = () => {
    const { overlay, loadBtn } = els();
    if (!overlay || overlay.dataset.bound === "true") return;
    overlay.dataset.bound = "true";

    const closeBtn = document.getElementById("player-close");
    closeBtn?.addEventListener("click", close);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("open")) close();
    });

    loadBtn?.addEventListener("click", loadEpisode);

    const seasonInput = document.getElementById("player-season");
    const episodeInput = document.getElementById("player-episode");
    [seasonInput, episodeInput].forEach((input) => {
      input?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") loadEpisode();
      });
    });
  };

  document.addEventListener("DOMContentLoaded", setupModalEvents);

  return { open, close, loadEpisode };
})();
