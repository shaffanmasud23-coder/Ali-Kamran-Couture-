/* ==========================================================================
   SITE LOCK POPUP — add to the PUBLIC website (not the admin panel)
   Add this at the bottom of the public index.html (and any other public page),
   AFTER the Supabase library has loaded:

     <script src="site-lock.js"></script>

   It reads the single row in `site_status`. While is_locked = true, a
   full-screen popup covers the site and cannot be closed. As soon as the
   developer unlocks from the dashboard, it disappears.
   ========================================================================== */
(function () {
  const SUPABASE_URL = "https://myrroroxjgywyvymbwdk.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_WgRZFiLrjvmCC_Smkw57CQ_wWxsiFsP";
  const FALLBACK_MESSAGE =
    "This website is temporarily closed because the service dues are unpaid.";

  // Reuse the page's existing client if it has one, otherwise create our own.
  const client = (typeof supabaseClient !== "undefined")
    ? supabaseClient
    : window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  let overlay = null;

  function showLock(message) {
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "site-lock-overlay";
      overlay.setAttribute("role", "alertdialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.style.cssText =
        "position:fixed;inset:0;z-index:2147483647;background:rgba(28,27,26,.92);" +
        "backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;";

      const card = document.createElement("div");
      card.style.cssText =
        "background:#fff;max-width:460px;width:100%;border-radius:8px;padding:36px 30px;" +
        "text-align:center;font-family:'Plus Jakarta Sans',sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.35);";

      const icon = document.createElement("div");
      icon.textContent = "🔒";
      icon.style.cssText = "font-size:2.4rem;margin-bottom:12px;";

      const title = document.createElement("h2");
      title.textContent = "Website Temporarily Closed";
      title.style.cssText = "font-family:'Cinzel',serif;font-size:1.3rem;margin-bottom:12px;color:#1C1B1A;";

      const text = document.createElement("p");
      text.id = "site-lock-text";
      text.style.cssText = "color:#6E6B65;font-size:.92rem;line-height:1.6;";

      card.append(icon, title, text);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      document.documentElement.style.overflow = "hidden";
    }
    // textContent (not innerHTML) so the message can never inject HTML.
    overlay.querySelector("#site-lock-text").textContent = message || FALLBACK_MESSAGE;
  }

  function hideLock() {
    if (overlay) {
      overlay.remove();
      overlay = null;
      document.documentElement.style.overflow = "";
    }
  }

  function apply(row) {
    if (row && row.is_locked) showLock(row.message);
    else hideLock();
  }

  async function check() {
    try {
      const { data } = await client
        .from("site_status").select("is_locked,message").eq("id", 1).maybeSingle();
      apply(data);
    } catch (e) { /* never break the site if the check fails */ }
  }

  check();

  // Instant updates when the developer toggles the switch.
  try {
    client.channel("site-status")
      .on("postgres_changes", { event: "*", schema: "public", table: "site_status" },
          payload => apply(payload.new))
      .subscribe();
  } catch (e) {}

  // Fallback: re-check every 60s in case realtime isn't enabled.
  setInterval(check, 60000);
})();