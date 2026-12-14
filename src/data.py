# -*- coding: utf-8 -*-
"""Inhoud van collecties en modellen (overgenomen van alke.be, herwerkt in de u-vorm)."""

B = "https://storage.shuttle.be/alke/"
PDF = B + "pdf/"
T21 = B + "2021/"
BRO = B + "images/Brochures/"

CAT = BRO + "Alke_Brochure_2026-2027_NL.pdf"
CAT_PLAY = BRO + "Play-it_2026-2027_NL.pdf"
CAT_KLEUR = BRO + "Alke_Kleuren_2026-2027.pdf"
MONTAGE = PDF + "220322%20Montagehandleiding%20NL.pdf"

TOPS_MM = ("Mineraalmarmer en top solid wastafelbladen", T21 + "ALKE%20MINERAALMARMER%20EN%20TOPSOLID%20WASTAFELBLADEN_NL.pdf")
TOPS_KER = ("Keramische wastafelbladen", T21 + "ALKE%20KERAMISCHE%20WASTAFELBLADEN_NL.pdf")
TOPS_SS = ("Solid surface wastafelbladen", T21 + "ALKE%20SOLID%20SURFACE%20WASTAFELBLADEN_NL.pdf")


def concept(name):
    return ("Alle wastafels op een rij", T21 + name + "%20VERKOOPSCONCEPT_NL.pdf")


QUADRO_INTRO = [
    "Quadro, eenvoud siert. Het strakke lijnenspel van deze Quadro met vlakke fronten brengt rust in uw badkamer.",
    "De onderkasten van 54 cm diep, met draaideuren of met lade en binnenlade, bieden verrassend veel opbergcomfort. De massief houten lade-indeling in de binnenlades onder elke waskom maakt het comfort compleet.",
]
SQUARE_INTRO = [
    "Square, een eigentijds, strak design. Pure elegantie met een mooi ritme door de horizontale opbouw van de meubelen.",
    "De onderkasten met deuren of lades en een vlakke afwerking zijn slechts 46 cm diep en maken een heel slanke opstelling mogelijk. De massief houten lade-indeling onder elke waskom geeft net dat tikkeltje meer ruimte.",
]
SHELF = ("Zwevend tablet", "Inclusief staal verzinkte plankdragers, eenvoudig te monteren dankzij de excentrische hoogteverstelling. Diepte 165 mm, breedte 35 tot 240 cm. Onder meer geschikt voor plaatsing naast Alke-spiegel- en hangkasten.")


def dims(heights=None, central=None, side=None, double=None, depth=None, top=None):
    out = []
    for label, val in (("Hoogte onderkast (mm, zonder plint)", heights), ("Waskom centraal (mm)", central),
                       ("Waskom links of rechts (mm)", side), ("Dubbele waskom (mm)", double),
                       ("Diepte (mm)", depth), ("Dikte wastafelblad", top)):
        if val:
            out.append((label, val))
    return out


QH = "295 · 427 · 560 · 800"
SH = "267 · 399 · 560 · 854"

COLLECTIONS = {
    "quadro": {
        "name": "Quadro", "line": "Mooi en compact. Eenvoud siert.",
        "title": "Eenvoud siert",
        "text": ["Het strakke lijnenspel van Quadro, met vlakke fronten, brengt rust in uw badkamer. De onderkasten zijn 54 cm diep en bieden verrassend veel opbergcomfort.",
                 "Kies uw wastafel in mineraalmarmer of keramiek, of combineer met opbouwwaskommen en een zwart open kader in metaal."],
        "models": ["quadro-m1", "quadro-m2", "quadro-c1", "quadro-opbouwwaskommen"],
        "card": ("col", 1),
    },
    "square": {
        "name": "Square", "line": "Strakke elegantie, klare lijnen, pure volumes.",
        "title": "Klare lijnen, pure volumes",
        "text": ["Square is een eigentijds, strak design: pure elegantie met een mooi ritme door de horizontale opbouw van de meubelen.",
                 "Met een diepte van slechts 46 cm biedt Square tal van oplossingen voor een heel slanke opstelling, ook in een kleinere badkamer."],
        "models": ["square-m8", "square-c2", "square-c4"],
        "card": ("col", 2),
    },
    "designers": {
        "name": "Designers collection", "line": "De moeder van alle maatwerk.",
        "title": "Uw badkamer volledig op maat",
        "text": ["De Designers collection benut elke plek in uw badkamer: een extra kast, een tweede waskom, een commode of een dressoir als verlengstuk van de standaardreeksen.",
                 "U kiest en combineert in alle vrijheid, samen met uw Alke-dealer."],
        "models": ["balance", "quadro-dc", "pure-dc", "balance-dc", "square-dc"],
        "card": ("designers", 4),
    },
    "play-it": {
        "name": "Play-it", "line": "Een passende meubelcombinatie voor elk budget.",
        "title": "Tijdloos design, betaalbaar",
        "text": ["Play-it brengt een tijdloos design binnen bereik. Van warm eikenhout tot zachte, afgeronde lijnen: u vindt een combinatie die past bij uw ruimte, uw smaak en uw budget.",
                 "Ook binnen Play-it kunt u rekenen op de materialen en het vakmanschap van ons eigen atelier."],
        "models": ["play-deuren", "new-flush-pure", "play-square", "play-hover", "play-allineo", "play-incastro",
                   "play-contour", "play-pure", "play-onda-grip", "play-onda", "play-balance", "play-quadro"],
        "card": ("col", 3),
    },
}


