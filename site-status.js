import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getFirestore,doc,getDoc } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// Fail open if the status cannot be checked, so a network/rules issue never locks visitors out.
try {
  const app=initializeApp(firebaseConfig,"public-site-status");
  const db=getFirestore(app);
  const snap=await getDoc(doc(db,"siteContent","siteStatus"));
  const websiteOn=snap.exists()?snap.data().websiteOn!==false:true;
  if(!websiteOn) document.body.classList.add("maintenance-mode");
} catch(error) {
  console.error("Website status check failed; showing the public site.",error);
} finally {
  document.body.style.visibility="visible";
  document.body.style.animation="none";
}
