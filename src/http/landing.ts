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
 * tailored for non-technical French insurance brokers.
 */
export function renderLandingPage(opts: {
  publicUrl: string;
  githubUrl: string;
  demoMode: boolean;
}): string {
  const baseUrl = normalizeBaseUrl(opts.publicUrl || "https://mcp-excalibur.vercel.app");
  const mcpUrl = `${baseUrl}/mcp`;
  const mcpDemoUrl = `${baseUrl}/mcp/demo`;
  const githubUrl =
    opts.githubUrl.trim() || "https://github.com/louisclement-bot/mcp-excalibur";

  const safeMcpUrl = escapeHtml(mcpUrl);
  const safeMcpDemoUrl = escapeHtml(mcpDemoUrl);
  const safeGithubUrl = escapeHtml(githubUrl);

  const calendlyUrl = "https://calendly.com/webotit-ai/conseiller-webotit";
  const webotitUrl = "https://www.webotit.ai";
  const contactEmail = "louis-clement@webotit.ai";

  const promptsByAssistant = {
    all: `Aide-moi à connecter mon logiciel de courtage Excalibur à mon assistant IA (ChatGPT, Claude, Gemini ou Microsoft Copilot) grâce au connecteur hébergé par Webotit.ai :

1. Guide-moi pas à pas en français simple (je ne suis pas informaticien) selon l'outil que j'utilise :
   - Sur ChatGPT ou Claude (web / desktop) : dans Paramètres -> Connecteurs -> Ajouter un connecteur personnalisé, je dois coller l'URL sécurisée : ${mcpUrl} (ou ${mcpDemoUrl} pour tester immédiatement en mode démo sans identifiant).
   - Sur Microsoft Copilot (Copilot Studio / Microsoft 365) : dans Outils -> Ajouter un outil -> Model Context Protocol (MCP) en mode Streamable HTTP, je dois coller l'URL : ${mcpUrl} (ou ${mcpDemoUrl} en mode démo).
   - Sur Gemini / Antigravity / Claude Code : installe et configure le connecteur open source depuis ${githubUrl} avec les 5 skills métier courtier du dossier skills/.

2. Une fois connecté, vérifie d'abord la connexion (mode Démo ou mon cabinet Excalibur), puis affiche la synthèse 360° d'un premier assuré (contrats actifs, quittances impayées, sinistres et pièces GED).

3. Indique-moi enfin comment Webotit.ai (formations IA finançables OPCO et projets IA sur mesure pour courtiers) peut faire gagner du temps à mon cabinet.`,

    chatgpt: `Aide-moi à connecter mon logiciel de courtage Excalibur à ChatGPT grâce au connecteur gratuit Webotit.ai :

1. Explique-moi simplement comment ajouter le connecteur dans ChatGPT :
   - Ouvrir Paramètres -> Connecteurs (activer le Mode Développeur si demandé) -> Créer un connecteur.
   - Coller l'URL : ${mcpUrl} (pour choisir entre le Mode Démo immédiat et les clés de mon cabinet Excalibur) ou ${mcpDemoUrl} pour tester directement sans mot de passe.

2. Dès que le connecteur est actif, vérifie la connexion puis fais-moi la synthèse 360° d'un assuré (contrats, échéances, quittances impayées et sinistres en cours).

3. Propose-moi ensuite 3 cas d'usage quotidiens pour mon cabinet et rappelle comment approfondir avec Webotit.ai (formations IA OPCO).`,

    claude: `Aide-moi à connecter mon logiciel de courtage Excalibur à Claude (Claude.ai ou Claude Desktop) grâce au connecteur Webotit.ai :

1. Rappelle-moi les 3 clics pour l'ajouter dans Claude :
   - Ouvrir Paramètres -> Connecteurs -> Ajouter un connecteur personnalisé.
   - Nom : Excalibur | URL : ${mcpUrl}
   - Dans l'écran de connexion sécurisé, choisir le Mode Démo immédiat (zéro identifiant) ou saisir les accès Webservices de mon cabinet.

2. Dès que tu as accès aux outils Excalibur, vérifie le statut de connexion et présente la fiche 360° d'un client du portefeuille (contrats, impayés, sinistres, GED).

3. Active également les bonnes pratiques de courtage (préparation de RDV, relance pièces sinistres, suivi quittances).`,

    gemini: `Aide-moi à configurer le connecteur Excalibur avec Gemini / Antigravity grâce au projet open source Webotit.ai :

1. Si tu es dans un assistant local (Antigravity / Gemini CLI), clone ${githubUrl}, exécute npm install puis npm run build, configure le serveur MCP excalibur (en mode démo lecture seule par défaut) et charge les 5 skills courtier du dossier skills/.
2. Si tu es dans une interface web Gemini ou compatible MCP distant, utilise l'endpoint Streamable HTTP : ${mcpUrl} (ou ${mcpDemoUrl} pour la démo immédiate).
3. Vérifie ensuite que la connexion répond et présente la synthèse 360° d'un premier assuré avec ses contrats, quittances impayées et sinistres.`,

    copilot: `Aide-moi à connecter mon logiciel de courtage Excalibur à Microsoft Copilot (Copilot Studio / Microsoft 365) grâce au connecteur Webotit.ai :

1. Rappelle-moi les étapes simples dans Copilot Studio :
   - Ouvrir mon agent Copilot -> Outils (Tools) -> Ajouter un outil -> Model Context Protocol (MCP).
   - Choisir le transport Streamable HTTP et coller l'URL : ${mcpUrl} (avec authentification OAuth 2.0 pour choisir le Mode Démo ou les clés de mon cabinet Excalibur), ou ${mcpDemoUrl} pour tester sans authentification.

2. Une fois l'outil MCP actif, vérifie la connexion et présente la synthèse 360° d'un assuré du portefeuille (contrats actifs, échéances, quittances impayées, sinistres et pièces GED).

3. Propose-moi ensuite 3 usages concrets pour mon cabinet et rappelle comment Webotit.ai accompagne les courtiers (formations IA finançables OPCO et agents sur mesure).`,
  };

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
    ? "Instance publique hébergée par Webotit.ai, prête en mode Démo ou avec vos clés Excalibur."
    : "Instance connectée prête pour ChatGPT, Claude, Gemini et Copilot.";

  const serializedAssistantPrompts = JSON.stringify(promptsByAssistant).replaceAll(
    "<",
    "\\u003c"
  );
  const serializedScenarios = JSON.stringify(scenarios).replaceAll("<", "\\u003c");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Excalibur MCP par Webotit.ai : Connectez Excalibur à ChatGPT, Claude, Gemini et Copilot</title>
  <meta name="description" content="Connectez votre logiciel de courtage Excalibur à ChatGPT, Claude, Gemini et Microsoft Copilot en un copier-coller, sans aucune compétence informatique. Open source, zéro stockage, conforme RGPD.">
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
    }

    .hero h1 {
      margin: 0 0 22px;
      font-family: var(--font-display);
      font-size: clamp(2.5rem, 5.6vw, 4.75rem);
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

    /* 3-Step Horizontal Flow */
    .steps-row {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--border-hairline);
    }

    .step-col {
      padding: 28px 28px 8px 0;
      border-right: 1px solid var(--border-hairline);
    }

    .step-col:not(:first-child) {
      padding-left: 28px;
    }

    .step-col:last-child {
      border-right: none;
      padding-right: 0;
    }

    .step-index {
      display: inline-block;
      font-family: var(--font-display);
      font-size: var(--text-sm);
      font-weight: 700;
      color: var(--accent-cyan);
      font-variant-numeric: tabular-nums;
      margin-bottom: 10px;
    }

    .step-col h3 {
      margin: 0 0 8px;
      font-family: var(--font-display);
      font-size: var(--text-body);
      font-weight: 700;
      color: var(--ink-primary);
    }

    .step-col p {
      margin: 0;
      font-size: var(--text-body);
      color: var(--ink-secondary);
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

      .steps-row,
      .trust-grid,
      .workbench,
      .offers-split,
      .direct-links {
        grid-template-columns: 1fr;
      }

      .step-col,
      .trust-col {
        padding: 22px 0;
        border-right: none;
        border-bottom: 1px solid var(--border-hairline);
      }

      .step-col:not(:first-child),
      .trust-col:not(:first-child) {
        padding-left: 0;
      }

      .step-col:last-child,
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

      .btn-hero-copy {
        padding: 16px 18px;
        font-size: 0.96rem;
      }

      .cta-box {
        padding: 22px;
      }

      .btn-webotit {
        width: 100%;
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
        <a href="#etapes">Comment &ccedil;a marche</a>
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

    <section class="section" id="etapes">
      <div class="container">
        <div class="section-head">
          <h2>Trois gestes simples, z&eacute;ro informatique</h2>
          <p>
            Vous n&rsquo;avez aucun logiciel &agrave; installer ni aucune ligne de code &agrave; taper. Votre assistant IA vous guide de bout en bout.
          </p>
        </div>

        <div class="steps-row">
          <div class="step-col">
            <span class="step-index">01</span>
            <h3>Copiez le prompt ci-dessus</h3>
            <p>
              Cliquez sur le bouton bleu en haut de la page. Le prompt contient d&eacute;j&agrave; les bonnes adresses et instructions pour votre IA.
            </p>
          </div>
          <div class="step-col">
            <span class="step-index">02</span>
            <h3>Collez-le dans ChatGPT, Claude, Gemini ou Copilot</h3>
            <p>
              Votre assistant vous indique o&ugrave; coller le lien du connecteur et propose au choix le Mode D&eacute;mo ou vos cl&eacute;s Excalibur.
            </p>
          </div>
          <div class="step-col">
            <span class="step-index">03</span>
            <h3>Interrogez vos dossiers au quotidien</h3>
            <p>
              Pr&eacute;parez vos rendez-vous, v&eacute;rifiez les quittances impay&eacute;es et rep&eacute;rez les pi&egrave;ces manquantes sur vos sinistres.
            </p>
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
          copyToClipboard(txt).then(function () {
            flashButton(btn, btn, 'Copi\u00e9 \u2713', function () { return def; });
          });
        });
      });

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

        // Lights
        const ambient = new THREE.AmbientLight(0x94a3b8, 0.7);
        const keyLight = new THREE.PointLight(0x38bdf8, 28, 30);
        keyLight.position.set(4, 3, 5);
        const warmLight = new THREE.PointLight(0xf59e0b, 12, 24);
        warmLight.position.set(-4, -3, 3);
        scene.add(ambient, keyLight, warmLight);

        // Geodesic Excalibur Vault Core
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

        // 3 Orbital AI Rings (ChatGPT, Claude, Gemini)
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

        // Luminous Orbital Particle Field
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
