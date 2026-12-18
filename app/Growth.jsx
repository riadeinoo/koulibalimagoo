import MatchBall from "./MatchBall";
import { Daily } from "./Daily";
import { useEffect, useState } from "react";
import sources from "./research.json";
import {
  MapPin,
  ShieldCheck,
  UsersRound,
  CalendarPlus,
  Copy,
  ArrowUpRight,
  CirclePlay,
  Goal,
  Store,
  ChevronRight, ChevronLeft, Pause, Play,
} from "lucide-react";
import { contact } from "./Terms";
export function Welcome({ t, open, data, p, approved, waiting, onFind }) {
  const [slide,show]=useState(0);
  const [paused,pause]=useState(false);
  const [reduced,reduce]=useState(false);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>reduce(media.matches);
    const initial=setTimeout(update,0);
    media.addEventListener("change",update);
    return ()=>{clearTimeout(initial);media.removeEventListener("change",update);};
  },[]);
  useEffect(()=>{
    if(paused || reduced) return;
    const timer=setInterval(()=>{if(!document.hidden)show((slide+1)%3);},7500);
    return ()=>clearInterval(timer);
  },[paused,reduced,slide]);
  function select(i){show((i+3)%3);}
  const isNew = !p || p.version !== data?.version;
  const action = approved
    ? waiting
      ? t("Open my lobby|Mon groupe|مجموعتي")
      : t("Find a match|Trouver un match|ابحث عن مباراة")
    : data?.guest
      ? t("Sign in to play|Se connecter|تسجيل الدخول")
      : isNew
        ? t("Create my profile|Créer mon profil|إنشاء ملفي")
        : t("Check my status|Voir mon statut|حالة حسابي");
  return (
    <>
      <section className={"hero slide"+slide+(paused?" paused":"")} onFocus={e=>{if(!e.target.closest(".slides"))pause(true);}}>
        <div key={slide} className="slideArt" aria-hidden="true">
        {slide===1 ? <div className="cleats"/> : slide===2 ? <div className="drillArt"><i/><i/><i/></div> : <MatchBall paused={paused || reduced}/>}
        </div>
        <div className="heroCopy">
          <div className="overline">
            <MapPin size={16} />
            {t("Nador|Nador|الناظور")} <span /> 18+
          </div>
          {slide===0 ? <>
          <h1>
            {t("No team?|Sans équipe ?|بلا فريق؟")}
            <br />
            <em>{t("Play anyway.|Joue quand même.|العب معنا.")}</em>
          </h1>
          <p>
            {t(
              "Come solo. Find a match at your level in Nador.|Viens en solo. Trouve un match à ton niveau à Nador.|تعال بمفردك والعب مع لاعبين من مستواك في الناظور.",
            )}
          </p>
          </> : slide===1 ? <>
            <h1>{t("Boots on.|Crampons prêts ?|اربط حذاءك.")}<br/><em>{t("Game on.|À toi de jouer !|حان اللعب.")}</em></h1>
            <p>{t("Find a pitch in Nador, check access and bring your squad.|Trouve un terrain à Nador, vérifie les disponibilités et rassemble ton équipe.|اعثر على ملعب بالناظور وتأكد من توفره واجمع فريقك.")}</p>
          </> : <>
            <h1>{t("One day.|Un jour.|كل يوم.")}<br/><em>{t("One challenge.|Un défi.|تحدٍ جديد.")}</em></h1>
            <p>{t("Build your touch with a short football drill. A new challenge arrives at midnight in Nador.|Travaille ta technique avec un exercice court. Nouveau défi à minuit, heure de Nador.|طوّر مهارتك بتمرين قصير. تحدٍّ جديد عند منتصف الليل بتوقيت الناظور.")}</p>
          </>}
          <div className="heroButtons">
            {data?.guest ? (
              <a
                className="kick"
                target="_top"
                href="/signin-with-chatgpt?return_to=/"
              >
                {action}
                <ChevronRight size={19} />
              </a>
            ) : (
              <button
                className="kick"
                disabled={!data}
                onClick={() => (approved ? onFind() : open("profile"))}
              >
                {action}
                <ChevronRight size={19} />
              </button>
            )}
            <button className="light" onClick={() => open("guide")}>
              <CirclePlay size={19} />
              {t("How it works|Comment ça marche|كيف تعمل؟")}
            </button>
          </div>
          {slide===2 ? <a className="findFields" href="#daily">{t("See today’s challenge|Voir le défi du jour|شاهد تحدي اليوم")} ↓</a> : <a className="findFields" href="#fields">{t("Explore Nador fields|Voir les terrains de Nador|اكتشف ملاعب الناظور")} ↓</a>}
        </div>
        <div className="slides" dir="ltr">
          <button aria-label={t("Previous|Précédent|السابق")} onClick={()=>select(slide-1)}><ChevronLeft size={18}/></button>
          <span>0{slide+1} / 03</span>
          <button aria-label={t("Next|Suivant|التالي")} onClick={()=>select(slide+1)}><ChevronRight size={18}/></button>
          {!reduced && <button aria-label={paused?t("Play|Lecture|تشغيل"):t("Pause|Pause|إيقاف")} onClick={()=>pause(value=>!value)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}
        </div>
      </section>
      <Daily t={t} scope={data?.demo ? "demo-"+data.demo.index : p ? "player-"+p.id : "guest"}/>
      <div className="benefits">
        {[
          [
            UsersRound,
            t("Come solo|Viens en solo|العب بمفردك"),
            t(
              "Balanced teams from 5v5 to 7v7|Équipes équilibrées de 5 à 7|فرق متوازنة من 5 إلى 7 لاعبين",
            ),
          ],
          [
            ShieldCheck,
            t("National ID required|CNIE obligatoire|البطاقة الوطنية إلزامية"),
            t(
              "Original CIN · 18+|CIN originale · 18+|أصل البطاقة للبالغين",
            ),
          ],
          [
            Goal,
            t("No Kora fees|Sans frais Kora|بدون رسوم كورة"),
            t(
              "Pay the pitch directly|Paiement direct au terrain|ادفع للملعب مباشرة",
            ),
          ],
        ].map(([Icon, title, body]) => (
          <div key={title}>
            <span>
              <Icon size={24} />
            </span>
            <div>
              <strong>{title}</strong>
              <p>{body}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
export function Guide({ t, open }) {
  return (
    <div className="guide">
      <h2>{t("Your first match|Ton premier match|مباراتك الأولى")}</h2>
      {[
        [
          t("Set your level|Choisis ton niveau|اختر مستواك"),
          t(
            "Create a personal account with your legal name and pick your starting level. No team or invite code needed once you have site access.|Crée ton profil avec ton nom complet et choisis ton niveau. Aucune équipe à constituer.|أنشئ ملفك باسمك الكامل واختر مستواك. لا تحتاج إلى فريق.",
          ),
        ],
        [
          t("Verify your CIN|Vérifie ta CIN|تحقق من بطاقتك"),
          t(
            "Choose an available review option in your profile. Show your original CNIE and profile code. Never send a copy.|Choisis un mode de contrôle disponible dans ton profil. Montre ta CNIE et ton code de profil. N’envoie aucune copie.|اختر طريقة التحقق المتاحة في ملفك. اعرض أصل البطاقة ورمز الملف ولا ترسل نسخة.",
          ),
        ],
        [
          t("Find your game|Choisis ton match|اختر مباراتك"),
          t(
            "Choose a suggested lobby or request a slot. Wait for confirmation and check the per-player price before travelling.|Rejoins un groupe ou propose un créneau. Vérifie la confirmation et le prix par personne avant de partir.|انضم لمجموعة أو اقترح موعدا. تحقق من الحجز والثمن لكل لاعب قبل الذهاب.",
          ),
        ],
        [
          t("Share the score|Indique le score|سجّل النتيجة"),
          t(
            "After attendance is confirmed, submit the result and rate your teammates to unlock the next match.|Après validation des présences, indique le score et évalue tes coéquipiers avant le prochain match.|بعد تثبيت الحضور، سجل النتيجة وقيّم زملاءك للمشاركة مجددا.",
          ),
        ],
      ].map(([title, body], i) => (
        <section key={i}>
          <span>{i + 1}</span>
          <div>
            <b>{title}</b>
            <p>{body}</p>
          </div>
        </section>
      ))}
      <a href={"mailto:" + contact + "?subject=Kora%20CNIE"}>
        {t(
          "Arrange an in-person check|Demander un rendez-vous|طلب موعد للتحقق",
        )}
      </a>
      <button className="primary" onClick={() => open("terms")}>
        {t("Read the rules|Lire les règles|قراءة القواعد")}
      </button>
    </div>
  );
}
export function Partners({ t }) {
  return (
    <section className="partners">
      <Store size={27} />
      <div>
        <h2>
          {t(
            "Run a pitch in Nador?|Vous gérez un terrain à Nador ?|تدير ملعبا بالناظور؟",
          )}
        </h2>
        <p>
          {t(
            "Got a spare hour on your pitch? Send us the address, time and price.|Un créneau libre ? Envoyez-nous l’adresse, l’heure et le tarif.|لديك موعد شاغر؟ شاركنا عنوان الملعب والأوقات المتوفرة والثمن لمناقشة تجربة.",
          )}
        </p>
      </div>
      <a
        href={
          "mailto:" +
          contact +
          "?subject=Kora%20%7C%20Nador%20venue%20pilot"
        }
      >
        {t("Partner with Kora|Contacter Kora|تواصل مع كورة")}{" "}
        <ArrowUpRight size={18} />
      </a>
    </section>
  );
}
export function Insights({ stats = {}, t, open }) {
  const [rate, R] = useState(0),
    [cost, C] = useState(0);
  return (
    <div className="panel metrics">
      <h2>{t("Last 30 days|30 derniers jours|آخر 30 يوما")}</h2>
      <p>
        {t(
          "Finalized matches only. Deleted profiles no longer count toward attendance.|Matchs finalisés, hors présences des comptes supprimés.|المباريات المكتملة فقط، دون حضور الحسابات المحذوفة.",
        )}
      </p>
      <div>
        {[
          [t("Matches|Matchs|المباريات"), stats.games || 0],
          [
            t("Places filled|Places occupées|الأماكن المشغولة"),
            stats.capacity
              ? Math.round((100 * stats.seats) / stats.capacity) + "%"
              : "—",
          ],
          [
            t("Played twice or more|Au moins deux matchs|مباراتان أو أكثر"),
            (stats.returningPlayers || 0) + " / " + (stats.players || 0),
          ],
        ].map(([label, value]) => (
          <section key={label}>
            <strong>{value}</strong>
            <small>{label}</small>
          </section>
        ))}
      </div>
      <details>
        <summary>
          {t("Model a venue fee|Simuler une commission|محاكاة عمولة الملعب")}
        </summary>
        <p>
          {t(
            "What if a venue paid for each completed match? Illustrative only. No fees are charged.|Et si un centre payait par match terminé ? Simulation sans facturation.|ماذا لو دفع الملعب عن كل مباراة مكتملة؟ محاكاة فقط بلا رسوم فعلية.",
          )}
        </p>
        <label>
          {t(
            "Fee per match (DH)|Commission par match (DH)|العمولة للمباراة (درهم)",
          )}
          <input
            type="number"
            min="0"
            value={rate}
            onChange={(e) => R(Math.max(0, +e.target.value))}
          />
        </label>
        <label>
          {t("Total costs (DH)|Coûts totaux (DH)|مجموع التكاليف (درهم)")}
          <input
            type="number"
            min="0"
            value={cost}
            onChange={(e) => C(Math.max(0, +e.target.value))}
          />
        </label>
        <strong>
          {t("Estimated net|Net estimé|صافي تقديري")} ·{" "}
          {((stats.games || 0) * rate - cost).toFixed(2)} DH
        </strong>
      </details>
      <button className="flat" onClick={() => open("research")}>
        {t(
          "Design & growth study · 20 videos|Étude design et croissance · 20 vidéos|دراسة التصميم والنمو · 20 فيديو",
        )}
      </button>
    </div>
  );
}
export function Study() {
  return (
    <article className="terms" dir="ltr" lang="en">
      <h2>Kora field notes</h2>
      <p>
        17 December 2026 · I ranked 19 design and 28 business videos by the view
        counts displayed on Glasp, keeping ten per category. These are snapshots
        from search results with varied publication dates, not a live YouTube
        leaderboard. Notes draw on summaries and available transcript excerpts.
      </p>
      <h3>First Nador pilot</h3>
      <p>
        Try one recurring evening at one venue. Ask the venue which hour usually
        goes empty. Track occupied places and how many players come back before
        adding another slot.
      </p>
      <p>
        Compare four similar sessions before deciding whether to expand. Ask the
        manager what they would pay for a filled hour. Model that fee against
        operating costs. Agree the terms in writing before introducing any
        charge.
      </p>
      {["Web and mobile design", "Monetization and marketplace growth"].map(
        (title, i) => (
          <section key={i}>
            <h3>{title}</h3>
            <ol>
              {sources.slice(i * 10, i * 10 + 10).map((v) => (
                <li key={v.url}>
                  <a href={v.url} target="_blank" rel="noreferrer">
                    {v.title}
                  </a>{" "}
                  <small>{v.views}</small>
                  <p>{v.lesson}</p>
                </li>
              ))}
            </ol>
          </section>
        ),
      )}
    </article>
  );
}
export function FollowUp({ a, field, t }) {
  const [copied, setCopied] = useState(false);
  function add() {
    const stamp = (m) =>
      new Date(m).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const file = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Kora//Nador//EN",
      "BEGIN:VEVENT",
      "UID:kora-" + a.id + "@" + location.hostname,
      "DTSTAMP:" + stamp(Date.now()),
      "DTSTART:" + stamp(a.start),
      "DTEND:" + stamp(a.start + 3600000),
      "SUMMARY:Kora · " + field[0],
      "LOCATION:" + [field[0], field[1], ...(field[1] === "Nador" ? [] : ["Nador"])].join(" · ").replace(/,/g, "\\,"),
      "DESCRIPTION:Check Kora before travelling.",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([file], { type: "text/calendar" }),
    );
    link.download = "Kora-" + a.id + ".ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }
  return (
    <div className="follow">
      <button onClick={add}>
        <CalendarPlus size={17} />{" "}
        {t("Add to calendar|Ajouter au calendrier|إضافة للتقويم")}
      </button>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.origin + "/");
            setCopied(true);
          } catch {
            setCopied("manual");
          }
        }}
      >
        <Copy size={16} />{" "}
        {copied === true
          ? t("Copied|Copié|تم النسخ")
          : t("Copy Kora link|Copier le lien Kora|نسخ رابط كورة")}
      </button>
      {copied === "manual" && (
        <input
          readOnly
          onFocus={(e) => e.target.select()}
          value={location.origin + "/"}
        />
      )}
      <small>
        {t(
          "A calendar copy won’t update automatically. The link shares only the homepage and grants no access.|Le calendrier ne se met pas à jour. Le lien mène à l’accueil sans accorder l’accès.|لن يتحدث التقويم تلقائيا. الرابط للصفحة الرئيسية فقط ولا يمنح حق الدخول.",
        )}
      </small>
    </div>
  );
}
