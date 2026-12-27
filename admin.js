import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore,collection,addDoc,getDocs,updateDoc,deleteDoc,doc,serverTimestamp,getDoc,setDoc } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig,ADMIN_UID } from "./firebase-config.js";
import { indiaDateTimeToIso } from "./workers/youtube-scheduler/src/schedule.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
const loginPanel=$("loginPanel"),dashboard=$("dashboard");let previewUrl=null;
function message(id,value){$(id).textContent=value;}
function showPreview(file){const area=$("preview");if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;area.replaceChildren();if(!file){area.textContent="File preview appears here";return;}previewUrl=URL.createObjectURL(file);let el;if(file.type.startsWith("image/")){el=document.createElement("img");el.src=previewUrl;}else if(file.type.startsWith("audio/")){el=document.createElement("audio");el.controls=true;el.src=previewUrl;}else if(file.type.startsWith("video/")){el=document.createElement("video");el.controls=true;el.src=previewUrl;}else{area.textContent="Unsupported file type";return;}area.append(el);}
function updateTypeFields(){const k=$("kind").value;$("file").value="";$("file").accept=k==="photo"?"image/*":k==="audio"?"audio/*":"video/*";$("photoFolderLabel").classList.toggle("hidden",k!=="photo");showPreview(null);}
$("kind").addEventListener("change",updateTypeFields);$("file").addEventListener("change",e=>showPreview(e.target.files[0]));
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();message("loginMessage","Signing in…");try{const credential=await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);if(credential.user.uid!==ADMIN_UID){await signOut(auth);message("loginMessage","This email is valid, but it is not the configured admin account. Contact the site owner to verify the Firebase admin UID.");return;}message("loginMessage","Login successful. Opening dashboard…");}catch(err){console.error("Firebase sign-in error:",err);const errors={"auth/invalid-credential":"Email or password is incorrect.","auth/user-not-found":"No Firebase user exists with this email.","auth/wrong-password":"Password is incorrect.","auth/invalid-email":"Email address format is invalid.","auth/too-many-requests":"Too many attempts. Wait a while and try again.","auth/network-request-failed":"Internet connection problem. Check your connection and retry.","auth/operation-not-allowed":"Email/Password sign-in is disabled in Firebase Authentication.","auth/unauthorized-domain":"This website domain is not authorized in Firebase Authentication."};message("loginMessage",errors[err.code]||("Login failed: "+(err.code||err.message||"Unknown Firebase error")));}});
$("logoutBtn").addEventListener("click",()=>signOut(auth));$("refreshBtn").addEventListener("click",loadMedia);$("refreshSchedulesBtn")?.addEventListener("click",loadMedia);
onAuthStateChanged(auth,user=>{if(user&&user.uid===ADMIN_UID&&ADMIN_UID!=="PASTE_ADMIN_UID"){loginPanel.classList.add("hidden");dashboard.classList.remove("hidden");$("signedInAs").textContent="Signed in as "+user.email;loadMedia();loadHomepageSettings();loadSiteStatus();}else{dashboard.classList.add("hidden");loginPanel.classList.remove("hidden");if(user){signOut(auth);message("loginMessage","Signed in, but this Firebase account UID does not match the configured admin UID.");}}});
$("uploadForm").addEventListener("submit",async e=>{e.preventDefault();const user=auth.currentUser,file=$("file").files[0],title=$("title").value.trim(),kind=$("kind").value;if(!user||user.uid!==ADMIN_UID)return message("uploadMessage","Admin login required.");if(!file||!title)return message("uploadMessage","Enter a title and choose a file.");const mediaKind=kind==="video"?"video":kind==="short"?"short":kind;const allowed=mediaKind==="photo"?file.type.startsWith("image/"):mediaKind==="audio"?file.type.startsWith("audio/"):file.type.startsWith("video/");if(!allowed)return message("uploadMessage","File type does not match the selected category.");if(file.size>100*1024*1024)return message("uploadMessage","File is over 100 MB. Choose a smaller file.");const schedulePlatforms=[["youtube","scheduleYoutube","youtubeDate","youtubeTime"],["instagram","scheduleInstagram","instagramDate","instagramTime"],["facebook","scheduleFacebook","facebookDate","facebookTime"]];const platformSchedule={};for(const [platform,check,date,time] of schedulePlatforms){if($(check).checked){if(!$(date).value||!$(time).value)return message("uploadMessage","Select both date and time for "+platform+".");let scheduledAt;try{scheduledAt=indiaDateTimeToIso($(date).value,$(time).value);}catch(error){return message("uploadMessage",error.message);}if(Date.parse(scheduledAt)<=Date.now())return message("uploadMessage","Choose a future date and time for "+platform+".");if(platform==="youtube"&&!["video","short"].includes(kind))return message("uploadMessage","YouTube scheduling needs a video or Shorts file. MP3/audio and photos cannot be uploaded as YouTube videos.");platformSchedule[platform]={date:$(date).value,time:$(time).value,timeZone:"Asia/Kolkata",scheduledAt,status:"planned"};}}const btn=e.submitter;btn.disabled=true;message("uploadMessage","Uploading file… please keep this page open.");try{const resourceType=mediaKind==="photo"?"image":"video",uploadUrl="https://api.cloudinary.com/v1_1/nortbaze/"+resourceType+"/upload",fd=new FormData();fd.append("file",file);fd.append("upload_preset","Undergroundempire");const response=await fetch(uploadUrl,{method:"POST",body:fd}),data=await response.json();if(!response.ok||!data.secure_url)throw new Error(data.error?.message||"Upload failed");const record={title,description:$("description").value.trim(),hashtags:$("hashtags").value.trim(),platformSchedule,kind:mediaKind,fileName:file.name,url:data.secure_url,cloudinaryPublicId:data.public_id,status:"draft",createdAt:serverTimestamp(),createdBy:user.uid};if(kind==="photo")record.folder=$("photoFolder").value;if(kind==="video")record.videoCategory="official";if(kind==="short")record.videoCategory="shorts";await addDoc(collection(db,"media"),record);message("uploadMessage","Uploaded as draft. Publishing dates saved in Admin (automatic posting is not connected yet).");$("uploadForm").reset();$("file").accept="image/*";updateTypeFields();
for(const id of ["description","hashtags","scheduleYoutube","scheduleInstagram","scheduleFacebook","youtubeDate","youtubeTime","instagramDate","instagramTime","facebookDate","facebookTime"]){const el=$(id);if(el){if(el.type==="checkbox")el.checked=false;else el.value="";}}
await loadMedia();}catch(err){console.error(err);message("uploadMessage","Upload failed. Check Cloudinary preset and Firebase Firestore configuration.");}finally{btn.disabled=false;}});
function renderScheduledPosts(items){
  const target=$("scheduledPostsList");
  if(!target)return;
  target.replaceChildren();
  const entries=[];
  for(const item of items){
    for(const [platform,plan] of Object.entries(item.platformSchedule||{})){
      if(plan&&plan.status==="planned"&&plan.scheduledAt)entries.push({item,platform,plan});
    }
  }
  entries.sort((a,b)=>Date.parse(a.plan.scheduledAt)-Date.parse(b.plan.scheduledAt));
  if(!entries.length){target.textContent="No scheduled posts yet.";return;}
  for(const entry of entries){
    const card=document.createElement("article");card.className="item";
    const info=document.createElement("div"),title=document.createElement("h3"),meta=document.createElement("p"),state=document.createElement("p");
    title.textContent=entry.item.title||"Untitled media";
    const when=new Date(entry.plan.scheduledAt);
    meta.textContent=entry.platform.toUpperCase()+" · "+(Number.isNaN(when.getTime())?"Invalid date":new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(when)+" IST")+" · "+(entry.item.kind||"media");
    state.className="status";state.textContent="PLANNED";
    info.append(title,meta,state);
    const cancel=document.createElement("button");cancel.type="button";cancel.className="danger";cancel.textContent="Cancel schedule";
    cancel.addEventListener("click",async()=>{
      if(!confirm("Cancel the "+entry.platform.toUpperCase()+" schedule for '"+(entry.item.title||"this media")+" '?"))return;
      cancel.disabled=true;cancel.textContent="Cancelling…";
      try{
        await updateDoc(doc(db,"media",entry.item.id),{["platformSchedule."+entry.platform+".status"]:"cancelled"});
        await loadMedia();
      }catch(err){console.error("Schedule cancellation failed",err);cancel.disabled=false;cancel.textContent="Cancel schedule";alert("Could not cancel this schedule. Check Firestore Rules.");}
    });
    const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="Change date/time";
    edit.addEventListener("click",async()=>{
      const date=prompt("New date (YYYY-MM-DD), India time:",entry.plan.date||"");
      if(date===null)return;
      const time=prompt("New time (HH:MM), India time:",entry.plan.time||"");
      if(time===null)return;
      let scheduledAt;
      try{scheduledAt=indiaDateTimeToIso(date.trim(),time.trim());}
      catch(error){alert(error.message);return;}
      if(Date.parse(scheduledAt)<=Date.now()){alert("Choose a future date and time.");return;}
      edit.disabled=true;edit.textContent="Saving…";
      try{
        await updateDoc(doc(db,"media",entry.item.id),{
          ["platformSchedule."+entry.platform+".date"]:date.trim(),
          ["platformSchedule."+entry.platform+".time"]:time.trim(),
          ["platformSchedule."+entry.platform+".scheduledAt"]:scheduledAt,
          ["platformSchedule."+entry.platform+".timeZone"]:"Asia/Kolkata"
        });
        await loadMedia();
      }catch(err){console.error("Schedule update failed",err);edit.disabled=false;edit.textContent="Change date/time";alert("Could not update this schedule. Check Firestore Rules.");}
    });
    card.append(info,edit,cancel);target.append(card);
  }
}
async function loadMedia(){const user=auth.currentUser;if(!user||user.uid!==ADMIN_UID)return;const list=$("mediaList");list.textContent="Loading…";try{const snap=await getDocs(collection(db,"media")),items=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));renderScheduledPosts(items);list.replaceChildren();if(!items.length){list.textContent="No uploads yet.";return;}for(const item of items){const card=document.createElement("article");card.className="item";const info=document.createElement("div"),title=document.createElement("h3"),meta=document.createElement("p"),status=document.createElement("p");title.textContent=item.title;meta.textContent=item.kind==="photo"?"photo · "+((item.folder==="Gallery"?"Photos":item.folder)||"Photos"):item.kind==="video"?"video · Videos":item.kind==="short"?"video · Shorts":"audio";status.className="status";status.textContent=item.status==="published"?"PUBLISHED":"DRAFT";
if(item.platformSchedule&&Object.keys(item.platformSchedule).length){
  const plan=document.createElement("p");plan.className="schedule-summary";
  plan.textContent="Social plan: "+Object.entries(item.platformSchedule).map(([p,v])=>p.toUpperCase()+" — "+v.date+" "+v.time).join(" · ");
  info.append(plan);
}info.append(title,meta,status);if(item.kind==="photo"){const img=document.createElement("img");img.src=item.url;img.alt=item.title;img.style.cssText="max-width:100%;max-height:150px;margin-top:10px";info.append(img);}const button=document.createElement("button");button.className=item.status==="published"?"secondary":"primary";button.textContent=item.status==="published"?"Already published":"Publish";button.disabled=item.status==="published";button.addEventListener("click",async()=>{button.disabled=true;button.textContent="Publishing…";try{await updateDoc(doc(db,"media",item.id),{status:"published",publishedAt:serverTimestamp()});await loadMedia();}catch(err){console.error(err);button.disabled=false;button.textContent="Retry Publish";alert("Publish failed. Check Firestore Rules.");}});const del=document.createElement("button");del.className="danger";del.type="button";del.textContent="Delete";del.addEventListener("click",async()=>{if(!confirm('Delete "'+item.title+'" from the website? This cannot be undone.'))return;del.disabled=true;del.textContent="Deleting…";try{await deleteDoc(doc(db,"media",item.id));await loadMedia();}catch(err){console.error(err);del.disabled=false;del.textContent="Delete";alert("Delete failed. Check Firestore Rules.");}});card.append(info,button,del);list.append(card);}}catch(err){console.error(err);list.textContent="Could not load media. Check Firebase config and Firestore Rules.";}}
updateTypeFields();

