function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

interface PromptCard {
  id: string;
  num: string;
  tag: string;
  title: string;
  description: string;
  prompt: string;
}

/**
 * Generates the self-contained French landing page for insurance brokers
 * connecting Excalibur to ChatGPT, Claude, or local AI assistants.
 */
export function renderLandingPage(opts: {
  publicUrl: string;
  githubUrl: string;
  demoMode: boolean;
}): string {
  const baseUrl = normalizeBaseUrl(opts.publicUrl || "https://mcp-excalibur.vercel.app");
  const mcpUrl = `${baseUrl}/mcp`;
  const mcpDemoUrl = `${baseUrl}/mcp/demo`;
  const githubUrl = opts.githubUrl.trim() || "https://github.com/louisclement-bot/mcp-excalibur";

  const safeMcpUrl = escapeHtml(mcpUrl);
  const safeMcpDemoUrl = escapeHtml(mcpDemoUrl);
  const safeGithubUrl = escapeHtml(githubUrl);

  const calendlyUrl = "https://calendly.com/webotit-ai/conseiller-webotit";
  const webotitUrl = "https://www.webotit.ai";
  const contactEmail = "louis-clement@webotit.ai";

  const chatgptStarterPrompt = `Bonjour ! Tu es connecté à mon logiciel Excalibur via MCP.
1. Vérifie d'abord la connexion et indique-moi si nous sommes en mode Démo ou sur les données réelles de mon cabinet.
2. Recherche l'assuré « Atelier Val de Seine » (ou affiche un premier client disponible) et fais-moi une synthèse 360° claire : contrats actifs, échéances, quittances impayées et sinistres en cours.
3. Dis-moi ensuite quelles tâches quotidiennes de mon cabinet (préparation de RDV, relances impayés, suivi sinistres) nous pouvons automatiser dès aujourd'hui.`;

  const claudeStarterPrompt = `Tu es mon assistant courtier connecté à Excalibur via le connecteur MCP.
Commence par vérifier le statut de connexion (mode Démo ou cabinet réel), puis dresse la fiche 360° d'un assuré du portefeuille (contrats, primes, impayés, sinistres et documents GED).
Termine par 3 recommandations concrètes de gain de temps pour mon cabinet.`;

  const magicInstallPrompt = `Installe et configure le serveur MCP open source Excalibur dans mon environnement local :
1. Clone le dépôt ${githubUrl} (ou vérifie s'il est déjà présent localement).
2. Exécute \`npm install\` puis \`npm run build\`.
3. Configure le serveur MCP \`excalibur\` dans ma configuration locale (avec \`EXCALIBUR_MOCK_MODE=true\` et \`EXCALIBUR_READ_ONLY=true\` par défaut pour démarrer en toute sécurité, prêt à recevoir mes clés Excalibur ensuite).
4. Active et charge les 5 skills métier Webotit inclus dans le dossier \`skills/\` :
   - excalibur-synthese-client
   - excalibur-gestion-sinistres
   - excalibur-suivi-impayes-quittances
   - excalibur-preparation-renouvellement
   - webotit-accompagnement-ia-courtier
5. Vérifie que les outils Excalibur répondent correctement et propose-moi de lancer une première synthèse client.`;

  const promptCards: PromptCard[] = [
    {
      id: "prompt-rdv",
      num: "01",
      tag: "Relation client",
      title: "Préparer un RDV client (Vue 360°)",
      description:
        "Obtenez en 10 secondes une fiche complète avant votre entretien : contrats, primes, sinistres et points de vigilance.",
      prompt: `Je prépare un rendez-vous avec mon client [Nom du client ou raison sociale].
Interroge Excalibur pour récupérer sa fiche assuré complète, ses contrats actifs (compagnie, échéance, prime, fractionnement), l'état de ses quittances, ses sinistres récents et les pièces disponibles en GED.
Présente-moi une note de préparation structurée en 1 page avec :
- Les points d'alerte à aborder en priorité (impayés, sinistres ouverts, renouvellement proche)
- Les opportunités d'équipement ou d'optimisation à lui proposer pendant le rendez-vous.`,
    },
    {
      id: "prompt-impayes",
      num: "02",
      tag: "Trésorerie & suivi",
      title: "Relancer les quittances impayées",
      description:
        "Identifiez les retards de paiement prioritaires et préparez des emails de relance courtois prêts à envoyer.",
      prompt: `Recherche dans Excalibur les quittances impayées ou en attente de règlement pour [Nom du client ou « le portefeuille démo »].
Classe-les par niveau d'urgence (ancienneté, montant TTC, risque de mise en demeure ou de suspension de garantie).
Pour chaque dossier critique, rédige un brouillon d'email de relance clair, professionnel et adapté à un client de cabinet de courtage, que je pourrai relire avant envoi.`,
    },
    {
      id: "prompt-sinistre",
      num: "03",
      tag: "Sinistres & GED",
      title: "Auditer un dossier sinistre & lister les pièces manquantes",
      description:
        "Croisez les informations du sinistre et la GED pour repérer immédiatement les justificatifs absents.",
      prompt: `Consulte dans Excalibur le dossier sinistre et la GED associés à [Nom de l'assuré ou numéro de sinistre].
1. Résume les circonstances, la date de survenance, le contrat concerné et le statut du dossier.
2. Liste les pièces déjà présentes dans la GED.
3. Identifie les pièces manquantes habituelles pour instruire ce type de sinistre (constat, devis, rapport d'expertise, facture, RIB…).
4. Rédige un email de demande de pièces prêt à être envoyé à l'assuré.`,
    },
    {
      id: "prompt-diagnostic",
      num: "04",
      tag: "Stratégie cabinet",
      title: "Identifier les gains IA de mon cabinet (Diagnostic Webotit)",
      description:
        "Transformez vos usages Excalibur en plan d'action IA chiffré, conforme RGPD/ACPR et finançable OPCO.",
      prompt: `Analyse les capacités de mon connecteur Excalibur (et appelle l'outil \`webotit_accompagnement_ia\` s'il est disponible).
Mon cabinet compte [X] collaborateurs et travaille principalement sur [santé / prévoyance / RC Pro / MRH / auto-flottes].
Propose-moi un diagnostic concret en 3 volets :
1. Les 3 automatisations rapides autour d'Excalibur (préparation de RDV, relance quittances, suivi sinistres).
2. Un programme de formation IA pratique pour mes équipes (éligible financement OPCO).
3. Les pistes d'agents IA sur mesure (comparateur de contrats, tri email + GED) conformes RGPD et ACPR, avec les coordonnées Webotit pour planifier un échange de 30 minutes.`,
    },
  ];

  const statusPill = opts.demoMode
    ? "Instance publique ouverte &middot; Mode D&eacute;mo actif"
    : "Connecteur Open Source &middot; Pr&ecirc;t pour votre cabinet";

  const promptCardsHtml = promptCards
    .map(
      (card) => `
          <article class="prompt-card">
            <div class="prompt-card-top">
              <span class="prompt-tag"><span class="prompt-num">${escapeHtml(card.num)}</span> &middot; ${escapeHtml(card.tag)}</span>
              <button type="button" class="btn-copy btn-copy-sm" data-copy-target="${escapeHtml(card.id)}" data-default-label="Copier">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copier</span>
              </button>
            </div>
            <h3>${escapeHtml(card.title)}</h3>
            <p class="prompt-desc">${escapeHtml(card.description)}</p>
            <pre class="prompt-code" id="${escapeHtml(card.id)}">${escapeHtml(card.prompt)}</pre>
          </article>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Excalibur MCP par Webotit.ai &mdash; Connectez Excalibur &agrave; ChatGPT et Claude</title>
  <meta name="description" content="Connectez votre logiciel de courtage Excalibur &agrave; ChatGPT, Claude et Antigravity en 2 minutes, sans aucune comp&eacute;tence informatique. Open source, z&eacute;ro stockage, conforme RGPD &amp; ACPR.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-canvas: #f8fafc;
      --bg-surface: #ffffff;
      --bg-subtle: #f1f5f9;
      --ink-primary: #0f172a;
      --ink-secondary: #334155;
      --ink-muted: #64748b;
      --cobalt: #1d4ed8;
      --cobalt-hover: #1e40af;
      --cobalt-soft: #eff6ff;
      --cobalt-border: #bfdbfe;
      --amber-bg: #fef3c7;
      --amber-ink: #b45309;
      --amber-border: #fde68a;
      --emerald-bg: #ecfdf5;
      --emerald-ink: #047857;
      --emerald-border: #a7f3d0;
      --border: #e2e8f0;
      --border-strong: #cbd5e1;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    body {
      margin: 0;
      background-color: var(--bg-canvas);
      color: var(--ink-primary);
      font-family: var(--font-sans);
      font-size: 16px;
      line-height: 1.5;
      font-feature-settings: "kern" 1, "liga" 1;
      text-rendering: optimizeLegibility;
    }

    a {
      color: var(--cobalt);
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 3px;
    }

    button {
      font-family: inherit;
    }

    .container {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Top Navigation */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(248, 250, 252, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
    }

    .topbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      min-height: 68px;
      padding: 10px 0;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--ink-primary);
      text-decoration: none;
      flex-shrink: 0;
    }

    .brand:hover {
      text-decoration: none;
    }

    .brand-mark {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: var(--ink-primary);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #1e293b;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }

    .brand-name {
      font-weight: 800;
      font-size: 1rem;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
    }

    .brand-by {
      font-size: 0.78rem;
      font-weight: 500;
      color: var(--ink-muted);
    }

    .brand-by em {
      font-style: italic;
      color: var(--ink-secondary);
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 22px;
    }

    .nav-links a {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--ink-secondary);
      white-space: nowrap;
    }

    .nav-links a:hover {
      color: var(--cobalt);
      text-decoration: none;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.9rem;
      font-weight: 600;
      line-height: 1;
      padding: 11px 16px;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
      text-decoration: none;
      white-space: nowrap;
    }

    .btn:hover {
      text-decoration: none;
    }

    .btn:focus-visible,
    .tab-btn:focus-visible,
    .btn-copy:focus-visible {
      outline: 2px solid var(--cobalt);
      outline-offset: 2px;
    }

    .btn-outline {
      background: var(--bg-surface);
      border-color: var(--border-strong);
      color: var(--ink-primary);
    }

    .btn-outline:hover {
      background: var(--bg-subtle);
      border-color: #94a3b8;
    }

    .btn-primary {
      background: var(--cobalt);
      color: #ffffff;
      border-color: var(--cobalt);
    }

    .btn-primary:hover {
      background: var(--cobalt-hover);
      border-color: var(--cobalt-hover);
    }

    .btn-lg {
      padding: 14px 22px;
      font-size: 0.96rem;
      border-radius: 10px;
    }

    /* Hero + Copy-Paste Panel */
    .hero {
      padding: 36px 0 56px;
      border-bottom: 1px solid var(--border);
      background:
        radial-gradient(circle at 12% 0%, rgba(29, 78, 216, 0.05) 0%, transparent 45%),
        linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    }

    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.16fr);
      gap: 36px;
      align-items: start;
    }

    .eyebrow-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: var(--amber-bg);
      color: var(--amber-ink);
      border: 1px solid var(--amber-border);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      margin-bottom: 18px;
    }

    .eyebrow-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--amber-ink);
    }

    .hero h1 {
      margin: 0 0 16px;
      font-size: clamp(1.85rem, 3.1vw, 2.55rem);
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.028em;
      color: var(--ink-primary);
      hyphens: none;
    }

    .hero-subtitle {
      margin: 0 0 24px;
      font-size: 1.05rem;
      line-height: 1.6;
      color: var(--ink-secondary);
      max-width: 52ch;
    }

    .hero-pillars {
      list-style: none;
      margin: 0 0 26px;
      padding: 0;
      display: grid;
      gap: 10px;
    }

    .hero-pillars li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.94rem;
      color: var(--ink-secondary);
    }

    .hero-pillars svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: var(--cobalt);
    }

    .hero-meta-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
    }

    .meta-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ink-secondary);
      background: var(--bg-surface);
      border: 1px solid var(--border);
      padding: 6px 11px;
      border-radius: 8px;
    }

    /* Interactive 3-Tab Panel */
    .panel-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-lg);
      box-shadow: 0 20px 44px -22px rgba(15, 23, 42, 0.16);
      overflow: hidden;
    }

    .panel-header {
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border);
      padding: 12px 14px 0;
    }

    .panel-kicker {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 0 4px 10px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ink-muted);
    }

    .tablist {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .tablist::-webkit-scrollbar {
      display: none;
    }

    .tab-btn {
      appearance: none;
      background: transparent;
      border: 1px solid transparent;
      border-bottom: none;
      border-radius: 10px 10px 0 0;
      padding: 10px 15px;
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--ink-muted);
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .tab-btn:hover {
      color: var(--ink-primary);
      background: rgba(255, 255, 255, 0.6);
    }

    .tab-btn[aria-selected="true"] {
      background: var(--bg-surface);
      color: var(--cobalt);
      border-color: var(--border);
      position: relative;
    }

    .tab-btn[aria-selected="true"]::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 2px;
      background: var(--bg-surface);
    }

    .tabpanel {
      padding: 20px;
    }

    .tabpanel[hidden] {
      display: none;
    }

    .url-stack {
      display: grid;
      gap: 10px;
      margin-bottom: 18px;
    }

    .url-box {
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      background: var(--bg-canvas);
      padding: 10px 12px;
    }

    .url-box-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
    }

    .url-label {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--ink-secondary);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .badge-mini {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--amber-bg);
      color: var(--amber-ink);
      border: 1px solid var(--amber-border);
    }

    .badge-mini-blue {
      background: var(--cobalt-soft);
      color: var(--cobalt);
      border-color: var(--cobalt-border);
    }

    .url-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .url-code {
      font-family: var(--font-mono);
      font-size: 0.81rem;
      color: var(--ink-primary);
      overflow-x: auto;
      white-space: nowrap;
      scrollbar-width: thin;
      padding: 2px 0;
    }

    .steps-list {
      list-style: none;
      margin: 0 0 18px;
      padding: 0;
      display: grid;
      gap: 9px;
    }

    .steps-list li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.9rem;
      color: var(--ink-secondary);
      line-height: 1.45;
    }

    .step-num {
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: var(--ink-primary);
      color: #ffffff;
      font-size: 0.75rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
      font-variant-numeric: tabular-nums;
    }

    .starter-box {
      border: 1px solid var(--cobalt-border);
      background: var(--cobalt-soft);
      border-radius: var(--radius-md);
      padding: 14px;
    }

    .starter-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .starter-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .starter-pre {
      margin: 0 0 12px;
      padding: 12px;
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      border: 1px solid var(--border);
      font-family: var(--font-mono);
      font-size: 0.78rem;
      line-height: 1.5;
      color: var(--ink-secondary);
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 148px;
      overflow-y: auto;
    }

    .btn-copy {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
      color: var(--ink-primary);
      font-size: 0.82rem;
      font-weight: 700;
      padding: 7px 12px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .btn-copy:hover {
      background: var(--bg-subtle);
      border-color: #94a3b8;
    }

    .btn-copy-primary {
      width: 100%;
      padding: 12px 16px;
      font-size: 0.92rem;
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
    }

    .btn-copy-primary:hover {
      background: var(--cobalt-hover);
      border-color: var(--cobalt-hover);
    }

    .btn-copy.is-copied {
      background: var(--emerald-bg) !important;
      border-color: var(--emerald-border) !important;
      color: var(--emerald-ink) !important;
    }

    /* Sections */
    .section {
      padding: 64px 0;
    }

    .section-white {
      background: var(--bg-surface);
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
    }

    .section-head {
      max-width: 66ch;
      margin-bottom: 34px;
    }

    .section-kicker {
      display: inline-block;
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--cobalt);
      margin-bottom: 8px;
    }

    .section-head h2 {
      margin: 0 0 10px;
      font-size: clamp(1.5rem, 2.5vw, 2rem);
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.2;
      color: var(--ink-primary);
      hyphens: none;
    }

    .section-head p {
      margin: 0;
      font-size: 1rem;
      color: var(--ink-secondary);
      line-height: 1.6;
    }

    /* Prompts Grid */
    .prompts-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }

    .prompt-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .prompt-card:hover {
      border-color: var(--border-strong);
      box-shadow: 0 10px 26px -18px rgba(15, 23, 42, 0.18);
    }

    .prompt-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .prompt-tag {
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-border);
      padding: 4px 10px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
    }

    .prompt-card h3 {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--ink-primary);
    }

    .prompt-desc {
      margin: 0;
      font-size: 0.92rem;
      color: var(--ink-secondary);
      line-height: 1.5;
    }

    .prompt-code {
      margin: 0;
      padding: 13px 14px;
      border-radius: var(--radius-md);
      background: var(--bg-canvas);
      border: 1px solid var(--border);
      font-family: var(--font-mono);
      font-size: 0.78rem;
      line-height: 1.55;
      color: var(--ink-secondary);
      white-space: pre-wrap;
      word-break: break-word;
      flex: 1;
    }

    /* Security Grid */
    .security-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
    }

    .security-card {
      background: var(--bg-canvas);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 24px;
    }

    .icon-box {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-border);
      color: var(--cobalt);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 14px;
    }

    .security-card h3 {
      margin: 0 0 8px;
      font-size: 1.06rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .security-card p {
      margin: 0;
      font-size: 0.93rem;
      color: var(--ink-secondary);
      line-height: 1.55;
    }

    /* Webotit Acquisition Section */
    .webotit-wrap {
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: 20px;
      padding: 32px;
      box-shadow: 0 18px 40px -24px rgba(15, 23, 42, 0.14);
    }

    .webotit-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-bottom: 28px;
    }

    .offer-card {
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 24px;
      background: var(--bg-canvas);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .offer-badge {
      align-self: flex-start;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--amber-bg);
      color: var(--amber-ink);
      border: 1px solid var(--amber-border);
    }

    .offer-badge-blue {
      background: var(--cobalt-soft);
      color: var(--cobalt);
      border-color: var(--cobalt-border);
    }

    .offer-card h3 {
      margin: 0;
      font-size: 1.18rem;
      font-weight: 800;
      color: var(--ink-primary);
      line-height: 1.3;
    }

    .offer-card p {
      margin: 0;
      font-size: 0.94rem;
      color: var(--ink-secondary);
      line-height: 1.55;
    }

    .offer-list {
      list-style: none;
      margin: 4px 0 0;
      padding: 0;
      display: grid;
      gap: 8px;
    }

    .offer-list li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 0.9rem;
      color: var(--ink-secondary);
    }

    .offer-list svg {
      flex-shrink: 0;
      margin-top: 3px;
      color: var(--cobalt);
    }

    .cta-banner {
      background: var(--ink-primary);
      color: #ffffff;
      border-radius: var(--radius-lg);
      padding: 26px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;
    }

    .cta-banner-copy h3 {
      margin: 0 0 6px;
      font-size: 1.22rem;
      font-weight: 800;
      color: #ffffff;
    }

    .cta-banner-copy p {
      margin: 0;
      font-size: 0.94rem;
      color: #cbd5e1;
      max-width: 58ch;
    }

    .cta-banner-actions {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
    }

    .cta-sublinks {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 0.85rem;
    }

    .cta-sublinks a {
      color: #e2e8f0;
      font-weight: 600;
    }

    .cta-sublinks a:hover {
      color: #ffffff;
    }

    /* Footer */
    .footer {
      border-top: 1px solid var(--border);
      background: var(--bg-surface);
      padding: 28px 0 36px;
    }

    .footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      font-size: 0.85rem;
      color: var(--ink-muted);
    }

    .footer-legal {
      margin: 0;
      max-width: 72ch;
      line-height: 1.55;
    }

    .footer-links {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }

    .footer-links a {
      color: var(--ink-secondary);
      font-weight: 600;
    }

    /* Responsive */
    @media (max-width: 980px) {
      .hero-grid {
        grid-template-columns: 1fr;
        gap: 28px;
      }

      .nav-links {
        display: none;
      }

      .security-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 760px) {
      .container {
        padding: 0 16px;
      }

      .prompts-grid,
      .webotit-grid {
        grid-template-columns: 1fr;
      }

      .webotit-wrap {
        padding: 20px;
      }

      .cta-banner {
        padding: 22px 20px;
      }

      .cta-banner-actions {
        align-items: stretch;
        width: 100%;
      }

      .cta-banner-actions .btn-primary {
        width: 100%;
      }

      .nav-actions .btn-outline {
        display: none;
      }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="#top" class="brand" aria-label="Accueil Excalibur MCP par Webotit.ai">
        <span class="brand-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
        </span>
        <span class="brand-text">
          <span class="brand-name">Excalibur MCP</span>
          <span class="brand-by">par <em>Webotit.ai</em></span>
        </span>
      </a>

      <nav class="nav-links" aria-label="Navigation principale">
        <a href="#demarrer">D&eacute;marrer</a>
        <a href="#prompts">Prompts m&eacute;tier</a>
        <a href="#securite">S&eacute;curit&eacute;</a>
        <a href="#webotit">Formations &amp; Projets IA</a>
      </nav>

      <div class="nav-actions">
        <a href="${safeGithubUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/></svg>
          GitHub
        </a>
        <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
          Prendre RDV Webotit
        </a>
      </div>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="eyebrow-badge">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            <span>${statusPill}</span>
          </div>
          <h1>Connectez Excalibur &agrave; ChatGPT et Claude &mdash; sans aucune comp&eacute;tence informatique.</h1>
          <p class="hero-subtitle">
            Tout courtier en assurance peut relier son ERP Excalibur &agrave; son assistant IA (ou tester imm&eacute;diatement avec un portefeuille fictif en mode D&eacute;mo) en moins de 2 minutes. 100&nbsp;% open source et h&eacute;berg&eacute; par Webotit.ai.
          </p>

          <ul class="hero-pillars">
            <li>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span><strong>Z&eacute;ro installation technique&nbsp;:</strong> un simple copier-coller dans ChatGPT ou Claude suffit pour d&eacute;marrer.</span>
            </li>
            <li>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span><strong>Mode D&eacute;mo ou cabinet r&eacute;el&nbsp;:</strong> testez librement sur des assur&eacute;s fictifs, ou connectez vos cl&eacute;s Webservices Excalibur.</span>
            </li>
            <li>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span><strong>Confidentialit&eacute; stricte&nbsp;:</strong> lecture seule par d&eacute;faut et aucun stockage de vos identifiants en base de donn&eacute;es.</span>
            </li>
          </ul>

          <div class="hero-meta-bar">
            <span class="meta-chip">Protocole MCP officiel</span>
            <span class="meta-chip">9 Webservices standards Excalibur</span>
            <span class="meta-chip">Licence MIT Open Source</span>
          </div>
        </div>

        <div class="panel-card" id="demarrer">
          <div class="panel-header">
            <div class="panel-kicker">
              <span>Connexion guid&eacute;e en 2 minutes</span>
              <span>Copier-coller</span>
            </div>
            <div class="tablist" role="tablist" aria-label="Choisissez votre assistant IA">
              <button type="button" class="tab-btn" role="tab" id="tab-chatgpt" aria-selected="true" aria-controls="panel-chatgpt" tabindex="0">
                ChatGPT
              </button>
              <button type="button" class="tab-btn" role="tab" id="tab-claude" aria-selected="false" aria-controls="panel-claude" tabindex="-1">
                Claude (Claude.ai &amp; Desktop)
              </button>
              <button type="button" class="tab-btn" role="tab" id="tab-local" aria-selected="false" aria-controls="panel-local" tabindex="-1">
                Antigravity / Claude Code
              </button>
            </div>
          </div>

          <!-- Tab 1: ChatGPT -->
          <div class="tabpanel" role="tabpanel" id="panel-chatgpt" aria-labelledby="tab-chatgpt">
            <div class="url-stack">
              <div class="url-box">
                <div class="url-box-head">
                  <span class="url-label">
                    URL MCP (D&eacute;mo ou votre cabinet Excalibur)
                    <span class="badge-mini badge-mini-blue">OAuth s&eacute;curis&eacute;</span>
                  </span>
                  <button type="button" class="btn-copy" data-copy-target="url-chatgpt-oauth" data-default-label="Copier l'URL">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    <span>Copier l&rsquo;URL</span>
                  </button>
                </div>
                <div class="url-row">
                  <code class="url-code" id="url-chatgpt-oauth">${safeMcpUrl}</code>
                </div>
              </div>

              <div class="url-box">
                <div class="url-box-head">
                  <span class="url-label">
                    URL D&eacute;mo instantan&eacute;e
                    <span class="badge-mini">Sans identifiant</span>
                  </span>
                  <button type="button" class="btn-copy" data-copy-target="url-chatgpt-demo" data-default-label="Copier D&eacute;mo">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    <span>Copier D&eacute;mo</span>
                  </button>
                </div>
                <div class="url-row">
                  <code class="url-code" id="url-chatgpt-demo">${safeMcpDemoUrl}</code>
                </div>
              </div>
            </div>

            <ol class="steps-list">
              <li>
                <span class="step-num">1</span>
                <span>Dans ChatGPT, ouvrez <strong>Param&egrave;tres &rarr; Connecteurs</strong> (activez le Mode D&eacute;veloppeur si demand&eacute;) puis cliquez sur <strong>Cr&eacute;er</strong>.</span>
              </li>
              <li>
                <span class="step-num">2</span>
                <span>Collez l&rsquo;URL ci-dessus (<strong>/mcp</strong> pour choisir D&eacute;mo ou votre cabinet, ou <strong>/mcp/demo</strong> pour un test direct sans connexion).</span>
              </li>
              <li>
                <span class="step-num">3</span>
                <span>Dans l&rsquo;&eacute;cran de connexion Webotit, cliquez sur <strong>Mode D&eacute;mo</strong> pour essayer imm&eacute;diatement, ou saisissez vos cl&eacute;s Excalibur.</span>
              </li>
            </ol>

            <div class="starter-box">
              <div class="starter-head">
                <span class="starter-title">Premier message &agrave; envoyer dans ChatGPT&nbsp;:</span>
              </div>
              <pre class="starter-pre" id="starter-prompt-chatgpt">${escapeHtml(chatgptStarterPrompt)}</pre>
              <button type="button" class="btn-copy btn-copy-primary" data-copy-target="starter-prompt-chatgpt" data-default-label="Copier le prompt de d&eacute;marrage">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copier le prompt de d&eacute;marrage</span>
              </button>
            </div>
          </div>

          <!-- Tab 2: Claude -->
          <div class="tabpanel" role="tabpanel" id="panel-claude" aria-labelledby="tab-claude" hidden>
            <div class="url-stack">
              <div class="url-box">
                <div class="url-box-head">
                  <span class="url-label">
                    URL du connecteur personnalis&eacute; Claude
                    <span class="badge-mini badge-mini-blue">OAuth s&eacute;curis&eacute;</span>
                  </span>
                  <button type="button" class="btn-copy" data-copy-target="url-claude-oauth" data-default-label="Copier l'URL">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    <span>Copier l&rsquo;URL</span>
                  </button>
                </div>
                <div class="url-row">
                  <code class="url-code" id="url-claude-oauth">${safeMcpUrl}</code>
                </div>
              </div>
            </div>

            <ol class="steps-list">
              <li>
                <span class="step-num">1</span>
                <span>Dans Claude.ai ou Claude Desktop, ouvrez <strong>Param&egrave;tres &rarr; Connecteurs &rarr; Ajouter un connecteur personnalis&eacute;</strong>.</span>
              </li>
              <li>
                <span class="step-num">2</span>
                <span>Nommez-le <strong>Excalibur</strong> et collez l&rsquo;URL <code>${safeMcpUrl}</code>.</span>
              </li>
              <li>
                <span class="step-num">3</span>
                <span>Cliquez sur <strong>Connecter</strong>, puis choisissez le <strong>Mode D&eacute;mo</strong> (aucun mot de passe requis) ou renseignez vos acc&egrave;s Excalibur.</span>
              </li>
            </ol>

            <div class="starter-box">
              <div class="starter-head">
                <span class="starter-title">Premier message &agrave; envoyer dans Claude&nbsp;:</span>
              </div>
              <pre class="starter-pre" id="starter-prompt-claude">${escapeHtml(claudeStarterPrompt)}</pre>
              <button type="button" class="btn-copy btn-copy-primary" data-copy-target="starter-prompt-claude" data-default-label="Copier le prompt de d&eacute;marrage">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copier le prompt de d&eacute;marrage</span>
              </button>
            </div>
          </div>

          <!-- Tab 3: Antigravity / Claude Code -->
          <div class="tabpanel" role="tabpanel" id="panel-local" aria-labelledby="tab-local" hidden>
            <ol class="steps-list">
              <li>
                <span class="step-num">1</span>
                <span>Ouvrez <strong>Antigravity</strong> ou <strong>Claude Code</strong> sur votre ordinateur &mdash; aucune commande manuelle &agrave; taper.</span>
              </li>
              <li>
                <span class="step-num">2</span>
                <span>Copiez le prompt d&rsquo;installation magique ci-dessous et collez-le directement dans la conversation.</span>
              </li>
              <li>
                <span class="step-num">3</span>
                <span>L&rsquo;assistant installe <code>mcp-excalibur</code> depuis GitHub et active automatiquement les <strong>5 skills m&eacute;tier courtier</strong> Webotit.</span>
              </li>
            </ol>

            <div class="starter-box">
              <div class="starter-head">
                <span class="starter-title">Installation locale + 5 skills courtier automatiques&nbsp;:</span>
              </div>
              <pre class="starter-pre" id="starter-prompt-local">${escapeHtml(magicInstallPrompt)}</pre>
              <button type="button" class="btn-copy btn-copy-primary" data-copy-target="starter-prompt-local" data-default-label="Copier le prompt d'installation magique">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Copier le prompt d&rsquo;installation magique</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="prompts">
      <div class="container">
        <div class="section-head">
          <span class="section-kicker">Prompts pr&ecirc;ts &agrave; l&rsquo;emploi</span>
          <h2>Biblioth&egrave;que de 4 prompts m&eacute;tier pour votre cabinet</h2>
          <p>
            Une fois Excalibur connect&eacute; &agrave; ChatGPT ou Claude, copiez l&rsquo;un de ces sc&eacute;narios et remplacez simplement les champs entre crochets.
          </p>
        </div>

        <div class="prompts-grid">
          ${promptCardsHtml}
        </div>
      </div>
    </section>

    <section class="section section-white" id="securite">
      <div class="container">
        <div class="section-head">
          <span class="section-kicker">R&eacute;assurance s&eacute;curit&eacute;, RGPD &amp; ACPR</span>
          <h2>Con&ccedil;u pour les exigences d&rsquo;un cabinet de courtage</h2>
          <p>
            Vos donn&eacute;es assur&eacute;s restent sous votre contr&ocirc;le exclusif. L&rsquo;architecture sans base de donn&eacute;es isole chaque cabinet.
          </p>
        </div>

        <div class="security-grid">
          <article class="security-card">
            <div class="icon-box" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h3>Z&eacute;ro stockage de vos identifiants</h3>
            <p>
              Vos cl&eacute;s Excalibur sont chiffr&eacute;es en <strong>AES-256-GCM</strong> uniquement dans votre jeton de session OAuth. Aucune base de donn&eacute;es ne conserve vos acc&egrave;s ni vos dossiers clients.
            </p>
          </article>

          <article class="security-card">
            <div class="icon-box" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </div>
            <h3>Mode Lecture Seule activ&eacute; par d&eacute;faut</h3>
            <p>
              L&rsquo;IA consulte vos fiches assur&eacute;s, contrats, quittances, sinistres et documents GED sans jamais pouvoir modifier ni supprimer aucune donn&eacute;e.
            </p>
          </article>

          <article class="security-card">
            <div class="icon-box" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            </div>
            <h3>100&nbsp;% Open Source sur GitHub</h3>
            <p>
              Code source transparent sous licence MIT, auditable par votre responsable informatique ou votre DPO, et auto-h&eacute;bergeable sur votre propre serveur via Docker.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="webotit">
      <div class="container">
        <div class="webotit-wrap">
          <div class="section-head">
            <span class="section-kicker">Accompagnement Webotit.ai</span>
            <h2>Passez &agrave; l&rsquo;&eacute;chelle dans votre cabinet de courtage</h2>
            <p>
              Ce connecteur open source est un premier pas. Webotit accompagne les dirigeants et &eacute;quipes de courtage en assurance pour d&eacute;ployer des usages IA rentables, ma&icirc;tris&eacute;s et conformes.
            </p>
          </div>

          <div class="webotit-grid">
            <article class="offer-card">
              <span class="offer-badge">Finan&ccedil;ables OPCO</span>
              <h3>Formations IA Courtiers</h3>
              <p>
                1 &agrave; 2 jours tr&egrave;s pratiques, adapt&eacute;s au niveau de vos &eacute;quipes et construits sur vos vrais dossiers de courtage.
              </p>
              <ul class="offer-list">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Comparaison et synth&egrave;se rapide de contrats et conditions g&eacute;n&eacute;rales</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Gestion des sinistres, relances pi&egrave;ces et relation client</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Bonnes pratiques de confidentialit&eacute;, RGPD et gouvernance ACPR</span>
                </li>
              </ul>
            </article>

            <article class="offer-card">
              <span class="offer-badge offer-badge-blue">Sur mesure</span>
              <h3>Audit &amp; Agents IA sur mesure</h3>
              <p>
                Nous concevons et d&eacute;ployons des agents IA reli&eacute;s &agrave; vos outils quotidiens pour lib&eacute;rer vos gestionnaires des t&acirc;ches r&eacute;p&eacute;titives.
              </p>
              <ul class="offer-list">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Comparateur IA de contrats (sant&eacute;, RC Pro, MRH, flottes auto)</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Automatisation des attestations, contr&ocirc;le GED et pi&egrave;ces sinistres</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Int&eacute;gration fluide Excalibur + Outlook / Gmail</span>
                </li>
              </ul>
            </article>
          </div>

          <div class="cta-banner">
            <div class="cta-banner-copy">
              <h3>Faisons le point sur les gains IA de votre cabinet</h3>
              <p>
                En 30 minutes, nous identifions vos cas d&rsquo;usage prioritaires sur Excalibur, le montage OPCO adapt&eacute; et le retour sur investissement attendu.
              </p>
            </div>
            <div class="cta-banner-actions">
              <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">
                R&eacute;server un diagnostic gratuit de 30 min avec Webotit
              </a>
              <div class="cta-sublinks">
                <a href="${webotitUrl}" target="_blank" rel="noopener noreferrer">www.webotit.ai</a>
                <span aria-hidden="true">&middot;</span>
                <a href="mailto:${contactEmail}">${contactEmail}</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <p class="footer-legal">
        Projet Open Source ind&eacute;pendant d&eacute;velopp&eacute; par Webotit.ai &agrave; partir des webservices standards Excalibur. Excalibur est une marque de Net-Consult International.
      </p>
      <div class="footer-links">
        <a href="${safeGithubUrl}" target="_blank" rel="noopener noreferrer">Code source GitHub</a>
        <a href="${webotitUrl}" target="_blank" rel="noopener noreferrer">Webotit.ai</a>
        <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer">Prendre RDV</a>
        <a href="mailto:${contactEmail}">Contact</a>
      </div>
    </div>
  </footer>

  <script>
    (function () {
      var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));

      function activateTab(nextTab) {
        tabs.forEach(function (tab) {
          var selected = tab === nextTab;
          tab.setAttribute('aria-selected', selected ? 'true' : 'false');
          tab.setAttribute('tabindex', selected ? '0' : '-1');
        });
        var targetId = nextTab.getAttribute('aria-controls');
        panels.forEach(function (panel) {
          panel.hidden = panel.id !== targetId;
        });
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener('click', function () {
          activateTab(tab);
        });
        tab.addEventListener('keydown', function (event) {
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            var next = tabs[(index + 1) % tabs.length];
            activateTab(next);
            next.focus();
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            var prev = tabs[(index - 1 + tabs.length) % tabs.length];
            activateTab(prev);
            prev.focus();
          }
        });
      });

      function fallbackCopy(text) {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
        } finally {
          document.body.removeChild(area);
        }
      }

      function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
          return navigator.clipboard.writeText(text).catch(function () {
            fallbackCopy(text);
          });
        }
        fallbackCopy(text);
        return Promise.resolve();
      }

      var copyButtons = Array.prototype.slice.call(document.querySelectorAll('[data-copy-target]'));
      copyButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var targetId = btn.getAttribute('data-copy-target');
          var el = targetId ? document.getElementById(targetId) : null;
          if (!el) return;
          var text = el.textContent || '';
          copyText(text).then(function () {
            var span = btn.querySelector('span');
            var defaultLabel = btn.getAttribute('data-default-label') || 'Copier';
            if (span) {
              span.textContent = 'Copi\u00e9 \u2713';
            }
            btn.classList.add('is-copied');
            if (btn._copyTimer) {
              clearTimeout(btn._copyTimer);
            }
            btn._copyTimer = setTimeout(function () {
              if (span) {
                span.textContent = defaultLabel;
              }
              btn.classList.remove('is-copied');
            }, 2200);
          });
        });
      });
    })();
  </script>
</body>
</html>
`;
}
