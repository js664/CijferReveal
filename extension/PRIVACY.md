# Privacy van CijferReveal

Bijgewerkt op 1 december 2026. Ontwikkelaar: [js664](https://github.com/js664).

CijferReveal gebruikt je SOMtoday- of Magister-resultaten om cijfers met een animatie te openen. De extensie verandert je cijfers niet.

## Wat bewaart CijferReveal?

De extensie bewaart lokaal resultaatgegevens die SOMtoday of Magister aan je browser heeft geleverd: het cijfer of de letter, het vak, de toets, de datum en de weging. Ook cijfers die je nog niet hebt geopend kunnen worden bewaard. Verder bewaart de extensie welke cijfers je hebt geopend en je instellingen.

Deze gegevens staan alleen in de extensie op jouw apparaat. Om cijfers uit elkaar te houden maakt de extensie lokale codes van bron-id's, met een willekeurige extra waarde. De codes bevatten geen namen, maar zijn wel gevoelig. CijferReveal synchroniseert of verstuurt deze gegevens niet.

Beide omgevingen gebruiken één lokale opslag. De status van geopende resultaten blijft per schoolomgeving en account gescheiden. Instellingen en de resetknop gelden voor beide omgevingen. Een apart geïnstalleerde Magister-extensie heeft een eigen opslag die niet automatisch wordt overgezet.

De opstellingseditor in SOMtoday gebruikt alleen spelers en teams die je daar kiest of invoert. Hij gebruikt geen schoolgegevens. Opstellingen blijven in je browser. Met de deelfunctie kun je zelf een link met je opstelling kopiëren.

## Wat wordt online verstuurd?

Deze Chrome Web Store-versie controleert GitHub niet en vraagt geen updategegevens op. De browser verzorgt extensie-updates via de Chrome Web Store.

SOMtoday blijft zelf gegevens ophalen zoals altijd. CijferReveal leest passende antwoorden die SOMtoday al aan de pagina heeft gegeven. Het vraagt geen extra cijfergegevens op en leest of bewaart geen wachtwoorden, cookies of inlogtokens.

Voor Cijferoverzicht verwerkt de Magister-adapter alleen cijfers die Magister al heeft opgehaald of die de ondersteunde tabel van Study Tools al zichtbaar toont. De extensie vraagt het overzicht zelf niet opnieuw op. Voor het paneel met recente cijfers en de koppeling aan het huidige account vraagt de Magister-adapter maximaal 25 recente cijfers op bij je eigen Magister-schoolomgeving. Hiervoor leest ze de Authorization-header van een cijferaanvraag die Magister zelf uitvoert. De header blijft alleen tijdelijk in het geheugen van de achtergrondextensie, apart per tabblad en schoolomgeving. Hij wordt niet naar GitHub of de maker gestuurd en niet in lokale opslag of logs gezet. Technische debuglogs worden wel lokaal bewaard (maximaal 1500 gebeurtenissen), ook met het paneel verborgen. Ze bevatten aantallen, fouttypen, HTTP-statussen en stappen, maar geen cijfers, vaknamen, leerlingnummers, cookies of tokens. Exporteren maakt alleen een lokaal TXT-bestand; delen doe je zelf.

De downloadpagina staat op GitHub Pages. Er staan geen advertenties op en we meten je bezoek niet. De site laadt geen lettertypen van andere websites. GitHub host de site en kan technische gegevens verwerken. Lees meer in zijn [privacyverklaring](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

## Gebruik en verwijderen

De extensie gebruikt je gegevens alleen voor de functies die je ziet. Ze worden niet verkocht, gebruikt voor advertenties of op afstand bekeken door de maker. We volgen ook de extra privacyregels van de Chrome Web Store.

Met **Reset extensie** kun je cijfers opnieuw openen. Eerder gevonden koppelingen blijven bewaard. Verwijder CijferReveal via je browser om ook die lokale gegevens te wissen. Je SOMtoday-gegevens veranderen hierdoor niet.

Heb je een privacyvraag? Stel die via [GitHub](https://github.com/js664/CijferReveal/issues). Dit zijn openbare berichten. Deel daar geen cijfers, persoonsgegevens of inloggegevens.
