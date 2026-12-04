# Safe payment / escrow for kuuluta.ee — research notes

Researched 2026-12-04. Scope: C2C deals in tyres, rims and used phones. Most deals are **face-to-face**
(buyer meets seller, checks the item, takes it). Some go through parcel lockers (Omniva / DPD / SmartPosti).

Many providers do not publish prices. Where a number comes from a third party or an example, it says so.
Confirm every fee in the contract before launch.

---

## 1. Recommendation (TL;DR)

**MVP: Trustap.** It is the only provider found that has a ready **face-to-face** escrow flow (pay in app →
meet → confirm handover → short complaint window → payout). kuuluta.ee never holds the money, so no licence
is needed. Trustap supports Estonian sellers and charges nothing to integrate. The buyer pays the fee.

**Plan B: Stripe Connect** (Express accounts, separate charges and transfers, manual payouts). More control
over the UX, but we must build the handover-code logic, refunds and disputes ourselves. Stripe says plainly
that it does **not** provide escrow. Fees: about 1.5% + €0.25 per EEA card, plus €2 per active seller per
month and 0.25% + €0.10 per payout.

**Do not** take buyer money into the company's own LHV/Swedbank account and pay sellers later. That is a
regulated payment service (see §3).

**Later (watch):** MakeCommerce (Maksekeskus) marketplace payouts. This is an Estonian licensed PI with
pangalink and seller payouts the platform triggers, for €100/month plus an agreed per-transaction fee. It is
"not available yet". Montonio + ComplyPay is an option too.

### Proposed UX (same for Trustap or Stripe)

**Face-to-face**
1. Buyer taps **"Maksa turvaliselt"** on the listing. The price is agreed in chat first, or the seller sends an
   offer. The buyer pays by card, Apple Pay or Google Pay. The money is held by the PSP.
2. Seller sees **"Makstud — raha hoiul"**. Both get the meeting details in chat.
3. Buyer gets a **6-digit code + QR** (the eBay "local pickup" pattern; see §4).
4. At the meeting the buyer checks the item (phone IMEI / iCloud lock / battery; tyre DOT date and tread).
   If it is OK, the buyer shows the code and the seller enters or scans it. With Trustap this calls
   *confirm handover*. If it is not OK, the buyer taps **"Ei sobi"**, the deal is cancelled and the buyer is
   refunded.
5. A short complaint window follows (Trustap default 24 h). After it, the money is released to the seller's
   IBAN.
6. Rule: **never hand over the item without the code, never show the code before checking the item.**

**Parcel locker**
1. Buyer pays and the money is held. The seller ships with the tracking number entered.
2. When the parcel is picked up from the locker, the buyer has **N days (suggest 2–3)** to confirm or open a
   dispute. With no action, the money is released automatically.
3. In a dispute the money stays held. The item is returned, then the buyer is refunded (PSP or Trustap
   mediation).

---

## 2. Provider comparison

