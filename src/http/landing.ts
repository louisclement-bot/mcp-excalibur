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

interface UsageScenario {
  id: string;
  label: string;
  title: string;
  summary: string;
  prompt: string;
}

/**
 * Generates the futuristic AI landing page (Lumen Vault / Three.js)
 * with interactive 3-step broker onboarding, live connection test,
 * and 1-click Claude Desktop .mcpb download.
 */
export function renderLandingPage(opts: {
  publicUrl: string;
  githubUrl: string;
  demoMode: boolean;
}): string {
  const baseUrl = normalizeBaseUrl(opts.publicUrl || "https://mcp-excalibur.vercel.app");
  const mcpUrl = `${baseUrl}/mcp`;
  const mcpDemoUrl = `${baseUrl}/mcp/demo`;
  const mcpbPath = "/downloads/excalibur-mcp.mcpb";
  const mcpbUrl = `${baseUrl}${mcpbPath}`;
  const githubUrl =
    opts.githubUrl.trim() || "https://github.com/louisclement-bot/mcp-excalibur";

  const safeMcpUrl = escapeHtml(mcpUrl);
  const safeMcpDemoUrl = escapeHtml(mcpDemoUrl);
  const safeMcpbPath = escapeHtml(mcpbPath);
  const safeGithubUrl = escapeHtml(githubUrl);

  const calendlyUrl = "https://calendly.com/webotit-ai/conseiller-webotit";
  const webotitUrl = "https://www.webotit.ai";
  const contactEmail = "louis-clement@webotit.ai";

  const claudeCodeCmd = `claude mcp add --transport http excalibur ${mcpUrl}`;

  const promptsByAssistant = {
    all: `Aide-moi à connecter mon logiciel de courtage Excalibur à mon assistant IA grâce au connecteur hébergé par Webotit.ai :

1. Si tu es un assistant agentique (Claude Code, Antigravity, Gemini CLI ou Cursor), exécute directement la configuration distante sans cloner le dépôt :
   - Claude Code : exécute \`${claudeCodeCmd}\`
   - Antigravity / Cursor / Gemini CLI : ajoute dans ma configuration MCP le serveur distant \`excalibur\` en mode HTTP avec l'URL : ${mcpUrl}

2. Si tu es un chat web ou application (ChatGPT, Claude Web / Desktop / Mobile, ou Copilot), guide-moi en 3 clics en français simple (je ne suis pas informaticien, sans rien installer sur mon ordinateur) :
   - ChatGPT / Claude (Web & Desktop) : Paramètres -> Connecteurs -> Créer / Ajouter un connecteur personnalisé, puis coller : ${mcpUrl} (ou ${mcpDemoUrl} pour tester sans identifiant).
   - Microsoft Copilot Studio : Outils -> Ajouter un outil -> MCP -> Streamable HTTP avec l'URL : ${mcpUrl}
   - (Option 100 % locale réservée aux DSI pour Claude Desktop uniquement : ${mcpbUrl})

3. Une fois connecté, vérifie d'abord la connexion (Mode Démo ou mon cabinet Excalibur), puis affiche la synthèse 360° d'un premier assuré (contrats actifs, quittances impayées, sinistres et GED).`,

    chatgpt: `Aide-moi à connecter mon logiciel de courtage Excalibur à ChatGPT grâce au connecteur gratuit Webotit.ai :

1. Rappelle-moi les 3 clics simples dans ChatGPT (sans aucune compétence technique) :
   - Ouvrir Paramètres -> Connecteurs (activer le Mode Développeur si demandé) -> Créer.
   - Coller l'URL sécurisée : ${mcpUrl} (pour choisir le Mode Démo ou saisir les clés de mon cabinet Excalibur), ou ${mcpDemoUrl} pour un test direct sans connexion.
   - Dans l'écran d'autorisation Webotit, cliquer sur Mode Démo ou renseigner mes 4 accès Excalibur.

2. Dès que le connecteur est actif, vérifie le statut de connexion puis affiche la fiche 360° d'un assuré (contrats actifs, échéances, quittances impayées et sinistres en cours).

3. Propose-moi ensuite 3 usages quotidiens pour mon cabinet et rappelle comment approfondir avec Webotit.ai (formations IA finançables OPCO).`,

    claude: `Aide-moi à connecter mon logiciel de courtage Excalibur à Claude grâce au connecteur distant Webotit.ai (zéro programme installé sur mon ordinateur) :

1. Selon l'application que j'utilise :
   - Si tu es Claude Code, exécute directement la commande :
     ${claudeCodeCmd}
   - Si tu es Claude (Web, Claude Desktop Mac/Windows ou Mobile) — méthode recommandée sans avertissement d'accès ordinateur : guide-moi en 3 clics dans Paramètres -> Connecteurs -> Ajouter un connecteur personnalisé, nommer « Excalibur » et coller l'URL : ${mcpUrl} (ou ${mcpDemoUrl} pour tester en Mode Démo).
   - (Option 100 % locale réservée aux DSI : extension Claude Desktop ${mcpbUrl})

2. Une fois connecté, vérifie le statut (Mode Démo ou mon cabinet) et présente la synthèse 360° d'un assuré du portefeuille (contrats, impayés, sinistres, pièces GED).`,

    gemini: `Aide-moi à connecter mon logiciel de courtage Excalibur à Gemini ou Antigravity grâce au connecteur Webotit.ai :

1. Si tu es dans Antigravity ou Gemini CLI, configure directement le serveur MCP distant \`excalibur\` sans rien cloner :
   {
     "mcpServers": {
       "excalibur": {
         "httpUrl": "${mcpUrl}"
       }
     }
   }
   (Ou utilise ${mcpDemoUrl} pour tester immédiatement en Mode Démo sans authentification.)

2. Si tu es dans une interface web Gemini compatible MCP, guide-moi pour ajouter l'URL distante : ${mcpUrl}

3. Dès que les outils Excalibur sont disponibles, vérifie la connexion et présente la synthèse 360° d'un premier assuré (contrats, quittances impayées et sinistres).`,

    copilot: `Aide-moi à connecter mon logiciel de courtage Excalibur à Microsoft Copilot (Copilot Studio / Microsoft 365) grâce au connecteur Webotit.ai :

1. Rappelle-moi les 3 étapes simples dans Copilot Studio :
   - Ouvrir mon agent Copilot -> Outils (Tools) -> Ajouter un outil -> Model Context Protocol (MCP).
   - Sélectionner le transport Streamable HTTP et coller l'URL : ${mcpUrl} (avec OAuth 2.0 pour choisir le Mode Démo ou les clés de mon cabinet Excalibur), ou ${mcpDemoUrl} pour tester directement en Mode Démo.

2. Une fois l'outil MCP actif, vérifie la connexion et présente la synthèse 360° d'un assuré du portefeuille (contrats actifs, échéances, quittances impayées, sinistres et GED).`,
  };

  const netConsultEmail = `Objet : Demande d'activation et d'accès Webservices Standards Excalibur (V11)

Bonjour,

Nous souhaitons connecter notre logiciel Excalibur (en mode lecture seule dans un premier temps) à notre assistant IA via le connecteur open source standard Excalibur MCP.

Pourriez-vous nous communiquer nos paramètres d'accès aux Webservices standards Excalibur V11 (registre WEBSERVICE.EXCALIBUR.APIKEY) :
1. L'URL d'accès aux webservices (ex. https://.../excalibur/ws)
2. Notre identifiant IDCloud (5 caractères)
3. Notre code Entité
4. Notre clé API (API Key) ainsi que le nom du header HTTP attendu (ex. X-API-Key ou Authorization Bearer)

Nous confirmons que l'Extranet Client V11 est bien utilisé dans notre environnement.

Merci par avance pour votre retour,
Cordialement,`;

  const step3TestPrompt = `Bonjour ! Vérifie d'abord la connexion à Excalibur et précise si nous sommes en Mode Démo ou sur les données réelles de mon cabinet.
Ensuite, recherche un assuré du portefeuille (par exemple « Atelier Val de Seine » en mode démo) et présente :
1. Sa fiche synthétique et ses contrats actifs (compagnie, échéance, prime, fractionnement)
2. Les quittances impayées ou à surveiller
3. Les sinistres ouverts et les pièces disponibles en GED
4. Trois actions concrètes pour gagner du temps dès aujourd'hui.`;

  const scenarios: UsageScenario[] = [
    {
      id: "rdv",
      label: "Préparer un rendez-vous client",
      title: "Synthèse 360° avant entretien",
      summary:
        "Rassemble en quelques secondes les contrats actifs, les primes, les sinistres récents et les pièces GED d'un assuré.",
      prompt: `Je prépare un rendez-vous avec mon client [Nom du client ou raison sociale].
Interroge Excalibur pour récupérer sa fiche assuré complète, ses contrats actifs (compagnie, échéance, prime, fractionnement), l'état de ses quittances, ses sinistres récents et les pièces disponibles en GED.
Présente-moi une note de préparation claire en 1 page avec les points d'alerte prioritaires et les opportunités d'équipement à lui proposer.`,
    },
    {
      id: "echeance",
      label: "Justifier une hausse d'échéance",
      title: "Analyse des avis d'échéance & majorations",
      summary:
        "Croise quittances N-1/N, taxes/CatNat, sinistralité S/P, flotte et avis en GED pour expliquer une augmentation au client ou la renégocier avec la compagnie.",
      prompt: `Appelle l'outil excalibur_analyser_avis_echeance pour [Nom du client ou « BOULANGERIE NORMANDIE » / « CABINET HORIZON COURTAGE » / « Marc DUPONT » en mode démo].
1. Décompose l'évolution annuelle HT vs TTC (part des taxes légales / CatNat vs hausse tarifaire technique), le ratio sinistres/primes (S/P), les mouvements de flotte éventuels et les avis d'échéance trouvés en GED.
2. Indique clairement si l'augmentation est justifiée ou s'il faut la contester auprès de la compagnie (avec rappel des délais de résiliation).
3. Rédige deux brouillons prêts à relire : un email pédagogique pour le client (devoir de conseil) et, si nécessaire, un argumentaire de renégociation pour l'assureur.`,
    },
    {
      id: "impayes",
      label: "Relancer les quittances impayées",
      title: "Contrôle des retards de paiement",
      summary:
        "Classe les quittances en attente par urgence et rédige des messages de relance prêts à relire avant envoi.",
      prompt: `Recherche dans Excalibur les quittances impayées ou en attente de règlement pour [Nom du client ou « le portefeuille démo »].
Classe-les par niveau d'urgence (ancienneté, montant TTC, risque de suspension de garantie).
Pour chaque dossier prioritaire, rédige un brouillon d'email de relance courtois et professionnel prêt à relire avant envoi.`,
    },
    {
      id: "sinistre",
      label: "Auditer un dossier sinistre",
      title: "Pièces présentes et pièces manquantes",
      summary:
        "Croise le dossier sinistre et la GED Excalibur pour repérer immédiatement les justificatifs absents et relancer l'assuré.",
      prompt: `Consulte dans Excalibur le dossier sinistre et la GED associés à [Nom de l'assuré ou numéro de sinistre].
1. Résume les circonstances, la date de survenance, le contrat concerné et le statut du dossier.
2. Liste les pièces déjà présentes dans la GED et celles qui manquent pour instruire le dossier.
3. Rédige un email clair de demande de pièces complémentaires prêt à envoyer au client.`,
    },
    {
      id: "diagnostic",
      label: "Identifier les gains IA du cabinet",
      title: "Plan d'action IA Webotit (OPCO)",
      summary:
        "Évalue les tâches les plus chronophages de votre équipe et explore les formations IA finançables par votre OPCO.",
      prompt: `Analyse les capacités de mon connecteur Excalibur et appelle l'outil webotit_accompagnement_ia s'il est disponible.
Mon cabinet compte [X] collaborateurs et travaille principalement sur [santé / prévoyance / RC Pro / MRH / auto-flottes].
Propose-moi un plan concret : automatisations rapides autour d'Excalibur, programme de formation IA finançable OPCO pour mes équipes et pistes d'agents IA sur mesure conformes RGPD et ACPR.`,
    },
  ];

  const scenarioTabsHtml = scenarios
    .map(
      (s, idx) => `
            <button
              type="button"
              class="scenario-tab"
              role="tab"
              id="scen-tab-${escapeHtml(s.id)}"
              aria-selected="${idx === 0 ? "true" : "false"}"
              aria-controls="scen-panel"
              data-scenario-id="${escapeHtml(s.id)}"
              tabindex="${idx === 0 ? "0" : "-1"}"
            >
              <span class="scenario-tab-label">${escapeHtml(s.label)}</span>
              <span class="scenario-tab-sub">${escapeHtml(s.title)}</span>
            </button>`
    )
    .join("\n");

  const modeNotice = opts.demoMode
    ? "Instance publique hébergée par Webotit.ai, prête en Mode Démo ou avec vos clés Excalibur."
    : "Instance connectée prête pour ChatGPT, Claude, Gemini et Copilot.";

  const serializedAssistantPrompts = JSON.stringify(promptsByAssistant).replaceAll(
    "<",
    "\\u003c"
  );
  const serializedScenarios = JSON.stringify(scenarios).replaceAll("<", "\\u003c");
  const serializedUrls = JSON.stringify({ mcpUrl, mcpDemoUrl, mcpbUrl, claudeCodeCmd }).replaceAll(
    "<",
    "\\u003c"
  );
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "Excalibur MCP",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, macOS, Windows, Linux",
        url: `${baseUrl}/`,
        description:
          "Connecteur MCP open source (MIT) permettant aux courtiers en assurance de connecter Excalibur V11 (Net-Consult International) à ChatGPT, Claude, Gemini et Microsoft Copilot en zéro stockage.",
        keywords:
          "Excalibur MCP, Net-Consult Excalibur API, courtier assurance IA, avis d'échéance Excalibur, Webotit",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
        publisher: {
          "@id": `${baseUrl}/#organization`,
        },
      },
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: "Webotit.ai",
        url: webotitUrl,
        email: contactEmail,
        sameAs: [webotitUrl, githubUrl],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: contactEmail,
          availableLanguage: ["French", "English"],
        },
        address: {
          "@type": "PostalAddress",
          addressCountry: "FR",
          addressLocality: "Paris",
        },
        knowsAbout: [
          "Excalibur MCP",
          "Courtage en assurance",
          "Intelligence Artificielle",
          "Formations IA OPCO",
        ],
      },
    ],
  }).replaceAll("<", "\\u003c");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Excalibur MCP par Webotit.ai : Connectez Excalibur &agrave; ChatGPT, Claude, Gemini et Copilot</title>
  <meta name="description" content="Connectez votre logiciel de courtage Excalibur &agrave; ChatGPT, Claude, Gemini et Microsoft Copilot en un copier-coller, sans aucune comp&eacute;tence informatique. Open source, z&eacute;ro stockage, conforme RGPD.">
  <meta name="keywords" content="Excalibur MCP, Net-Consult Excalibur API, courtier assurance IA, avis d'échéance Excalibur, Webotit, ChatGPT Excalibur, Claude MCP, Copilot Studio">
  <link rel="canonical" href="${escapeHtml(baseUrl)}/">
  <link rel="ai-catalog" href="/.well-known/ai-catalog.json">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Excalibur MCP par Webotit.ai">
  <meta property="og:title" content="Excalibur MCP par Webotit.ai : Connectez Excalibur à votre IA">
  <meta property="og:description" content="Connecteur MCP open source pour Excalibur V11 (dossiers 360°, avis d'échéance, impayés, sinistres et GED) compatible ChatGPT, Claude, Gemini et Copilot.">
  <meta property="og:url" content="${escapeHtml(baseUrl)}/">
  <meta property="og:image" content="${escapeHtml(baseUrl)}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="agent:instructions" content="Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.">
  <meta name="agent:endpoint" content="${escapeHtml(baseUrl)}/.well-known/search?q={query}">
  <meta name="agent:method" content="GET">
  <meta name="agent:documentation" content="https://developers.cloudflare.com/ai-search/how-to/search-for-agents/">
  <script type="application/ld+json">${jsonLd}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-void: #05070C;
      --bg-surface: #0B101B;
      --bg-surface-hover: #111827;
      --border-hairline: rgba(226, 232, 240, 0.11);
      --border-strong: rgba(56, 189, 248, 0.42);
      --ink-primary: #F5F7FA;
      --ink-secondary: #A3B3CA;
      --ink-muted: #7C8CA4;
      --accent-cyan: #38BDF8;
      --accent-cyan-bright: #22D3EE;
      --accent-gold: #F59E0B;
      --state-emerald: #10B981;
      --state-red: #F87171;
      --font-display: 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-body: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --text-h2: clamp(1.65rem, 2.7vw, 2.3rem);
      --text-body: 1.0625rem;
      --text-sm: 0.9375rem;
      --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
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
      scrollbar-color: rgba(56, 189, 248, 0.35) #05070C;
      scrollbar-width: thin;
      overflow-x: hidden;
    }

    ::-webkit-scrollbar {
      width: 10px;
      height: 10px;
    }

    ::-webkit-scrollbar-track {
      background: #05070C;
    }

    ::-webkit-scrollbar-thumb {
      background: rgba(163, 179, 202, 0.22);
      border-radius: 999px;
      border: 2px solid #05070C;
    }

    ::-webkit-scrollbar-thumb:hover {
      background: rgba(56, 189, 248, 0.45);
    }

    ::selection {
      background: rgba(56, 189, 248, 0.28);
      color: #F5F7FA;
    }

    body {
      margin: 0;
      background-color: var(--bg-void);
      color: var(--ink-primary);
      font-family: var(--font-body);
      font-size: var(--text-body);
      line-height: 1.65;
      overflow-x: hidden;
    }

    a {
      color: var(--accent-cyan);
      text-decoration: none;
      transition: color 180ms var(--ease-out);
    }

    a:hover {
      color: var(--accent-cyan-bright);
    }

    button {
      font-family: inherit;
    }

    :focus-visible {
      outline: 2px solid var(--accent-cyan);
      outline-offset: 3px;
    }

    .container {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Header */
    .topbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 50;
      border-bottom: 1px solid transparent;
      transition: background-color 220ms var(--ease-out), border-color 220ms var(--ease-out), backdrop-filter 220ms var(--ease-out);
    }

    .topbar.scrolled {
      background: rgba(5, 7, 12, 0.84);
      backdrop-filter: blur(14px);
      border-bottom-color: var(--border-hairline);
    }

    .topbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      height: 72px;
    }

    .brand {
      display: inline-flex;
      align-items: baseline;
      gap: 8px;
      color: var(--ink-primary);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .brand-name {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 1.15rem;
      letter-spacing: -0.03em;
      color: var(--ink-primary);
    }

    .brand-sub {
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ink-muted);
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 28px;
    }

    .nav-links a {
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ink-secondary);
      white-space: nowrap;
    }

    .nav-links a:hover {
      color: var(--ink-primary);
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-shrink: 0;
    }

    .nav-github {
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ink-secondary);
      white-space: nowrap;
    }

    .nav-github:hover {
      color: var(--ink-primary);
    }

    .btn-nav-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 16px;
      border-radius: 999px;
      font-size: var(--text-sm);
      font-weight: 600;
      background: rgba(56, 189, 248, 0.14);
      color: var(--accent-cyan);
      border: 1px solid rgba(56, 189, 248, 0.35);
      white-space: nowrap;
      transition: background-color 180ms var(--ease-out), border-color 180ms var(--ease-out), color 180ms var(--ease-out);
    }

    .btn-nav-cta:hover {
      background: var(--accent-cyan);
      border-color: var(--accent-cyan);
      color: #05070C;
    }

    /* Monumental Full-Bleed Three.js Hero */
    .hero {
      position: relative;
      min-height: 92dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 112px 0 72px;
      overflow: hidden;
      border-bottom: 1px solid var(--border-hairline);
    }

    #hero-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 0;
      pointer-events: none;
    }

    .hero-scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      background:
        radial-gradient(circle at 50% 48%, rgba(5, 7, 12, 0.72) 0%, rgba(5, 7, 12, 0.42) 55%, rgba(5, 7, 12, 0.92) 100%),
        linear-gradient(180deg, rgba(5, 7, 12, 0.55) 0%, transparent 25%, rgba(5, 7, 12, 0.96) 100%);
    }

    .hero-content {
      position: relative;
      z-index: 2;
      max-width: 820px;
      margin: 0 auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 0;
    }

    .hero h1 {
      margin: 0 0 22px;
      font-family: var(--font-display);
      font-size: clamp(2.35rem, 5.6vw, 4.75rem);
      font-weight: 700;
      line-height: 1.04;
      letter-spacing: -0.03em;
      color: var(--ink-primary);
      text-wrap: balance;
    }

    .hero-lead {
      margin: 0 0 34px;
      font-size: clamp(1.0625rem, 1.5vw, 1.25rem);
      line-height: 1.55;
      color: var(--ink-secondary);
      max-width: 52ch;
    }

    /* Segmented Assistant Selector */
    .assistant-switch {
      display: inline-flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 4px;
      padding: 5px;
      border-radius: 999px;
      background: rgba(11, 16, 27, 0.86);
      border: 1px solid var(--border-hairline);
      backdrop-filter: blur(12px);
      margin-bottom: 22px;
      max-width: 100%;
    }

    .assistant-pill {
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--ink-secondary);
      font-size: var(--text-sm);
      font-weight: 600;
      padding: 9px 18px;
      border-radius: 999px;
      cursor: pointer;
      transition: background-color 160ms var(--ease-out), color 160ms var(--ease-out), border-color 160ms var(--ease-out);
    }

    .assistant-pill:hover {
      color: var(--ink-primary);
    }

    .assistant-pill[aria-selected="true"] {
      background: rgba(56, 189, 248, 0.16);
      color: var(--ink-primary);
      border-color: rgba(56, 189, 248, 0.42);
    }

    /* Primary Hero Copy Prompt Button */
    .hero-cta-wrap {
      width: 100%;
      max-width: 840px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .btn-hero-copy {
      width: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 18px 28px;
      border-radius: 14px;
      border: 1px solid rgba(56, 189, 248, 0.7);
      background: var(--accent-cyan);
      color: #05070C;
      font-family: var(--font-display);
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      line-height: 1.3;
      cursor: pointer;
      box-shadow: 0 18px 46px -14px rgba(56, 189, 248, 0.48);
      transition: background-color 180ms var(--ease-out), border-color 180ms var(--ease-out), transform 180ms var(--ease-out), box-shadow 180ms var(--ease-out);
    }

    .btn-hero-copy svg {
      flex-shrink: 0;
    }

    .btn-hero-copy:hover {
      background: var(--accent-cyan-bright);
      border-color: var(--accent-cyan-bright);
      transform: translateY(-1px);
      box-shadow: 0 22px 52px -12px rgba(34, 211, 238, 0.56);
    }

    .btn-hero-copy:active {
      transform: translateY(0);
    }

    .btn-hero-copy.is-copied {
      background: var(--state-emerald);
      border-color: var(--state-emerald);
      color: #05070C;
      box-shadow: 0 18px 46px -14px rgba(16, 185, 129, 0.55);
    }

    /* Minimal Companion Action Row */
    .companion-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 10px 16px;
      width: 100%;
    }

    .companion-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 8px 14px;
      border-radius: 999px;
      border: 1px solid var(--border-hairline);
      background: rgba(11, 16, 27, 0.78);
      color: var(--ink-secondary);
      font-size: var(--text-sm);
      font-weight: 600;
      cursor: pointer;
      backdrop-filter: blur(10px);
      transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), color 160ms var(--ease-out);
    }

    .companion-action:hover {
      background: var(--bg-surface-hover);
      border-color: var(--border-strong);
      color: var(--ink-primary);
    }

    .companion-action.is-copied {
      background: rgba(16, 185, 129, 0.16);
      border-color: rgba(16, 185, 129, 0.45);
      color: var(--state-emerald);
    }

    .local-dsi-details {
      margin-top: 6px;
      border-top: 1px solid var(--border-hairline);
      padding-top: 10px;
    }

    .local-dsi-details summary {
      cursor: pointer;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink-muted);
      list-style: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: color 160ms var(--ease-out);
    }

    .local-dsi-details summary::-webkit-details-marker {
      display: none;
    }

    .local-dsi-details summary:hover {
      color: var(--ink-secondary);
    }

    .local-dsi-body {
      margin-top: 10px;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .local-dsi-body p {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--ink-muted);
      line-height: 1.5;
    }

    .local-dsi-link {
      align-self: flex-start;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--accent-cyan);
    }

    .hero-subnote {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--ink-muted);
    }

    /* Expandable Prompt & Direct Links Drawer */
    .drawer {
      width: 100%;
      max-width: 720px;
      margin-top: 12px;
      text-align: left;
    }

    .drawer summary {
      list-style: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      cursor: pointer;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ink-secondary);
      padding: 8px 12px;
      border-radius: 10px;
      transition: color 160ms var(--ease-out), background-color 160ms var(--ease-out);
    }

    .drawer summary::-webkit-details-marker {
      display: none;
    }

    .drawer summary:hover {
      color: var(--ink-primary);
      background: rgba(255, 255, 255, 0.04);
    }

    .drawer[open] summary svg {
      transform: rotate(180deg);
    }

    .drawer summary svg {
      transition: transform 200ms var(--ease-out);
    }

    .drawer-body {
      margin-top: 12px;
      background: rgba(11, 16, 27, 0.92);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      padding: 20px;
      backdrop-filter: blur(14px);
    }

    .drawer-prompt-preview {
      margin: 0 0 16px;
      padding: 16px;
      border-radius: var(--radius-md);
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      line-height: 1.6;
      color: var(--ink-secondary);
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 220px;
      overflow-y: auto;
    }

    .direct-links {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .direct-link-item {
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-md);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }

    .direct-link-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink-primary);
    }

    .direct-link-url {
      font-size: var(--text-sm);
      color: var(--accent-cyan);
      overflow-x: auto;
      white-space: nowrap;
      scrollbar-width: thin;
      font-variant-numeric: tabular-nums;
      max-width: 100%;
    }

    .btn-mini-copy {
      border: 1px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--ink-primary);
      font-size: var(--text-sm);
      font-weight: 600;
      padding: 5px 11px;
      border-radius: 8px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), color 160ms var(--ease-out);
    }

    .btn-mini-copy:hover {
      background: var(--bg-surface-hover);
      border-color: var(--border-strong);
    }

    .btn-mini-copy.is-copied {
      background: rgba(16, 185, 129, 0.16);
      border-color: rgba(16, 185, 129, 0.45);
      color: var(--state-emerald);
    }

    /* Sections */
    .section {
      padding: 88px 0;
      border-bottom: 1px solid var(--border-hairline);
    }

    .section-head {
      max-width: 62ch;
      margin-bottom: 44px;
    }

    .section-head h2 {
      margin: 0 0 12px;
      font-family: var(--font-display);
      font-size: var(--text-h2);
      font-weight: 700;
      letter-spacing: -0.025em;
      line-height: 1.15;
      color: var(--ink-primary);
    }

    .section-head p {
      margin: 0;
      font-size: var(--text-body);
      color: var(--ink-secondary);
    }

    /* Interactive 3-Step Onboarding Assistant */
    .onboarding-shell {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .onboarding-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-bottom: 1px solid var(--border-hairline);
      background: rgba(5, 7, 12, 0.55);
    }

    .ob-tab {
      appearance: none;
      border: none;
      border-right: 1px solid var(--border-hairline);
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--ink-secondary);
      padding: 18px 20px;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: var(--text-sm);
      font-weight: 600;
      min-width: 0;
      transition: background-color 160ms var(--ease-out), color 160ms var(--ease-out), border-color 160ms var(--ease-out);
    }

    .ob-tab:last-child {
      border-right: none;
    }

    .ob-tab:hover {
      background: rgba(255, 255, 255, 0.03);
      color: var(--ink-primary);
    }

    .ob-tab[aria-selected="true"] {
      background: var(--bg-surface);
      color: var(--ink-primary);
      border-bottom-color: var(--accent-cyan);
    }

    .ob-tab-num {
      width: 26px;
      height: 26px;
      border-radius: 999px;
      border: 1px solid var(--border-hairline);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-display);
      font-size: var(--text-sm);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--ink-secondary);
      flex-shrink: 0;
    }

    .ob-tab[aria-selected="true"] .ob-tab-num {
      background: var(--accent-cyan);
      border-color: var(--accent-cyan);
      color: #05070C;
    }

    .ob-tab-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ob-panel {
      padding: 32px;
    }

    .ob-panel[hidden] {
      display: none;
    }

    .ob-status-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      padding: 12px 16px;
      margin-bottom: 24px;
      border-radius: var(--radius-md);
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      color: var(--ink-secondary);
    }

    .ob-status-bar strong {
      color: var(--accent-cyan);
    }

    .ob-status-bar.is-live strong {
      color: var(--state-emerald);
    }

    /* Step 1 Options */
    .ob-options-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .ob-option-btn {
      appearance: none;
      text-align: left;
      padding: 20px;
      border-radius: var(--radius-md);
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      color: var(--ink-secondary);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      transition: background-color 180ms var(--ease-out), border-color 180ms var(--ease-out), color 180ms var(--ease-out);
    }

    .ob-option-btn:hover {
      background: var(--bg-surface-hover);
      color: var(--ink-primary);
    }

    .ob-option-btn[aria-pressed="true"] {
      border-color: var(--border-strong);
      background: rgba(56, 189, 248, 0.08);
      color: var(--ink-primary);
    }

    .ob-option-title {
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      color: var(--ink-primary);
    }

    .ob-option-desc {
      font-size: var(--text-sm);
      color: var(--ink-secondary);
      line-height: 1.5;
    }

    .ob-detail-pane {
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-md);
      padding: 24px;
    }

    .ob-detail-pane[hidden] {
      display: none;
    }

    .ob-detail-pane h3 {
      margin: 0 0 8px;
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .ob-detail-pane p {
      margin: 0 0 18px;
      font-size: var(--text-body);
      color: var(--ink-secondary);
      max-width: 62ch;
    }

    .ob-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 18px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }

    .field-group label {
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink-primary);
    }

    .field-input {
      width: 100%;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--ink-primary);
      font-family: var(--font-body);
      font-size: var(--text-sm);
      transition: border-color 160ms var(--ease-out), background-color 160ms var(--ease-out);
    }

    .field-input::placeholder {
      color: var(--ink-muted);
    }

    .field-input:focus {
      outline: none;
      border-color: var(--accent-cyan);
      background: var(--bg-surface-hover);
    }

    .ob-form-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
    }

    .btn-cyan {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 20px;
      border-radius: 10px;
      border: 1px solid rgba(56, 189, 248, 0.7);
      background: var(--accent-cyan);
      color: #05070C;
      font-family: var(--font-display);
      font-size: var(--text-sm);
      font-weight: 700;
      cursor: pointer;
      transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), transform 160ms var(--ease-out);
    }

    .btn-cyan:hover {
      background: var(--accent-cyan-bright);
      border-color: var(--accent-cyan-bright);
      transform: translateY(-1px);
    }

    .btn-cyan:disabled {
      opacity: 0.65;
      cursor: wait;
      transform: none;
    }

    .btn-ghost {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 11px 18px;
      border-radius: 10px;
      border: 1px solid var(--border-hairline);
      background: transparent;
      color: var(--ink-primary);
      font-size: var(--text-sm);
      font-weight: 600;
      cursor: pointer;
      transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out);
    }

    .btn-ghost:hover {
      background: var(--bg-surface-hover);
      border-color: var(--border-strong);
    }

    .btn-ghost.is-copied {
      background: rgba(16, 185, 129, 0.16);
      border-color: rgba(16, 185, 129, 0.45);
      color: var(--state-emerald);
    }

    .zero-storage-note {
      font-size: var(--text-sm);
      color: var(--ink-muted);
    }

    .test-result {
      margin-top: 18px;
      padding: 16px 18px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      line-height: 1.55;
    }

    .test-result[hidden] {
      display: none;
    }

    .test-result.is-ok {
      background: rgba(16, 185, 129, 0.10);
      border-color: rgba(16, 185, 129, 0.45);
      color: var(--ink-primary);
    }

    .test-result.is-error {
      background: rgba(248, 113, 113, 0.10);
      border-color: rgba(248, 113, 113, 0.45);
      color: var(--ink-primary);
    }

    .test-result-title {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: var(--text-body);
      margin-bottom: 6px;
    }

    .test-result-meta {
      margin-top: 10px;
      color: var(--ink-secondary);
      word-break: break-word;
    }

    .excalibur-path-box {
      padding: 14px 16px;
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      color: var(--accent-cyan);
      margin-bottom: 16px;
      word-break: break-word;
    }

    .email-preview {
      margin: 16px 0 0;
      padding: 16px;
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      line-height: 1.6;
      color: var(--ink-secondary);
      white-space: pre-wrap;
      word-break: break-word;
    }

    /* Step 2 AI Cards */
    .ai-cards-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }

    .ai-card {
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-md);
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .ai-card h3 {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .ai-card p {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--ink-secondary);
      line-height: 1.55;
    }

    .claude-split {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      padding-top: 8px;
      border-top: 1px solid var(--border-hairline);
    }

    .claude-branch {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    .claude-branch:first-child {
      padding-right: 12px;
      border-right: 1px solid var(--border-hairline);
    }

    .claude-branch-title {
      font-weight: 700;
      font-size: var(--text-sm);
      color: var(--ink-primary);
    }

    .inline-code-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      min-width: 0;
    }

    .inline-code-bar code {
      font-size: var(--text-sm);
      color: var(--accent-cyan);
      overflow-x: auto;
      white-space: nowrap;
      scrollbar-width: thin;
      min-width: 0;
    }

    .ob-nav-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-top: 26px;
      padding-top: 20px;
      border-top: 1px solid var(--border-hairline);
    }

    .step3-links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 18px;
      margin-top: 16px;
      font-size: var(--text-sm);
      font-weight: 600;
    }

    /* Interactive Broker Workbench */
    .workbench {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      gap: 28px;
      align-items: stretch;
    }

    .scenario-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    .scenario-tab {
      appearance: none;
      text-align: left;
      padding: 18px 20px;
      border-radius: var(--radius-md);
      background: transparent;
      border: 1px solid var(--border-hairline);
      color: var(--ink-secondary);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: background-color 180ms var(--ease-out), border-color 180ms var(--ease-out), color 180ms var(--ease-out);
    }

    .scenario-tab:hover {
      background: var(--bg-surface);
      color: var(--ink-primary);
    }

    .scenario-tab[aria-selected="true"] {
      background: var(--bg-surface);
      border-color: var(--border-strong);
      color: var(--ink-primary);
    }

    .scenario-tab-label {
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      color: inherit;
    }

    .scenario-tab-sub {
      font-size: var(--text-sm);
      color: var(--ink-muted);
    }

    .scenario-tab[aria-selected="true"] .scenario-tab-sub {
      color: var(--accent-cyan);
    }

    .scenario-stage {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
      min-width: 0;
    }

    .scenario-stage h3 {
      margin: 0 0 8px;
      font-family: var(--font-display);
      font-size: var(--text-h2);
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
    }

    .scenario-stage-desc {
      margin: 0 0 18px;
      font-size: var(--text-body);
      color: var(--ink-secondary);
    }

    .scenario-prompt-box {
      margin: 0;
      padding: 18px;
      border-radius: var(--radius-md);
      background: var(--bg-void);
      border: 1px solid var(--border-hairline);
      font-size: var(--text-sm);
      line-height: 1.65;
      color: var(--ink-primary);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .btn-stage-copy {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 12px 20px;
      border-radius: 10px;
      border: 1px solid var(--border-strong);
      background: rgba(56, 189, 248, 0.14);
      color: var(--accent-cyan);
      font-size: var(--text-sm);
      font-weight: 700;
      cursor: pointer;
      transition: background-color 180ms var(--ease-out), color 180ms var(--ease-out), border-color 180ms var(--ease-out);
    }

    .btn-stage-copy:hover {
      background: var(--accent-cyan);
      border-color: var(--accent-cyan);
      color: #05070C;
    }

    .btn-stage-copy.is-copied {
      background: var(--state-emerald);
      border-color: var(--state-emerald);
      color: #05070C;
    }

    /* Trust Grid (Hairline Separated) */
    .trust-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--border-hairline);
    }

    .trust-col {
      padding: 28px 28px 8px 0;
      border-right: 1px solid var(--border-hairline);
    }

    .trust-col:not(:first-child) {
      padding-left: 28px;
    }

    .trust-col:last-child {
      border-right: none;
      padding-right: 0;
    }

    .trust-col h3 {
      margin: 0 0 10px;
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      color: var(--ink-primary);
    }

    .trust-col p {
      margin: 0;
      font-size: var(--text-body);
      color: var(--ink-secondary);
    }

    /* Webotit Acquisition Section */
    .webotit-section {
      padding: 96px 0;
      background: radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.08) 0%, transparent 45%), var(--bg-void);
      border-bottom: 1px solid var(--border-hairline);
    }

    .offers-split {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-bottom: 40px;
    }

    .offer-block {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      padding: 30px;
    }

    .offer-kicker {
      display: inline-block;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--accent-gold);
      margin-bottom: 8px;
    }

    .offer-kicker-cyan {
      color: var(--accent-cyan);
    }

    .offer-block h3 {
      margin: 0 0 12px;
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      color: var(--ink-primary);
    }

    .offer-block p {
      margin: 0 0 16px;
      font-size: var(--text-body);
      color: var(--ink-secondary);
    }

    .offer-points {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 10px;
    }

    .offer-points li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: var(--text-sm);
      color: var(--ink-secondary);
    }

    .offer-points svg {
      flex-shrink: 0;
      margin-top: 4px;
      color: var(--accent-cyan);
    }

    .cta-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 28px;
      flex-wrap: wrap;
      padding: 32px;
      border-radius: var(--radius-lg);
      background: var(--bg-surface);
      border: 1px solid rgba(245, 158, 11, 0.35);
    }

    .cta-box-copy h3 {
      margin: 0 0 6px;
      font-family: var(--font-display);
      font-size: var(--text-h2);
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
    }

    .cta-box-copy p {
      margin: 0;
      font-size: var(--text-body);
      color: var(--ink-secondary);
      max-width: 54ch;
    }

    .btn-webotit {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 16px 26px;
      border-radius: 12px;
      background: var(--accent-gold);
      color: #05070C;
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      white-space: nowrap;
      transition: background-color 180ms var(--ease-out), transform 180ms var(--ease-out);
    }

    .btn-webotit:hover {
      background: #FBBF24;
      color: #05070C;
      transform: translateY(-1px);
    }

    /* Footer */
    .footer {
      padding: 32px 0 44px;
      background: var(--bg-void);
    }

    .footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      font-size: var(--text-sm);
      color: var(--ink-muted);
    }

    .footer-links {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }

    .footer-links a {
      color: var(--ink-secondary);
      font-weight: 500;
    }

    .footer-links a:hover {
      color: var(--ink-primary);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        scroll-behavior: auto !important;
        transition-duration: 0.01ms !important;
      }
    }

    @media (max-width: 960px) {
      .nav-links {
        display: none;
      }

      .trust-grid,
      .workbench,
      .offers-split,
      .direct-links,
      .ob-options-grid,
      .ai-cards-grid,
      .claude-split {
        grid-template-columns: 1fr;
      }

      .claude-branch:first-child {
        padding-right: 0;
        padding-bottom: 14px;
        border-right: none;
        border-bottom: 1px solid var(--border-hairline);
      }

      .trust-col {
        padding: 22px 0;
        border-right: none;
        border-bottom: 1px solid var(--border-hairline);
      }

      .trust-col:not(:first-child) {
        padding-left: 0;
      }

      .trust-col:last-child {
        border-bottom: none;
      }
    }

    @media (max-width: 640px) {
      .container {
        padding: 0 16px;
      }

      .topbar-inner {
        gap: 10px;
      }

      .brand-name {
        font-size: 1rem;
      }

      .brand-sub {
        display: none;
      }

      .btn-nav-cta {
        padding: 8px 13px;
        font-size: 0.84rem;
      }

      .hero {
        min-height: 86dvh;
        padding: 96px 0 56px;
      }

      .nav-github {
        display: none;
      }

      .assistant-pill {
        padding: 8px 13px;
        font-size: 0.875rem;
      }

      .btn-hero-copy {
        padding: 15px 16px;
        font-size: 0.95rem;
        white-space: normal;
        text-align: center;
      }

      .onboarding-tabs {
        grid-template-columns: 1fr;
      }

      .ob-tab {
        border-right: none;
        border-bottom: 1px solid var(--border-hairline);
        padding: 14px 16px;
      }

      .ob-panel {
        padding: 18px 16px;
      }

      .ob-detail-pane {
        padding: 16px;
      }

      .ob-form-grid {
        grid-template-columns: 1fr;
      }

      .ob-form-actions {
        flex-direction: column;
        align-items: stretch;
      }

      .cta-box {
        padding: 22px;
      }

      .btn-webotit {
        width: 100%;
        white-space: normal;
        text-align: center;
      }
    }
  </style>
