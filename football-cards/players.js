/* Football Cards data: eras, nations, club kit colours, and the card list.
   Player names, nations, and clubs are factual references. Ratings are this
   game's own opinion. No crests, likenesses, photos, or licensed art are used.
   Each card line is "NAT ERA: Name,POS,Club,Rating[,Year]; ...". A player
   may have several cards (career versions), across eras or at different
   clubs in one era; the optional year orders a career (default: the middle
   of the era) and must fall inside the era (’60s also covers the ’50s).
   New versions are appended so existing card ids never change.
   Positions: GK RB CB LB DM CM AM RW LW ST. */
const FootballData = (() => {
  const eras = ['60s', '70s', '80s', '90s', '00s', '10s', '20s'];
  // Featured nations have their own packs and album rows; the rest share World.
  const featured = ['BRA', 'ARG', 'GER', 'ITA', 'FRA', 'ENG', 'ESP', 'NED', 'POR', 'URU'];
  // code: [name, flag drawing, kit]. Flags are simplified geometric drawings
  // (see flagSVG in game.js). Kits: pattern + two colours, as for clubs below.
  const nations = {
    BRA: ['Brazil', 'f:229e45|rhombus:f8e509|disc:2b49a3,3.4', 's f5d000 1e8c45'],
    ARG: ['Argentina', 'h:74acdf,fff,74acdf|disc:f6b40e,1.7', 'v fff 75aadb'],
    GER: ['Germany', 'h:111,dd0000,ffce00', 's fff 222'],
    ITA: ['Italy', 'v:009246,fff,ce2b37', 's 2a64b4 fff'],
    FRA: ['France', 'v:0055a4,fff,ef4135', 's 22306e fff'],
    ENG: ['England', 'f:fff|cross:ce1124', 's fff 1f2d5c'],
    ESP: ['Spain', 'h:aa151b,f1bf00,aa151b/1,2,1', 's c8102e f1bf00'],
    NED: ['Netherlands', 'h:ae1c28,fff,21468b', 's f36c21 fff'],
    POR: ['Portugal', 'v:006600,ff0000/2,3|disc:ffcc00,3,12,10', 's a6192e 0b6b3a'],
    URU: ['Uruguay', 'h:fff,0038a8,fff,0038a8,fff,0038a8,fff,0038a8,fff|canton:fff,.42,.56|disc:fcd116,2.3,6,5.6', 's 7cb7e8 222'],
    ALG: ['Algeria', 'v:006233,fff|crescent:d21034', 's fff 006233'],
    AUS: ['Australia', 'f:012169|star:fff,3.2,8,14|star:fff,1.6,22,6|star:fff,1.6,24,14|star:fff,1.6,19,11', 's f5c400 0b6b3a'],
    AUT: ['Austria', 'h:ed2939,fff,ed2939', 's fff c8102e'],
    BEL: ['Belgium', 'v:222,fdda24,ef3340', 's c8102e 222'],
    BIH: ['Bosnia & Herz.', 'f:002395|wedge:fecb00', 's 1d3f9a fff'],
    BUL: ['Bulgaria', 'h:fff,00966e,d62612', 's fff 00966e'],
    CAN: ['Canada', 'v:d52b1e,fff,d52b1e/1,2,1|star:d52b1e,3.4', 's c8102e fff'],
    CHI: ['Chile', 'h:fff,d52b1e|canton:0039a6,.34,.5|star:fff,1.8,5,5', 's d52b1e 1d3f8a'],
    CHN: ['China', 'f:ee1c25|star:ffde00,3.2,6,6|star:ffde00,1,11,2.6|star:ffde00,1,13,5|star:ffde00,1,13,8.4|star:ffde00,1,11,10.8', 's c8102e f5d000'],
    CIV: ["Côte d'Ivoire", 'v:f77f00,fff,009e60', 's f77f00 009e60'],
    CMR: ['Cameroon', 'v:007a5e,ce1126,fcd116|star:fcd116,2.6', 's 007a5e c8102e'],
    COL: ['Colombia', 'h:fcd116,003893,ce1126/2,1,1', 's fcd116 1d3f8a'],
    CRC: ['Costa Rica', 'h:002b7f,fff,ce1126,fff,002b7f/1,1,2,1,1', 's c8102e 1d3f8a'],
    CRO: ['Croatia', 'h:ff0000,fff,171796|checker', 'h c8102e fff'],
    CZE: ['Czechia', 'h:fff,d7141a|tri:11457e', 's c8102e fff'],
    DEN: ['Denmark', 'f:c8102e|nordic:fff', 's c8102e fff'],
    ECU: ['Ecuador', 'h:ffd100,034ea2,ef3340/2,1,1', 's ffd100 1d3f8a'],
    EGY: ['Egypt', 'h:ce1126,fff,222|disc:c09300,1.5', 's c8102e fff'],
    FIN: ['Finland', 'f:fff|nordic:002f6c', 's fff 1d3f8a'],
    GAB: ['Gabon', 'h:009e60,fcd116,3a75c4', 's fcd116 009e60'],
    GEO: ['Georgia', 'f:fff|cross:ff0000', 's fff c8102e'],
    GHA: ['Ghana', 'h:ce1126,fcd116,006b3f|star:222,2.6', 's fff 222'],
    GRE: ['Greece', 'h:0d5eaf,fff,0d5eaf,fff,0d5eaf,fff,0d5eaf,fff,0d5eaf|canton:0d5eaf,.37,.555|plus:fff,5.55,5.55,.62', 's fff 0d5eaf'],
    GUI: ['Guinea', 'v:ce1126,fcd116,009460', 's ce1126 fcd116'],
    HUN: ['Hungary', 'h:ce2939,fff,477050', 's c8102e fff'],
    IRL: ['Ireland', 'v:169b62,fff,ff883e', 's 169b62 fff'],
    IRN: ['Iran', 'h:239f40,fff,da0000|disc:da0000,1.6', 's fff c8102e'],
    ISL: ['Iceland', 'f:02529c|nordic:fff,dc1e35', 's 1d4fa0 fff'],
    JPN: ['Japan', 'f:fff|disc:bc002d,5', 's 1d3f8a fff'],
    KOR: ['South Korea', 'f:fff|disc:0047a0,5|disc:cd2e3a,5,15,8.6', 's c8102e 222'],
    KSA: ['Saudi Arabia', 'h:006c35,fff,006c35/9,.8,3.2', 's fff 006c35'],
    LBR: ['Liberia', 'h:bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30|canton:002868,.38,.46|star:fff,2,5.7,4.6', 's fff c8102e'],
    MAR: ['Morocco', 'f:c1272d|star:006233,3.6', 's c1272d 006233'],
    MEX: ['Mexico', 'v:006847,fff,ce1126|disc:8c5a2b,2.2', 's 006847 fff'],
    MLI: ['Mali', 'v:14b53a,fcd116,ce1126', 's 14b53a fcd116'],
    NGA: ['Nigeria', 'v:008751,fff,008751', 's 008751 fff'],
    NIR: ['Northern Ireland', 'f:fff|cross:c8102e|star:fff,2.4', 's 0b6b3a fff'],
    NOR: ['Norway', 'f:ba0c2f|nordic:fff,00205b', 's c8102e fff'],
    PAR: ['Paraguay', 'h:d52b1e,fff,0038a8', 'v c8102e fff'],
    PER: ['Peru', 'v:d91023,fff,d91023', 'x fff c8102e'],
    POL: ['Poland', 'h:fff,dc143c', 's fff c8102e'],
    ROU: ['Romania', 'v:002b7f,fcd116,ce1126', 's fcd116 1d3f8a'],
    RSA: ['South Africa', 'h:e03c31,fff,007749,fff,001489/6,1,4,1,6|tri:222', 's ffb81c 007749'],
    RUS: ['Russia', 'h:fff,0039a6,d52b1e', 's c8102e fff'],
    SCO: ['Scotland', 'f:005eb8|saltire:fff', 's 1d2a5a fff'],
    SEN: ['Senegal', 'v:00853f,fdef42,e31b23|star:00853f,2.6', 's fff 00853f'],
    SRB: ['Serbia', 'h:c6363c,0c4076,fff', 's c8102e fff'],
    SUI: ['Switzerland', 'f:da291c|plus:fff', 's c8102e fff'],
    SVK: ['Slovakia', 'h:fff,0b4ea2,ee1c25', 's fff 1d3f8a'],
    SVN: ['Slovenia', 'h:fff,005da4,ed1c24', 's fff 1b8a4c'],
    SWE: ['Sweden', 'f:006aa7|nordic:fecc00', 's fecc00 1d4fa0'],
    TCH: ['Czechoslovakia', 'h:fff,d7141a|tri:11457e', 's c8102e fff'],
    TOG: ['Togo', 'h:006a4e,ffce00,006a4e,ffce00,006a4e|canton:d21034,.4,.6|star:fff,2.4,6,6', 's ffce00 006a4e'],
    TUR: ['Türkiye', 'f:e30a17|crescent:fff', 's c8102e fff'],
    UKR: ['Ukraine', 'h:0057b7,ffd700', 's fcd116 1d4fa0'],
    URS: ['Soviet Union', 'f:cc0000|star:ffd700,2.2,5,5', 's c8102e fff'],
    USA: ['United States', 'h:b22234,fff,b22234,fff,b22234,fff,b22234,fff,b22234,fff,b22234,fff,b22234|canton:3c3b6e,.42,.54', 's fff 1d2a5a'],
    WAL: ['Wales', 'h:fff,00b140|disc:c8102e,4.2', 's c8102e fff'],
    YUG: ['Yugoslavia', 'h:0c4076,fff,c6363c|star:c6363c,3.2', 's 1d3f8a fff']
  };
  // Kit pattern letters: s solid, v stripes, h hoops, x sash, d halves,
  // c centre stripe, l contrasting sleeves, b chest band. Unlisted clubs wear
  // their nation's colours.
  const clubs = {
    'Santos': 's fff 222', 'Botafogo': 'v 222 fff', 'Palmeiras': 's 1b6b3a fff', 'Vasco da Gama': 'x 222 fff',
    'Flamengo': 'h c8102e 222', 'Corinthians': 's fff 222', 'Fluminense': 'v 7a1f33 1e6b3a', 'Cruzeiro': 's 1d3f9a fff',
    'Grêmio': 'v 2b7fc0 222', 'São Paulo': 'b fff c8102e', 'Atlético Mineiro': 'v 222 fff', 'Internacional': 's c8102e fff',
    'Atlético Paranaense': 'v c8102e 222', 'Boca Juniors': 'b 1d3f8a f5c400', 'River Plate': 'x fff d0102b',
    'Racing Club': 'v 7cc0ea fff', 'Independiente': 's d0102b fff', 'San Lorenzo': 'v 1d3f8a c8102e', 'Huracán': 's fff d0102b',
    "Newell's Old Boys": 'd d0102b 222', 'Talleres': 'v 1d3f8a fff', 'Argentinos Juniors': 's d0102b fff', 'Estudiantes': 'v d0102b fff',
    'Vélez Sarsfield': 'b fff 1d4fa0', 'Millonarios': 's 1d4fa0 fff', 'Hamburger SV': 's fff c8102e', 'Bayern': 's d0102b fff',
    'Borussia Dortmund': 's fde100 222', 'Köln': 's fff d0102b', 'Werder Bremen': 's 1b8a4c fff', 'Borussia Mönchengladbach': 's fff 1b8a4c',
    'Eintracht Frankfurt': 's d0102b 222', 'Stuttgart': 'b fff d0102b', 'Kaiserslautern': 's d0102b fff', 'Schalke': 's 1d4fa0 fff',
    'Bayer Leverkusen': 's d0102b 222', 'Rot-Weiss Essen': 's d0102b fff', 'Hertha Berlin': 'v 1d4fa0 fff', 'RB Leipzig': 's fff d0102b',
    'Hoffenheim': 's 1d4fa0 fff', 'Milan': 'v c8102e 222', 'Inter': 'v 1d3f8a 222', 'Juventus': 'v 222 fff', 'Roma': 's 8e1f2f f0b323',
    'Lazio': 's 87ceeb fff', 'Napoli': 's 1e8fd6 fff', 'Fiorentina': 's 5b2a86 fff', 'Sampdoria': 'b 1d4fa0 fff', 'Parma': 's f5d000 1d3f8a',
    'Bologna': 'v c8102e 1d3f8a', 'Cagliari': 'd c8102e 1d3f8a', 'Torino': 's 7a1f2b fff', 'Atalanta': 'v 1d3f8a 222', 'Palermo': 's f4a9c0 222',
    'Lecce': 'v f5d000 c8102e', 'Genoa': 'd c8102e 1d3f8a', 'Udinese': 'v 222 fff', 'Verona': 's 1d3f8a f5d000', 'Vicenza': 'v c8102e fff',
    'Real Madrid': 's fff c9a227', 'Barcelona': 'v a50044 004d98', 'Atlético Madrid': 'v c8102e fff', 'Valencia': 's fff 222',
    'Athletic Club': 'v c8102e fff', 'Real Sociedad': 'v 1d4fa0 fff', 'Sevilla': 's fff c8102e', 'Real Betis': 'v 0b8a3f fff',
    'Villarreal': 's fde100 1d3f8a', 'Deportivo': 'v 1d4fa0 fff', 'Zaragoza': 's fff 1d3f8a', 'Sporting Gijón': 'v c8102e fff',
    'Mallorca': 's c8102e 222', 'Osasuna': 's c8102e 1d3f8a', 'Girona': 'v c8102e fff', 'Reims': 'l c8102e fff', 'Saint-Étienne': 's 1b8a4c fff',
    'Marseille': 's fff 4aa3df', 'PSG': 'c 1d3f8a c8102e', 'Nantes': 's f5d000 1b8a4c', 'Lyon': 's fff 1d3f8a', 'Monaco': 'd c8102e fff',
    'Bordeaux': 'b 1d2a5a fff', 'Auxerre': 's fff 1d4fa0', 'Lens': 'v f5d000 c8102e', 'Nancy': 's fff c8102e', 'Lille': 's c8102e 1d3f8a',
    'Racing Paris': 'h 7cc0ea fff', 'Montpellier': 's 1d3f8a f58220', 'Toulouse': 's 5b2a86 fff', 'Nice': 'v c8102e 222', 'Angers': 's fff 222',
    'Manchester United': 's da291c fff', 'Liverpool': 's c8102e fff', 'Arsenal': 'l ef0107 fff', 'Chelsea': 's 034694 fff',
    'Tottenham': 's fff 132257', 'Everton': 's 1d3f8a fff', 'Manchester City': 's 6cabdd fff', 'West Ham': 'l 7a263a 1bb1e7',
    'Leeds United': 's fff 1d3f8a', 'Newcastle': 'v 222 fff', 'Leicester City': 's 1d4fa0 fff', 'Aston Villa': 'l 7a003c 95bfe5',
    'Nottingham Forest': 's dd0000 fff', 'Blackpool': 's f58220 fff', 'Preston North End': 's fff 1d3f8a', 'Fulham': 's fff 222',
    'Derby County': 's fff 222', 'Southampton': 'v d71920 fff', 'QPR': 'h 1d4fa0 fff', 'Ipswich': 's 1d4fa0 fff',
    'Blackburn Rovers': 'd 1d4fa0 fff', 'Middlesbrough': 's c8102e fff', 'Portsmouth': 's 1d4fa0 fff', 'Brighton': 'v 0057b8 fff',
    'Brentford': 'v e30613 fff', 'Crystal Palace': 'v 1b458f c4122e', 'Wolves': 's fdb913 222', 'Sheffield Wednesday': 'v 1d4fa0 fff',
    'Celtic': 'h 018749 fff', 'Rangers': 's 1b458f fff', 'Ajax': 'c fff d2122e', 'Feyenoord': 'd c8102e fff', 'PSV': 'v c8102e fff',
    'Twente': 's c8102e fff', 'FC Amsterdam': 's fff c8102e', 'Heerenveen': 's 1d3f8a fff', 'Benfica': 's e83030 fff',
    'Sporting CP': 'h 0b8a4c fff', 'Porto': 'v 1d4fa0 fff', 'Belenenses': 's 1d4fa0 fff', 'Peñarol': 'v f5d000 222', 'Nacional': 's fff 1d3f8a',
    'Dynamo Moscow': 's 1d4fa0 fff', 'Spartak Moscow': 'b c8102e fff', 'Torpedo Moscow': 's fff 222', 'Dynamo Kyiv': 's fff 1d4fa0',
    'Honvéd': 's c8102e 222', 'MTK Budapest': 'v 1d4fa0 fff', 'Ferencváros': 'v 1b8a4c fff', 'Dukla Prague': 's f5d000 7a1f2b',
    'Bohemians Prague': 'v 1b8a4c fff', 'Red Star Belgrade': 'v c8102e fff', 'Galatasaray': 'd f6a500 a90432', 'Fenerbahçe': 'v 1d3f8a f5d000',
    'Al Ahly': 's c8102e fff', 'Al-Nassr': 's f5d000 1d4fa0', 'Zenit': 's 1d8fdf fff', 'Rapid Wien': 'v 1b8a4c fff',
    'Stal Mielec': 's 1d4fa0 fff', 'Legia Warsaw': 's fff 1b8a4c', 'ŁKS Łódź': 'v c8102e fff', 'Alianza Lima': 'v 1d3f8a fff',
    'Universitario': 's f5ebd0 7a1f2b', 'Atlético Nacional': 'v 1b8a4c fff', 'UNAM Pumas': 's fff 1d3f8a', 'Club América': 's f5d000 1d4fa0',
    'Anderlecht': 's 5b2a86 fff', 'Club Brugge': 'v 1d4fa0 222', 'Standard Liège': 's c8102e fff', 'Panathinaikos': 's 1b8a4c fff',
    'Lille OSC': 's c8102e 1d3f8a', 'Wolverhampton': 's fdb913 222',
    'New York Cosmos': 's fff 1b8a4c', 'Inter Miami': 's f7b5cd 222', 'Las Palmas': 's fde100 1d4fa0', 'Wolfsburg': 's 65b32e fff',
    'RB Salzburg': 's fff d0102b', 'Coventry City': 's 6cbfe6 fff', 'Rennes': 's d0102b 222', 'Brescia': 'b 1d4fa0 fff',
    'Shakhtar Donetsk': 'v f26522 222', 'Al-Hilal': 's 1d4fa0 fff', 'Rosario Central': 'v 1d4fa0 f5d000', 'Tenerife': 's fff 1d4fa0',
    'Como': 's 1d4fa0 fff', 'Nürnberg': 's 8b1a1a fff', 'Metz': 's 7a1f2b fff', 'Celta Vigo': 's 8ac6e8 fff',
    'Caen': 'v 1d3f8a c8102e', 'Bolton Wanderers': 's fff 1d2a5a', 'Sheffield United': 'v c8102e fff', 'Stoke City': 'v c8102e fff',
    'Birmingham City': 's 1d4fa0 fff', 'LA Galaxy': 'b fff 1d3f8a', 'Dinamo Zagreb': 's 1d4fa0 fff', 'Bournemouth': 'v d71920 222',
    'Espanyol': 'v 1d4fa0 fff', 'Rayo Vallecano': 'x fff c8102e', 'Venezia': 's 222 f58220', 'Málaga': 'v 7cb7e8 fff',
    'Újpest': 's 5b2a86 fff', 'CSKA Moscow': 'd c8102e 1d4fa0', 'Górnik Zabrze': 's 1d4fa0 fff', 'Widzew Łódź': 's c8102e fff',
    'IFK Göteborg': 'v 1d4fa0 fff', 'Brøndby': 's f5d000 1d4fa0', 'Mechelen': 'v f5d000 c8102e', 'Aberdeen': 's c8102e fff',
    'Swansea': 's fff 222', 'Levski Sofia': 's 1d4fa0 fff', 'CSKA Sofia': 's c8102e fff', 'Steaua Bucharest': 'd 1d4fa0 c8102e',
    'Hajduk Split': 's fff 1d4fa0', 'Partizan': 'v 222 fff', 'FK Sarajevo': 's 7a1f2b fff', 'Austria Wien': 's 5b2a86 fff',
    'AEK Athens': 's f5d000 222', 'Al-Shabab': 's fff 222', 'Levante': 'v 1d4fa0 a50044', 'Colo-Colo': 's fff 222',
    'Wigan': 'v 1d4fa0 fff', 'Beşiktaş': 'v 222 fff', 'Perugia': 's c8102e fff', 'LAFC': 's 222 c9a227',
    'Basel': 'd c8102e 1d4fa0', 'Vitória Setúbal': 'v 1b8a4c fff', 'Guingamp': 'v c8102e 222',
    'Watford': 's f5d000 c8102e', 'Wimbledon': 's 1d3f9a f5d000', 'Foggia': 'v c8102e 222'
  };
  const cards = `
BRA 60s: Pelé,ST,Santos,97; Garrincha,RW,Botafogo,92; Didi,CM,Botafogo,88; Nílton Santos,LB,Botafogo,87; Djalma Santos,RB,Palmeiras,86; Gilmar,GK,Santos,85; Zito,DM,Santos,84; Coutinho,ST,Santos,84; Vavá,ST,Palmeiras,83; Zagallo,LW,Botafogo,83; Pepe,LW,Santos,82; Mauro Ramos,CB,Santos,82; Bellini,CB,Vasco da Gama,81; Amarildo,ST,Botafogo,81; Julinho,RW,Palmeiras,84; Dorval,RW,Santos,81; Mengálvio,CM,Santos,80; Jair da Costa,RW,Inter,83; Ademir da Guia,CM,Palmeiras,85; Djalma Dias,CB,Palmeiras,80; Gérson,CM,Botafogo,85,1967; Tostão,ST,Cruzeiro,85,1967; Jairzinho,RW,Botafogo,83,1967; Rivelino,LW,Corinthians,82,1968
BRA 70s: Pelé,ST,Santos,95; Jairzinho,RW,Botafogo,89; Rivelino,LW,Corinthians,89; Zico,AM,Flamengo,88; Tostão,ST,Cruzeiro,88; Gérson,CM,São Paulo,88; Carlos Alberto,RB,Santos,88; Clodoaldo,DM,Santos,84; Roberto Dinamite,ST,Vasco da Gama,84; Leão,GK,Palmeiras,83; Marinho Chagas,LB,Botafogo,82; Paulo César,LW,Botafogo,81; Piazza,CB,Cruzeiro,80; Brito,CB,Flamengo,77; Everaldo,LB,Grêmio,76; Félix,GK,Fluminense,75; Pelé,ST,New York Cosmos,88,1976; Reinaldo,ST,Atlético Mineiro,85; Falcão,CM,Internacional,86,1976; Dirceu,LW,Vasco da Gama,81,1977; Zé Maria,RB,Corinthians,81; Cerezo,DM,Atlético Mineiro,82,1977; Sócrates,AM,Corinthians,85,1979; Júnior,RB,Flamengo,82,1978
BRA 80s: Zico,AM,Flamengo,93,1981; Sócrates,AM,Corinthians,91; Falcão,CM,Roma,90; Júnior,LB,Flamengo,88; Careca,ST,Napoli,88; Éder,LW,Atlético Mineiro,85; Cerezo,DM,Atlético Mineiro,85; Leandro,RB,Flamengo,84; Renato Gaúcho,RW,Grêmio,84; Mozer,CB,Benfica,83; Oscar,CB,São Paulo,82; Branco,LB,Fluminense,80; Luizinho,CB,Atlético Mineiro,80; Carlos,GK,Corinthians,80; Serginho,ST,São Paulo,78; Valdir Peres,GK,São Paulo,75; Zico,AM,Udinese,90,1984; Romário,ST,Vasco da Gama,85,1987; Romário,ST,PSV,89,1989; Müller,ST,São Paulo,83; Silas,AM,São Paulo,81; Josimar,RB,Botafogo,80; Alemão,DM,Napoli,83; Edinho,CB,Udinese,81; Raí,AM,São Paulo,83,1989; Ricardo Rocha,CB,São Paulo,81; Casagrande,ST,Corinthians,81; Valdo,CM,Benfica,82; Careca,ST,São Paulo,86,1984; Taffarel,GK,Internacional,80,1989; Bebeto,ST,Flamengo,83,1987; Dunga,DM,Fiorentina,83,1989
BRA 90s: Ronaldo,ST,Barcelona,95,1997; Romário,ST,Barcelona,93; Rivaldo,LW,Barcelona,92,1999; Roberto Carlos,LB,Real Madrid,90; Cafu,RB,Roma,89; Bebeto,ST,Deportivo,88; Aldair,CB,Roma,87; Raí,AM,PSG,87; Dunga,DM,Stuttgart,86; Mauro Silva,DM,Deportivo,86; Leonardo,LW,Milan,86; Taffarel,GK,Parma,85; Edmundo,ST,Vasco da Gama,84; Emerson,DM,Bayer Leverkusen,84; Jorginho,RB,Bayern,83; Juninho Paulista,AM,Middlesbrough,83; Denílson,LW,Real Betis,83; Márcio Santos,CB,Bordeaux,82; Ronaldo,ST,PSV,88,1995; Ronaldo,ST,Inter,94,1998; Rivaldo,AM,Palmeiras,84,1995; Rivaldo,LW,Deportivo,87,1997; Ronaldinho,AM,Grêmio,80,1999; Mário Jardel,ST,Porto,86,1998; Élber,ST,Bayern,85,1999; Djalminha,AM,Deportivo,85,1998; Zinho,LW,Palmeiras,82; César Sampaio,DM,Palmeiras,82; Giovanni,AM,Barcelona,82,1997; Sonny Anderson,ST,Monaco,84,1996; Roberto Carlos,LB,Palmeiras,80,1994; Ronaldo,ST,Cruzeiro,80,1993; Cafu,RB,São Paulo,84,1993; Edmundo,ST,Palmeiras,83,1993; Leonardo,LW,São Paulo,83,1993; Romário,ST,Flamengo,88,1996; Juninho,CM,Vasco da Gama,82,1998
BRA 00s: Ronaldinho,AM,Barcelona,93; Ronaldo,ST,Real Madrid,92; Kaká,AM,Milan,91; Roberto Carlos,LB,Real Madrid,89; Adriano,ST,Inter,88; Cafu,RB,Milan,87; Maicon,RB,Inter,87; Lúcio,CB,Bayern,87; Júlio César,GK,Inter,87; Juninho,CM,Lyon,87; Dida,GK,Milan,86; Luís Fabiano,ST,Sevilla,85; Gilberto Silva,DM,Arsenal,84; Robinho,LW,Real Madrid,84; Juan,CB,Roma,84; Zé Roberto,LW,Bayern,84; Kléberson,CM,Atlético Paranaense,80; Kaká,AM,São Paulo,82,2002; Ronaldinho,AM,PSG,86,2002; Rivaldo,AM,Milan,84,2003; Dani Alves,RB,Sevilla,85,2007; Diego,AM,Santos,78,2003; Diego,AM,Porto,80,2005; Diego,AM,Werder Bremen,85,2007; Diego,AM,Juventus,82,2009; Alex,AM,Fenerbahçe,84; Elano,CM,Manchester City,81,2008; Grafite,ST,Wolfsburg,84,2009; Pato,ST,Milan,84,2009; Belletti,RB,Barcelona,81,2006; Felipe Melo,DM,Fiorentina,81,2009; Hernanes,AM,São Paulo,80,2008; Mário Jardel,ST,Galatasaray,85,2000; Mário Jardel,ST,Sporting CP,87,2002; Ronaldo,ST,Milan,83,2007; Ronaldinho,AM,Milan,84,2009; Adriano,ST,Parma,84,2003; Adriano,ST,Flamengo,83,2009; Robinho,LW,Santos,82,2003; Robinho,LW,Manchester City,83,2009; Lúcio,CB,Bayer Leverkusen,84,2002; Maicon,RB,Monaco,80,2004; Júlio César,GK,Flamengo,76,2003; Romário,ST,Vasco da Gama,85,2000; Emerson,DM,Roma,86,2001; Taffarel,GK,Galatasaray,84,2000; Roberto Carlos,LB,Fenerbahçe,81,2008; Thiago Silva,CB,Fluminense,80,2008; Marcelo,LB,Fluminense,72,2006
BRA 10s: Neymar,LW,Barcelona,92; Thiago Silva,CB,PSG,89; Marcelo,LB,Real Madrid,88; Dani Alves,RB,Barcelona,88; Casemiro,DM,Real Madrid,87; Philippe Coutinho,AM,Liverpool,87; Alisson,GK,Roma,86; Firmino,ST,Liverpool,86; Fernandinho,DM,Manchester City,85; Miranda,CB,Atlético Madrid,84; David Luiz,CB,Chelsea,84; Willian,RW,Chelsea,84; Hulk,RW,Porto,83; Douglas Costa,RW,Bayern,83; Gabriel Jesus,ST,Manchester City,83,2018; Jefferson,GK,Botafogo,77; Neymar,LW,Santos,84,2011; Kaká,AM,Real Madrid,85,2011; Thiago Silva,CB,Milan,87,2011; Ronaldinho,AM,Atlético Mineiro,82,2013; Firmino,AM,Hoffenheim,80,2014; Gabriel Jesus,ST,Palmeiras,76,2016; Vinícius Jr.,LW,Flamengo,74,2018; Filipe Luís,LB,Atlético Madrid,85; Alex Sandro,LB,Juventus,84; Lucas Moura,RW,PSG,82; Allan,DM,Napoli,82; Arthur,CM,Barcelona,81,2019; Luiz Gustavo,DM,Wolfsburg,82; Dante,CB,Bayern,82,2013; Ganso,AM,Santos,81,2011; Casemiro,DM,Porto,78,2015; Willian,RW,Shakhtar Donetsk,79,2012; Fernandinho,DM,Shakhtar Donetsk,80,2012; Douglas Costa,RW,Shakhtar Donetsk,80,2014; Hulk,RW,Zenit,84,2016; David Luiz,CB,Benfica,81,2010; Miranda,CB,São Paulo,80,2010; Marquinhos,CB,Roma,76,2013; Marquinhos,CB,PSG,85,2017; Militão,CB,Porto,79,2019; Ederson,GK,Benfica,79,2016; Ederson,GK,Manchester City,85,2018; Gabriel,CB,Lille,77,2019; Fabinho,DM,Monaco,83,2017; Fabinho,DM,Liverpool,86,2019; Philippe Coutinho,AM,Inter,75,2011; Philippe Coutinho,AM,Barcelona,84,2018; Richarlison,ST,Everton,80,2019; Raphinha,RW,Sporting CP,75,2018; Rodrygo,RW,Santos,72,2018; Vinícius Jr.,LW,Real Madrid,80,2019; Paquetá,AM,Flamengo,74,2018; Martinelli,LW,Arsenal,72,2019; Alisson,GK,Internacional,78,2014; Dani Alves,RB,Juventus,84,2017; Bruno Guimarães,CM,Atlético Paranaense,74,2019; Robinho,LW,Milan,81,2011
BRA 20s: Vinícius Jr.,LW,Real Madrid,91; Alisson,GK,Liverpool,89; Raphinha,RW,Barcelona,88; Neymar,LW,PSG,88,2021; Marquinhos,CB,PSG,87; Ederson,GK,Manchester City,87; Gabriel,CB,Arsenal,86; Rodrygo,RW,Real Madrid,85; Bruno Guimarães,CM,Newcastle,85; Militão,CB,Real Madrid,85; Fabinho,DM,Liverpool,84; Bremer,CB,Juventus,84; Paquetá,AM,West Ham,83; Martinelli,LW,Arsenal,83; Richarlison,ST,Tottenham,81; Danilo,RB,Juventus,80; Raphinha,RW,Leeds United,81,2021; Thiago Silva,CB,Chelsea,85,2022; Casemiro,DM,Manchester United,84,2023; Endrick,ST,Palmeiras,75,2023; Endrick,ST,Real Madrid,78,2024; Savinho,RW,Girona,80,2024; Savinho,RW,Manchester City,82,2025; Estêvão,RW,Palmeiras,78,2024; Estêvão,RW,Chelsea,81,2025; João Pedro,ST,Brighton,80,2024; João Pedro,ST,Chelsea,83,2025; Matheus Cunha,ST,Wolves,82,2024; Matheus Cunha,ST,Manchester United,83,2025; Pedro,ST,Flamengo,80; Antony,RW,Ajax,80,2021; Antony,RW,Real Betis,81,2025; Neymar,LW,Al-Hilal,82,2023; Neymar,LW,Santos,80,2025; Hulk,ST,Atlético Mineiro,83,2021; Bruno Guimarães,CM,Lyon,81,2021; Paquetá,AM,Lyon,81,2021; Bremer,CB,Torino,81,2021; Gabriel Jesus,ST,Arsenal,83,2023
ARG 60s: Di Stéfano,ST,Real Madrid,95; Sívori,AM,Juventus,90; Carrizo,GK,River Plate,85; Rattín,DM,Boca Juniors,84; Marzolini,LB,Boca Juniors,84; Perfumo,CB,Racing Club,84; Sanfilippo,ST,San Lorenzo,83; Artime,ST,Independiente,83; Onega,AM,River Plate,82; Oscar Más,LW,River Plate,80; Antonio Roma,GK,Boca Juniors,80; Basile,CB,Racing Club,79; Corbatta,RW,Racing Club,83; Rojitas,AM,Boca Juniors,82; Angelillo,ST,Inter,84,1959; Di Stéfano,ST,Millonarios,88,1952
ARG 70s: Kempes,ST,Valencia,90; Passarella,CB,River Plate,89; Fillol,GK,River Plate,87; Bochini,AM,Independiente,86; Ardiles,CM,Huracán,85; Yazalde,ST,Sporting CP,84; Houseman,RW,Huracán,83; Luque,ST,River Plate,83; Gallego,DM,Newell's Old Boys,82; Babington,AM,Huracán,81; Tarantini,LB,Boca Juniors,80; Ricky Villa,CM,Tottenham,80; Galván,CB,Talleres,79; Olguín,RB,San Lorenzo,79; Maradona,AM,Argentinos Juniors,88,1979; Bianchi,ST,Vélez Sarsfield,84,1972; Bianchi,ST,Reims,86,1976; Norberto Alonso,AM,River Plate,85; Brindisi,AM,Huracán,83; Bertoni,RW,Independiente,82; Kempes,ST,Rosario Central,86,1974
ARG 80s: Maradona,AM,Napoli,97; Burruchaga,CM,Nantes,85; Valdano,ST,Real Madrid,85; Ruggeri,CB,River Plate,85; Ramón Díaz,ST,Fiorentina,82; Batista,DM,Argentinos Juniors,82; Pumpido,GK,River Plate,81; Brown,CB,Estudiantes,80; Héctor Enrique,CM,River Plate,80; Giusti,RB,Independiente,79; Olarticoechea,LB,River Plate,79; Pasculli,ST,Lecce,78; Maradona,AM,Boca Juniors,91,1981; Maradona,AM,Barcelona,93,1983; Borghi,AM,Argentinos Juniors,82; Redondo,DM,Argentinos Juniors,77,1989; Passarella,CB,Fiorentina,86,1984
ARG 90s: Batistuta,ST,Fiorentina,91; Redondo,DM,Real Madrid,88; Verón,CM,Lazio,88; Zanetti,RB,Inter,87; Crespo,ST,Parma,87; Caniggia,ST,Atalanta,86; Simeone,CM,Atlético Madrid,86; Ortega,AM,River Plate,85; Claudio López,LW,Valencia,85; Sensini,CB,Parma,84; Gallardo,AM,River Plate,84; Balbo,ST,Roma,84; Roa,GK,Mallorca,83; Almeyda,DM,Lazio,82; Goycochea,GK,Millonarios,81; Batistuta,ST,Boca Juniors,84,1991; Redondo,DM,Tenerife,83,1992; Sorín,LB,River Plate,82; Crespo,ST,River Plate,80,1995
ARG 00s: Messi,RW,Barcelona,92; Riquelme,AM,Villarreal,88; Ayala,CB,Valencia,88; Zanetti,RB,Inter,87; Agüero,ST,Atlético Madrid,87,2008; Tevez,ST,Manchester United,86,2008; Mascherano,DM,Liverpool,86; Cambiasso,CM,Inter,86; Aimar,AM,Valencia,86; Milito,ST,Inter,86; Samuel,CB,Inter,86; Saviola,ST,Barcelona,84; Heinze,LB,Manchester United,84; Abbondanzieri,GK,Boca Juniors,80; Batistuta,ST,Roma,88,2001; Tevez,ST,Boca Juniors,82,2003; Agüero,ST,Independiente,75,2004; Tevez,ST,Corinthians,84,2005; Di María,LW,Benfica,80,2009; Higuaín,ST,Real Madrid,84,2009; Gago,CM,Real Madrid,80,2008; Maxi Rodríguez,RW,Atlético Madrid,82; Lucho González,CM,Porto,83; Palermo,ST,Boca Juniors,84,2000; Crespo,ST,Chelsea,84,2004; Higuaín,ST,River Plate,75,2006
ARG 10s: Messi,RW,Barcelona,97; Agüero,ST,Manchester City,90; Di María,LW,Real Madrid,87; Higuaín,ST,Napoli,87; Dybala,AM,Juventus,87; Mascherano,DM,Barcelona,86; Icardi,ST,Inter,85; Otamendi,CB,Manchester City,84; Zabaleta,RB,Manchester City,83; Garay,CB,Benfica,83; Biglia,DM,Lazio,83; Lavezzi,RW,Napoli,83; Banega,CM,Sevilla,83; Rojo,LB,Manchester United,80; Sergio Romero,GK,Sampdoria,79; Tevez,ST,Manchester City,87,2011; Dybala,AM,Palermo,80,2014; Tevez,ST,Juventus,86,2014; Higuaín,ST,Juventus,87,2017; Lautaro,ST,Racing Club,78,2018; Pastore,AM,Palermo,80,2011; Pastore,AM,PSG,83,2013; Lamela,RW,Roma,80,2013; Lamela,RW,Tottenham,81,2016; Correa,ST,Atlético Madrid,82,2019; Paredes,DM,Zenit,80,2018; Papu Gómez,LW,Atalanta,84,2019; Gaitán,RW,Benfica,81; Armani,GK,River Plate,80; Lo Celso,CM,Real Betis,81,2019; Palacio,ST,Genoa,80,2012; Palacio,ST,Inter,81,2014
ARG 20s: Messi,RW,PSG,93,2022; Lautaro,ST,Inter,89; Julián Álvarez,ST,Atlético Madrid,87; Emi Martínez,GK,Aston Villa,87; Mac Allister,CM,Liverpool,86; Cristian Romero,CB,Tottenham,85; Di María,RW,PSG,85; Enzo Fernández,CM,Chelsea,84; De Paul,CM,Atlético Madrid,84; Lisandro,CB,Manchester United,83; Molina,RB,Atlético Madrid,80; Tagliafico,LB,Lyon,80; Garnacho,LW,Manchester United,80; Messi,RW,Inter Miami,89,2024; Almada,AM,Botafogo,80,2024; Nico Paz,AM,Como,82; Mastantuono,AM,River Plate,74,2024; Mastantuono,AM,Real Madrid,77,2025; Nico González,LW,Fiorentina,82,2023; Palacios,CM,Bayer Leverkusen,83; Giuliano Simeone,RW,Atlético Madrid,79; Rulli,GK,Marseille,81; Paredes,DM,PSG,81,2021; Julián Álvarez,ST,River Plate,79,2021; Enzo Fernández,CM,Benfica,82,2022; Mac Allister,CM,Brighton,82,2022; Cristian Romero,CB,Atalanta,82,2021; Lisandro,CB,Ajax,82,2022
GER 60s: Seeler,ST,Hamburger SV,89; Beckenbauer,CM,Bayern,88; Fritz Walter,AM,Kaiserslautern,87; Schnellinger,LB,Milan,85; Rahn,RW,Rot-Weiss Essen,84; Haller,AM,Bologna,84; Tilkowski,GK,Borussia Dortmund,82; Schulz,CB,Hamburger SV,82; Emmerich,ST,Borussia Dortmund,82; Held,LW,Borussia Dortmund,80; Höttges,RB,Werder Bremen,80; Weber,CB,Köln,80; Morlock,ST,Nürnberg,83,1955; Eckel,CM,Kaiserslautern,80,1955; Schäfer,LW,Köln,83; Overath,CM,Köln,84,1966; Gerd Müller,ST,Bayern,88,1969; Maier,GK,Bayern,82,1967
GER 70s: Beckenbauer,CB,Bayern,94; Gerd Müller,ST,Bayern,93; Maier,GK,Bayern,89; Breitner,LB,Bayern,88; Netzer,AM,Borussia Mönchengladbach,88; Vogts,RB,Borussia Mönchengladbach,86; Heynckes,ST,Borussia Mönchengladbach,86; Overath,CM,Köln,85; Bonhof,CM,Borussia Mönchengladbach,85; Hoeneß,RW,Bayern,85; Grabowski,RW,Eintracht Frankfurt,84; Schwarzenbeck,CB,Bayern,83; Hölzenbein,LW,Eintracht Frankfurt,82; Kleff,GK,Borussia Mönchengladbach,79; Klaus Fischer,ST,Schalke,85; Dieter Müller,ST,Köln,84; Breitner,LB,Real Madrid,87,1976; Netzer,CM,Real Madrid,86,1974; Stielike,DM,Borussia Mönchengladbach,82,1976; Rummenigge,RW,Bayern,85,1978
GER 80s: Rummenigge,ST,Bayern,91; Matthäus,CM,Bayern,89; Schumacher,GK,Köln,87; Schuster,AM,Barcelona,87; Völler,ST,Werder Bremen,86; Briegel,LB,Verona,85; Littbarski,RW,Köln,85; Magath,CM,Hamburger SV,85; Kaltz,RB,Hamburger SV,85; Karlheinz Förster,CB,Stuttgart,85; Stielike,DM,Real Madrid,85; Hrubesch,ST,Hamburger SV,84; Allofs,ST,Köln,84; Hansi Müller,CM,Stuttgart,83; Immel,GK,Borussia Dortmund,80; Matthäus,CM,Borussia Mönchengladbach,85,1982; Rummenigge,ST,Inter,85,1986; Klinsmann,ST,Stuttgart,84,1988; Berthold,RB,Eintracht Frankfurt,81,1986; Uwe Rahn,AM,Borussia Mönchengladbach,82; Völler,ST,Roma,87,1988; Häßler,AM,Köln,80,1989; Schuster,CM,Real Madrid,87,1989
GER 90s: Matthäus,CM,Inter,92; Sammer,CB,Borussia Dortmund,90; Klinsmann,ST,Inter,88,1990; Brehme,LB,Inter,87; Kohler,CB,Juventus,86; Möller,AM,Borussia Dortmund,86; Effenberg,CM,Bayern,86; Häßler,AM,Roma,85; Köpke,GK,Eintracht Frankfurt,85; Bierhoff,ST,Udinese,85; Illgner,GK,Köln,84; Buchwald,CB,Stuttgart,84; Ziege,LB,Bayern,83; Helmer,CB,Bayern,83; Riedle,ST,Borussia Dortmund,83; Reuter,RB,Borussia Dortmund,83; Klinsmann,ST,Tottenham,88,1995; Klinsmann,ST,Bayern,87,1996; Kirsten,ST,Bayer Leverkusen,85; Kuntz,ST,Kaiserslautern,82; Basler,RW,Bayern,83; Jeremies,DM,Bayern,80; Thon,CM,Schalke,82; Doll,AM,Lazio,81; Möller,AM,Juventus,86,1991; Sammer,DM,Inter,83,1992; Effenberg,CM,Fiorentina,84,1993
GER 00s: Kahn,GK,Bayern,90; Ballack,CM,Chelsea,89,2007; Klose,ST,Werder Bremen,87; Lahm,LB,Bayern,86; Lehmann,GK,Arsenal,85; Schweinsteiger,LW,Bayern,85; Frings,DM,Werder Bremen,84; Mertesacker,CB,Werder Bremen,83; Podolski,ST,Köln,83; Schneider,RW,Bayer Leverkusen,83; Hamann,DM,Liverpool,83; Metzelder,CB,Borussia Dortmund,82; Friedrich,RB,Hertha Berlin,81; Kurányi,ST,Schalke,81; Ballack,CM,Bayer Leverkusen,86,2002; Klose,ST,Kaiserslautern,82,2002; Ballack,CM,Bayern,88,2004; Neuer,GK,Schalke,84,2009; Özil,AM,Werder Bremen,84,2009; Rolfes,DM,Bayer Leverkusen,81; Lahm,LB,Stuttgart,80,2004; Mario Gómez,ST,Stuttgart,84,2008
GER 10s: Neuer,GK,Bayern,92; Kroos,CM,Real Madrid,90; Lahm,RB,Bayern,89; Schweinsteiger,CM,Bayern,88; Özil,AM,Arsenal,88; Thomas Müller,RW,Bayern,88; Hummels,CB,Borussia Dortmund,88; Boateng,CB,Bayern,87; Reus,LW,Borussia Dortmund,87; Götze,AM,Borussia Dortmund,85; ter Stegen,GK,Barcelona,85; Mario Gómez,ST,Bayern,85; Khedira,CM,Real Madrid,84; Klose,ST,Lazio,84; Höwedes,LB,Schalke,82; Özil,AM,Real Madrid,87,2012; Reus,LW,Borussia Mönchengladbach,84,2012; Kroos,CM,Bayern,86,2013; Gnabry,RW,Werder Bremen,80,2017; Gnabry,RW,Bayern,85,2019; Goretzka,CM,Schalke,81,2017; Werner,ST,RB Leipzig,85,2019; Draxler,LW,Schalke,81,2013; Schürrle,LW,Chelsea,81,2014; Emre Can,CM,Liverpool,81,2017; Hector,LB,Köln,80; Weigl,DM,Borussia Dortmund,80; ter Stegen,GK,Borussia Mönchengladbach,80,2013; Sané,LW,Schalke,79,2016; Sané,LW,Manchester City,85,2018; Gündoğan,CM,Borussia Dortmund,83,2013; Havertz,AM,Bayer Leverkusen,82,2019; Kimmich,RB,Bayern,87,2018; Rüdiger,CB,Roma,80,2016; Rüdiger,CB,Chelsea,82,2019; Podolski,LW,Arsenal,81,2013
GER 20s: Musiala,AM,Bayern,88; Wirtz,AM,Bayer Leverkusen,88; Kimmich,DM,Bayern,88; Kroos,CM,Real Madrid,88; Rüdiger,CB,Real Madrid,87; Gündoğan,CM,Manchester City,87; ter Stegen,GK,Barcelona,87; Havertz,ST,Arsenal,84; Sané,RW,Bayern,84; Tah,CB,Bayer Leverkusen,84; Schlotterbeck,CB,Borussia Dortmund,82; Raum,LB,RB Leipzig,80; Füllkrug,ST,Borussia Dortmund,80; Andrich,DM,Bayer Leverkusen,80; Baumann,GK,Hoffenheim,79; Goretzka,CM,Bayern,86,2021; Werner,ST,Chelsea,81,2021; Woltemade,ST,Stuttgart,79,2025; Woltemade,ST,Newcastle,81,2026; Undav,ST,Stuttgart,80; Mittelstädt,LB,Stuttgart,79; Adeyemi,RW,Borussia Dortmund,80; Groß,CM,Brighton,81,2023; Pavlović,DM,Bayern,81; Havertz,AM,Chelsea,82,2021; Wirtz,AM,Liverpool,86,2026
ITA 60s: Rivera,AM,Milan,90; Riva,LW,Cagliari,90; Facchetti,LB,Inter,89; Mazzola,AM,Inter,88; Boniperti,ST,Juventus,85; Burgnich,RB,Inter,85; Picchi,CB,Inter,84; Corso,LW,Inter,84; Sarti,GK,Inter,84; Cesare Maldini,CB,Milan,84; Trapattoni,DM,Milan,82; Bulgarelli,CM,Bologna,82; Domenghini,RW,Inter,82; Anastasi,ST,Juventus,81; Prati,ST,Milan,84,1968; Altafini,ST,Milan,87,1962; Altafini,ST,Napoli,85,1967; Ferrini,CM,Torino,80; Meroni,RW,Torino,82; Capello,CM,Roma,76,1968; Zoff,GK,Napoli,80,1968
ITA 70s: Zoff,GK,Juventus,90; Scirea,CB,Juventus,88; Paolo Rossi,ST,Vicenza,86; Bettega,ST,Juventus,86; Antognoni,AM,Fiorentina,85; Causio,RW,Juventus,84; Benetti,DM,Milan,84; Chinaglia,ST,Lazio,84; Boninsegna,ST,Inter,84; Graziani,ST,Torino,83; Pulici,ST,Torino,83; Albertosi,GK,Cagliari,82; Spinosi,CB,Juventus,80; Cuccureddu,RB,Juventus,80; Maldera,LB,Milan,80; Capello,CM,Juventus,83; Gentile,RB,Juventus,84,1977; Re Cecconi,CM,Lazio,80; Altafini,ST,Juventus,80,1973
ITA 80s: Baresi,CB,Milan,92; Paolo Rossi,ST,Juventus,89; Vialli,ST,Sampdoria,87; Cabrini,LB,Juventus,86; Tardelli,CM,Juventus,86; Bruno Conti,RW,Roma,86; Mancini,AM,Sampdoria,86; Zenga,GK,Inter,86; Bergomi,RB,Inter,85; Gentile,CB,Juventus,85; Altobelli,ST,Inter,85; Donadoni,RW,Milan,85; Ancelotti,CM,Roma,84; Giannini,AM,Roma,84; Tacconi,GK,Juventus,82; Roberto Baggio,AM,Fiorentina,87,1989; Ferrara,CB,Napoli,83,1988; De Napoli,CM,Napoli,81; Bagni,CM,Napoli,81; Ferri,CB,Inter,81; Vierchowod,CB,Sampdoria,85; Maldini,LB,Milan,82,1987
ITA 90s: Roberto Baggio,AM,Juventus,93,1993; Maldini,LB,Milan,93; Del Piero,ST,Juventus,90; Nesta,CB,Lazio,89; Cannavaro,CB,Parma,89; Vieri,ST,Lazio,88; Peruzzi,GK,Juventus,87; Zola,AM,Parma,87; Costacurta,CB,Milan,86; Signori,ST,Lazio,86; Albertini,CM,Milan,85; Pagliuca,GK,Sampdoria,85; Ravanelli,ST,Juventus,84; Lentini,RW,Milan,83; Dino Baggio,CM,Parma,82; Panucci,RB,Milan,82; Zola,AM,Napoli,84,1991; Roberto Baggio,AM,Milan,87,1996; Totti,AM,Roma,86,1998; Inzaghi,ST,Juventus,84,1998; Buffon,GK,Parma,87,1999; Ferrara,CB,Juventus,85; Schillaci,ST,Juventus,84,1990; Lombardo,RW,Sampdoria,82; Torricelli,RB,Juventus,80; Di Livio,RW,Juventus,80; Conte,CM,Juventus,83; Di Matteo,CM,Chelsea,81,1997; Enrico Chiesa,ST,Parma,83; Di Canio,ST,West Ham,84,1999; Vialli,ST,Juventus,87,1995; Vialli,ST,Chelsea,82,1997; Zola,AM,Chelsea,87,1997; Vieri,ST,Atlético Madrid,88,1998; Inzaghi,ST,Atalanta,84,1997; Toldo,GK,Fiorentina,86,1998; Roberto Baggio,AM,Bologna,86,1998
ITA 00s: Buffon,GK,Juventus,92; Cannavaro,CB,Juventus,91; Totti,AM,Roma,90; Pirlo,DM,Milan,90; Nesta,CB,Milan,90; Maldini,CB,Milan,89; Inzaghi,ST,Milan,86; Toni,ST,Fiorentina,86; Zambrotta,RB,Juventus,86; Gattuso,DM,Milan,85; De Rossi,DM,Roma,85; Toldo,GK,Inter,84; Camoranesi,RW,Juventus,83; Materazzi,CB,Inter,83; Gilardino,ST,Milan,83; Grosso,LB,Palermo,82; Roberto Baggio,AM,Brescia,86,2001; Vieri,ST,Inter,89,2002; Cannavaro,CB,Real Madrid,89,2007; Cassano,ST,Roma,84,2003; Cassano,ST,Sampdoria,83,2009; Perrotta,CM,Roma,81; Oddo,RB,Milan,80; Iaquinta,ST,Udinese,80; Abbiati,GK,Milan,79; Barzagli,CB,Wolfsburg,81,2009; Toni,ST,Bayern,85,2008; Balotelli,ST,Inter,78,2009; Montolivo,CM,Fiorentina,81,2009
ITA 10s: Buffon,GK,Juventus,88; Chiellini,CB,Juventus,88; Pirlo,CM,Juventus,88; Bonucci,CB,Juventus,87; Verratti,CM,PSG,86; Insigne,LW,Napoli,86; Immobile,ST,Lazio,86; Barzagli,CB,Juventus,85; Marchisio,CM,Juventus,84; Jorginho,DM,Chelsea,84; Balotelli,ST,Milan,82; Candreva,RW,Lazio,81; Florenzi,RB,Roma,80; Sirigu,GK,PSG,80; De Sciglio,LB,Milan,79; Di Natale,ST,Udinese,86,2011; Belotti,ST,Torino,83; Bernardeschi,RW,Fiorentina,80; Romagnoli,CB,Milan,81; El Shaarawy,LW,Milan,81,2013; Pellè,ST,Southampton,79; Immobile,ST,Torino,83,2014; Barella,CM,Cagliari,79,2019; Tonali,CM,Brescia,76,2019; Balotelli,ST,Manchester City,82,2012
ITA 20s: Donnarumma,GK,PSG,88; Barella,CM,Inter,87; Bastoni,CB,Inter,86; Dimarco,LB,Inter,85; Chiesa,RW,Juventus,84; Di Lorenzo,RB,Napoli,84; Tonali,CM,Newcastle,83; Retegui,ST,Atalanta,82; Vicario,GK,Tottenham,82; Calafiori,CB,Arsenal,81; Frattesi,CM,Inter,81; Spinazzola,LB,Roma,81; Gianluca Mancini,CB,Roma,80; Scamacca,ST,Atalanta,80; Locatelli,DM,Juventus,80; Tonali,CM,Milan,84,2022; Chiesa,RW,Fiorentina,83,2020; Kean,ST,Fiorentina,82; Udogie,LB,Tottenham,80; Raspadori,ST,Napoli,79; Lorenzo Pellegrini,AM,Roma,81; Cristante,CM,Roma,79; Buongiorno,CB,Napoli,81; Politano,RW,Napoli,80; Zaccagni,LW,Lazio,80; Ricci,CM,Torino,79; Donnarumma,GK,Manchester City,87,2026; Calafiori,CB,Bologna,80,2024
FRA 60s: Kopa,RW,Real Madrid,90; Fontaine,ST,Reims,90; Piantoni,LW,Reims,83; Jonquet,CB,Reims,82; Vincent,LW,Reims,81; Bosquier,CB,Saint-Étienne,81; Combin,ST,Lyon,80; Penverne,CM,Reims,80; Herbin,CM,Saint-Étienne,80; Marche,LB,Racing Paris,80; Abbes,GK,Saint-Étienne,80; Wisnieski,RW,Lens,79; Colonna,GK,Reims,79; Kopa,RW,Reims,88,1956; Gondet,ST,Nantes,80; Jean Djorkaeff,CB,Lyon,80
FRA 70s: Platini,AM,Nancy,87; Trésor,CB,Marseille,86; Rocheteau,RW,Saint-Étienne,84; Lacombe,ST,Lyon,82; Henri Michel,CM,Nantes,82; Revelli,ST,Saint-Étienne,82; Larqué,CM,Saint-Étienne,81; Six,LW,Lens,81; Janvion,RB,Saint-Étienne,80; Christian Lopez,CB,Saint-Étienne,80; Bathenay,CM,Saint-Étienne,80; Guillou,AM,Angers,80; Baratelli,GK,Nice,79; Bracci,LB,Marseille,78; Carnus,GK,Saint-Étienne,77; Bereta,LW,Saint-Étienne,81
FRA 80s: Platini,AM,Juventus,94; Giresse,CM,Bordeaux,87; Tigana,CM,Bordeaux,87; Bossis,CB,Nantes,86; Luis Fernández,DM,PSG,85; Amoros,RB,Monaco,85; Battiston,CB,Bordeaux,83; Bats,GK,Auxerre,83; Bellone,LW,Monaco,82; Stopyra,ST,Toulouse,81; Ferreri,AM,Auxerre,81; Le Roux,CB,Nantes,80; Ettori,GK,Monaco,80; Tusseau,LB,Bordeaux,79; Platini,AM,Saint-Étienne,90,1980; Papin,ST,Club Brugge,79,1986; Papin,ST,Marseille,87,1989; Cantona,ST,Auxerre,80,1987; Deschamps,DM,Nantes,77,1988; Desailly,CB,Nantes,80,1989
FRA 90s: Zidane,AM,Juventus,93,1998; Cantona,ST,Manchester United,89; Papin,ST,Marseille,89; Desailly,CB,Milan,88; Thuram,RB,Parma,88; Deschamps,DM,Juventus,86; Blanc,CB,Marseille,86; Lizarazu,LB,Bayern,86; Barthez,GK,Monaco,86; Djorkaeff,AM,Inter,86; Ginola,LW,Newcastle,85; Petit,CM,Arsenal,84; Boli,CB,Marseille,83; Karembeu,CM,Real Madrid,82; Dugarry,ST,Bordeaux,80; Cantona,ST,Leeds United,85,1992; Zidane,AM,Bordeaux,86,1994; Henry,LW,Monaco,80,1997; Deschamps,DM,Marseille,83,1992; Desailly,CB,Marseille,85,1993; Thuram,RB,Monaco,80,1993; Pires,LW,Metz,80,1997; Pires,LW,Marseille,81,1999; Anelka,ST,Arsenal,83,1998; Leboeuf,CB,Chelsea,81; Djorkaeff,AM,Monaco,83,1993; Blanc,CB,Montpellier,80,1990; Makélélé,DM,Nantes,78,1995; Makélélé,DM,Celta Vigo,82,1999; Trezeguet,ST,Monaco,82,1998
FRA 00s: Zidane,AM,Real Madrid,94; Henry,ST,Arsenal,93; Vieira,CM,Arsenal,89; Makélélé,DM,Chelsea,87; Pires,LW,Arsenal,87; Trezeguet,ST,Juventus,87; Evra,LB,Manchester United,85; Gallas,CB,Chelsea,84; Benzema,ST,Lyon,84; Coupet,GK,Lyon,84; Sagnol,RB,Bayern,83; Abidal,LB,Barcelona,83; Malouda,LW,Chelsea,82; Wiltord,RW,Arsenal,82; Mexès,CB,Roma,81; Toulalan,DM,Lyon,81; Landreau,GK,Nantes,80; Ribéry,LW,Marseille,84,2006; Henry,ST,Barcelona,88,2009; Saha,ST,Manchester United,81; Cissé,ST,Auxerre,83,2003; Cissé,ST,Liverpool,80,2005; Malouda,LW,Lyon,81,2005; Mandanda,GK,Marseille,80,2008; Nasri,AM,Marseille,78,2007; Clichy,LB,Arsenal,80; Sagna,RB,Arsenal,82; Anelka,ST,Real Madrid,80,2000; Anelka,ST,Chelsea,85,2009; Makélélé,DM,Real Madrid,87,2002; Desailly,CB,Chelsea,86,2001; Thuram,CB,Juventus,87,2003
FRA 10s: Griezmann,AM,Atlético Madrid,89; Kanté,DM,Chelsea,89,2018; Ribéry,LW,Bayern,89; Mbappé,RW,PSG,88,2018; Benzema,ST,Real Madrid,87; Pogba,CM,Juventus,87; Varane,CB,Real Madrid,87; Lloris,GK,Tottenham,87; Payet,AM,West Ham,84; Matuidi,CM,PSG,84; Umtiti,CB,Barcelona,84; Giroud,ST,Arsenal,83; Koscielny,CB,Arsenal,83; Lucas Hernández,LB,Atlético Madrid,82; Mandanda,GK,Marseille,82; Pavard,RB,Stuttgart,81; Griezmann,LW,Real Sociedad,80,2013; Kanté,CM,Leicester City,84,2016; Mbappé,ST,Monaco,84,2017; Dembélé,RW,Borussia Dortmund,82,2017; Dembélé,RW,Barcelona,84,2019; Lacazette,ST,Lyon,84,2015; Lacazette,ST,Arsenal,83,2018; Martial,ST,Monaco,78,2015; Martial,ST,Manchester United,82,2016; Coman,LW,Bayern,84; Cabaye,CM,Newcastle,80,2012; Mendy,LB,Monaco,80,2017; Sissoko,CM,Newcastle,79; Lemar,LW,Monaco,82,2017; Giroud,ST,Montpellier,79,2012; Giroud,ST,Chelsea,81,2019; Kanté,DM,Caen,78,2014; Nasri,AM,Arsenal,84,2011; Nasri,AM,Manchester City,83,2012; Nkunku,AM,PSG,76,2019; Lloris,GK,Lyon,82,2011
FRA 20s: Mbappé,ST,Real Madrid,92; Benzema,ST,Real Madrid,91; Dembélé,RW,PSG,90; Saliba,CB,Arsenal,88; Maignan,GK,Milan,87; Olise,RW,Bayern,86; Tchouaméni,DM,Real Madrid,85; Theo Hernández,LB,Milan,85; Koundé,RB,Barcelona,85; Camavinga,CM,Real Madrid,84; Upamecano,CB,Bayern,84; Konaté,CB,Liverpool,84; Doué,LW,PSG,84; Marcus Thuram,ST,Inter,84; Rabiot,CM,Marseille,82; Barcola,LW,PSG,82; Griezmann,ST,Barcelona,85,2020; Griezmann,AM,Atlético Madrid,86,2023; Cherki,AM,Lyon,82,2024; Cherki,AM,Manchester City,84,2026; Zaïre-Emery,CM,PSG,81; Kolo Muani,ST,Eintracht Frankfurt,83,2022; Kolo Muani,ST,PSG,78,2024; Youssouf Fofana,CM,Monaco,81,2022; Manu Koné,CM,Roma,81; Ekitiké,ST,Eintracht Frankfurt,82,2025; Ekitiké,ST,Liverpool,83,2026; Mateta,ST,Crystal Palace,81; Chevalier,GK,Lille,80,2024; Nkunku,AM,RB Leipzig,85,2022; Nkunku,AM,Chelsea,79,2024; Camavinga,CM,Rennes,78,2020; Tchouaméni,DM,Monaco,82,2021; Koundé,CB,Sevilla,83,2021; Saliba,CB,Marseille,82,2022; Maignan,GK,Lille,83,2020; Olise,RW,Crystal Palace,82,2023; Barcola,LW,Lyon,77,2023; Doué,RW,Rennes,77,2023; Marcus Thuram,ST,Borussia Mönchengladbach,81,2022; Konaté,CB,RB Leipzig,80,2020; Giroud,ST,Milan,81,2022
ENG 60s: Bobby Charlton,AM,Manchester United,92; Moore,CB,West Ham,91; Banks,GK,Leicester City,90; Matthews,RW,Blackpool,89; Greaves,ST,Tottenham,89; Duncan Edwards,CM,Manchester United,89; Finney,LW,Preston North End,88; Hurst,ST,West Ham,87; Peters,CM,West Ham,85; Ball,CM,Everton,85; Ray Wilson,LB,Everton,84; Jack Charlton,CB,Leeds United,84; Stiles,DM,Manchester United,84; Hunt,ST,Liverpool,84; Cohen,RB,Fulham,83; Armfield,RB,Blackpool,82; Springett,GK,Sheffield Wednesday,80; Haynes,AM,Fulham,86; Billy Wright,CB,Wolves,86,1955; Lofthouse,ST,Bolton Wanderers,85,1955; Greaves,ST,Chelsea,85,1960; Greaves,ST,Milan,82,1961; Ball,CM,Blackpool,80,1964; Bobby Smith,ST,Tottenham,82
ENG 70s: Keegan,ST,Liverpool,89; Shilton,GK,Nottingham Forest,88; Clemence,GK,Liverpool,87; Colin Bell,CM,Manchester City,86; Emlyn Hughes,CB,Liverpool,85; Trevor Francis,ST,Nottingham Forest,85; Brooking,CM,West Ham,84; Neal,RB,Liverpool,84; Allan Clarke,ST,Leeds United,84; McFarland,CB,Derby County,83; Channon,ST,Southampton,83; Ray Kennedy,LW,Liverpool,83; Hunter,CB,Leeds United,83; Bowles,AM,QPR,82; McDermott,CM,Liverpool,82; Viv Anderson,RB,Nottingham Forest,81; Mick Mills,LB,Ipswich,81; Keegan,ST,Hamburger SV,90,1979; Currie,AM,Sheffield United,84; Macdonald,ST,Newcastle,84; Osgood,ST,Chelsea,84; Phil Thompson,CB,Liverpool,82; Woodcock,ST,Nottingham Forest,81; Coppell,RW,Manchester United,81; Dave Watson,CB,Manchester City,80; Banks,GK,Stoke City,87,1971; Trevor Francis,ST,Birmingham City,84,1975
ENG 80s: Bryan Robson,CM,Manchester United,88; Lineker,ST,Barcelona,88,1988; Barnes,LW,Liverpool,87; Shilton,GK,Southampton,87; Hoddle,AM,Tottenham,86; Beardsley,AM,Liverpool,85; Sansom,LB,Arsenal,84; Butcher,CB,Ipswich,84; Waddle,RW,Tottenham,84; Wilkins,CM,Milan,83; McMahon,CM,Liverpool,82; Des Walker,CB,Nottingham Forest,82; Trevor Steven,RW,Everton,82; Gary Stevens,RB,Everton,81; Woods,GK,Rangers,80; Lineker,ST,Everton,87,1986; Hateley,ST,Milan,81,1985; Peter Reid,CM,Everton,82; Rocastle,RW,Arsenal,81; Hoddle,AM,Monaco,85,1988; Adams,CB,Arsenal,80,1989; Gascoigne,AM,Newcastle,80,1987; Pearce,LB,Nottingham Forest,82,1988; Keegan,ST,Southampton,85,1981; Trevor Francis,ST,Sampdoria,83,1983
ENG 90s: Shearer,ST,Blackburn Rovers,90; Gascoigne,AM,Tottenham,88; Beckham,RW,Manchester United,87; Seaman,GK,Arsenal,86; Adams,CB,Arsenal,86; Platt,AM,Sampdoria,85; Pearce,LB,Nottingham Forest,85; Ian Wright,ST,Arsenal,85; Fowler,ST,Liverpool,85; Waddle,RW,Marseille,85; Ince,CM,Manchester United,84; McManaman,LW,Liverpool,84; Sheringham,ST,Manchester United,84; Le Tissier,AM,Southampton,84; Campbell,CB,Tottenham,84; Gary Neville,RB,Manchester United,83; Le Saux,LB,Blackburn Rovers,81; Lineker,ST,Tottenham,86,1991; Lampard,CM,West Ham,78,1999; Andy Cole,ST,Newcastle,86,1994; Andy Cole,ST,Manchester United,85,1998; Les Ferdinand,ST,Newcastle,84,1996; Anderton,RW,Tottenham,80; Flowers,GK,Blackburn Rovers,80; Butt,CM,Manchester United,80; Wise,CM,Chelsea,80; Shearer,ST,Southampton,78,1991; Shearer,ST,Newcastle,89,1997; Gascoigne,AM,Lazio,84,1993; Gascoigne,AM,Rangers,85,1996; Ince,CM,Inter,85,1996; Hateley,ST,Rangers,83,1993
ENG 00s: Gerrard,CM,Liverpool,90; Lampard,CM,Chelsea,89; Rooney,ST,Manchester United,89; Owen,ST,Liverpool,88; Ferdinand,CB,Manchester United,88; Terry,CB,Chelsea,88; Scholes,CM,Manchester United,87; Ashley Cole,LB,Chelsea,87; Beckham,RW,Real Madrid,86; Carragher,CB,Liverpool,83; Joe Cole,LW,Chelsea,83; Hargreaves,DM,Bayern,81; Crouch,ST,Liverpool,80; David James,GK,Portsmouth,80; Wes Brown,RB,Manchester United,79; Paul Robinson,GK,Tottenham,79; Rooney,ST,Everton,80,2003; Carrick,CM,Tottenham,80,2005; Carrick,CM,Manchester United,84,2008; Defoe,ST,Tottenham,82; Wright-Phillips,RW,Manchester City,80; Ledley King,CB,Tottenham,83; Lennon,RW,Tottenham,80; McManaman,RW,Real Madrid,83,2001; Owen,ST,Newcastle,80,2006; Ferdinand,CB,Leeds United,84,2001; Beckham,RW,LA Galaxy,79,2008
ENG 10s: Kane,ST,Tottenham,89; Sterling,LW,Manchester City,86; Alexander-Arnold,RB,Liverpool,86; Walker,RB,Manchester City,85; Henderson,CM,Liverpool,84; Stones,CB,Manchester City,84; Hart,GK,Manchester City,84; Vardy,ST,Leicester City,84; Dele Alli,AM,Tottenham,83; Cahill,CB,Chelsea,83; Maguire,CB,Manchester United,82; Rose,LB,Tottenham,80; Dier,DM,Tottenham,79; Sturridge,ST,Chelsea,78,2011; Sturridge,ST,Liverpool,84,2014; Wilshere,CM,Arsenal,80; Walcott,RW,Arsenal,81; Lallana,AM,Liverpool,81; Trippier,RB,Tottenham,81; Sterling,LW,Liverpool,82,2014; Walker,RB,Tottenham,82,2015; Shaw,LB,Southampton,76,2014
ENG 20s: Bellingham,AM,Real Madrid,90; Kane,ST,Bayern,90; Foden,AM,Manchester City,88; Saka,RW,Arsenal,88; Rice,DM,Arsenal,87; Palmer,AM,Chelsea,87; Watkins,ST,Aston Villa,84; Rashford,LW,Manchester United,84; Reece James,RB,Chelsea,84; Pickford,GK,Everton,83; Guéhi,CB,Crystal Palace,83; Shaw,LB,Manchester United,82; Konsa,CB,Aston Villa,81; Gallagher,CM,Atlético Madrid,80; Mainoo,CM,Manchester United,80; Ramsdale,GK,Arsenal,79; Bellingham,CM,Borussia Dortmund,85,2022; Grealish,LW,Aston Villa,83,2020; Grealish,LW,Manchester City,84,2022; Grealish,LW,Everton,82,2026; Mount,CM,Chelsea,83,2021; Mount,CM,Manchester United,77,2024; Eze,AM,Crystal Palace,83,2024; Eze,AM,Arsenal,84,2026; Anthony Gordon,LW,Newcastle,83; Morgan Rogers,AM,Aston Villa,82; Bowen,RW,West Ham,82; Toney,ST,Brentford,82,2023; Elliot Anderson,CM,Nottingham Forest,82; Wharton,CM,Crystal Palace,80; Dean Henderson,GK,Crystal Palace,80; Colwill,CB,Chelsea,80; Lewis-Skelly,LB,Arsenal,78; Trippier,RB,Atlético Madrid,83,2020; Trippier,RB,Newcastle,84,2023; Alexander-Arnold,RB,Real Madrid,86,2026; Bellingham,CM,Birmingham City,72,2020; Rice,DM,West Ham,84,2022; Palmer,AM,Manchester City,78,2023; Rashford,LW,Barcelona,81,2026
ESP 60s: Luis Suárez,AM,Inter,90; Gento,LW,Real Madrid,89; Kubala,AM,Barcelona,89; Amancio,RW,Real Madrid,86; Iribar,GK,Athletic Club,86; Ramallets,GK,Barcelona,84; Peiró,ST,Atlético Madrid,82; Marcelino,ST,Zaragoza,82; Pereda,AM,Barcelona,82; Zoco,CB,Real Madrid,82; Olivella,CB,Barcelona,80; Calleja,LB,Atlético Madrid,80; Rivilla,RB,Atlético Madrid,80; Fusté,CM,Barcelona,80; Del Sol,CM,Real Madrid,84,1961; Del Sol,CM,Juventus,85,1964; Reija,LB,Zaragoza,80; Lapetra,LW,Zaragoza,81; Garay,CB,Athletic Club,82
ESP 70s: Pirri,CM,Real Madrid,85; Santillana,ST,Real Madrid,85; Arconada,GK,Real Sociedad,84; Camacho,LB,Real Madrid,84; Juanito,RW,Real Madrid,84; Quini,ST,Sporting Gijón,84; Asensi,AM,Barcelona,82; Migueli,CB,Barcelona,82; Rexach,RW,Barcelona,81; Benito,CB,Real Madrid,81; Del Bosque,CM,Real Madrid,80; Velázquez,AM,Real Madrid,80; Rubén Cano,ST,Atlético Madrid,80; Dani,ST,Athletic Club,82; Miguel Ángel,GK,Real Madrid,80; Satrústegui,ST,Real Sociedad,81
ESP 80s: Butragueño,ST,Real Madrid,87; Zubizarreta,GK,Athletic Club,86; Míchel,RW,Real Madrid,85; Gordillo,LB,Real Betis,84; Martín Vázquez,CM,Real Madrid,83; Carrasco,LW,Barcelona,83; Goikoetxea,CB,Athletic Club,82; Víctor Muñoz,CM,Barcelona,82; Maceda,CB,Sporting Gijón,82; Ricardo Gallego,DM,Real Madrid,82; Señor,CM,Zaragoza,81; Chendo,RB,Real Madrid,81; Salinas,ST,Atlético Madrid,80; Sanchís,CB,Real Madrid,84; Begiristain,LW,Real Sociedad,80,1987; Pardeza,ST,Zaragoza,80; López Ufarte,LW,Real Sociedad,82; Zamora,AM,Real Sociedad,81
ESP 90s: Hierro,CB,Real Madrid,88; Guardiola,DM,Barcelona,86; Luis Enrique,CM,Barcelona,85; Caminero,AM,Atlético Madrid,84; Cañizares,GK,Valencia,84; Morientes,ST,Real Madrid,84; Julen Guerrero,AM,Athletic Club,84; Kiko,ST,Atlético Madrid,83; Nadal,CB,Barcelona,83; Bakero,AM,Barcelona,83; Alfonso,ST,Real Betis,82; Sergi,LB,Barcelona,82; Ferrer,RB,Barcelona,82; Amor,CM,Barcelona,80; Molina,GK,Atlético Madrid,80; Sanchís,CB,Real Madrid,85; Begiristain,LW,Barcelona,82,1992; Abelardo,CB,Barcelona,82; Fran,LW,Deportivo,83; De la Peña,AM,Barcelona,82,1997; Alkorta,CB,Athletic Club,81; Etxeberria,RW,Athletic Club,81; Luis Enrique,RW,Real Madrid,83,1993
ESP 00s: Casillas,GK,Real Madrid,91; Raúl,ST,Real Madrid,90; Xavi,CM,Barcelona,90; Puyol,CB,Barcelona,88; Fernando Torres,ST,Liverpool,88,2008; David Villa,ST,Valencia,88; Fàbregas,CM,Arsenal,86; Mendieta,CM,Valencia,86; Xabi Alonso,DM,Liverpool,86; Valerón,AM,Deportivo,85; Sergio Ramos,RB,Real Madrid,85; Senna,DM,Villarreal,84; Joaquín,RW,Real Betis,84; Reina,GK,Liverpool,84; Baraja,CM,Valencia,83; Marchena,CB,Valencia,82; Capdevila,LB,Villarreal,81; Fernando Torres,ST,Atlético Madrid,85,2004; Sergio Ramos,RB,Sevilla,78,2004; Tristán,ST,Deportivo,85,2002; Vicente,LW,Valencia,85; Albelda,DM,Valencia,82; Reyes,LW,Sevilla,80,2003; Reyes,LW,Arsenal,81,2005; Albiol,CB,Valencia,81; Helguera,CB,Real Madrid,82; Míchel Salgado,RB,Real Madrid,82; Cazorla,AM,Villarreal,83,2008; Arteta,CM,Everton,81,2007; Morientes,ST,Monaco,85,2004; Xabi Alonso,CM,Real Sociedad,81,2003
ESP 10s: Iniesta,CM,Barcelona,92; Xavi,CM,Barcelona,90; Sergio Ramos,CB,Real Madrid,90; Busquets,DM,Barcelona,89; David Silva,AM,Manchester City,89; Piqué,CB,Barcelona,88; Casillas,GK,Real Madrid,88; De Gea,GK,Manchester United,88; Jordi Alba,LB,Barcelona,86; David Villa,LW,Barcelona,86; Isco,AM,Real Madrid,85; Koke,CM,Atlético Madrid,85; Diego Costa,ST,Chelsea,85; Azpilicueta,RB,Chelsea,84; Mata,AM,Chelsea,84; Pedro,RW,Barcelona,83; Raúl,ST,Schalke,84,2011; Fernando Torres,ST,Chelsea,82,2012; Casillas,GK,Porto,84,2016; Rodri,DM,Atlético Madrid,82,2019; Thiago,CM,Barcelona,81,2012; Thiago,CM,Bayern,87,2017; Saúl,CM,Atlético Madrid,84; Asensio,RW,Real Madrid,82,2018; Jesús Navas,RW,Manchester City,80,2014; Nacho,CB,Real Madrid,81; Aspas,ST,Celta Vigo,84; Rodrigo,ST,Valencia,82; Parejo,CM,Valencia,83; Sergi Roberto,RB,Barcelona,80; Bellerín,RB,Arsenal,80; Llorente,ST,Athletic Club,83,2011; Llorente,ST,Juventus,80,2014; Cazorla,AM,Arsenal,85,2014; Albiol,CB,Napoli,82,2015; Fàbregas,CM,Barcelona,86,2012; Xabi Alonso,CM,Real Madrid,87,2011; Xabi Alonso,CM,Bayern,84,2015; De Gea,GK,Atlético Madrid,78,2011; Jordi Alba,LB,Valencia,80,2012; Dani Olmo,AM,Dinamo Zagreb,79,2019; Ferran Torres,RW,Valencia,77,2019; Grimaldo,LB,Benfica,80,2019
ESP 20s: Rodri,DM,Manchester City,91; Lamine Yamal,RW,Barcelona,90; Pedri,CM,Barcelona,88; Nico Williams,LW,Athletic Club,86; Carvajal,RB,Real Madrid,86; Dani Olmo,AM,Barcelona,85; Raya,GK,Arsenal,85; Fabián Ruiz,CM,PSG,84; Unai Simón,GK,Athletic Club,84; Laporte,CB,Manchester City,84; Zubimendi,DM,Arsenal,84; Gavi,CM,Barcelona,83; Merino,CM,Arsenal,83; Oyarzabal,ST,Real Sociedad,83; Le Normand,CB,Atlético Madrid,82; Cucurella,LB,Chelsea,82; Cubarsí,CB,Barcelona,82; Morata,ST,Atlético Madrid,82; Pedri,CM,Las Palmas,74,2020; Baena,AM,Villarreal,84; Porro,RB,Sporting CP,81,2022; Porro,RB,Tottenham,82,2024; Huijsen,CB,Bournemouth,79,2024; Huijsen,CB,Real Madrid,81,2026; Fermín López,AM,Barcelona,81; Grimaldo,LB,Bayer Leverkusen,85; Ferran Torres,RW,Manchester City,79,2021; Ferran Torres,ST,Barcelona,80,2024; Joan García,GK,Espanyol,80,2024; Joan García,GK,Barcelona,83,2026; Gerard Moreno,ST,Villarreal,83,2021; Parejo,CM,Villarreal,82,2021; Thiago,CM,Liverpool,85,2021; Jesús Navas,RW,Sevilla,81,2021; Dani Olmo,AM,RB Leipzig,82,2022; Merino,CM,Real Sociedad,84,2022; Albiol,CB,Villarreal,80,2021; Isco,AM,Real Betis,83,2024
NED 60s: Wilkes,AM,Valencia,86; Lenstra,AM,Heerenveen,85; Moulijn,LW,Feyenoord,85; Swart,RW,Ajax,83; Israël,CB,Feyenoord,83; Groot,ST,Ajax,81; Kruiver,ST,Feyenoord,80; Bennie Muller,CM,Ajax,80; Laseroms,CB,Feyenoord,80; Pieters Graafland,GK,Feyenoord,80; Bals,GK,Ajax,79; Cruyff,ST,Ajax,86,1968; Keizer,LW,Ajax,82,1966
NED 70s: Cruyff,ST,Ajax,96,1972; Neeskens,CM,Ajax,88; Krol,LB,Ajax,88; Rensenbrink,LW,Anderlecht,88; Van Hanegem,CM,Feyenoord,87; Rep,RW,Ajax,85; Haan,DM,Ajax,85; Keizer,LW,Ajax,85; Suurbier,RB,Ajax,83; Wim Jansen,CM,Feyenoord,83; Geels,ST,Ajax,83; René van de Kerkhof,RW,PSV,82; Rijsbergen,CB,Feyenoord,81; Hulshoff,CB,Ajax,81; Schrijvers,GK,Twente,80; Jongbloed,GK,FC Amsterdam,78; Cruyff,ST,Barcelona,95,1975; Haan,CM,Anderlecht,84,1977; Neeskens,CM,Barcelona,87,1976; Rep,RW,Valencia,83,1976; Van Beveren,GK,PSV,82; Willy van de Kerkhof,CM,PSV,81
NED 80s: Van Basten,ST,Milan,93,1988; Gullit,AM,Milan,92,1988; Rijkaard,DM,Milan,90; Ronald Koeman,CB,PSV,86; Van Breukelen,GK,PSV,85; Mühren,CM,Ajax,84; Vanenburg,RW,PSV,82; Van Tiggelen,LB,Anderlecht,82; Wouters,DM,Ajax,82; Kieft,ST,PSV,81; Bosman,ST,Ajax,81; Van Aerle,RB,PSV,80; Van Basten,ST,Ajax,89,1984; Gullit,AM,Feyenoord,86,1984; Gullit,AM,PSV,89,1986; Thijssen,CM,Ipswich,82,1981; Rijkaard,DM,Ajax,84,1985; Erwin Koeman,CM,PSV,80; Cruyff,AM,Feyenoord,85,1984
NED 90s: Bergkamp,ST,Arsenal,91; Stam,CB,Manchester United,88; Ronald Koeman,CB,Barcelona,88; Overmars,LW,Ajax,87; Davids,DM,Ajax,87; Seedorf,CM,Real Madrid,87; Van der Sar,GK,Ajax,87; Frank de Boer,CB,Ajax,86; Kluivert,ST,Ajax,86; Ronald de Boer,AM,Ajax,84; Blind,CB,Ajax,83; Reiziger,RB,Ajax,82; Winter,CM,Lazio,82; Zenden,LW,PSV,80; Bogarde,LB,Ajax,80; Bergkamp,ST,Ajax,88,1992; Bergkamp,ST,Inter,85,1994; Jonk,CM,Inter,81,1993; Roy,LW,Ajax,80,1991; Van Hooijdonk,ST,Celtic,81,1996; Van Hooijdonk,ST,Nottingham Forest,82,1998; De Goey,GK,Feyenoord,82,1994; Numan,LB,PSV,80,1996; Overmars,LW,Arsenal,86,1998; Davids,CM,Juventus,87,1999; Kluivert,ST,Barcelona,86,1999; Van Nistelrooy,ST,Heerenveen,77,1998; Gullit,AM,Sampdoria,84,1994; Rijkaard,DM,Ajax,85,1995
NED 00s: Van Nistelrooy,ST,Manchester United,89; Van der Sar,GK,Manchester United,88; Robben,RW,Chelsea,87; Seedorf,CM,Milan,87; Kluivert,ST,Barcelona,85; Makaay,ST,Deportivo,85; Cocu,CM,Barcelona,84; Van Bronckhorst,LB,Barcelona,84; Van der Vaart,AM,Hamburger SV,84; Van Bommel,DM,PSV,84; Kuyt,RW,Liverpool,83; Mathijsen,CB,Hamburger SV,80; Heitinga,CB,Ajax,80; Ooijer,CB,PSV,79; Van Nistelrooy,ST,PSV,86,2000; Robben,RW,PSV,80,2003; Sneijder,AM,Ajax,84,2006; Van Nistelrooy,ST,Real Madrid,87,2007; Robben,RW,Real Madrid,86,2008; Sneijder,AM,Real Madrid,85,2008; Van Hooijdonk,ST,Feyenoord,84,2002; Babel,LW,Ajax,79; Afellay,AM,PSV,80; Van der Vaart,AM,Ajax,82,2003; Kuyt,ST,Feyenoord,82,2005; Huntelaar,ST,Ajax,84,2007; Overmars,LW,Barcelona,83,2001; Stam,CB,Lazio,85,2002; Van Persie,ST,Feyenoord,75,2003; Nigel de Jong,DM,Hamburger SV,80,2008
NED 10s: Robben,RW,Bayern,90; Van Dijk,CB,Liverpool,90; Sneijder,AM,Inter,88; Van Persie,ST,Manchester United,88; Frenkie de Jong,CM,Ajax,85; De Ligt,CB,Ajax,85; Wijnaldum,CM,Liverpool,84; Huntelaar,ST,Schalke,84; Depay,LW,Lyon,84; Strootman,CM,Roma,83; Nigel de Jong,DM,Manchester City,82; Cillessen,GK,Ajax,82; Stekelenburg,GK,Ajax,81; Daley Blind,LB,Manchester United,81; Van der Wiel,RB,Ajax,80; Van Persie,ST,Arsenal,89,2011; Van Dijk,CB,Celtic,79,2014; Van Dijk,CB,Southampton,82,2015; Van der Vaart,AM,Tottenham,84,2011; Wijnaldum,CM,PSV,82,2015; Depay,LW,PSV,82,2015; Van de Beek,CM,Ajax,82,2019; Bergwijn,RW,PSV,79; Strootman,CM,PSV,80,2012; De Vrij,CB,Feyenoord,79,2013; De Vrij,CB,Lazio,83,2016; Dost,ST,Sporting CP,80; Luuk de Jong,ST,PSV,80
NED 20s: Van Dijk,CB,Liverpool,89; Frenkie de Jong,CM,Barcelona,86; Reijnders,CM,Milan,85; Gravenberch,DM,Liverpool,85; Gakpo,LW,Liverpool,84; Xavi Simons,AM,RB Leipzig,84; Dumfries,RB,Inter,84; Aké,CB,Manchester City,83; De Vrij,CB,Inter,83; Van de Ven,CB,Tottenham,83; Timber,RB,Arsenal,83; Koopmeiners,CM,Juventus,82; Malen,RW,Borussia Dortmund,81; Verbruggen,GK,Brighton,80; Flekken,GK,Brentford,79; Weghorst,ST,Ajax,79; Frimpong,RB,Bayer Leverkusen,84; Frimpong,RB,Liverpool,82,2026; Zirkzee,ST,Bologna,82,2024; Zirkzee,ST,Manchester United,79,2025; Reijnders,CM,Manchester City,85,2026; Gravenberch,CM,Ajax,79,2021; Gakpo,LW,PSV,83,2022; Xavi Simons,AM,PSV,82,2023; Xavi Simons,AM,Tottenham,81,2026; Dumfries,RB,PSV,80,2020; Van de Ven,CB,Wolfsburg,78,2023; Timber,RB,Ajax,81,2022; Koopmeiners,CM,Atalanta,84,2023; Malen,RW,PSV,80,2021; Brobbey,ST,Ajax,79; Quinten Timber,CM,Feyenoord,80; Schouten,DM,PSV,80; Justin Kluivert,RW,Bournemouth,80; Maatsen,LB,Aston Villa,79; Depay,ST,Barcelona,82,2021; Depay,ST,Corinthians,79,2025
POR 60s: Eusébio,ST,Benfica,95; Coluna,CM,Benfica,87; José Augusto,RW,Benfica,84; José Torres,ST,Benfica,83; Simões,LW,Benfica,83; Costa Pereira,GK,Benfica,83; Germano,CB,Benfica,82; Hilário,LB,Sporting CP,81; Vicente,CB,Belenenses,81; Jaime Graça,CM,Benfica,80; Peres,AM,Sporting CP,80; Morais,RB,Sporting CP,79; Joaquim Carvalho,GK,Sporting CP,78; José Águas,ST,Benfica,85,1960; Ângelo,LB,Benfica,80; Cavém,LW,Benfica,81
POR 70s: Humberto Coelho,CB,Benfica,84; Nené,ST,Benfica,84; Oliveira,AM,Porto,84; Jordão,ST,Benfica,83; Chalana,LW,Benfica,83; Damas,GK,Sporting CP,82; Toni,CM,Benfica,81; Shéu,CM,Benfica,80; João Alves,AM,Benfica,80; Artur Correia,RB,Benfica,78; Eusébio,ST,Benfica,88,1973; Fernando Gomes,ST,Porto,83,1978
POR 80s: Futre,LW,Porto,87; Fernando Gomes,ST,Porto,86; Chalana,LW,Benfica,85; Bento,GK,Benfica,83; João Pinto,RB,Porto,82; Carlos Manuel,CM,Benfica,81; Diamantino,AM,Benfica,81; António Sousa,CM,Porto,81; Jaime Pacheco,CM,Porto,80; Lima Pereira,CB,Porto,80; Rui Águas,ST,Benfica,80; Eurico,CB,Porto,79; Álvaro,LB,Benfica,79; Zé Beto,GK,Porto,78; Rui Barros,AM,Porto,80,1987; Rui Barros,AM,Juventus,81,1989; Futre,LW,Atlético Madrid,88,1989
POR 90s: Figo,RW,Barcelona,89,1998; Rui Costa,AM,Fiorentina,88; Vítor Baía,GK,Porto,86; Paulo Sousa,DM,Juventus,85; João V. Pinto,ST,Benfica,85; Fernando Couto,CB,Parma,84; Jorge Costa,CB,Porto,84; Sérgio Conceição,RW,Lazio,83; Domingos,ST,Porto,81; Secretário,RB,Porto,80; Dimas,LB,Juventus,80; Oceano,CM,Sporting CP,80; Figo,RW,Sporting CP,82,1994; Rui Barros,AM,Monaco,82,1991; Rui Costa,AM,Benfica,82,1993; Paulo Sousa,CM,Borussia Dortmund,85,1997; Vítor Baía,GK,Barcelona,83,1997
POR 00s: Cristiano Ronaldo,LW,Manchester United,91,2008; Figo,RW,Real Madrid,91; Deco,AM,Porto,88,2004; Ricardo Carvalho,CB,Porto,87; Rui Costa,AM,Milan,86; Pauleta,ST,PSG,84; Simão,LW,Benfica,84; Quaresma,RW,Porto,83; Maniche,CM,Porto,83; Jorge Andrade,CB,Deportivo,83; Nuno Gomes,ST,Benfica,82; Ricardo,GK,Sporting CP,82; Costinha,DM,Porto,81; Paulo Ferreira,RB,Porto,81; Nuno Valente,LB,Porto,79; Cristiano Ronaldo,RW,Sporting CP,76,2003; Pepe,CB,Porto,80,2006; Deco,AM,Barcelona,89,2006; Figo,RW,Inter,83,2007; Tiago,CM,Chelsea,81,2005; Petit,DM,Benfica,80; Miguel,RB,Valencia,81; Bosingwa,RB,Chelsea,81,2009; Deco,AM,Chelsea,82,2009; Simão,LW,Atlético Madrid,82,2008; Nani,RW,Sporting CP,76,2006; Nuno Gomes,ST,Fiorentina,81,2001
POR 10s: Cristiano Ronaldo,ST,Real Madrid,95; Pepe,CB,Real Madrid,87; Cancelo,RB,Juventus,85; Rui Patrício,GK,Sporting CP,85; Bernardo Silva,RW,Monaco,84; Moutinho,CM,Monaco,84; Nani,LW,Manchester United,83; Coentrão,LB,Real Madrid,83; Guerreiro,LB,Borussia Dortmund,83; William Carvalho,DM,Sporting CP,83; Bruno Alves,CB,Zenit,81; Danilo Pereira,DM,Porto,81; Renato Sanches,CM,Benfica,80; Éder,ST,Lille,77; Cristiano Ronaldo,ST,Juventus,91,2019; Bruno Fernandes,AM,Sporting CP,84,2019; Rúben Neves,DM,Porto,76,2015; Rúben Neves,DM,Wolves,82,2019; André Silva,ST,Porto,80; Gonçalo Guedes,RW,Valencia,80; Rafa Silva,AM,Benfica,82; João Mário,CM,Sporting CP,80; Ricardo Pereira,RB,Leicester City,82; José Fonte,CB,Southampton,80; Anthony Lopes,GK,Lyon,82; Diogo Jota,LW,Wolves,80,2019; João Félix,ST,Benfica,78,2019; Cancelo,RB,Valencia,80,2015; Bruno Fernandes,AM,Sampdoria,78,2017; Ricardo Carvalho,CB,Real Madrid,84,2011; Coentrão,LB,Benfica,82,2010; Tiago,CM,Atlético Madrid,82,2013; Raul Meireles,CM,Liverpool,80,2010; Nélson Semedo,RB,Barcelona,80,2018
POR 20s: Vitinha,CM,PSG,89; Bruno Fernandes,AM,Manchester United,88; Bernardo Silva,RW,Manchester City,88; Rúben Dias,CB,Manchester City,88; Cristiano Ronaldo,ST,Al-Nassr,87; Nuno Mendes,LB,PSG,87; Rafael Leão,LW,Milan,86; João Neves,CM,PSG,85; Diogo Costa,GK,Porto,85; Palhinha,DM,Fulham,84; Pedro Neto,RW,Chelsea,83; Gonçalo Ramos,ST,PSG,82; Gonçalo Inácio,CB,Sporting CP,82; António Silva,CB,Benfica,81; Dalot,RB,Manchester United,81; José Sá,GK,Wolverhampton,80; Rúben Dias,CB,Benfica,82,2020; Vitinha,CM,Porto,76,2021; João Félix,ST,Atlético Madrid,83,2021; João Félix,ST,Chelsea,79,2023; Otávio,AM,Porto,83; Rúben Neves,DM,Al-Hilal,80,2024; Francisco Conceição,RW,Juventus,80; Trincão,RW,Sporting CP,82; Pedro Gonçalves,AM,Sporting CP,82; Matheus Nunes,CM,Manchester City,80; Rodrigo Mora,AM,Porto,77; Nélson Semedo,RB,Wolves,79,2022; Rui Silva,GK,Sporting CP,80; Diogo Jota,LW,Liverpool,84,2021; João Neves,CM,Benfica,82,2024; Nuno Mendes,LB,Sporting CP,79,2021; Cristiano Ronaldo,ST,Manchester United,85,2022
URU 60s: Schiaffino,AM,Milan,89; Obdulio Varela,DM,Peñarol,86; Pedro Rocha,AM,Peñarol,86; Ghiggia,RW,Peñarol,85; Míguez,ST,Peñarol,84; Máspoli,GK,Peñarol,84; William Martínez,CB,Peñarol,82; Rodríguez Andrade,LB,Peñarol,82; Gonçalves,DM,Peñarol,81; Sasía,ST,Peñarol,81; Matosas,CB,Peñarol,80; Santamaría,CB,Nacional,84,1955; Santamaría,CB,Real Madrid,87,1960; Abbadie,RW,Peñarol,82; Héctor Silva,LW,Peñarol,80; Cubilla,RW,Peñarol,82,1963; Ghiggia,RW,Roma,80,1958
URU 70s: Mazurkiewicz,GK,Peñarol,86; Morena,ST,Peñarol,85; Cubilla,RW,Nacional,84; Pedro Rocha,AM,São Paulo,84; Montero Castillo,DM,Nacional,82; Ancheta,CB,Nacional,82; Espárrago,CM,Nacional,81; Maneiro,AM,Nacional,81; Mujica,LB,Nacional,79; Masnik,CB,Nacional,79; Ubiña,RB,Nacional,79
URU 80s: Francescoli,AM,River Plate,88; Rubén Paz,AM,Internacional,85; Rodolfo Rodríguez,GK,Nacional,84; De León,CB,Grêmio,84; Alzamendi,ST,River Plate,83; Victorino,ST,Nacional,82; Nelson Gutiérrez,CB,River Plate,82; Venancio Ramos,LW,Peñarol,81; José Batista,CM,Peñarol,80; Álvez,GK,Peñarol,80; Diogo,RB,Peñarol,79; Morena,ST,Rayo Vallecano,80,1980; Darío Pereyra,CB,São Paulo,83; Francescoli,AM,Racing Paris,85,1988; Rubén Sosa,ST,Lazio,83,1989
URU 90s: Francescoli,AM,River Plate,87; Rubén Sosa,ST,Inter,85; Paolo Montero,CB,Juventus,85; Recoba,AM,Inter,84; Fonseca,ST,Roma,83; Poyet,CM,Chelsea,82; Aguilera,ST,Genoa,82; Bengoechea,AM,Peñarol,82; José Herrera,DM,Cagliari,80; Otero,ST,Vicenza,80; Francescoli,AM,Marseille,85,1990; Recoba,AM,Venezia,84,1999; O'Neill,AM,Cagliari,82,1998; Paolo Montero,CB,Atalanta,80,1994
URU 00s: Forlán,ST,Villarreal,86; Suárez,ST,Ajax,86; Lugano,CB,Fenerbahçe,84; Chevantón,ST,Monaco,81; Darío Rodríguez,LB,Schalke,81; Maxi Pereira,RB,Benfica,81; Abreu,ST,Botafogo,80; Pablo García,DM,Osasuna,80; Carini,GK,Standard Liège,80; Muslera,GK,Lazio,80; Cáceres,CB,Barcelona,79; Diego Pérez,DM,Monaco,79; Gargano,CM,Napoli,79; Zalayeta,ST,Juventus,79; Godín,CB,Villarreal,80,2009; Darío Silva,ST,Málaga,81,2001; Pandiani,ST,Deportivo,80,2001; Cristian Rodríguez,LW,Porto,80; Recoba,AM,Inter,83,2003; Forlán,ST,Manchester United,76,2003; Cavani,ST,Palermo,80,2009
URU 10s: Suárez,ST,Barcelona,92; Cavani,ST,PSG,88; Godín,CB,Atlético Madrid,88; Forlán,ST,Atlético Madrid,87; Muslera,GK,Galatasaray,84; Giménez,CB,Atlético Madrid,84; Coates,CB,Sporting CP,82; Torreira,DM,Arsenal,82; Vecino,CM,Inter,81; Bentancur,CM,Juventus,81; Arévalo Ríos,DM,Peñarol,80; Stuani,ST,Girona,80; Laxalt,LB,Genoa,79; Cavani,ST,Napoli,87,2012; Suárez,ST,Liverpool,90,2013; Nández,CM,Boca Juniors,78,2019; Maxi Gómez,ST,Celta Vigo,79; Godín,CB,Inter,82,2019; Forlán,ST,Inter,80,2011; Valverde,CM,Deportivo,74,2018; Lugano,CB,PSG,79,2011; De Arrascaeta,AM,Cruzeiro,79,2017
URU 20s: Valverde,CM,Real Madrid,89; Suárez,ST,Atlético Madrid,85; Ronald Araújo,CB,Barcelona,85; Darwin Núñez,ST,Liverpool,83; De Arrascaeta,AM,Flamengo,83; Bentancur,CM,Tottenham,82; Ugarte,DM,Manchester United,82; Olivera,LB,Napoli,81; Rochet,GK,Internacional,80; Maxi Araújo,LW,Sporting CP,79; Sebastián Cáceres,CB,Club América,79; Pellistri,RW,Panathinaikos,78; Darwin Núñez,ST,Benfica,85,2022; De la Cruz,CM,River Plate,81,2022; De la Cruz,CM,Flamengo,80,2024; Nández,CM,Cagliari,80,2021; Darwin Núñez,ST,Al-Hilal,81,2026; Ugarte,DM,Sporting CP,82,2022; Cavani,ST,Manchester United,81,2021; Torreira,DM,Galatasaray,80,2023
URS 60s: Yashin,GK,Dynamo Moscow,93; Netto,CM,Spartak Moscow,82; Valentin Ivanov,ST,Torpedo Moscow,82; Streltsov,ST,Torpedo Moscow,88; Voronin,CM,Torpedo Moscow,83; Shesternyov,CB,CSKA Moscow,83
HUN 60s: Puskás,ST,Real Madrid,94; Kocsis,ST,Barcelona,88; Albert,ST,Ferencváros,88; Hidegkuti,AM,MTK Budapest,86; Bozsik,CM,Honvéd,86; Grosics,GK,Honvéd,83; Puskás,ST,Honvéd,93,1954; Czibor,LW,Barcelona,85,1960; Bene,ST,Újpest,84
TCH 60s: Masopust,CM,Dukla Prague,88; Novák,LB,Dukla Prague,81
NIR 60s: Best,RW,Manchester United,93; Blanchflower,CM,Tottenham,84
SCO 60s: Law,ST,Manchester United,90; Jimmy Johnstone,RW,Celtic,85; Baxter,CM,Rangers,84; McNeill,CB,Celtic,84; Mackay,CM,Tottenham,85; Law,ST,Torino,80,1962
WAL 60s: John Charles,ST,Juventus,89; John Charles,ST,Leeds United,86,1955; Allchurch,AM,Swansea,83; Cliff Jones,LW,Tottenham,84
ECU 60s: Spencer,ST,Peñarol,85
YUG 60s: Džajić,LW,Red Star Belgrade,86; Beara,GK,Hajduk Split,83,1955; Šekularac,AM,Red Star Belgrade,84; Galić,ST,Partizan,82; Vasović,CB,Partizan,83
BEL 60s: Van Himst,AM,Anderlecht,86
SWE 60s: Nordahl,ST,Milan,88; Liedholm,CM,Milan,87; Hamrin,RW,Fiorentina,85; Gren,CM,Milan,86,1951
AUT 60s: Happel,CB,Rapid Wien,84; Ocwirk,CM,Austria Wien,84,1953
URS 70s: Blokhin,LW,Dynamo Kyiv,88; Kolotov,CM,Dynamo Kyiv,82; Buryak,CM,Dynamo Kyiv,81
SCO 70s: Dalglish,ST,Liverpool,89; Bremner,CM,Leeds United,86; McGrain,RB,Celtic,83; Joe Jordan,ST,Leeds United,81; Dalglish,ST,Celtic,86,1974
DEN 70s: Simonsen,ST,Borussia Mönchengladbach,87; Arnesen,AM,Ajax,83
POL 70s: Lato,RW,Stal Mielec,86; Deyna,AM,Legia Warsaw,86; Tomaszewski,GK,ŁKS Łódź,84; Szarmach,ST,Stal Mielec,83; Lubański,ST,Górnik Zabrze,86,1972
TCH 70s: Viktor,GK,Dukla Prague,84; Panenka,AM,Bohemians Prague,84; Nehoda,ST,Dukla Prague,82
SWE 70s: Edström,ST,PSV,82; Hellström,GK,Kaiserslautern,82
AUT 70s: Krankl,ST,Rapid Wien,86; Prohaska,CM,Austria Wien,83,1977; Krankl,ST,Barcelona,87,1979
NIR 70s: Jennings,GK,Tottenham,86; Martin O'Neill,CM,Nottingham Forest,81
CHI 70s: Figueroa,CB,Internacional,88; Figueroa,CB,Peñarol,86,1970; Caszely,ST,Colo-Colo,84
PER 70s: Cubillas,AM,Alianza Lima,86; Chumpitaz,CB,Universitario,82; Sotil,ST,Barcelona,83,1974
BEL 70s: Van Moer,CM,Standard Liège,82
MEX 80s: Hugo Sánchez,ST,Real Madrid,89; Hugo Sánchez,ST,Atlético Madrid,86,1983
POL 80s: Boniek,ST,Juventus,86; Boniek,ST,Widzew Łódź,84,1981; Boniek,AM,Roma,83,1986
WAL 80s: Rush,ST,Liverpool,88; Southall,GK,Everton,85; Mark Hughes,ST,Manchester United,84; Rush,ST,Juventus,82,1988; Mark Hughes,ST,Barcelona,80,1987
SCO 80s: Souness,CM,Liverpool,86; McStay,CM,Celtic,82; Hansen,CB,Liverpool,86; Strachan,RW,Aberdeen,83,1983; Strachan,RW,Manchester United,82,1986; Willie Miller,CB,Aberdeen,83; McLeish,CB,Aberdeen,81; McCoist,ST,Rangers,84; Souness,CM,Sampdoria,84,1986; Dalglish,ST,Liverpool,90,1983
DEN 80s: Michael Laudrup,AM,Juventus,88; Elkjær,ST,Verona,86; Lerby,CM,Ajax,83; Morten Olsen,CB,Anderlecht,82; Simonsen,ST,Barcelona,85,1981
URS 80s: Dasayev,GK,Spartak Moscow,88; Belanov,ST,Dynamo Kyiv,86; Zavarov,AM,Dynamo Kyiv,83; Protasov,ST,Dynamo Kyiv,83; Demyanenko,LB,Dynamo Kyiv,83; Kuznetsov,CB,Dynamo Kyiv,82; Bessonov,CM,Dynamo Kyiv,82; Blokhin,LW,Dynamo Kyiv,85,1981
BEL 80s: Pfaff,GK,Bayern,86; Ceulemans,CM,Club Brugge,85; Scifo,AM,Anderlecht,84; Gerets,RB,Standard Liège,82,1981; Gerets,RB,PSV,84,1988; Preud'homme,GK,Mechelen,85; Scifo,AM,Inter,81,1988
ALG 80s: Madjer,ST,Porto,85
YUG 80s: Stojković,AM,Red Star Belgrade,86; Sušić,AM,PSG,85; Sušić,AM,FK Sarajevo,82,1980
CMR 80s: Milla,ST,Montpellier,84; N'Kono,GK,Espanyol,84
LBR 90s: Weah,ST,Milan,91; Weah,ST,Monaco,85,1991; Weah,ST,PSG,88,1994
BUL 90s: Stoichkov,LW,Barcelona,91; Balakov,AM,Stuttgart,84; Letchkov,CM,Hamburger SV,80; Kostadinov,ST,Porto,81
ROU 90s: Hagi,AM,Galatasaray,89,1999; Hagi,AM,Real Madrid,85,1991; Hagi,AM,Barcelona,86,1995; Popescu,CB,Barcelona,82; Petrescu,RB,Chelsea,82
DEN 90s: Schmeichel,GK,Manchester United,91; Brian Laudrup,RW,Rangers,86; Michael Laudrup,AM,Barcelona,89,1992; Schmeichel,GK,Brøndby,80,1990; Michael Laudrup,AM,Real Madrid,88,1995
UKR 90s: Shevchenko,ST,Dynamo Kyiv,88; Rebrov,ST,Dynamo Kyiv,85
CRO 90s: Šuker,ST,Real Madrid,88; Boban,AM,Milan,86; Prosinečki,CM,Red Star Belgrade,84; Šuker,ST,Sevilla,85,1994; Bokšić,ST,Marseille,84,1993; Bokšić,ST,Lazio,85,1997
YUG 90s: Savićević,AM,Milan,87; Mijatović,ST,Real Madrid,86; Mihajlović,CB,Lazio,84; Pančev,ST,Red Star Belgrade,85,1991; Savićević,AM,Red Star Belgrade,86,1991; Stojković,AM,Marseille,84,1991; Mijatović,ST,Valencia,87,1994
FIN 90s: Litmanen,AM,Ajax,87; Litmanen,AM,Barcelona,82,1999
WAL 90s: Giggs,LW,Manchester United,87; Mark Hughes,ST,Chelsea,82,1996
IRL 90s: Roy Keane,CM,Manchester United,87; McGrath,CB,Aston Villa,84; Irwin,RB,Manchester United,84
COL 90s: Valderrama,CM,Montpellier,86; Asprilla,ST,Parma,84; Higuita,GK,Atlético Nacional,82; Rincón,CM,Palmeiras,81,1994; Asprilla,ST,Newcastle,83,1996
GHA 90s: Abedi Pelé,AM,Marseille,85; Yeboah,ST,Eintracht Frankfurt,84,1993; Yeboah,ST,Leeds United,82,1996
NGA 90s: Okocha,AM,PSG,85; Kanu,ST,Ajax,83; Finidi,RW,Ajax,82; Yekini,ST,Vitória Setúbal,83,1993; Oliseh,DM,Ajax,82; West,CB,Inter,80; Okocha,AM,Eintracht Frankfurt,82,1993; Kanu,ST,Arsenal,84,1999
CHI 90s: Zamorano,ST,Real Madrid,86; Salas,ST,Lazio,86; Zamorano,ST,Sevilla,82,1991; Zamorano,ST,Inter,84,1997
PAR 90s: Chilavert,GK,Vélez Sarsfield,86; Gamarra,CB,Corinthians,84,1998; Celso Ayala,CB,River Plate,80
MEX 90s: Jorge Campos,GK,UNAM Pumas,82; Cuauhtémoc Blanco,AM,Club América,83
SWE 90s: Brolin,ST,Parma,84; Ravelli,GK,IFK Göteborg,82; Dahlin,ST,Borussia Mönchengladbach,83; Patrik Andersson,CB,Borussia Mönchengladbach,82; Larsson,ST,Feyenoord,79,1995
UKR 00s: Shevchenko,ST,Milan,91; Shevchenko,ST,Chelsea,82,2007; Tymoshchuk,DM,Shakhtar Donetsk,82; Rebrov,ST,Tottenham,76,2001
CZE 00s: Nedvěd,LW,Juventus,90; Čech,GK,Chelsea,89; Rosický,AM,Borussia Dortmund,84; Koller,ST,Borussia Dortmund,82; Čech,GK,Rennes,80,2003; Baroš,ST,Liverpool,82; Šmicer,AM,Liverpool,80; Poborský,RW,Lazio,80,2001
CZE 90s: Nedvěd,LW,Lazio,86,1999; Poborský,RW,Manchester United,81,1997; Poborský,RW,Benfica,82,1999
CIV 00s: Drogba,ST,Chelsea,89; Kolo Touré,CB,Arsenal,82; Drogba,ST,Marseille,84,2004; Drogba,ST,Guingamp,79,2003; Yaya Touré,CM,Monaco,79,2007; Yaya Touré,CM,Barcelona,82,2008
CMR 00s: Eto'o,ST,Barcelona,89; Eto'o,ST,Mallorca,82,2002; Lauren,RB,Arsenal,81; Geremi,CM,Real Madrid,80; Foé,DM,Lyon,80; Mboma,ST,Cagliari,80,2000
CMR 10s: Eto'o,ST,Inter,88,2010; Matip,CB,Liverpool,82,2019; Alex Song,DM,Arsenal,80,2012; Onana,GK,Ajax,81,2019
SWE 00s: Ibrahimović,ST,Inter,88,2008; Larsson,ST,Celtic,87; Ibrahimović,ST,Ajax,82,2003; Ibrahimović,ST,Juventus,85,2005; Ljungberg,LW,Arsenal,84,2002; Mellberg,CB,Aston Villa,81; Larsson,ST,Barcelona,85,2006
GHA 00s: Essien,CM,Chelsea,86,2007; Essien,CM,Lyon,82,2004; Muntari,CM,Inter,80; Appiah,CM,Fenerbahçe,81
SRB 00s: Vidić,CB,Manchester United,88,2008; Vidić,CB,Spartak Moscow,78,2005; Stanković,CM,Lazio,82,2001; Stanković,CM,Inter,84,2007; Kolarov,LB,Lazio,79,2009
MEX 00s: Rafael Márquez,CB,Barcelona,85; Rafael Márquez,CB,Monaco,82,2002
JPN 00s: Nakata,AM,Roma,82; Shunsuke Nakamura,AM,Celtic,83,2007
KOR 00s: Park Ji-sung,CM,Manchester United,82
AUS 00s: Viduka,ST,Leeds United,81; Tim Cahill,AM,Everton,80; Kewell,LW,Leeds United,84,2000; Kewell,LW,Liverpool,79,2005; Schwarzer,GK,Middlesbrough,82
IRL 00s: Duff,LW,Chelsea,83; Robbie Keane,ST,Tottenham,82; Given,GK,Newcastle,84
TUR 00s: Hakan Şükür,ST,Galatasaray,83; Rüştü,GK,Fenerbahçe,83; Tugay,CM,Blackburn Rovers,80; Emre Belözoğlu,CM,Inter,81,2002; Nihat Kahveci,ST,Real Sociedad,84,2003
EGY 00s: Aboutrika,AM,Al Ahly,84; El-Hadary,GK,Al Ahly,81; Mido,ST,Ajax,80,2002
PAR 00s: Santa Cruz,ST,Bayern,80; Cardozo,ST,Benfica,82,2009; Santa Cruz,ST,Blackburn Rovers,82,2008
CRO 10s: Modrić,CM,Real Madrid,91; Rakitić,CM,Barcelona,86; Modrić,CM,Tottenham,85,2011; Mandžukić,ST,Wolfsburg,78,2011; Mandžukić,ST,Bayern,85,2013; Mandžukić,ST,Juventus,84,2017; Perišić,LW,Wolfsburg,80,2014; Perišić,LW,Inter,84,2017; Subašić,GK,Monaco,81; Lovren,CB,Liverpool,81; Kramarić,ST,Hoffenheim,82
POL 10s: Lewandowski,ST,Bayern,91; Lewandowski,ST,Borussia Dortmund,87,2012; Szczęsny,GK,Arsenal,81,2014; Szczęsny,GK,Roma,83,2016; Szczęsny,GK,Juventus,86,2019; Błaszczykowski,RW,Borussia Dortmund,81; Piszczek,RB,Borussia Dortmund,82; Glik,CB,Monaco,81; Milik,ST,Napoli,80; Krychowiak,DM,Sevilla,81
BEL 10s: De Bruyne,AM,Manchester City,91,2018; Hazard,LW,Chelsea,90; Courtois,GK,Real Madrid,89; Kompany,CB,Manchester City,87; Hazard,LW,Lille,84,2011; Courtois,GK,Atlético Madrid,84,2013; De Bruyne,AM,Wolfsburg,87,2015; Mertens,RW,Napoli,84; Lukaku,ST,Everton,83,2016; Lukaku,ST,Manchester United,82,2018; Alderweireld,CB,Tottenham,84; Vertonghen,CB,Ajax,81,2011; Vertonghen,CB,Tottenham,84,2016; Witsel,DM,Zenit,81; Nainggolan,CM,Roma,84; Vermaelen,CB,Arsenal,81
SWE 10s: Ibrahimović,ST,PSG,89; Ibrahimović,ST,Milan,88,2011; Ibrahimović,ST,Manchester United,85,2017; Forsberg,AM,RB Leipzig,82; Lindelöf,CB,Manchester United,80
EGY 10s: Salah,RW,Liverpool,89,2018; Salah,RW,Roma,84,2016; Salah,RW,Basel,76,2013; Salah,RW,Fiorentina,80,2015
WAL 10s: Bale,RW,Real Madrid,88; Bale,LW,Tottenham,87,2013; Ramsey,CM,Arsenal,83
SVN 10s: Oblak,GK,Atlético Madrid,89; Oblak,GK,Benfica,78,2014; Iličić,AM,Atalanta,84,2019
SEN 10s: Mané,LW,Liverpool,88,2019; Koulibaly,CB,Napoli,86; Mané,LW,Southampton,80,2015; Mané,LW,RB Salzburg,78,2014; Idrissa Gueye,DM,Everton,81
KOR 10s: Son,LW,Tottenham,87; Son,LW,Bayer Leverkusen,80,2014; Son,LW,Hamburger SV,75,2012
CIV 10s: Yaya Touré,CM,Manchester City,88; Gervinho,LW,Lille,82,2011; Bony,ST,Swansea,80; Zaha,LW,Crystal Palace,82; Haller,ST,Eintracht Frankfurt,81,2019
GAB 10s: Aubameyang,ST,Borussia Dortmund,86; Aubameyang,ST,Saint-Étienne,80,2013; Aubameyang,ST,Arsenal,88,2019
ALG 10s: Mahrez,RW,Leicester City,85; Slimani,ST,Sporting CP,80; Brahimi,LW,Porto,81
DEN 10s: Eriksen,AM,Tottenham,85; Kasper Schmeichel,GK,Leicester City,84; Eriksen,AM,Ajax,80,2012
AUT 10s: Alaba,LB,Bayern,86
SVK 10s: Hamšík,AM,Napoli,85; Škrtel,CB,Liverpool,83
BIH 10s: Džeko,ST,Roma,84; Džeko,ST,Manchester City,83,2012; Pjanić,CM,Lyon,78,2010; Pjanić,CM,Roma,84,2015; Pjanić,CM,Juventus,86,2017
COL 10s: James Rodríguez,AM,Real Madrid,86; James Rodríguez,AM,Porto,80,2012; James Rodríguez,AM,Monaco,83,2014; Falcao,ST,Porto,86,2011; Falcao,ST,Atlético Madrid,89,2012; Falcao,ST,Monaco,84,2014; Cuadrado,RW,Fiorentina,82,2014; Cuadrado,RW,Juventus,84,2017; Ospina,GK,Arsenal,79
CHI 10s: Alexis Sánchez,LW,Arsenal,86; Vidal,CM,Juventus,86; Vidal,CM,Bayer Leverkusen,80,2010; Alexis Sánchez,RW,Udinese,82,2011; Alexis Sánchez,RW,Barcelona,83,2013; Bravo,GK,Real Sociedad,81,2012; Bravo,GK,Barcelona,84,2015; Medel,DM,Inter,81; Aránguiz,CM,Bayer Leverkusen,81; Vidal,CM,Bayern,86,2016; Vidal,CM,Barcelona,82,2019
NOR 20s: Haaland,ST,Manchester City,92; Ødegaard,AM,Arsenal,88; Ødegaard,AM,Real Sociedad,80,2020; Haaland,ST,Borussia Dortmund,88,2021; Sørloth,ST,Atlético Madrid,81
NOR 10s: Haaland,ST,RB Salzburg,80,2019
BEL 20s: De Bruyne,AM,Manchester City,89; Courtois,GK,Real Madrid,89; Doku,LW,Manchester City,83; Hazard,LW,Real Madrid,84,2020; Lukaku,ST,Inter,86,2021; Lukaku,ST,Napoli,82,2024; Trossard,LW,Arsenal,81; Tielemans,CM,Leicester City,81,2021; Openda,ST,RB Leipzig,82; De Ketelaere,AM,Atalanta,81
BEL 00s: Kompany,CB,Anderlecht,76,2005
EGY 20s: Salah,RW,Liverpool,91; Marmoush,ST,Eintracht Frankfurt,84,2024; Marmoush,ST,Manchester City,81,2025
POL 20s: Lewandowski,ST,Barcelona,87; Zieliński,CM,Napoli,84,2022; Zieliński,CM,Inter,81,2025; Szczęsny,GK,Barcelona,82,2025
GEO 20s: Kvaratskhelia,LW,PSG,88; Kvaratskhelia,LW,Napoli,87,2023; Mamardashvili,GK,Valencia,83,2024; Mamardashvili,GK,Liverpool,82,2025
NGA 20s: Osimhen,ST,Napoli,86; Lookman,LW,Atalanta,83; Osimhen,ST,Lille,78,2020; Boniface,ST,Bayer Leverkusen,81; Osimhen,ST,Galatasaray,85,2026
MAR 20s: Hakimi,RB,PSG,88; Bounou,GK,Sevilla,85; Hakimi,RB,Inter,85,2021; Ziyech,RW,Chelsea,80,2021; Amrabat,DM,Fiorentina,81; En-Nesyri,ST,Sevilla,81; Brahim Díaz,AM,Real Madrid,81
CRO 20s: Modrić,CM,Real Madrid,87; Gvardiol,CB,Manchester City,86; Gvardiol,CB,RB Leipzig,83,2022; Brozović,DM,Inter,85,2021; Kovačić,CM,Chelsea,83,2021; Kovačić,CM,Manchester City,82,2023; Livaković,GK,Dinamo Zagreb,81
KOR 20s: Kim Min-jae,CB,Napoli,85; Son,LW,Tottenham,86,2021; Son,LW,LAFC,82,2025; Kim Min-jae,CB,Fenerbahçe,79,2022; Kim Min-jae,CB,Bayern,83,2026; Lee Kang-in,AM,Mallorca,79,2023; Lee Kang-in,AM,PSG,80,2024; Hwang Hee-chan,ST,Wolves,79
JPN 20s: Kubo,RW,Real Sociedad,83; Mitoma,LW,Brighton,82; Endo,DM,Liverpool,80,2024; Kamada,AM,Eintracht Frankfurt,81,2022
SWE 20s: Isak,ST,Newcastle,87; Gyökeres,ST,Sporting CP,86; Isak,ST,Real Sociedad,80,2021; Gyökeres,ST,Coventry City,76,2023; Kulusevski,RW,Parma,80,2020; Kulusevski,RW,Tottenham,83; Isak,ST,Liverpool,86,2026; Gyökeres,ST,Arsenal,85,2026
SUI 20s: Xhaka,DM,Bayer Leverkusen,84; Akanji,CB,Manchester City,83; Sommer,GK,Inter,84,2023; Kobel,GK,Borussia Dortmund,85
CAN 20s: Alphonso Davies,LB,Bayern,85; Jonathan David,ST,Lille,83,2024; Jonathan David,ST,Juventus,80,2025
USA 20s: Pulisic,RW,Milan,84; Pulisic,RW,Chelsea,80,2021; McKennie,CM,Juventus,80; Antonee Robinson,LB,Fulham,81; Tyler Adams,DM,Bournemouth,79
COL 20s: Luis Díaz,LW,Liverpool,86; Luis Díaz,LW,Porto,83,2021; Luis Díaz,LW,Bayern,86,2026; Muñoz,RB,Crystal Palace,80
TUR 20s: Çalhanoğlu,DM,Inter,86; Arda Güler,AM,Real Madrid,82; Kenan Yıldız,LW,Juventus,83; Ferdi Kadıoğlu,LB,Brighton,79
ECU 20s: Caicedo,DM,Chelsea,86; Pacho,CB,PSG,83; Hincapié,CB,Bayer Leverkusen,82; Caicedo,DM,Brighton,82,2022
HUN 80s: Détári,AM,Eintracht Frankfurt,83,1987
HUN 10s: Gulácsi,GK,RB Leipzig,83
HUN 20s: Szoboszlai,AM,RB Leipzig,82,2022; Szoboszlai,CM,Liverpool,85,2025; Kerkez,LB,Bournemouth,80,2024; Kerkez,LB,Liverpool,81,2026
UKR 10s: Yarmolenko,RW,Dynamo Kyiv,82; Zinchenko,LB,Manchester City,80,2019
UKR 20s: Zinchenko,LB,Arsenal,80,2023; Dovbyk,ST,Girona,83,2024; Dovbyk,ST,Roma,80,2025; Zabarnyi,CB,Bournemouth,80; Trubin,GK,Benfica,80
RUS 90s: Mostovoi,AM,Celta Vigo,85; Karpin,RW,Celta Vigo,82
RUS 00s: Arshavin,LW,Zenit,84,2008; Arshavin,LW,Arsenal,85,2009; Akinfeev,GK,CSKA Moscow,83; Zhirkov,LB,CSKA Moscow,80; Kerzhakov,ST,Zenit,80
RUS 20s: Golovin,AM,Monaco,81; Safonov,GK,PSG,80,2025
TCH 90s: Skuhravý,ST,Genoa,83,1991; Moravčík,AM,Saint-Étienne,81,1992
CZE 20s: Schick,ST,Bayer Leverkusen,84; Souček,CM,West Ham,81
POL 60s: Lubański,ST,Górnik Zabrze,85,1969
POL 00s: Dudek,GK,Liverpool,82
SWE 80s: Strömberg,CM,Atalanta,80
DEN 00s: Tomasson,ST,Feyenoord,83,2001; Tomasson,ST,Milan,82,2004; Agger,CB,Liverpool,82,2009
DEN 20s: Kjær,CB,Milan,82,2021; Højbjerg,DM,Tottenham,82,2021; Højlund,ST,Atalanta,79,2023; Højlund,ST,Manchester United,78,2024; Højlund,ST,Napoli,81,2026; Eriksen,AM,Inter,82,2021; Hjulmand,DM,Sporting CP,82
NOR 90s: Solskjær,ST,Manchester United,82; Flo,ST,Chelsea,81; Bratseth,CB,Werder Bremen,82
NOR 00s: Riise,LB,Liverpool,81
BEL 90s: Preud'homme,GK,Benfica,84,1995; Nilis,ST,PSV,82; Scifo,AM,Torino,84,1991; Wilmots,AM,Schalke,82
CRO 00s: Srna,RB,Shakhtar Donetsk,83; Olić,ST,Hamburger SV,81
SCO 90s: Strachan,RW,Leeds United,83,1992
SCO 10s: Robertson,LB,Liverpool,86,2019
SCO 20s: McTominay,CM,Manchester United,79,2023; McTominay,CM,Napoli,85; McGinn,CM,Aston Villa,81
WAL 00s: Giggs,LW,Manchester United,85; Bale,LB,Southampton,72,2007
WAL 20s: Ramsey,CM,Juventus,79,2021; Brennan Johnson,RW,Tottenham,79
NIR 80s: Whiteside,CM,Manchester United,80
NIR 10s: Jonny Evans,CB,Leicester City,80
IRL 70s: Giles,CM,Leeds United,85; Brady,CM,Arsenal,86; Heighway,LW,Liverpool,82
IRL 80s: Brady,CM,Juventus,85,1981; Stapleton,ST,Arsenal,82,1980; Houghton,CM,Liverpool,81; Aldridge,ST,Liverpool,83; Bonner,GK,Celtic,81
IRL 10s: Coleman,RB,Everton,81
IRL 20s: Kelleher,GK,Liverpool,79,2024; Kelleher,GK,Brentford,80,2025
TUR 60s: Lefter,AM,Fenerbahçe,84; Metin Oktay,ST,Galatasaray,84
TUR 90s: Hakan Şükür,ST,Galatasaray,84,1997
TUR 10s: Arda Turan,LW,Atlético Madrid,84; Çalhanoğlu,AM,Bayer Leverkusen,80,2016; Çalhanoğlu,AM,Milan,81,2019
BUL 60s: Asparuhov,ST,Levski Sofia,85
BUL 80s: Stoichkov,LW,CSKA Sofia,84,1989
BUL 00s: Berbatov,ST,Bayer Leverkusen,81,2003; Berbatov,ST,Tottenham,85,2007
BUL 10s: Berbatov,ST,Manchester United,86,2011
ROU 80s: Hagi,AM,Steaua Bucharest,84,1986; Lăcătuș,RW,Steaua Bucharest,82; Duckadam,GK,Steaua Bucharest,80
ROU 00s: Mutu,ST,Fiorentina,84; Chivu,CB,Ajax,81,2002; Chivu,CB,Roma,83,2004; Chivu,CB,Inter,82,2008
SRB 10s: Matić,DM,Chelsea,83; Matić,DM,Manchester United,81,2018; Milinković-Savić,CM,Lazio,85; Tadić,AM,Southampton,79,2016; Tadić,AM,Ajax,84,2019; Ivanović,RB,Chelsea,84; Kolarov,LB,Manchester City,80,2012; Kolarov,LB,Roma,82,2018
SRB 20s: Vlahović,ST,Fiorentina,82,2021; Vlahović,ST,Juventus,83; Milinković-Savić,CM,Al-Hilal,82,2024; Mitrović,ST,Fulham,82,2023; Kostić,LW,Eintracht Frankfurt,83,2021
YUG 70s: Skoblar,ST,Marseille,86,1971; Vasović,CB,Ajax,82,1971
SVN 90s: Zahovič,AM,Porto,84,1998
SVN 00s: Zahovič,AM,Valencia,81,2000
SVN 20s: Šeško,ST,RB Salzburg,78,2022; Šeško,ST,RB Leipzig,81,2024; Šeško,ST,Manchester United,82,2025
SVK 00s: Hamšík,AM,Brescia,77,2007
SVK 20s: Škriniar,CB,Inter,85,2021; Lobotka,CM,Napoli,83
BIH 00s: Džeko,ST,Wolfsburg,85,2009; Salihamidžić,RW,Bayern,80; Barbarez,ST,Hamburger SV,80
BIH 20s: Džeko,ST,Inter,81,2022
GEO 90s: Kinkladze,AM,Manchester City,82; Arveladze,ST,Ajax,82
GEO 00s: Kaladze,CB,Milan,83
SUI 90s: Chapuisat,ST,Borussia Dortmund,85; Sforza,CM,Kaiserslautern,81
SUI 00s: Frei,ST,Rennes,83,2004; Frei,ST,Borussia Dortmund,82,2007
SUI 10s: Shaqiri,RW,Bayern,80,2013; Lichtsteiner,RB,Juventus,83; Xhaka,DM,Borussia Mönchengladbach,79,2014; Xhaka,DM,Arsenal,82,2017; Sommer,GK,Borussia Mönchengladbach,83,2018; Akanji,CB,Borussia Dortmund,80,2019
AUT 80s: Prohaska,CM,Inter,84,1981; Pezzey,CB,Eintracht Frankfurt,83
AUT 90s: Polster,ST,Köln,82
AUT 20s: Alaba,CB,Real Madrid,85,2022; Sabitzer,CM,RB Leipzig,83,2020; Laimer,CM,Bayern,81
FIN 00s: Hyypiä,CB,Liverpool,85; Litmanen,AM,Liverpool,78,2001
FIN 20s: Hrádecký,GK,Bayer Leverkusen,81
ISL 80s: Ásgeir Sigurvinsson,AM,Stuttgart,82
ISL 00s: Eiður Guðjohnsen,ST,Chelsea,82
ISL 10s: Gylfi Sigurðsson,AM,Swansea,81
GRE 00s: Zagorakis,CM,AEK Athens,83,2004; Karagounis,CM,Panathinaikos,80; Nikopolidis,GK,Panathinaikos,81,2003; Charisteas,ST,Werder Bremen,79
GRE 10s: Sokratis,CB,Borussia Dortmund,83; Manolas,CB,Roma,84
GRE 20s: Pavlidis,ST,Benfica,82
MLI 70s: Salif Keïta,ST,Saint-Étienne,86,1970
MLI 00s: Kanouté,ST,Sevilla,85; Seydou Keita,CM,Sevilla,81,2007; Seydou Keita,CM,Barcelona,82,2009; Mahamadou Diarra,DM,Real Madrid,82
GUI 10s: Naby Keïta,CM,RB Leipzig,84,2017; Naby Keïta,CM,Liverpool,81,2019
GUI 20s: Guirassy,ST,Stuttgart,84,2024; Guirassy,ST,Borussia Dortmund,85,2025
TOG 00s: Adebayor,ST,Monaco,79,2004; Adebayor,ST,Arsenal,85,2008; Adebayor,ST,Manchester City,83,2009
TOG 10s: Adebayor,ST,Tottenham,83,2012
RSA 90s: Radebe,CB,Leeds United,80
RSA 00s: McCarthy,ST,Porto,83,2004; Pienaar,LW,Everton,80,2009
IRN 90s: Daei,ST,Hertha Berlin,80,1998
IRN 20s: Taremi,ST,Porto,83,2022; Taremi,ST,Inter,79,2024
KSA 90s: Al-Jaber,ST,Al-Hilal,80; Al-Owairan,AM,Al-Shabab,80,1994
KSA 20s: Al-Dawsari,LW,Al-Hilal,81
CHN 00s: Sun Jihai,RB,Manchester City,76,2003
CHN 10s: Wu Lei,ST,Espanyol,77,2019
CRC 90s: Wanchope,ST,Derby County,78
CRC 10s: Keylor Navas,GK,Levante,82,2014; Keylor Navas,GK,Real Madrid,87,2017; Bryan Ruiz,AM,Twente,80,2010
CRC 20s: Keylor Navas,GK,PSG,86,2021
COL 00s: Córdoba,CB,Inter,83; Yepes,CB,PSG,81; Falcao,ST,River Plate,77,2008
CHI 00s: Salas,ST,Juventus,82,2001
CHI 20s: Alexis Sánchez,LW,Inter,80,2021; Alexis Sánchez,LW,Marseille,81,2023
PER 00s: Pizarro,ST,Bayern,84,2002; Pizarro,ST,Werder Bremen,85,2009; Farfán,RW,PSV,83; Guerrero,ST,Hamburger SV,81,2008; Solano,RW,Newcastle,81
PER 10s: Farfán,RW,Schalke,83,2011; Guerrero,ST,Corinthians,82,2012
ECU 00s: Antonio Valencia,RW,Wigan,79,2008
ECU 10s: Antonio Valencia,RW,Manchester United,83
PAR 80s: Romerito,AM,Fluminense,82
PAR 20s: Almirón,AM,Newcastle,80; Gustavo Gómez,CB,Palmeiras,82
MEX 70s: Hugo Sánchez,ST,UNAM Pumas,82,1979
MEX 10s: Chicharito,ST,Manchester United,83,2011; Chicharito,ST,Bayer Leverkusen,82,2016; Guardado,LW,PSV,81; Vela,LW,Real Sociedad,82; Lozano,RW,PSV,81,2019; Raúl Jiménez,ST,Wolves,82,2019; Ochoa,GK,Standard Liège,79
MEX 20s: Santiago Giménez,ST,Feyenoord,81,2024; Santiago Giménez,ST,Milan,79,2025; Edson Álvarez,DM,Ajax,81,2022; Raúl Jiménez,ST,Fulham,79
USA 00s: Donovan,AM,LA Galaxy,81; Howard,GK,Everton,82; Friedel,GK,Blackburn Rovers,82; Reyna,CM,Rangers,80,2000
USA 10s: Dempsey,ST,Fulham,82,2012; Pulisic,RW,Borussia Dortmund,78,2018
CAN 10s: Hutchinson,CM,Beşiktaş,79
AUS 10s: Jedinak,DM,Crystal Palace,78
JPN 80s: Okudera,CM,Werder Bremen,78,1983
JPN 90s: Nakata,AM,Perugia,80,1998; Miura,ST,Genoa,76,1994
JPN 10s: Kagawa,AM,Borussia Dortmund,84,2012; Kagawa,AM,Manchester United,79,2013; Honda,AM,CSKA Moscow,81,2012; Honda,AM,Milan,79,2014
KOR 80s: Cha Bum-kun,ST,Eintracht Frankfurt,85,1980; Cha Bum-kun,ST,Bayer Leverkusen,84,1986
EGY 70s: El Khatib,AM,Al Ahly,83,1978
EGY 90s: Hossam Hassan,ST,Al Ahly,80
MAR 90s: Hadji,AM,Deportivo,81,1997; Naybet,CB,Deportivo,83
MAR 10s: Ziyech,RW,Ajax,84,2019; Hakimi,RB,Borussia Dortmund,82,2019; Mazraoui,RB,Ajax,80; Benatia,CB,Roma,82,2014
ALG 70s: Dahleb,AM,PSG,83
ALG 20s: Mahrez,RW,Manchester City,85,2021; Bennacer,DM,Milan,82; Aït-Nouri,LB,Wolves,80
NGA 00s: Okocha,AM,Bolton Wanderers,83,2003; Obafemi Martins,ST,Inter,80; Mikel,DM,Chelsea,80; Kanu,ST,Portsmouth,78,2008
NGA 10s: Ndidi,DM,Leicester City,81
GHA 10s: Kevin-Prince Boateng,AM,Milan,81; André Ayew,RW,Marseille,80; Partey,DM,Atlético Madrid,83,2019
GHA 20s: Partey,DM,Arsenal,82,2021; Kudus,AM,West Ham,82,2024; Semenyo,RW,Bournemouth,82; Iñaki Williams,ST,Athletic Club,81
CIV 70s: Pokou,ST,Rennes,83,1975
CIV 20s: Kessié,CM,Milan,83,2021; Haller,ST,Ajax,82,2021; Amad Diallo,RW,Manchester United,80
SEN 00s: El Hadji Diouf,ST,Lens,80,2002
SEN 20s: Mané,LW,Bayern,84,2022; Koulibaly,CB,Chelsea,82,2022; Édouard Mendy,GK,Chelsea,85,2021; Ismaïla Sarr,RW,Crystal Palace,80; Nicolas Jackson,ST,Chelsea,80; Pape Matar Sarr,CM,Tottenham,80
CMR 20s: Onana,GK,Inter,84,2023; Onana,GK,Manchester United,80,2024; Mbeumo,RW,Brentford,82,2025
GAB 20s: Aubameyang,ST,Barcelona,81,2022; Aubameyang,ST,Marseille,80,2024
LBR 00s: Weah,ST,Chelsea,78,2000
`;
  // Managers: each line is "NAT ERA: Full Name|Short,tactic,Team,Rating".
  // The team is the club or national side they are best known for (a
  // nation's name uses its kit). Names are factual references; the tactic
  // and the rating are this game's own opinion, like player ratings.
  const managers = `
ESP 10s: Pep Guardiola|Guardiola,tiki,Barcelona,97
ENG 70s: Bob Paisley|Paisley,tiki,Liverpool,93
ENG 70s: Brian Clough|Clough,tiki,Nottingham Forest,91
ESP 10s: Vicente del Bosque|Del Bosque,tiki,Spain,90
ESP 00s: Luis Aragonés|Aragonés,tiki,Spain,88
GER 10s: Joachim Löw|Löw,tiki,Germany,88
ESP 10s: Luis Enrique|Luis Enrique,tiki,Barcelona,87
ESP 20s: Mikel Arteta|Arteta,tiki,Arsenal,85
ITA 10s: Maurizio Sarri|Sarri,tiki,Napoli,83
ITA 20s: Roberto De Zerbi|De Zerbi,tiki,Brighton,82
GER 10s: Jürgen Klopp|Klopp,press,Liverpool,96
ITA 80s: Arrigo Sacchi|Sacchi,press,Milan,95
URS 80s: Valeriy Lobanovskyi|Lobanovskyi,press,Dynamo Kyiv,91
GER 20s: Hansi Flick|Flick,press,Bayern,89
ARG 10s: Marcelo Bielsa|Bielsa,press,Leeds United,87
ARG 10s: Mauricio Pochettino|Pochettino,press,Tottenham,86
GER 00s: Ralf Rangnick|Rangnick,press,Hoffenheim,84
GER 20s: Julian Nagelsmann|Nagelsmann,press,Bayern,83
ENG 60s: Stan Cullis|Cullis,direct,Wolves,92
ENG 90s: Jack Charlton|Charlton,direct,Ireland,88
NOR 90s: Egil Olsen|Olsen,direct,Norway,85
ENG 80s: Graham Taylor|Taylor,direct,Watford,84
ENG 00s: Sam Allardyce|Allardyce,direct,Bolton Wanderers,82
WAL 10s: Tony Pulis|Pulis,direct,Stoke City,81
ENG 80s: Dave Bassett|Bassett,direct,Wimbledon,79
SCO 90s: Alex Ferguson|Ferguson,wing,Manchester United,97
SCO 60s: Matt Busby|Busby,wing,Manchester United,92
SCO 60s: Jock Stein|Stein,wing,Celtic,91
SCO 60s: Bill Shankly|Shankly,wing,Liverpool,89
NED 90s: Louis van Gaal|Van Gaal,wing,Ajax,88
ENG 80s: Bobby Robson|Robson,wing,Ipswich,87
ITA 10s: Antonio Conte|Conte,wing,Chelsea,86
NED 80s: Guus Hiddink|Hiddink,wing,PSV,85
NIR 00s: Martin O'Neill|O'Neill,wing,Celtic,82
POR 10s: José Mourinho|Mourinho,counter,Inter,96
FRA 10s: Zinedine Zidane|Zidane,counter,Real Madrid,92
FRA 10s: Didier Deschamps|Deschamps,counter,France,89
ARG 80s: Carlos Bilardo|Bilardo,counter,Argentina,88
ESP 00s: Rafael Benítez|Benítez,counter,Liverpool,87
BRA 00s: Luiz Felipe Scolari|Scolari,counter,Brazil,86
ITA 10s: Claudio Ranieri|Ranieri,counter,Leicester City,85
POR 10s: Fernando Santos|Fernando Santos,counter,Portugal,84
ESP 10s: Unai Emery|Emery,counter,Sevilla,83
ARG 60s: Helenio Herrera|Herrera,bolt,Inter,95
ITA 80s: Giovanni Trapattoni|Trapattoni,bolt,Juventus,90
ENG 60s: Alf Ramsey|Ramsey,bolt,England,89
ARG 10s: Diego Simeone|Simeone,bolt,Atlético Madrid,88
ITA 60s: Nereo Rocco|Rocco,bolt,Milan,87
ITA 90s: Fabio Capello|Capello,bolt,Milan,87
GER 00s: Otto Rehhagel|Rehhagel,bolt,Greece,85
ITA 10s: Massimiliano Allegri|Allegri,bolt,Juventus,83
SUI 60s: Karl Rappan|Rappan,bolt,Switzerland,81
NED 70s: Rinus Michels|Michels,total,Ajax,97
NED 90s: Johan Cruyff|Cruyff,total,Barcelona,93
AUT 80s: Ernst Happel|Happel,total,Hamburger SV,89
ROU 70s: Ștefan Kovács|Kovács,total,Ajax,88
GER 70s: Helmut Schön|Schön,total,Germany,88
HUN 60s: Gusztáv Sebes|Sebes,total,Hungary,86
ESP 20s: Xabi Alonso|Xabi Alonso,total,Bayer Leverkusen,85
AUS 20s: Ange Postecoglou|Postecoglou,total,Celtic,82
HUN 60s: Béla Guttmann|Guttmann,shoot,Benfica,92
ENG 60s: Bill Nicholson|Nicholson,shoot,Tottenham,88
ITA 20s: Gian Piero Gasperini|Gasperini,shoot,Atalanta,86
ENG 90s: Kevin Keegan|Keegan,shoot,Newcastle,84
ITA 90s: Alberto Zaccheroni|Zaccheroni,shoot,Milan,84
ARG 10s: Jorge Sampaoli|Sampaoli,shoot,Chile,83
CZE 90s: Zdeněk Zeman|Zeman,shoot,Foggia,82
ARG 90s: Osvaldo Ardiles|Ardiles,shoot,Tottenham,80
ITA 00s: Carlo Ancelotti|Ancelotti,flair,Milan,95
BRA 70s: Mário Zagallo|Zagallo,flair,Brazil,92
FRA 00s: Arsène Wenger|Wenger,flair,Arsenal,90
BRA 80s: Telê Santana|Telê Santana,flair,Brazil,89
BRA 60s: Vicente Feola|Feola,flair,Brazil,88
ARG 70s: César Luis Menotti|Menotti,flair,Argentina,87
NED 00s: Frank Rijkaard|Rijkaard,flair,Barcelona,86
BRA 10s: Tite|Tite,flair,Corinthians,83
`;
  return { eras, featured, nations, clubs, cards, managers };
})();
if (typeof module !== 'undefined') module.exports = FootballData;
