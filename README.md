# Kaye — *Kaye ou, ki konn kalkile*

[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Web app](https://img.shields.io/badge/web%20app-live-2e7d32.svg)](https://petiht.com/kaye/app.html)
[![Android APK](https://img.shields.io/badge/Android-APK-3ddc84.svg)](https://petiht.com/kaye/download/kaye.apk)
[![Demo video](https://img.shields.io/badge/demo-video%20(3%20min)-d21034.svg)](https://www.youtube.com/watch?v=4hJyI2r4mWg)
![#BuildHybridAI 2026](https://img.shields.io/badge/%23BuildHybridAI-2026-f5c518.svg)

**The shop notebook that reads itself.** A market vendor takes a photo of a handwritten sales page. **Gemini Nano reads it on the device**, **code (not the model) checks the arithmetic**, and the lines are saved to **Firestore, which works offline**. A photo goes to the cloud only when the numbers don't add up **and** the vendor says yes.

Built for **#BuildHybridAI 2026** with **Firebase AI Logic** hybrid inference, on **Android (Kotlin + Compose)** and **Web (Chrome, Prompt API)**. Open source under **Apache 2.0**.

## Try it in one minute

| | |
|---|---|
| **Web app (Chrome)** | https://petiht.com/kaye/app.html → tap **Try it now, no account** |
| **Android APK** | [GitHub Release v1.1.1](https://github.com/bastien509/kaye/releases/tag/v1.1.1) · or https://petiht.com/kaye/download/kaye.apk (download page: https://petiht.com/kaye/get-app.html) |
| **Demo account** | `demo@petiht.com` / `KayeDemo509` (all sample names and numbers are invented) |
| **Demo video (under 3 min)** | https://www.youtube.com/watch?v=4hJyI2r4mWg |
| **Sample page to test** | Snap → **Try a sample page** (no camera needed) |

> On-device reading needs Gemini Nano: Chrome with the Prompt API on desktop, or an Android phone with AICore. Without Nano, Kaye tells you so and offers the cloud, with consent.

> Kaye keeps records. It never gives financial advice and never tells anyone to borrow, spend or invest.

## What it does, step by step

1. **Photo of the notebook page** → the image stays on the device.
2. **Gemini Nano extracts the fields** (`ONLY_ON_DEVICE`): for each line, `kind` (sale / expense / credit / payment), `item`, `qty`, `unit_price`, `amount`, `customer`, plus the `total_written` at the bottom of the page.
3. **A rule checks the result, not the model**: for every line `qty × price = amount`, and the sales lines must add up to the total written on the page (tolerance from Remote Config). Rules also fix the two errors we saw Nano make: it sometimes listed the "Total" row as a sale, or called a sale a cost. → [`checkLines` in ai.js](client/src/ai.js#L201-L220) · [`check` in Ai.kt](android/app/src/main/java/com/petiht/kaye/Ai.kt#L136)
4. **If the check passes**, the vendor reviews the lines and saves them. **Nothing has left the device.**
5. **If the check fails**, Kaye shows exactly which line is off and asks: *Send this photo to the cloud?* Only on **yes** does that one photo go to Gemini in the cloud (`ONLY_IN_CLOUD`), and the cloud answer goes through the **same arithmetic check**. On **no**, the vendor fixes the line by hand.
6. **Saved to Firestore** with offline persistence: it works with no signal and syncs later. → [`persistentLocalCache` in firebase.js](client/src/firebase.js#L34-L35)
7. **Then it is useful**: who owes what (credit given to neighbours, with a polite reminder), and a monthly record built **from totals only** to show a microlender.

## Proof: every result says where the AI ran, and why

Every result shows a badge with `inferenceSource` (**On this device** / **Cloud**), the time it took, and a trace that explains each routing step. These frames are from the recording of the live web app in the demo video.

| On the device, check passed | On the device, check failed | Kreyòl note, cloud with names hidden |
|---|---|---|
| ![Kaye result: 4 lines found, badge 'On this device', green box 'The numbers add up. Lines total 2,100 G, page total 2,100 G.' Trace: Gemini Nano available, photos stay on the device first ONLY_ON_DEVICE, arithmetic check passed.](docs/img/proof-device.jpg) | ![Kaye result: 3 lines found on this device, warning 'The lines add up to 3,760, but the page total says 3,860.' Trace ends with 'You kept the photo on this device. Fix the lines by hand.'](docs/img/proof-check.jpg) | ![Kaye quick note result: badge 'Cloud' and '2 name(s) hidden'. Trace: Gemini Nano here is set up for en, es, not Kreyòl, so the note goes to the cloud; 2 names and phone numbers were replaced on this device; names were put back on this device.](docs/img/proof-cloud.jpg) |
| Gemini Nano read 4 lines; code confirmed 2,100 = 2,100. 0 bytes sent. | Code caught a 100 G difference. The vendor kept the photo local and fixed it by hand. | Nano isn't set up for Kreyòl, so the note went to the cloud as `C1`, `C2`. Names came back on the device. |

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

## How the hybrid architecture works

```mermaid
flowchart TD
  input["Notebook photo, receipt or quick note"] --> kind{"What is it?"}
  kind -->|photo| nano["Gemini Nano on the device<br/>ONLY_ON_DEVICE, image input"]
  nano --> math{"Code check: qty × price = amount<br/>and lines add up to the page total?"}
  math -->|yes| save["Save to Firestore<br/>offline first, syncs later"]
  math -->|no| ask["Ask: send this one photo?"]
  ask -->|yes| cloudp["Gemini in the cloud<br/>ONLY_IN_CLOUD"]
  ask -->|no| fix["Show what is off, the vendor fixes it"]
  cloudp --> math
  kind -->|note in a Nano language| nano2["Gemini Nano on the device"] --> save
  kind -->|note in Kreyòl or French| hide["Replace names and phones on the device<br/>C1, [phone]"] --> cloudn["Gemini in the cloud"] --> back["Put names back on the device"] --> save
  kind -->|offline, no model| rules["Offline rules<br/>en, fr, ht, es"] --> save
```

### When is data sent to the cloud, and what is redacted?

| Input | Firebase AI Logic mode | What leaves the device |
|---|---|---|
| Notebook photo / receipt | `ONLY_ON_DEVICE` (Gemini Nano, image input) | **Nothing** |
| Photo Nano can't read, or the arithmetic check fails | asks first, then `ONLY_IN_CLOUD` | **That one photo**, only after the vendor taps **Send this photo**. A photo can't be redacted, so it is never sent without consent. Turned off entirely by Remote Config `kaye_cloud_photos_allowed`. |
| Quick note in a Nano language (web: en/es, Android: en) | `ONLY_ON_DEVICE` | **Nothing** |
| Quick note in Kreyòl/French, or no local model | `ONLY_IN_CLOUD` | The note with **customer names → `C1`, `C2`** and **phone numbers → `[phone]`** (Haiti `+509 xxxx xxxx` and longer international numbers). The token map stays on the device and names are put back after the answer. |
| Reminder to a customer | `ONLY_ON_DEVICE` if available, else `ONLY_IN_CLOUD` | The cloud sees `{NAME}`, never the customer's name; the name is filled in on the device. |
| Month record | `PREFER_ON_DEVICE` / `PREFER_IN_CLOUD` by language | **Totals only**, never single entries or names |
| Offline, no model | Offline rules (en/fr/ht/es) | **Nothing**; Firestore syncs later |

Redaction code: [`hideNames` / `restoreNames` in rules.js](client/src/rules.js#L85-L106) · [`hideNames` in Rules.kt](android/app/src/main/java/com/petiht/kaye/Rules.kt#L66)

On Android, Gemini Nano is validated for short outputs (~256 tokens), so the on-device prompt asks for one compact `kind|item|qty|price|amount|customer` line per entry; the cloud gets a JSON schema.

### Where Firebase AI Logic runs in the code

| What | File |
|---|---|
| Web: `getAI` with `GoogleAIBackend`, App Check (reCAPTCHA Enterprise) and Remote Config | [client/src/firebase.js#L26-L58](client/src/firebase.js#L26-L58) |
| Web: `getGenerativeModel` with hybrid `mode` | [client/src/ai.js#L84](client/src/ai.js#L84) |
| Web: `initializeDeviceModel` (Nano download) | [client/src/ai.js#L115](client/src/ai.js#L115) |
| Web: `generateContent` and `inferenceSource` | [client/src/ai.js#L141-L143](client/src/ai.js#L141-L143) |
| Web: page read `ONLY_ON_DEVICE`, then `ONLY_IN_CLOUD` after consent | [client/src/ai.js#L241-L305](client/src/ai.js#L241-L305) |
| Web: quick note routing + name hiding | [client/src/ai.js#L330-L357](client/src/ai.js#L330-L357) |
| Android: `Firebase.ai(...).generativeModel` with `OnDeviceConfig` | [android/.../Ai.kt#L102](android/app/src/main/java/com/petiht/kaye/Ai.kt#L102) |
| Android: `generateContent` and `inferenceSource` | [android/.../Ai.kt#L120-L122](android/app/src/main/java/com/petiht/kaye/Ai.kt#L120-L122) |
| Android: page read `ONLY_ON_DEVICE`, then `ONLY_IN_CLOUD` after consent | [android/.../Ai.kt#L249-L290](android/app/src/main/java/com/petiht/kaye/Ai.kt#L249-L290) |

## Measured results

These are real runs, not simulations.

| Test | Where it ran | Result | Time | Sent |
|---|---|---|---|---|
| Handwritten sales page, Chrome 157 on a CPU-only laptop (Intel UHD, 16 GB) | Gemini Nano on the device | 4 lines with quantity, price and amount; page total **2,100 verified** by the arithmetic check | about 63 s | 0 bytes |
| Page with a wrong total (demo recording) | Gemini Nano on the device | Code flagged **3,760 vs 3,860**; vendor kept the photo local | about 30 s | 0 bytes |
| Kreyòl notebook page, Galaxy S24 Ultra (no Gemini Nano on this phone) | Cloud | 5 lines, page total verified | about 3 s | that one photo, after consent |
| Kreyòl quick note with 2 customer names | Cloud | Names hidden before the call and restored after | about 4 s | the note with names replaced |
| Monthly record in Kreyòl | Cloud | Written from totals only | seconds | totals, never entries or names |

On-device times are on a CPU-only laptop; a GPU or a phone with AICore is faster.

## Value proposition

- **For whom:** market vendors and small shop owners in the informal economy. We start in Haiti, but the need is global: about 2 billion people worldwide work in the informal economy (ILO), and most keep their books on paper or not at all.
- **What they get:** a page of the notebook becomes checked records with no typing. Each line is verified, and so is the page total. They also see who owes them money, and at the end of the month they get a clean record to show a microlender.
- **Why on-device first:** a notebook holds income, debts and customers' names. Gemini Nano reads it on the phone, and a photo goes to the cloud only after the vendor says yes. Firestore keeps the books offline when the market has no signal.
- **Why it is sustainable:** on-device reading costs nothing per call, and there is no backend of our own, only Firebase. That keeps it free for vendors.

## The problem

Worldwide, about 2 billion people work in the informal economy (ILO). Most market vendors keep their books in a paper notebook, or not at all:
- money given on credit to neighbours gets forgotten;
- with no written history there is no microloan;
- notebooks hold private data — income, debts, customers' names — and markets often have poor signal.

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
android/   Kotlin + Jetpack Compose app (Ai.kt = hybrid routing + arithmetic check, Rules.kt = offline parser + name hiding, Repo.kt = Firestore)
client/    Web app source (ai.js = hybrid routing + checkLines, rules.js = offline parser + hideNames, store.js, app.js), bundled with esbuild into web/assets/kaye.js
web/       Static PWA served at petiht.com/kaye (landing, app, Android download page, service worker)
docs/      Screenshots and submission notes
firestore.rules
```

## Run it yourself

1. Create a Firebase project; register a Web app and an Android app (`com.petiht.kaye` + your signing SHA-256).
2. Enable Authentication (Anonymous + Email/Password), Firestore, Firebase AI Logic (Gemini Developer API), Remote Config, Analytics and App Check (reCAPTCHA Enterprise key for the web, Play Integrity for Android).
3. Paste [firestore.rules](firestore.rules) into Firestore rules.
4. Web: put your config in `client/src/firebase.js`, then `cd client && npm install && node build.mjs` and serve `web/`.
5. Android: put your values in `android/app/src/main/res/values/firebase.xml`, then `./gradlew assembleRelease` (set `KAYE_KEYSTORE` / `KAYE_KEYSTORE_PASS` to sign).

## License

Open source under the **Apache License 2.0**. See [LICENSE](LICENSE).
