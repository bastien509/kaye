# Kaye — *Kaye ou, ki konn kalkile*

**The shop notebook that reads itself.** Market vendors snap a page of their handwritten sales notebook (or a receipt, or say a quick note). Gemini Nano reads it **on the device**, Kaye checks the arithmetic, and the books stay in sync with **Firestore, even with no signal**. At the end of the month there is a clean record to show a lender.

Built for **#BuildHybridAI 2026** on **Android** and **Web (Chrome)** with Firebase AI Logic hybrid inference.

- **Demo video (under 3 min):** https://www.youtube.com/watch?v=4hJyI2r4mWg
- Web app: https://petiht.com/kaye/app.html (tap **Try it now, no account**)
- Android: https://petiht.com/kaye/get-app.html
- Demo account: `demo@petiht.com` / `KayeDemo509`. All sample names and numbers are invented.

> Kaye keeps records. It never gives financial advice and never tells anyone to borrow, spend or invest.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/img/snap.jpg" alt="Kaye in Chrome reading a photo of a handwritten sales page with Gemini Nano on the laptop. A badge says ONLY_ON_DEVICE."><p><b>Snap a page.</b> Gemini Nano reads the handwritten notebook on the device (<code>ONLY_ON_DEVICE</code>).</p></td>
<td width="50%" valign="top"><img src="docs/img/consent.jpg" alt="A dialog asking 'Send this photo to the cloud?' because the numbers did not add up on the device. Buttons: Keep it on this device, Send this photo."><p><b>The math is the judge.</b> When the lines and the page total don't agree, Kaye asks before one photo goes to the cloud.</p></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/img/quick-note.jpg" alt="The Quick note screen with Kreyòl selected and a note listing sales and a customer who owes money."><p><b>Kreyòl quick note.</b> Customer names are swapped for C1, C2 on the device before the cloud sees the note, then put back.</p></td>
<td width="50%" valign="top"><img src="docs/img/owed.jpg" alt="The Owed screen listing customers who owe money, with a polite reminder in Kreyòl drafted for one of them."><p><b>Who owes what.</b> Credit given to neighbours is tracked, with a polite reminder ready to send.</p></td>
</tr>
</table>

## How Kaye decides where a page is read

```mermaid
flowchart TD
  input["Notebook photo, receipt or quick note"] --> kind{"What is it?"}
  kind -->|photo| nano["Gemini Nano on the device<br/>ONLY_ON_DEVICE, image input"]
  nano --> math{"Each line: qty × price = amount<br/>and the lines add up to the page total?"}
  math -->|yes| save["Save to Firestore<br/>offline first, syncs later"]
  math -->|no| ask["Ask: send this one photo?"]
  ask -->|yes| cloudp["Gemini in the cloud<br/>ONLY_IN_CLOUD"]
  ask -->|no| fix["Show what is off, the vendor fixes it"]
  cloudp --> math
  kind -->|note in a Nano language| nano2["Gemini Nano on the device"] --> save
  kind -->|note in Kreyòl or French| hide["Replace names and phones on the device<br/>C1, [phone]"] --> cloudn["Gemini in the cloud"] --> back["Put names back on the device"] --> save
  kind -->|offline, no model| rules["Offline rules<br/>en, fr, ht, es"] --> save
```

## Measured results

These are real runs, not simulations.

| Test | Where it ran | Result | Time | Sent |
|---|---|---|---|---|
| Handwritten sales page, Chrome 157 on a CPU-only laptop (Intel UHD, 16 GB) | Gemini Nano on the device | 4 lines with quantity, price and amount; page total **2,100 verified** by the arithmetic check | about 63 s | 0 bytes |
| Kreyòl notebook page, Galaxy S24 Ultra (no Gemini Nano on this phone) | Cloud | 5 lines, page total verified | about 3 s | that one photo, after consent |
| Kreyòl quick note with 2 customer names | Cloud | Names hidden before the call and restored after | seconds | the note with names replaced |
| Monthly record in Kreyòl | Cloud | Written from totals only | seconds | totals, never entries or names |

Fixes found by testing, not by trusting the model: Nano sometimes listed the "Total" row as a sale, or called a sale a cost. Rules in `client/src/ai.js` and `android/.../Ai.kt` now catch both and say so in the trace.

## Value proposition

- **For whom:** market vendors and small shop owners in the informal economy. We start in Haiti, but the need is global: about 2 billion people worldwide work in the informal economy (ILO), and most keep their books on paper or not at all.
- **What they get:** a page of the notebook becomes checked records with no typing. Each line is verified, and so is the page total. They also see who owes them money, and at the end of the month they get a clean record to show a microlender.
- **Why on-device first:** a notebook holds income, debts and customers' names. Gemini Nano reads it on the phone, and a photo goes to the cloud only after the vendor says yes. Firestore keeps the books offline when the market has no signal.
- **Why it is sustainable:** on-device reading costs nothing per call, and there is no backend of our own, only Firebase. That keeps it free for vendors.

## Where Firebase AI Logic runs in the code

