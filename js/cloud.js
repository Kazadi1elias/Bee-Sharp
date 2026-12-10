// Bee Sharp cloud sync: email/password or Google sign-in + Firestore, one document per user at users/{uid}.
import { firebaseConfig } from "./firebase-config.js";

const V = "10.14.1";
const $ = (id) => document.getElementById(id);
const status = (t) => { $("syncst").textContent = t; };

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("YOUR")) {
  status("Progress is saved on this device.");
} else {
  start().catch((e) => { console.error(e); status("Sync unavailable right now. Progress is saved on this device."); });
}

async function start() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  const provider = new A.GoogleAuthProvider();
  const btn = $("auth");
  let user = null, timer = null, applying = false;

  btn.hidden = false;
  const dlg = $("authdlg"), err = $("autherr");
  let mode = "signin";
  const say = (t, ok) => { err.textContent = t; err.className = ok ? "okmsg" : ""; };
  const setMode = (m) => {
    mode = m; say("");
    const up = m === "signup";
    $("authttl").textContent = up ? "Create your Bee Sharp account" : "Sign in to Bee Sharp";
    $("namerow").hidden = !up;
    $("asubmit").textContent = up ? "Create account" : "Sign in";
    $("amode").textContent = up ? "Already have an account? Sign in" : "New here? Create an account";
    $("aforgot").hidden = up;
    $("apass").autocomplete = up ? "new-password" : "current-password";
  };
  const open = () => { setMode("signin"); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); $("aemail").focus(); };
  const close = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); };
  const friendly = (e) => ({
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/missing-password": "Please enter your password.",
    "auth/weak-password": "Use at least 6 characters for the password.",
    "auth/email-already-in-use": "There's already an account with this email. Try signing in.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/user-not-found": "No account with this email yet. Create one below.",
    "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
    "auth/operation-not-allowed": "This sign-in method isn't switched on in Firebase yet."
  })[e.code] || "Something went wrong (" + e.code + ").";

  btn.addEventListener("click", async () => { if (user) await A.signOut(auth); else open(); });
  $("authx").addEventListener("click", close);
  $("amode").addEventListener("click", () => setMode(mode === "signin" ? "signup" : "signin"));

  $("authform").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("aemail").value.trim(), pass = $("apass").value, name = $("aname").value.trim();
    if (!email || !pass) { say("Please enter your email and password."); return; }
    $("asubmit").disabled = true; say("");
    try {
      if (mode === "signup") {
        const cred = await A.createUserWithEmailAndPassword(auth, email, pass);
        if (name) { await A.updateProfile(cred.user, { displayName: name }); status("Synced as " + name); }
      } else {
        await A.signInWithEmailAndPassword(auth, email, pass);
      }
      $("apass").value = ""; close();
    } catch (x) { say(friendly(x)); }
    finally { $("asubmit").disabled = false; }
  });

  $("aforgot").addEventListener("click", async () => {
    const email = $("aemail").value.trim();
    if (!email) { say("Type your email above first, then tap Forgot password."); return; }
    try { await A.sendPasswordResetEmail(auth, email); say("Reset link sent. Check your inbox (and spam).", true); }
    catch (x) { say(friendly(x)); }
  });

  $("agoogle").addEventListener("click", async () => {
    try { await A.signInWithPopup(auth, provider); close(); }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") {
        await A.signInWithRedirect(auth, provider);
      } else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") {
        say(friendly(e));
      }
    }
  });
  A.getRedirectResult(auth).catch(() => {});

  const ref = () => F.doc(db, "users", user.uid);
  const clean = (s) => JSON.parse(JSON.stringify(s));

  async function push(state) {
    if (!user || applying) return;
    clearTimeout(timer);
    status("Saving…");
    timer = setTimeout(async () => {
      try {
        await F.setDoc(ref(), { state: clean(state), updated: state.updated || Date.now() });
        status("Synced as " + (user.displayName || user.email));
      } catch (e) { console.error(e); status("Saved on this device; will sync when online."); }
    }, 1200);
  }
  window.BeeSharpCloud = { push };

  A.onAuthStateChanged(auth, async (u) => {
    user = u;
    btn.textContent = u ? "Sign out" : "Sign in to sync";
    if (!u) { status("Sign in to keep progress on all your devices."); return; }
    status("Syncing…");
    try {
      const local = window.BeeSharp.get();
      const snap = await F.getDoc(ref());
      const remote = snap.exists() ? snap.data() : null;
      const localEmpty = !local.logs.length && local.unlocked === 1;
      if (remote && remote.state && (localEmpty || (remote.updated || 0) > (local.updated || 0))) {
        applying = true; window.BeeSharp.apply(remote.state); applying = false;
        status("Synced as " + (u.displayName || u.email));
      } else {
        if (!local.updated) local.updated = Date.now();
        await push(local);
      }
    } catch (e) { console.error(e); status("Couldn't reach the cloud. Progress is saved on this device."); }
  });
}
