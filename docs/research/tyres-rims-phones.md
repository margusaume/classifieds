# Research: listing fields + filters for Tyres, Rims, Phones (kuuluta.ee)

Date: 2026-12-04. Purpose: input for the listing form and search filters of three categories.
Sources are linked inline. Items marked **(unverified)** come from general knowledge and
could not be confirmed against a fetched page. auto24.ee returned HTTP 403 to automated
fetch, so its filter list below is from memory of the site.

---

## 1. Tyres (rehvid)

### 1.1 Size notation

`205/55 R16 91H` (with an optional `C` or `XL`):

| Part | Meaning | Field |
|---|---|---|
| 205 | width in mm | `width_mm` |
| 55 | aspect ratio (profile) = sidewall height as % of width | `profile` |
| R | radial construction (practically always R; ZR = old-style high-speed marking) | not a filter |
| 16 | rim diameter in inches | `rim_diameter_in` |
| 91 | load index (91 = 615 kg per tyre) | `load_index` |
| H | speed index (H = 210 km/h) | `speed_index` |
| C | commercial/van tyre ("205/65 R16C 107/105T", double load index) | `is_commercial` |
| XL / RF | reinforced/extra-load | `reinforced` |

Value lists for Estonia (passenger car + SUV + van) **(unverified ranges, typical market)**:

- Width (mm): 135, 145, 155, 165, 175, 185, 195, 205, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305, 315, 325, 335. Most common in EE: 185–235.
- Profile: 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85. Most common: 45–65.
- Diameter (inch): 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23. Most common: R15–R18; SUV R17–R20; van R15C–R17C.
- Van "C" sizes: 195/75 R16C, 205/65 R16C, 215/65 R16C, 225/65 R16C, 215/75 R16C, 235/65 R16C, 215/60 R17C etc.
- Load index: 60–125 (passenger ~75–105, C tyres 100–121 with dual pair like 109/107).
- Speed index: Q (160), R (170), S (180), T (190), H (210), V (240), W (270), Y (300). Nordic studded/friction tyres are typically T or R; summer H/V/W/Y.

Practical: store width/profile/diameter as separate numeric selects (filter), and render a
combined "205/55 R16" string in titles and SEO URLs. Load/speed index = optional select,
not a primary filter (buyers filter on size + season; check index on the listing).

### 1.2 Season types used in Estonia

| key | Estonian | Notes |
|---|---|---|
| `summer` | Suverehv | |
| `winter_studded` | Talverehv, naastudega (naastrehv) | allowed 15 Oct – 31 Mar only |
| `winter_friction_nordic` | Talverehv, naastudeta (lamellrehv, Põhjamaade) | soft compound, ice grip; usable year-round legally |
| `winter_friction_central` | Talverehv, naastudeta (Kesk-Euroopa) | harder, for wet/slush; still legal if it has the 3PMSF symbol, but buyers in EE avoid it — show as separate option |
| `all_season` | Lamell-/universaalrehv (all-season) | legal as winter tyre only if marked 3PMSF |

Studded tyres can also be sold as "studdable" (naastutatav) — small optional checkbox.

### 1.3 Estonian law (relevant for listings and help text)

