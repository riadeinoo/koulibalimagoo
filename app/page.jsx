"use client";
import { Pitch, Access, Dates, PlayerCard, roleName } from "./MatchTools";
import Fields from "./Fields";
import { CalendarDays, Clock3, Users, Wallet, RefreshCw, ShieldCheck, QrCode, MapPin } from "lucide-react";
import { limits } from "./limits.mjs";
import Career from "./Career";
import { discover, schedule, availableFor } from "./matches.mjs";
import { Compass, ChartNoAxesColumn, ClipboardList, UserRound } from "lucide-react";
import { LobbyPass, Scanner } from "./LobbyPass";
import Teams from "./Teams";
import { Welcome, Guide, Partners, Insights, Study, FollowUp } from "./Growth";
import Terms, { contact } from "./Terms";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { fields, firstNador, venueIds, mapQuery } from "./api/venues.mjs";
import { RequestVideo, ScheduleVideo, Appointment } from "./VideoCheck";
const fieldOptions = venueIds.map(id => <option key={id} value={id}>{fields[id][0]}</option>);
const hour = 3600000,
  zone = "Africa/Casablanca";
function localTime(d) {
  let f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return f.format(d).replace(" ", "T");
}
function toUTC(s) {
  let m = Date.parse(s + "Z");
  for (let i = -120; i <= 120; i += 60)
    if (localTime(m + i * 60000) === s) return m + i * 60000;
  return null;
}
function subscribeLanguage(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
function currentLanguage() {
  const saved = localStorage.koraLang;
  return ["0","1","2"].includes(saved) ? Number(saved)
    : ({ ar: 2, fr: 1 }[navigator.language.slice(0, 2)] || 0);
}
function apiPath() {
  if (import.meta.env.DEV) {
    const player = new URLSearchParams(window.location.search).get("demo");
    if (player !== null) return "/__kora_demo?player=" + encodeURIComponent(player);
  }
  return "/api";
}
export default function Kora() {
  const lang = useSyncExternalStore(subscribeLanguage, currentLanguage, () => 0),

    [data, D] = useState(null),
    [err, E] = useState(""),
    [tab, T] = useState(0),
    [venue, V] = useState(firstNador),
    [filter, F] = useState(-1),
    [lev, H] = useState(-1),
    [pop, P] = useState(null),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [day, Y] = useState(""),
    [maximum, X] = useState(500),
    [withMap, A] = useState(false);
  const modal = useRef(null),
    pendingRead = useRef(null);
  const t = (s) => s.split("|")[lang] || s.split("|")[0],
    tr = (s) => s.map(t),
    levels = tr([
      "Beginner|Débutant|مبتدئ",
      "Intermediate|Intermédiaire|متوسط",
      "Advanced|Avancé|متقدم",
    ]),
    axes = tr([
      "Pace|Vitesse|السرعة",
      "Shooting|Tir|التسديد",
      "Passing|Passe|التمرير",
      "Dribbling|Dribble|المراوغة",
      "Defending|Défense|الدفاع",
      "Teamwork|Collectif|التعاون",
    ]),
    tabs = tr([
      "Find a match|Trouver un match|ابحث عن مباراة",
      "My matches|Mes matchs|مبارياتي",
      "My career|Ma carrière|مسيرتي",
      "Organize|Gestion|التنظيم",
      "Teams & rankings|Équipes et classement|الفرق والترتيب",
    ]),
    reasons = tr([
      "Harassment|Harcèlement|مضايقة",
      "Violence|Violence|عنف",
      "Age concern|Doute sur l’âge|شك في السن",
      "Cheating|Triche|غش",
      "Other concern|Autre problème|مشكلة أخرى",
    ]);
  useEffect(() => {
    document.documentElement.lang = ["en", "fr", "ar"][lang];
  }, [lang]);
  async function read() {
    pendingRead.current?.abort();
    const controller = new AbortController();
    pendingRead.current = controller;
    const { signal } = controller;
    try {
      const r = await fetch(apiPath(), { cache: "no-store", signal });
      if (signal.aborted) return;
      if (r.status === 401) {
        P(null);
        T(0);
        D({ guest: true });
        E("");
        return;
      }
      if (!r.ok) {
        E("server");
        return;
      }
      let d = await r.json();
      if (!signal.aborted) {
        D(d);
        E("");
      }
    } catch {
      if (!signal.aborted) E("server");
    } finally {
      if (pendingRead.current === controller) pendingRead.current = null;
    }
  }
  const watchingLobby = pop?.type === "game" || pop?.type === "joined";
  useEffect(() => {
    const initial = setTimeout(read, 0);
    window.addEventListener("focus", read);
    return () => {
      clearTimeout(initial);
      window.removeEventListener("focus", read);
    };
  }, []);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !pendingRead.current) read();
    }, watchingLobby ? 7000 : 45000);
    return () => clearInterval(timer);
  }, [watchingLobby]);
  useEffect(() => {
    if (pop) {
      modal.current?.showModal();
      modal.current.scrollTop = 0;
    } else modal.current?.close();
  }, [pop]);
  useEffect(() => {
    if (msg) {
      let timer = setTimeout(() => M(""), 5500);
      return () => clearTimeout(timer);
    }
  }, [msg]);
  async function send(action, args = {}) {
    if (busy) return;
    M("");
    B(true);
    try {
      let r = await fetch(apiPath(), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-kora": "1" },
        body: JSON.stringify({ action, ...args }),
      });
      if (!r.ok) {
        const why = (await r.json()).error;
        let errors = {
          limited: t("Too many requests. Wait a minute before retrying.|Trop de demandes. Réessaie dans une minute.|طلبات كثيرة. أعد المحاولة بعد دقيقة."),
          team: t("Use 3–32 characters starting with a letter. Avoid contact details.|Utilisez 3 à 32 caractères en commençant par une lettre, sans coordonnées.|استخدم من 3 إلى 32 حرفا وابدأ بحرف دون معلومات الاتصال."),
          invite: t("Invalid or inactive invitation.|Invitation invalide ou inactive.|دعوة غير صالحة أو غير نشطة."),
          cnie: t(
            "A current CNIE check must cover the whole match. Check your profile.|La validation CNIE doit couvrir tout le match. Consultez votre profil.|يلزم تحقق من البطاقة الوطنية يغطي المباراة كاملة. راجع ملفك.",
          ),
          review: t(
            "A report is under review. Contact the operator about deletion.|Signalement en cours. Contactez le responsable pour la suppression.|بلاغ قيد المراجعة. تواصل مع المنظم للحذف.",
          ),
          identity: t(
            "Use your full first and last name.|Saisissez votre nom et prénom.|أدخل الاسم والنسب.",
          ),
          due: t(
            "Finish your current match first.|Terminez le match actuel.|أكمل مباراتك أولا.",
          ),
          message: t(
            "Remove links and contact details.|Retirez liens et coordonnées.|احذف الروابط وبيانات الاتصال.",
          ),
          attendance: t(
            "Check in at least two players or cancel.|Validez deux joueurs au minimum ou annulez.|أكد حضور لاعبين على الأقل أو ألغ المباراة.",
          ),
          unavailable: t(
            "Time unavailable. Choose another slot.|Créneau indisponible.|الموعد غير متاح.",
          ),
        };
        M(
          errors[why] ||
            t(
              "Could not save. Check your details, match capacity and schedule.|Échec. Vérifiez les données, les places et les horaires.|تعذر الحفظ. راجع البيانات والأماكن والمواعيد.",
            ),
        );
      } else if (action === "previewCode") {
        open("invitation", { match: await r.json(), args });
        return true;
      } else {
        if (!["chat", "score", "present", "moderate"].includes(action)) P(null);
        M(t("Saved|Enregistré|تم الحفظ"));
        if (["request", "join", "joinCode"].includes(action)) {
          T(1);
          scrollTo(0, 0);
        }
        if (action === "rate") open("game", { id: args.game });
        if (action === "erase" || (import.meta.env.DEV && action === "resetDemo")) T(0);
      }
      await read();
      if (r.ok && ["request", "join", "joinCode"].includes(action)) open("joined");
      return r.ok;
    } catch {
      M(
        t(
          "Connection lost. Refresh before trying again.|Connexion perdue. Actualisez.|انقطع الاتصال. حدّث الصفحة.",
        ),
      );
      return false;
    } finally {
      B(false);
    }
  }
  const {
      admin,
      p,
      skills,
      ready,
      tier,
      rating,
      games = [],
      queue = [],
      reports = [],
      now,
    } = data || {},
    approved = !!data?.verified,
    active = discover(games, now),
    shown =
      tab === 1
        ? schedule(games, now, data?.due)
        : active
            .filter(
              (g) =>
                (filter < 0 || filter === g.venue) &&
                (lev < 0 || g.level === lev) &&
                (!day || localTime(g.start).startsWith(day)) &&
                g.fee <= maximum,
            )
            .sort((a, b) =>
              p ? Math.abs(a.level - tier) - Math.abs(b.level - tier) : 0,
            );
  const navIcons = [Compass, CalendarDays, ChartNoAxesColumn, ClipboardList, Users];
  const mobileLabels = tr([
    "Play|Jouer|العب", "Matches|Matchs|مبارياتي", "Career|Carrière|مسيرتي",
    "Manage|Gestion|التنظيم", "Teams|Équipes|الفرق",
  ]);
  const filtered = filter >= 0 || lev >= 0 || !!day || maximum !== 500;
  const open = (type, obj = {}) => {
      M("");
      P({ type, ...obj });
    },
    g = games.find((a) => a.id === pop?.id),
    f = fields[venue],
    query = mapQuery(venue),
    dt = (v) =>
      new Date(v).toLocaleString(["en-GB", "fr-FR", "ar-MA"][lang], {
        timeZone: zone,
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    opts = (arr) =>
      arr.map((s, i) => (
        <option key={i} value={i}>
          {s}
        </option>
      ));
  const quick = tr([
    "I’m on my way|Je suis en route|أنا في الطريق",
    "I’m at the pitch|Je suis au terrain|وصلت إلى الملعب",
    "Running a little late|Un peu de retard|سأتأخر قليلا",
    "I can play in goal|Je peux être gardien|يمكنني حراسة المرمى",
    "I’ll bring a ball|Je ramène un ballon|سأحضر كرة",
    "Good game!|Bien joué !|مباراة رائعة!",
  ]);
  const pendingText = t(
    "Request · Pitch unconfirmed|Demande · Terrain non confirmé|طلب · الملعب غير مؤكد",
  );
  const waiting = games.find((x) => x.id === data?.due);
  const picks = active
    .filter((x) => availableFor(x,p,tier))
    .sort(
      (a, b) =>
        Number(!!a.pending) - Number(!!b.pending) ||
        b.total / b.size - a.total / a.size ||
        a.start - b.start,
    );
  const [chosen, setChosen] = useState(firstNador),
    [when, setWhen] = useState(""),
    [organizerTime, setOrganizerTime] = useState("");
  const matches = picks.filter(
    (a) =>
      a.venue === chosen &&
      (!when || Math.abs(a.start - toUTC(when)) <= 3 * hour),
  );
  function summary(a) {
    return (
      <button
        className="suggestion"
        key={a.id}
        onClick={() => open("game", { id: a.id })}
      >
        <b>
          {fields[a.venue][0]} · {a.total}/{2 * a.size}
        </b>
        <span>
          {dt(a.start)} · {a.fee} DH
        </span>
        <small>
          {a.pending
            ? pendingText
            : t("Pitch confirmed|Terrain confirmé|ملعب مؤكد")}
        </small>
      </button>
    );
  }
  function requestForm() {
    return (
      <>
        <h2>{t("Request a match|Proposer un match|اقترح مباراة")}</h2>
        <p>{levels[tier]} · 60 min · Nador</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let v = new FormData(e.target);
            send("request", {
              venue: chosen,
              start: toUTC(when),
              position: +v.get("position"),
              visibility: +v.get("visibility"),
              size: +v.get("size"),
              fee: +v.get("fee"),
            });
          }}
        >
          <label>
            {t("Pitch|Terrain|الملعب")}
            <select value={chosen} onChange={(e) => setChosen(+e.target.value)}>
              {fieldOptions}
            </select>
          </label>
          <Dates t={t} today={localTime(now).slice(0,10)} min={localTime(now+hour+60000)} value={when} change={setWhen}/>
          <label>
            {t("Kickoff|Début|البداية")}
            <input
              type="datetime-local"
              required
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              min={localTime(now + hour + 60000)}
              max={localTime(now + 90 * 24 * hour)}
            />
          </label>
          <Access t={t}/>
          <Pitch p={p} t={t}/>
          {matches.length > 0 && (
            <aside className="notice">
              <b>
                {t("Similar open lobbies|Groupes similaires|مباريات مشابهة")}
              </b>
              {matches.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  className="suggestion"
                  type="button"
                  onClick={() => open("game", { id: a.id })}
                >
                  {dt(a.start)} · {a.size}v{a.size} · {a.fee} DH
                </button>
              ))}
            </aside>
          )}
          <label>
            {t("Format|Format|الصيغة")}
            <select name="size">
              {[5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n}v{n}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t(
              "Proposed DH per player|DH proposés par joueur|الثمن المقترح لكل لاعب",
            )}
            <input
              style={{ width: 95 }}
              required
              type="number"
              min="0"
              max={limits.price}
              name="fee"
            />
          </label>
          <p>
            {t(
              "You take the first place. Others can join while the organizer checks the price and pitch. Wait for confirmation before travelling.|Votre place sera prise. Le responsable doit confirmer prix et terrain avant tout déplacement.|ستحصل على أول مكان ويمكن للآخرين الانضمام. انتظر تأكيد المنظم للثمن والملعب قبل الذهاب.",
            )}
          </p>
          <button className="primary" disabled={busy || !!waiting}>
            {t("Open lobby|Créer le groupe|فتح المجموعة")}
          </button>
        </form>
      </>
    );
  }
  function chat(a) {
    const enabled =
      !a.finished &&
      a.mine &&
      approved &&
      a.start + 2 * hour > now &&
      (!a.pending || a.start > now);
    return (
      <section className="chat">
        <h3>{t("Lobby chat|Discussion du match|دردشة المباراة")}</h3>
        <div className="thread" role="log">
          {!a.chat.length ? (
            <small>{t("No messages yet.|Aucun message.|لا رسائل بعد.")}</small>
          ) : (
            a.chat
              .slice()
              .reverse()
              .map((m) => (
                <div className={m.self ? "bubble me" : "bubble"} key={m.id}>
                  <b>
                    {m.name} · {dt(m.sent).split(" ").at(-1)}
                  </b>
                  <div dir="auto">
                    {m.quick === null ? m.body : quick[m.quick]}
                  </div>
                  {!m.status && (
                    <small>{t("Pending review|En attente|قيد المراجعة")}</small>
                  )}
                  {admin && m.status === 1 && (
                    <button
                      className="flat"
                      onClick={() =>
                        send("moderate", { target: m.id, allow: false })
                      }
                    >
                      {t("Remove|Retirer|حذف")}
                    </button>
                  )}
                </div>
              ))
          )}
        </div>
        {enabled && (
          <>
            <p className="mini">
              {t(
                "Quick replies appear immediately. A moderator checks typed messages. No contact details or private invitations.|Réponses rapides immédiates. Un responsable vérifie les textes. Aucun contact ou invitation privée.|الردود السريعة فورية. يراجع المشرف النصوص. تمنع بيانات التواصل والدعوات الخاصة.",
              )}
            </p>
            <div className="replies">
              {quick.map((s, i) => (
                <button
                  disabled={busy}
                  key={i}
                  onClick={() => send("chat", { game: a.id, quick: i })}
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                let input = e.target.elements.body;
                send("chat", { game: a.id, body: input.value }).then((ok) => {
                  if (ok) input.value = "";
                });
              }}
            >
              <input
                name="body"
                required
                maxLength={limits.message}
                placeholder={t("Message the lobby|Écrire au groupe|اكتب رسالة")}
              />
              <button className="primary" disabled={busy}>
                {t("Send|Envoyer|أرسل")}
              </button>
            </form>
          </>
        )}
      </section>
    );
  }
  function scoreForm(a) {
    return (
      <form
        className="notice"
        onSubmit={(e) => {
          e.preventDefault();
          let f = new FormData(e.target);
          send("score", {
            game: a.id,
            purple: +f.get("purple"),
            green: +f.get("green"),
          });
        }}
      >
        <b>{t("Final score|Score final|النتيجة النهائية")}</b>
        {["purple", "green"].map((name, i) => (
          <label key={name}>
            {i ? t("Green|Vert|الأخضر") : t("Purple|Violet|البنفسجي")}
            <input name={name} type="number" min="0" max="99" required />
          </label>
        ))}
        <button disabled={busy}>
          {t("Submit score|Valider le score|حفظ النتيجة")}
        </button>
      </form>
    );
  }
  function playerStatus() {
    return (
      <div className="actionbar">
        <div>
          {waiting ? (
            <>
              <b>
                {waiting.finished
                  ? t(
                      "Complete your match review|Complétez votre bilan|أكمل تقييم المباراة",
                    )
                  : waiting.start <= now
                    ? t(
                        "Waiting for attendance|Présences à confirmer|بانتظار تثبيت الحضور",
                      )
                    : t("Your active lobby|Votre groupe actif|مباراتك الحالية")}
              </b>
              <p>
                {fields[waiting.venue][0]} · {dt(waiting.start)}
              </p>
            </>
          ) : (
            <>
              <b>
                {t("Start your own match|Proposez votre match|نظّم مباراتك")}
              </b>
              <p>
                {levels[tier]} ·{" "}
                {t(
                  "One active lobby at a time|Un groupe actif à la fois|مباراة واحدة في كل مرة",
                )}
              </p>
            </>
          )}
        </div>
        <button
          className="primary"
          onClick={() => {
            if (waiting) open("game", { id: waiting.id });
            else {
              setChosen(filter < 0 ? venue : filter);
              setWhen("");
              open("request");
            }
          }}
        >
          {waiting
            ? t("Open lobby|Ouvrir|فتح المجموعة")
            : t("+ Request a match|+ Proposer un match|+ اقترح مباراة")}
        </button>
      </div>
    );
  }
  function moderation() {
    return (
      <div className="panel">
        <h2>
          {t("Chat review|Modération|مراجعة الرسائل")} ·{" "}
          {data.moderation.length}
        </h2>
        <p>
          {t(
            "Reject contact details, links, private invitations and unsafe content.|Refusez coordonnées, liens, invitations privées et contenu dangereux.|ارفض معلومات الاتصال والروابط والدعوات الخاصة والمحتوى الخطير.",
          )}
        </p>
        {data.moderation.map((m) => (
          <div key={m.id} className="bubble">
            <b>
              {m.name} #{m.author} · Match {m.game}
            </b>
            <p dir="auto">{m.body}</p>
            <button
              disabled={busy}
              onClick={() => send("moderate", { target: m.id, allow: true })}
            >
              {t("Allow|Publier|السماح")}
            </button>{" "}
            <button
              disabled={busy}
              onClick={() => send("moderate", { target: m.id, allow: false })}
            >
              {t("Reject|Refuser|رفض")}
            </button>
          </div>
        ))}
      </div>
    );
  }

  function navigate(i) {
    if (data?.guest && i > 0) {
      open("profile");
      return;
    }
    T(i);
    scrollTo(0, 0);
  }
  function map(i) {
    V(i);
    setTimeout(
      () =>
        document.getElementById("map")?.scrollIntoView({ block: "nearest" }),
      0,
    );
  }
  function clear() {
    F(-1);
    Y("");
    H(-1);
    X(500);
  }
  function card(a) {
    let v = fields[a.venue];
    const capacity = a.size * 2;
    return (
      <article className="card" key={a.id}>
        <div
          className="photo pitchArt"
        >
          <b>
            {a.size}v{a.size}
          </b>
        </div>
        <div className="info">
          <div className="time"><Clock3 size={15}/>{dt(a.start)} · 60 min</div>
          <h3>{v[0]}</h3>
          <small>{v[1]}</small>
          <div className="tags">
            {a.visibility===0 && <span>{t("Private|Privé|خاصة")}</span>}
            {!!a.pending && !a.cancel && <span>{pendingText}</span>}
            <span>{levels[a.level]}</span>
            {!a.cancel && !a.pending && a.start > now && <span className="confirmed">{t("Pitch confirmed|Terrain confirmé|ملعب مؤكد")}</span>}
            {a.cancel ? (
              <span className="danger">{t("Cancelled|Annulé|ملغاة")}</span>
            ) : a.finished ? (
              <span>{t("Finished|Terminé|انتهت")}</span>
            ) : a.mine ? (
              <span className="good">{t("Joined|Inscrit|مسجل")}</span>
            ) : a.total >= capacity ? (
              <span>{t("Full|Complet|مكتمل")}</span>
            ) : p && availableFor(a,p,tier) ? (
              <span className="good">
                {t("Level match|Votre niveau|مستواك")}
              </span>
            ) : null}
          </div>
          {!a.cancel && a.start > now && <div className="places">
            <progress value={a.total} max={capacity} aria-label={t("Places taken|Places prises|الأماكن المحجوزة")}/>
            <span dir="ltr">{a.total} / {capacity}</span>
          </div>}
          <div className="bottom">
            <b>{a.fee ? a.fee+" DH" : t("Free|Gratuit|مجانا")}</b>
            <button
              disabled={busy}
              className="primary"
              onClick={() => open("game", { id: a.id })}
            >
              {a.mine?t("My match|Mon match|مباراتي"):t("View match|Voir le match|عرض المباراة")}
            </button>
          </div>
        </div>
      </article>
    );
  }
  function profile() {
    if (data?.guest)
      return (
        <a href="/signin-with-chatgpt?return_to=/" target="_top">
          {t("Sign in|Connexion|الدخول")}
        </a>
      );
    if (p?.status === -1)
      return (
        <p>
          {t(
            "Account suspended. Appeal by email.|Compte suspendu. Recours par courriel.|حساب موقوف. اطعن عبر البريد.",
          )}
        </p>
      );
    if (!p || p.version !== data.version)
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.target);
            send("register", {
              level: +f.get("level"),
              adult: true,
              name: f.get("name"),
              terms: data.version,
            });
          }}
        >
          <h2>{t("Player identity|Identité du joueur|هوية اللاعب")}</h2>
          <label>
            {t("Full legal name|Nom et prénom officiels|الاسم الكامل الحقيقي")}
            <input
              name="name"
              required
              maxLength={limits.playerName}
              autoComplete="name"
              defaultValue={p?.name || ""}
            />
          </label>
          <label>
            {t("Starting level|Niveau initial|المستوى الأولي")}
            <select name="level">{opts(levels)}</select>
          </label>
          <p>
            {t(
              "Show your original valid CNIE to your reviewer. Never upload a copy or enter its number.|Présentez votre CNIE originale valide au responsable. Ne transmettez ni copie ni numéro.|اعرض أصل بطاقتك السارية للمراجع. لا ترفع نسخة ولا تدخل رقمها.",
            )}
          </p>
          <details>
            <summary>
              {t(
                "Read terms & privacy|Lire les conditions et la confidentialité|اقرأ الشروط والخصوصية",
              )}
            </summary>
            <Terms t={t} />
          </details>
          <label className="agree">
            <input type="checkbox" required />
            {t(
              "I am 18+ and this is my real identity.|Je suis majeur et déclare ma véritable identité.|عمري 18 سنة أو أكثر وهذه هويتي الحقيقية.",
            )}
          </label>
          <label className="agree">
            <input type="checkbox" required />
            {t(
              "I agree to the terms and acknowledge the privacy notice.|J’accepte les conditions et reconnais avoir lu la notice de confidentialité.|أوافق على الشروط وأقر بقراءة سياسة الخصوصية.",
            )}
          </label>
          <button className="primary" disabled={busy}>
            {t("Save profile|Enregistrer|حفظ الملف")}
          </button>
        </form>
      );
    return (
      <>
        <h2>
          {p.name} · #{p.id}
        </h2>
        {approved && <PlayerCard {...{p,t,busy,send}} feedback={data.feedback}/>}
        {approved && <p>{levels[tier]}</p>}
        {approved ? (
          <p>
            {t("CNIE checked until|CNIE vérifiée jusqu’au|التحقق سار إلى")}{" "}
            {dt(p.cnieUntil)}
          </p>
        ) : (
          <div className="notice">
            <b>
              {t(
                "CNIE check required|Contrôle CNIE requis|التحقق من البطاقة الوطنية مطلوب",
              )}
            </b>
            <p>
              {t(
                "Show this profile code and original CNIE live. Never send a copy or card number.|Montrez ce code et la CNIE originale en direct. N’envoyez ni copie ni numéro.|اعرض هذا الرمز وأصل البطاقة مباشرة. لا ترسل نسخة أو رقما.",
              )}
            </p>
            <code dir="ltr">{p.code}</code>
            {data.videoEnabled && (!admin || !!p.reviewer) && <RequestVideo user={p} t={t} dt={dt} now={now} send={send} busy={busy} />}
            {!p.videoRequested && <p>
              {admin
                ? t(
                    "Below, verify a second adult first and designate them to check your CNIE. You cannot approve yourself.|Ci-dessous, vérifiez un autre adulte puis désignez-le pour contrôler votre CNIE. Aucune auto-validation.|تحقق من شخص بالغ آخر أدناه ثم عيّنه للتحقق من بطاقتك. لا يمكنك اعتماد نفسك.",
                  )
                : t(
                    "Prefer an in-person check? Email the organizer to arrange it.|Pour un contrôle sur place, contactez le responsable.|للتحقق حضوريا تواصل مع المنظم.",
                  )}
            </p>}
            {!p.videoRequested && <a href={"mailto:" + contact + "?subject=Kora%20CNIE"}>{contact}</a>}
          </div>
        )}
        <button className="danger" onClick={() => open("delete")}>
          {t("Delete profile|Supprimer le profil|حذف الملف")}
        </button>
      </>
    );
  }
  function chart() {
    const pt = (i, r) => [
      180 + Math.sin((i * Math.PI) / 3) * r,
      150 - Math.cos((i * Math.PI) / 3) * r,
    ];
    return (
      <div className="layout">
        <div className="panel">
          <div className="row">
            <h2>{levels[tier]}</h2>
            <h2 style={{ color: "var(--p)" }}>{rating}/100</h2>
          </div>
          <svg viewBox="0 0 360 310" className="stats">
            {[20, 40, 60, 80, 100].map((r) => (
              <polygon
                key={r}
                points={axes.map((_, i) => pt(i, r)).join(" ")}
                fill="none"
                stroke="#395349"
              />
            ))}
            {axes.map((s, i) => {
              let [x, y] = pt(i, 128);
              return (
                <g key={s}>
                  <path d={"M180 150L" + pt(i, 100)} stroke="#395349" />
                  <text x={x} y={y} textAnchor="middle" fontSize="12">
                    {s}
                    <tspan x={x} dy="15" fontWeight="bold">
                      {skills[i]}
                    </tspan>
                  </text>
                </g>
              );
            })}
            <polygon
              points={skills.map((r, i) => pt(i, r)).join(" ")}
              fill="#baff672e"
              stroke="var(--p)"
              strokeWidth="3"
            />
          </svg>
        </div>
        <div className="panel">
          <h2>
            {ready
              ? t("Peer rating|Évaluations|تقييم اللاعبين")
              : t("Provisional level|Niveau provisoire|مستوى مبدئي")}
          </h2>
          {!ready && <div className="reviewProgress">
            <b>{t("Teammates who rated you|Coéquipiers qui t’ont évalué|زملاء قيّموك")}</b>
            <strong>{data.career.reviewers} / 3</strong>
            <progress max="3" value={data.career.reviewers} aria-label={t("Ratings|Avis|التقييمات")} />
          </div>}
          <p>{ready
            ? t("Your six skills count equally. Each score averages your teammate ratings.|Tes six compétences ont le même poids. Chaque note est la moyenne des avis de tes coéquipiers.|لمهاراتك الست نفس الوزن. كل نقطة هي متوسط تقييمات زملائك.")
            : t("Your starting level sets all six scores until three different teammates rate you.|Tes notes de départ évoluent dès que trois coéquipiers différents t’ont évalué.|تبقى درجاتك حسب مستواك الأولي حتى يقيّمك ثلاثة زملاء مختلفين.")}</p>
          <div className="skillBands">
            {levels.map((label,i)=><div key={label} className={i===tier?"currentBand":""}>
              <span>{label}</span><b dir="ltr">{["0–54","55–79","80–100"][i]}</b>
            </div>)}
          </div>
          <button
            className="primary"
            onClick={() => {
              clear();
              H(tier);
              navigate(0);
            }}
          >
            {tabs[0]}
          </button>
        </div>
      </div>
    );
  }
  const confirm = (label, action, args) =>
    open("confirm", { label, action, args });
  function checkForm(u) {
    if (u.videoRequested && !u.videoAt)
      return <ScheduleVideo user={u} t={t} now={now} localTime={localTime} toUTC={toUTC} send={send} busy={busy} />;
    if (u.videoAt && (now < u.videoAt || now >= u.videoAt+1800000))
      return <Appointment user={u} {...{ t, dt, now }} />;
    return (
      <details className="idForm" open={!!u.videoAt}>
        <summary>
          {t("Check CNIE|Vérifier la CNIE|تحقق من البطاقة")} · {u.name}
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let v = new FormData(e.target);
            send("approve", {
              method: u.videoAt ? "video" : "person",
              target: u.id,
              verified: true,
              document: "MA-CNIE",
              code: String(v.get("code")).trim(),
              until: toUTC(v.get("until") + "T23:59"),
            });
          }}
        >
          {u.videoAt && <Appointment user={u} {...{t,dt,now}} />}
          <label className="agree">
            <input required type="checkbox" />
            {u.videoAt ? t("I checked the original valid CNIE and profile code live by video. The name and face match, the holder is 18+ and I made no recording.|J’ai vérifié la CNIE originale valide et le code en vidéo directe. Nom et visage concordent, titulaire majeur, aucun enregistrement.|تحققت بالفيديو المباشر من أصل البطاقة السارية والرمز وتطابق الاسم والوجه وبلوغ 18 سنة دون تسجيل.") : t(
              "I checked the original valid Moroccan CNIE in person. The name and face match and the holder is at least 18.|J’ai vérifié en personne la CNIE marocaine originale valide, le visage, le nom et la majorité.|تحققت حضوريا من أصل البطاقة الوطنية المغربية السارية ومطابقة الوجه والاسم وبلوغ 18 سنة.",
            )}
          </label>
          <p>
            {t(
              "Record a renewal deadline no later than the card expiry or one year from today. Do not copy the card or record its number.|Renouvellement au plus tard dans un an et avant expiration de la carte. Ne gardez ni copie ni numéro.|حدد التجديد في غضون سنة على الأكثر وقبل انتهاء صلاحية البطاقة. لا تحتفظ بنسخة أو رقم.",
            )}
          </p>
          <label>
            {t("Renew by|Renouvellement|التجديد")}
            <input
              type="date"
              name="until"
              required
              min={localTime(now).slice(0, 10)}
              max={localTime(now + 365 * 24 * hour).slice(0, 10)}
            />
          </label>
          <label>
            {t("Profile code|Code du profil|رمز الملف")}
            <input
              name="code"
              pattern="[0-9a-fA-F]{8}"
              autoComplete="off"
              required
              size="8"
              maxLength={8}
            />
          </label>
          <button className="primary" disabled={busy}>
            {t("Register check|Enregistrer le contrôle|تسجيل التحقق")}
          </button>
        </form>
      </details>
    );
  }
  function verificationQueue(){
    return (
          <div className="panel">
            <h2>{t("Players|Joueurs|اللاعبون")}</h2>
            <p>
              {t(
                "Only accept an original, valid Moroccan CNIE. Save your own profile first. Never record card numbers.|CNIE marocaine originale et valide uniquement. Enregistrez d’abord votre profil. Ne notez aucun numéro.|اقبل فقط أصل البطاقة الوطنية المغربية السارية. سجّل ملفك أولا ولا تدوّن أي رقم.",
              )}
            </p>
            {queue.map((u) => (
              <div className="listrow" key={u.id}>
                <b>
                  {u.name} · #{u.id}
                </b>
                {u.version !== data.version ? (
                  <small>
                    {t(
                      "New terms required|Conditions à accepter|قبول الشروط مطلوب",
                    )}
                  </small>
                ) : (
                  p?.version === data.version &&
                  p.id !== u.id &&
                  (!u.status || !(u.cnieUntil > now) ? (
                    checkForm(u)
                  ) : (
                    <>
                      <small>CNIE · {dt(u.cnieUntil)}</small>
                      {!approved && (
                        <button
                          disabled={busy || p.reviewer === u.id}
                          onClick={() =>
                            confirm(
                              t(
                                "Allow this adult to check your CNIE? They will see your full name.|Autoriser cet adulte à vérifier votre CNIE sur place ? Il verra votre nom complet.|هل تسمح لهذا البالغ بالتحقق من بطاقتك؟ سيرى اسمك الكامل.",
                              ),
                              "delegate",
                              { target: u.id },
                            )
                          }
                        >
                          {p.reviewer === u.id
                            ? t("Assigned|Désigné|تم التعيين")
                            : t("Check my CNIE|Désigner|تعيين")}
                        </button>
                      )}
                    </>
                  ))
                )}
                {approved && u.id !== p?.id && (
                  <button
                    className="danger"
                    onClick={() =>
                      confirm(
                        t(
                          "Suspend player, remove future places and discard their reviews?|Suspendre, libérer ses places et supprimer ses avis ?|إيقاف اللاعب وحذف حجوزاته المقبلة وتقييماته؟",
                        ) +
                          " #" +
                          u.id,
                        "block",
                        { target: u.id },
                      )
                    }
                  >
                    {t("Suspend|Suspendre|إيقاف")}
                  </button>
                )}
              </div>
            ))}
          </div>
    );
  }
  function organizer() {
    return (
      <div className="layout">
        <section>
          <Insights t={t} stats={data.stats} open={open} />
          {!approved && (
            <div className="notice">
              <p>
                {t(
                  "You can review players now. To post or confirm games, register your own profile and ask a verified adult below to check your CNIE.|Vous pouvez vérifier les joueurs. Pour publier ou confirmer, créez votre profil et désignez un adulte vérifié pour votre CNIE.|يمكنك التحقق من اللاعبين. للنشر أو التأكيد أنشئ ملفك وعيّن بالغا معتمدا للتحقق من بطاقتك.",
                )}
              </p>
              <button onClick={() => open("profile")}>
                {t("My profile|Mon profil|ملفي")}
              </button>
            </div>
          )}
          {approved && (
            <div className="panel">
              <h2>{t("Schedule a match|Programmer un match|برمجة مباراة")}</h2>
              <p>Nador · 60 min · 18+</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  let v = Object.fromEntries(new FormData(e.target));
                  send("create", {
                    venue: +v.venue,
                    size: +v.size,
                    level: +v.level,
                    start: toUTC(v.start),
                    visibility: +v.visibility,
                    fee: +v.fee,
                    confirmed: true,
                  });
                }}
              >
                <label>
                  {t("Field|Terrain|الملعب")}
                  <select name="venue">{fieldOptions}</select>
                </label>
                <Access t={t}/>
                <Dates t={t} today={localTime(now).slice(0,10)} min={localTime(now+hour+60000)} value={organizerTime} change={setOrganizerTime}/>
                <label>
                  {t("Kickoff|Début|البداية")}
                  <input
                    required
                    type="datetime-local"
                    name="start" value={organizerTime} onChange={e=>setOrganizerTime(e.target.value)}
                    min={localTime(now + hour + 60000)}
                    max={localTime(now + 90 * 24 * hour)}
                  />
                </label>
                <label>
                  {t("Level|Niveau|المستوى")}
                  <select name="level">{opts(levels)}</select>
                </label>
                <label>
                  {t("Format|Format|الصيغة")}
                  <select name="size">
                    {[5, 6, 7].map((i) => (
                      <option key={i} value={i}>
                        {i}v{i}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("DH per player|DH par joueur|درهم لكل لاعب")}
                  <input type="number" name="fee" min="0" max={limits.price} required />
                </label>
                <label className="agree">
                  <input type="checkbox" required />
                  {t(
                    "I confirmed this slot, format and fee with the venue.|Créneau, format et tarif confirmés avec le centre.|أكدت الحجز والصيغة والثمن مع الملعب.",
                  )}
                </label>
                <button disabled={busy} className="primary">
                  {t("Post match|Publier|نشر المباراة")}
                </button>
              </form>
            </div>
          )}
          <h2>{t("Manage matches|Gérer les matchs|إدارة المباريات")}</h2>
          {games.map(card)}
        </section>
        <section>
          {moderation()}
          <div className="panel">
            <h2>
              {t("Reports|Signalements|البلاغات")} · {reports.length}
            </h2>
            {reports.map((r) => (
              <div className="listrow" key={r.id}>
                #{r.author} → #{r.target} · Match {r.game} · {reasons[r.reason]}
                <button
                  onClick={() =>
                    confirm(
                      t("Close report?|Clore le signalement ?|إغلاق البلاغ؟"),
                      "resolve",
                      { target: r.id },
                    )
                  }
                >
                  {t("Resolve|Clore|إغلاق")}
                </button>
              </div>
            ))}
          </div>
          {verificationQueue()}
        </section>
      </div>
    );
  }
  function detail(a) {
    if (!a)
      return (
        <p>{t("Match unavailable|Match indisponible|المباراة غير متاحة")}</p>
      );
    let mine = a.squad.find((s) => s.id === a.mine),
      future = a.start > now,
      done = now >= a.start + hour,
      full = a.total >= 2 * a.size;
    return (
      <>
        <div className="matchTicket">
          <div className="ticketLabel"><CalendarDays size={16} /> {dt(a.start)} <b>#{a.id}</b></div>
          <h2>{fields[a.venue][0]}</h2>
          {a.visibility===0 && <div className="inviteStrip">{t("Private match|Match privé|مباراة خاصة")} {a.code && <><small>{t("Invite code|Code à partager|رمز الدعوة")}</small> <b dir="ltr">{a.code}</b></>}</div>}
          <div className="ticketFacts">
            <span><Clock3 size={16}/> 60 min</span>
            <span><Users size={16}/> {a.size}v{a.size}</span>
            <span>{levels[a.level]}</span>
          </div>
          <div className="ticketPrice">
            <Wallet size={19}/><strong>{a.fee} DH</strong>
            {t("per player|par joueur|لكل لاعب")}
          </div>
        </div>
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            mapQuery(a.venue)
          }
        >
          {fields[a.venue][1]}
        </a>
        {!a.cancel && !a.finished && !done && (!a.pending || future) && <>
          {a.creator && (a.mine || a.pending == null) ?
            <LobbyPass key={a.id} game={a.id} path={apiPath} t={t} /> : null}
          {admin && <form onSubmit={e=>{
            e.preventDefault();
            const value=new FormData(e.currentTarget).get("checker");
            send("assignChecker",{game:a.id,target:value ? Number(value) : null});
          }}>
            <label>{t("Trusted pitch attendant for this match|Responsable de ce terrain pour ce match|مسؤول الملعب لهذه المباراة")}
              <select name="checker" defaultValue={a.checker ?? ""}>
                <option value="">{t("No delegate|Aucun délégué|دون تفويض")}</option>
                {queue.filter(u=>u.status===1 && u.cnieUntil>now && u.version===data.version && u.id!==p.id).map(u=>
                  <option key={u.id} value={u.id}>{u.name} · #{u.id}</option>)}
              </select>
            </label>
            <button disabled={busy}>{t("Save QR access|Enregistrer l’accès QR|حفظ إذن المسح")}</button>
          </form>}
        </>}
        {!!mine && future && !a.pending && !a.cancel && (
          <FollowUp a={a} field={fields[a.venue]} t={t} />
        )}
        {a.cancel ? (
          <p>{t("Cancelled|Annulé|ملغاة")}</p>
        ) : (
          <>
            {!!a.pending && (
              <div className="notice">
                {pendingText}
                {admin && approved && future && (
                  <button
                    className="primary"
                    onClick={() =>
                      confirm(
                        t(
                          "Have you confirmed this slot and price with the venue?|Créneau et prix confirmés par le centre ?|هل أكد الملعب الموعد والثمن؟",
                        ),
                        "confirm",
                        { game: a.id, confirmed: true },
                      )
                    }
                  >
                    {t("Confirm booking|Confirmer le terrain|تأكيد الحجز")}
                  </button>
                )}
              </div>
            )}
            {future && !a.pending && (
              <ul className="matchNotes">
                <li><Wallet/>{t("Pay at the pitch.|Paie sur place.|ادفع في الملعب.")}</li>
                <li><RefreshCw/>{t("Check for changes or cancellations before leaving.|Vérifie les changements ou annulations avant de partir.|تأكد من أي تغيير أو إلغاء قبل المغادرة.")}</li>
                <li><Users/>{t("Teams rebalance until kickoff.|Les équipes s’équilibrent jusqu’au coup d’envoi.|يتوازن الفريقان تلقائيا حتى صافرة البداية.")}</li>
              </ul>
            )}
            {future &&
              (a.mine ? (
                a.creator && a.pending ? (
                  <button
                    onClick={() =>
                      confirm(
                        t(
                          "Cancel request for all?|Annuler la demande pour tous ?|إلغاء الطلب للجميع؟",
                        ),
                        "cancel",
                        { game: a.id },
                      )
                    }
                  >
                    {t("Cancel request|Annuler la demande|إلغاء الطلب")}
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      confirm(
                        t("Leave match?|Quitter le match ?|مغادرة المباراة؟"),
                        "leave",
                        { game: a.id },
                      )
                    }
                  >
                    {t("Leave match|Quitter|مغادرة")}
                  </button>
                )
              ) : !approved ? (
                <button className="primary" onClick={() => open("profile")}>
                  {t(
                    "Adult approval required|Validation adulte requise|موافقة البالغين مطلوبة",
                  )}
                </button>
              ) : (
                <form onSubmit={e=>{
                  e.preventDefault();
                  send("join",{game:a.id,position:+new FormData(e.currentTarget).get("position")});
                }}>
                  {!waiting && availableFor(a,p,tier) && !full && <Pitch p={p} t={t}/>}
                <button
                  className="primary"
                  disabled={full || !availableFor(a,p,tier) || busy || !!waiting}
                  type="submit"
                >
                  {waiting
                    ? t(
                        "Finish your current match first|Terminez votre match|أكمل مباراتك أولا",
                      )
                    : full
                      ? t("Full|Complet|مكتمل")
                      : a.level !== tier
                        ? t(
                            "Outside your level|Hors de votre niveau|خارج مستواك",
                          )
                        : !availableFor(a,p,tier) ? t("Renew CIN verification first|Renouvelle ta validation CIN|جدّد التحقق من البطاقة أولا")
                        : t("Join solo|Rejoindre seul|انضم بمفردك")}
                </button>
                </form>
              ))}
            {admin && !a.finished && !(a.creator && a.pending && future) && (
              <button
                className="danger"
                onClick={() =>
                  confirm(
                    t("Cancel for everyone?|Annuler pour tous ?|إلغاء للجميع؟"),
                    "cancel",
                    { game: a.id },
                  )
                }
              >
                {t("Cancel match|Annuler le match|إلغاء المباراة")}
              </button>
            )}
            {mine && (
              <p>
                {t("Your number|Votre numéro|رقمك")} #{mine.id} ·{" "}
                {mine.team
                  ? t("Green|Vert|الأخضر")
                  : t("Purple|Violet|البنفسجي")}
              </p>
            )}
            {(mine || admin) && (!a.finished || admin) && chat(a)}
            {admin && done && !a.pending && !a.finished && (
              <button
                className="primary"
                onClick={() =>
                  confirm(
                    t(
                      "Lock attendance and require scores and reviews from checked-in players?|Figer les présences et demander les scores et évaluations ?|تثبيت الحضور وطلب النتائج والتقييمات؟",
                    ),
                    "finish",
                    { game: a.id },
                  )
                }
              >
                {t("Finalize attendance|Finaliser les présences|تثبيت الحضور")}
              </button>
            )}
            {done && mine && !a.finished && (
              <p>
                {t(
                  "Waiting for the organizer to finalize attendance.|En attente de validation des présences.|بانتظار تثبيت الحضور.",
                )}
              </p>
            )}
            {!!a.finished && !!mine?.present && (
              <>
                {a.result ? (
                  <h3 dir="ltr">
                    🟣 {a.result.purple} – {a.result.green} 🟢
                  </h3>
                ) : (
                  scoreForm(a)
                )}
                <p>
                  {t(
                    "Rate each checked-in teammate before your next match.|Évaluez chaque coéquipier présent avant le prochain match.|قيّم كل زميل حاضر قبل المباراة التالية.",
                  )}
                </p>
              </>
            )}
            {!!a.tally?.length && (
              <div className="panel">
                <b>{t("Reported scores|Scores déclarés|النتائج المرسلة")}</b>
                {a.tally.map((x) => (
                  <p key={x.purple + "-" + x.green} dir="ltr">
                    🟣 {x.purple} – {x.green} 🟢 · {x.votes}×
                  </p>
                ))}
                {a.tally.length > 1 && (
                  <small>
                    {t(
                      "Scores differ. Ask the organizer to review.|Scores différents. Contactez le responsable.|النتائج مختلفة. راجع المنظم.",
                    )}
                  </small>
                )}
              </div>
            )}
            {a.squad.map((s) => (
              <div className="listrow" key={s.id}>
                <b style={{ color: s.team ? "#68edb3" : "#bbabff" }}>
                  {s.name} · {roleName(t,s.position)} #{s.id}{" "}
                  {s.team
                    ? t("Green|Vert|الأخضر")
                    : t("Purple|Violet|البنفسجي")}{" "}
                  {admin ? " · ID " + s.account : ""} {s.present ? "✓" : ""}
                  {s.bio && <small className="squadBio" dir="auto">{s.bio}</small>}
                </b>
                {admin &&
                  !future &&
                  !a.pending &&
                  !a.finished &&
                  !!s.present && (
                    <button
                      onClick={() =>
                        send("present", { target: s.id, undo: true })
                      }
                    >
                      {t("Undo|Annuler|تراجع")}
                    </button>
                  )}
                {admin &&
                  !future &&
                  !a.pending &&
                  !a.finished &&
                  !s.present && (
                    <button
                      onClick={() =>
                        confirm(
                          t(
                            "Confirm attendance?|Confirmer la présence ?|تأكيد الحضور؟",
                          ) +
                            " #" +
                            s.id,
                          "present",
                          { target: s.id },
                        )
                      }
                    >
                      {t("Check in|Présent|حاضر")}
                    </button>
                  )}
                {mine && mine.id !== s.id && (
                  <>
                    {!!mine.present &&
                    !!s.present &&
                    !!a.finished &&
                    mine.team === s.team &&
                    !s.blocked &&
                    !s.rated ? (
                      <button
                        onClick={() => open("rate", { id: a.id, target: s.id })}
                      >
                        {t("Rate|Évaluer|تقييم")}
                      </button>
                    ) : null}
                    <button
                      disabled={s.flagged}
                      onClick={() => open("report", { id: a.id, target: s.id })}
                    >
                      {s.rated ? "✓ · " : ""}
                      {s.flagged
                        ? t("Reported|Signalé|تم الإبلاغ")
                        : t("Report|Signaler|إبلاغ")}
                    </button>
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </>
    );
  }
  function dialog() {
    let k = pop?.type;
    if (!k || (!approved && !["guide","profile","terms","delete","confirm"].includes(k))) return null;
    if (k === "guide") return <Guide t={t} open={open} />;
    if (k === "scanner" && data?.canScan) return <Scanner path={apiPath} t={t} dt={dt} />;
    if (k === "research" && admin) return <Study />;
    if (k === "invitation") {
      const a=pop.match;
      return <div className="matchTicket">
        <div className="ticketLabel"><CalendarDays size={16}/>{dt(a.start)}</div>
        <h2>{fields[a.venue][0]}</h2>
        <div className="ticketFacts">
          <span>{a.size}v{a.size}</span><span>{levels[a.level]}</span>
          <span>{a.fee ? a.fee+" DH" : t("Free|Gratuit|مجانا")}</span>
        </div>
        {!!a.pending && <p>{pendingText}</p>}
        <button className="primary" disabled={busy || a.level!==tier} onClick={()=>send("joinCode",pop.args)}>
          {a.level===tier?t("Join private match|Rejoindre le match privé|انضم للمباراة الخاصة"):t("Outside your level|Hors de ton niveau|خارج مستواك")}
        </button>
      </div>;
    }
    if (k === "request") return requestForm();
    if (k === "game") return detail(g);
    if (k === "joined") return detail(waiting);
    if (k === "delete" || k === "confirm")
      return (
        <>
          <h2>
            {pop.label ||
              t(
                "Delete your profile, places and reviews? Safety reports remain.|Supprimer profil, réservations et avis ? Les signalements restent.|حذف ملفك وحجوزاتك وتقييماتك؟ تبقى البلاغات.",
              )}
          </h2>
          <button
            className="primary"
            disabled={busy}
            onClick={() => send(pop.action || "erase", pop.args)}
          >
            {t("Confirm|Confirmer|تأكيد")}
          </button>
        </>
      );
    if (k === "rate" || k === "report")
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let v = new FormData(e.target);
            send(k, {
              game: pop.id,
              target: pop.target,
              ...(k === "rate"
                ? { comment: v.get("comment"), scores: axes.map((_, i) => +v.get("s" + i)) }
                : { reason: +v.get("reason") }),
            });
          }}
        >
          <h2>
            {k === "rate"
              ? t("Rate|Évaluer|تقييم")
              : t("Report|Signaler|إبلاغ")}{" "}
            #{pop.target}
          </h2>
          {k === "rate" ? (
            <>
              <p>
                {t(
                  "Only rate what you saw. 1 = developing, 5 = excellent. One submission per player.|Notez uniquement ce que vous avez observé. 1 = à améliorer, 5 = excellent. Un seul envoi.|قيّم ما شاهدت فقط. 1 يحتاج لتحسين و5 ممتاز. تقييم واحد.",
                )}
              </p>
              <label>{t("Private feedback · optional|Avis privé · facultatif|ملاحظة خاصة · اختيارية")}
                <textarea name="comment" maxLength={limits.reviewComment} placeholder={t("What worked well? Suggest one improvement.|Un point fort et un conseil pour progresser ?|ما نقطة قوته؟ اقترح نصيحة للتحسن.")}/>
              </label>
              {axes.map((s, i) => (
                <label key={s}>
                  {s}
                  <select name={"s" + i} required defaultValue="">
                    <option value="">—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              ))}
            </>
          ) : (
            <>
              <p>
                {t(
                  "The organizer receives both player IDs. For urgent help contact venue staff directly.|Le responsable reçoit les deux identifiants. En urgence, prévenez le personnel sur place.|يتلقى المنظم رقمي اللاعبين. للحالات العاجلة تواصل مع مسؤولي الملعب مباشرة.",
                )}
              </p>
              <select name="reason">{opts(reasons)}</select>
            </>
          )}
          <button disabled={busy} className="primary">
            {t("Submit|Envoyer|إرسال")}
          </button>
        </form>
      );
    return (
      <>
        {k !== "terms" && profile()}
        <hr />
        {k === "terms" ? (
          <Terms t={t} />
        ) : (
          <>
            <button className="flat" onClick={() => open("terms")}>
              {t(
                "Terms & privacy|Conditions et confidentialité|الشروط والخصوصية",
              )}
            </button>
            <p>
              <a href={"mailto:" + contact}>{contact}</a>
            </p>
          </>
        )}
        {!data.guest && (
          <a href="/signout-with-chatgpt?return_to=/" target="_top">
            {t("Sign out|Déconnexion|تسجيل الخروج")}
          </a>
        )}
      </>
    );
  }
  return (
    <div dir={lang === 2 ? "rtl" : "ltr"} lang={["en", "fr", "ar"][lang]}>
      <header>
        <nav>
          <button className="logo" dir="ltr" onClick={()=>navigate(0)}>
            <span style={{width:38,height:38,background:"url(/favicon.svg) center/contain no-repeat"}} aria-hidden="true" />
            KORA
          </button>
          <div className="links">
            {approved && tabs.map((s, i) => {
              const Icon = navIcons[i];
              return (i !== 3 || admin) && (
              <button
                key={i}
                aria-current={i === tab ? "page" : undefined}
                aria-label={s}
                className={i === tab ? "active" : ""}
                onClick={() => navigate(i)}
              >
                <Icon size={19} aria-hidden="true" />
                <span className="navWide">{s}</span><span className="navShort">{mobileLabels[i]}</span>
              </button>
            );})}
          </div>
          <div className="tools">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => {
                localStorage.koraLang = e.target.value;
                window.dispatchEvent(new Event("storage"));
              }}
            >
              {opts(["EN", "FR", "عربي"])}
            </select>
            {data && (
              <button onClick={() => open("profile")}>
                <UserRound size={16}/> {p ? "#" + p.id : t("Profile|Profil|ملفي")}
              </button>
            )}
          </div>
        </nav>
      </header>
      <main>
        {import.meta.env.DEV && data && (
          <div className="demoBar">
            {data.demo ? <>
              <b>{t("Test accounts|Comptes de test|حسابات تجريبية")}</b>
              <select value={data.demo.index} disabled={busy}
                aria-label={t("Test account|Compte de test|حساب تجريبي")}
                onChange={e=>window.location.search="?demo="+e.target.value}>
                {opts(data.demo.names)}
              </select>
              <button disabled={busy} onClick={()=>confirm(
                t("Reset all demo matches, teams and profiles?|Réinitialiser les matchs, équipes et profils de test ?|إعادة ضبط المباريات والفرق والحسابات التجريبية؟"),
                "resetDemo",{}
              )}>{t("Reset demo|Réinitialiser|إعادة الضبط")}</button>
              <form method="get" action="/"><button>{t("Exit demo|Quitter|خروج")}</button></form>
            </> : <form method="get" action="/">
              <input type="hidden" name="demo" value="0" />
              <button>{t("Developer mode · Open as admin|Mode développeur · Ouvrir en admin|وضع المطور · الدخول كمسؤول")}</button>
            </form>}
          </div>
        )}
        {data?.canScan && <button className="scanLobby" onClick={()=>open("scanner")}>
          <QrCode size={18}/> {t("Scan lobby QR|Scanner le QR du groupe|مسح رمز المباراة")}
        </button>}
        {!approved || tab === 0 ? (
          <Welcome
            t={t}
            data={data}
            p={p}
            open={open}
            approved={approved}
            waiting={waiting}
            onFind={() => {
              if (waiting) open("game", { id: waiting.id });
              else
                document
                  .getElementById("matches")
                  ?.scrollIntoView({ block: "start" });
            }}
          />
        ) : (
          <div className="intro">
            <h1>{tabs[tab]}</h1>
            <p>
              {
                [
                  "Nador · " +
                    t(
                      "Join solo. Play at your level. Adults only.|Rejoignez un match à votre niveau. Adultes uniquement.|انضم بمفردك والعب حسب مستواك. للبالغين فقط.",
                    ),
                  t(
                    "Your schedule and the last 30 days|Votre agenda et les 30 derniers jours|جدولك وآخر 30 يوما",
                  ),
                  t(
                    "Nador · All-time record|Nador · Bilan complet|الناظور · السجل الكامل",
                  ),
                  t("Nador time|Heure de Nador|توقيت الناظور"),
                  t("Nador · All time|Nador · Depuis le début|الناظور · كل المواسم"),
                ][tab]
              }
            </p>
          </div>
        )}
        {err && data && <div role="status" className="refreshError">
          <span>{t("Showing the last update. Check your connection.|Dernières données disponibles. Vérifie ta connexion.|نعرض آخر تحديث. تحقق من الاتصال.")}</span>
          <button onClick={read}>{t("Retry|Réessayer|إعادة المحاولة")}</button>
        </div>}
        {err && !data ? (
          <div className="panel">
            {err === "login" ? (
              <a target="_top" href="/signin-with-chatgpt?return_to=/">
                {t(
                  "Sign in with ChatGPT|Connexion avec ChatGPT|الدخول عبر ChatGPT",
                )}
              </a>
            ) : (
              <button onClick={read}>
                {t(
                  "Connection failed. Retry|Échec de connexion. Réessayer|فشل الاتصال. أعد المحاولة",
                )}
              </button>
            )}
          </div>
        ) : !data ? (
          <p>{t("Loading…|Chargement…|تحميل…")}</p>
        ) : !approved ? (
          <>
            <section className="panel access">
              <h2><ShieldCheck size={26}/> {t("Verify your CIN to play|Vérifie ta CIN pour jouer|تحقّق من بطاقتك للعب")}</h2>
              <p>{!data.videoEnabled ? t("Arrange an in-person check with the organizer.|Prenez rendez-vous avec le responsable sur place.|رتّب موعدا حضوريا مع المنظم.") : t("Verify your original Moroccan CNIE by live video or in person.|Faites vérifier votre CNIE marocaine originale par vidéo en direct ou sur place.|تحقق من أصل بطاقتك الوطنية المغربية عبر فيديو مباشر أو حضوريا.")}</p>
              {p && p.version !== data.version && <p>{t("Review the updated rules in your profile to continue.|Consultez les nouvelles règles dans votre profil pour continuer.|راجع القواعد المحدثة في ملفك للمتابعة.")}</p>}
              {data.guest ? (
                <a className="primary" target="_top" href="/signin-with-chatgpt?return_to=/">
                  {t("Start verification|Commencer la vérification|بدء التحقق")}
                </a>
              ) : p && p.version === data.version ? profile() : (
                <button className="primary" onClick={() => open("profile")}>
                  {t("Start verification|Commencer la vérification|بدء التحقق")}
                </button>
              )}
              {p && <button onClick={read}>{t("Refresh status|Actualiser le statut|تحديث الحالة")}</button>}
              <details>
                <summary>{t("Ages 13–17 · Closed|13–17 ans · Fermé|من 13 إلى 17 سنة · مغلق")}</summary>
                <p>{t("A separate youth pilot is planned with guardian approval and an in-person CIN check. Registration is closed. Do not send documents.|Un pilote séparé est prévu avec accord du représentant légal et contrôle de la CIN en personne. Inscriptions fermées. N’envoyez aucun document.|نخطط لبرنامج منفصل بموافقة ولي الأمر وفحص البطاقة الوطنية حضوريا. التسجيل مغلق. لا ترسل أي وثائق.")}</p>
              </details>
              <button className="flat" onClick={()=>open("terms")}>{t("Terms & privacy|Conditions et confidentialité|الشروط والخصوصية")}</button>
            </section>
            {admin && p?.version === data.version && verificationQueue()}
            <Fields t={t} />
          </>
        ) : (
          <>
            {data.assignment && (
              <div className="panel">{checkForm(data.assignment)}</div>
            )}
            <div id="matches" />
            {approved && tab < 2 && playerStatus()}
            {tab===0 && approved && <div className="matchTools">
              <Dates t={t} today={localTime(now).slice(0,10)} value={day} change={Y}/>
              {!waiting && <details>
                <summary>{t("Join with a code|Rejoindre avec un code|انضم برمز")}</summary>
                <form onSubmit={e=>{
                  e.preventDefault();
                  const v=new FormData(e.currentTarget);
                  send("previewCode",{code:v.get("code").trim(),position:+v.get("position")});
                }}>
                  <label>{t("Invite code|Code d’invitation|رمز الدعوة")}
                    <input name="code" required pattern="[a-fA-F0-9]{8}" maxLength={8} dir="ltr" placeholder="A1B2C3D4"/>
                  </label>
                  <Pitch p={p} t={t}/>
                  <button className="primary" disabled={busy}>{t("Preview match|Voir le match|عرض المباراة")}</button>
                </form>
              </details>}
            </div>}
            {tab === 0 && approved && (
              <div className="filters">
                <select
                  aria-label={t("Pitch|Terrain|الملعب")}
                  value={filter}
                  onChange={(e) => {
                    let n = +e.target.value;
                    F(n);
                    if (n >= 0) V(n);
                  }}
                >
                  <option value="-1">
                    {t("All fields|Tous les terrains|كل الملاعب")}
                  </option>
                  {fieldOptions}
                </select>
                <select
                  aria-label={t("Level|Niveau|المستوى")}
                  value={lev}
                  onChange={(e) => H(+e.target.value)}
                >
                  <option value="-1">
                    {t("All levels|Tous niveaux|كل المستويات")}
                  </option>
                  {opts(levels)}
                </select>
                <input
                  aria-label={t("Date|Date|التاريخ")}
                  type="date"
                  value={day}
                  onChange={(e) => Y(e.target.value)}
                />
                <select
                  aria-label={t("Price|Prix|السعر")}
                  value={maximum}
                  onChange={(e) => X(+e.target.value)}
                >
                  {[500, 0, 30, 50, 75, 100].map((n) => (
                    <option value={n} key={n}>
                      {n === 500
                        ? t("Any price|Tous les prix|كل الأسعار")
                        : n===0 ? t("Free|Gratuit|مجانا") : "≤ " + n + " DH"}
                    </option>
                  ))}
                </select>
                <button onClick={clear}>{t("Reset|Réinitialiser|مسح")}</button>
                <button className="mapjump" onClick={() => map(venue)}>
                  {t("Map|Carte|الخريطة")}
                </button>
              </div>
            )}
            {tab < 2 ? (
              <div className={tab===1 ? "scheduleView" : "layout"}>
                <section>
                  {approved &&
                    !waiting &&
                    tab === 0 &&
                    shown.some((x) => picks.includes(x)) && (
                      <div className="pick">
                        <b>
                          {t(
                            "Suggested for your level|Recommandé à votre niveau|مقترح لمستواك",
                          )}
                        </b>
                        {summary(picks.find((x) => shown.includes(x)))}
                      </div>
                    )}
                  {approved && (
                    <>
                      <div className="row">
                        <h2>
                          {tab === 0
                            ? t("Open matches|Matchs ouverts|المباريات المتاحة")
                            : t("Match list|Liste des matchs|قائمة المباريات")}{" "}
                          <span className="matchCount">{shown.length}</span>
                        </h2>
                        <button className="flat" onClick={read}>
                          <RefreshCw size={15}/> {t("Refresh|Actualiser|تحديث")}
                        </button>
                      </div>
                      <div className="matchList">{shown.map(card)}</div>
                      {!shown.length && approved && (
                        <div className="emptyMatches">
                          <CalendarDays size={26}/>
                          <div>
                            <h3>{tab===0 && filtered ? t("No matches fit these filters|Aucun match avec ces filtres|لا توجد مباريات بهذه الخيارات") : tab===0?t("No matches here yet|Pas encore de match ici|لا مباريات هنا بعد"):t("Your calendar is clear|Ton agenda est libre|جدولك فارغ")}</h3>
                            <p>{tab===0?t("Try another pitch or propose a time that suits you.|Change de terrain ou propose une heure qui te convient.|جرّب ملعبا آخر أو اقترح موعدا يناسبك."):t("Join a game to see it here.|Rejoins un match pour le retrouver ici.|انضم لمباراة لتظهر هنا.")}</p>
                            {tab===0 && filtered ? <button onClick={clear}>{t("Clear filters|Effacer les filtres|مسح الفلاتر")}</button> : tab===1?<button onClick={()=>navigate(0)}>{tabs[0]}</button>:<a href="#fields"><MapPin size={15}/> {t("Explore pitches|Voir les terrains|استكشف الملاعب")}</a>}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {tab === 0 && (
                    <Fields t={t} selected={venue} select={id=>{
                      F(id);
                      setChosen(id);
                      map(id);
                    }} />
                  )}
                </section>
                {tab===0 && <aside className="pitchmap" id="map">
                  <div>
                    <select
                      aria-label={t("Map|Carte|الخريطة")}
                      value={venue}
                      onChange={(e) => {
                        V(+e.target.value);
                        F(+e.target.value);
                      }}
                    >
                      {fieldOptions}
                    </select>
                  </div>
                  {withMap ? (
                    <iframe
                      title={f[0]}
                      src={
                        "https://www.google.com/maps?q=" +
                        query +
                        "&z=16&output=embed"
                      }
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="pitchArt"
                      style={{
                        minHeight: 250,
                        display: "flex",
                        alignItems: "end",
                      }}
                    >
                      <button onClick={() => A(true)}>
                        {t(
                          "Load Google Maps|Afficher Google Maps|تحميل خرائط Google",
                        )}
                      </button>
                    </div>
                  )}
                  <div>
                    <h3>{f[0]}</h3>
                    <p>{f[1]}{f[1] !== "Nador" && ", Nador"}</p>
                    <p style={{ margin: "12px 0" }} className="mini">
                      {t(
                        "Opening the map connects to Google. Kora never requests your GPS position.|La carte se connecte à Google. Kora ne demande pas votre position GPS.|الخريطة تتصل بغوغل. كورة لا يطلب موقعك.",
                      )}
                    </p>
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={
                        "https://www.google.com/maps/search/?api=1&query=" +
                        query
                      }
                    >
                      {t(
                        "Open in Google Maps|Ouvrir dans Google Maps|فتح في خرائط Google",
                      )}
                    </a>
                  </div>
                </aside>}
              </div>
            ) : tab === 2 ? (
              p ? (
                <>
                  <Career data={data} t={t} navigate={navigate} />
                  {approved && <PlayerCard {...{p,t,busy,send}} feedback={data.feedback}/>}
                  {chart()}
                </>
              ) : (
                <div className="panel">
                  {t(
                    "Choose a starting level to see your skill chart.|Choisissez votre niveau pour voir votre graphique.|اختر مستواك لعرض مخطط المهارات.",
                  )}
                </div>
              )
            ) : tab === 4 ? (
              <Teams data={data} t={t} send={send} busy={busy} confirm={confirm} />
            ) : admin ? (
              organizer()
            ) : null}
            {tab === 0 && <Partners t={t} />}
            <footer>
              <button className="flat" onClick={() => open("terms")}>
                {t(
                  "Terms & privacy|Conditions et confidentialité|الشروط والخصوصية",
                )}
              </button>{" "}
              · Nador · 18+
            </footer>
          </>
        )}
      </main>
      <dialog ref={modal} onCancel={() => P(null)}>
        <div className="row">
          <b>KORA</b>
          <button
            className="flat"
            aria-label="Close"
            onClick={() => P(null)}
            style={{ fontSize: 24 }}
          >
            ×
          </button>
        </div>
        {pop && msg && (
          <div
            role="status"
            className="notice"
            style={{ position: "sticky", top: 0, zIndex: 2 }}
          >
            {msg}
          </div>
        )}
        {dialog()}
      </dialog>
      {!pop && msg && (
        <div className="banner" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
