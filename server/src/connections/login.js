// Who is the seller? Cloudflare Access asks for the login and adds a signed pass to every request it lets through. The
// pass is checked here again, so that a way around Access leads nowhere. Whatever is not set up lets nobody in.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { Refusal } from "../rules/refusal.js";

const keysOf = new Map(); // kept between requests

export function createLogin({ team, audience, sellers = "" }, keys) {
  const allowed = sellers.toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const issuer = `https://${team}.cloudflareaccess.com`;
  const publicKeys = () => {
    if (!keysOf.has(issuer)) keysOf.set(issuer, createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)));
    return keysOf.get(issuer);
  };
  return {
    // Throws unless the request comes from a seller.
    async check(request) {
      const pass = request.headers.get("cf-access-jwt-assertion");
      if (!team || !audience || !allowed.length || !pass) throw new Refusal("forbidden", "login");
      let email;
      try {
        ({ email } = (await jwtVerify(pass, keys ?? publicKeys(), { issuer, audience, algorithms: ["RS256"], requiredClaims: ["exp", "email"] })).payload);
      } catch {
        throw new Refusal("forbidden", "login");
      }
      if (!allowed.includes(String(email).toLowerCase())) throw new Refusal("forbidden", "login");
    },
  };
}