async function loadHomepageSettings(){
  try{
    const snap=await getDoc(doc(db,"siteContent","homepage"));
    const data=snap.exists()?snap.data():{};
    $("signalMessages").value=(data.signalMessages||[
      "REAL MUSIC. REAL VIBES. NO LIMITS.",
      "BUILT FROM THE UNDERGROUND. MADE TO BE HEARD.",
      "NO SHORTCUTS. JUST SOUND, VISION AND CULTURE.",
      "THE EMPIRE DOES NOT FOLLOW THE NOISE. IT MAKES ITS OWN.",
      "EVERY TRACK HAS A STORY. EVERY FRAME HAS A MOMENT.",
      "STAY ORIGINAL. KEEP THE FREQUENCY ALIVE.",
      "FROM THE SHADOWS TO THE SPOTLIGHT — THE SOUND GOES ON."
    ]).join("\n");
    $("comingSoonText").value=data.comingSoonText||"New releases and announcements will appear here.";
    $("aboutText").value=data.aboutText||"Underground Empire — real music, real vibes, underground culture.";
  }catch(err){console.error(err);message("homepageMessage","Could not load homepage content. Check Firestore Rules.");}
}
$("homepageForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const user=auth.currentUser;if(!user||user.uid!==ADMIN_UID)return message("homepageMessage","Admin login required.");
  const btn=$("saveHomepageBtn");btn.disabled=true;message("homepageMessage","Saving homepage sections…");
  try{
    const signalMessages=$("signalMessages").value.split("\n").map(x=>x.trim()).filter(Boolean);
    await setDoc(doc(db,"siteContent","homepage"),{
      signalMessages,
      comingSoonText:$("comingSoonText").value.trim(),
      aboutText:$("aboutText").value.trim(),
      updatedAt:serverTimestamp(),
      updatedBy:user.uid
    },{merge:true});
    message("homepageMessage","Saved. Homepage sections updated.");
  }catch(err){console.error(err);message("homepageMessage","Save failed. Check Firestore Rules.");}
  finally{btn.disabled=false;}
});


