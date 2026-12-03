# Wat is er veranderd?

## Versie 4.0.0

- **Stadionopening:** optionele 3D-onthulling met zes kaartontwerpen, minder beweging en Direct tonen.
- **Opstelling:** een elftal maken en opslaan in SOMtoday; exporteer als afbeelding of JSON.
- **Magister:** ondersteunde individuele cijfers zijn ook te openen in het ingebouwde Cijferoverzicht en in de vernieuwde tabel van Study Tools. De bestaande lijst met laatste cijfers blijft beschikbaar.
- **SOMtoday Mod:** de optelanimatie mag niet bepalen welk resultaat CijferReveal aan een kaart koppelt.

## Versie 0.3.15

- De stadionopening heeft zes kaartontwerpen voor verschillende cijferniveaus. Het cijfer, vak, de toets, datum en weging worden op de kaart getoond.

## Versie 0.3.14

- De logo’s op het speelveld in **Opstelling** zijn verwijderd. De bronvermelding staat in de README.

## Versie 0.3.13

- **Opstelling** gebruikt het speelveld en het kaartkader van FUT.GG, met toestemming en bronvermelding.
- De spelerskiezer opent naast het veld op desktop en als dialoog op telefoons.

## Versie 0.3.12

- **Opstelling** heeft een rustigere, Nederlandstalige editor. Minder gebruikte acties staan onder **Meer**.
- De hoofdknoppen, beoordeling en chemiescore gebruiken beUI-componenten.

## Versie 0.3.11 — 1 december 2026

- **Opstelling** opent binnen SOMtoday. De bovenbalk blijft zichtbaar.
- Recente cijfers worden weer gekoppeld als SOMtoday oude resultaat-ID’s vervangt terwijl de dossiergegevens hetzelfde blijven.

## Versie 0.3.10 — 1 december 2026

- **Opstelling** staat op desktop in de hoofdnavigatie van SOMtoday, naast **Cijfers** in dezelfde rij als **Rooster** en **Studiewijzer**.

## Versie 0.3.9 — 1 december 2026

- **Opstelling** opent Squad Studio vanuit de bovenbalk van SOMtoday. Op een telefoon is de knop herkenbaar aan het voetbalveldicoon.

## Versie 0.3.8 — 28 november 2026

- De inventaris is verwijderd uit SOMtoday en Magister. Geopende cijfers blijven zichtbaar op hun eigen cijferpagina en kunnen opnieuw worden geopend.

## Versie 0.3.7 — 28 november 2026

- Bij het onthullen van een O of een cijfer lager dan 5,5 speelt eerst `tuco-get-out.mp3`. Zodra dat fragment is afgelopen, volgt `meme-violin-sad-violin.mp3`.
- Geopende SOMtoday-cijfers blijven scherp, ook wanneer je met de muis over de kaart gaat.

## Versie 0.3.6 — 28 november 2026

- De stadiondeuren openen tijdens een oplichtende tunnelrand. De camera maakt een boog en komt voor de kaart tot stilstand terwijl de stadionlichten naar de kaart toe bewegen.
- De 3D-renderer verdeelt frames regelmatiger over beeldschermen met verschillende verversingssnelheden. Tijdens het rollen van het cijfer blijft de 3D-scène stilstaan.

## Versie 0.3.5 — 28 november 2026

- De stadionopening gebruikt weer rollende cijfers met bewegingsonscherpte. De 3D-scène blijft stilstaan terwijl de browser alleen de cijfers animeert.

## Versie 0.3.4 — 28 november 2026

- De stadionopening neemt meer tijd voor de tunnel, de stadiondeuren en de onthulling. Numerieke cijfers tellen op de 3D-kaart op tot hun echte waarde.
- De kaart en het cijfer krijgen bij de onthulling een hogere resolutie. Tijdens de camerabeweging blijft de zuinige rendering beschikbaar.

## Versie 0.3.3 — 28 november 2026

- Het cijfer, vak, de toetsomschrijving, datum en weging verschijnen eerst op de 3D-kaart, met extra stadionverlichting. Daarna volgt de gewone resultaatweergave.
- De stadionopening verlaagt automatisch de renderresolutie en het aantal frames op tragere apparaten.

## Versie 0.3.2 — 28 november 2026

- Stadionopening gebruikt Three.js voor een tunnel, opengaande stadiondeuren en een draaiende cijferkaart in SOMtoday en Magister.
- Met **Direct tonen** sla je de animatie over. Verminderde beweging en browsers zonder WebGL2 gebruiken een korte weergave.
- De stadionopening slaat het cijfer bij de onthulling op. Annuleren tijdens de animatie laat het cijfer ongeopend.

## Versie 0.3.1 — 9 oktober 2026

- Inventaris/Inventory is tijdelijk verborgen in SOMtoday en Magister. Opgeslagen resultaten en geopende-cijfergeschiedenis blijven behouden.


## Versie 0.3.0 — 9 oktober 2026

- Eén universele extensie voor SOMtoday en Magister, met aparte adapters en één achtergrondworker. Gelijktijdig openen in beide omgevingen behoudt alle resultaten.
- Inventarissen blijven per schoolomgeving en account gescheiden. Reset geldt voor beide omgevingen. Bestaande SOMtoday-opslag en resultaatcodes blijven behouden. Opslag uit een apart geïnstalleerde Magister-extensie wordt niet automatisch overgezet.
- Lokale Chrome Web Store-versie: alle GitHub-updatecontroles en updateberichten zijn verwijderd. De browser verzorgt updates via de store; de extensie heeft geen GitHub-hosttoegang meer.
- Opgeslagen weergaven, instellingen en metadata worden veilig gevalideerd. Ongeldige inventarisitems worden verwijderd; corrupte records worden niet stilzwijgend gereset.
- Productiebuilds en browsertests controleren beide adapters in hetzelfde pakket.


