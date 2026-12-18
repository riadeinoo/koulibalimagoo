import { useEffect, useState } from "react";
import { Target } from "lucide-react";

const drills = [
  "Pass against a wall 20 times with your weaker foot. Keep the ball below knee height.|Fais 20 passes contre un mur du mauvais pied. Garde le ballon sous les genoux.|مرّر الكرة نحو حائط 20 مرة بقدمك الأضعف وأبقها تحت الركبة.",
  "Before receiving a pass, glance over each shoulder. Find your next pass before the ball arrives.|Avant de recevoir, regarde des deux côtés. Repère ta prochaine passe avant l’arrivée du ballon.|انظر فوق كتفيك قبل استلام الكرة وحدد تمريرتك القادمة.",
  "Set two markers a metre apart. Dribble ten figure eights using both feet.|Place deux repères à un mètre de distance. Fais dix huit en conduite de balle avec les deux pieds.|ضع علامتين بينهما متر وراوغ حولهما عشر مرات على شكل 8 بكلتا القدمين.",
  "Play ten passes with a teammate. Call their name before each pass.|Échange dix passes avec un partenaire. Appelle-le avant chaque passe.|تبادل عشر تمريرات مع زميل وناده باسمه قبل كل تمريرة.",
  "Cushion the ball with the inside of your foot. Try ten touches that stay within one step.|Amortis le ballon de l’intérieur du pied. Réussis dix contrôles à moins d’un pas.|روّض الكرة بباطن القدم عشر مرات دون أن تبتعد عنك أكثر من خطوة.",
  "Make a one-metre gate. Count how many of ten passes go through with each foot.|Crée une porte d’un mètre. Sur dix passes de chaque pied, compte celles qui passent entre les repères.|اصنع مرمى بعرض متر وسجّل كم تمريرة تعبره من عشر محاولات بكل قدم.",
  "After each pass, move into a new passing lane. Try it five times in a row.|Après chaque passe, propose une nouvelle solution en te déplaçant. Répète cinq fois de suite.|تحرك إلى مسار جديد بعد كل تمريرة وكرر ذلك خمس مرات متتالية.",
];
const today = () => new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Casablanca"}).format(new Date());

export function Daily({t, scope}) {
  const key = "koraDaily:"+scope;
  const [day,setDay]=useState("");
  const [done,mark]=useState(false);
  useEffect(()=>{
    function refresh(){
      const date=today();
      setDay(date);
      mark(localStorage.getItem(key)===date);
    }
    const initial=setTimeout(refresh,0);
    const timer=setInterval(refresh,15000);
    window.addEventListener("focus",refresh);
    window.addEventListener("storage",refresh);
    return ()=>{clearTimeout(initial);clearInterval(timer);window.removeEventListener("focus",refresh);window.removeEventListener("storage",refresh);};
  },[key]);
  if(!day) return null;
  return <section id="daily" className="daily">
    <Target size={32}/>
    <div><b>{t("Daily challenge|Défi du jour|تحدي اليوم")}</b>
      <p>{t(drills[Math.floor(Date.parse(day)/86400000)%drills.length])}</p>
    </div>
    <button aria-pressed={done} onClick={()=>{
      localStorage.setItem(key,done?"":day);
      mark(!done);
    }}>{done?t("✓ Done today|✓ Réussi|✓ تم اليوم"):t("Mark complete|Défi relevé|أنهيت التحدي")}</button>
  </section>;
}