def model(name, tagline, paras, mat="", specs=None, files=None, points=None, drawings=None):
    return {"name": name, "tagline": tagline, "paras": paras, "mat": mat,
            "specs": specs or [], "files": files or [], "points": points or []}


def fiche(url):
    return ("Technische fiche", url)


MODELS = {
    "quadro-m1": model(
        "Quadro M1", "Eenvoud siert", QUADRO_INTRO, "Mineraalmarmer",
        dims(QH, "800 · 1000 · 1200", "1200 · 1400 · 1600", "1200 tot 1800", "543", "80 mm"),
        [fiche(PDF + "Tech_Info_Quadro_M1_BENELUX_NL.pdf"), TOPS_MM],
        [("Mineraalmarmer", "Geliefd bij consument en ontwerper. Glanzend wit, zeer goed bestand tegen krassen en slijtage en lang bestand tegen de meeste huishoudelijke chemicaliën. De dikte van 80 mm geeft het blad een heel robuust uiterlijk."), SHELF]),
    "quadro-m2": model(
        "Quadro M2", "Slank afgewerkt", QUADRO_INTRO, "Mineraalmarmer",
        dims(QH, "800 · 1000 · 1200", None, "1200 · 1400 · 1600", "543", "15 mm"),
        [fiche(PDF + "Tech_Info_Quadro_M2_BENELUX_NL.pdf"), TOPS_MM],
        [("Mineraalmarmer", "Verkrijgbaar in glanzende uitvoering of in matte top solid. Zeer goed bestand tegen krassen en slijtage. De dikte van 15 mm zorgt voor een heel slanke afwerking van uw badmeubel."), SHELF]),
    "quadro-c1": model(
        "Quadro C1", "Keramiek, puur en sterk", QUADRO_INTRO, "Keramiek",
        dims(QH, "700 · 900 · 1050", None, "1200 · 1400", "543", "50 mm"),
        [fiche(PDF + "Tech_Info_Quadro_C1_BENELUX_NL.pdf"), TOPS_KER],
        [("Keramiek", "Gebakken klei met een kras- en hittebestendige glazuurlaag. Bijzonder onderhoudsvriendelijk, zeer slijtvast, UV-bestendig en voor de volle 100% recycleerbaar."), SHELF]),
    "quadro-opbouwwaskommen": model(
        "Quadro opbouwwaskommen", "De compositie van uw dromen",
        ["Met onze opzetwaskommen zijn er nog meer combinaties mogelijk. Kies uit ronde, ovale of vierkante kommen.",
         "Ze zijn combineerbaar met de Quadro-onderkasten en met de zwarte open kaders in metaal, los of samen met een wastafelblad."],
        "Opbouwwaskom",
        dims(None, "600 tot 2400", "1000 tot 2400", "rond 1000 tot 2400, vierkant en ovaal 1200 tot 2400", "543"),
        [("Technische informatie opvragen", "mailto:info@alke.be?subject=Technische%20fiche%20Quadro%20opbouwwaskommen")]),
    "square-m8": model(
        "Square M8", "Pure elegantie", SQUARE_INTRO, "Mineraalmarmer",
        dims(SH, "800 · 900 · 1000 · 1200", "900 · 1000 · 1200 · 1400 · 1600 · 1800", "1200 tot 2000 (per 200)", "460", "15 mm"),
        [fiche(PDF + "Tech_Info_Square_M8_NL.pdf"), TOPS_MM],
        [("Mineraalmarmer", "Hoogwaardige mineralen verbonden met polyester. De door en door gekleurde bovenlaag wordt samen met de dragende structuur gegoten, waardoor waskom en blad naadloos in elkaar overgaan. Hoogglans gepolijst of in matte top solid."), SHELF]),
    "square-c2": model(
        "Square C2", "Ultradun keramiek", SQUARE_INTRO, "Keramiek",
        dims(SH, "600 · 750 · 800 · 900 · 1000 · 1200", "900 · 1200", "1200", "460", "15 mm"),
        [fiche(PDF + "Tech_Info_Square_C2_2022_NL.pdf"), TOPS_KER],
        [("Keramiek", "Zowel een klassiek als een vernieuwend materiaal en bijzonder onderhoudsvriendelijk. Kras-, hitte- en UV-bestendig, ook na vele jaren. De ultradunne look past in een klassieke én een moderne badkamer."), SHELF]),
    "square-c4": model(
        "Square C4", "Robuust keramiek", SQUARE_INTRO, "Keramiek",
        dims(SH, "600 · 800 · 1000 · 1200", None, "1200 · 1400", "460", "50 mm"),
        [fiche(PDF + "Tech_Info_Square_C4_NL.pdf"), TOPS_KER],
        [("Keramiek", "Bijzonder onderhoudsvriendelijk, kras-, hitte- en UV-bestendig. Met 50 mm dikte heeft dit blad een iets robuustere look."), SHELF]),
    "balance": model(
        "Balance", "Perfectie in balans met maatwerk",
        ["Balance is ons nieuwste meubelconcept: een harmonie tussen functionaliteit en stijl.",
         "Met een bladdiepte van 51 cm past Balance precies tussen Square en Quadro. Dankzij de slimme greeplijst bovenaan opent u uw meubelfronten nog vlotter.",
         "Kies uit keramiek, mineraalmarmer, top solid en solid surface. Ons maatwerk in solid surface laat wastafelbladen met één of twee waskommen toe, tot 360 cm breed."],
        "Designers collection", [("Diepte wastafelblad", "51 cm"), ("Maatwerk in solid surface", "tot 360 cm breed")],
        [fiche(PDF + "T-Fiche_Balance_2026_NL.pdf"), TOPS_SS]),
    "balance-dc": model(
        "Balance Designers collection", "Evenwicht, op uw maat",
        ["De lijnen van Balance, uitgebreid met alle vrijheid van de Designers collection.",
         "Uw dealer stelt samen met u een geheel samen dat precies in uw ruimte past."],
        "Designers collection", [],
        [fiche(PDF + "T-Fiche_Balance_DC_2024_NL.pdf"), TOPS_SS]),
    "pure-dc": model(
        "Pure Designers collection", "Ongeëvenaarde aandacht voor detail",
        ["Bij Pure komen tijdloze elegantie en minimalistisch design samen. De inspiratie komt uit de puurheid en sereniteit van de natuur.",
         "Het verfijnde verticale lijnenspel op de massieve fronten brengt een serene sfeer, ver weg van de dagelijkse drukte.",
         "Een waterafstotende en krasbestendige vernislaag zorgt ervoor dat het hout zijn schoonheid behoudt."],
        "Massief hout", [], [fiche(PDF + "T-Fiche_Pure_DC_2024_NL.pdf")]),
    "quadro-dc": model(
        "Quadro Designers collection", "Uw badkamer, op uw lijf geschreven",
        ["De logische aanvulling op de Quadro-reeksen, voor wie een volledig persoonlijke invulling zoekt.",
         "Een extra hangkast tovert een verloren hoekje om tot een handige bergruimte. Een dressoir of een perfect aansluitende extra onderkast met doorlopende greeplijst en ledverlichting geeft extra allure.",
         "Een solid surface wastafelblad is de finishing touch. Met de S11-waskom is het verkrijgbaar in 7 matte en 12 houtdecors: wastafel en meubel versmelten tot één monochroom geheel."],
        "Solid surface",
        dims("133 · 295 · 427 · 560 · 800", "600 tot 3600", "900 tot 3600", "1200 tot 3600", "543", "12 mm")
        + [("Waskommen", "S11 · S1 · S2 · S3 (W3 = zonder kraangat) · S4 · S5 · S6 · S7 · W8")],
        [fiche(PDF + "Tech_Info_Quadro_S1-2-3-4-5-6-7_BENELUX_NL.pdf"), concept("QUADRO%20SOLID%20SURFACE")],
        [SHELF]),
    "square-dc": model(
        "Square Designers collection", "Voor een persoonlijke toets",
        ["Een naadloze uitbreiding op de Square badkamerkasten. U kiest en combineert in alle vrijheid.",
         "Een hogere of smallere onderkast met een extra breed dressoir, een dubbele hangkast of een bijpassende commode: u creëert persoonlijke accenten met extra comfort.",
         "Met de S11-waskom is solid surface verkrijgbaar in 7 matte en 12 houtdecors: wastafel en meubel versmelten tot één monochroom geheel."],
        "Solid surface",
        dims("133 · 267 · 399 · 560 · 854", "600 tot 3600", "900 tot 3600", "1200 tot 3600", "460", "12 mm")
        + [("Waskommen", "S11 · S1 · S2 · W3 · S4 · W5 · S6 · S7")],
        [fiche(PDF + "Tech_Info_Square_S1-2-4-6-7-W-3-5_BENELUX_NL.pdf"), concept("SQUARE%20SOLID%20SURFACE")],
        [SHELF]),
    "new-flush-pure": model(
        "New Flush Pure", "Natuur in uw woning",
        ["New Flush Pure brengt de puurheid van de natuur in uw toiletruimte.",
         "Het verfijnde lijnenspel brengt rust, klasse en harmonie in het kleinste kamertje van uw woning."],
        "Toiletmeubel", [], [fiche(PDF + "Fiche_New%20Flush_Play_2023_NL.pdf")]),
    "play-deuren": model(
        "Play", "Eenvoudig maar compleet",
        ["Play heeft vlakke fronten met deuren of lades en is een van de weinige Alke-concepten met greep. Het meubel is 46 cm diep.",
         "Combineer met een wastafel in keramiek C2, mineraalmarmer of top solid M8 of solid surface S4, met één of twee waskommen.",
         "Kies uit vier spiegelelementen met verlichting en vervolledig uw opstelling met handdoekhouders of een hoge of halfhoge kast."],
        "Met greep",
        dims("560", "600 · 800", None, "1200", "460"),
        [fiche(PDF + "T-Fiche_Play-it_Play_NL_2024.pdf")]),
    "play-square": model(
        "Square-Play", "Slank en tijdloos",
        ["Greeploze, vlakke fronten die perfect passen in een strakke badkamer. De onderkasten zijn 46 cm diep, met push-open fronten of praktische lades.",
         "Wastafels naar keuze: keramiek C2 (15 mm), C4 (50 mm) of C5 (110 mm), glanzend mineraalmarmer of matte top solid M8 (15 mm) en solid surface S4 (12 mm).",
         "Eén waskom centraal of decentraal, of twee waskommen, in twee hoogtelijnen: space-line en slim-line."],
        "Greeploos",
        dims("560 · 399", "600 · 800 · 1000 · 1200", "900 · 1200", "1200 · 1400 · 1600", "460"),
        [fiche(PDF + "T-Fiche_Square%20Play_2026_NL.pdf"), TOPS_KER]),
    "play-hover": model(
        "Hover", "Een licht en zwevend lijnenspel",
        ["Hover dankt zijn karakter aan de slanke, zwevende vormgeving. Het meubel oogt licht en laat de vloer visueel doorlopen, waardoor de badkamer ruimer en rustiger aanvoelt.",
         "De minimalistische fronten en verfijnde verhoudingen maken Hover tot een sobere blikvanger die zich moeiteloos laat combineren."],
        "Zwevend design"),
    "play-allineo": model(
        "Allineo", "Strakke belijning, toegankelijk uitgevoerd",
        ["Allineo vertaalt een verfijnd, horizontaal lijnenspel naar een toegankelijke uitvoering in hoogwaardig melamine.",
         "Fronten en korpus vormen een rustig geheel. Accenten in massief eikenhout voegen warmte en tastbare kwaliteit toe, zonder het strakke karakter te doorbreken."],
        "Melamine en massief eik"),
    "play-incastro": model(
        "Incastro", "Slim kaderdesign voor iedere ruimte",
        ["Houdt u van het verfijnde kaderdesign van Contour, maar zoekt u een onderhoudsvriendelijke en toegankelijkere uitvoering? Dan is Incastro een doordachte keuze, met een onzichtbaar geïntegreerde greeplijst.",
         "De inliggende fronten laten toe het meubel zonder paslat tot tegen een zijwand of in een hoek te plaatsen. Het ladefront raakt de muur niet en blijft comfortabel openen."],
        "Kaderdesign in melamine"),
    "play-contour": model(
        "Contour", "Vakmanschap tot in de kleinste details",
        ["Contour combineert een strak kaderdesign met de warme, natuurlijke uitstraling van echt houtfineer.",
         "De fronten zijn omlijst met massief eikenhout. De bovenste lijst is subtiel uitgewerkt als geïntegreerde greeplijst, zodat het lijnenspel rustig en greeploos blijft.",
         "Fineer, massief hout en verfijnde detaillering geven Contour een tijdloze uitstraling en een tastbaar gevoel van kwaliteit."],
        "Houtfineer en massief eik"),
    "play-pure": model(
        "Pure", "Een krachtig lijnenspel in massief eikenhout",
        ["De fronten in massief eikenhout combineren groeven van verschillende breedtes en dieptes tot een ritmisch en verfijnd verticaal lijnenspel.",
         "Het korpus wordt uitgevoerd in een bijpassend melaminedecor. De eiken fronten worden zorgvuldig ingekleurd en mat vernist, zodat hun natuurlijke uitstraling lang behouden blijft."],
        "Massief eik", [], [fiche(PDF + "T-Fiche_Pure_2024_NL.pdf")]),
    "play-onda-grip": model(
        "Onda Grip", "Zachte lijnen, een krachtige uitstraling",
        ["Onda is geïnspireerd op de vloeiende beweging van een golf. De afgeronde vorm van meubel en wastafelblad creëert een zacht, harmonieus geheel.",
         "Onda Grip heeft een subtiele metalen handgreep. Bij iedere levering ontvangt u een zwarte én een witte uitvoering, zodat u zelf het accent kiest."],
        "Met metalen greep", [], [fiche(T21 + "Play/Onda/T-Fiche_Onda_2024_NL.pdf")]),
    "play-onda": model(
        "Onda", "Zachte lijnen, een krachtige uitstraling",
        ["Onda is geïnspireerd op de vloeiende beweging van een golf. De afgeronde vorm van meubel en wastafelblad doorbreekt de traditionele rechte lijnen van de badkamer.",
         "De rustige materiaal- en kleurkeuze houdt het ontwerp elegant en tijdloos: architecturale vormgeving met een warme, toegankelijke uitstraling."],
        "Afgeronde vormen", [], [fiche(T21 + "Play/Onda/T-Fiche_Onda_2024_NL.pdf")]),
    "play-balance": model(
        "Play-it Balance", "Comfort perfect in balans",
        ["Balance combineert een ruime keuze aan wastafelbladen met een ontwerp waarin ergonomie en gebruiksgemak centraal staan.",
         "De geïntegreerde greeplijst bovenaan het ladefront laat de lade comfortabel openen en houdt het lijnenspel rustig. De royale meubelhoogte biedt veel opbergruimte."],
        "Greeplijst", [], [fiche(PDF + "T-Fiche_Balance_2026_NL.pdf")]),
    "play-quadro": model(
        "Quadro-Play", "Voor veel ruimte",
        ["De onderkast van 54 cm diep is verkrijgbaar met budgetvriendelijke vlakke deuren of ruime lades. Geniet van veel opbergcomfort.",
         "Breid uit met één of meerdere halfhoge of hoge kasten.",
         "Wastafels naar keuze: glanzend mineraalmarmer M1, mineraalmarmer of matte top solid M2, keramiek C1 of matte solid surface S4, in twee hoogtelijnen: space-line en slim-line."],
        "54 cm diep",
        dims("560 · 427", "800 · 900 (enkel C1) · 1000 · 1200", "1200 · 1400 (enkel M1)", "1200 · 1400 · 1600", "540"),
        [fiche(PDF + "9224-24_T-Fiche_Quadro_Play_2024_NL.pdf"), TOPS_MM]),
}

# beste liggende openingsfoto per model (anders neemt build.py de eerste liggende uit de groep)
HERO = {
    "quadro-m2": ("quadro-m2", 2), "quadro-c1": ("quadro-c1", 1), "pure-dc": ("pure-dc", 1),
    "quadro-dc": ("quadro-dc", 2), "play-square": ("play-square", 1), "play-contour": ("play-contour", 1),
    "play-incastro": ("home", 2), "play-allineo": ("play-allineo", 6), "play-onda": ("play-onda", 5),
}
