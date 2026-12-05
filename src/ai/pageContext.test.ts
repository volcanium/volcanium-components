import { describe, expect, it } from "vitest";
import { encodeAiContext } from "./pageContext";

describe("encodeAiContext", () => {
  it("produit du base64url decodable, titre tronque", () => {
    const enc = encodeAiContext({ app: "mail", kind: "message", id: "m1", title: "é".repeat(300) });
    expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
    const b64 = enc.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0))));
    expect(json).toEqual({ app: "mail", kind: "message", id: "m1", title: "é".repeat(200) });
  });
});
