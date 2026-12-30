import { describe, expect, it } from "vitest";
import { browserHref, inAppBrowser, linkForBrowser } from "@/lib/in-app-browser";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9";

describe("browsers inside other apps", () => {
  it("names the app", () => {
    expect(inAppBrowser(`${IPHONE} Mobile/15E148 Instagram 390.0.0.28.85 (iPhone17,1; iOS 18_5)`)).toBe("Instagram");
    expect(inAppBrowser(`${ANDROID}; wv) AppleWebKit/537.36 Version/4.0 Chrome/140.0 Mobile Safari/537.36 Instagram 390.0`)).toBe("Instagram");
    expect(inAppBrowser(`${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]`)).toBe("Facebook");
    expect(inAppBrowser(`${ANDROID}; wv) AppleWebKit/537.36 Version/4.0 Chrome/140.0 Mobile Safari/537.36`)).toBe("this app");
  });

  it("leaves normal browsers alone", () => {
    for (const agent of [
      "",
      `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`,
      `${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`,
      `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36`,
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36",
    ])
      expect(inAppBrowser(agent)).toBeNull();
  });

  it("copies a link that keeps the page and the source", () => {
    const here = "https://riffony.example/register?callbackUrl=%2Ftempo&error=x";
    expect(linkForBrowser(here, { source: "Instagram", campaign: "launch" })).toBe(
      "https://riffony.example/register?callbackUrl=%2Ftempo&google=1&utm_source=instagram&utm_campaign=launch",
    );
    expect(linkForBrowser(here, { source: "Direct", campaign: null })).toBe("https://riffony.example/register?callbackUrl=%2Ftempo&google=1");
  });

  it("asks the phone for its real browser", () => {
    const link = "https://riffony.example/login?callbackUrl=%2Ftempo&google=1";
    expect(browserHref(link, `${IPHONE} Instagram 390.0`)).toBe(`x-safari-${link}`);
    expect(browserHref(link, `${ANDROID}; wv) Instagram 390.0`)).toBe(
      "intent://riffony.example/login?callbackUrl=%2Ftempo&google=1#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end",
    );
    expect(browserHref(link, "Mozilla/5.0 (Windows NT 10.0) Instagram")).toBeNull();
  });
});
