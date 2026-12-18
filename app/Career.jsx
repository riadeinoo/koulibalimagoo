import { BadgeCheck, Footprints, Medal, Trophy, Users } from "lucide-react";

export default function Career({ data, t, navigate }) {
  const { p, career, team, ready, rating } = data;
  const { played, settled, wins, draws, losses, reviewers } = career;
  const milestones = [
    [Footprints, t("First match|Premier match|أول مباراة"), played, 1],
    [Trophy, t("First win|Première victoire|أول فوز"), wins, 1],
    [Users, t("Peer rated|Évalué par 3 joueurs|تقييم 3 لاعبين"), reviewers, 3],
    [Medal, t("10 matches|10 matchs|10 مباريات"), played, 10],
  ];
  return (
    <section className="career">
      <div className="playerPass">
        <div className="row">
          <b dir="ltr">KORA / NADOR</b>
          <span><BadgeCheck size={18} /> CIN · #{p.id}</span>
        </div>
        <div className="identity">
          <strong>{rating}</strong>
          <div>
            <small>{ready ? t("Skill rating|Niveau|المستوى") : t("Provisional|Provisoire|مبدئي")}</small>
            <h2 dir="auto">{p.name}</h2>
          </div>
        </div>
        <button onClick={() => navigate(4)}>
          <Users size={17} /> {team?.name || t("Find or create a team|Rejoindre ou créer une équipe|انضم إلى فريق أو أنشئ فريقا")}
        </button>
      </div>
      <div className="panel record">
        <div className="row">
          <h2>{t("Match record|Bilan des matchs|سجل المباريات")}</h2>
          <button className="flat" onClick={() => navigate(1)}>{t("My matches|Mes matchs|مبارياتي")}</button>
        </div>
        <dl>
          {[
            [t("Played|Joués|المباريات"), played],
            [t("Wins|Victoires|فوز"), wins],
            [t("Draws|Nuls|تعادل"), draws],
            [t("Losses|Défaites|خسارة"), losses],
            [t("Win rate|Taux de victoire|نسبة الفوز"), settled ? Math.round(100*wins/settled) + "%" : "—"],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p>{t("Awaiting agreement|En attente d’accord|في انتظار الاتفاق")} · {played-settled}</p>
        <details className="rulesInfo"><summary>{t("How are scores confirmed?|Comment valider un score ?|كيف تُعتمد النتائج؟")}</summary><small>{t("Results count when more than half the attendees agree on the exact score, with votes from both sides.|Le résultat compte si plus de la moitié des présents, des deux équipes, confirment le même score.|تُحتسب النتيجة عندما يتفق أكثر من نصف الحاضرين من الفريقين على نفس الحصيلة.")}</small></details>
      </div>
      <section className="milestones">
        <h2>{t("Achievements|Distinctions|الإنجازات")}</h2>
        <div>
          {milestones.map(([Icon, label, value, goal]) =>
            <article key={label} className={value>=goal ? "earned" : ""}>
              <Icon size={22} />
              <b>{label}</b>
              <span>{value>=goal ? t("Earned|Obtenu|مكتسب") : Math.min(goal,value)+" / "+goal}</span>
              <progress aria-label={label} value={Math.min(goal,value)} max={goal} />
            </article>
          )}
        </div>
      </section>
    </section>
  );
}
