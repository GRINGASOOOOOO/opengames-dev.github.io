/* Football Cards data: eras, nations, club kit colours, and the card list.
   Player names, nations, and clubs are factual references. Ratings are this
   game's own opinion. No crests, likenesses, photos, or licensed art are used.
   Each card line is "NAT ERA: Name,POS,Club,Rating; ..." and a player may
   have one card per era. Positions: GK RB CB LB DM CM AM RW LW ST. */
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
    CIV: ["Côte d'Ivoire", 'v:f77f00,fff,009e60', 's f77f00 009e60'],
    CMR: ['Cameroon', 'v:007a5e,ce1126,fcd116|star:fcd116,2.6', 's 007a5e c8102e'],
    COL: ['Colombia', 'h:fcd116,003893,ce1126/2,1,1', 's fcd116 1d3f8a'],
    CRO: ['Croatia', 'h:ff0000,fff,171796|checker', 'h c8102e fff'],
    CZE: ['Czechia', 'h:fff,d7141a|tri:11457e', 's c8102e fff'],
    DEN: ['Denmark', 'f:c8102e|nordic:fff', 's c8102e fff'],
    ECU: ['Ecuador', 'h:ffd100,034ea2,ef3340/2,1,1', 's ffd100 1d3f8a'],
    EGY: ['Egypt', 'h:ce1126,fff,222|disc:c09300,1.5', 's c8102e fff'],
    FIN: ['Finland', 'f:fff|nordic:002f6c', 's fff 1d3f8a'],
    GAB: ['Gabon', 'h:009e60,fcd116,3a75c4', 's fcd116 009e60'],
    GEO: ['Georgia', 'f:fff|cross:ff0000', 's fff c8102e'],
    GHA: ['Ghana', 'h:ce1126,fcd116,006b3f|star:222,2.6', 's fff 222'],
    HUN: ['Hungary', 'h:ce2939,fff,477050', 's c8102e fff'],
    IRL: ['Ireland', 'v:169b62,fff,ff883e', 's 169b62 fff'],
    JPN: ['Japan', 'f:fff|disc:bc002d,5', 's 1d3f8a fff'],
    KOR: ['South Korea', 'f:fff|disc:0047a0,5|disc:cd2e3a,5,15,8.6', 's c8102e 222'],
    LBR: ['Liberia', 'h:bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30,fff,bf0a30|canton:002868,.38,.46|star:fff,2,5.7,4.6', 's fff c8102e'],
    MAR: ['Morocco', 'f:c1272d|star:006233,3.6', 's c1272d 006233'],
    MEX: ['Mexico', 'v:006847,fff,ce1126|disc:8c5a2b,2.2', 's 006847 fff'],
    NGA: ['Nigeria', 'v:008751,fff,008751', 's 008751 fff'],
    NIR: ['Northern Ireland', 'f:fff|cross:c8102e|star:fff,2.4', 's 0b6b3a fff'],
    NOR: ['Norway', 'f:ba0c2f|nordic:fff,00205b', 's c8102e fff'],
    PAR: ['Paraguay', 'h:d52b1e,fff,0038a8', 'v c8102e fff'],
    PER: ['Peru', 'v:d91023,fff,d91023', 'x fff c8102e'],
    POL: ['Poland', 'h:fff,dc143c', 's fff c8102e'],
    ROU: ['Romania', 'v:002b7f,fcd116,ce1126', 's fcd116 1d3f8a'],
    SCO: ['Scotland', 'f:005eb8|saltire:fff', 's 1d2a5a fff'],
    SEN: ['Senegal', 'v:00853f,fdef42,e31b23|star:00853f,2.6', 's fff 00853f'],
    SRB: ['Serbia', 'h:c6363c,0c4076,fff', 's c8102e fff'],
    SUI: ['Switzerland', 'f:da291c|plus:fff', 's c8102e fff'],
    SVK: ['Slovakia', 'h:fff,0b4ea2,ee1c25', 's fff 1d3f8a'],
    SVN: ['Slovenia', 'h:fff,005da4,ed1c24', 's fff 1b8a4c'],
    SWE: ['Sweden', 'f:006aa7|nordic:fecc00', 's fecc00 1d4fa0'],
    TCH: ['Czechoslovakia', 'h:fff,d7141a|tri:11457e', 's c8102e fff'],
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
    'Lille OSC': 's c8102e 1d3f8a', 'Wolverhampton': 's fdb913 222'
  };
  const cards = `
BRA 60s: Pelé,ST,Santos,97; Garrincha,RW,Botafogo,92; Didi,CM,Botafogo,88; Nílton Santos,LB,Botafogo,87; Djalma Santos,RB,Palmeiras,86; Gilmar,GK,Santos,85; Zito,DM,Santos,84; Coutinho,ST,Santos,84; Vavá,ST,Palmeiras,83; Zagallo,LW,Botafogo,83; Pepe,LW,Santos,82; Mauro Ramos,CB,Santos,82; Bellini,CB,Vasco da Gama,81; Amarildo,ST,Botafogo,81
BRA 70s: Pelé,ST,Santos,95; Jairzinho,RW,Botafogo,89; Rivelino,LW,Corinthians,89; Zico,AM,Flamengo,88; Tostão,ST,Cruzeiro,88; Gérson,CM,São Paulo,88; Carlos Alberto,RB,Santos,88; Clodoaldo,DM,Santos,84; Roberto Dinamite,ST,Vasco da Gama,84; Leão,GK,Palmeiras,83; Marinho Chagas,LB,Botafogo,82; Paulo César,LW,Botafogo,81; Piazza,CB,Cruzeiro,80; Brito,CB,Flamengo,77; Everaldo,LB,Grêmio,76; Félix,GK,Fluminense,75
BRA 80s: Zico,AM,Flamengo,93; Sócrates,AM,Corinthians,91; Falcão,CM,Roma,90; Júnior,LB,Flamengo,88; Careca,ST,Napoli,88; Éder,LW,Atlético Mineiro,85; Cerezo,DM,Atlético Mineiro,85; Leandro,RB,Flamengo,84; Renato Gaúcho,RW,Grêmio,84; Mozer,CB,Benfica,83; Oscar,CB,São Paulo,82; Branco,LB,Fluminense,80; Luizinho,CB,Atlético Mineiro,80; Carlos,GK,Corinthians,80; Serginho,ST,São Paulo,78; Valdir Peres,GK,São Paulo,75
BRA 90s: Ronaldo,ST,Barcelona,95; Romário,ST,Barcelona,93; Rivaldo,LW,Barcelona,92; Roberto Carlos,LB,Real Madrid,90; Cafu,RB,Roma,89; Bebeto,ST,Deportivo,88; Aldair,CB,Roma,87; Raí,AM,PSG,87; Dunga,DM,Stuttgart,86; Mauro Silva,DM,Deportivo,86; Leonardo,LW,Milan,86; Taffarel,GK,Parma,85; Edmundo,ST,Vasco da Gama,84; Emerson,DM,Bayer Leverkusen,84; Jorginho,RB,Bayern,83; Juninho Paulista,AM,Middlesbrough,83; Denílson,LW,Real Betis,83; Márcio Santos,CB,Bordeaux,82
BRA 00s: Ronaldinho,AM,Barcelona,93; Ronaldo,ST,Real Madrid,92; Kaká,AM,Milan,91; Roberto Carlos,LB,Real Madrid,89; Adriano,ST,Inter,88; Cafu,RB,Milan,87; Maicon,RB,Inter,87; Lúcio,CB,Bayern,87; Júlio César,GK,Inter,87; Juninho,CM,Lyon,87; Dida,GK,Milan,86; Luís Fabiano,ST,Sevilla,85; Gilberto Silva,DM,Arsenal,84; Robinho,LW,Real Madrid,84; Juan,CB,Roma,84; Zé Roberto,LW,Bayern,84; Kléberson,CM,Atlético Paranaense,80
BRA 10s: Neymar,LW,Barcelona,92; Thiago Silva,CB,PSG,89; Marcelo,LB,Real Madrid,88; Dani Alves,RB,Barcelona,88; Casemiro,DM,Real Madrid,87; Philippe Coutinho,AM,Liverpool,87; Alisson,GK,Roma,86; Firmino,ST,Liverpool,86; Fernandinho,DM,Manchester City,85; Miranda,CB,Atlético Madrid,84; David Luiz,CB,Chelsea,84; Willian,RW,Chelsea,84; Hulk,RW,Porto,83; Douglas Costa,RW,Bayern,83; Gabriel Jesus,ST,Manchester City,83; Jefferson,GK,Botafogo,77
BRA 20s: Vinícius Jr.,LW,Real Madrid,91; Alisson,GK,Liverpool,89; Raphinha,RW,Barcelona,88; Neymar,LW,PSG,88; Marquinhos,CB,PSG,87; Ederson,GK,Manchester City,87; Gabriel,CB,Arsenal,86; Rodrygo,RW,Real Madrid,85; Bruno Guimarães,CM,Newcastle,85; Militão,CB,Real Madrid,85; Fabinho,DM,Liverpool,84; Bremer,CB,Juventus,84; Paquetá,AM,West Ham,83; Martinelli,LW,Arsenal,83; Richarlison,ST,Tottenham,81; Danilo,RB,Juventus,80
ARG 60s: Di Stéfano,ST,Real Madrid,95; Sívori,AM,Juventus,90; Carrizo,GK,River Plate,85; Rattín,DM,Boca Juniors,84; Marzolini,LB,Boca Juniors,84; Perfumo,CB,Racing Club,84; Sanfilippo,ST,San Lorenzo,83; Artime,ST,Independiente,83; Onega,AM,River Plate,82; Oscar Más,LW,River Plate,80; Antonio Roma,GK,Boca Juniors,80; Basile,CB,Racing Club,79
ARG 70s: Kempes,ST,Valencia,90; Passarella,CB,River Plate,89; Fillol,GK,River Plate,87; Bochini,AM,Independiente,86; Ardiles,CM,Huracán,85; Yazalde,ST,Sporting CP,84; Houseman,RW,Huracán,83; Luque,ST,River Plate,83; Gallego,DM,Newell's Old Boys,82; Babington,AM,Huracán,81; Tarantini,LB,Boca Juniors,80; Ricky Villa,CM,Tottenham,80; Galván,CB,Talleres,79; Olguín,RB,San Lorenzo,79
ARG 80s: Maradona,AM,Napoli,97; Burruchaga,CM,Nantes,85; Valdano,ST,Real Madrid,85; Ruggeri,CB,River Plate,85; Ramón Díaz,ST,Fiorentina,82; Batista,DM,Argentinos Juniors,82; Pumpido,GK,River Plate,81; Brown,CB,Estudiantes,80; Héctor Enrique,CM,River Plate,80; Giusti,RB,Independiente,79; Olarticoechea,LB,River Plate,79; Pasculli,ST,Lecce,78
ARG 90s: Batistuta,ST,Fiorentina,91; Redondo,DM,Real Madrid,88; Verón,CM,Lazio,88; Zanetti,RB,Inter,87; Crespo,ST,Parma,87; Caniggia,ST,Atalanta,86; Simeone,CM,Atlético Madrid,86; Ortega,AM,River Plate,85; Claudio López,LW,Valencia,85; Sensini,CB,Parma,84; Gallardo,AM,River Plate,84; Balbo,ST,Roma,84; Roa,GK,Mallorca,83; Almeyda,DM,Lazio,82; Goycochea,GK,Millonarios,81
ARG 00s: Messi,RW,Barcelona,92; Riquelme,AM,Villarreal,88; Ayala,CB,Valencia,88; Zanetti,RB,Inter,87; Agüero,ST,Atlético Madrid,87; Tevez,ST,Manchester United,86; Mascherano,DM,Liverpool,86; Cambiasso,CM,Inter,86; Aimar,AM,Valencia,86; Milito,ST,Inter,86; Samuel,CB,Inter,86; Saviola,ST,Barcelona,84; Heinze,LB,Manchester United,84; Abbondanzieri,GK,Boca Juniors,80
ARG 10s: Messi,RW,Barcelona,97; Agüero,ST,Manchester City,90; Di María,LW,Real Madrid,87; Higuaín,ST,Napoli,87; Dybala,AM,Juventus,87; Mascherano,DM,Barcelona,86; Icardi,ST,Inter,85; Otamendi,CB,Manchester City,84; Zabaleta,RB,Manchester City,83; Garay,CB,Benfica,83; Biglia,DM,Lazio,83; Lavezzi,RW,Napoli,83; Banega,CM,Sevilla,83; Rojo,LB,Manchester United,80; Sergio Romero,GK,Sampdoria,79
ARG 20s: Messi,RW,PSG,93; Lautaro,ST,Inter,89; Julián Álvarez,ST,Atlético Madrid,87; Emi Martínez,GK,Aston Villa,87; Mac Allister,CM,Liverpool,86; Cristian Romero,CB,Tottenham,85; Di María,RW,PSG,85; Enzo Fernández,CM,Chelsea,84; De Paul,CM,Atlético Madrid,84; Lisandro,CB,Manchester United,83; Molina,RB,Atlético Madrid,80; Tagliafico,LB,Lyon,80; Garnacho,LW,Manchester United,80
GER 60s: Seeler,ST,Hamburger SV,89; Beckenbauer,CM,Bayern,88; Fritz Walter,AM,Kaiserslautern,87; Schnellinger,LB,Milan,85; Rahn,RW,Rot-Weiss Essen,84; Haller,AM,Bologna,84; Tilkowski,GK,Borussia Dortmund,82; Schulz,CB,Hamburger SV,82; Emmerich,ST,Borussia Dortmund,82; Held,LW,Borussia Dortmund,80; Höttges,RB,Werder Bremen,80; Weber,CB,Köln,80
GER 70s: Beckenbauer,CB,Bayern,94; Gerd Müller,ST,Bayern,93; Maier,GK,Bayern,89; Breitner,LB,Bayern,88; Netzer,AM,Borussia Mönchengladbach,88; Vogts,RB,Borussia Mönchengladbach,86; Heynckes,ST,Borussia Mönchengladbach,86; Overath,CM,Köln,85; Bonhof,CM,Borussia Mönchengladbach,85; Hoeneß,RW,Bayern,85; Grabowski,RW,Eintracht Frankfurt,84; Schwarzenbeck,CB,Bayern,83; Hölzenbein,LW,Eintracht Frankfurt,82; Kleff,GK,Borussia Mönchengladbach,79
GER 80s: Rummenigge,ST,Bayern,91; Matthäus,CM,Bayern,89; Schumacher,GK,Köln,87; Schuster,AM,Barcelona,87; Völler,ST,Werder Bremen,86; Briegel,LB,Verona,85; Littbarski,RW,Köln,85; Magath,CM,Hamburger SV,85; Kaltz,RB,Hamburger SV,85; Karlheinz Förster,CB,Stuttgart,85; Stielike,DM,Real Madrid,85; Hrubesch,ST,Hamburger SV,84; Allofs,ST,Köln,84; Hansi Müller,CM,Stuttgart,83; Immel,GK,Borussia Dortmund,80
GER 90s: Matthäus,CM,Inter,92; Sammer,CB,Borussia Dortmund,90; Klinsmann,ST,Inter,88; Brehme,LB,Inter,87; Kohler,CB,Juventus,86; Möller,AM,Borussia Dortmund,86; Effenberg,CM,Bayern,86; Häßler,AM,Roma,85; Köpke,GK,Eintracht Frankfurt,85; Bierhoff,ST,Udinese,85; Illgner,GK,Köln,84; Buchwald,CB,Stuttgart,84; Ziege,LB,Bayern,83; Helmer,CB,Bayern,83; Riedle,ST,Borussia Dortmund,83; Reuter,RB,Borussia Dortmund,83
GER 00s: Kahn,GK,Bayern,90; Ballack,CM,Chelsea,89; Klose,ST,Werder Bremen,87; Lahm,LB,Bayern,86; Lehmann,GK,Arsenal,85; Schweinsteiger,LW,Bayern,85; Frings,DM,Werder Bremen,84; Mertesacker,CB,Werder Bremen,83; Podolski,ST,Köln,83; Schneider,RW,Bayer Leverkusen,83; Hamann,DM,Liverpool,83; Metzelder,CB,Borussia Dortmund,82; Friedrich,RB,Hertha Berlin,81; Kurányi,ST,Schalke,81
GER 10s: Neuer,GK,Bayern,92; Kroos,CM,Real Madrid,90; Lahm,RB,Bayern,89; Schweinsteiger,CM,Bayern,88; Özil,AM,Arsenal,88; Thomas Müller,RW,Bayern,88; Hummels,CB,Borussia Dortmund,88; Boateng,CB,Bayern,87; Reus,LW,Borussia Dortmund,87; Götze,AM,Borussia Dortmund,85; ter Stegen,GK,Barcelona,85; Mario Gómez,ST,Bayern,85; Khedira,CM,Real Madrid,84; Klose,ST,Lazio,84; Höwedes,LB,Schalke,82
GER 20s: Musiala,AM,Bayern,88; Wirtz,AM,Bayer Leverkusen,88; Kimmich,DM,Bayern,88; Kroos,CM,Real Madrid,88; Rüdiger,CB,Real Madrid,87; Gündoğan,CM,Manchester City,87; ter Stegen,GK,Barcelona,87; Havertz,ST,Arsenal,84; Sané,RW,Bayern,84; Tah,CB,Bayer Leverkusen,84; Schlotterbeck,CB,Borussia Dortmund,82; Raum,LB,RB Leipzig,80; Füllkrug,ST,Borussia Dortmund,80; Andrich,DM,Bayer Leverkusen,80; Baumann,GK,Hoffenheim,79
ITA 60s: Rivera,AM,Milan,90; Riva,LW,Cagliari,90; Facchetti,LB,Inter,89; Mazzola,AM,Inter,88; Boniperti,ST,Juventus,85; Burgnich,RB,Inter,85; Picchi,CB,Inter,84; Corso,LW,Inter,84; Sarti,GK,Inter,84; Cesare Maldini,CB,Milan,84; Trapattoni,DM,Milan,82; Bulgarelli,CM,Bologna,82; Domenghini,RW,Inter,82; Anastasi,ST,Juventus,81
ITA 70s: Zoff,GK,Juventus,90; Scirea,CB,Juventus,88; Paolo Rossi,ST,Vicenza,86; Bettega,ST,Juventus,86; Antognoni,AM,Fiorentina,85; Causio,RW,Juventus,84; Benetti,DM,Milan,84; Chinaglia,ST,Lazio,84; Boninsegna,ST,Inter,84; Graziani,ST,Torino,83; Pulici,ST,Torino,83; Albertosi,GK,Cagliari,82; Spinosi,CB,Juventus,80; Cuccureddu,RB,Juventus,80; Maldera,LB,Milan,80
ITA 80s: Baresi,CB,Milan,92; Paolo Rossi,ST,Juventus,89; Vialli,ST,Sampdoria,87; Cabrini,LB,Juventus,86; Tardelli,CM,Juventus,86; Bruno Conti,RW,Roma,86; Mancini,AM,Sampdoria,86; Zenga,GK,Inter,86; Bergomi,RB,Inter,85; Gentile,CB,Juventus,85; Altobelli,ST,Inter,85; Donadoni,RW,Milan,85; Ancelotti,CM,Roma,84; Giannini,AM,Roma,84; Tacconi,GK,Juventus,82
ITA 90s: Roberto Baggio,AM,Juventus,93; Maldini,LB,Milan,93; Del Piero,ST,Juventus,90; Nesta,CB,Lazio,89; Cannavaro,CB,Parma,89; Vieri,ST,Lazio,88; Peruzzi,GK,Juventus,87; Zola,AM,Parma,87; Costacurta,CB,Milan,86; Signori,ST,Lazio,86; Albertini,CM,Milan,85; Pagliuca,GK,Sampdoria,85; Ravanelli,ST,Juventus,84; Lentini,RW,Milan,83; Dino Baggio,CM,Parma,82; Panucci,RB,Milan,82
ITA 00s: Buffon,GK,Juventus,92; Cannavaro,CB,Juventus,91; Totti,AM,Roma,90; Pirlo,DM,Milan,90; Nesta,CB,Milan,90; Maldini,CB,Milan,89; Inzaghi,ST,Milan,86; Toni,ST,Fiorentina,86; Zambrotta,RB,Juventus,86; Gattuso,DM,Milan,85; De Rossi,DM,Roma,85; Toldo,GK,Inter,84; Camoranesi,RW,Juventus,83; Materazzi,CB,Inter,83; Gilardino,ST,Milan,83; Grosso,LB,Palermo,82
ITA 10s: Buffon,GK,Juventus,88; Chiellini,CB,Juventus,88; Pirlo,CM,Juventus,88; Bonucci,CB,Juventus,87; Verratti,CM,PSG,86; Insigne,LW,Napoli,86; Immobile,ST,Lazio,86; Barzagli,CB,Juventus,85; Marchisio,CM,Juventus,84; Jorginho,DM,Chelsea,84; Balotelli,ST,Milan,82; Candreva,RW,Lazio,81; Florenzi,RB,Roma,80; Sirigu,GK,PSG,80; De Sciglio,LB,Milan,79
ITA 20s: Donnarumma,GK,PSG,88; Barella,CM,Inter,87; Bastoni,CB,Inter,86; Dimarco,LB,Inter,85; Chiesa,RW,Juventus,84; Di Lorenzo,RB,Napoli,84; Tonali,CM,Newcastle,83; Retegui,ST,Atalanta,82; Vicario,GK,Tottenham,82; Calafiori,CB,Arsenal,81; Frattesi,CM,Inter,81; Spinazzola,LB,Roma,81; Gianluca Mancini,CB,Roma,80; Scamacca,ST,Atalanta,80; Locatelli,DM,Juventus,80
FRA 60s: Kopa,RW,Real Madrid,90; Fontaine,ST,Reims,90; Piantoni,LW,Reims,83; Jonquet,CB,Reims,82; Vincent,LW,Reims,81; Bosquier,CB,Saint-Étienne,81; Combin,ST,Lyon,80; Penverne,CM,Reims,80; Herbin,CM,Saint-Étienne,80; Marche,LB,Racing Paris,80; Abbes,GK,Saint-Étienne,80; Wisnieski,RW,Lens,79; Colonna,GK,Reims,79
FRA 70s: Platini,AM,Nancy,87; Trésor,CB,Marseille,86; Rocheteau,RW,Saint-Étienne,84; Lacombe,ST,Lyon,82; Henri Michel,CM,Nantes,82; Revelli,ST,Saint-Étienne,82; Larqué,CM,Saint-Étienne,81; Six,LW,Lens,81; Janvion,RB,Saint-Étienne,80; Christian Lopez,CB,Saint-Étienne,80; Bathenay,CM,Saint-Étienne,80; Guillou,AM,Angers,80; Baratelli,GK,Nice,79; Bracci,LB,Marseille,78; Carnus,GK,Saint-Étienne,77
FRA 80s: Platini,AM,Juventus,94; Giresse,CM,Bordeaux,87; Tigana,CM,Bordeaux,87; Bossis,CB,Nantes,86; Luis Fernández,DM,PSG,85; Amoros,RB,Monaco,85; Battiston,CB,Bordeaux,83; Bats,GK,Auxerre,83; Bellone,LW,Monaco,82; Stopyra,ST,Toulouse,81; Ferreri,AM,Auxerre,81; Le Roux,CB,Nantes,80; Ettori,GK,Monaco,80; Tusseau,LB,Bordeaux,79
FRA 90s: Zidane,AM,Juventus,93; Cantona,ST,Manchester United,89; Papin,ST,Marseille,89; Desailly,CB,Milan,88; Thuram,RB,Parma,88; Deschamps,DM,Juventus,86; Blanc,CB,Marseille,86; Lizarazu,LB,Bayern,86; Barthez,GK,Monaco,86; Djorkaeff,AM,Inter,86; Ginola,LW,Newcastle,85; Petit,CM,Arsenal,84; Boli,CB,Marseille,83; Karembeu,CM,Real Madrid,82; Dugarry,ST,Bordeaux,80
FRA 00s: Zidane,AM,Real Madrid,94; Henry,ST,Arsenal,93; Vieira,CM,Arsenal,89; Makélélé,DM,Chelsea,87; Pires,LW,Arsenal,87; Trezeguet,ST,Juventus,87; Evra,LB,Manchester United,85; Gallas,CB,Chelsea,84; Benzema,ST,Lyon,84; Coupet,GK,Lyon,84; Sagnol,RB,Bayern,83; Abidal,LB,Barcelona,83; Malouda,LW,Chelsea,82; Wiltord,RW,Arsenal,82; Mexès,CB,Roma,81; Toulalan,DM,Lyon,81; Landreau,GK,Nantes,80
FRA 10s: Griezmann,AM,Atlético Madrid,89; Kanté,DM,Chelsea,89; Ribéry,LW,Bayern,89; Mbappé,RW,PSG,88; Benzema,ST,Real Madrid,87; Pogba,CM,Juventus,87; Varane,CB,Real Madrid,87; Lloris,GK,Tottenham,87; Payet,AM,West Ham,84; Matuidi,CM,PSG,84; Umtiti,CB,Barcelona,84; Giroud,ST,Arsenal,83; Koscielny,CB,Arsenal,83; Lucas Hernández,LB,Atlético Madrid,82; Mandanda,GK,Marseille,82; Pavard,RB,Stuttgart,81
FRA 20s: Mbappé,ST,Real Madrid,92; Benzema,ST,Real Madrid,91; Dembélé,RW,PSG,90; Saliba,CB,Arsenal,88; Maignan,GK,Milan,87; Olise,RW,Bayern,86; Tchouaméni,DM,Real Madrid,85; Theo Hernández,LB,Milan,85; Koundé,RB,Barcelona,85; Camavinga,CM,Real Madrid,84; Upamecano,CB,Bayern,84; Konaté,CB,Liverpool,84; Doué,LW,PSG,84; Marcus Thuram,ST,Inter,84; Rabiot,CM,Marseille,82; Barcola,LW,PSG,82
ENG 60s: Bobby Charlton,AM,Manchester United,92; Moore,CB,West Ham,91; Banks,GK,Leicester City,90; Matthews,RW,Blackpool,89; Greaves,ST,Tottenham,89; Duncan Edwards,CM,Manchester United,89; Finney,LW,Preston North End,88; Hurst,ST,West Ham,87; Peters,CM,West Ham,85; Ball,CM,Everton,85; Ray Wilson,LB,Everton,84; Jack Charlton,CB,Leeds United,84; Stiles,DM,Manchester United,84; Hunt,ST,Liverpool,84; Cohen,RB,Fulham,83; Armfield,RB,Blackpool,82; Springett,GK,Sheffield Wednesday,80
ENG 70s: Keegan,ST,Liverpool,89; Shilton,GK,Nottingham Forest,88; Clemence,GK,Liverpool,87; Colin Bell,CM,Manchester City,86; Emlyn Hughes,CB,Liverpool,85; Trevor Francis,ST,Nottingham Forest,85; Brooking,CM,West Ham,84; Neal,RB,Liverpool,84; Allan Clarke,ST,Leeds United,84; McFarland,CB,Derby County,83; Channon,ST,Southampton,83; Ray Kennedy,LW,Liverpool,83; Hunter,CB,Leeds United,83; Bowles,AM,QPR,82; McDermott,CM,Liverpool,82; Viv Anderson,RB,Nottingham Forest,81; Mick Mills,LB,Ipswich,81
ENG 80s: Bryan Robson,CM,Manchester United,88; Lineker,ST,Barcelona,88; Barnes,LW,Liverpool,87; Shilton,GK,Southampton,87; Hoddle,AM,Tottenham,86; Beardsley,AM,Liverpool,85; Sansom,LB,Arsenal,84; Butcher,CB,Ipswich,84; Waddle,RW,Tottenham,84; Wilkins,CM,Milan,83; McMahon,CM,Liverpool,82; Des Walker,CB,Nottingham Forest,82; Trevor Steven,RW,Everton,82; Gary Stevens,RB,Everton,81; Woods,GK,Rangers,80
ENG 90s: Shearer,ST,Blackburn Rovers,90; Gascoigne,AM,Tottenham,88; Beckham,RW,Manchester United,87; Seaman,GK,Arsenal,86; Adams,CB,Arsenal,86; Platt,AM,Sampdoria,85; Pearce,LB,Nottingham Forest,85; Ian Wright,ST,Arsenal,85; Fowler,ST,Liverpool,85; Waddle,RW,Marseille,85; Ince,CM,Manchester United,84; McManaman,LW,Liverpool,84; Sheringham,ST,Manchester United,84; Le Tissier,AM,Southampton,84; Campbell,CB,Tottenham,84; Gary Neville,RB,Manchester United,83; Le Saux,LB,Blackburn Rovers,81
ENG 00s: Gerrard,CM,Liverpool,90; Lampard,CM,Chelsea,89; Rooney,ST,Manchester United,89; Owen,ST,Liverpool,88; Ferdinand,CB,Manchester United,88; Terry,CB,Chelsea,88; Scholes,CM,Manchester United,87; Ashley Cole,LB,Chelsea,87; Beckham,RW,Real Madrid,86; Carragher,CB,Liverpool,83; Joe Cole,LW,Chelsea,83; Hargreaves,DM,Bayern,81; Crouch,ST,Liverpool,80; David James,GK,Portsmouth,80; Wes Brown,RB,Manchester United,79; Paul Robinson,GK,Tottenham,79
ENG 10s: Kane,ST,Tottenham,89; Sterling,LW,Manchester City,86; Alexander-Arnold,RB,Liverpool,86; Walker,RB,Manchester City,85; Henderson,CM,Liverpool,84; Stones,CB,Manchester City,84; Hart,GK,Manchester City,84; Vardy,ST,Leicester City,84; Dele Alli,AM,Tottenham,83; Cahill,CB,Chelsea,83; Maguire,CB,Manchester United,82; Rose,LB,Tottenham,80; Dier,DM,Tottenham,79
ENG 20s: Bellingham,AM,Real Madrid,90; Kane,ST,Bayern,90; Foden,AM,Manchester City,88; Saka,RW,Arsenal,88; Rice,DM,Arsenal,87; Palmer,AM,Chelsea,87; Watkins,ST,Aston Villa,84; Rashford,LW,Manchester United,84; Reece James,RB,Chelsea,84; Pickford,GK,Everton,83; Guéhi,CB,Crystal Palace,83; Shaw,LB,Manchester United,82; Konsa,CB,Aston Villa,81; Gallagher,CM,Atlético Madrid,80; Mainoo,CM,Manchester United,80; Ramsdale,GK,Arsenal,79
ESP 60s: Luis Suárez,AM,Inter,90; Gento,LW,Real Madrid,89; Kubala,AM,Barcelona,89; Amancio,RW,Real Madrid,86; Iribar,GK,Athletic Club,86; Ramallets,GK,Barcelona,84; Peiró,ST,Atlético Madrid,82; Marcelino,ST,Zaragoza,82; Pereda,AM,Barcelona,82; Zoco,CB,Real Madrid,82; Olivella,CB,Barcelona,80; Calleja,LB,Atlético Madrid,80; Rivilla,RB,Atlético Madrid,80; Fusté,CM,Barcelona,80
ESP 70s: Pirri,CM,Real Madrid,85; Santillana,ST,Real Madrid,85; Arconada,GK,Real Sociedad,84; Camacho,LB,Real Madrid,84; Juanito,RW,Real Madrid,84; Quini,ST,Sporting Gijón,84; Asensi,AM,Barcelona,82; Migueli,CB,Barcelona,82; Rexach,RW,Barcelona,81; Benito,CB,Real Madrid,81; Del Bosque,CM,Real Madrid,80; Velázquez,AM,Real Madrid,80; Rubén Cano,ST,Atlético Madrid,80
ESP 80s: Butragueño,ST,Real Madrid,87; Zubizarreta,GK,Athletic Club,86; Míchel,RW,Real Madrid,85; Gordillo,LB,Real Betis,84; Martín Vázquez,CM,Real Madrid,83; Carrasco,LW,Barcelona,83; Goikoetxea,CB,Athletic Club,82; Víctor Muñoz,CM,Barcelona,82; Maceda,CB,Sporting Gijón,82; Ricardo Gallego,DM,Real Madrid,82; Señor,CM,Zaragoza,81; Chendo,RB,Real Madrid,81; Salinas,ST,Atlético Madrid,80
ESP 90s: Hierro,CB,Real Madrid,88; Guardiola,DM,Barcelona,86; Luis Enrique,CM,Barcelona,85; Caminero,AM,Atlético Madrid,84; Cañizares,GK,Valencia,84; Morientes,ST,Real Madrid,84; Julen Guerrero,AM,Athletic Club,84; Kiko,ST,Atlético Madrid,83; Nadal,CB,Barcelona,83; Bakero,AM,Barcelona,83; Alfonso,ST,Real Betis,82; Sergi,LB,Barcelona,82; Ferrer,RB,Barcelona,82; Amor,CM,Barcelona,80; Molina,GK,Atlético Madrid,80
ESP 00s: Casillas,GK,Real Madrid,91; Raúl,ST,Real Madrid,90; Xavi,CM,Barcelona,90; Puyol,CB,Barcelona,88; Fernando Torres,ST,Liverpool,88; David Villa,ST,Valencia,88; Fàbregas,CM,Arsenal,86; Mendieta,CM,Valencia,86; Xabi Alonso,DM,Liverpool,86; Valerón,AM,Deportivo,85; Sergio Ramos,RB,Real Madrid,85; Senna,DM,Villarreal,84; Joaquín,RW,Real Betis,84; Reina,GK,Liverpool,84; Baraja,CM,Valencia,83; Marchena,CB,Valencia,82; Capdevila,LB,Villarreal,81
ESP 10s: Iniesta,CM,Barcelona,92; Xavi,CM,Barcelona,90; Sergio Ramos,CB,Real Madrid,90; Busquets,DM,Barcelona,89; David Silva,AM,Manchester City,89; Piqué,CB,Barcelona,88; Casillas,GK,Real Madrid,88; De Gea,GK,Manchester United,88; Jordi Alba,LB,Barcelona,86; David Villa,LW,Barcelona,86; Isco,AM,Real Madrid,85; Koke,CM,Atlético Madrid,85; Diego Costa,ST,Chelsea,85; Azpilicueta,RB,Chelsea,84; Mata,AM,Chelsea,84; Pedro,RW,Barcelona,83
ESP 20s: Rodri,DM,Manchester City,91; Lamine Yamal,RW,Barcelona,90; Pedri,CM,Barcelona,88; Nico Williams,LW,Athletic Club,86; Carvajal,RB,Real Madrid,86; Dani Olmo,AM,Barcelona,85; Raya,GK,Arsenal,85; Fabián Ruiz,CM,PSG,84; Unai Simón,GK,Athletic Club,84; Laporte,CB,Manchester City,84; Zubimendi,DM,Arsenal,84; Gavi,CM,Barcelona,83; Merino,CM,Arsenal,83; Oyarzabal,ST,Real Sociedad,83; Le Normand,CB,Atlético Madrid,82; Cucurella,LB,Chelsea,82; Cubarsí,CB,Barcelona,82; Morata,ST,Atlético Madrid,82
NED 60s: Wilkes,AM,Valencia,86; Lenstra,AM,Heerenveen,85; Moulijn,LW,Feyenoord,85; Swart,RW,Ajax,83; Israël,CB,Feyenoord,83; Groot,ST,Ajax,81; Kruiver,ST,Feyenoord,80; Bennie Muller,CM,Ajax,80; Laseroms,CB,Feyenoord,80; Pieters Graafland,GK,Feyenoord,80; Bals,GK,Ajax,79
NED 70s: Cruyff,ST,Ajax,96; Neeskens,CM,Ajax,88; Krol,LB,Ajax,88; Rensenbrink,LW,Anderlecht,88; Van Hanegem,CM,Feyenoord,87; Rep,RW,Ajax,85; Haan,DM,Ajax,85; Keizer,LW,Ajax,85; Suurbier,RB,Ajax,83; Wim Jansen,CM,Feyenoord,83; Geels,ST,Ajax,83; René van de Kerkhof,RW,PSV,82; Rijsbergen,CB,Feyenoord,81; Hulshoff,CB,Ajax,81; Schrijvers,GK,Twente,80; Jongbloed,GK,FC Amsterdam,78
NED 80s: Van Basten,ST,Milan,93; Gullit,AM,Milan,92; Rijkaard,DM,Milan,90; Ronald Koeman,CB,PSV,86; Van Breukelen,GK,PSV,85; Mühren,CM,Ajax,84; Vanenburg,RW,PSV,82; Van Tiggelen,LB,Anderlecht,82; Wouters,DM,Ajax,82; Kieft,ST,PSV,81; Bosman,ST,Ajax,81; Van Aerle,RB,PSV,80
NED 90s: Bergkamp,ST,Arsenal,91; Stam,CB,Manchester United,88; Ronald Koeman,CB,Barcelona,88; Overmars,LW,Ajax,87; Davids,DM,Ajax,87; Seedorf,CM,Real Madrid,87; Van der Sar,GK,Ajax,87; Frank de Boer,CB,Ajax,86; Kluivert,ST,Ajax,86; Ronald de Boer,AM,Ajax,84; Blind,CB,Ajax,83; Reiziger,RB,Ajax,82; Winter,CM,Lazio,82; Zenden,LW,PSV,80; Bogarde,LB,Ajax,80
NED 00s: Van Nistelrooy,ST,Manchester United,89; Van der Sar,GK,Manchester United,88; Robben,RW,Chelsea,87; Seedorf,CM,Milan,87; Kluivert,ST,Barcelona,85; Makaay,ST,Deportivo,85; Cocu,CM,Barcelona,84; Van Bronckhorst,LB,Barcelona,84; Van der Vaart,AM,Hamburger SV,84; Van Bommel,DM,PSV,84; Kuyt,RW,Liverpool,83; Mathijsen,CB,Hamburger SV,80; Heitinga,CB,Ajax,80; Ooijer,CB,PSV,79
NED 10s: Robben,RW,Bayern,90; Van Dijk,CB,Liverpool,90; Sneijder,AM,Inter,88; Van Persie,ST,Manchester United,88; Frenkie de Jong,CM,Ajax,85; De Ligt,CB,Ajax,85; Wijnaldum,CM,Liverpool,84; Huntelaar,ST,Schalke,84; Depay,LW,Lyon,84; Strootman,CM,Roma,83; Nigel de Jong,DM,Manchester City,82; Cillessen,GK,Ajax,82; Stekelenburg,GK,Ajax,81; Daley Blind,LB,Manchester United,81; Van der Wiel,RB,Ajax,80
NED 20s: Van Dijk,CB,Liverpool,89; Frenkie de Jong,CM,Barcelona,86; Reijnders,CM,Milan,85; Gravenberch,DM,Liverpool,85; Gakpo,LW,Liverpool,84; Xavi Simons,AM,RB Leipzig,84; Dumfries,RB,Inter,84; Aké,CB,Manchester City,83; De Vrij,CB,Inter,83; Van de Ven,CB,Tottenham,83; Timber,RB,Arsenal,83; Koopmeiners,CM,Juventus,82; Malen,RW,Borussia Dortmund,81; Verbruggen,GK,Brighton,80; Flekken,GK,Brentford,79; Weghorst,ST,Ajax,79
POR 60s: Eusébio,ST,Benfica,95; Coluna,CM,Benfica,87; José Augusto,RW,Benfica,84; José Torres,ST,Benfica,83; Simões,LW,Benfica,83; Costa Pereira,GK,Benfica,83; Germano,CB,Benfica,82; Hilário,LB,Sporting CP,81; Vicente,CB,Belenenses,81; Jaime Graça,CM,Benfica,80; Peres,AM,Sporting CP,80; Morais,RB,Sporting CP,79; Joaquim Carvalho,GK,Sporting CP,78
POR 70s: Humberto Coelho,CB,Benfica,84; Nené,ST,Benfica,84; Oliveira,AM,Porto,84; Jordão,ST,Benfica,83; Chalana,LW,Benfica,83; Damas,GK,Sporting CP,82; Toni,CM,Benfica,81; Shéu,CM,Benfica,80; João Alves,AM,Benfica,80; Artur Correia,RB,Benfica,78
POR 80s: Futre,LW,Porto,87; Fernando Gomes,ST,Porto,86; Chalana,LW,Benfica,85; Bento,GK,Benfica,83; João Pinto,RB,Porto,82; Carlos Manuel,CM,Benfica,81; Diamantino,AM,Benfica,81; António Sousa,CM,Porto,81; Jaime Pacheco,CM,Porto,80; Lima Pereira,CB,Porto,80; Rui Águas,ST,Benfica,80; Eurico,CB,Porto,79; Álvaro,LB,Benfica,79; Zé Beto,GK,Porto,78
POR 90s: Figo,RW,Barcelona,89; Rui Costa,AM,Fiorentina,88; Vítor Baía,GK,Porto,86; Paulo Sousa,DM,Juventus,85; João V. Pinto,ST,Benfica,85; Fernando Couto,CB,Parma,84; Jorge Costa,CB,Porto,84; Sérgio Conceição,RW,Lazio,83; Domingos,ST,Porto,81; Secretário,RB,Porto,80; Dimas,LB,Juventus,80; Oceano,CM,Sporting CP,80
POR 00s: Cristiano Ronaldo,LW,Manchester United,91; Figo,RW,Real Madrid,91; Deco,AM,Porto,88; Ricardo Carvalho,CB,Porto,87; Rui Costa,AM,Milan,86; Pauleta,ST,PSG,84; Simão,LW,Benfica,84; Quaresma,RW,Porto,83; Maniche,CM,Porto,83; Jorge Andrade,CB,Deportivo,83; Nuno Gomes,ST,Benfica,82; Ricardo,GK,Sporting CP,82; Costinha,DM,Porto,81; Paulo Ferreira,RB,Porto,81; Nuno Valente,LB,Porto,79
POR 10s: Cristiano Ronaldo,ST,Real Madrid,95; Pepe,CB,Real Madrid,87; Cancelo,RB,Juventus,85; Rui Patrício,GK,Sporting CP,85; Bernardo Silva,RW,Monaco,84; Moutinho,CM,Monaco,84; Nani,LW,Manchester United,83; Coentrão,LB,Real Madrid,83; Guerreiro,LB,Borussia Dortmund,83; William Carvalho,DM,Sporting CP,83; Bruno Alves,CB,Zenit,81; Danilo Pereira,DM,Porto,81; Renato Sanches,CM,Benfica,80; Éder,ST,Lille,77
POR 20s: Vitinha,CM,PSG,89; Bruno Fernandes,AM,Manchester United,88; Bernardo Silva,RW,Manchester City,88; Rúben Dias,CB,Manchester City,88; Cristiano Ronaldo,ST,Al-Nassr,87; Nuno Mendes,LB,PSG,87; Rafael Leão,LW,Milan,86; João Neves,CM,PSG,85; Diogo Costa,GK,Porto,85; Palhinha,DM,Fulham,84; Pedro Neto,RW,Chelsea,83; Gonçalo Ramos,ST,PSG,82; Gonçalo Inácio,CB,Sporting CP,82; António Silva,CB,Benfica,81; Dalot,RB,Manchester United,81; José Sá,GK,Wolverhampton,80
URU 60s: Schiaffino,AM,Milan,89; Obdulio Varela,DM,Peñarol,86; Pedro Rocha,AM,Peñarol,86; Ghiggia,RW,Peñarol,85; Míguez,ST,Peñarol,84; Máspoli,GK,Peñarol,84; William Martínez,CB,Peñarol,82; Rodríguez Andrade,LB,Peñarol,82; Gonçalves,DM,Peñarol,81; Sasía,ST,Peñarol,81; Matosas,CB,Peñarol,80
URU 70s: Mazurkiewicz,GK,Peñarol,86; Morena,ST,Peñarol,85; Cubilla,RW,Nacional,84; Pedro Rocha,AM,São Paulo,84; Montero Castillo,DM,Nacional,82; Ancheta,CB,Nacional,82; Espárrago,CM,Nacional,81; Maneiro,AM,Nacional,81; Mujica,LB,Nacional,79; Masnik,CB,Nacional,79; Ubiña,RB,Nacional,79
URU 80s: Francescoli,AM,River Plate,88; Rubén Paz,AM,Internacional,85; Rodolfo Rodríguez,GK,Nacional,84; De León,CB,Grêmio,84; Alzamendi,ST,River Plate,83; Victorino,ST,Nacional,82; Nelson Gutiérrez,CB,River Plate,82; Venancio Ramos,LW,Peñarol,81; José Batista,CM,Peñarol,80; Álvez,GK,Peñarol,80; Diogo,RB,Peñarol,79
URU 90s: Francescoli,AM,River Plate,87; Rubén Sosa,ST,Inter,85; Paolo Montero,CB,Juventus,85; Recoba,AM,Inter,84; Fonseca,ST,Roma,83; Poyet,CM,Chelsea,82; Aguilera,ST,Genoa,82; Bengoechea,AM,Peñarol,82; José Herrera,DM,Cagliari,80; Otero,ST,Vicenza,80
URU 00s: Forlán,ST,Villarreal,86; Suárez,ST,Ajax,86; Lugano,CB,Fenerbahçe,84; Chevantón,ST,Monaco,81; Darío Rodríguez,LB,Schalke,81; Maxi Pereira,RB,Benfica,81; Abreu,ST,Botafogo,80; Pablo García,DM,Osasuna,80; Carini,GK,Standard Liège,80; Muslera,GK,Lazio,80; Cáceres,CB,Barcelona,79; Diego Pérez,DM,Monaco,79; Gargano,CM,Napoli,79; Zalayeta,ST,Juventus,79
URU 10s: Suárez,ST,Barcelona,92; Cavani,ST,PSG,88; Godín,CB,Atlético Madrid,88; Forlán,ST,Atlético Madrid,87; Muslera,GK,Galatasaray,84; Giménez,CB,Atlético Madrid,84; Coates,CB,Sporting CP,82; Torreira,DM,Arsenal,82; Vecino,CM,Inter,81; Bentancur,CM,Juventus,81; Arévalo Ríos,DM,Peñarol,80; Stuani,ST,Girona,80; Laxalt,LB,Genoa,79
URU 20s: Valverde,CM,Real Madrid,89; Suárez,ST,Atlético Madrid,85; Ronald Araújo,CB,Barcelona,85; Darwin Núñez,ST,Liverpool,83; De Arrascaeta,AM,Flamengo,83; Bentancur,CM,Tottenham,82; Ugarte,DM,Manchester United,82; Olivera,LB,Napoli,81; Rochet,GK,Internacional,80; Maxi Araújo,LW,Sporting CP,79; Sebastián Cáceres,CB,Club América,79; Pellistri,RW,Panathinaikos,78
URS 60s: Yashin,GK,Dynamo Moscow,93; Netto,CM,Spartak Moscow,82; Valentin Ivanov,ST,Torpedo Moscow,82
HUN 60s: Puskás,ST,Real Madrid,94; Kocsis,ST,Barcelona,88; Albert,ST,Ferencváros,88; Hidegkuti,AM,MTK Budapest,86; Bozsik,CM,Honvéd,86; Grosics,GK,Honvéd,83
TCH 60s: Masopust,CM,Dukla Prague,88
NIR 60s: Best,RW,Manchester United,93; Blanchflower,CM,Tottenham,84
SCO 60s: Law,ST,Manchester United,90; Jimmy Johnstone,RW,Celtic,85; Baxter,CM,Rangers,84; McNeill,CB,Celtic,84
WAL 60s: John Charles,ST,Juventus,89
ECU 60s: Spencer,ST,Peñarol,85
YUG 60s: Džajić,LW,Red Star Belgrade,86
BEL 60s: Van Himst,AM,Anderlecht,86
SWE 60s: Nordahl,ST,Milan,88; Liedholm,CM,Milan,87; Hamrin,RW,Fiorentina,85
AUT 60s: Happel,CB,Rapid Wien,84
URS 70s: Blokhin,LW,Dynamo Kyiv,88
SCO 70s: Dalglish,ST,Liverpool,89; Bremner,CM,Leeds United,86; McGrain,RB,Celtic,83; Joe Jordan,ST,Leeds United,81
DEN 70s: Simonsen,ST,Borussia Mönchengladbach,87
POL 70s: Lato,RW,Stal Mielec,86; Deyna,AM,Legia Warsaw,86; Tomaszewski,GK,ŁKS Łódź,84
TCH 70s: Viktor,GK,Dukla Prague,84; Panenka,AM,Bohemians Prague,84
SWE 70s: Edström,ST,PSV,82; Hellström,GK,Kaiserslautern,82
AUT 70s: Krankl,ST,Rapid Wien,86
NIR 70s: Jennings,GK,Tottenham,86
CHI 70s: Figueroa,CB,Internacional,88
PER 70s: Cubillas,AM,Alianza Lima,86; Chumpitaz,CB,Universitario,82
BEL 70s: Van Moer,CM,Standard Liège,82
MEX 80s: Hugo Sánchez,ST,Real Madrid,89
POL 80s: Boniek,ST,Juventus,86
WAL 80s: Rush,ST,Liverpool,88; Southall,GK,Everton,85; Mark Hughes,ST,Manchester United,84
SCO 80s: Souness,CM,Liverpool,86; McStay,CM,Celtic,82
DEN 80s: Michael Laudrup,AM,Juventus,88; Elkjær,ST,Verona,86; Lerby,CM,Ajax,83; Morten Olsen,CB,Anderlecht,82
URS 80s: Dasayev,GK,Spartak Moscow,88; Belanov,ST,Dynamo Kyiv,86; Zavarov,AM,Dynamo Kyiv,83
BEL 80s: Pfaff,GK,Bayern,86; Ceulemans,CM,Club Brugge,85; Scifo,AM,Anderlecht,84
ALG 80s: Madjer,ST,Porto,85
YUG 80s: Stojković,AM,Red Star Belgrade,86
CMR 80s: Milla,ST,Montpellier,84
LBR 90s: Weah,ST,Milan,91
BUL 90s: Stoichkov,LW,Barcelona,91
ROU 90s: Hagi,AM,Galatasaray,89
DEN 90s: Schmeichel,GK,Manchester United,91; Brian Laudrup,RW,Rangers,86
UKR 90s: Shevchenko,ST,Dynamo Kyiv,88
CRO 90s: Šuker,ST,Real Madrid,88; Boban,AM,Milan,86; Prosinečki,CM,Red Star Belgrade,84
YUG 90s: Savićević,AM,Milan,87; Mijatović,ST,Real Madrid,86; Mihajlović,CB,Lazio,84
FIN 90s: Litmanen,AM,Ajax,87
WAL 90s: Giggs,LW,Manchester United,87
IRL 90s: Roy Keane,CM,Manchester United,87; McGrath,CB,Aston Villa,84
COL 90s: Valderrama,CM,Montpellier,86; Asprilla,ST,Parma,84; Higuita,GK,Atlético Nacional,82
GHA 90s: Abedi Pelé,AM,Marseille,85
NGA 90s: Okocha,AM,PSG,85; Kanu,ST,Ajax,83; Finidi,RW,Ajax,82
CHI 90s: Zamorano,ST,Real Madrid,86; Salas,ST,Lazio,86
PAR 90s: Chilavert,GK,Vélez Sarsfield,86
MEX 90s: Jorge Campos,GK,UNAM Pumas,82
SWE 90s: Brolin,ST,Parma,84
UKR 00s: Shevchenko,ST,Milan,91
CZE 00s: Nedvěd,LW,Juventus,90; Čech,GK,Chelsea,89; Rosický,AM,Borussia Dortmund,84; Koller,ST,Borussia Dortmund,82
CIV 00s: Drogba,ST,Chelsea,89; Kolo Touré,CB,Arsenal,82
CMR 00s: Eto'o,ST,Barcelona,89
SWE 00s: Ibrahimović,ST,Inter,88; Larsson,ST,Celtic,87
GHA 00s: Essien,CM,Chelsea,86
SRB 00s: Vidić,CB,Manchester United,88
MEX 00s: Rafael Márquez,CB,Barcelona,85
JPN 00s: Nakata,AM,Roma,82
KOR 00s: Park Ji-sung,CM,Manchester United,82
AUS 00s: Viduka,ST,Leeds United,81; Tim Cahill,AM,Everton,80
IRL 00s: Duff,LW,Chelsea,83; Robbie Keane,ST,Tottenham,82
TUR 00s: Hakan Şükür,ST,Galatasaray,83; Rüştü,GK,Fenerbahçe,83
EGY 00s: Aboutrika,AM,Al Ahly,84
PAR 00s: Santa Cruz,ST,Bayern,80
CRO 10s: Modrić,CM,Real Madrid,91; Rakitić,CM,Barcelona,86
POL 10s: Lewandowski,ST,Bayern,91
BEL 10s: De Bruyne,AM,Manchester City,91; Hazard,LW,Chelsea,90; Courtois,GK,Real Madrid,89; Kompany,CB,Manchester City,87
SWE 10s: Ibrahimović,ST,PSG,89
EGY 10s: Salah,RW,Liverpool,89
WAL 10s: Bale,RW,Real Madrid,88
SVN 10s: Oblak,GK,Atlético Madrid,89
SEN 10s: Mané,LW,Liverpool,88; Koulibaly,CB,Napoli,86
KOR 10s: Son,LW,Tottenham,87
CIV 10s: Yaya Touré,CM,Manchester City,88
GAB 10s: Aubameyang,ST,Borussia Dortmund,86
ALG 10s: Mahrez,RW,Leicester City,85
DEN 10s: Eriksen,AM,Tottenham,85
AUT 10s: Alaba,LB,Bayern,86
SVK 10s: Hamšík,AM,Napoli,85
BIH 10s: Džeko,ST,Roma,84
COL 10s: James Rodríguez,AM,Real Madrid,86
CHI 10s: Alexis Sánchez,LW,Arsenal,86; Vidal,CM,Juventus,86
NOR 20s: Haaland,ST,Manchester City,92; Ødegaard,AM,Arsenal,88
BEL 20s: De Bruyne,AM,Manchester City,89; Courtois,GK,Real Madrid,89; Doku,LW,Manchester City,83
EGY 20s: Salah,RW,Liverpool,91
POL 20s: Lewandowski,ST,Barcelona,87
GEO 20s: Kvaratskhelia,LW,PSG,88
NGA 20s: Osimhen,ST,Napoli,86; Lookman,LW,Atalanta,83
MAR 20s: Hakimi,RB,PSG,88; Bounou,GK,Sevilla,85
CRO 20s: Modrić,CM,Real Madrid,87; Gvardiol,CB,Manchester City,86
KOR 20s: Kim Min-jae,CB,Napoli,85
JPN 20s: Kubo,RW,Real Sociedad,83; Mitoma,LW,Brighton,82
SWE 20s: Isak,ST,Newcastle,87; Gyökeres,ST,Sporting CP,86
SUI 20s: Xhaka,DM,Bayer Leverkusen,84; Akanji,CB,Manchester City,83
CAN 20s: Alphonso Davies,LB,Bayern,85
USA 20s: Pulisic,RW,Milan,84
COL 20s: Luis Díaz,LW,Liverpool,86
TUR 20s: Çalhanoğlu,DM,Inter,86; Arda Güler,AM,Real Madrid,82
ECU 20s: Caicedo,DM,Chelsea,86; Pacho,CB,PSG,83; Hincapié,CB,Bayer Leverkusen,82
`;
  return { eras, featured, nations, clubs, cards };
})();
if (typeof module !== 'undefined') module.exports = FootballData;
