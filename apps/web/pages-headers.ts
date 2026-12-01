import type { Plugin } from "vite";

// En-têtes HTTP du site publié sur Cloudflare Pages. Pages les lit dans un
// fichier _headers placé à la racine du site : le plugin ci-dessous le
// génère au build à partir de ces règles, et vite preview applique les mêmes
// en-têtes. Les tests de bout en bout tournent ainsi sous la même politique
// de sécurité que la production, dans les trois navigateurs.
// https://developers.cloudflare.com/pages/configuration/headers/

export interface HeaderRule {
  // Chemin au format de Pages : « * » remplace n'importe quelle suite de
  // caractères. Toutes les règles qui correspondent à une URL s'appliquent.
  readonly path: string;
  readonly headers: Readonly<Record<string, string>>;
}

// Le build ne produit aucun script ni style en ligne (vérifié par les tests
// de bout en bout) : tout vient du site lui-même. Les styles posés par React
// (style={...}) passent par le CSSOM et ne sont pas concernés par style-src.
// connect-src s'ouvrira au serveur WebSocket au J3.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = {
  "Content-Security-Policy": contentSecurityPolicy,
  // Interdit au navigateur de deviner le type d'un fichier.
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // Le vocal et la vidéo du J5 rouvriront camera et microphone pour le site.
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
} as const;

// Vite met une empreinte du contenu dans le nom des fichiers de assets/ :
// un fichier modifié change de nom, l'ancien peut donc rester en cache un an.
// Les autres fichiers (index.html, icônes, manifeste) gardent le réglage par
// défaut de Pages, revalidé à chaque visite.
const IMMUTABLE = "public, max-age=31536000, immutable";

export const pagesHeaderRules: readonly HeaderRule[] = [
  { path: "/*", headers: securityHeaders },
  { path: "/assets/*", headers: { "Cache-Control": IMMUTABLE } },
];

// Contenu du fichier _headers : le chemin en début de ligne, puis un en-tête
// par ligne, indenté.
export function formatHeadersFile(rules: readonly HeaderRule[]): string {
  return rules
    .map(({ path, headers }) =>
      [
        path,
        ...Object.entries(headers).map(
          ([name, value]) => `  ${name}: ${value}`,
        ),
      ].join("\n"),
    )
    .join("\n\n")
    .concat("\n");
}

// En-têtes qui s'appliquent à toutes les pages, pour vite preview. Les règles
// propres à un sous-chemin (cache de assets/) n'y ont pas d'intérêt.
export function siteWideHeaders(
  rules: readonly HeaderRule[],
): Record<string, string> {
  return Object.fromEntries(
    rules
      .filter((rule) => rule.path === "/*")
      .flatMap((rule) => Object.entries(rule.headers)),
  );
}

export function pagesHeaders(rules: readonly HeaderRule[]): Plugin {
  return {
    name: "quarter-bells:pages-headers",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "_headers",
        source: formatHeadersFile(rules),
      });
    },
  };
}