| Provider | Face-to-face flow | Fees (published / reported) | Monthly / minimum | Seller KYC | Pangalink | Fit for MVP |
|---|---|---|---|---|---|---|
| **Trustap** | **Yes, native** (deposit/payment → handover confirm → complaint period) | Buyer "Buyer Protection Fee" + optional seller fee, set per platform (examples 2–5%). €50 chargeback fee. 1.5% cross-region fee. Free to integrate. | None stated for API integration (Sharetribe lists older SaaS plans from $50/mo) | Seller verifies with Trustap/Stripe before payout; can list before KYC | No (cards, wallets, some bank transfer) | **Best** |
| **Stripe Connect** | DIY (manual payouts, hold ≤ 90 days) | 1.5% + €0.25 standard EEA card; €2 / active account / month + 0.25% + €0.10 per payout | None | Express onboarding (ID, IBAN) | No | Good, more dev work |
| **Mangopay** | DIY (wallets, "unlimited escrow") | Custom contract only; older figures from 1.4% + €0.25, platform fee from €249/mo | Setup fee + monthly reported | Full KYC (ID etc.) | No | Too heavy for few deals |
| **Lemonway** | DIY (wallets) | "Standard offer" card from 1.10% + €0.25; third-party: €5,490 setup + €840/mo | High | Full KYC | Unknown | No |
| **Adyen for Platforms** | DIY | Interchange++; monthly invoice minimum | Minimum not published | Full KYC | Some | No (enterprise) |
| **PayPal Commerce Platform** | DIY, delayed disbursement ≤ 28 days | ~3.49% + fixed (US), +1.5% intl | Approval; low volume often refused | PayPal account | No | No |
| **Montonio** | No escrow itself; marketplaces go through **ComplyPay** (Danish PI) or a legal opinion/licence | On request | On request | ComplyPay | **Yes** | Later |
| **MakeCommerce** (Maksekeskus) | Platform-triggered payouts (hold until trigger) | €100/mo + agreed per-transaction fee | €100/mo | **Platform does seller KYC** | **Yes** | **Not live yet** |
| **EveryPay (EE) / LHV** | No marketplace or escrow product found | n/a | n/a | n/a | Yes | No |
| **Paysera Escrow** | Manual 3-party agreement per deal | 0.5%, **min €100** per deal | — | Both must be Paysera clients | — | No (one-off big deals) |
| **Revolut Business** | No escrow or split product found | n/a | — | — | — | No |
| **Kevin.** | — | — | — | — | — | **Dead**: licence revoked 24.07.2024, insolvent 09.2024 |
| **Escrow.com** | Manual, US-centric | 2.6% (min $50) + 3.05% card fee | — | Full | No | No |

### 2.1 Trustap (Ireland)
- **Face-to-face flow** (API lifecycle): `created` → `joined` → buyer pays (deposit) → `deposit_paid` →
  seller accepts → awaiting handover → `buyer_handover_confirmed` / `seller_handover_confirmed` →
  complaint period → `funds_released`, or `complained` → arbitration (release to buyer, seller or split).
  Cancel after payment → automatic refund, usually within 1 h.
  https://docs.trustap.com/docs/guides/transactions/face-to-face/face-to-face-lifecycle
