export function Appointment({ t, user, dt, now }) {
  if (!user.videoAt) return null;
  return (
    <section className="meeting">
      <b>{t("Video check · Nador time|Contrôle vidéo · Heure de Nador|تحقق بالفيديو · توقيت الناظور")}</b>
      <p>{dt(user.videoAt)} · 30 min</p>
      <p>{t("Only you and the checker may attend. Cover the CIN number, address and barcode. No recording, screenshots or document sharing.|Seulement vous et le vérificateur. Masquez numéro, adresse et code-barres. Aucun enregistrement, capture ou envoi de documents.|الحضور لك وللمتحقق فقط. غطّ الرقم والعنوان والرمز الشريطي. يمنع التسجيل والتصوير وإرسال الوثائق.")}</p>
      {user.meetCode && now >= user.videoAt - 300000 && now < user.videoAt + 1800000 ?
        <a target="_blank" rel="noreferrer" href={"https://meet.google.com/"+user.meetCode}>
          {t("Join Google Meet|Rejoindre Google Meet|الدخول إلى Google Meet")} ↗
        </a> :
        <small>{t("The link opens five minutes before the appointment. Refresh your status at that time.|Le lien s’ouvre cinq minutes avant le rendez-vous. Actualisez votre statut à ce moment-là.|يُفتح الرابط قبل الموعد بخمس دقائق. حدّث الحالة حينها.")}</small>}
    </section>
  );
}

export function RequestVideo({ t, user, dt, now, send, busy }) {
  return user.videoRequested ? (
    <div className="meeting">
      {user.videoAt ? <Appointment {...{ t, user, dt, now }} /> :
        <p>{t("Video review requested. Return here for the time and link. Unscheduled requests expire after seven days.|Demande envoyée. Revenez ici pour l’heure et le lien. Sans rendez-vous, la demande expire après sept jours.|تم طلب التحقق. عد هنا لمعرفة الموعد والرابط. ينتهي الطلب بعد سبعة أيام دون موعد.")}</p>}
      <button disabled={busy} onClick={()=>send("videoCancel")}>
        {t("Cancel video request|Annuler la demande vidéo|إلغاء طلب الفيديو")}
      </button>
    </div>
  ) : (
    <form className="meeting" onSubmit={e=>{e.preventDefault();send("videoRequest",{consent:true});}}>
      <b>{t("Verify online|Vérifier en ligne|التحقق عبر الإنترنت")}</b>
      <p>{t("A reviewer compares your face, name, age, expiry and profile code live. Cover the card number and address. Never upload a copy.|Le vérificateur contrôle en direct visage, nom, âge, validité et code du profil. Masquez numéro et adresse. Ne téléversez aucune copie.|يفحص المراجع وجهك واسمك وسنك وصلاحية البطاقة ورمز حسابك مباشرة. غطّ الرقم والعنوان ولا ترفع نسخة.")}</p>
      <label className="agree"><input type="checkbox" required />
        {t("I agree to a private Google Meet call. Google processes call data and may show my account name. No recordings or screenshots.|J’accepte un appel privé Google Meet. Google traite les données d’appel et peut afficher mon nom de compte. Aucun enregistrement ni capture.|أوافق على مكالمة خاصة عبر Google Meet. تعالج Google بيانات الاتصال وقد تُظهر اسم الحساب. يُمنع التسجيل والتصوير.")}</label>
      <button className="primary" disabled={busy}>{t("Request video check|Demander un contrôle vidéo|طلب تحقق بالفيديو")}</button>
    </form>
  );
}

export function ScheduleVideo({ t, user, now, localTime, toUTC, send, busy }) {
  return (
    <form onSubmit={e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      send("videoSchedule",{target:user.id, start:toUTC(form.get("start")), meet:form.get("meet").trim().toLowerCase()});
    }}>
      <b>{t("Video requested|Vidéo demandée|طلب تحقق بالفيديو")}</b>
      <a href="https://meet.google.com/" target="_blank" rel="noreferrer">{t("Create a new private Meet for this player only|Créer un Meet privé réservé à ce joueur|أنشئ اجتماعا خاصا جديدا لهذا اللاعب فقط")} ↗</a>
      <label>{t("Meet code|Code Meet|رمز Meet")}
        <input name="meet" dir="ltr" required pattern="[a-zA-Z]{3}-[a-zA-Z]{4}-[a-zA-Z]{3}" placeholder="abc-defg-hij" />
      </label>
      <label>{t("Nador time|Heure de Nador|توقيت الناظور")}
        <input type="datetime-local" name="start" required min={localTime(now+60000).slice(0,16)} max={localTime(now+604800000).slice(0,16)} />
      </label>
      <button disabled={busy}>{t("Schedule video check|Planifier le contrôle|تحديد الموعد")}</button>
    </form>
  );
}
