import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { fields } from "./api/venues.mjs";

async function post(path, body) {
  const r = await fetch(path(), {
    method:"POST", headers:{"Content-Type":"application/json","x-kora":"1"},
    body:JSON.stringify(body),
  });
  if (!r.ok) throw new Error("Pass unavailable");
  return r.json();
}

export function LobbyPass({ game, path, t }) {
  const [pass,setPass] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const [seconds,setSeconds] = useState(0);
  useEffect(()=>{
    if (!pass) return;
    const timer=setInterval(()=>{
      const left=Math.ceil((pass.expires-Date.now())/1000);
      setSeconds(left);
      if (left<=0) setPass(null);
    },500);
    return ()=>clearInterval(timer);
  },[pass]);
  async function issue() {
    setBusy(true);
    setError(false);
    setPass(null);
    try {
      const result = await post(path,{action:"issuePass",game});
      setSeconds(120);
      setPass(result);
    } catch {setError(true);}
    finally {setBusy(false);}
  }
  return <section className="passBox">
    <b>{t("Lobby creator pass|Pass du créateur|بطاقة منشئ المباراة")}</b>
    <p>{t("Show staff this one-use code with your original ID. Each new code replaces the last.|Présentez ce code à usage unique et votre pièce originale. Chaque nouveau code remplace le précédent.|اعرض الرمز لمرة واحدة مع أصل هويتك للمسؤول. كل رمز جديد يلغي السابق.")}</p>
    {pass && <>
      <QRCodeSVG value={"KORA:"+pass.token} size={208} marginSize={4} level="M" />
      <p>{seconds} s · {t("Single use|Usage unique|مرة واحدة")}</p>
      <code dir="ltr">{pass.token}</code>
    </>}
    {error && <p role="alert">{t("Pass unavailable|Pass indisponible|البطاقة غير متاحة")}</p>}
    <button className="primary" onClick={issue} disabled={busy}>{pass?t("Replace QR|Remplacer le QR|تجديد الرمز"):t("Show my QR code|Afficher mon QR code|عرض رمز QR")}</button>
  </section>;
}

function Camera({onCode, t}) {
  const video=useRef(null);
  const [failed,fail]=useState(false);
  useEffect(()=>{
    let closed=false, stream, timer;
    function stop(){
      closed=true;
      clearInterval(timer);
      stream?.getTracks().forEach(track=>track.stop());
    }
    async function start(){
      const {default: decode}=await import("jsqr");
      if(closed) return;
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
      if(closed) return stop();
      const el=video.current;
      el.srcObject=stream;
      await el.play();
      if(closed) return;
      const canvas=document.createElement("canvas");
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      timer=setInterval(()=>{
        if(!el.videoWidth) return;
        canvas.width=Math.min(720,el.videoWidth);
        canvas.height=Math.round(canvas.width*el.videoHeight/el.videoWidth);
        const {width,height}=canvas;
        ctx.drawImage(el,0,0,width,height);
        const qr=decode(ctx.getImageData(0,0,width,height).data,width,height);
        if(qr?.data.startsWith("KORA:")){
          stop();
          onCode(qr.data);
        }
      },240);
    }
    start().catch(()=>{if(!closed) fail(true);stop();});
    return stop;
  },[onCode]);
  return failed?<p>{t("Camera unavailable. Paste the code below.|Caméra indisponible. Collez le code ci-dessous.|الكاميرا غير متاحة. ألصق الرمز أدناه.")}</p>:<video ref={video} muted playsInline style={{width:"100%"}}/>;
}

export function Scanner({ path,t,dt }) {
  const [camera,show]=useState(false);
  const [code,setCode]=useState("");
  const [result,setResult]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState(false);
  useEffect(()=>{
    if(!result)return;
    const timeout=setTimeout(()=>setResult(null),60000);
    return ()=>clearTimeout(timeout);
  },[result]);
  async function verify(e) {
    e.preventDefault();
    show(false);
    setBusy(true);
    fail(false);
    setResult(null);
    try {
      const r=await post(path,{action:"scanPass",token:code.trim().replace(/^KORA:/,"")});
      if(!r.name) throw Error();
      setResult(r);
    } catch {fail(true);}
    finally {setCode("");setBusy(false);}
  }
  return <>
    <h2>{t("Check lobby creator|Contrôler le créateur|تحقق من منشئ المباراة")}</h2>
    {camera && !code && <Camera t={t} onCode={setCode}/>}
    <button onClick={()=>{setCode("");setResult(null);fail(false);show(!camera || !!code);}}>
      {camera&&!code?t("Stop camera|Arrêter|إيقاف"):t("Scan QR|Scanner le QR|مسح الرمز")}
    </button>
    <form onSubmit={verify}>
      <label>{t("Pass code|Code du pass|رمز البطاقة")}
        <input dir="ltr" required value={code} onChange={e=>setCode(e.target.value)} autoComplete="off"/>
      </label>
      <button className="primary" disabled={busy||!code}>{t("Verify|Vérifier|تحقق")}</button>
    </form>
    {error&&<p role="alert">{t("Invalid, used, expired or not assigned to you.|Code invalide, utilisé, expiré ou non attribué.|الرمز غير صالح أو مستعمل أو منتهي أو غير مخصص لك.")}</p>}
    {result&&<div className="notice" role="status">
      <b>{result.name} · #{result.id}</b>
      <p>{fields[result.venue][0]} · {dt(result.start)}</p>
      <strong>{result.pending?t("Pitch unconfirmed|Terrain non confirmé|الملعب غير مؤكد"):t("Pitch confirmed|Terrain confirmé|الملعب مؤكد")}</strong>
      <p>{t("Match this name and face to the original ID. Never copy or record it. Scanning does not confirm a booking.|Comparez nom et visage avec la pièce originale sans la copier. Le scan ne confirme pas la réservation.|طابق الاسم والوجه مع أصل البطاقة دون نسخه. المسح لا يؤكد الحجز.")}</p>
    </div>}
  </>;
}