- **Handover / complaint window:** Terms: for non-shipped items either party can confirm handover. Trustap
  can confirm it if a party has been unresponsive for 48 h+. The buyer then has **24 h** to complain.
  Integrating platforms may set different periods. https://www.trustap.com/terms
  (Preloved, a UK Trustap partner, describes a **1 h** face-to-face complaint window and a deposit-then-balance
  flow:
  https://www.preloved.co.uk/blog/buying-advice/what-is-trustap-for-the-buyer-and-the-seller-benefits/)
- **No built-in "handover code"** in the docs. We build the code/QR ourselves and call the confirm-handover
  endpoint when the seller enters a valid code. Note: `POST /v2/transactions/{id}/confirm_handover` is marked
  deprecated in the v2 docs, so check the current F2F handover endpoint
  (https://docs.trustap.com/apis/openapi/f2f-handover).
- **Fees:** set by "charge config" per platform, as buyer % / flat and seller % / flat per currency and payment
  method. EUR examples in the docs: buyer 2% + seller 1%, buyer 3% + seller 3%, and others.
  https://docs.trustap.com/docs/guides/charge-config. Docs example: buyer fee 1050 on a 20000 transaction
  (5.25%), seller 0. https://docs.trustap.com/docs/concepts/pricing. "Trustap does not charge third-party
  clients to integrate" (pricing page). Platforms can add **their own commission** (percentage or flat, buyer
  and/or seller), paid out at agreed intervals. Preloved users: **free for sellers, buyer pays 2–4%**.
  Terms: international fee 1.5% (cross-region), **chargeback fee €50**, Buyer Protection Fee non-refundable.
  https://www.trustap.com/terms
  Sharetribe reports plan pricing (Basic 5% + $0.40, from $50/mo + $249 onboarding, etc.). This seems to be
  Trustap's SaaS/no-code offer and conflicts with "free to integrate". **Ask Trustap.**
  https://www.sharetribe.com/academy/marketplace-payments/trustap-overview/
- **Licensing:** Trustap Ltd (IE, reg. 614918) is not itself licensed. Funds sit in the "Trustap Vault", a
  Stripe account, and **Stripe is the authorised payment institution**. Funds are safeguarded even if Trustap
  goes insolvent. ADR: Irish FSPO. https://www.trustap.com/terms
- **Countries:** **Estonia (EE) is a supported seller country**, along with LV, LT, FI and the other EUR
  countries. https://docs.trustap.com/docs/guides/currencies
- **Payment methods:** cards, Apple Pay, Google Pay, iDEAL, Klarna, BACS/ACH, UK open banking. **No Estonian
  pangalink.** (Sharetribe overview)
- **Seller KYC:** the seller can list and transact first and must verify before payout. Requirements vary by
  country (Sharetribe; Terms).
- **Baltic users:** none found.
- **Integration effort:** REST API with guest buyers/sellers for marketplaces, plus an integration
  specialist. Estimate **~1–2 weeks** for the F2F flow + webhooks + our code screen.

### 2.2 Stripe Connect
- **Not escrow:** "Escrow has a precise legal definition, and Stripe doesn't provide escrow services or
  support escrow accounts. However, you can control payout timing through manual payouts". Hold limit:
  **90 days** (all countries except US/TH). https://docs.stripe.com/connect/manual-payouts
- The legal point that matters: the platform never possesses the funds. Stripe (EMI) holds them for the
  seller, so the platform needs no licence.
  https://stripe.com/en-cz/guides/how-psd2-impacts-marketplaces-and-platforms
- **Pattern:** separate charges and transfers (charge on platform → `transfer` to seller with
  `source_transaction` after handover), or destination charge + manual payouts. With separate charges the
  **platform is debited for disputes and negative balances**.
  https://docs.stripe.com/connect/separate-charges-and-transfers
- **Fees (EE):** 1.5% + €0.25 standard EEA card, 2.8% + €0.25 premium EEA card, 3.15% + €0.25 international.
  https://stripe.com/ee/pricing. Connect "you handle pricing": **€2 per monthly active account**, **0.25% +
  €0.10 per payout**. https://stripe.com/ee/connect/pricing
  Example: €200 phone ≈ €3.25 card + €0.60 payout + €2 account ≈ **€5.85 (~2.9%)**, which the platform can
  pass to the buyer as a fee.
- **KYC:** Express onboarding hosted by Stripe (ID, DOB, address, IBAN). This is friction for one-off private
  sellers.
- **Effort:** ~2–3 weeks: onboarding, webhooks, hold/release, refunds, dispute handling.

### 2.3 Mangopay (Luxembourg EMI, CSSF)
- Escrow wallets ("unlimited escrow"), payouts from €0.20. Pricing only by custom contract, falling with
  volume. https://mangopay.com/pricing. Older public figures: from 1.4% + €0.25, platform fee from €249/mo,
  setup fee. https://www.sharetribe.com/academy/marketplace-payments/mangopay-overview
- Full seller KYC (ID, address, tax ID). Too heavy and costly for a low-volume MVP.

### 2.4 Lemonway (France, PI/EMI)
- Personalised marketplace pricing. https://lemonway.com/en/pricing-marketplace. Third-party listing: €5,490
  setup, €840/mo support, KYC €0.40 per individual per month (unverified).
  https://www.capterra.com/p/10007752/Lemonway/. Crowdfunding minimum €1,900/mo
  (https://lemonway.com/en/pricing-crowdfunding). **Not viable** at our volume.

### 2.5 Adyen for Platforms
- Interchange++ with a monthly invoice minimum that is not published. NerdWallet: "may not be the most
  affordable solution for low-volume merchants".
  https://www.nerdwallet.com/business/software/learn/adyen ;
  https://docs.adyen.com/platforms/reports-and-fees. Enterprise-oriented. **No.**

### 2.6 PayPal (Commerce Platform / marketplaces)
- Requires approval, and low-volume platforms are often refused. Delayed disbursement **max 28 days**.
  ~3.49% + fixed (US) +1.5% international.
  https://www.sharetribe.com/academy/marketplace-payments/paypal-for-marketplaces-overview/
- Plain PayPal Goods & Services: **items collected in person are excluded from "Item Not Received"
  protection** (except PayPal QR-code purchases; SNAD claims still possible).
  https://www.paypal.com/be/legalhub/buyer-protection

### 2.7 Montonio (Estonia)
- Marketplaces go through extra review. "Licensing is required because marketplaces mediate third-party
  funds". This needs a law-firm legal opinion or a PSD2 licence, **or ComplyPay** (Danish PI, FTID 22043),
  which "can exempt you from licensing requirements". Refundable bank payments and Adyen cards are **not
  available** to marketplace merchants.
  https://help.montonio.com/en/articles/644498-montonio-payment-solution-for-marketplace-platforms ;
  https://www.montonio.com/blog/complypay-automated-payouts-and-compliance-for-platforms
- Pricing on request. Good later for pangalink, but there is no F2F handover product.

### 2.8 MakeCommerce / Maksekeskus (Estonia)
- "Marketplace platform payments": split to verified sellers over SEPA. **The payout is not created until the
  platform triggers it**, which effectively holds the money. MakeCommerce collects and pays out as a licensed
  PI, and the platform never holds funds. **The platform does the seller KYC.** €100/month + individually
  agreed per-transaction fee. **Status: "not available yet"**, waitlist.
  https://makecommerce.net/service/marketplace-platform-payments/

### 2.9 EveryPay / LHV
- No marketplace, split or escrow product found for Estonian EveryPay (every-pay.com). "EveryPay Link"
  marketplace results refer to a **different, Greek EveryPay** (everypay.gr). LHV has no escrow product for
  platforms. **No.**

### 2.10 Paysera (Lithuania)
- Real escrow, but a **manual trilateral agreement per deal**. Both parties must be Paysera clients. Fee
  **0.5%, minimum €100** (goods/services), €100 to change an agreement.
  https://www.paysera.lt/v2/en-LT/fees/escrow ; https://www.paysera.lt/v2/en-LT/escrow.
  Fine for a car, **useless for €80 rims**.

### 2.11 Revolut Business
- Payouts API (bulk payouts) and a merchant account, but **no escrow, split or marketplace product**.
  https://developer.revolut.com/docs/guides/manage-accounts/use-cases/payouts-automation

### 2.12 Kevin.
- Bank of Lithuania **revoked its licence on 24.07.2024**. Declared insolvent 09.2024. **Do not use.**
  https://www.lb.lt/en/frd/listing_sanctions?entity_type=100006 ;
  https://thepaypers.com/online-mobile-banking/fintech-kevin-declared-insolvent-by-vilnius-court--1270216

### 2.13 Escrow.com
- 2.6% (min $50) for up to $5k, plus 3.05% for card/PayPal funding. Manual and US-centric.
  https://www.escrow.com/fee-calculator. **No.**

---

## 3. Legal

### 3.1 Can kuuluta.ee hold buyer money itself? **No, use a licensed provider.**
- PSD2 Art. 3(b) excludes only payments "through a commercial agent authorised via an agreement to negotiate
  or conclude the sale or purchase of goods or services on behalf of **only the payer or only the payee**".
  Recital 11 says platforms acting for both sides are excluded only if they never possess or control client
  funds. https://eur-lex.europa.eu/eli/dir/2015/2366/oj
- An escrow-holding marketplace acts for both buyer and seller and possesses the funds, so the exclusion does
  not apply. Holding funds before forwarding them may be money remittance or execution of payment
  transactions. https://www.cliffordchance.com/content/dam/cliffordchance/briefings/2017/11/impact-of-psd2-on-online-marketplaces-operating-in-europe.pdf
- Stripe's summary: if the platform takes buyer funds and passes them on, "it will have to obtain a payments
  license". https://stripe.com/en-cz/guides/how-psd2-impacts-marketplaces-and-platforms
- **PSD3 / PSR:** provisional political agreement on **27.11.2025**. The commercial agent exclusion is
  **narrowed further**: one side only, and that party needs a real margin to negotiate or conclude the sale.
  The EBA will issue guidelines. The exclusion will be usable by platforms "only in very limited
  circumstances".
  https://www.freshfields.com/en/our-thinking/blogs/risk-and-compliance/psd3-psr-what-the-eus-new-payments-rules-mean-for-your-business-102mrom ;
  https://stripe.com/en-be/guides/what-platforms-and-marketplaces-can-expect-from-psd3 ;
  https://www.nortonrosefulbright.com/en/knowledge/publications/cedd39c6/psd3-and-psr-from-provisional-agreement-to-2026-readiness
- **Estonia:** payment services need a licence from **Finantsinspektsioon** under the Payment Institutions and
  E-money Institutions Act (Makseasutuste ja e-raha asutuste seadus).
  https://www.fi.ee/en/payment-and-e-money-services ;
  https://www.riigiteataja.ee/en/eli/ee/Riigikogu/act/503032026001/consolide. Montonio applies the same rule
  in practice and asks marketplaces for a licence, a legal opinion or ComplyPay (§2.7). No Estonian
  guidance specific to marketplaces was found.
- **Conclusion:** money must flow buyer → licensed provider (Stripe / Trustap-via-Stripe / MakeCommerce /
  ComplyPay) → seller. kuuluta.ee only sends instructions (release / refund). This is not legal advice; for
  certainty, ask a fintech lawyer for a one-page opinion before scaling.

### 3.2 DAC7
- Today, a pure classifieds site is **outside DAC7**. Platforms that only allow listing or advertising are
  excluded, and consideration is reportable only if the operator knows it or can reasonably know it.
  https://www.fu.gov.si/fileadmin/Internet/Nadzor/Podrocja/DAC7/Opis/OECD_MRDP_FAQ.pdf ;
  https://www.belastingdienst.nl/wps/wcm/connect/en/business/content/information-for-platform-operators-dac7
- **Once kuuluta.ee processes payments, it knows the consideration** and becomes a reporting platform
  operator. It must collect seller data (name, address, DOB / personal code, TIN, IBAN) and report to
  **EMTA** each year, including a nil return. Estonian exemption: a seller with **< 30 sales and ≤ €2,000**
  in the year is not reported.
  https://emta.ee/en/business-client/taxes-and-payment/tax-returns-exchange-information/tax-information-exchange/questions-and-answers
  (same rule on Yaga.ee: https://support.yaga.ee/hc/en-ee/articles/22780516303517-What-is-DAC7-directive)
- Practical step: use the PSP's KYC data (Stripe / Trustap / ComplyPay offer DAC7 data or reports) and
  register with EMTA as a platform operator before the first reportable year.

---

## 4. How others do face-to-face safe payment

| Marketplace | In-person safe payment? | How |
|---|---|---|
| **eBay** (UK/AU) | **Yes, the pattern to copy** | Buyer pays at checkout, choosing "collection in person", and gets a **QR or 6-digit code**. The buyer inspects, then shows the code; the **seller scans or enters it** and the order becomes "Collected". Funds come ~48 h later. No code = seller unprotected. https://www.ebay.co.uk/help/selling/posting-items/setting-postage-options/local-pickup?id=4181 |
| **Leboncoin** (FR) | Yes | "Paiement sécurisé" for **remise en main propre or delivery**. Leboncoin holds the money, and the seller is paid only after the buyer confirms the item is OK. Buyer fee 4%, min €0.99 (per users quoting the T&Cs). Cars: "Pack Sérénité", where funds are released at key handover. https://www.leboncoin.fr/paiement-securise-livraison ; https://www.leboncoin.fr/service/pack-serenite ; https://forum.quechoisir.org/post1237302.html |
| **Wallapop** (ES) | Partly | "En persona" delivery option with in-app payment (Bizum) via a QR code. Protection is clear only for shipped deals ("Wallapop Envíos"). https://es.wallapop.com/envios-wallapop ; https://www.tuexperto.com/?p=842280 |
| **Kleinanzeigen** (DE) | **No** | "Sicher bezahlen" (buyer fee ~€0.35–0.50 + 4.5%) **does not cover pickup** ("gilt nicht bei Abholung"). https://www.pcwelt.de/article/1190454/ebay-kleinanzeigen-bezahlen-wird-ab-sofort-sicherer-teilweise.html ; https://www.monsterdealz.de/magazin/kleinanzeigen-sicher-bezahlen |
| **Vinted** | **No** | Protection only via "Buy now" + shipping. Offline or in-person deals are "at your own risk". https://www.vinted.com/help/550 ; https://www.vinted.co.uk/help/82-buying-safely |
| **Tori.fi** (FI) | Shipping only | ToriDiili = safe payment + Posti delivery (service fee per deal). Pickup deals are outside it. https://nordvpn.com/fi/blog/toridiili-huijaus/ ; https://www.posti.fi/en/latest-news-at-posti/20251003-selling-on-tori-is-now-even-easier-send-your-parcel-directly-from-a-parcel-locker |
| **Blocket** (SE) | Shipping only (as found) | Blocketpaketet: buyer pays, then has 24 h after pickup at the agent to approve. No in-person code flow found. https://www.sweclockers.com/forum/post/21149533 |
| **Preloved** (UK, uses Trustap) | **Yes** | Deposit into the Trustap Hold → meet → agree the final price → pay the balance → handover → 1 h complaint window → payout. https://www.preloved.co.uk/blog/buying-advice/what-is-trustap-for-the-buyer-and-the-seller-benefits/ |
| **Facebook Marketplace** | No in-app escrow for local deals (not verified with a source) | Cash, bank transfer or MobilePay off-platform. |

**Takeaway:** most big classifieds sites protect only shipped deals. The proven in-person pattern is
**eBay's code-at-handover**, which Trustap's API flow (Preloved) or Stripe manual payouts can support.

---

## 5. What the owner must do (Trustap path)

1. **Contact Trustap** (solutions@trustap.com / integration specialist): describe an Estonian C2C classifieds
   site with mainly face-to-face deals, EUR, and a few deals per month.
2. **Ask:** EUR face-to-face charge config (buyer % / seller %), any monthly or onboarding fee (Sharetribe
   lists plans, while docs say integration is free), whether the complaint window can be set to e.g. 1 h for
   face-to-face and 3 days for lockers, our commission, whether the fee label can say "Turvamakse tasu", and
   whether Estonian-language UI or emails are available.
3. **Sign** the platform agreement. Trustap does KYC on **the operating company (OÜ)**: registry extract, UBO, ID
   of the board member, website with T&Cs. **Get sandbox keys.**
4. **Update kuuluta.ee T&Cs and privacy policy**: Trustap/Stripe processes payments; the handover-code rules;
   the complaint window.
5. **Sellers:** at first payout, the seller verifies with Trustap (ID + IBAN). Buyers need no KYC.
6. **DAC7:** once payments are live, register with EMTA as a platform operator and file the yearly return.

*Stripe path instead:* open a Stripe account for the company, enable Connect (platform/marketplace, Express
accounts), pass Stripe's platform review, and build the hold/release logic. Same T&C and DAC7 steps.
