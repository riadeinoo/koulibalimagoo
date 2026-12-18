import { useState } from "react";
import { LockKeyhole, Globe2, PencilLine, MessageSquareText } from "lucide-react";
import { limits } from "./limits.mjs";

const roles = [
  ["GK", "Goalkeeper|Gardien|حارس المرمى",50,87],
  ["LB","Left back|Latéral gauche|ظهير أيسر",12,68],
  ["CB","Centre back|Défenseur central|قلب دفاع",50,68],
  ["RB","Right back|Latéral droit|ظهير أيمن",88,68],
  ["DM","Holding midfielder|Milieu défensif|وسط دفاعي",32,49],
  ["CM","Central midfielder|Milieu central|وسط ميدان",68,49],
  ["AM","Playmaker|Meneur de jeu|صانع ألعاب",50,31],
  ["LW","Left wing|Ailier gauche|جناح أيسر",12,18],
  ["ST","Striker|Avant-centre|رأس حربة",50,12],
  ["RW","Right wing|Ailier droit|جناح أيمن",88,18],
  ["","Any position|Tous postes|أي مركز"]
];
export const roleName = (t,i) => t(roles[i ?? 10][1]);

export function Pitch({t,p}) {
  const [role,choose] = useState(p.preferredPosition ?? 10);
  return <div className="rolePicker">
    <strong>{t("Preferred position|Poste souhaité|المركز المفضل")} · <em aria-live="polite">{roleName(t,role)}</em></strong>
    <input type="hidden" name="position" value={role}/>
    <div className="miniPitch" dir="ltr">
      <svg viewBox="0 0 320 260" preserveAspectRatio="none" aria-hidden="true">
        <path d="M8 8H312V252H8Z M8 130H312 M94 8V54H226V8 M94 252V206H226V252 M126 8V25H194V8 M126 252V235H194V252"/>
        <circle cx="160" cy="130" r="34"/>
      </svg>
      {roles.slice(0,10).map(([abbr,label,x,y],i)=><button type="button" key={abbr}
        title={t(label)} aria-label={t(label)} aria-pressed={role===i}
        style={{left:x+"%",top:y+"%"}} onClick={()=>choose(i)}>{abbr}</button>)}
    </div>
    <button type="button" aria-pressed={role===10} onClick={()=>choose(10)}>{roleName(t,10)}</button>
  </div>
}

export function Access({t}) {
  const [privateGame,setPrivate] = useState(false);
  return <div className="accessChoice">
    <input type="hidden" name="visibility" value={privateGame?0:1}/>
    <button type="button" aria-pressed={!privateGame} onClick={()=>setPrivate(false)}><Globe2 size={17}/>{t("Public|Public|عامة")}</button>
    <button type="button" aria-pressed={privateGame} onClick={()=>setPrivate(true)}><LockKeyhole size={17}/>{t("Private|Privé|خاصة")}</button>
    <small>{privateGame?t("Only invited players can join. Share your code after creation.|Partage le code après création pour inviter tes amis.|شارك الرمز بعد الإنشاء لدعوة أصدقائك."):t("Listed for players to join without a code.|Visible par tous les joueurs, sans code.|تظهر للاعبين ويمكن الانضمام دون رمز.")}</small>
  </div>
}

export function Dates({t,today,value,change,min}) {
  return <div className="quickDays">
    {["Today|Aujourd’hui|اليوم","Tomorrow|Demain|غدا","In two days|Après-demain|بعد غد"].map((label,i)=>{
      const day=new Date(Date.parse(today)+86400000*i).toISOString().slice(0,10);
      return <button key={day} type="button" disabled={min && day<min.slice(0,10)}
        aria-pressed={value?.startsWith(day) || false} onClick={()=>{
          const time=day+"T"+(value?.slice(11)||"19:00");
          change(min ? (time<min?min:time) : value===day?"":day);
        }}>{t(label)}</button>
    })}
  </div>
}

export function PlayerCard({p,t,busy,send,feedback}) {
  return <section className="playerBio">
    <strong>{roleName(t,p.preferredPosition)}</strong>
    {p.bio && <p dir="auto">{p.bio}</p>}
    <details key={JSON.stringify([p.bio,p.preferredPosition])}>
      <summary><PencilLine size={16}/> {t("Edit profile|Modifier mon profil|تعديل ملفي")}</summary>
      <form onSubmit={e=>{
        e.preventDefault();
        const v=new FormData(e.currentTarget);
        send("profile",{bio:v.get("bio"),position:+v.get("position")});
      }}>
        <label>{t("About me · visible to match participants|Ma présentation · visible dans mes groupes|نبذة عني · ظاهرة للمشاركين")}
          <textarea name="bio" maxLength={limits.profileBio} defaultValue={p.bio||""} placeholder={t("What’s your style of play?|Quel est ton style de jeu ?|ما أسلوب لعبك؟")}/>
        </label>
        <Pitch t={t} p={p}/>
        <button disabled={busy} className="primary">{t("Save profile|Enregistrer|حفظ الملف")}</button>
      </form>
    </details>
    {!!feedback?.length && <details><summary><MessageSquareText size={16}/> {t("Teammate notes|Avis de mes coéquipiers|آراء زملائي")} · {feedback.length}</summary>
      {feedback.map((note,i)=><blockquote key={i} dir="auto">{note}</blockquote>)}
    </details>}
  </section>
}