| What | File |
|---|---|
| Web: `getAI` with `GoogleAIBackend`, App Check (reCAPTCHA Enterprise) and Remote Config | [client/src/firebase.js#L26-L58](client/src/firebase.js#L26-L58) |
| Web: `getGenerativeModel` with hybrid `mode` | [client/src/ai.js#L84](client/src/ai.js#L84) |
| Web: `initializeDeviceModel` (Nano download) | [client/src/ai.js#L115](client/src/ai.js#L115) |
| Web: `generateContent` and `inferenceSource` | [client/src/ai.js#L141-L143](client/src/ai.js#L141-L143) |
| Web: page read `ONLY_ON_DEVICE`, then `ONLY_IN_CLOUD` after consent | [client/src/ai.js#L253-L280](client/src/ai.js#L253-L280) |
| Android: `Firebase.ai(...).generativeModel` with `OnDeviceConfig` | [android/.../Ai.kt#L102](android/app/src/main/java/com/petiht/kaye/Ai.kt#L102) |
| Android: `generateContent` and `inferenceSource` | [android/.../Ai.kt#L120-L122](android/app/src/main/java/com/petiht/kaye/Ai.kt#L120-L122) |

## The problem

Worldwide, about 2 billion people work in the informal economy (ILO). Most market vendors keep their books in a paper notebook, or not at all:
- money given on credit to neighbours gets forgotten;
- with no written history there is no microloan;
- notebooks hold private data — income, debts, customers' names — and markets often have poor signal.

## How hybrid inference is used

| What | Firebase AI Logic mode | What leaves the device |
|---|---|---|
| Notebook photo / receipt | `ONLY_ON_DEVICE` (Gemini Nano, image input) | Nothing |
| Photo Nano can't read, or numbers don't add up | asks first, then `ONLY_IN_CLOUD` | That one photo, only after **"Send this photo"** |
| Quick note in a Nano language (web: en/es, Android: en) | `ONLY_ON_DEVICE` | Nothing |
| Quick note in Kreyòl/French, or no local model | `ONLY_IN_CLOUD` | The note with customer names and phones replaced by `C1`, `[phone]` — names are put back on the device |
| Month record | `PREFER_ON_DEVICE` / `PREFER_IN_CLOUD` by language | Totals only, never single entries or names |
| Offline, no model | Offline rules (en/fr/ht/es) | Nothing; Firestore syncs later |

**Confidence routing:** after a photo is read on the device, Kaye checks every line (`qty × price = amount`) and the page total. Only when the check fails does it offer the cloud — and only with consent. Every result shows `inferenceSource`, the time it took and the routing reasons.

On Android, Gemini Nano is validated for short outputs (~256 tokens), so the on-device prompt asks for one compact `kind|item|qty|price|amount|customer` line per entry; the cloud gets a JSON schema.

## Firebase products

| Product | Use |
|---|---|
| **Firebase AI Logic** | Hybrid Gemini Nano + Gemini (`gemini-3.5-flash-lite`) on Android (`firebase-ai` + `firebase-ai-ondevice`) and in Chrome (Prompt API) |
| **Cloud Firestore** | The notebook itself: `users/{uid}/entries|customers|reports`, offline persistence on both platforms, owner-only security rules with field validation ([firestore.rules](firestore.rules)) |
| **Authentication** | Anonymous start ("Try it now"), email/password, and linking an anonymous notebook to an email later |
| **Remote Config** | Cloud model, on-device languages per platform, arithmetic tolerance, cloud-photo switch, max lines |
| **Analytics** | `ai_call` (feature, source, ms, mode), `entries_saved`, sign-ups — never entry text, names or amounts; ad signals off |
| **App Check** | Play Integrity on Android, reCAPTCHA Enterprise on the web; enforced for AI Logic |

## Repository layout

```
android/   Kotlin + Jetpack Compose app (Ai.kt = hybrid routing, Rules.kt = offline parser + name hiding, Repo.kt = Firestore)
client/    Web app source (ai.js, rules.js, store.js, app.js), bundled with esbuild into web/assets/kaye.js
web/       Static PWA served at petiht.com/kaye (landing, app, Android download page, service worker)
firestore.rules
```

## Run it yourself

1. Create a Firebase project; register a Web app and an Android app (`com.petiht.kaye` + your signing SHA-256).
2. Enable Authentication (Anonymous + Email/Password), Firestore, Firebase AI Logic (Gemini Developer API), Remote Config, Analytics and App Check (reCAPTCHA Enterprise key for the web, Play Integrity for Android).
3. Paste [firestore.rules](firestore.rules) into Firestore rules.
4. Web: put your config in `client/src/firebase.js`, then `cd client && npm install && node build.mjs` and serve `web/`.
5. Android: put your values in `android/app/src/main/res/values/firebase.xml`, then `./gradlew assembleRelease` (set `KAYE_KEYSTORE` / `KAYE_KEYSTORE_PASS` to sign).

## License

Apache License 2.0. See [LICENSE](LICENSE).
