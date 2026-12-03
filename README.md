# CijferReveal

Kies **Stadionopening** om het cijfer eerst op de 3D-kaart te zien. Met **Direct tonen** sla je de animatie over.

De universele extensie ondersteunt Chromium en Firefox. GitHub Releases biedt de broncode en lokale installatiepakketten. De browserwinkels verzorgen winkelupdates.

CijferReveal geeft je SOMtoday- of Magister-cijfers één voor één vrij met een korte animatie en geluid. Het echte resultaat verandert niet. Vanaf 0.3.0 ondersteunt één universele extensie beide schoolomgevingen. Het lokale pakket heet CijferReveal-Universal.zip.

## Installeren

Dit werkt op een computer met Chrome, Edge, Brave of Helium.

1. Gebruik **CijferReveal-Universal.zip** uit de lokale build om te testen. Gebruik npm run build:store voor het uploadpakket voor de Chrome Web Store.
2. Pak de ZIP uit en laat de map staan.
3. Open chrome://extensions, edge://extensions, brave://extensions of helium://extensions.
4. Zet **Ontwikkelaarsmodus** aan.
5. Klik op **Uitgepakte extensie laden** en kies de uitgepakte map met manifest.json.
6. Herlaad SOMtoday of Magister en open **Cijfers**.