## Versie 0.2.8 — 8 oktober 2026

- Nieuwe Magister-extensie: open maximaal 25 recente cijfers met dezelfde animatie, geluiden en lokale inventaris. Beide ZIP-bestanden staan samen in één normale GitHub-release. De website waarschuwt voor mogelijke bugs voordat je Magister downloadt. SOMtoday blijft de stabiele CijferReveal.zip.
- Beide versies ondersteunen cijferrollen voor herkenbare beoordelings- en niveau-aanduidingen, waaronder ZG, RV en BB/KB/TL/HV/A. Bij een onduidelijke schaal blijft de rol algemeen; het echte resultaat verandert nooit.
- De website laat SOMtoday en Magister kiezen vanuit de downloadknop, met een vloeiende overgang, vervaagde achtergrond, toetsenbordbediening en ondersteuning voor minder beweging.
- Magister-debuglogs zijn standaard verborgen. Toon ze met window['enable-magister-debug']() in de console en download technische logs als TXT zonder credentials of cijferwaarden.
- Magister laat login- en callbackschermen ongemoeid. Het cijferpaneel wordt pas actief na een geslaagde eigen Magister-aanvraag; loginformulieren worden nooit gemaskeerd.
- Magister controleert ieder uur op eigen provider-releases via GitHub en toont op de ingelogde cijferpagina een updatebericht. Credentials en cijfergegevens gaan niet mee.
- Bestaande opslagvalidatie en migratiebeveiligingen blijven behouden in beide pakketten.

## Versie 0.2.7 — 6 oktober 2026

- Cijfers van een ander schoolniveau worden beter herkend.
- Extra labels verstoren de vaknaam, toets en het cijfer niet.
- De updatepopup verschijnt zonder extra herladen en noemt CijferReveal.
- Opgeslagen cijfers en instellingen worden beter gecontroleerd.

## Versie 0.2.6 — 6 oktober 2026

- De cijferrol draait soepeler en landt op verschillende manieren.
- Het echte cijfer eindigt altijd midden op de kaart.
- Het originele geluid is terug. Het einde volgt de landing.
- Vakresultaten hebben geen pack-openingknop of heropenpijl meer.

## Versie 0.2.5

- De cijferrol toont nu meer mogelijke cijfers, van 2,0 tot 9,9. De rol stopt nog steeds op het echte cijfer.
- Je kunt een geopend cijfer opnieuw openen met de ronde pijl op de kaart.
- Druk op Escape tijdens het draaien om te stoppen. Een nieuwe opening wordt dan teruggezet.
- De inventarisfilters reageren direct en vullen het beschikbare scherm.

## Versie 0.2.4 — 5 oktober 2026

- Letter- en Unicodecijfers openen ook op vakpagina's.
- Teruggaan uit Vakgemiddelden geeft geen koppelingsfout meer.
- De inventarisfilters werken ook met `*`.
- Op de pagina Cijfers verschijnt een melding als er een update is.

## Versie 0.2.3 — 5 oktober 2026

- Letter- en Unicodecijfers worden nu herkend.
- De extensie werkt niet op de pagina Vakgemiddelden.
- De inventaris heeft een nieuw ontwerp.

## Versie 0.2.2 — 5 oktober 2026

- Eén cijfer uit twee dossiers krijgt één opening en één plek in de inventaris, als een gedeelde kolom-ID en dezelfde cijfergegevens de koppeling bewijzen.
- Cijfers die alleen op elkaar lijken blijven apart. Bij twijfel blijft de opening geblokkeerd.
- Bestaande geopende cijfers worden veilig gekoppeld zodra dezelfde gegevens opnieuw worden herkend. De inventaris wordt niet gewist.
- De herkenning van vakkaarten, herkansingen, datums en cijfernotaties is uitgebreid.

De tests bewijzen deze situaties met voorbeeldgegevens.

## Versie 0.2.1 — 5 oktober 2026

- Het extensievenster heeft alleen een versienummer en **Reset extensie**.
- Reset wist je inventaris. Je kunt de cijfers op een geopende pagina meteen opnieuw openen.
- Reset stopt ook een opening die nog bezig is.
- Nieuwe cijfers blijven herkenbaar als tegelijk de opgeslagen gegevens worden bijgewerkt.
- Reset en instellingen kunnen alleen vanuit het extensievenster worden aangepast. Binnenkomende opdrachten worden strenger gecontroleerd.

## Versie 0.2.0 — 5 oktober 2026

- Ook cijfers die al zichtbaar waren vóór installatie kunnen nu worden geopend.
- Nieuwe cijfers worden herkend. Verandert een `*` later in een cijfer, dan kun je die nieuwe versie openen.
- Cijfers blijven bij het juiste vak horen. Bij twijfel blijft het cijfer verborgen.
- De animatie vertraagt geleidelijk en stopt op het echte cijfer.
- Je kunt de extensie bijwerken zonder extra Windows-programma's.
- De installatie-uitleg is vernieuwd.
- Er zijn extra controles toegevoegd om privégegevens uit de publicatie te houden.

Getest met voorbeeldgegevens in Chrome. Andere scholen of toekomstige versies van SOMtoday kunnen anders werken.
