// Envoi direct à une télé Google Cast (Chromecast, Google TV) : la télé ouvre elle-même l'écran du jeu.
// DashCast est un récepteur public qui ouvre une adresse web ; il évite d'inscrire un récepteur à nous.
const DASHCAST = "84912283";
const CHANNEL = "urn:x-cast:com.madmod.dashcast";

const script = (src) =>
  new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => ko(new Error(src));
    document.head.append(s);
  });

/** Chrome et Edge sur ordinateur ou Android seulement : Safari et l'iPhone ne savent pas envoyer à ces télés. */
export const canCast = () => Boolean(window.chrome) && /Chrome\//.test(navigator.userAgent) && !/CrKey|iPhone|iPad|TV/.test(navigator.userAgent);

let ready = null;
const prepare = () =>
  (ready ??= new Promise((ok, ko) => {
    const giveUp = setTimeout(() => ko(new Error("délai")), 8000);
    window.__onGCastApiAvailable = (available) => {
      if (!available) return ko(new Error("indisponible"));
      const { cast } = window.chrome;
      const config = new cast.ApiConfig(new cast.SessionRequest(DASHCAST), () => {}, () => {}, cast.AutoJoinPolicy.PAGE_SCOPED);
      cast.initialize(config, () => {
        clearTimeout(giveUp);
        ok(cast);
      }, ko);
    };
    script("https://www.gstatic.com/cv/js/sender/v1/cast_sender.js").catch(ko);
  }).catch((error) => {
    ready = null;
    throw error;
  }));

/** Renvoie true si la télé a reçu l'adresse, false si la personne a fermé le choix de la télé. */
export async function castTo(url) {
  const cast = await prepare();
  const session = await new Promise((ok, ko) => cast.requestSession(ok, ko)).catch((error) => {
    if (error?.code === "cancel") return null;
    throw error;
  });
  if (!session) return false;
  await new Promise((ok, ko) => session.sendMessage(CHANNEL, { url, force: true, reload: false, reload_time: 0 }, ok, ko));
  return true;
}

/** Ouvre l'écran télé en grand sur l'écran branché (câble, AirPlay). Renvoie false si la fenêtre est bloquée. */
export async function openOnScreen(path) {
  let place = "";
  try {
    const details = await window.getScreenDetails();
    const other = details.screens.find((s) => s !== details.currentScreen && !s.isInternal) || details.screens.find((s) => s !== details.currentScreen);
    if (other) place = `,left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight},fullscreen`;
  } catch {
    // Navigateur sans cette fonction, ou permission refusée : la fenêtre s'ouvre ici, à glisser sur la télé.
  }
  return Boolean(window.open(path, "taha-tele", `popup${place}`));
}

/** Côté télé : sans récepteur actif ni média, le Chromecast ferme la page au bout de quelques minutes. */
export async function keepReceiver() {
  if (!/CrKey/.test(navigator.userAgent)) return;
  await script("https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js");
  const { framework } = window.cast;
  const context = framework.CastReceiverContext.getInstance();
  const player = document.createElement("cast-media-player");
  player.style.display = "none";
  document.body.append(player);
  const still = () => {
    const load = new framework.messages.LoadRequestData();
    load.autoplay = true;
    load.requestId = 0;
    load.media = new framework.messages.MediaInformation();
    Object.assign(load.media, { contentId: `${location.origin}/icons/icone-512.png`, contentType: "image/png", streamType: framework.messages.StreamType.NONE });
    context.getPlayerManager().load(load);
  };
  context.addEventListener(framework.system.EventType.READY, () => {
    still();
    setInterval(still, 9 * 60e3);
  });
  const options = new framework.CastReceiverOptions();
  options.disableIdleTimeout = true;
  context.start(options);
}
