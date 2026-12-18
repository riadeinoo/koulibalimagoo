import { useState } from "react";
import { MapPin, Phone, Search } from "lucide-react";
import { fields, venueIds, mapQuery } from "./api/venues.mjs";

export default function Fields({ t, select, selected }) {
  const [search, setSearch] = useState("");
  const normalize = s => s.normalize("NFD").toLowerCase().replace(/[\p{M}\s+-]/gu,"");
  const ids = venueIds.filter(i=>normalize(fields[i][0]+fields[i][1]+fields[i][3]+"Nador الناظور").includes(normalize(search)));
  return (
    <section id="fields" className="fieldFinder">
      <h2><MapPin size={24}/> {t("Football fields in Nador|Terrains de foot à Nador|ملاعب كرة القدم بالناظور")}</h2>
      <p>{t("Call ahead for access, prices, staff and times. Availability isn’t live.|Appelle avant de partir pour vérifier l’accès, le tarif, l’encadrement et l’horaire. Les créneaux ne sont pas mis à jour en direct.|تأكد من إمكانية اللعب وثمن الكراء والإشراف والموعد قبل التنقل. لا تتوفر معلومات فورية عن الحجز.")}</p>
      <label><Search size={18}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)}
        aria-label={t("Search fields|Chercher un terrain|بحث عن ملعب")}
        placeholder={t("Field, area or map code|Terrain, quartier ou code de carte|الملعب أو الحي أو رمز الموقع")} /></label>
      {!ids.length && <p>{t("No results. Try Al Matar.|Aucun résultat. Essayez Al Matar.|لا نتائج. جرّب المطار.")}</p>}
      <div className="fieldGrid">
        {ids.map(i=>{
          const [name,address,url]=fields[i];
          return <article className={"panel "+(i===selected?"selected":"")} key={i}>
            <small>{i===2 ? t("Community pitches|Terrains de proximité|ملاعب القرب") : i===3 ? t("Listed pitch|Terrain répertorié|ملعب مُدرج") : t("Club · Ask about rentals|Club · Location à vérifier|نادٍ · استفسر عن الكراء")}</small>
            <h3>{name}</h3>
            <p><MapPin size={16}/> <bdi>{address}</bdi></p>
            <div className="bottom">
              <a target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query="+mapQuery(i)}>{t("Find on Maps|Voir sur Maps|ابحث في الخرائط")} ↗</a>
              <a target="_blank" rel="noreferrer" href={url}>{t("Source|Source|المصدر")}</a>
              {select && <button className="primary" onClick={()=>select(i)}>{t("Select|Choisir|اختيار")}</button>}
            </div>
          </article>;
        })}
      </div>
      <div className="notice">
        <b>{t("Rental enquiries|Renseignements location|استفسارات الكراء")}</b>
        <p>{t("NadorSport is listed at Complexe Sportif Elmatar. Ask whether they handle football bookings.|NadorSport est référencé au Complexe Sportif Elmatar. Demandez si le centre gère la location de terrains de foot.|ناظور سبورت مدرج بالمركب الرياضي المطار. اسأل إن كانوا يتولون حجز ملاعب كرة القدم.")}</p>
        <div className="bottom">
          <a href="tel:+212704947693" dir="ltr"><Phone size={16}/> 0704 94 76 93</a>
          <a target="_blank" rel="noreferrer" href="https://www.africabizinfo.com/fr-MA/nadorsport-0704-947693">{t("Directory|Annuaire|الدليل")} ↗</a>
          <a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=location+terrain+mini+foot+Nador+Maroc">{t("More rentals on Maps|Autres locations sur Maps|مزيد من الملاعب للكراء على الخريطة")} ↗</a>
        </div>
      </div>
    </section>
  );
}