</head>
<body>
  <header class="topbar" id="topbar">
    <div class="container topbar-inner">
      <a href="#top" class="brand" aria-label="Accueil Excalibur MCP par Webotit.ai">
        <span class="brand-name">Excalibur MCP</span>
        <span class="brand-sub">par Webotit.ai</span>
      </a>

      <nav class="nav-links" aria-label="Navigation principale">
        <a href="#onboarding">Comment &ccedil;a marche</a>
        <a href="#usages">Exemples d&rsquo;usages</a>
        <a href="#webotit">Formations &amp; Projets IA</a>
      </nav>

      <div class="nav-actions">
        <a href="${safeGithubUrl}" target="_blank" rel="noopener noreferrer" class="nav-github">GitHub</a>
        <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer" class="btn-nav-cta">
          Prendre RDV Webotit
        </a>
      </div>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <canvas id="hero-canvas" aria-hidden="true"></canvas>
      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="container hero-content">
        <h1>Connectez Excalibur &agrave; votre IA en un copier-coller.</h1>
        <p class="hero-lead">
          Interrogez vos dossiers clients, contrats, quittances et sinistres depuis ChatGPT, Claude, Gemini ou Copilot. Gratuit, h&eacute;berg&eacute;, sans rien installer.
        </p>

        <div class="assistant-switch" role="tablist" aria-label="Choisir votre assistant IA">
          <button type="button" class="assistant-pill" role="tab" aria-selected="true" data-assistant="all" tabindex="0">
            Toutes les IA
          </button>
          <button type="button" class="assistant-pill" role="tab" aria-selected="false" data-assistant="chatgpt" tabindex="-1">
            ChatGPT
          </button>
          <button type="button" class="assistant-pill" role="tab" aria-selected="false" data-assistant="claude" tabindex="-1">
            Claude
          </button>
          <button type="button" class="assistant-pill" role="tab" aria-selected="false" data-assistant="gemini" tabindex="-1">
            Gemini
          </button>
          <button type="button" class="assistant-pill" role="tab" aria-selected="false" data-assistant="copilot" tabindex="-1">
            Copilot
          </button>
        </div>

        <div class="hero-cta-wrap">
          <button type="button" class="btn-hero-copy" id="hero-copy-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span id="hero-copy-label">Copier le prompt pour configurer Excalibur avec ChatGPT / Claude / Gemini / Copilot</span>
          </button>

          <div class="companion-row">
            <button type="button" class="companion-action" id="companion-copy-url" data-copy-text="${safeMcpUrl}" data-default-label="Copier l'URL du connecteur">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <span>Copier l&rsquo;URL du connecteur</span>
            </button>
            <a href="#onboarding" class="companion-action">
              <span>Assistant de connexion guid&eacute; &darr;</span>
            </a>
          </div>

          <p class="hero-subnote">${escapeHtml(modeNotice)}</p>
        </div>

        <details class="drawer">
          <summary>
            <span>Afficher le prompt et les liens directs du connecteur</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </summary>
          <div class="drawer-body">
            <pre class="drawer-prompt-preview" id="hero-prompt-preview">${escapeHtml(promptsByAssistant.all)}</pre>
            <div class="direct-links">
              <div class="direct-link-item">
                <div class="direct-link-head">
                  <span>URL Connecteur OAuth (D&eacute;mo ou Cabinet)</span>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpUrl}" data-default-label="Copier">Copier</button>
                </div>
                <code class="direct-link-url">${safeMcpUrl}</code>
              </div>
              <div class="direct-link-item">
                <div class="direct-link-head">
                  <span>URL D&eacute;mo directe (sans connexion)</span>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpDemoUrl}" data-default-label="Copier">Copier</button>
                </div>
                <code class="direct-link-url">${safeMcpDemoUrl}</code>
              </div>
            </div>
          </div>
        </details>
      </div>
    </section>

    <section class="section" id="onboarding">
      <div class="container">
        <div class="section-head">
          <h2>Connectez votre cabinet Excalibur en 3 minutes</h2>
          <p>
            V&eacute;rifiez vos acc&egrave;s en toute confidentialit&eacute;, choisissez votre assistant IA puis lancez votre premi&egrave;re synth&egrave;se client sans aucune ligne de code.
          </p>
        </div>

        <div class="onboarding-shell">
          <div class="onboarding-tabs" role="tablist" aria-label="&Eacute;tapes de connexion Excalibur">
            <button type="button" class="ob-tab" role="tab" id="ob-tab-1" aria-selected="true" aria-controls="ob-panel-1" data-ob-step="1" tabindex="0">
              <span class="ob-tab-num">1</span>
              <span class="ob-tab-label">1. Vos acc&egrave;s Excalibur</span>
            </button>
            <button type="button" class="ob-tab" role="tab" id="ob-tab-2" aria-selected="false" aria-controls="ob-panel-2" data-ob-step="2" tabindex="-1">
              <span class="ob-tab-num">2</span>
              <span class="ob-tab-label">2. Brancher votre IA</span>
            </button>
            <button type="button" class="ob-tab" role="tab" id="ob-tab-3" aria-selected="false" aria-controls="ob-panel-3" data-ob-step="3" tabindex="-1">
              <span class="ob-tab-num">3</span>
              <span class="ob-tab-label">3. Premier test</span>
            </button>
          </div>

          <!-- Step 1 -->
          <div class="ob-panel" role="tabpanel" id="ob-panel-1" aria-labelledby="ob-tab-1">
            <div class="ob-options-grid" role="group" aria-label="Choisissez votre point de d&eacute;part">
              <button type="button" class="ob-option-btn" data-step1-mode="demo" aria-pressed="true">
                <span class="ob-option-title">Tester en Mode D&eacute;mo (sans cl&eacute;)</span>
                <span class="ob-option-desc">Explorez un portefeuille fictif en 1 clic sans saisir d&rsquo;identifiants.</span>
              </button>
              <button type="button" class="ob-option-btn" data-step1-mode="live" aria-pressed="false">
                <span class="ob-option-title">Tester mes vrais acc&egrave;s Excalibur maintenant</span>
                <span class="ob-option-desc">V&eacute;rifiez votre URL, cl&eacute; API, IDCloud et entité en direct.</span>
              </button>
              <button type="button" class="ob-option-btn" data-step1-mode="missing" aria-pressed="false">
                <span class="ob-option-title">Je n&rsquo;ai pas encore mes acc&egrave;s</span>
                <span class="ob-option-desc">Chemin exact dans Excalibur V11 et email pr&ecirc;t pour Net-Consult.</span>
              </button>
            </div>

            <div class="ob-detail-pane" id="step1-pane-demo">
              <h3>Mode D&eacute;mo imm&eacute;diat avec donn&eacute;es fictives</h3>
              <p>
                Id&eacute;al pour d&eacute;couvrir les capacit&eacute;s d&rsquo;Excalibur MCP avec vos &eacute;quipes (assur&eacute;s fictifs, contrats, quittances impay&eacute;es, sinistres et GED) avant de brancher votre propre cabinet.
              </p>
              <div class="ob-form-actions">
                <button type="button" class="btn-cyan" id="btn-choose-demo">
                  Utiliser le Mode D&eacute;mo et passer &agrave; l&rsquo;&eacute;tape 2 &rarr;
                </button>
              </div>
            </div>

            <div class="ob-detail-pane" id="step1-pane-live" hidden>
              <h3>Test en direct de vos webservices Excalibur</h3>
              <p>
                Renseignez vos 4 param&egrave;tres pour contr&ocirc;ler imm&eacute;diatement que votre serveur Excalibur r&eacute;pond en lecture seule.
              </p>
              <form id="live-test-form" toolname="test_excalibur_connection" tooldescription="Test live Excalibur V11 webservices connectivity (zero-storage, HTTPS only, auto-detects API key header)">
                <div class="ob-form-grid">
                  <div class="field-group">
                    <label for="ex-base-url">URL Excalibur</label>
                    <input type="url" id="ex-base-url" name="baseUrl" class="field-input" placeholder="https://extranet.votre-cabinet.fr/excalibur/ws" toolparamdescription="Base HTTPS URL of the Excalibur V11 webservices" required>
                  </div>
                  <div class="field-group">
                    <label for="ex-api-key">Cl&eacute; API</label>
                    <input type="password" id="ex-api-key" name="apiKey" class="field-input" placeholder="Votre cl&eacute; Webservice Excalibur" autocomplete="off" toolparamdescription="Excalibur WEBSERVICE.EXCALIBUR.APIKEY secret" required>
                  </div>
                  <div class="field-group">
                    <label for="ex-id-cloud">IDCloud (5 caract&egrave;res)</label>
                    <input type="text" id="ex-id-cloud" name="idCloud" class="field-input" placeholder="Ex. EX001" maxlength="16" toolparamdescription="5-character Excalibur IDCloud license code" required>
                  </div>
                  <div class="field-group">
                    <label for="ex-entite">Entit&eacute;</label>
                    <input type="text" id="ex-entite" name="entite" class="field-input" placeholder="Ex. 001" maxlength="32" toolparamdescription="Excalibur entity or database name" required>
                  </div>
                </div>
                <div class="ob-form-actions">
                  <button type="submit" class="btn-cyan" id="btn-run-live-test">
                    V&eacute;rifier la connexion &agrave; mon Excalibur
                  </button>
                  <span class="zero-storage-note">Z&eacute;ro stockage : vos identifiants ne sont jamais enregistr&eacute;s</span>
                </div>
              </form>
              <div class="test-result" id="live-test-result" aria-live="polite" hidden></div>
            </div>

            <div class="ob-detail-pane" id="step1-pane-missing" hidden>
              <h3>O&ugrave; trouver vos 4 acc&egrave;s dans Excalibur V11 ?</h3>
              <p>
                Pr&eacute;requis : Excalibur V11 avec l&rsquo;Extranet Client actif. Si vous avez les droits administrateur, consultez le registre suivant dans Excalibur :
              </p>
              <div class="excalibur-path-box">
                <code>Configuration &rarr; Param&eacute;trage global &rarr; Global &rarr; Param&eacute;trage registre &rarr; WEBSERVICE.EXCALIBUR.APIKEY</code>
              </div>
              <div class="ob-form-actions">
                <button type="button" class="btn-cyan" id="btn-copy-netconsult" data-default-label="Copier l'email &agrave; envoyer &agrave; Net-Consult / mon informaticien">
                  Copier l&rsquo;email &agrave; envoyer &agrave; Net-Consult / mon informaticien
                </button>
                <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer" class="btn-ghost">
                  Besoin d&rsquo;un coup de main ? R&eacute;server 30 min avec Webotit
                </a>
              </div>
              <pre class="email-preview" id="netconsult-email-text">${escapeHtml(netConsultEmail)}</pre>
            </div>

            <div class="ob-nav-footer">
              <span class="zero-storage-note">&Eacute;tape 1 sur 3</span>
              <button type="button" class="btn-ghost" data-goto-step="2">
                Suivant : Brancher votre IA &rarr;
              </button>
            </div>
          </div>

          <!-- Step 2 -->
          <div class="ob-panel" role="tabpanel" id="ob-panel-2" aria-labelledby="ob-tab-2" hidden>
            <div class="ob-status-bar" id="ob-mode-banner">
              <span>Mode s&eacute;lectionn&eacute; : <strong id="ob-mode-label">Mode D&eacute;mo (sans cl&eacute;)</strong></span>
              <span id="ob-mode-hint">Utilisez l&rsquo;URL OAuth ou l&rsquo;URL D&eacute;mo directe ci-dessous.</span>
            </div>

            <div class="ai-cards-grid">
              <article class="ai-card">
                <h3>ChatGPT</h3>
                <p>
                  Dans ChatGPT, ouvrez <strong>Param&egrave;tres &rarr; Connecteurs &rarr; Cr&eacute;er</strong> (activez le Mode D&eacute;veloppeur si demand&eacute;), collez l&rsquo;URL puis s&eacute;lectionnez Mode D&eacute;mo ou vos cl&eacute;s Excalibur.
                </p>
                <div class="inline-code-bar">
                  <code id="step2-chatgpt-url">${safeMcpUrl}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpUrl}" data-default-label="Copier">Copier</button>
                </div>
                <div class="inline-code-bar">
                  <code>${safeMcpDemoUrl}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpDemoUrl}" data-default-label="Copier D&eacute;mo">Copier D&eacute;mo</button>
                </div>
              </article>

              <article class="ai-card">
                <h3>Claude (Web, Desktop &amp; Mobile) &mdash; Recommand&eacute;</h3>
                <p>
                  Dans <strong>Claude.ai</strong> ou <strong>Claude Desktop</strong>, ouvrez <strong>Param&egrave;tres &rarr; Connecteurs &rarr; Ajouter un connecteur personnalis&eacute;</strong> et collez l&rsquo;URL ci-dessous. Z&eacute;ro code sur votre ordinateur, aucun avertissement d&rsquo;acc&egrave;s syst&egrave;me et synchronisation automatique entre Web, Mac/Windows et Mobile.
                </p>
                <div class="inline-code-bar">
                  <code>${safeMcpUrl}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpUrl}" data-default-label="Copier">Copier</button>
                </div>
                <div class="inline-code-bar">
                  <code>${safeMcpDemoUrl}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpDemoUrl}" data-default-label="Copier D&eacute;mo">Copier D&eacute;mo</button>
                </div>
                <details class="local-dsi-details">
                  <summary>Option 100 % locale (DSI) : extension Claude Desktop (.mcpb) &darr;</summary>
                  <div class="local-dsi-body">
                    <p>
                      Un module local <code>.mcpb</code> s&rsquo;ex&eacute;cute sur votre poste : Claude Desktop affiche donc par d&eacute;faut son avertissement g&eacute;n&eacute;rique d&rsquo;acc&egrave;s ordinateur, m&ecirc;me si ce connecteur n&rsquo;acc&egrave;de &agrave; aucun fichier local. Pr&eacute;f&eacute;rez le connecteur distant ci-dessus sauf contrainte DSI.
                    </p>
                    <a href="${safeMcpbPath}" download rel="nofollow" class="local-dsi-link">
                      T&eacute;l&eacute;charger excalibur-mcp.mcpb (option locale)
                    </a>
                  </div>
                </details>
              </article>

              <article class="ai-card">
                <h3>Copilot</h3>
                <p>
                  Dans Microsoft Copilot Studio, ouvrez votre agent puis allez dans <strong>Outils &rarr; Ajouter un outil &rarr; MCP &rarr; Streamable HTTP</strong> et collez l&rsquo;URL ci-dessous.
                </p>
                <div class="inline-code-bar">
                  <code>${safeMcpUrl}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${safeMcpUrl}" data-default-label="Copier">Copier</button>
                </div>
              </article>

              <article class="ai-card">
                <h3>Gemini / Antigravity / Claude Code</h3>
                <p>
                  Pour un assistant local ou IDE, copiez la commande distante directe (sans cloner le d&eacute;p&ocirc;t) ou le prompt d&rsquo;installation complet.
                </p>
                <div class="inline-code-bar">
                  <code>${escapeHtml(claudeCodeCmd)}</code>
                  <button type="button" class="btn-mini-copy" data-copy-text="${escapeHtml(claudeCodeCmd)}" data-default-label="Copier">Copier</button>
                </div>
                <div>
                  <button type="button" class="btn-ghost" id="btn-copy-gemini-auto" data-default-label="Copier le prompt auto-installation">
                    Copier le prompt auto-installation
                  </button>
                </div>
              </article>
            </div>

            <div class="ob-nav-footer">
              <button type="button" class="btn-ghost" data-goto-step="1">
                &larr; Retour
              </button>
              <button type="button" class="btn-cyan" data-goto-step="3">
                Suivant : Lancer votre premier test &rarr;
              </button>
            </div>
          </div>

          <!-- Step 3 -->
          <div class="ob-panel" role="tabpanel" id="ob-panel-3" aria-labelledby="ob-tab-3" hidden>
            <div class="ob-detail-pane">
              <h3>Lancer votre premier test en 10 secondes</h3>
              <p>
                Une fois Excalibur connect&eacute; dans votre assistant IA, collez ce premier message pour v&eacute;rifier l&rsquo;acc&egrave;s aux assur&eacute;s, contrats, quittances, sinistres et GED.
              </p>
              <pre class="scenario-prompt-box" id="step3-test-prompt">${escapeHtml(step3TestPrompt)}</pre>
              <div class="ob-form-actions" style="margin-top: 18px;">
                <button type="button" class="btn-cyan" id="btn-copy-step3" data-default-label="Copier le prompt de premier test">
                  Copier le prompt de premier test
                </button>
              </div>
              <div class="step3-links">
                <a href="#usages">Explorer les 5 sc&eacute;narios m&eacute;tier &darr;</a>
                <a href="#webotit">Formations OPCO &amp; Projets IA Webotit &darr;</a>
                <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer">Planifier un point gratuit de 30 min &rarr;</a>
              </div>
            </div>

            <div class="ob-nav-footer">
              <button type="button" class="btn-ghost" data-goto-step="2">
                &larr; Retour &agrave; l&rsquo;&eacute;tape 2
              </button>
              <span class="zero-storage-note">&Eacute;tape 3 sur 3</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="usages">
      <div class="container">
        <div class="section-head">
          <h2>Exemples concrets pour votre cabinet</h2>
          <p>
            S&eacute;lectionnez un cas d&rsquo;usage ci-dessous puis copiez la demande pr&ecirc;te &agrave; l&rsquo;emploi dans votre assistant IA.
          </p>
        </div>

        <div class="workbench">
          <div class="scenario-list" role="tablist" aria-label="Sc&eacute;narios m&eacute;tier courtage">
            ${scenarioTabsHtml}
          </div>

          <div class="scenario-stage" role="tabpanel" id="scen-panel">
            <div>
              <h3 id="scen-title">${escapeHtml(scenarios[0].title)}</h3>
              <p class="scenario-stage-desc" id="scen-desc">${escapeHtml(scenarios[0].summary)}</p>
              <pre class="scenario-prompt-box" id="scen-prompt">${escapeHtml(scenarios[0].prompt)}</pre>
            </div>
            <button type="button" class="btn-stage-copy" id="scen-copy-btn" data-default-label="Copier ce prompt">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <span>Copier ce prompt</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="securite">
      <div class="container">
        <div class="section-head">
          <h2>Con&ccedil;u pour la confidentialit&eacute; d&rsquo;un cabinet de courtage</h2>
          <p>
            Vos donn&eacute;es clients et vos acc&egrave;s Excalibur restent strictement sous votre contr&ocirc;le, en conformit&eacute; avec les exigences RGPD et ACPR.
          </p>
        </div>

        <div class="trust-grid">
          <div class="trust-col">
            <h3>Z&eacute;ro stockage de vos identifiants</h3>
            <p>
              Vos cl&eacute;s Excalibur sont chiffr&eacute;es en AES-256-GCM uniquement dans votre jeton de session OAuth. Aucune base de donn&eacute;es ne conserve vos acc&egrave;s ni vos dossiers.
            </p>
          </div>
          <div class="trust-col">
            <h3>Mode lecture seule par d&eacute;faut</h3>
            <p>
              L&rsquo;assistant consulte vos fiches assur&eacute;s, contrats, quittances, sinistres et GED sans pouvoir modifier ni supprimer aucune information dans Excalibur.
            </p>
          </div>
          <div class="trust-col">
            <h3>100&nbsp;% Open Source sur GitHub</h3>
            <p>
              Le code complet est publi&eacute; sous licence MIT. Votre prestataire informatique peut l&rsquo;auditer librement ou l&rsquo;h&eacute;berger en interne sur votre propre infrastructure.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="webotit-section" id="webotit">
      <div class="container">
        <div class="section-head">
          <h2>Passez &agrave; l&rsquo;&eacute;chelle dans votre cabinet avec Webotit</h2>
          <p>
            Ce connecteur ouvert est une premi&egrave;re brique. Webotit accompagne les dirigeants et &eacute;quipes de courtage pour d&eacute;ployer des usages IA fiables et rentables.
          </p>
        </div>

        <div class="offers-split">
          <article class="offer-block">
            <span class="offer-kicker">Finan&ccedil;ables OPCO</span>
            <h3>Formations IA pratiques pour courtiers</h3>
            <p>
              1 &agrave; 2 jours construits sur vos vrais dossiers pour que chaque gestionnaire gagne du temps d&egrave;s le lendemain.
            </p>
            <ul class="offer-points">
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Analyse et comparaison rapide de garanties, exclusions et intercalaires</span>
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Gestion des sinistres, relances pi&egrave;ces et pr&eacute;paration de rendez-vous</span>
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>R&egrave;gles de confidentialit&eacute; RGPD et gouvernance ACPR</span>
              </li>
            </ul>
          </article>

          <article class="offer-block">
            <span class="offer-kicker offer-kicker-cyan">Projets sur mesure</span>
            <h3>Audit &amp; Agents IA connect&eacute;s &agrave; Excalibur</h3>
            <p>
              Nous concevons des agents autonomes supervis&eacute;s pour automatiser les t&acirc;ches r&eacute;p&eacute;titives de back-office sans changer votre outil de gestion.
            </p>
            <ul class="offer-points">
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Comparateur IA de contrats sant&eacute;, pr&eacute;voyance, RC Pro, MRH et flottes</span>
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>D&eacute;livrance d&rsquo;attestations, contr&ocirc;le de pi&egrave;ces sinistres et classement GED</span>
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Int&eacute;gration fluide entre Excalibur, Outlook / Gmail et vos assistants IA</span>
              </li>
            </ul>
          </article>
        </div>

        <div class="cta-box">
          <div class="cta-box-copy">
            <h3>Faisons le point en 30 minutes sur votre cabinet</h3>
            <p>
              Identifions ensemble vos gains de productivit&eacute; prioritaires autour d&rsquo;Excalibur et l&rsquo;enveloppe OPCO mobilisable pour vos &eacute;quipes.
            </p>
          </div>
          <a href="${calendlyUrl}" target="_blank" rel="noopener noreferrer" class="btn-webotit">
            R&eacute;server un diagnostic gratuit
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <span>
        Projet Open Source ind&eacute;pendant cr&eacute;&eacute; par <a href="${webotitUrl}" target="_blank" rel="noopener noreferrer">Webotit.ai</a> &agrave; partir des webservices standards Excalibur (Net-Consult International).
      </span>
      <div class="footer-links">
        <a href="${escapeHtml(baseUrl)}/docs">Documentation API</a>
        <a href="${escapeHtml(baseUrl)}/about">&Agrave; propos</a>
        <a href="${escapeHtml(baseUrl)}/contact">Contact</a>
        <a href="${escapeHtml(baseUrl)}/privacy">Confidentialit&eacute; &amp; RGPD</a>
        <a href="${escapeHtml(baseUrl)}/llms.txt">llms.txt</a>
        <a href="${safeGithubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${webotitUrl}" target="_blank" rel="noopener noreferrer">www.webotit.ai</a>
        <a href="mailto:${contactEmail}">${contactEmail}</a>
      </div>
    </div>
  </footer>

  <script>
    (function () {
      var ASSISTANT_PROMPTS = ${serializedAssistantPrompts};
      var SCENARIOS = ${serializedScenarios};
      var URLS = ${serializedUrls};

      var LABELS = {
        all: 'Copier le prompt pour configurer Excalibur avec ChatGPT / Claude / Gemini / Copilot',
        chatgpt: 'Copier le prompt pour configurer Excalibur avec ChatGPT',
        claude: 'Copier le prompt pour configurer Excalibur avec Claude',
        gemini: 'Copier le prompt pour configurer Excalibur avec Gemini',
        copilot: 'Copier le prompt pour configurer Excalibur avec Copilot'
      };

      var activeAssistant = 'all';
      var topbar = document.getElementById('topbar');
      var assistantTabs = Array.prototype.slice.call(document.querySelectorAll('.assistant-pill'));
      var heroCopyBtn = document.getElementById('hero-copy-btn');
      var heroCopyLabel = document.getElementById('hero-copy-label');
      var heroPromptPreview = document.getElementById('hero-prompt-preview');

      window.addEventListener('scroll', function () {
        if (!topbar) return;
        if (window.scrollY > 24) {
          topbar.classList.add('scrolled');
        } else {
          topbar.classList.remove('scrolled');
        }
      }, { passive: true });

      function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
          return navigator.clipboard.writeText(text).catch(function () {
            fallbackCopy(text);
          });
        }
        fallbackCopy(text);
        return Promise.resolve();
      }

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

      function flashButton(btn, labelEl, copiedText, defaultText) {
        if (labelEl) labelEl.textContent = copiedText;
        btn.classList.add('is-copied');
        if (btn._timer) clearTimeout(btn._timer);
        btn._timer = setTimeout(function () {
          if (labelEl) labelEl.textContent = defaultText();
          btn.classList.remove('is-copied');
        }, 2300);
      }

      function selectAssistant(key) {
        if (!ASSISTANT_PROMPTS[key]) return;
        activeAssistant = key;
        assistantTabs.forEach(function (tab) {
          var selected = tab.getAttribute('data-assistant') === key;
          tab.setAttribute('aria-selected', selected ? 'true' : 'false');
          tab.setAttribute('tabindex', selected ? '0' : '-1');
        });
        if (heroCopyLabel && !heroCopyBtn.classList.contains('is-copied')) {
          heroCopyLabel.textContent = LABELS[key];
        }
        if (heroPromptPreview) {
          heroPromptPreview.textContent = ASSISTANT_PROMPTS[key];
        }
        if (window.__excaliburPulse) {
          window.__excaliburPulse(0.7);
        }
      }

      assistantTabs.forEach(function (tab, idx) {
        tab.addEventListener('click', function () {
          selectAssistant(tab.getAttribute('data-assistant'));
        });
        tab.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowRight') {
            ev.preventDefault();
            var next = assistantTabs[(idx + 1) % assistantTabs.length];
            selectAssistant(next.getAttribute('data-assistant'));
            next.focus();
          } else if (ev.key === 'ArrowLeft') {
            ev.preventDefault();
            var prev = assistantTabs[(idx - 1 + assistantTabs.length) % assistantTabs.length];
            selectAssistant(prev.getAttribute('data-assistant'));
            prev.focus();
          }
        });
      });

      if (heroCopyBtn) {
        heroCopyBtn.addEventListener('click', function () {
          var text = ASSISTANT_PROMPTS[activeAssistant] || ASSISTANT_PROMPTS.all;
          copyToClipboard(text).then(function () {
            flashButton(
              heroCopyBtn,
              heroCopyLabel,
              'Prompt copi\u00e9 ! Collez-le dans votre IA \u2713',
              function () { return LABELS[activeAssistant]; }
            );
            if (window.__excaliburPulse) {
              window.__excaliburPulse(1.4);
            }
          });
        });
      }

      var miniButtons = Array.prototype.slice.call(document.querySelectorAll('[data-copy-text]'));
      miniButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var txt = btn.getAttribute('data-copy-text') || '';
          var def = btn.getAttribute('data-default-label') || 'Copier';
          var span = btn.querySelector('span');
          var targetLabel = span || btn;
          copyToClipboard(txt).then(function () {
            flashButton(btn, targetLabel, 'Copi\u00e9 \u2713', function () { return def; });
          });
        });
      });

      // Interactive 3-Step Onboarding Assistant
      var obTabs = Array.prototype.slice.call(document.querySelectorAll('.ob-tab'));
      var obPanels = Array.prototype.slice.call(document.querySelectorAll('.ob-panel'));
      var obModeBanner = document.getElementById('ob-mode-banner');
      var obModeLabel = document.getElementById('ob-mode-label');
      var obModeHint = document.getElementById('ob-mode-hint');

      function selectOnboardingStep(stepStr) {
        var step = String(stepStr);
        obTabs.forEach(function (t) {
          var sel = t.getAttribute('data-ob-step') === step;
          t.setAttribute('aria-selected', sel ? 'true' : 'false');
          t.setAttribute('tabindex', sel ? '0' : '-1');
        });
        obPanels.forEach(function (p) {
          p.hidden = p.id !== 'ob-panel-' + step;
        });
      }

      obTabs.forEach(function (t, idx) {
        t.addEventListener('click', function () {
          selectOnboardingStep(t.getAttribute('data-ob-step'));
        });
        t.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowRight') {
            ev.preventDefault();
            var next = obTabs[(idx + 1) % obTabs.length];
            selectOnboardingStep(next.getAttribute('data-ob-step'));
            next.focus();
          } else if (ev.key === 'ArrowLeft') {
            ev.preventDefault();
            var prev = obTabs[(idx - 1 + obTabs.length) % obTabs.length];
            selectOnboardingStep(prev.getAttribute('data-ob-step'));
            prev.focus();
          }
        });
      });

      Array.prototype.slice.call(document.querySelectorAll('[data-goto-step]')).forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectOnboardingStep(btn.getAttribute('data-goto-step'));
        });
      });

      // Step 1 Mode Switching
      var step1Btns = Array.prototype.slice.call(document.querySelectorAll('[data-step1-mode]'));
      var step1Panes = {
        demo: document.getElementById('step1-pane-demo'),
        live: document.getElementById('step1-pane-live'),
        missing: document.getElementById('step1-pane-missing')
      };

      function selectStep1Mode(mode) {
        step1Btns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-step1-mode') === mode ? 'true' : 'false');
        });
        Object.keys(step1Panes).forEach(function (k) {
          if (step1Panes[k]) step1Panes[k].hidden = k !== mode;
        });
      }

      step1Btns.forEach(function (b) {
        b.addEventListener('click', function () {
          selectStep1Mode(b.getAttribute('data-step1-mode'));
        });
      });

      function updateOnboardingMode(isLive, infoText) {
        if (!obModeBanner || !obModeLabel || !obModeHint) return;
        if (isLive) {
          obModeBanner.classList.add('is-live');
          obModeLabel.textContent = 'Cabinet Excalibur v\u00e9rifi\u00e9 \u2713';
          obModeHint.textContent = infoText || ('Branchez votre IA avec ' + URLS.mcpUrl + ' ou t\u00e9l\u00e9chargez le module Claude Desktop.');
        } else {
          obModeBanner.classList.remove('is-live');
          obModeLabel.textContent = 'Mode D\u00e9mo (sans cl\u00e9)';
          obModeHint.textContent = 'Utilisez ' + URLS.mcpUrl + ' (OAuth D\u00e9mo) ou ' + URLS.mcpDemoUrl + ' (test direct).';
        }
      }

      var btnChooseDemo = document.getElementById('btn-choose-demo');
      if (btnChooseDemo) {
        btnChooseDemo.addEventListener('click', function () {
          updateOnboardingMode(false);
          selectOnboardingStep('2');
        });
      }

      // Live Connection Tester (POST /api/test-connection)
      var liveForm = document.getElementById('live-test-form');
      var liveResult = document.getElementById('live-test-result');
      var btnRunLive = document.getElementById('btn-run-live-test');

      function renderLiveResult(ok, title, body, meta, showContinue) {
        if (!liveResult) return;
        liveResult.hidden = false;
        liveResult.className = 'test-result ' + (ok ? 'is-ok' : 'is-error');
        liveResult.innerHTML = '';

        var titleEl = document.createElement('div');
        titleEl.className = 'test-result-title';
        titleEl.textContent = title;
        liveResult.appendChild(titleEl);

        if (body) {
          var bodyEl = document.createElement('div');
          bodyEl.textContent = body;
          liveResult.appendChild(bodyEl);
        }

        if (meta) {
          var metaEl = document.createElement('div');
          metaEl.className = 'test-result-meta';
          metaEl.textContent = meta;
          liveResult.appendChild(metaEl);
        }

        if (ok && showContinue) {
          var actWrap = document.createElement('div');
          actWrap.style.marginTop = '14px';
          var nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.className = 'btn-cyan';
          nextBtn.textContent = 'Continuer vers l\u2019\u00e9tape 2 \u2192';
          nextBtn.addEventListener('click', function () {
            selectOnboardingStep('2');
          });
          actWrap.appendChild(nextBtn);
          liveResult.appendChild(actWrap);
        }
      }

      if (liveForm) {
        liveForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var baseUrlInput = document.getElementById('ex-base-url');
          var apiKeyInput = document.getElementById('ex-api-key');
          var idCloudInput = document.getElementById('ex-id-cloud');
          var entiteInput = document.getElementById('ex-entite');

          var payload = {
            baseUrl: baseUrlInput ? baseUrlInput.value.trim() : '',
            apiKey: apiKeyInput ? apiKeyInput.value.trim() : '',
            idCloud: idCloudInput ? idCloudInput.value.trim() : '',
            entite: entiteInput ? entiteInput.value.trim() : ''
          };

          if (btnRunLive) {
            btnRunLive.disabled = true;
            btnRunLive.textContent = 'V\u00e9rification en cours...';
          }

          fetch('/api/test-connection', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (data) {
                return { status: res.status, data: data };
              });
            })
            .then(function (out) {
              var d = out.data || {};
              if (out.status >= 200 && out.status < 300 && d.ok) {
                var wsCount = typeof d.webservicesCount === 'number' ? d.webservicesCount : 0;
                var hdr = d.detectedHeader || 'X-API-Key';
                var pfx = d.detectedPrefix ? ' (' + d.detectedPrefix.trim() + ')' : '';
                var urlInfo = d.detectedBaseUrl ? 'URL d\u00e9tect\u00e9e : ' + d.detectedBaseUrl : '';
                var latInfo = typeof d.latencyMs === 'number' ? ' | Latence : ' + d.latencyMs + ' ms' : '';
                var entInfo = d.entiteValid === false ? ' | Attention : v\u00e9rifiez le code Entit\u00e9.' : ' | Entit\u00e9 valid\u00e9e';
                renderLiveResult(
                  true,
                  '\u2705 Connexion Excalibur valid\u00e9e : ' + wsCount + ' webservices d\u00e9tect\u00e9s',
                  'Header auto-d\u00e9tect\u00e9 : ' + hdr + pfx + entInfo,
                  urlInfo + latInfo,
                  true
                );
                updateOnboardingMode(
                  true,
                  wsCount + ' webservices pr\u00eats (' + hdr + pfx + '). Vous pouvez brancher votre IA ci-dessous.'
                );
              } else {
                renderLiveResult(
                  false,
                  d.title || 'Connexion impossible avec ces param\u00e8tres',
                  d.message || 'V\u00e9rifiez votre URL, votre cl\u00e9 API, votre IDCloud et votre code Entit\u00e9.',
                  d.suggestion || '',
                  false
                );
              }
            })
            .catch(function () {
              renderLiveResult(
                false,
                'Erreur r\u00e9seau lors du test',
                'Impossible de joindre le service de v\u00e9rification. R\u00e9essayez dans quelques secondes.',
                '',
                false
              );
            })
            .finally(function () {
              if (btnRunLive) {
                btnRunLive.disabled = false;
                btnRunLive.textContent = 'V\u00e9rifier la connexion \u00e0 mon Excalibur';
              }
            });
        });
      }

      // Copy Net-Consult Email
      var btnCopyNetConsult = document.getElementById('btn-copy-netconsult');
      var netConsultEmailEl = document.getElementById('netconsult-email-text');
      if (btnCopyNetConsult && netConsultEmailEl) {
        btnCopyNetConsult.addEventListener('click', function () {
          var def = btnCopyNetConsult.getAttribute('data-default-label') || 'Copier l\u2019email';
          copyToClipboard(netConsultEmailEl.textContent || '').then(function () {
            flashButton(btnCopyNetConsult, btnCopyNetConsult, 'Email copi\u00e9 \u2713', function () { return def; });
          });
        });
      }

      // Copy Step 2 Gemini/Antigravity Auto-Install Prompt
      var btnCopyGeminiAuto = document.getElementById('btn-copy-gemini-auto');
      if (btnCopyGeminiAuto) {
        btnCopyGeminiAuto.addEventListener('click', function () {
          var def = btnCopyGeminiAuto.getAttribute('data-default-label') || 'Copier le prompt auto-installation';
          copyToClipboard(ASSISTANT_PROMPTS.gemini).then(function () {
            flashButton(btnCopyGeminiAuto, btnCopyGeminiAuto, 'Prompt copi\u00e9 \u2713', function () { return def; });
          });
        });
      }

      // Copy Step 3 First Test Prompt
      var btnCopyStep3 = document.getElementById('btn-copy-step3');
      var step3PromptEl = document.getElementById('step3-test-prompt');
      if (btnCopyStep3 && step3PromptEl) {
        btnCopyStep3.addEventListener('click', function () {
          var def = btnCopyStep3.getAttribute('data-default-label') || 'Copier le prompt de premier test';
          copyToClipboard(step3PromptEl.textContent || '').then(function () {
            flashButton(btnCopyStep3, btnCopyStep3, 'Prompt copi\u00e9 \u2713', function () { return def; });
          });
        });
      }

      // Scenario Workbench
      var scenTabs = Array.prototype.slice.call(document.querySelectorAll('.scenario-tab'));
      var scenTitle = document.getElementById('scen-title');
      var scenDesc = document.getElementById('scen-desc');
      var scenPrompt = document.getElementById('scen-prompt');
      var scenCopyBtn = document.getElementById('scen-copy-btn');

      function selectScenario(id) {
        var found = SCENARIOS.find(function (s) { return s.id === id; });
        if (!found) return;
        scenTabs.forEach(function (t) {
          var sel = t.getAttribute('data-scenario-id') === id;
          t.setAttribute('aria-selected', sel ? 'true' : 'false');
          t.setAttribute('tabindex', sel ? '0' : '-1');
        });
        if (scenTitle) scenTitle.textContent = found.title;
        if (scenDesc) scenDesc.textContent = found.summary;
        if (scenPrompt) scenPrompt.textContent = found.prompt;
      }

      scenTabs.forEach(function (t) {
        t.addEventListener('click', function () {
          selectScenario(t.getAttribute('data-scenario-id'));
        });
      });

      if (scenCopyBtn && scenPrompt) {
        scenCopyBtn.addEventListener('click', function () {
          var span = scenCopyBtn.querySelector('span');
          var def = scenCopyBtn.getAttribute('data-default-label') || 'Copier ce prompt';
          copyToClipboard(scenPrompt.textContent || '').then(function () {
            flashButton(scenCopyBtn, span, 'Prompt copi\u00e9 \u2713', function () { return def; });
          });
        });
      }

      // WebMCP registration (Chrome / browser AI agents)
      var webMcpContext = document.modelContext || navigator.modelContext;
      if (webMcpContext && typeof webMcpContext.registerTool === 'function') {
        var webMcpAbort = typeof AbortController === 'function' ? new AbortController() : null;
        var webMcpOpts = webMcpAbort ? { signal: webMcpAbort.signal } : undefined;
        if (webMcpAbort) {
          window.addEventListener('pagehide', function () {
            webMcpAbort.abort();
          });
        }

        try {
          Promise.resolve(
            webMcpContext.registerTool(
              {
                name: 'select_ai_assistant',
                description: 'Select target AI assistant (all, chatgpt, claude, gemini, copilot) and return ready-to-paste setup prompt and MCP connector URLs.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    assistant: {
                      type: 'string',
                      enum: ['all', 'chatgpt', 'claude', 'gemini', 'copilot'],
                      description: 'Target AI assistant identifier'
                    }
                  },
                  required: ['assistant']
                },
                execute: function (args) {
                  var key = args && args.assistant ? String(args.assistant) : 'all';
                  if (!ASSISTANT_PROMPTS[key]) key = 'all';
                  selectAssistant(key);
                  return Promise.resolve({
                    assistant: key,
                    prompt: ASSISTANT_PROMPTS[key],
                    mcpUrl: URLS.mcpUrl,
                    mcpDemoUrl: URLS.mcpDemoUrl
                  });
                }
              },
              webMcpOpts
            )
          ).catch(function () {});

          Promise.resolve(
            webMcpContext.registerTool(
              {
                name: 'get_brokerage_scenario_prompt',
                description: 'Select an insurance brokerage workflow scenario (rdv, echeance, impayes, sinistre, diagnostic) and return its prompt.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    scenarioId: {
                      type: 'string',
                      enum: ['rdv', 'echeance', 'impayes', 'sinistre', 'diagnostic'],
                      description: 'Scenario identifier'
                    }
                  },
                  required: ['scenarioId']
                },
                execute: function (args) {
                  var sid = args && args.scenarioId ? String(args.scenarioId) : 'echeance';
                  selectScenario(sid);
                  var item = SCENARIOS.find(function (s) { return s.id === sid; }) || SCENARIOS[0];
                  return Promise.resolve(item);
                }
              },
              webMcpOpts
            )
          ).catch(function () {});

          Promise.resolve(
            webMcpContext.registerTool(
              {
                name: 'test_excalibur_connection',
                description: 'Test live connectivity against an Excalibur V11 webservices instance (zero-storage, HTTPS required, auto-detects API key header).',
                inputSchema: {
                  type: 'object',
                  properties: {
                    baseUrl: { type: 'string', description: 'Excalibur base HTTPS URL' },
                    apiKey: { type: 'string', description: 'Excalibur API key' },
                    idCloud: { type: 'string', description: '5-character IDCloud license' },
                    entite: { type: 'string', description: 'Excalibur entity/database code' }
                  },
                  required: ['baseUrl', 'apiKey', 'idCloud', 'entite']
                },
                execute: function (args) {
                  return fetch('/api/test-connection', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(args || {})
                  }).then(function (r) {
                    return r.json();
                  });
                }
              },
              webMcpOpts
            )
          ).catch(function () {});
        } catch (_err) {
          // Ignore browser WebMCP registration failures
        }
      }
    })();
  </script>

  <script type="module">
    const canvas = document.getElementById('hero-canvas');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pulseEnergy = 0;
    window.__excaliburPulse = (strength = 1) => {
      pulseEnergy = Math.min(2.0, pulseEnergy + strength);
    };

    function start2DFallback() {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let width = 0;
      let height = 0;
      let mx = 0;
      let my = 0;
      let tx = 0;
      let ty = 0;
      let angle = 0;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth || window.innerWidth;
        height = canvas.clientHeight || window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', (e) => {
        tx = (e.clientX / (width || 1) - 0.5) * 24;
        ty = (e.clientY / (height || 1) - 0.5) * 18;
      }, { passive: true });

      const nodes = Array.from({ length: 42 }, (_, i) => ({
        radius: 130 + (i % 3) * 75,
        speed: (0.002 + (i % 5) * 0.0007) * (i % 2 === 0 ? 1 : -1),
        phase: (i / 42) * Math.PI * 2,
        tilt: (i % 3) * 0.52 - 0.52,
        size: (i % 3) === 0 ? 2.4 : 1.5,
      }));

      const drawFrame = () => {
        mx += (tx - mx) * 0.05;
        my += (ty - my) * 0.05;
        pulseEnergy *= 0.94;
        angle += reducedMotion ? 0 : 0.004 + pulseEnergy * 0.01;

        ctx.clearRect(0, 0, width, height);
        const cx = width * 0.5 + mx;
        const cy = height * 0.5 + my;

        const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340);
        glow.addColorStop(0, 'rgba(56, 189, 248, ' + (0.18 + pulseEnergy * 0.14) + ')');
        glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.04)');
        glow.addColorStop(1, 'rgba(5, 7, 12, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        [135, 210, 285].forEach((r, idx) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle * (idx % 2 === 0 ? 0.4 : -0.3) + idx * 0.7);
          ctx.scale(1, 0.42 + idx * 0.12);
          ctx.beginPath();
          ctx.arc(0, 0, r + pulseEnergy * 8, 0, Math.PI * 2);
          ctx.strokeStyle = idx === 1 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.26)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        });

        nodes.forEach((n) => {
          const a = n.phase + angle * (n.speed * 220);
          const x = cx + Math.cos(a) * n.radius;
          const y = cy + Math.sin(a) * n.radius * 0.48 + Math.sin(a + n.tilt) * 28;
          ctx.beginPath();
          ctx.arc(x, y, n.size, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.fill();
        });

        if (!reducedMotion) {
          requestAnimationFrame(drawFrame);
        }
      };

      drawFrame();
    }

    async function initThree() {
      if (!canvas) return;
      try {
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');

        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        camera.position.set(0, 0.2, 8.2);

        const resize = () => {
          const w = canvas.clientWidth || window.innerWidth;
          const h = canvas.clientHeight || window.innerHeight;
          renderer.setSize(w, h, false);
          camera.aspect = w / (h || 1);
          camera.updateProjectionMatrix();
        };
        resize();
        window.addEventListener('resize', resize);

        const root = new THREE.Group();
        scene.add(root);

        const ambient = new THREE.AmbientLight(0x94a3b8, 0.7);
        const keyLight = new THREE.PointLight(0x38bdf8, 28, 30);
        keyLight.position.set(4, 3, 5);
        const warmLight = new THREE.PointLight(0xf59e0b, 12, 24);
        warmLight.position.set(-4, -3, 3);
        scene.add(ambient, keyLight, warmLight);

        const coreGeo = new THREE.IcosahedronGeometry(1.55, 1);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x0b172a,
          emissive: 0x0c4a6e,
          emissiveIntensity: 0.7,
          roughness: 0.25,
          metalness: 0.85,
          flatShading: true,
          transparent: true,
          opacity: 0.78,
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        root.add(coreMesh);

        const wireGeo = new THREE.IcosahedronGeometry(1.86, 2);
        const wireMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          wireframe: true,
          transparent: true,
          opacity: 0.34,
        });
        const wireMesh = new THREE.Mesh(wireGeo, wireMat);
        root.add(wireMesh);

        const ringSpecs = [
          { radius: 2.75, color: 0x38bdf8, opacity: 0.62, rx: 1.15, ry: 0.35, speed: 0.32 },
          { radius: 3.35, color: 0x22d3ee, opacity: 0.48, rx: -0.9, ry: 0.65, speed: -0.24 },
          { radius: 3.95, color: 0xf59e0b, opacity: 0.40, rx: 0.45, ry: -0.95, speed: 0.18 },
        ];

        const rings = ringSpecs.map((spec) => {
          const group = new THREE.Group();
          group.rotation.set(spec.rx, spec.ry, 0);

          const torus = new THREE.Mesh(
            new THREE.TorusGeometry(spec.radius, 0.014, 12, 120),
            new THREE.MeshBasicMaterial({
              color: spec.color,
              transparent: true,
              opacity: spec.opacity,
            })
          );
          group.add(torus);

          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 16, 16),
            new THREE.MeshBasicMaterial({ color: spec.color })
          );
          orb.position.set(spec.radius, 0, 0);
          group.add(orb);

          root.add(group);
          return { group, orb, radius: spec.radius, speed: spec.speed };
        });

        const count = 260;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const r = 2.4 + Math.random() * 4.4;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.65;
          positions[i * 3 + 2] = r * Math.cos(phi);
        }
        const particleGeo = new THREE.BufferGeometry();
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particleMat = new THREE.PointsMaterial({
          color: 0x7dd3fc,
          size: 0.045,
          transparent: true,
          opacity: 0.68,
        });
        const particles = new THREE.Points(particleGeo, particleMat);
        root.add(particles);

        let targetX = 0;
        let targetY = 0;
        window.addEventListener('pointermove', (e) => {
          const nx = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
          const ny = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
          targetX = nx * 0.35;
          targetY = ny * 0.22;
        }, { passive: true });

        let elapsed = 0;
        let lastTime = performance.now();

        const renderLoop = (now) => {
          const dt = Math.min(0.05, (now - lastTime) / 1000);
          lastTime = now;
          pulseEnergy *= 0.93;

          if (!reducedMotion) {
            elapsed += dt * (1 + pulseEnergy * 2.2);
          }

          root.rotation.y += (targetX - root.rotation.y) * 0.04;
          root.rotation.x += (targetY - root.rotation.x) * 0.04;

          coreMesh.rotation.y = elapsed * 0.28;
          coreMesh.rotation.x = elapsed * 0.14;
          wireMesh.rotation.y = -elapsed * 0.18;
          wireMat.opacity = 0.32 + pulseEnergy * 0.28;
          coreMat.emissiveIntensity = 0.7 + pulseEnergy * 1.1;

          const scaleBoost = 1 + pulseEnergy * 0.06;
          coreMesh.scale.setScalar(scaleBoost);
          wireMesh.scale.setScalar(scaleBoost);

          rings.forEach((r, idx) => {
            const a = elapsed * r.speed + idx * 1.4;
            r.orb.position.set(Math.cos(a) * r.radius, Math.sin(a) * r.radius, 0);
            r.group.rotation.z = elapsed * (r.speed * 0.25);
          });

          particles.rotation.y = elapsed * 0.05;

          renderer.render(scene, camera);
          if (!reducedMotion) {
            requestAnimationFrame(renderLoop);
          }
        };

        renderLoop(performance.now());
      } catch (_err) {
        start2DFallback();
      }
    }

    initThree();
  </script>
</body>
</html>
`;
}