| Rule | Value | Source |
|---|---|---|
| Studded tyres allowed | **15 October – 31 March**; in wintry road/weather conditions **1 October – 30 April** | ERR 29.03.2024 quoting the regulation ("Erandina võib talviste tee- ja ilmastikuolude esinemise korral naastrehve kasutada 1. oktoobrist kuni 30. aprillini") — https://www.err.ee/1609297662/naastrehvidega-tohib-soita-kuni-aprilli-lopuni |
| Winter tyres mandatory | **1 December – 1 March** | https://www.err.ee/1007161/kolme-aasta-parast-on-eestis-louna-euroopa-lamellrehvid-keelatud |
| Non-studded winter tyres must carry 3PMSF (three-peak mountain + snowflake); "M+S"-only no longer enough | from **1 December 2022** (transition for M+S tyres already in use) | https://www.transpordiamet.ee/en/news/changes-requirements-winter-tyres , https://www.err.ee/938636/minister-taavi-aas-kinnitas-auto-talverehvide-kasutamise-uued-nouded |
| Minimum tread depth, summer | **1.6 mm** (Transpordiamet expert recommends replacing at 2 mm) | https://www.err.ee/1609297662/naastrehvidega-tohib-soita-kuni-aprilli-lopuni |
| Minimum tread depth, winter tyres (passenger car, winter period) | **3 mm** (trucks 1.6 mm) | ERR police articles, e.g. https://www.err.ee/1609133201/puhapaevast-alates-voib-soita-naastrehvidega , https://www.err.ee/909573/ministeerium-kaalub-eesti-oludesse-mittesobivate-lamellrehvide-keeldu |
| Legal act | MKM määrus nr 42 "Mootorsõiduki ja selle haagise tehnonõuded ning nõuded varustusele" (consolidated: https://www.riigiteataja.ee/akt/124102025004 — riigiteataja blocked automated reading; confirm wording by hand before quoting in UI) | |

Product implication: show a warning on a winter-tyre listing when the lowest entered tread depth
< 3 mm ("ei vasta talveperioodi nõudele, min 3 mm"), and on summer < 1.6 mm. On a
Central-European friction or all-season listing without 3PMSF, warn that it's not a legal winter tyre.

### 1.4 Quality signals buyers check

- **Tread depth per tyre (mm)** — the single most important number. Ask 1 value per tyre (2 or 4 inputs) or min/max. New winter tyre ≈ 8–10 mm, new summer ≈ 7–8 mm. Filter on min tread.
- **DOT date code** — last 4 digits of the DOT/TIN code on one sidewall = week + year (e.g. `1023` = week 10 of 2023). Regulation 49 CFR 574.5: https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-574/section-574.5 ; explainer https://www.discounttire.com/learn/dot-tire-id . Store `production_year` (select) and optionally the raw 4-digit code. Age advice: rubber hardens with age — friction winter tyres lose grip after ~5–6 years, most makers say inspect yearly after 5 years and replace by 10 years regardless of tread (unverified, common industry guidance). Filter: "not older than year X".
- **Studs (studded only)** — % of studs remaining / missing count; protruding vs worn flat. Field `studs_condition` (all / few missing / many missing) + optional "missing studs" count.
- **Repairs / punctures** — yes/no + note.
- **Uneven wear** — inner/outer edge wear signals bad alignment; checkbox "ühtlane kulumine".
- **Quantity** — 1, 2, 4 (also 3, 5+). Filter: 4 = full set, which is what most buyers want.
- **Brand + model** — select brand (Nokian, Continental, Michelin, Bridgestone, Goodyear, Hankook, Pirelli, Gislaved, Kumho, Nexen, Toyo, Yokohama, Falken, Dunlop, Sailun, Triangle, Linglong, other), model as free text.
- **Run-flat** (RSC/ROF/SSR; BMW/Mini buyers filter on it) — checkbox.
- **EU tyre label** (Reg. (EU) 2020/740): fuel efficiency A–E, wet grip A–E, external noise dB + A–C, plus snow (3PMSF) and **ice grip** icons. Ice-grip icon is the cleanest proof of a Nordic friction tyre. For used tyres the label is rarely available; include as **optional, non-filter** fields (or skip in v1). 3PMSF and ice-grip as checkboxes are worth keeping.
- Photos buyers want: sidewall with size, DOT code close-up, tread with a depth gauge/coin, each tyre.

### 1.5 How existing sites structure it

- **auto24.ee "Rehvid ja veljed"** (403 to fetch; from memory, unverified): category Rehvid / Veljed / Rehvid koos velgedega; filters: hooaeg/tüüp (suve, talve naastudega, talve naastudeta, universaal), laius, kõrgus (profiil), diameeter, seisukord (uus/kasutatud), mustri sügavus, kogus, tootja, hind, asukoht; rims: diameeter, puurimine (PCD), laius J, ET, keskava, materjal (valu/plekk).
- **autoplius.lt padangos-ratlankiai** (fetched): categories by vehicle type (cars, moto, ATV, vans/minibus, trucks, agricultural) + rims; visible filters only price, text, seller type, listing age, photos; listing attributes: skersmuo (R16…), plotis, aukštis, būklė (nauja/naudota), **likutis %** (tread remaining as %), kiekis (4 vnt / >5), rim bolt count + PCD (100, 112, 114.3, 120), ratlankio medžiaga (lengvojo lydinio / plieniniai štampuoti), season in title (žieminės/vasarinės/universalios). https://autoplius.lt/skelbimai/padangos-ratlankiai/lengvuju-automobiliu-padangos
- **skelbiu.lt**: only generic filters (city, price, keyword, verified identity) on the category page.
- **Retail (kaup24.ee, hinnavaatlus.ee, rehvidpluss)**: width / profile / diameter as separate fields ("Rehvi laius 255mm, Rehvi profiil 45, Diameeter 18\""), season (suve/lamell/naast), brand, load + speed index, EU label, search by licence plate. https://www.hinnavaatlus.ee/products/Autokaubad/Lamellrehvid/ , https://www.rehvidpluss.com/ENG/sisu/velgede+ja+rehvide+sobivustabel
- Takeaway: Baltic classifieds mostly keep tyre attributes in text; a site with real size/season/tread/quantity filters is a differentiator.

---

## 2. Rims / wheels (veljed)

### 2.1 Fields

| Field | Notes / values |
|---|---|
| Diameter (inch) | 13–22 (common 15–19) |
| Width (J) | 5.0J – 11.0J in 0.5 steps (common 6–8.5J) |
| Bolt pattern / PCD | bolts × circle mm, see list below |
| Offset ET (mm) | −20 … +60, typical +30…+50; number input, filter as range |
| Center bore / DIA / keskava (mm) | VW/Audi/Škoda 57.1, Mercedes 66.6, BMW 72.6 (older) / 66.6 (G-series), Audi big 66.5, Toyota 60.1/54.1, Volvo & Ford 63.4, Peugeot/Citroën 65.1, Opel 65.1/56.6, Honda 64.1, Hyundai/Kia 67.1 **(unverified per model)** |
| Material | valuvelg (alloy) / plekkvelg (steel) / sepisvelg (forged) |
| Original vs aftermarket | originaal (OEM) / järelturg |
| Rim brand | OEM brand (VW, BMW…) or aftermarket (OZ, BBS, Borbet, Ronal, Alutec, Dezent, AEZ, Rial, Enkei…) |
| Fits make / model | multi-select car makes + free text models; OEM part number optional |
| With tyres? | ilma rehvideta / koos rehvidega → if with tyres, show all tyre fields |
| TPMS sensors | jah / ei |
| Quantity | 1, 2, 4, 5 |
| Colour/finish | hõbe, must, grafiit, poleeritud/kahevärviline, kroom, muu |
| Centre caps / bolts included | checkbox |

Common PCDs in Estonia (with typical makes) **(unverified per model; verify on wheel-size databases)**:

- **5x112** — VW, Audi, Škoda, Seat, Cupra, Mercedes, BMW (G-series 2017+), Mini (new)
- **5x114.3** — Toyota, Lexus, Honda, Nissan, Mazda, Hyundai, Kia, Mitsubishi, Suzuki SUV, Renault (Kadjar/Koleos), Tesla Model 3/Y
- **5x108** — Volvo, Ford (Focus/Mondeo/Kuga), Peugeot/Citroën/DS (newer), Jaguar, Land Rover Evoque, Renault (some)
- **5x120** — BMW (pre-2017), VW Transporter T5/T6, Land Rover, Tesla Model S/X
- **5x100** — VW Polo/Golf IV/Škoda Fabia (older), Subaru, Toyota (older Corolla/Prius/Auris)
- **4x100** — older small cars: Opel Corsa, Renault Clio, Toyota Yaris, Honda Jazz, VW Polo (old), Mazda 2, Hyundai i20
- **4x108** — Peugeot/Citroën (older), Ford Fiesta/Focus (older)
- **5x110** — Opel/Saab, Alfa Romeo, Jeep (Renegade/Compass)
- **5x130** — Porsche, VW Touareg I, Audi Q7 I, Mercedes Sprinter/G
- **6x139.7** — Toyota Land Cruiser/Hilux, Mitsubishi L200/Pajero, Nissan Navara
- **5x160** — Ford Transit; **5x118** — Opel Vivaro/Renault Trafic (old); **4x98** — Lada, Fiat (old)

Select list: 4x98, 4x100, 4x108, 5x98, 5x100, 5x105, 5x108, 5x110, 5x112, 5x114.3, 5x115, 5x118, 5x120, 5x127, 5x130, 5x139.7, 5x150, 5x160, 6x114.3, 6x130, 6x139.7, muu.

### 2.2 Quality / appearance signals

- **Curb rash / scratches** (äärekriimud) — none / light / heavy
- **Bent / not straight** (kõver, viskab) — yes/no; "balanced and checked" checkbox
- **Cracks / welded** (mõrad, keevitatud) — must disclose; a welded alloy is a safety issue
- **Refurbished / powder-coated** (taastatud, pulbervärvitud)
- **Corrosion** (korrosioon; esp. steel rims and alloy lip under the tyre bead)
- Photos buyers want: each rim face, inner barrel (hidden bends/welds), stamped specs on the back (J width, ET, PCD, part no.), centre bore, with tyres the sidewall + DOT.

### 2.3 How sites structure rims

- autoplius.lt: rims are a separate category; listing attributes show bolt count, PCD (100, 112, 114.3, 120), diameter, material (alloy / pressed steel), quantity.
- auto24.ee (memory): diameeter, laius (J), puurimine, ET, keskava, materjal, with/without tyres.
- Retail wheel shops add: fits make/model/year (lookup), ET range, centre bore + hub ring note, TPMS, colour.

---

## 3. Used mobile phones (mostly iPhones)

### 3.1 Model list (iPhone, still traded in 2026)

iPhone 8 / 8 Plus, X, XR, XS / XS Max, 11 / 11 Pro / 11 Pro Max, SE (2nd gen 2020), SE (3rd gen 2022),
12 mini / 12 / 12 Pro / 12 Pro Max, 13 mini / 13 / 13 Pro / 13 Pro Max, 14 / 14 Plus / 14 Pro / 14 Pro Max,
15 / 15 Plus / 15 Pro / 15 Pro Max, 16 / 16 Plus / 16 Pro / 16 Pro Max, 16e (Feb 2025),
17 / iPhone Air / 17 Pro / 17 Pro Max (Sep 2025), 17e (Mar 2026).
Storage: 64 GB, 128 GB, 256 GB, 512 GB, 1 TB, 2 TB (2 TB only 17 Pro Max). iPhone 17 line starts at 256 GB.
https://www.macrumors.com/2025/09/09/2025-iphone-lineup-storage-and-prices/
Keep the model list as a DB table (brand → model → allowed storage/colours) so new models are rows, not code.
Other brands: Samsung (Galaxy S/A/Z), Google Pixel, Xiaomi/Redmi/POCO, OnePlus, Motorola, Nothing, Huawei, Honor, other.

### 3.2 Condition grading (reference models)

- **Back Market**: Premium / Excellent / Good / Fair. All 100% functional; grades differ cosmetically. Battery ≥80 % for Excellent/Good/Fair, ≥90 % and only genuine parts for Premium. https://www.backmarket.co.uk/en-gb/c/smartphone-guides/what-are-back-market-phone-grades , https://pro.backmarket.com/pages/grading
- **Swappa**: New / Mint (no wear) / Good (minor wear) / Fair (noticeable wear). Listing must be fully functional, no cracked glass, no water damage, clean IMEI, hardware and software IMEI match, no activation lock, not financed. https://swappa.com/faq/marketplace/condition-requirements , https://swappa.com/faq/help/listing-device-criteria
- **Proposal for kuuluta.ee** (private sellers, so add a "broken" grade):
  `new` Uus (avamata) · `like_new` Nagu uus (kasutusjälgi pole) · `good` Hea (väikesed kriimud) · `fair` Rahuldav (selged kasutusjäljed) · `damaged` Vigane / osadeks (crack, faulty).

### 3.3 Fields buyers filter on / check

- Brand, model, storage, colour, condition grade, price, location — **filters**.
- **Battery health %** (Settings → Battery → Battery Health) — number; filter "≥ 80 / ≥ 85 / ≥ 90".
- **Find My / Activation Lock off** — required confirmation checkbox; listing cannot be published without it (Swappa-style rule).
- **Network lock** — rare in EE; select "lukustamata / operaatori lukus".
- **Warranty remaining** — until date (Apple 1 yr + EU 2-yr seller guarantee only applies to traders); optional date.
- **Box / charger / receipt** — checkboxes (receipt = proof of ownership, important).
- **Repairs / non-genuine parts** — iOS Settings → General → About → *Parts and Service History* shows Genuine / **Unknown Part** (non-genuine, unverified or modified) / Used (iPhone 15+, iOS 18+) for battery, display, camera, logic board. https://support.apple.com/en-us/102658 . Field: "parandatud" + multi-select of replaced parts + "Unknown Part message" yes/no.
- **Screen / back glass damage** — none / scratches / cracked.
- **Face ID / Touch ID works** — yes/no (common failure after third-party repair).
- **IMEI** — private field (not shown publicly; at most the last 4 digits), used for checks.
- **Dual SIM / eSIM-only** — iPhone 17 / Air in some markets are eSIM-only; EU models keep a SIM tray for most models (verify per model before using as filter).

### 3.4 Fraud patterns and checks

- **Stolen phones**: sold cheap, blacklisted after the owner reports to the operator; owner can lock the iPhone remotely via Find My. Estonian consumer advice: have the seller remove Find My and erase the phone in front of you before paying. https://www.am.ee/print/pdf/node/6661
- **iCloud/Activation Lock**: phone is wiped but still bound to the seller's Apple ID → unusable. Apple removed its public Activation Lock checker in Jan 2017; there is **no official remote check** — only on the device itself. https://www.macrumors.com/2017/01/29/apple-removes-activation-lock-status-checker/
- **Reverse lock scam**: buyer told to sign in with the seller's Apple ID; scammer later puts it in Lost Mode and demands money.
- **Fake/replica iPhones** (Android with iOS skin): check Settings → General → About model number, IMEI matches the SIM tray/box, Apple's coverage check https://checkcoverage.apple.com (serial must exist and match model).
- **Payment scams**: fake bank-transfer screenshots, fake "courier/safe payment" links (the classic Kuldne Börs / okidoki phishing pattern), sellers asking for prepayment for shipped phones. Mitigation: meet in person, pay after checking, never click payment links in chat.
- **IMEI blacklist**: GSMA Device Check is the global operator lost/stolen database; consumer and API access exists via GSMA and licensed partners, but current free consumer access for EE is unconfirmed (API is commercial). https://www.gsma.com/services/tac/about-device-check/ , https://devicecheck.gsma.com/rtlapp/faqs/ . imei.info / Swappa IMEI check are free third-party lookups (coverage of EE operators unknown).
- **What the marketplace can do automatically**:
  1. Validate IMEI format + Luhn check digit; check the TAC (first 8 digits) matches the chosen model (TAC table from GSMA is licensed; a community TAC list works for top models).
  2. Prevent duplicate IMEIs across active listings (same phone listed twice = red flag).
  3. Optional paid GSMA Device Check API call → show "IMEI ei ole kadunuks/varastatuks märgitud" badge.
  4. Mandatory "Find My on välja lülitatud" confirmation + help text; show a buyer checklist on every phone listing.
  5. Price-anomaly flag (e.g. < 50 % of median for that model+storage).
  6. Block payment links / external URLs in chat for this category.

### 3.5 How other sites structure phone listings

- **Swappa**: model page → filters: carrier, storage, colour, condition (New/Mint/Good/Fair), price; each listing has verified IMEI, battery %, photos with a seller ID note.
- **Back Market / Refurbed**: model → storage → colour → grade (Fair/Good/Excellent/Premium), battery option ("new battery" add-on), SIM type.
- **Kleinanzeigen**: category Handy & Telefon → brand (Apple, Samsung…) → condition (Neu / Sehr gut / Gut / In Ordnung / Defekt) **(unverified exact labels)**; rest in free text.
- **okidoki / skelbiu**: brand/model category tree + price + condition (uus/kasutatud); storage, battery, colour in free text only **(unverified)**. → Again a gap kuuluta.ee can fill.

---

## 4. Ready-to-implement field spec

Type legend: `select`, `multiselect`, `number`, `text`, `bool`, `date`. "Filter" = exposed in search.

### 4.1 Category `tyres` (Rehvid)

| key | Estonian label | type | options / range | required | filter |
|---|---|---|---|---|---|
| condition | Seisukord | select | new=Uus, used=Kasutatud | yes | yes |
| season | Hooaeg / tüüp | select | summer=Suverehv, winter_studded=Talverehv naastudega, winter_friction_nordic=Talverehv naastudeta (Põhjamaade lamell), winter_friction_central=Talverehv naastudeta (Kesk-Euroopa), all_season=Universaalrehv | yes | yes |
| vehicle_type | Sõiduki tüüp | select | car=Sõiduauto, suv=Maastur/SUV, van=Kaubik (C), moto=Mootorratas, other=Muu | yes | yes |
| width_mm | Laius (mm) | select | 125–355 step 10 (125,135,…,355) + 30/31/33 x for LT | yes | yes |
| profile | Profiil (kõrgus %) | select | 25–85 step 5 | yes | yes |
| rim_diameter_in | Diameeter (tolli) | select | 12–24 | yes | yes |
| is_commercial | C-rehv (kaubiku) | bool | | no | yes |
| load_index | Koormusindeks | number | 60–130 (C: second value optional) | no | no |
| speed_index | Kiirusindeks | select | Q,R,S,T,H,V,W,Y,ZR | no | no |
| reinforced | Tugevdatud (XL) | bool | | no | no |
| run_flat | Run-flat | bool | | no | yes |
| quantity | Kogus | select | 1,2,3,4,5+ | yes | yes |
| brand | Tootja | select | Nokian, Continental, Michelin, Bridgestone, Goodyear, Hankook, Pirelli, Gislaved, Kumho, Nexen, Toyo, Yokohama, Dunlop, Falken, Sailun, Linglong, Triangle, Muu | yes | yes |
| model | Mudel | text | max 60 | no | no (text search) |
| tread_depth_mm | Mustri sügavus (mm), iga rehv | number[] | 0–12 step 0.5, one per tyre; store min + max | yes if used | yes (min) |
| production_year | Valmistamisaasta (DOT) | select | current year … current−15 | yes if used | yes ("mitte vanem kui") |
| dot_code | DOT kood (4 numbrit) | text | regex `^\d{4}$` (WWYY) → derive year | no | no |
| studs_condition | Naastude seisukord | select | all=Kõik alles, few_missing=Mõni puudu, many_missing=Palju puudu | yes if studded | no |
| missing_studs | Puuduvaid naaste (tk) | number | 0–200 | no | no |
| marking_3pmsf | 3PMSF (lumehelbe) märgis | bool | | no (prompt for winter/all-season) | yes |
| ice_grip | Jäähaarduvuse märgis | bool | | no | no |
| repaired | Parandatud / paigatud | bool | + note | yes if used | no |
| even_wear | Kulumine ühtlane | bool | | no | no |
| eu_fuel / eu_wet / eu_noise_db | EU märgis: kütus / märghaardumine / müra dB | select/select/number | A–E / A–E / 60–80 | no | no |
| price | Hind (€) | number | per set; plus `price_unit` = komplekt/tk | yes | yes |
| location | Asukoht | select | maakond + linn | yes | yes |

Validation hints: season=winter_* and min(tread) < 3 → warning; summer and min(tread) < 1.6 → warning;
winter_friction/all_season and !marking_3pmsf → "pole talverehvina lubatud" note.

### 4.2 Category `rims` (Veljed; also "Rehvid koos velgedega")

| key | Estonian label | type | options / range | required | filter |
|---|---|---|---|---|---|
| condition | Seisukord | select | new=Uus, used=Kasutatud | yes | yes |
| with_tyres | Rehvidega | select | no=Ilma rehvideta, yes=Koos rehvidega (→ show all tyre fields) | yes | yes |
| diameter_in | Diameeter (tolli) | select | 13–22 | yes | yes |
| width_j | Laius (J) | select | 4.5–12.0 step 0.5 | no | yes |
| pcd | Puurimine (PCD) | select | 4x98, 4x100, 4x108, 5x98, 5x100, 5x105, 5x108, 5x110, 5x112, 5x114.3, 5x115, 5x118, 5x120, 5x127, 5x130, 5x139.7, 5x150, 5x160, 6x114.3, 6x130, 6x139.7, Muu | yes | yes |
| offset_et | ET / sissepress (mm) | number | −50…+70 | no | yes (range) |
| center_bore_mm | Keskava (mm) | number | 50.0–110.0 step 0.1 | no | yes |
| material | Materjal | select | alloy=Valuvelg, steel=Plekkvelg, forged=Sepisvelg | yes | yes |
| origin | Päritolu | select | oem=Originaal, aftermarket=Järelturg | no | yes |
| rim_brand | Velje tootja | select | OEM makes + OZ, BBS, Borbet, Ronal, Alutec, Dezent, AEZ, Rial, Enkei, MAK, Muu | no | yes |
| fits_make | Sobib margile | multiselect | car make list | no | yes |
| fits_model | Sobib mudelile | text | free text / OEM part no. | no | no (text search) |
| quantity | Kogus | select | 1,2,4,5 | yes | yes |
| tpms | Rõhuandurid (TPMS) | bool | | no | yes |
| colour | Värv | select | hõbe, must, grafiit/hall, poleeritud/kahevärviline, kroom, valge, muu | no | yes |
| curb_rash | Äärekriimud | select | none=Puuduvad, light=Väikesed, heavy=Suured | yes if used | no |
| bent | Kõver / viskab | bool | | yes if used | no |
| cracked_welded | Mõrad / keevitatud | bool | | yes if used | no |
| refurbished | Taastatud / pulbervärvitud | bool | | no | no |
| corrosion | Korrosioon | select | none, light, heavy | no | no |
| caps_bolts | Kapslid / poldid kaasas | bool | | no | no |
| price, location | as tyres | | | yes | yes |

Photo prompt: each rim face, inner barrel, back side stamping (J / ET / PCD), and tyre DOT if with tyres.

### 4.3 Category `phones` (Mobiiltelefonid)

| key | Estonian label | type | options / range | required | filter |
|---|---|---|---|---|---|
| brand | Tootja | select | Apple, Samsung, Google, Xiaomi, OnePlus, Motorola, Nothing, Huawei, Honor, Sony, Nokia, Muu | yes | yes |
| model | Mudel | select (dependent on brand; DB table) | iPhone 8 … iPhone 17 Pro Max, Air, 16e, 17e (see 3.1) | yes | yes |
| storage_gb | Mälu | select | 32, 64, 128, 256, 512, 1024, 2048 (limited by model) | yes | yes |
| colour | Värv | select (by model) or text | | no | yes |
| condition | Seisukord | select | new=Uus (avamata), like_new=Nagu uus, good=Hea, fair=Rahuldav, damaged=Vigane / osadeks | yes | yes |
| battery_health | Aku seisukord (%) | number | 50–100 | yes for Apple, else no | yes (≥80/≥85/≥90) |
| find_my_off | Find My / iCloud lukk eemaldatud | bool (must be true to publish, except `damaged` "osadeks") | | yes | no |
| network_lock | Operaatori lukk | select | unlocked=Lukustamata, locked=Lukus | yes | yes |
| screen_damage | Ekraan | select | none=Terve, scratches=Kriimud, cracked=Katki | yes | yes |
| back_damage | Tagakaas / raam | select | none=Terve, scratches=Kriimud, cracked=Katki | yes | no |
| face_id_ok | Face ID / Touch ID töötab | bool | | yes | no |
| repaired | Parandatud | bool | | yes | yes |
| replaced_parts | Vahetatud osad | multiselect | battery=Aku, display=Ekraan, camera=Kaamera, back=Tagakaas, other=Muu | if repaired | no |
| unknown_part_msg | "Unknown Part" teade iOS-is | bool | | if Apple & repaired | no |
| warranty_until | Garantii kuni | date | | no | yes ("garantiiga") |
| box | Originaalkarp | bool | | no | no |
| charger_cable | Laadija / kaabel | bool | | no | no |
| receipt | Ostutšekk olemas | bool | | no | yes |
| dual_sim_esim | SIM | select | sim+esim, esim_only, dual_sim | no | no |
| imei | IMEI (ei avaldata) | text | 15 digits, Luhn-valid, unique among active listings | yes | no (private) |
| price, location | Hind / Asukoht | number / select | | yes | yes |

Automatic checks on submit: IMEI Luhn + TAC↔model match, duplicate-IMEI block, price-anomaly flag,
mandatory Find My confirmation, optional GSMA Device Check badge (paid API, phase 2),
buyer safety box on every phone listing (meet in person, check Settings → About + Parts and Service History,
watch seller sign out of Apple ID and erase, never pay via a link sent in chat).