Firefox-builds zijn beschikbaar voor tijdelijke developer-installatie; zie [Firefox](#firefox).

## Cijfers openen

- Klik bij een nieuw resultaat op **Open cijfer**.
- Druk op Enter om de animatie te starten of naar het volgende resultaat te gaan.
- Druk op Escape om het scherm te sluiten.
- Ook letters, niveau-aanduidingen en sterren worden getoond; de animatie eindigt op het oorspronkelijke resultaat.
- Via het extensie-icoon kun je **Reset extensie** gebruiken. Daarna kun je je resultaten opnieuw openen.

SOMtoday en Magister gebruiken dezelfde extensie. De status van geopende resultaten blijft per schoolomgeving en account gescheiden. Instellingen en reset gelden voor beide. Magister toont maximaal 25 recente resultaten in het paneel **Laatste cijfers**. In **Cijferoverzicht** werkt openen ook bij ondersteunde individuele resultaten in de ingebouwde tabel en de tabel van Study Tools. Gemiddelden, niet-beschikbare cijfers en widgets op de startpagina worden niet aangepast.

## Geen knop om te openen?

1. Controleer of de juiste extensie aan staat en toegang tot je schoolomgeving heeft.
2. Herlaad de extensie op de extensiepagina en daarna de schoolwebsite.
3. Open **Cijfers**; in SOMtoday kies je **Laatste cijfers**.
4. Gebruik de herlaadknop als een cijfer niet gekoppeld is. Magister moet eerst zelf een geslaagde cijferaanvraag uitvoeren voordat het paneel verschijnt. In Cijferoverzicht verschijnen knoppen alleen bij veilig herkende individuele cijfers.
5. Meld je browser, versienummer en wat je ziet bij [Issues](https://github.com/js664/CijferReveal/issues). Deel geen wachtwoorden, cookies, tokens of leerlingnummers.

Voor Magister kun je het verborgen debugpaneel tonen via de browserconsole:

~~~js
window['enable-magister-debug']()
~~~

Met window['disable-magister-debug']() verberg je het. **Download logs (.txt)** exporteert de laatste 1500 lokale technische gebeurtenissen, zonder credentials, leerling-ID's of cijferwaarden. De logs blijven na herladen bewaard; het paneel wordt weer verborgen.

## Bijwerken

Werk de bestaande SOMtoday-installatie bij met de universele ZIP en behoud de extensie-ID om de lokale gegevens te behouden. Herlaad de extensie op de extensiepagina en daarna de schoolwebsite. De opslag van een apart geïnstalleerde Magister-extensie wordt niet automatisch overgezet. Deze extensie controleert GitHub niet. Bij een installatie via de Chrome Web Store verzorgt de browser de updates.

## Zelf bouwen

Installeer Node.js **22.12 of nieuwer** en Git. Haal de broncode op en installeer de vaste dependencies voor beide projecten:

~~~sh
git clone https://github.com/js664/CijferReveal.git
cd CijferReveal/extension
npm ci
npm --prefix magister ci
~~~

Bouw vanuit de map extension/:

~~~sh
npm run build
~~~

| Extensie | Map om uitgepakt te laden | Lokale ZIP |
| --- | --- | --- |
| SOMtoday en Magister | dist/ | CijferReveal-Universal.zip |

Laad dist/ via **Uitgepakte extensie laden**. De Magister-map blijft beschikbaar voor adaptertests en de oude afzonderlijke build.

Controleer het universele pakket:

~~~sh
npm run validate
~~~

Voor tests, ontwikkelbuilds, Firefox en publicatie: [ontwikkeling](#ontwikkeling).

## Projectindeling

| Pad | Inhoud |
| --- | --- |
| extension/src/ | SOMtoday-adapter |
| extension/magister/ | Magister-adapter, manifest en tests |
| extension/shared/ | Gedeelde animaties, audio, resultaten en opslag |
| extension/assets/ | Audio, iconen en bronvermelding |
| extension/tests/ | SOMtoday- en gedeelde tests |
| extension/scripts/ | Build, validatie, secretcontrole en releasevoorbereiding |
| website/ | GitHub Pages-downloadpagina |
| .github/workflows/ | Controles, releases en websitepublicatie |

## Ontwikkeling

Voer alle npm-commando's uit vanuit extension/. Gebruik Node.js 22.12 of nieuwer.

~~~sh
npm run typecheck
npm run lint
npm test
npm --prefix magister run typecheck
npm --prefix magister run lint
npm run test:magister
npm run check:secrets
~~~

Voor het lokale animatie-testscherm: npm run dev en open tester.html op het getoonde adres.
Ontwikkelbuilds worden gemaakt met npm run build:dev en npm --prefix magister run build:dev.
Publiceer alleen productiebuilds.

Voor browsertests:

~~~sh
npx playwright install chromium
npm run build
npm run build:dev
npm run test:e2e
npm run test:e2e:universal
~~~

### Firefox

~~~sh
npm run build:firefox
~~~

Laad dist-firefox/manifest.json via
about:debugging#/runtime/this-firefox en **Tijdelijke add-on laden**. Dit zijn ongetekende developer-builds.

### Releases en lokale opslag

Werk voor een release de versie in package.json, package-lock.json en manifest.json van
extension/ bij en voeg release-notities toe aan extension/CHANGELOG.md.
Voer alle controles en browsertests uit. Maak het lokale storepakket met npm run build:store.
De opdracht valideert het ZIP-bestand automatisch en schrijft naar store-builds/<versie>/<build-id>/.
Het Firefox-winkelpakket maak je met npm run build:store:firefox. Gebruik uitsluitend de geteste pakketten uit store-builds voor inzending. De ZIP op GitHub is niet door Mozilla ondertekend.

Beide adapters gebruiken extension/shared/state/migrations.ts. Behoud de validatie van
opgeslagen records, aliases, geopende resultaten, instellingen en metadata.

## Privacy en licentie

Cijfers en instellingen blijven op je apparaat en worden niet naar de maker gestuurd. SOMtoday gebruikt antwoorden die de schoolwebsite zelf ophaalt. Magister vraagt recente cijfers op bij je eigen schoolomgeving met een tijdelijk in het geheugen gehouden Authorization-header. Lees de [privacyverklaring](extension/PRIVACY.md).

De eigen broncode van CijferReveal valt onder de [PolyForm Noncommercial 1.0.0-licentie](extension/LICENSE). Je mag die gebruiken, aanpassen en delen voor niet-commerciële doelen volgens die licentie. Commercieel gebruik vereist toestemming van js664. Voeg bij delen de licentie en bronvermelding toe en behoud de [notices](extension/THIRD_PARTY_NOTICES.txt).

CijferReveal is onafhankelijk van SOMtoday en Magister. Scholen kunnen extensies blokkeren; wijzigingen aan de schoolwebsite kunnen aanpassingen vereisen. Zie [CHANGELOG.md](extension/CHANGELOG.md) voor wijzigingen.

<sub>Bronvermelding Opstelling. Het speelveld en het kaartkader komen van <a href="https://www.fut.gg/">FUT.GG</a> en worden gebruikt met schriftelijke toestemming. Met dank aan de eigenaar, Jesse Oak.</sub>
