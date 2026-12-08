import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { build } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const stageDir = resolve(rootDir, "dist/mcpb-stage");
const serverOutFile = resolve(stageDir, "server/index.mjs");
const manifestOutFile = resolve(stageDir, "manifest.json");
const mcpbOutFile = resolve(rootDir, "dist/excalibur-mcp.mcpb");

const pkg = JSON.parse(
  readFileSync(resolve(rootDir, "package.json"), "utf8")
);

function makeCrc32Table() {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrc32Table();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const uncompressed = entry.data;
    const compressed = deflateRawSync(uncompressed, { level: 9 });
    const crc = crc32(uncompressed);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature PK\x03\x04
    localHeader.writeUInt16LE(20, 4); // version needed to extract (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // general purpose bit flag (UTF-8)
    localHeader.writeUInt16LE(8, 8); // compression method: 8 = deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra field length

    localParts.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature PK\x01\x02
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5421, 14); // mod date
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk number start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // signature PK\x05\x06
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // central dir start disk
  eocd.writeUInt16LE(entries.length, 8); // entries on disk
  eocd.writeUInt16LE(entries.length, 10); // total entries
  eocd.writeUInt32LE(centralDir.length, 12); // central dir size
  eocd.writeUInt32LE(offset, 16); // central dir offset
  eocd.writeUInt16LE(0, 20); // comment len

  return Buffer.concat([...localParts, centralDir, eocd]);
}

async function main() {
  mkdirSync(resolve(stageDir, "server"), { recursive: true });

  await build({
    entryPoints: [resolve(rootDir, "src/stdio.ts")],
    outfile: serverOutFile,
    platform: "node",
    format: "esm",
    target: "node20",
    bundle: true,
    minify: true,
    banner: {
      js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
    },
    logLevel: "warning",
  });

  const manifest = {
    manifest_version: "0.3",
    name: "excalibur-mcp",
    display_name: "Excalibur MCP (Webotit.ai)",
    version: pkg.version || "1.0.0",
    description:
      "Connectez votre logiciel de courtage Excalibur à Claude Desktop en 1 clic (mode Démo ou cabinet réel, zéro stockage).",
    long_description:
      "Extension officielle Open Source (Webotit.ai) permettant d'interroger vos assurés, contrats, quittances, sinistres et GED Excalibur directement dans Claude Desktop, avec mode Démo immédiat et mode Lecture Seule activé par défaut.",
    author: {
      name: "Webotit.ai",
      email: "louis-clement@webotit.ai",
      url: "https://www.webotit.ai",
    },
    repository: {
      type: "git",
      url: "https://github.com/louisclement-bot/mcp-excalibur",
    },
    homepage: "https://mcp-excalibur.vercel.app",
    license: "MIT",
    server: {
      type: "node",
      entry_point: "server/index.mjs",
      mcp_config: {
        command: "node",
        args: ["${__dirname}/server/index.mjs"],
        env: {
          EXCALIBUR_MOCK_MODE: "${user_config.mock_mode}",
          EXCALIBUR_BASE_URL: "${user_config.base_url}",
          EXCALIBUR_API_KEY: "${user_config.api_key}",
          EXCALIBUR_ID_CLOUD: "${user_config.id_cloud}",
          EXCALIBUR_ENTITE: "${user_config.entite}",
          EXCALIBUR_API_KEY_HEADER: "${user_config.api_key_header}",
          EXCALIBUR_API_KEY_PREFIX: "${user_config.api_key_prefix}",
          EXCALIBUR_READ_ONLY: "${user_config.read_only}",
        },
      },
    },
    user_config: {
      mock_mode: {
        type: "boolean",
        title: "Mode Démo immédiat (sans identifiants)",
        description:
          "Laissez activé pour tester immédiatement sur un portefeuille fictif. Décochez pour connecter votre cabinet Excalibur.",
        default: true,
        required: false,
      },
      base_url: {
        type: "string",
        title: "URL des webservices Excalibur",
        description:
          "Exemple : https://moncabinet.excalibur-cloud.fr/excalibur/ws (laissez vide en Mode Démo)",
        default: "",
        required: false,
      },
      api_key: {
        type: "string",
        title: "Clé API Excalibur",
        description:
          "Clé configurée dans Excalibur (WEBSERVICE.EXCALIBUR.APIKEY). Stockée localement dans le coffre sécurisé de Claude Desktop.",
        sensitive: true,
        default: "",
        required: false,
      },
      id_cloud: {
        type: "string",
        title: "IDCloud (5 caractères)",
        description: "Identifiant de licence Cloud Excalibur (ex : PREMI)",
        default: "",
        required: false,
      },
      entite: {
        type: "string",
        title: "Entité / Base Excalibur",
        description:
          "Code entité ou base de données Excalibur (ex : CABINET ou TARIFICATEUR)",
        default: "",
        required: false,
      },
      api_key_header: {
        type: "string",
        title: "Header HTTP de la clé API",
        description: "Par défaut : X-API-Key (ou Authorization)",
        default: "X-API-Key",
        required: false,
      },
      api_key_prefix: {
        type: "string",
        title: "Préfixe de la clé API",
        description:
          "Vide pour X-API-Key, ou 'Bearer ' si Authorization",
        default: "",
        required: false,
      },
      read_only: {
        type: "boolean",
        title: "Mode lecture seule (recommandé)",
        description:
          "Empêche l'IA de créer ou modifier des données dans Excalibur.",
        default: true,
        required: false,
      },
    },
  };

  const manifestJson = JSON.stringify(manifest, null, 2);
  writeFileSync(manifestOutFile, manifestJson, "utf8");

  const serverBytes = readFileSync(serverOutFile);
  const manifestBytes = Buffer.from(manifestJson, "utf8");

  const zipBuffer = buildZip([
    { name: "manifest.json", data: manifestBytes },
    { name: "server/index.mjs", data: serverBytes },
  ]);

  writeFileSync(mcpbOutFile, zipBuffer);
  console.error(
    `[build-mcpb] Packed ${mcpbOutFile} (${zipBuffer.length} bytes)`
  );
}

main().catch((err) => {
  console.error("[build-mcpb] Error:", err);
  process.exit(1);
});
