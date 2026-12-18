import { limits } from "./limits.mjs";
export default function Teams({ data, t, send, busy, confirm }) {
  const { p, team, rankings } = data;
  const captain = p.id === p.teamId;
  function submit(action) {
    return event => {
      event.preventDefault();
      send(action, Object.fromEntries(new FormData(event.currentTarget)));
    };
  }
  return (
    <div className="layout clubs">
      <section className="panel">
        <h2>{team?.name || t("My team|Mon équipe|فريقي")}</h2>
        <p>{t("Register one squad for future tournaments. Matchmaking stays individual.|Inscrivez une équipe pour les futurs tournois. Les matchs restent individuels.|سجّل فريقا واحدا للبطولات المقبلة. يبقى الانضمام للمباريات فرديا.")}</p>
        {!team ? <>
          <form onSubmit={submit("teamCreate")}>
            <label>{t("Team name|Nom de l’équipe|اسم الفريق")}
              <input required name="name" minLength={3} maxLength={limits.teamName} placeholder="Atlas FC" />
            </label>
            <button className="primary" disabled={busy}>{t("Create team|Créer une équipe|إنشاء فريق")}</button>
          </form>
          <hr />
          <form onSubmit={submit("teamJoin")}>
            <label>{t("Private invitation code|Code privé d’invitation|رمز الدعوة الخاص")}
              <input required name="invite" dir="ltr" pattern="[a-fA-F0-9]{16}" maxLength={16} />
            </label>
            <button disabled={busy}>{t("Join team|Rejoindre l’équipe|الانضمام للفريق")}</button>
          </form>
        </> : <>
          {captain && <div className="notice">
            <p>{t("Share only with your players. Anyone verified with this code can join.|Réservé à vos joueurs. Tout joueur vérifié muni du code peut rejoindre l’équipe.|شارك الرمز مع لاعبيك فقط. يمكن لأي لاعب موثّق يملك الرمز الانضمام.")}</p>
            <code dir="ltr">{team.invite}</code>
            <button disabled={busy} onClick={()=>send("teamRotate")}>{t("Replace code|Changer le code|تغيير الرمز")}</button>
          </div>}
          <h3>{t("Verified roster|Effectif vérifié|اللاعبون الموثّقون")} · {team.members.length}</h3>
          {team.members.map(m=><div className="listrow" key={m.id}>
            <b>{m.name} · #{m.id}</b>
            {m.id===p.teamId ? t("Captain|Capitaine|القائد") : captain &&
              <button disabled={busy} onClick={()=>confirm(t("Remove player?|Retirer ce joueur ?|حذف اللاعب؟")+" #"+m.id,"teamRemove",{target:m.id})}>{t("Remove|Retirer|حذف")}</button>}
          </div>)}
          <button className="danger" disabled={busy} onClick={()=>confirm(
            captain ? t("Disband this team for everyone?|Dissoudre cette équipe ?|حل هذا الفريق للجميع؟") : t("Leave this team?|Quitter cette équipe ?|مغادرة الفريق؟"),
            "teamLeave",{teamId:p.teamId})}>
            {captain ? t("Disband team|Dissoudre l’équipe|حل الفريق") : t("Leave team|Quitter l’équipe|مغادرة الفريق")}
          </button>
        </>}
      </section>
      <section className="panel">
        <h2>{t("Player rankings|Classement des joueurs|ترتيب اللاعبين")}</h2>
        <details className="rulesInfo"><summary>{t("Nador Top 10 · How to qualify|Top 10 de Nador · Comment y entrer ?|أفضل 10 في الناظور · شروط التأهل")}</summary><p>{t("Top 10 across Nador. Only completed matches with confirmed attendance count. Skill scores require three different reviewers.|Top 10 à Nador. Seuls les matchs terminés avec présence confirmée comptent. Trois évaluateurs distincts sont requis pour la note.|أفضل عشرة في الناظور. تُحتسب المباريات المكتملة بحضور مؤكد فقط. يتطلب التقييم ثلاثة لاعبين مختلفين.")}</p></details>
        <label className="agree"><input type="checkbox" checked={!!p.ranked} disabled={busy} onChange={e=>send("ranking",{show:e.target.checked})}/>
          {t("Show my first name, last initial, player ID and results to verified players.|Afficher mon prénom, initiale du nom, identifiant et résultats aux joueurs vérifiés.|عرض اسمي الأول والحرف الأول من النسب ومعرّفي ونتائجي للاعبين الموثّقين.")}
        </label>
        {["played","points"].map(key=><div key={key}>
          <h3>{key==="played"?t("Most matches played|Matchs joués|الأكثر مشاركة"):t("Highest rated · /100|Meilleures notes · /100|الأعلى تقييما من 100")}</h3>
          {!rankings[key].length && <p className="emptyRanking">{t("No qualifying players yet.|Aucun joueur éligible pour le moment.|لا يوجد لاعبون مؤهلون بعد.")}</p>}
          {rankings[key].map(r=><div className="standing" key={r.id}>
            <span>{1+rankings[key].findIndex(x=>x[key]===r[key])}</span>
            <b>{r.name} · #{r.id}</b><strong>{r[key]}</strong>
          </div>)}
        </div>)}
      </section>
    </div>
  );
}
