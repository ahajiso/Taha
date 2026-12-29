import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Globe2,
  MessageCircle,
  Palette,
  LayoutGrid,
  Map,
  Award,
  Settings2,
  Star,
  Clock3,
  Check,
  X,
  Volume2,
  ChevronRight,
  LockKeyhole,
  Sprout,
  Flag,
  Compass,
  Trophy,
  Download,
  Upload,
  Pencil,
  Leaf,
  Menu,
  CheckCircle2,
  RotateCcw,
  CircleHelp,
} from "lucide-react";
import { subjects, missions, years } from "./data.js";
import {
  validateProgress,
  scoreAttempt,
  attemptMission,
  starsFor,
  missionStats,
  totalStars,
  completedCount,
  getBadges,
} from "./progress.js";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/nunito";
import "./styles.css";
import "./activities.css";
import "./gentle.css";
import "./fun.css";
import { GentleHome } from "./GentleHome.jsx";
import { GentleSession } from "./GentleSession.jsx";
import { Builder } from "./construction.jsx";
import { say, hush } from "./voix.js";
import { MAX_NAME, peopleOf, questionWithNames, sameNames, withNames } from "./prenoms.js";
import { useProgress } from "./useProgress.js";
import { InstallPanel, askLogin, useAppUpdates } from "./installation.jsx";
import {
  ActivityAnswer,
  ScienceLesson,
  SharingBoard,
} from "./ActivityControls.jsx";
import { needsResponse, assessedQuestions } from "./responses.js";
import { DAILY_ID, skillSummary, dayKey } from "./daily.js";
import { questionBank } from "./questionBank.js";
import { DailyAdventure, LearningArt, QuestPath } from "./LearningArt.jsx";