// Public website availability switch (admin-only writes enforced by Firestore Rules).
async function loadSiteStatus(){
  const toggle=$("siteAvailabilityToggle"),label=$("siteStatusLabel");
  try{
    const snap=await getDoc(doc(db,"siteContent","siteStatus"));
    const isOn=snap.exists()?snap.data().websiteOn!==false:true;
    toggle.checked=isOn;toggle.disabled=false;
    label.textContent=isOn?"WEBSITE ON":"WEBSITE OFF";
    label.style.color=isOn?"#8fe0a4":"#ff9ca4";
    message("siteAvailabilityMessage",isOn?"Website is visible to visitors.":"Maintenance mode is active; visitors see the closed page.");
  }catch(err){console.error("Could not load website availability",err);toggle.disabled=true;message("siteAvailabilityMessage","Could not read status. Publish the updated Firestore Rules, then refresh.");}
}
$("siteAvailabilityToggle").addEventListener("change",async e=>{
  const toggle=e.target,user=auth.currentUser,nextOn=toggle.checked;
  if(!user||user.uid!==ADMIN_UID){toggle.checked=!nextOn;return message("siteAvailabilityMessage","Admin login required.");}
  toggle.disabled=true;message("siteAvailabilityMessage",nextOn?"Turning website ON…":"Turning website OFF…");
  try{
    await setDoc(doc(db,"siteContent","siteStatus"),{websiteOn:nextOn,updatedAt:serverTimestamp(),updatedBy:user.uid},{merge:true});
    $("siteStatusLabel").textContent=nextOn?"WEBSITE ON":"WEBSITE OFF";
    $("siteStatusLabel").style.color=nextOn?"#8fe0a4":"#ff9ca4";
    message("siteAvailabilityMessage",nextOn?"Website is now ON for visitors.":"Maintenance mode is now ON. Visitors will see the maintenance page.");
  }catch(err){console.error("Could not update website availability",err);toggle.checked=!nextOn;message("siteAvailabilityMessage","Could not save status. Check Firestore Rules are published in Firebase Console.");}
  finally{toggle.disabled=false;}
});
