(() => {
  const cfg = window.INSHOT_CONFIG || {};
  const configured = Boolean(window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey && cfg.databaseReady === true && !cfg.supabaseUrl.includes("YOUR-PROJECT") && !cfg.supabaseAnonKey.includes("YOUR_SUPABASE"));
  const $ = (selector) => document.querySelector(selector);
  const els = {
    count: $("#libraryCount"), trigger: $("#adminTrigger"), triggerLabel: $("#adminTriggerLabel"), signOut: $("#signOut"),
    panel: $("#adminPanel"), form: $("#movieForm"), id: $("#movieId"), title: $("#movieTitle"), url: $("#movieUrl"),
    poster: $("#moviePoster"), quality: $("#movieQuality"), language: $("#movieLanguage"),
    formHeading: $("#formHeading"), save: $("#saveMovie"), cancel: $("#cancelEdit"), grid: $("#movieGrid"), empty: $("#emptyState"),
    emptyTitle: $("#emptyTitle"), emptyText: $("#emptyText"), error: $("#loadError"), search: $("#searchInput"), results: $("#resultsLabel"),
    dialog: $("#loginDialog"), loginForm: $("#loginForm"), loginFields: $("#loginFields"), loginSetup: $("#loginSetup"), email: $("#loginEmail"), password: $("#loginPassword"), loginError: $("#loginError"), loginSubmit: $("#loginSubmit"), toast: $("#toast")
  };
  $("#year").textContent = new Date().getFullYear();

  let db = null;
  let links = [];
  let user = null;
  let toastTimer;
  const isAdmin = () => Boolean(user && user.email && user.email.toLowerCase() === String(cfg.adminEmail || "").toLowerCase());

  function showToast(message, isError = false) {
    els.toast.textContent = message;
    els.toast.classList.toggle("is-error", isError);
    els.toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("visible"), 2600);
  }

  function safeHttpUrl(value) {
    try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
    catch { return null; }
  }

  function render() {
    const query = els.search.value.trim().toLowerCase();
    const visible = links.filter((item) => item.title.toLowerCase().includes(query));
    els.count.textContent = `${links.length} ${links.length === 1 ? "title" : "titles"}`;
    els.results.textContent = query ? `${visible.length} ${visible.length === 1 ? "result" : "results"}` : "All movies";
    els.grid.replaceChildren();
    els.empty.hidden = visible.length > 0;
    els.grid.hidden = visible.length === 0;
    if (visible.length === 0) {
      els.emptyTitle.textContent = query ? "No movies found." : "Your next favorite is out there.";
      els.emptyText.textContent = query ? "Try another title or a shorter search." : (configured ? "The collection is waiting for its first title. Check back soon." : "Connect the database to load the shared movie collection.");
      return;
    }
    for (const item of visible) {
      const card = document.createElement("article");
      card.className = "movie-card";
      const cover = document.createElement("div");
      cover.className = "movie-cover";
      cover.innerHTML = '<div class="cover-grain"></div><span class="cover-index"></span><span class="cover-play" aria-hidden="true">▶</span><span class="cover-tag">INSHOT<br>MOVIES</span>';
      cover.querySelector(".cover-index").textContent = String(links.indexOf(item) + 1).padStart(2, "0");
      if (item.posterUrl) {
        const poster = document.createElement("img");
        poster.className = "movie-poster-image";
        poster.src = item.posterUrl;
        poster.alt = item.title + " poster";
        poster.loading = "lazy";
        poster.addEventListener("error", () => poster.remove(), { once: true });
        cover.classList.add("has-poster");
        cover.prepend(poster);
      }
      const details = document.createElement("div");
      details.className = "movie-details";
      const heading = document.createElement("h3");
      heading.textContent = item.title;
      const meta = document.createElement("span");
      meta.className = "movie-meta";
      meta.textContent = [item.quality, item.language].filter(Boolean).join(" · ") || "FEATURED TITLE";
      const footer = document.createElement("div");
      footer.className = "movie-card-footer";
      const open = document.createElement("a");
      open.className = "watch-link";
      open.href = item.url;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.innerHTML = 'Open destination <span aria-hidden="true">↗</span>';
      footer.append(open);
      if (isAdmin()) {
        const tools = document.createElement("div");
        tools.className = "card-tools";
        const edit = document.createElement("button");
        edit.type = "button"; edit.className = "icon-button"; edit.setAttribute("aria-label", `Edit ${item.title}`); edit.title = "Edit"; edit.textContent = "✎";
        edit.addEventListener("click", () => startEdit(item));
        const remove = document.createElement("button");
        remove.type = "button"; remove.className = "icon-button delete-button"; remove.setAttribute("aria-label", `Delete ${item.title}`); remove.title = "Delete"; remove.textContent = "×";
        remove.addEventListener("click", () => deleteMovie(item));
        tools.append(edit, remove); footer.append(tools);
      }
      details.append(heading, meta, footer);
      card.append(cover, details);
      els.grid.append(card);
    }
  }

  async function loadAllLinks() {
    if (!db) return;
    els.error.hidden = true;
    try {
      const all = [];
      const pageSize = 500;
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await db.from("movies").select("id,title,url,poster_url,quality,language,created_at").order("created_at", { ascending: false }).range(from, from + pageSize - 1);
        if (error) throw error;
        all.push(...data);
        if (data.length < pageSize) break;
      }
      links = all.map((row) => ({ id: row.id, title: row.title, url: safeHttpUrl(row.url), posterUrl: safeHttpUrl(row.poster_url), quality: row.quality || "", language: row.language || "", createdAt: row.created_at })).filter((row) => row.url);
      render();
    } catch (error) {
      els.error.textContent = `Couldn't load the movie collection. ${error.message || "Check the Supabase setup and connection."}`;
      els.error.hidden = false;
    }
  }

  function syncAuth(nextUser) {
    user = nextUser;
    const admin = isAdmin();
    els.panel.hidden = !admin;
    els.signOut.hidden = !user;
    els.trigger.hidden = Boolean(user);
    if (user && !admin) {
      showToast("This account does not have admin access.", true);
      db.auth.signOut();
    }
    render();
  }

  function resetForm() {
    els.form.reset(); els.id.value = ""; els.formHeading.textContent = "Add a movie";
    els.save.innerHTML = "<span>＋</span> Add movie"; els.cancel.hidden = true;
  }

  function startEdit(item) {
    els.id.value = item.id; els.title.value = item.title; els.url.value = item.url;
    els.poster.value = item.posterUrl || ""; els.quality.value = item.quality || ""; els.language.value = item.language || "";
    els.formHeading.textContent = "Edit movie"; els.save.innerHTML = "Save changes <span>→</span>"; els.cancel.hidden = false;
    els.title.focus(); els.panel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function deleteMovie(item) {
    if (!isAdmin() || !window.confirm(`Delete “${item.title}” from the collection?`)) return;
    const { error } = await db.from("movies").delete().eq("id", item.id);
    if (error) return showToast(error.message, true);
    links = links.filter((link) => link.id !== item.id); render(); showToast("Movie removed.");
  }

  els.search.addEventListener("input", render);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); els.search.focus(); }
  });
  els.cancel.addEventListener("click", resetForm);
  els.trigger.addEventListener("click", () => {
    els.loginError.hidden = true; els.loginForm.reset();
    els.loginFields.hidden = !configured; els.loginSetup.hidden = configured; els.loginSubmit.hidden = !configured;
    els.dialog.showModal();
    if (configured) els.email.focus();
  });
  $("#closeDialog").addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (event) => { if (event.target === els.dialog) els.dialog.close(); });
  els.signOut.addEventListener("click", () => db.auth.signOut());

  els.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.loginError.hidden = true;
    els.loginSubmit.disabled = true; els.loginSubmit.textContent = "Signing in…";
    const { data, error } = await db.auth.signInWithPassword({ email: els.email.value.trim(), password: els.password.value });
    els.loginSubmit.disabled = false; els.loginSubmit.innerHTML = 'Sign in <span>→</span>';
    if (error) { els.loginError.textContent = "Sign in failed. Check the email and password."; els.loginError.hidden = false; return; }
    if (data.user.email.toLowerCase() !== String(cfg.adminEmail).toLowerCase()) {
      await db.auth.signOut(); els.loginError.textContent = "This account is not an administrator."; els.loginError.hidden = false; return;
    }
    els.dialog.close(); syncAuth(data.user); showToast("Welcome to the admin workspace.");
  });

  els.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!isAdmin()) return;
    const title = els.title.value.trim();
    const url = safeHttpUrl(els.url.value.trim());
    if (!title || !url) return showToast("Enter a title and a valid http or https link.", true);
    const posterValue = els.poster.value.trim();
    const posterUrl = posterValue ? safeHttpUrl(posterValue) : null;
    if (posterValue && !posterUrl) return showToast("Enter a valid http or https poster image URL.", true);
    const quality = els.quality.value;
    const language = els.language.value.trim();
    els.save.disabled = true;
    const id = els.id.value;
    const movie = { title, url, poster_url: posterUrl, quality: quality || null, language: language || null };
    const query = id ? db.from("movies").update(movie).eq("id", id) : db.from("movies").insert(movie);
    const { error } = await query;
    els.save.disabled = false;
    if (error) return showToast(`Couldn't save the movie. ${error.message}`, true);
    resetForm(); await loadAllLinks(); showToast(id ? "Movie updated." : "Movie added.");
  });

  if (!configured) {
    els.emptyText.textContent = "The collection will appear here once the shared movie library is connected.";
  } else {
    db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    db.auth.getSession().then(({ data }) => syncAuth(data.session?.user || null));
    db.auth.onAuthStateChange((_event, session) => { syncAuth(session?.user || null); });
    loadAllLinks();
  }
  render();
})();
