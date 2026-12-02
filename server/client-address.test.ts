import { describe, expect, it } from "vitest";

import { clientAddress } from "./client-address";

describe("clientAddress", () => {
  it("takes Cloudflare's CF-Connecting-IP over the proxy's X-Forwarded-For", () => {
    expect(
      clientAddress(
        new Headers({
          "cf-connecting-ip": "203.0.113.7",
          "x-forwarded-for": "172.70.1.1",
        })
      )
    ).toBe("203.0.113.7");
  });

  it("falls back to the first X-Forwarded-For address, then to one shared key", () => {
    expect(
      clientAddress(
        new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" })
      )
    ).toBe("198.51.100.2");
    expect(clientAddress(new Headers())).toBe("unknown");
  });
});
