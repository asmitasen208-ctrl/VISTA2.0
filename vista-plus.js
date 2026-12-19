/* VISTA 2.0: optional password encryption, SHA-256 integrity and receiver statistics.
 * Uses the existing VISTA1 transport without changing its QR scanner or frame size.
 * Enhanced transfers need this script on both devices.
 */
(() => {
  "use strict";
  const enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true});
  const magic = enc.encode("VISTA2\n");
  const maxFile = 10 * 1024 * 1024;
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = a => Array.from(new Uint8Array(a), b => b.toString(16).padStart(2,"0")).join("");
  const join = (...arrays) => {
    const result = new Uint8Array(arrays.reduce((n,a)=>n+a.length,0));
    let p=0; for(const a of arrays){result.set(a,p);p+=a.length;} return result;
  };
  const digest = async bytes => hex(await crypto.subtle.digest("SHA-256", bytes));
  async function keyFor(password, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},base,
      {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }
  async function pack(name, bytes, password) {
    if (!bytes.length || bytes.length > maxFile) throw Error("Choose a non-empty file of up to 10 MiB.");
    const header=enc.encode(JSON.stringify({name,size:bytes.length,sha256:await digest(bytes)})+"\n");
    if(header.length>8192) throw Error("Filename is too long.");
    const inner=join(header,bytes);
    if(!password) return join(magic,new Uint8Array([0]),inner);
    const salt=random(16), iv=random(12), prefix=join(magic,new Uint8Array([1]),salt,iv);
    const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:prefix},await keyFor(password,salt),inner);
    return join(prefix,new Uint8Array(ciphertext));
  }
  const isPacket = data => data.length>magic.length && magic.every((b,i)=>data[i]===b);
  async function unpack(data,password) {
    if(!isPacket(data)) throw Error("Missing VISTA2 integrity information.");
    const flag=data[magic.length], offset=magic.length+1;
    let inner;
    if(flag===0) inner=data.subarray(offset);
    else if(flag===1){
      if(data.length<offset+28+16) throw Error("Encrypted file is incomplete.");
      if(!password) throw Error("Enter the sender's transfer password before downloading.");
      const salt=data.subarray(offset,offset+16), iv=data.subarray(offset+16,offset+28);
      try{
        inner=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,
          additionalData:data.subarray(0,offset+28)},await keyFor(password,salt),data.subarray(offset+28)));
      }catch(_){throw Error("Wrong password or damaged encrypted data. Nothing was downloaded.");}
    }else throw Error("Unsupported VISTA2 format.");
    const cut=inner.subarray(0,8192).indexOf(10);
    if(cut<0) throw Error("Invalid VISTA2 file header.");
    const meta=JSON.parse(dec.decode(inner.subarray(0,cut)));
    const bytes=inner.subarray(cut+1);
    if(typeof meta.name!=="string"||!meta.name||meta.size!==bytes.length||
      bytes.length>maxFile||typeof meta.sha256!=="string"||await digest(bytes)!==meta.sha256)
      throw Error("SHA-256 integrity check failed. Nothing was downloaded.");
    return {name:meta.name,bytes,encrypted:flag===1,sha256:meta.sha256};
  }

  // A compact panel using the existing page's inherited colors and typography.
  function panel(label, helper) {
    const box=document.createElement("div");
    box.style.cssText="margin:16px 0;padding:14px;border:1px solid rgba(120,120,150,.3);border-radius:14px;display:grid;gap:8px;font:inherit";
    const l=document.createElement("label");l.textContent=label;l.style.fontWeight="600";
    const input=document.createElement("input");input.type="password";input.autocomplete="new-password";
    input.placeholder="Optional transfer password";input.setAttribute("aria-label",label);
    input.style.cssText="width:100%;box-sizing:border-box;border:1px solid rgba(120,120,150,.45);padding:10px;border-radius:10px;color:inherit;background:transparent;font:inherit";
    l.append(document.createElement("br"),input);
    const hint=document.createElement("small");hint.textContent=helper;
    const report=document.createElement("div");report.setAttribute("aria-live","polite");report.style.cssText="font-size:13px;line-height:1.5;overflow-wrap:anywhere";
    box.append(l,hint,report);
    return {box,input,report};
  }

  if(document.getElementById("qr-stage") && typeof handleSelectedFile==="function"){
    const ui=panel("Transfer password","Set before selecting a file. Use a strong passphrase (at least 12 characters), or leave blank for integrity-only transfer.");
    elements.dropZone.before(ui.box);
    let pending=0;
    const original=handleSelectedFile;
    handleSelectedFile=async function(candidate){
      if(!candidate)return original(candidate);
      const token=++pending;
      const password=ui.input.value;
      if(!isSupportedFile(candidate))return original(candidate);
      if(password && password.length<12){
        elements.fileInput.value="";
        setStatus("Use at least 12 characters for the transfer password.","error");return;
      }
      if(candidate.size===0||candidate.size>maxFile){
        elements.fileInput.value="";
        setStatus("Enhanced transfers support non-empty files up to 10 MiB.","error");return;
      }
      clearFile();
      elements.fileInput.value="";
      ui.report.textContent="Preparing integrity information...";
      setStatus(password?"Encrypting file locally...":"Calculating SHA-256...");
      try{
        const payload=await pack(candidate.name,new Uint8Array(await candidate.arrayBuffer()),password);
        if(token!==pending)return;
        const envelope=new File([payload],"vista-"+hex(random(8))+".vista.txt",{type:"text/plain"});
        await original(envelope);
        if(token!==pending||file!==envelope)return;
        if(isPrepared){
          elements.selectedName.textContent=candidate.name;
          elements.selectedSize.textContent=formatBytes(candidate.size);
          elements.fileName.textContent=candidate.name;
          elements.fileSize.textContent=formatBytes(candidate.size);
          ui.report.textContent=(password?"AES-256-GCM encryption enabled. ":"")+"SHA-256 attached. Enhanced receiver required.";
          setStatus(totalFrames+" frames ready. Start the stream.","success");
        }
      }catch(e){
        if(token===pending){ui.report.textContent="Preparation failed.";setStatus(e.message||"Unable to prepare file.","error");}
      }
    };
  }

  if(document.getElementById("reader") && typeof downloadFile==="function"){
    const ui=panel("Transfer password","Only required if the sender used a password. It is never transmitted by VISTA.");
    elements.download.parentElement.before(ui.box);
    const metrics=document.createElement("div");metrics.style.cssText="font-size:13px;line-height:1.6";
    ui.box.append(metrics);
    let first=0,last=0,firstBytes=0,countBefore=0,busy=false,verifiedName="";
    const originalProgress=updateProgress;
    updateProgress=function(){
      originalProgress();
      const values=Object.values(chunks), count=values.length;
      if(!count){
        first=last=firstBytes=countBefore=0;verifiedName=""; metrics.textContent="Elapsed: — | QR payload rate: —";
        ui.report.textContent="Awaiting transfer.";return;
      }
      if(count===countBefore){if(verifiedName)elements.filename.textContent=verifiedName;return;}
      const bytes=values.reduce((n,s)=>n+Math.floor(s.length*3/4)-(s.endsWith("==")?2:s.endsWith("=")?1:0),0);
      last=performance.now();
      if(!countBefore){first=last;firstBytes=bytes;ui.report.textContent="Collecting frames.";}
      countBefore=count;
      const secs=(last-first)/1000;
      const rate=secs>0&&count>1?((bytes-firstBytes)/secs).toFixed(0)+" B/s":"—";
      metrics.textContent="Elapsed: "+(count>1?secs.toFixed(1)+" s":"—")+" | QR payload rate: "+rate;
      if(count===total)ui.report.textContent="Frames collected. Download to verify integrity.";
    };
    updateProgress();
    const originalValidate=validateAndDecode;
    validateAndDecode=function(text){
      const frame=originalValidate(text);
      if(frame.total>30000||frame.chunk.length>480||!/^[A-Za-z0-9+/]+={0,2}$/.test(frame.chunk)||
        frame.chunk.length%4!==0)throw Error("Unsupported QR frame.");
      return frame;
    };
    const safeName=name=>name.replace(/[<>:"/\\|?*\u0000-\u001F]/g,"_")||"vista-transfer";
    elements.download.removeEventListener("click",downloadFile);
    elements.download.addEventListener("click",async ()=>{
      if(busy||!total||Object.keys(chunks).length!==total)return;
      const snapshot=chunks, name=filename, frameTotal=total;
      busy=true;elements.download.disabled=true;
      try{
        const parts=[];
        for(let i=1;i<=frameTotal;i++)parts.push(Uint8Array.from(atob(snapshot[i]),c=>c.charCodeAt(0)));
        const data=join(...parts);
        let received;
        if(isPacket(data)||/\.vista\.txt$/i.test(name)){
          ui.report.textContent="Verifying file...";
          received=await unpack(data,ui.input.value);
        }else received={name,bytes:data,encrypted:false};
        if(chunks!==snapshot)return;
        const url=URL.createObjectURL(new Blob([received.bytes]));
        const a=document.createElement("a");a.href=url;a.download=safeName(received.name);
        document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
        if(received.sha256){
          verifiedName=received.name;elements.filename.textContent=verifiedName;
          ui.report.textContent=(received.encrypted?"Decrypted successfully. ":"")+"SHA-256 verified: "+received.sha256;
          setStatus("Verified file downloaded.","success");
        }else{
          ui.report.textContent="Legacy VISTA1 download — no SHA-256 verification available.";
          setStatus("Legacy file downloaded.","success");
        }
      }catch(e){
        if(chunks===snapshot){ui.report.textContent=e.message||"Verification failed.";setStatus(ui.report.textContent,"error");}
      }finally{
        busy=false;elements.download.disabled=!total||Object.keys(chunks).length!==total;
      }
    });
  }
})();