const icons = {
  book: BookOpen,
  math: Calculator,
  globe: Globe2,
  chat: MessageCircle,
  palette: Palette,
  flag: Flag,
  compass: Compass,
  trophy: Trophy,
  star: Star,
};
function Icon({ name, ...props }) {
  const Component = icons[name] || Sprout;
  return <Component {...props} />;
}
function Fox({ small = false }) {
  return (
    <svg
      viewBox="0 0 140 150"
      fill="none"
      aria-hidden="true"
      className={small ? "fox small" : "fox"}
    >
      <path
        d="M25 65 18 13 60 41M115 65l7-52-42 28"
        fill="#E49153"
        stroke="#76442C"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m28 51-4-27 25 23m63 4 4-27-25 23" fill="#F7CEAB" />
      <path
        d="M21 76c0-32 98-44 98 0 0 34-27 56-49 56S21 110 21 76Z"
        fill="#E9995B"
      />
      <path
        d="M22 80c15-7 39 8 48 24 10-16 32-31 48-24-6 30-28 52-48 52S28 110 22 80Z"
        fill="#FFF5DE"
      />
      <path
        d="M48 74c3-5 8-5 11 0m22 0c3-5 8-5 11 0"
        stroke="#493C31"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx="70" cy="104" rx="6" ry="4" fill="#493C31" />
      <path
        d="M70 108v6m-7 0c4 4 10 4 14 0"
        stroke="#493C31"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="39" cy="88" rx="7" ry="4" fill="#ECA582" />
      <ellipse cx="101" cy="88" rx="7" ry="4" fill="#ECA582" />
      <path
        d="m49 129 21 11 22-11"
        stroke="#4D7453"
        strokeWidth="9"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 440 310"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="326" cy="69" r="28" fill="#EFCE7D" />
      <path
        d="M217 108c9-10 23-10 31 0m108 0c8-9 19-9 27 0"
        stroke="#738C78"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m121 192 92-132 95 134" fill="#C3CEB2" />
      <path d="m182 104 31-44 35 49-21-8-14 10-15-10-16 3Z" fill="#F4F1DA" />
      <path d="m250 200 77-112 85 127" fill="#A3B8A0" />
      <path d="m307 117 20-29 24 33-16-6-8 6-11-7-9 3Z" fill="#EDF0D9" />
      <path
        d="M0 247c57-100 132-94 211-34 77-84 164-58 229-8v105H0Z"
        fill="#8FAE89"
      />
      <path
        d="M0 266c96-76 180 2 259-44 62-35 119-17 181 1v87H0Z"
        fill="#62866B"
      />
      <path
        d="M293 211c-25 21-49 24-42 40 9 16 68 20 53 59h-78c59-39-29-42-3-69 10-11 50-20 70-30Z"
        fill="#D6D4A5"
      />
      <path
        d="M379 222V118m0 2-35 67h70l-35-67Zm0 30-45 71h90l-45-71Z"
        fill="#365E49"
        stroke="#365E49"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M92 251v-83m0-18-33 57h66l-33-57Zm0 31-43 63h86l-43-63Z"
        fill="#496E50"
        stroke="#496E50"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M157 267v-39m0-20-26 47h52l-26-47Z" fill="#365E49" />
      <path
        d="m36 277 3-11m-3 11-8-6m336 6 4-12m-4 12-7-5"
        stroke="#C6CE9A"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="333" cy="265" r="3" fill="#E5C677" />
      <circle cx="185" cy="285" r="3" fill="#E5C677" />
      <path d="M7 207c10-6 14-15 11-28-12 2-16 13-11 28Z" fill="#A6B18A" />
      <path d="M13 222c-1-13 6-19 17-19 0 12-6 18-17 19Z" fill="#A6B18A" />
    </svg>
  );
}
function Stars({ count = 0 }) {
  return (
    <span className="stars" aria-label={`${count} étoiles sur 3`}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={16}
          fill={count >= i ? "currentColor" : "none"}
          className={count >= i ? "" : "empty"}
        />
      ))}
    </span>
  );
}
function App() {
  const {
    progress,
    ready,
    status,
    warning: storageWarning,
    legacy,
    pendingCount,
    revision,
    needsLogin,
    saveAttempt,
    saveConstruction,
    startDaily,
    startAtelier,
    setFoundationLevel,
    rename,
    replace,
    migrate,
    retry,
  } = useProgress();
  const [advanced, updateAdvanced] = useState(() => {
    try {
      return sessionStorage.getItem("taha-parent-view") === "advanced";
    } catch {
      return false;
    }
  });
  const setAdvanced = (value) => {
    updateAdvanced(value);
    try {
      sessionStorage.setItem("taha-parent-view", value ? "advanced" : "child");
    } catch {}
  };
  async function openAtelier(theme) {
    if (dailyBusy) return;
    setDailyBusy(true);
    try {
      setActiveMission(await startAtelier(theme));
    } catch (error) {
      setNotice(error.message);
    } finally {
      setDailyBusy(false);
    }
  }
  const [dailyBusy, setDailyBusy] = useState(false);
  async function openDaily(extra = false) {
    if (dailyBusy) return;
    setDailyBusy(true);
    try {
      setActiveMission(await startDaily(extra));
    } catch (error) {
      setNotice(error.message);
    } finally {
      setDailyBusy(false);
    }
  }
  const [page, setPage] = useState("home");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [activeMission, setActiveMission] = useState(null);
  const [building, setBuilding] = useState(null);
  const [modal, setModal] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const importRef = useRef(null);
  // Rien à perdre : ni activité, ni fenêtre ouverte, ni séance en attente d'enregistrement.
  const idle = !activeMission && !building && !modal && !pendingCount;
  useAppUpdates(idle);
  useEffect(() => {
    if (needsLogin && !activeMission && !building && !modal) askLogin();
  }, [needsLogin, activeMission, building, modal]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(timer);
  }, [notice]);
  const attempts = progress.attempts;
  const people = peopleOf(progress);
  const completed = completedCount(attempts);
  const stars = totalStars(attempts);
  const badges = getBadges(attempts);
  const nextMission =
    missions.find((m) => !attempts.some((a) => a.missionId === m.id)) ||
    missions[0];
  const navigate = (destination, filter = "all") => {
    setAdvanced(destination !== "home");
    setPage(destination);
    setSubjectFilter(filter);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };
  function exportProgress() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(progress, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `explorateurs-${progress.name.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice("La sauvegarde a été téléchargée. Gardez-la précieusement !");
  }
  async function importProgress(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 32 * 1024 * 1024)
        throw new Error("Ce fichier est trop volumineux.");
      const data = validateProgress(JSON.parse(await file.text()));
      setModal({ type: "import", data, revision });
    } catch (error) {
      setNotice(
        error instanceof SyntaxError
          ? "Ce fichier JSON est illisible."
          : error.message,
      );
    }
  }
  if (!ready)
    return (
      <div className="loading-screen" role="status">
        <Sprout size={36} />
        <h1>Ton carnet arrive…</h1>
        <p>On retrouve tes dernières découvertes.</p>
      </div>
    );
  if (!advanced && page !== "parent")
    return (
      <GentleHome
        progress={progress}
        onOpen={openAtelier}
        onBuild={setBuilding}
        onParent={() => setPage("parent")}
        busy={dailyBusy}
        status={status}
        pendingCount={pendingCount}
        warning={storageWarning}
        notice={notice}
      >
        {activeMission && (
          <GentleSession
            key={activeMission.questionIds[0]}
            mission={activeMission}
            attempts={attempts}
            onFinish={saveAttempt}
            constructions={progress.constructions}
            onBuild={(box) => {
              setActiveMission(null);
              setBuilding(box);
            }}
            onClose={() => setActiveMission(null)}
          />
        )}
        {building && (
          <Builder
            box={building}
            onBuilt={saveConstruction}
            onClose={() => setBuilding(null)}
          />
        )}
      </GentleHome>
    );
  return (
    <div className="app-shell">
      <button
        className="mobile-menu icon-button"
        aria-label="Ouvrir le menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <Menu />
      </button>
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("home");
          }}
        >
          <span className="brand-symbol">
            <Sprout size={28} />
          </span>
          <span>
            les petits
            <br />
            <strong>
              explorateurs<span className="brand-dot">.</span>
            </strong>
          </span>
        </a>
        <div className="profile">
          <div className="avatar">
            <Fox small />
          </div>
          <div>
            <strong>{progress.name}</strong>
            <span>Explorateur en herbe</span>
          </div>
          <button
            className="icon-button"
            aria-label="Modifier le prénom"
            onClick={() => setModal({ type: "name" })}
          >
            <Pencil size={14} />
          </button>
        </div>
        <div className="year-indicator">
          <span className="year-dot" /> Mon année de CP <span>2026 – 2027</span>
        </div>
        <div className="nav-label">MON PETIT UNIVERS</div>
        <nav aria-label="Navigation principale">
          {[
            ["home", LayoutGrid, "Mon tableau de bord"],
            ["missions", BookOpen, "Mes matières"],
            ["journey", Map, "Mon parcours"],
            ["badges", Award, "Mes récompenses"],
          ].map(([id, Glyph, label]) => (
            <button
              key={id}
              aria-label={label}
              aria-current={page === id ? "page" : undefined}
              className={`nav-item ${page === id ? "active" : ""}`}
              onClick={() => navigate(id)}
            >
              <Glyph size={19} />
              {label}
              {id === "badges" && badges.some((b) => b.unlocked) && (
                <span className="nav-count">
                  {badges.filter((b) => b.unlocked).length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="growth-card">
            <span className="growth-icon">
              <Leaf size={22} />
            </span>
            <strong>Un petit pas chaque jour.</strong>
            <p>
              Les grandes aventures
              <br />
              commencent tout doucement.
            </p>
            <span className="growth-decoration">✧</span>
          </div>
          <button
            className={`nav-item parent-link ${page === "parent" ? "active" : ""}`}
            onClick={() => navigate("parent")}
          >
            <Settings2 size={18} /> Espace parent <ChevronRight size={15} />
          </button>
          <div className="sidebar-footer">
            Fait pour apprendre en s’amusant <span>♡</span>
          </div>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div className="breadcrumb">
            Mon aventure <ChevronRight size={14} />
            <strong>
              {
                {
                  home: "Tableau de bord",
                  missions: "Mes matières",
                  journey: "Mon parcours",
                  badges: "Mes récompenses",
                  parent: "Espace parent",
                }[page]
              }
            </strong>
          </div>
          <div className="topbar-right">
            <span className="class-chip">
              CP <span>•</span> Cycle 2
            </span>
            <button
              className="star-wallet"
              onClick={() => navigate("badges")}
              aria-label={`${stars} étoiles, voir mes récompenses`}
            >
              <Star size={17} fill="currentColor" />
              {stars}
              <span>étoiles</span>
            </button>
          </div>
        </header>
        <div className="main-content">
          {status === "offline" && (
            <div className="warning" role="alert">
              Le carnet est temporairement inaccessible.{" "}
              {pendingCount
                ? `${pendingCount} session(s) attendent l’enregistrement. Gardez cet appareil pour la reprise ou exportez le carnet.`
                : "Les derniers progrès reçus sont affichés."}{" "}
              <button className="text-button" onClick={retry}>
                Réessayer
              </button>
            </div>
          )}
          {legacy?.attempts.length > 0 && (
            <div className="migration-banner">
              <div>
                <strong>Un ancien carnet est présent sur cet appareil</strong>
                <p>
                  {legacy.attempts.length} session(s) peuvent être ajoutées au
                  carnet partagé, sans remplacer les progrès existants.
                </p>
              </div>
              <button className="button secondary" onClick={migrate}>
                Récupérer mes progrès
              </button>
            </div>
          )}
          {storageWarning && (
            <div className="warning" role="alert">
              {storageWarning}
            </div>
          )}
          {page === "home" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    PRÊT POUR UNE NOUVELLE AVENTURE ?
                  </div>
                  <h1>
                    Bonjour {progress.name}{" "}
                    <span className="greeting-sun">☀</span>
                  </h1>
                  <p>Un peu de curiosité, beaucoup de découvertes.</p>
                </div>
                <div className="day-note">
                  <span className="tiny-leaf">
                    <Leaf size={16} />
                  </span>{" "}
                  À ton rythme, chaque jour
                </div>
              </div>
              <DailyAdventure
                name={progress.name}
                attempts={attempts}
                onStart={openDaily}
                busy={dailyBusy}
              />
              <section className="hero">
                <div className="hero-copy">
                  <span className="hero-label">
                    <span /> L’AVENTURE COMMENCE AU CP
                  </span>
                  <h2>
                    Les petites découvertes
                    <br />
                    font les <em>grands explorateurs.</em>
                  </h2>
                  <p>
                    Des mots à apprivoiser, des nombres à explorer…
                    <br />
                    Une nouvelle mission t’attend !
                  </p>
                  <button
                    className="button primary"
                    onClick={() => setActiveMission(nextMission)}
                  >
                    C’est parti ! <ArrowRight size={18} />
                  </button>
                  <span className="hero-footnote">
                    <Clock3 size={13} /> Quelques minutes pour apprendre et
                    s’amuser
                  </span>
                </div>
                <div className="hero-art">
                  <Landscape />
                  <div className="hero-fox">
                    <Fox />
                  </div>
                  <div className="adventure-sticker">
                    <Compass size={20} />
                    <span>
                      Chaque jour,
                      <br />
                      <strong>je grandis !</strong>
                    </span>
                  </div>
                </div>
              </section>
              <div className="stats-grid">
                <Stat
                  icon={<Star />}
                  color="gold"
                  value={stars}
                  label="Étoiles récoltées"
                  detail="Chaque effort compte"
                />
                <Stat
                  icon={<Flag />}
                  color="green"
                  value={
                    completed +
                    new Set(
                      attempts
                        .filter((a) => a.missionId === DAILY_ID)
                        .map((a) => `${a.day}:${a.round}`),
                    ).size
                  }
                  label="Aventures accomplies"
                  detail={`${missions.length} aventures à explorer`}
                />
                <Stat
                  icon={<Award />}
                  color="purple"
                  value={badges.filter((b) => b.unlocked).length}
                  label="Badges débloqués"
                  detail="De quoi être fier de toi !"
                />
              </div>
              <SectionHeading
                eyebrow="LE PLAISIR D’APPRENDRE"
                title="Qu’est-ce qu’on explore ?"
                action="Toutes les matières"
                onClick={() => navigate("missions")}
              />
              <div className="subject-grid">
                {subjects.map((subject) => (
                  <SubjectCard
                    key={subject.id}
                    subject={subject}
                    attempts={attempts}
                    onClick={() => navigate("missions", subject.id)}
                  />
                ))}
              </div>
              <div className="bottom-grid">
                <section className="next-adventure">
                  <div className="section-heading compact">
                    <div>
                      <h2>Ta prochaine petite mission</h2>
                      <p>Une découverte à la fois, tu vas loin.</p>
                    </div>
                    <span className="little-spark">✧</span>
                  </div>
                  <MissionCard
                    mission={nextMission}
                    attempts={attempts}
                    onStart={() => setActiveMission(nextMission)}
                    featured
                  />
                </section>
                <section className="journey-preview">
                  <div>
                    <span className="eyebrow">UNE BELLE HISTOIRE À ÉCRIRE</span>
                    <h2>
                      Aujourd’hui le CP.
                      <br />
                      Demain, encore plus loin.
                    </h2>
                    <p>Ton carnet de découvertes grandit avec toi.</p>
                    <button
                      className="text-button"
                      onClick={() => navigate("journey")}
                    >
                      Voir mon parcours <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="mini-journey">
                    <span className="current">CP</span>
                    <i />
                    <span>CE1</span>
                    <i />
                    <span>CE2</span>
                    <i />
                    <span>…</span>
                  </div>
                </section>
              </div>
            </>
          )}
          {page === "missions" && (
            <>
              <PageTitle
                eyebrow="UN MONDE DE DÉCOUVERTES"
                title="Mes matières"
                description="Choisis ce qui éveille ta curiosité. Tu peux rejouer autant que tu veux."
              />
              <div className="filters" aria-label="Filtrer les matières">
                <button
                  className={subjectFilter === "all" ? "selected" : ""}
                  onClick={() => setSubjectFilter("all")}
                >
                  Tout explorer
                </button>
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    className={subjectFilter === s.id ? "selected" : ""}
                    onClick={() => setSubjectFilter(s.id)}
                  >
                    <Icon name={s.icon} size={16} />
                    {s.name}
                  </button>
                ))}
              </div>
              {subjects
                .filter(
                  (s) => subjectFilter === "all" || subjectFilter === s.id,
                )
                .map((s) => (
                  <section className="mission-section" key={s.id}>
                    <div className="subject-section-title">
                      <span className={`subject-icon ${s.color}`}>
                        <Icon name={s.icon} />
                      </span>
                      <div>
                        <h2>{s.name}</h2>
                        <p>{s.description}</p>
                      </div>
                    </div>
                    <div className="mission-grid">
                      {missions
                        .filter((m) => m.subject === s.id)
                        .map((m) => (
                          <MissionCard
                            key={m.id}
                            mission={m}
                            attempts={attempts}
                            onStart={() => setActiveMission(m)}
                          />
                        ))}
                    </div>
                  </section>
                ))}
            </>
          )}
          {page === "journey" && (
            <>
              <PageTitle
                eyebrow="CHAQUE ANNÉE, JE GRANDIS"
                title="Mon parcours d’explorateur"
                description="Tes découvertes d’aujourd’hui sont le début d’une grande aventure."
              />
              <div className="year-path">
                {years.map((year, index) => (
                  <div
                    key={year}
                    className={`year-step ${index === 0 ? "current" : ""}`}
                  >
                    <div className="year-circle">
                      {index === 0 ? <Sprout /> : <LockKeyhole size={20} />}
                    </div>
                    <h2>{year}</h2>
                    <span>
                      {index === 0 ? "Mon aventure actuelle" : "À venir"}
                    </span>
                  </div>
                ))}
              </div>
              <section className="panel">
                <div className="section-heading">
                  <div>
                    <h2>Mon carnet de CP</h2>
                    <p>
                      {completed} missions découvertes sur {missions.length}.
                      Chaque tentative te fait avancer.
                    </p>
                  </div>
                  <span className="pill">
                    {Math.round((completed / missions.length) * 100)} % exploré
                  </span>
                </div>
                <div className="wide-progress">
                  <span
                    style={{ width: `${(completed / missions.length) * 100}%` }}
                  />
                </div>
                <div className="skills-list">
                  {subjects.map((s) => {
                    const ms = missions.filter((m) => m.subject === s.id);
                    return (
                      <div key={s.id}>
                        <span className={`subject-icon ${s.color}`}>
                          <Icon name={s.icon} size={21} />
                        </span>
                        <div>
                          <strong>{s.name}</strong>
                          <span>
                            {
                              ms.filter(
                                (m) => missionStats(attempts, m.id).count > 0,
                              ).length
                            }{" "}
                            / {ms.length} missions explorées
                          </span>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => navigate("missions", s.id)}
                        >
                          Explorer <ArrowRight size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
              <p className="helper-note">
                <CircleHelp size={16} /> Le CP est disponible. Les activités des
                années suivantes seront ajoutées au fil du développement.
              </p>
            </>
          )}
          {page === "badges" && (
            <>
              <PageTitle
                eyebrow="CHAQUE EFFORT EST UNE VICTOIRE"
                title="Mes petits trésors"
                description="Des étoiles et des souvenirs de tout ce que tu as appris."
              />
              <div className="rewards-banner">
                <div className="reward-star">
                  <Star size={40} fill="currentColor" />
                </div>
                <div>
                  <h2>{stars} étoiles dans ta collection</h2>
                  <p>
                    Rejoue les missions pour gagner jusqu’à 3 étoiles par
                    mission.
                  </p>
                </div>
                <span className="rewards-total">
                  {stars}
                  <small> étoiles</small>
                </span>
              </div>
              <div className="badge-grid">
                {badges.map((b) => (
                  <article
                    className={`badge-card ${b.unlocked ? "unlocked" : ""}`}
                    key={b.id}
                  >
                    <div className="badge-medal">
                      <Icon name={b.icon} size={34} />
                    </div>
                    <span className="badge-status">
                      {b.unlocked ? (
                        <>
                          <Check size={14} /> Bravo, tu l’as gagné !
                        </>
                      ) : (
                        <>
                          <LockKeyhole size={13} /> À découvrir
                        </>
                      )}
                    </span>
                    <h2>{b.name}</h2>
                    <p>{b.description}</p>
                  </article>
                ))}
              </div>
              <section className="panel">
                <h2>Comment gagner des étoiles ?</h2>
                <p>
                  Termine une mission pour gagner une étoile. Réponds
                  correctement à au moins la moitié des questions pour en gagner
                  deux, et à toutes les questions pour en gagner trois. Ton
                  meilleur résultat est conservé.
                </p>
              </section>
            </>
          )}
          {page === "parent" && (
            <>
              <PageTitle
                eyebrow="GRANDIR, ENSEMBLE"
                title={`Les progrès de ${progress.name}`}
                description="Un regard bienveillant sur ses découvertes, à son rythme."
              />
              <section className="panel">
                <h2>Le point de départ de {progress.name}</h2>
                <p>
                  Le palier ne change pas automatiquement. Observe ce qui est
                  facile pour {people[0].feminine ? "elle" : "lui"}, puis choisis tranquillement.
                </p>
                <div className="parent-levels">
                  {[
                    [1, "Départ", "Nombres jusqu’à 10 · syllabes simples, sons ou, on, ch"],
                    [
                      2,
                      "Je prends confiance",
                      "Nombres jusqu’à 39 · syllabes avec eau, an, ai, au",
                    ],
                    [
                      3,
                      "Je poursuis",
                      "Nombres jusqu’à 69 · sons oi, in, gn et mots longs",
                    ],
                  ].map(([level, label, detail]) => (
                    <button
                      key={level}
                      aria-pressed={(progress.foundationLevel || 1) === level}
                      onClick={async () => {
                        try {
                          await setFoundationLevel(level);
                        } catch (error) {
                          setNotice(error.message);
                        }
                      }}
                    >
                      <strong>{label}</strong>
                      <span>{detail}</span>
                    </button>
                  ))}
                </div>
                <p className="small-note">
                  Inspiration : manipulation, présentation courte et contrôle de
                  l’erreur. Les activités à l’écran accompagnent les objets et
                  le papier ; elles ne constituent pas une méthode Montessori
                  certifiée.
                </p>
                <button
                  className="button secondary"
                  onClick={() => {
                    setAdvanced(true);
                    setPage("home");
                  }}
                >
                  Parcours précédents (parent)
                </button>
              </section>
              <NamesPanel
                key={JSON.stringify(people)}
                people={people}
                onSave={async ([child, ...friends]) => {
                  await rename({ ...child, friends });
                  setNotice("Les prénoms sont enregistrés.");
                }}
              />
              <InstallPanel />
              <div className="parent-intro">
                <Sprout size={23} />
                <p>
                  Ce carnet suit les activités réalisées ici. Il aide à repérer
                  les notions à revoir ensemble et ne remplace pas les
                  évaluations de l’enseignant.
                </p>
              </div>
              <div className="stats-grid">
                <Stat
                  icon={<Flag />}
                  color="green"
                  value={attempts.length}
                  label="Sessions terminées"
                  detail={`${completed} missions différentes`}
                />
                <Stat
                  icon={<Star />}
                  color="gold"
                  value={stars}
                  label="Étoiles récoltées"
                  detail="Meilleur score de chaque mission"
                />
                <Stat
                  icon={<BookOpen />}
                  color="purple"
                  value={attempts.reduce((n, a) => n + a.answers.length, 0)}
                  label="Questions explorées"
                  detail="Toutes les sessions confondues"
                />
              </div>
              <section className="panel daily-parent">
                <span className="eyebrow">UN PEU CHAQUE JOUR</span>
                <h2>L’entraînement quotidien</h2>
                <p>
                  {attempts.filter((a) => a.missionId === DAILY_ID).length}{" "}
                  activité(s) terminée(s). Les ateliers du nouvel accueil
                  suivent le palier choisi ci-dessus. Les parcours précédents
                  proposent aussi des séances mêlant français, maths et
                  découverte, avec leur ancien ajustement de difficulté. Les
                  observations ci-dessous portent sur les 12 dernières activités
                  de chaque notion.
                </p>
                <div className="skill-table">
                  {skillSummary(attempts).map((stat) => (
                    <div className="skill-row" key={stat.id}>
                      <div>
                        <strong>{stat.label}</strong>
                        <span>
                          {stat.seen
                            ? `${stat.correct} bonnes réponses sur les ${stat.seen} dernières questions corrigées`
                            : stat.practiceCount
                              ? `${stat.practiceCount} manipulation(s), dont ${stat.independentCount} sans nouvel indice`
                              : stat.productionCount
                                ? `${stat.productionCount} phrase(s) inventée(s) à relire ensemble`
                                : "Pas encore exploré"}
                        </span>
                        {!!stat.seen && !!stat.practiceCount && (
                          <span>{`${stat.practiceCount} manipulation(s), dont ${stat.independentCount} sans nouvel indice`}</span>
                        )}
                        {!!stat.seen && !!stat.productionCount && (
                          <span>{`${stat.productionCount} phrase(s) inventée(s) à relire ensemble`}</span>
                        )}
                      </div>
                      <span
                        className={`skill-status ${stat.seen && stat.ratio < 0.65 ? "practiced" : stat.seen ? "mastered" : ""}`}
                      >
                        {stat.seen
                          ? stat.ratio < 0.65
                            ? "À revoir ensemble"
                            : "En progression"
                          : stat.practiceCount
                            ? "Manipulation explorée"
                            : stat.productionCount
                              ? "Création libre"
                              : "À découvrir"}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="small-note">
                  Les propositions du jour sont partagées entre les appareils.
                  Elles varient au changement de date, à l’heure de Paris, et
                  reviennent pour permettre la répétition. Chaque atelier
                  terminé est enregistré séparément ; un essai interrompu ne
                  l’est pas.
                </p>
              </section>
              <section className="panel writing-portfolio">
                <span className="eyebrow">SES MOTS, SES IDÉES</span>
                <h2>Le petit carnet d’écriture</h2>
                <p>
                  Les dernières productions sont conservées avec les séances.
                  Les phrases inventées ne sont pas notées automatiquement :
                  relisez-les ensemble.
                </p>
                {attempts
                  .flatMap((a) =>
                    attemptMission(a).questions.map((q, i) => ({
                      q,
                      response: a.responses?.[i],
                      date: a.date,
                      id: `${a.id}-${i}`,
                    })),
                  )
                  .filter(
                    (item) => item.q.skill === "ecriture" && item.response,
                  )
                  .slice(-12)
                  .reverse()
                  .map((item) => (
                    <article className="writing-entry" key={item.id}>
                      <span>
                        {item.q.mode === "creative"
                          ? "✨ Phrase inventée · à relire ensemble"
                          : "✏️ Écriture guidée"}{" "}
                        ·{" "}
                        {new Intl.DateTimeFormat("fr-FR", {
                          dateStyle: "medium",
                        }).format(new Date(item.date))}
                      </span>
                      <p>{withNames(item.q.prompt, people)}</p>
                      <blockquote>{item.response}</blockquote>
                      {item.q.mode !== "creative" && (
                        <small>Modèle : {item.q.options[item.q.answer]}</small>
                      )}
                    </article>
                  ))}
                {!attempts.some((a) =>
                  attemptMission(a).questions.some(
                    (q, i) => q.skill === "ecriture" && a.responses?.[i],
                  ),
                ) && (
                  <p className="small-note">
                    Les premiers mots écrits et les petites histoires
                    apparaîtront ici.
                  </p>
                )}
              </section>
              <section className="panel">
                <h2>Les notions, matière par matière</h2>
                <div className="skill-table">
                  {missions.map((m) => {
                    const stat = missionStats(attempts, m.id);
                    return (
                      <div className="skill-row" key={m.id}>
                        <div>
                          <strong>{m.skill}</strong>
                          <span>
                            {subjects.find((s) => s.id === m.subject).name}
                          </span>
                        </div>
                        <span
                          className={`skill-status ${stat.count ? (stat.best === m.questions.length ? "mastered" : "practiced") : ""}`}
                        >
                          {stat.count
                            ? stat.best === m.questions.length
                              ? "Tout juste une fois"
                              : "À consolider"
                            : "À découvrir"}
                        </span>
                        <span className="skill-score">
                          {stat.count
                            ? `${stat.best} / ${m.questions.length}`
                            : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="small-note">
                  Les résultats affichent la meilleure session terminée, sans
                  garantir une maîtrise durable.
                </p>
              </section>
              <section className="panel">
                <div className="section-heading">
                  <div>
                    <h2>Les dernières aventures</h2>
                    <p>Les 10 dernières sessions terminées.</p>
                  </div>
                </div>
                {attempts.length ? (
                  <div className="history-list">
                    {[...attempts]
                      .reverse()
                      .slice(0, 10)
                      .map((a) => (
                        <div key={a.id}>
                          <span className="history-check">
                            <Check size={17} />
                          </span>
                          <div>
                            <strong>
                              {a.questionIds?.length === 1
                                ? attemptMission(a).title
                                : a.missionId === DAILY_ID
                                  ? `${a.round ? "Aventure bonus" : "Aventure du jour"} · ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(a.day))}`
                                  : attemptMission(a).title}
                            </strong>
                            <span>
                              {new Intl.DateTimeFormat("fr-FR", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(a.date))}
                            </span>
                          </div>
                          <span>
                            {assessedQuestions(attemptMission(a).questions)
                              ? `${scoreAttempt(a)} / ${assessedQuestions(attemptMission(a).questions)}`
                              : "Manipulation explorée"}
                          </span>
                          {assessedQuestions(attemptMission(a).questions) >
                            0 && <Stars count={starsFor(a)} />}
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <BookOpen size={30} />
                    <h3>La première page reste à écrire</h3>
                    <p>Les missions terminées apparaîtront ici.</p>
                    <button
                      className="button secondary"
                      onClick={() => navigate("missions")}
                    >
                      Découvrir les missions <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </section>
              <section className="panel save-panel">
                <div>
                  <h2>Un carnet partagé, à garder</h2>
                  <span className="sync-status" role="status">
                    {status === "saved"
                      ? "Progrès enregistrés"
                      : status === "saving"
                        ? "Enregistrement en cours…"
                        : "Connexion à rétablir"}
                  </span>
                  <p>
                    Les progrès sont enregistrés dans PostgreSQL sur le Mac mini
                    et partagés entre les appareils. Les changements sont
                    récupérés automatiquement, au plus tard toutes les 15
                    secondes lorsque le site est ouvert. Exportez aussi une
                    copie pour garder votre propre sauvegarde.
                  </p>
                </div>
                <div className="save-actions">
                  <button className="button secondary" onClick={exportProgress}>
                    <Download size={17} /> Exporter les progrès
                  </button>
                  <button
                    className="button subtle"
                    onClick={() => importRef.current.click()}
                  >
                    <Upload size={17} /> Importer une sauvegarde
                  </button>
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    hidden
                    onChange={importProgress}
                  />
                </div>
              </section>
            </>
          )}
          <footer className="main-footer">
            <span>
              <Sprout size={14} /> Les petits explorateurs
            </span>
            <span>Apprendre. S’émerveiller. Grandir.</span>
          </footer>
        </div>
      </main>
      {activeMission && (
        <Exercise
          mission={activeMission}
          people={people}
          onClose={() => setActiveMission(null)}
          onFinish={saveAttempt}
        />
      )}
      {modal && (
        <Dialog
          onClose={() => setModal(null)}
          title={
            modal.type === "name"
              ? "Comment t’appelles-tu ?"
              : "Retrouver un carnet"
          }
        >
          {modal.error && (
            <p className="warning" role="alert">
              {modal.error}
            </p>
          )}
          {modal.type === "name" ? (
            <NameForm
              initialName={progress.name}
              onSave={async (name) => {
                try {
                  if (sameNames([{ name }, ...people.slice(1)]))
                    throw new Error("Un copain porte déjà ce prénom.");
                  await rename({ name });
                  setModal(null);
                } catch (error) {
                  setModal((m) => ({ ...m, error: error.message }));
                }
              }}
            />
          ) : (
            <>
              <p>
                Charger le carnet de <strong>{modal.data.name}</strong> avec{" "}
                {modal.data.attempts.length} sessions ? Cette sauvegarde
                remplacera le carnet partagé sur tous les appareils.
              </p>
              <p>
                Vous pouvez d’abord exporter les progrès actuels pour les
                garder.
              </p>
              <div className="dialog-actions">
                <button className="button secondary" onClick={exportProgress}>
                  <Download size={16} /> Exporter l’actuel
                </button>
                <button
                  className="button primary"
                  onClick={async () => {
                    try {
                      await replace(modal.data, modal.revision);
                      setModal(null);
                      setNotice("Le carnet partagé a bien été importé.");
                    } catch (error) {
                      setModal((m) => ({ ...m, error: error.message }));
                    }
                  }}
                >
                  Charger ce carnet
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button
            className="icon-button"
            aria-label="Fermer la notification"
            onClick={() => setNotice("")}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
function PageTitle({ eyebrow, title, description }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
function SectionHeading({ eyebrow, title, action, onClick }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-button" onClick={onClick}>
          {action} <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
function Stat({ icon, color, value, label, detail }) {
  return (
    <div className="stat">
      <span className={`stat-icon ${color}`}>{icon}</span>
      <div>
        <div className="stat-value">
          {value}
          <span>{label}</span>
        </div>
        <p>{detail}</p>
      </div>
    </div>
  );
}
function SubjectCard({ subject, attempts, onClick }) {
  const items = missions.filter((m) => m.subject === subject.id);
  const done = items.filter((m) => missionStats(attempts, m.id).count).length;
  return (
    <button className={`subject-card ${subject.color}`} onClick={onClick}>
      <div className="subject-card-top">
        <span className={`subject-icon ${subject.color}`}>
          <Icon name={subject.icon} size={25} />
        </span>
        <ArrowRight size={17} />
      </div>
      <h3>{subject.name}</h3>
      <p>{subject.label}</p>
      <div className="subject-progress">
        <span style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <span className="subject-count">
        {done} / {items.length} missions explorées
      </span>
    </button>
  );
}
function MissionCard({ mission, attempts, onStart, featured = false }) {
  const subject = subjects.find((s) => s.id === mission.subject);
  const stat = missionStats(attempts, mission.id);
  return (
    <article className={`mission-card ${featured ? "featured" : ""}`}>
      <div className={`mission-illustration ${subject.color}`}>
        <Icon name={subject.icon} size={featured ? 31 : 29} />
        <span>✧</span>
      </div>
      <div className="mission-details">
        <span className="mission-level">
          {subject.name} <i>•</i> {mission.level}
        </span>
        <h3>{mission.title}</h3>
        <p>{mission.skill}</p>
        <div className="mission-meta">
          <span>
            <Clock3 size={13} /> {mission.duration} min
          </span>
          <span>{mission.questions.length} questions</span>
          {stat.count > 0 && <Stars count={stat.stars} />}
        </div>
      </div>
      <button
        className={featured ? "round-start" : "button secondary"}
        onClick={onStart}
        aria-label={`${stat.count ? "Rejouer" : "Commencer"} : ${mission.title}`}
      >
        {featured ? (
          <ArrowRight size={22} />
        ) : (
          <>
            {stat.count ? "Rejouer" : "Explorer"} <ArrowRight size={16} />
          </>
        )}
      </button>
    </article>
  );
}
function Dialog({ title, onClose, children, className = "" }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const el = ref.current;
    el.showModal();
    const onCancel = (e) => {
      e.preventDefault();
      close.current();
    };
    el.addEventListener("cancel", onCancel);
    return () => {
      el.removeEventListener("cancel", onCancel);
      el.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby="dialog-title"
    >
      <button
        className="icon-button dialog-close"
        onClick={onClose}
        aria-label="Fermer"
      >
        <X />
      </button>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}
function NameForm({ initialName, onSave }) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || busy) return;
        setBusy(true);
        try {
          await onSave(name.trim());
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field-label" htmlFor="child-name">
        Ton prénom ou ton surnom
      </label>
      <input
        id="child-name"
        className="text-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={40}
        required
        autoFocus
      />
      <button
        className="button primary"
        type="submit"
        disabled={!name.trim() || busy}
      >
        Enregistrer <Check size={17} />
      </button>
    </form>
  );
}
function NamesPanel({ people, onSave }) {
  const [names, setNames] = useState(people);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (i, part) =>
    setNames((old) => old.map((p, j) => (j === i ? { ...p, ...part } : p)));
  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    const clean = names.map((p) => ({ ...p, name: p.name.trim() }));
    if (clean.some((p) => !p.name)) return setError("Chaque personnage a besoin d’un prénom.");
    if (sameNames(clean)) return setError("Choisissez trois prénoms différents, pour que les histoires restent claires.");
    setBusy(true);
    setError("");
    try {
      await onSave(clean);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel">
      <h2>Les prénoms des histoires</h2>
      <p>
        L’enfant et ses deux copains apparaissent sur l’accueil et dans les
        exercices, sur tous les appareils.
      </p>
      <form className="names-form" onSubmit={save}>
        {["L’enfant", "Premier copain ou copine", "Second copain ou copine"].map(
          (label, i) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              <input
                className="text-input"
                aria-label={`Prénom : ${label}`}
                value={names[i].name}
                maxLength={MAX_NAME}
                autoComplete="off"
                onChange={(e) => change(i, { name: e.target.value })}
              />
              <span className="names-accord">
                {[["il", false], ["elle", true]].map(([word, feminine]) => (
                  <label key={word}>
                    <input
                      type="radio"
                      name={`accord-${i}`}
                      checked={names[i].feminine === feminine}
                      onChange={() => change(i, { feminine })}
                    />{" "}
                    {word}
                  </label>
                ))}
              </span>
            </fieldset>
          ),
        )}
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" type="submit" disabled={busy}>
          Enregistrer les prénoms <Check size={17} />
        </button>
      </form>
      <p className="small-note">
        Les voix sont enregistrées avec Taha, Enzo et Idriss. Une phrase qui
        contient un autre prénom est lue par la voix de l’appareil.
      </p>
    </section>
  );
}
function Exercise({ mission, people, onClose, onFinish }) {
  const [answers, setAnswers] = useState([]);
  const [responses, setResponses] = useState([]);
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [lessonReady, setLessonReady] = useState(false);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const index = answers.length;
  const question =
    mission.questions[index] &&
    questionWithNames(mission.questions[index], people);
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
  }, [index, result, lessonReady]);
  useEffect(
    () => () => {
      hush();
    },
    [],
  );
  async function next() {
    if (saving) return;
    const updated = [...answers, selected];
    const updatedResponses = [...responses, selectedResponse];
    hush();
    if (updated.length === mission.questions.length) {
      const attempt = {
        id: crypto.randomUUID(),
        missionId: mission.id,
        date: new Date().toISOString(),
        answers: updated,
        ...(updatedResponses.some((r) => r !== null)
          ? { responses: updatedResponses }
          : {}),
        ...(mission.id === DAILY_ID
          ? {
              day: mission.day,
              round: mission.round,
              questionIds: mission.questionIds,
            }
          : {}),
      };
      setSaving(true);
      const outcome = await onFinish(attempt);
      setSaved(outcome.saved);
      setSaving(false);
      setResult(attempt);
    } else {
      setAnswers(updated);
      setResponses(updatedResponses);
      setSelected(null);
      setSelectedResponse(null);
      setLessonReady(false);
    }
  }
  function readQuestion() {
    const text = `${question.lesson && !(question.mode === "science" && lessonReady) ? `${question.lesson.title}. ${question.lesson.text}. ` : ""}${question.mode === "science" && !lessonReady ? "Observe les changements dans le laboratoire." : question.prompt}. ${needsResponse(question) ? (question.model ? `Le modèle est ${question.model}.` : "") : question.mode === "science" && !lessonReady ? "" : question.options.map((o, i) => `${i + 1}. ${o}`).join(". ")}`;
    say(text);
  }
  const requestClose = () => {
    if (saving) return;
    if (result) onClose();
    else setConfirmExit(true);
  };
  return (
    <Dialog
      title={mission.title}
      onClose={requestClose}
      className={`exercise-dialog ${mission.id === DAILY_ID ? "daily-exercise" : ""}`}
    >
      {confirmExit ? (
        <div className="exit-confirm">
          <h3>Faire une petite pause ?</h3>
          <p>
            Cette mission n’est pas encore terminée. Les réponses de cette
            session ne seront pas enregistrées.
          </p>
          <div className="dialog-actions">
            <button className="button secondary" onClick={onClose}>
              Quitter la mission
            </button>
            <button
              className="button primary"
              onClick={() => setConfirmExit(false)}
            >
              Continuer à jouer
            </button>
          </div>
        </div>
      ) : result ? (
        <div className="result">
          <div className="result-fox">
            <Fox />
          </div>
          <span className="eyebrow">UNE NOUVELLE DÉCOUVERTE !</span>
          <h3 ref={heading} tabIndex={-1}>
            Bravo pour tes efforts, {people[0].name} !
          </h3>
          <Stars count={starsFor(result)} />
          {mission.questions.some((q) => q.mode === "creative") && (
            <p>
              Tu as aussi inventé une phrase : elle n’est pas notée. Relis-la
              avec un adulte.
            </p>
          )}
          <p>
            Tu as trouvé {scoreAttempt(result)} bonnes réponses sur{" "}
            {assessedQuestions(mission.questions)}.<br />
            {scoreAttempt(result) === assessedQuestions(mission.questions)
              ? "Une belle aventure sans faute !"
              : "Chaque essai t’aide à apprendre. Tu peux réessayer !"}
          </p>
          <p
            className={`save-result ${saved ? "saved" : "pending"}`}
            role="status"
          >
            {saved
              ? "Tes progrès sont enregistrés dans ton carnet partagé."
              : "Tes progrès attendent d’être enregistrés. Garde cette page ouverte pour réessayer automatiquement."}
          </p>
          <div className="result-review">
            {mission.questions.map((q, i) => (
              <div key={i}>
                {q.mode !== "creative" && q.answer === result.answers[i] ? (
                  <CheckCircle2 size={19} />
                ) : (
                  <Sprout size={19} />
                )}
                <span>
                  {questionWithNames(q, people).explanation}
                  {result.responses?.[i] && (
                    <>
                      <br />
                      <strong>Ta réponse : </strong>
                      {result.responses[i]}
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
          <div className="dialog-actions">
            <button
              className="button secondary"
              onClick={() => {
                setResult(null);
                setAnswers([]);
                setResponses([]);
                setSelectedResponse(null);
                setLessonReady(false);
                setSelected(null);
              }}
            >
              <RotateCcw size={16} /> Rejouer
            </button>
            <button className="button primary" onClick={onClose}>
              Mission accomplie <Check size={17} />
            </button>
          </div>
        </div>
      ) : (
        <>
          {mission.id === DAILY_ID && (
            <>
              <QuestPath index={index} length={mission.questions.length} />
              <span className="quest-subject">
                {subjects.find((s) => s.id === question.subject)?.name} · Défi{" "}
                {index + 1}
              </span>
            </>
          )}
          <div className="exercise-top">
            <span>
              Question {index + 1} sur {mission.questions.length}
            </span>
            <span>
              À ton rythme <Leaf size={14} />
            </span>
          </div>
          <div className="wide-progress">
            <span
              style={{ width: `${(index / mission.questions.length) * 100}%` }}
            />
          </div>
          <div className="question-body">
            <span className="question-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 ref={heading} tabIndex={-1}>
              {question.mode === "science" && !lessonReady
                ? question.lesson.title
                : question.prompt}
            </h3>
            {question.lesson &&
              (question.mode === "science" && lessonReady ? (
                <button
                  className="text-button activity-hint"
                  onClick={() => setLessonReady(false)}
                >
                  🔬 Revoir l’expérience
                </button>
              ) : (
                <ScienceLesson
                  key={`lesson-${index}`}
                  lesson={question.lesson}
                  ready={lessonReady}
                  onReady={() => setLessonReady(true)}
                />
              ))}
            {question.art?.type === "sharing" ? (
              <SharingBoard key={`sharing-${index}`} art={question.art} />
            ) : (
              !question.lesson && (
                <LearningArt
                  key={`art-${mission.id}-${index}`}
                  question={question}
                />
              )
            )}
            {question.visual && (
              <div className="question-visual">{question.visual}</div>
            )}
            {(
              <button className="text-button listen" onClick={readQuestion}>
                <Volume2 size={17} />{" "}
                {question.mode === "science" && !lessonReady
                  ? "Écouter la découverte"
                  : "Écouter la question"}
              </button>
            )}
            {needsResponse(question) ? (
              <ActivityAnswer
                key={`answer-${mission.id}-${index}`}
                question={question}
                selected={selected}
                onAnswer={(answer, response) => {
                  setSelected(answer);
                  setSelectedResponse(response);
                }}
              />
            ) : (
              (question.mode !== "science" || lessonReady) && (
                <div className="answers">
                  {question.options.map((option, i) => (
                    <button
                      key={i}
                      disabled={selected !== null}
                      onClick={() => setSelected(i)}
                      className={`answer ${selected !== null && i === question.answer ? "correct" : ""} ${selected === i && i !== question.answer ? "incorrect" : ""}`}
                    >
                      <span className="answer-letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      {option}
                      {selected !== null && i === question.answer && (
                        <Check size={21} />
                      )}
                      {selected === i && i !== question.answer && (
                        <X size={21} />
                      )}
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
          {selected !== null && (
            <div
              className={`feedback ${selected === question.answer ? "success" : "retry"}`}
              role="status"
            >
              <strong>
                {question.mode === "creative"
                  ? "Ton histoire est prête à partager !"
                  : selected === question.answer
                    ? "Bien joué !"
                    : "Tu apprends, c’est ce qui compte !"}
              </strong>
              <p>{question.explanation}</p>
              <button
                className="button primary"
                onClick={next}
                disabled={saving}
              >
                {saving
                  ? "Enregistrement…"
                  : index === mission.questions.length - 1
                    ? "Voir mon trésor"
                    : "Question suivante"}{" "}
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}

createRoot(document.getElementById("root")).render(<App />);
