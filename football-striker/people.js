/* Football Striker real people (D48): every first-team club's manager and three of its attacking
   players, by their real names. They show up in the league's scorers, the transfer shortlist, the
   manager's office (the manager you talk to, and the rivals you talk about) and on the pitch, where
   the other team's forwards wear their names.

   This is a snapshot, not a live feed: managers come from web searches in late December 2026
   (season pages and club news, which did not always agree), players from what was known around
   mid-2026, so summer 2026 transfers may be missing. Football changes fast: some of these people
   will have moved on. A few clubs below the top flight in real life (Girona, Wolfsburg, Nantes)
   stay in the game's leagues; Boavista, which left professional football, keeps its last squad.
   A `null` manager means the job was empty or unconfirmed when this was written: the game shows a
   caretaker instead.

   Each club: [manager, birth year, first season at the club, coaching style, players]. A player:
   [name, position, birth year, key], where `key` (optional) is the word people use for them when
   it is not the last word of the name. A birth year of 0 means not sure: the game then gives no
   age rather than a wrong one. Legends you train with (L.MENTORS, such as Haaland, Kane, Mbappé,
   Messi, Son) are left out of club squads, so a name always means one person. Your own team-mates
   stay the game's own made-up squad. In the game these people only play football: the manager's
   words in the office are the game's, not theirs. */
const StrikerPeople = (() => {
  const AS_OF = 'December 2026';
  const DATA = {
    // Premier League
    ENG0: ['Enzo Maresca', 1980, 2026, 'tactician', [['Omar Marmoush', 'ST', 1999], ['Antoine Semenyo', 'W', 2000], ['Phil Foden', 'CAM', 2000]]],
    ENG1: ['Andoni Iraola', 1982, 2026, 'motivator', [['Hugo Ekitiké', 'ST', 2002], ['Alexander Isak', 'ST', 1999], ['Florian Wirtz', 'CAM', 2003]]],
    ENG2: ['Mikel Arteta', 1982, 2019, 'tactician', [['Viktor Gyökeres', 'ST', 1998], ['Bukayo Saka', 'W', 2001], ['Eberechi Eze', 'CAM', 1998]]],
    ENG3: ['Xabi Alonso', 1981, 2026, 'tactician', [['João Pedro', 'ST', 2001, 'João Pedro'], ['Cole Palmer', 'CAM', 2002], ['Estêvão', 'W', 2007]]],
    ENG4: ['Michael Carrick', 1981, 2026, 'mentor', [['Benjamin Šeško', 'ST', 2003], ['Bryan Mbeumo', 'W', 1999], ['Matheus Cunha', 'CAM', 1999]]],
    ENG5: ['Roberto De Zerbi', 1979, 2026, 'tactician', [['Dominic Solanke', 'ST', 1997], ['Mohammed Kudus', 'W', 2000], ['Xavi Simons', 'CAM', 2003]]],
    ENG6: ['Matthias Jaissle', 1988, 2026, 'motivator', [['Nick Woltemade', 'ST', 2002], ['Anthony Gordon', 'W', 2001], ['Yoane Wissa', 'ST', 1996]]],
    ENG7: ['Unai Emery', 1971, 2022, 'tactician', [['Ollie Watkins', 'ST', 1995], ['Morgan Rogers', 'CAM', 2002], ['John McGinn', 'CM', 1994]]],
    ENG8: ['Scott Parker', 1980, 2026, 'oldschool', [['Jarrod Bowen', 'W', 1996], ['Crysencio Summerville', 'W', 2001], ['Mateus Fernandes', 'CM', 2004]]],
    ENG9: ['David Moyes', 1963, 2025, 'oldschool', [['Thierno Barry', 'ST', 2002], ['Iliman Ndiaye', 'W', 2000], ['Kiernan Dewsbury-Hall', 'CM', 1998]]],
    // LaLiga
    ESP0: ['José Mourinho', 1963, 2026, 'oldschool', [['Vinícius Júnior', 'W', 2000, 'Vinícius'], ['Jude Bellingham', 'CAM', 2003], ['Arda Güler', 'CAM', 2005]]],
    ESP1: ['Hansi Flick', 1965, 2024, 'motivator', [['Lamine Yamal', 'W', 2007, 'Yamal'], ['Raphinha', 'W', 1996], ['Ferran Torres', 'ST', 2000]]],
    ESP2: ['Diego Simeone', 1970, 2011, 'motivator', [['Julián Alvarez', 'ST', 2000], ['Alexander Sørloth', 'ST', 1995], ['Thiago Almada', 'CAM', 2001]]],
    ESP3: ['Edin Terzić', 1982, 2026, 'motivator', [['Gorka Guruzeta', 'ST', 1996], ['Nico Williams', 'W', 2002], ['Oihan Sancet', 'CAM', 2000]]],
    ESP4: ['Pellegrino Matarazzo', 1977, 2025, 'tactician', [['Mikel Oyarzabal', 'ST', 1997], ['Takefusa Kubo', 'W', 2001], ['Brais Méndez', 'CAM', 1997]]],
    ESP5: ['Iñigo Pérez', 1988, 2026, 'tactician', [['Georges Mikautadze', 'ST', 2000], ['Gerard Moreno', 'ST', 1992], ['Nicolas Pépé', 'W', 1995]]],
    ESP6: ['Manuel Pellegrini', 1953, 2020, 'mentor', [['Cucho Hernández', 'ST', 1999, 'Cucho'], ['Antony', 'W', 2000], ['Abde Ezzalzouli', 'W', 2001, 'Abde']]],
    ESP7: ['Luis García Plaza', 1972, 2025, 'oldschool', [['Akor Adams', 'ST', 2000], ['Isaac Romero', 'ST', 2000], ['Rubén Vargas', 'W', 1998]]],
    ESP8: ['Javier Aguirre', 1958, 2026, 'oldschool', [['Hugo Duro', 'ST', 1999], ['Diego López', 'W', 2002], ['Arnaut Danjuma', 'W', 1997]]],
    ESP9: ['Quique Álvarez', 0, 2026, 'mentor', [['Vladyslav Vanat', 'ST', 2002], ['Cristhian Stuani', 'ST', 1986], ['Viktor Tsygankov', 'W', 1997]]],
    // Serie A
    ITA0: ['Cristian Chivu', 1980, 2025, 'mentor', [['Lautaro Martínez', 'ST', 1997, 'Lautaro'], ['Marcus Thuram', 'ST', 1997], ['Francesco Pio Esposito', 'ST', 2005, 'Esposito']]],
    ITA1: ['Luciano Spalletti', 1959, 2025, 'tactician', [['Jonathan David', 'ST', 2000, 'Jonathan David'], ['Kenan Yıldız', 'W', 2005], ['Loïs Openda', 'ST', 2000]]],
    ITA2: ['Rúben Amorim', 1985, 2026, 'tactician', [['Rafael Leão', 'W', 1999], ['Christopher Nkunku', 'CAM', 1997], ['Santiago Giménez', 'ST', 2001]]],
    ITA3: ['Massimiliano Allegri', 1967, 2026, 'oldschool', [['Rasmus Højlund', 'ST', 2003], ['Scott McTominay', 'CM', 1996], ['Romelu Lukaku', 'ST', 1993]]],
    ITA4: ['Maurizio Sarri', 1959, 2026, 'tactician', [['Nikola Krstović', 'ST', 2000], ['Charles De Ketelaere', 'CAM', 2001], ['Ademola Lookman', 'W', 1997]]],
    ITA5: ['Gian Piero Gasperini', 1958, 2025, 'oldschool', [['Artem Dovbyk', 'ST', 1997], ['Matías Soulé', 'W', 2003], ['Paulo Dybala', 'CAM', 1993]]],
    ITA6: ['Gennaro Gattuso', 1978, 2026, 'motivator', [['Mattia Zaccagni', 'W', 1995], ['Gustav Isaksen', 'W', 2001], ['Tijjani Noslin', 'ST', 1999]]],
    ITA7: ['Fabio Grosso', 1977, 2026, 'motivator', [['Moise Kean', 'ST', 2000], ['Albert Gudmundsson', 'CAM', 1997], ['Roberto Piccoli', 'ST', 2001]]],
    ITA8: ['Domenico Tedesco', 1985, 2026, 'tactician', [['Riccardo Orsolini', 'W', 1997], ['Santiago Castro', 'ST', 2004], ['Thijs Dallinga', 'ST', 2000]]],
    ITA9: ['Ignazio Abate', 1986, 2026, 'mentor', [['Che Adams', 'ST', 1996], ['Giovanni Simeone', 'ST', 1995], ['Nikola Vlašić', 'CAM', 1997]]],
    // Bundesliga
    GER0: ['Vincent Kompany', 1986, 2024, 'mentor', [['Michael Olise', 'W', 2001], ['Luis Díaz', 'W', 1997], ['Jamal Musiala', 'CAM', 2003]]],
    GER1: ['Carles Martínez', 0, 2026, 'tactician', [['Patrik Schick', 'ST', 1996], ['Christian Kofane', 'ST', 2006], ['Malik Tillman', 'CAM', 2002]]],
    GER2: ['Niko Kovač', 1971, 2025, 'oldschool', [['Serhou Guirassy', 'ST', 1996], ['Karim Adeyemi', 'W', 2002], ['Maximilian Beier', 'ST', 2002]]],
    GER3: ['Martín Demichelis', 1980, 2026, 'motivator', [['Yan Diomande', 'W', 2006], ['Christoph Baumgartner', 'CAM', 1999], ['Rômulo', 'ST', 2001]]],
    GER4: ['Adi Hütter', 1970, 2026, 'motivator', [['Jonathan Burkardt', 'ST', 2000], ['Can Uzun', 'CAM', 2005], ['Ritsu Dōan', 'W', 1998]]],
    GER5: ['Sebastian Hoeneß', 1982, 2023, 'tactician', [['Deniz Undav', 'ST', 1996], ['Ermedin Demirović', 'ST', 1998], ['Jamie Leweling', 'W', 2001]]],
    GER6: ['Julian Schuster', 1985, 2024, 'mentor', [['Vincenzo Grifo', 'W', 1993], ['Igor Matanović', 'ST', 2003], ['Lucas Höler', 'ST', 1994]]],
    GER7: ['Tobias Strobl', 0, 2026, 'mentor', [['Mohamed Amoura', 'ST', 2000], ['Patrick Wimmer', 'W', 2001], ['Jonas Wind', 'ST', 1999]]],
    GER8: ['Eugen Polanski', 1986, 2025, 'mentor', [['Haris Tabaković', 'ST', 1994], ['Tim Kleindienst', 'ST', 1995], ['Franck Honorat', 'W', 1996]]],
    GER9: ['Daniel Thioune', 1974, 2026, 'motivator', [['Romano Schmid', 'CAM', 2000], ['Justin Njinmah', 'W', 2000], ['Marco Grüll', 'W', 1998]]],
    // Ligue 1
    FRA0: ['Luis Enrique', 1970, 2023, 'tactician', [['Ousmane Dembélé', 'W', 1997], ['Khvicha Kvaratskhelia', 'W', 2001], ['Désiré Doué', 'W', 2005]]],
    FRA1: ['Bruno Génésio', 1966, 2026, 'mentor', [['Mason Greenwood', 'W', 2001], ['Pierre-Emerick Aubameyang', 'ST', 1989], ['Igor Paixão', 'W', 2000]]],
    FRA2: ['Filipe Luís', 1985, 2026, 'tactician', [['Folarin Balogun', 'ST', 2001], ['Ansu Fati', 'W', 2002], ['Maghnes Akliouche', 'CAM', 2002]]],
    FRA3: ['Davide Ancelotti', 1989, 2026, 'tactician', [['Hamza Igamane', 'ST', 2002], ['Hákon Arnar Haraldsson', 'CAM', 2003], ['Matías Fernández-Pardo', 'W', 2005]]],
    FRA4: ['Carlos Vicens', 0, 2026, 'tactician', [['Pavel Šulc', 'CAM', 2000], ['Malick Fofana', 'W', 2005], ['Corentin Tolisso', 'CM', 1994]]],
    FRA5: ['Olivier Pantaloni', 1966, 2026, 'oldschool', [['Terem Moffi', 'ST', 1999], ['Sofiane Diop', 'CAM', 2000], ['Mohamed-Ali Cho', 'W', 2004]]],
    FRA6: ['Didier Digard', 1986, 2026, 'motivator', [['Florian Thauvin', 'W', 1993], ['Odsonne Édouard', 'ST', 1998], ['Wesley Saïd', 'W', 1995]]],
    FRA7: ['Walid Regragui', 1975, 2026, 'motivator', [['Esteban Lepaul', 'ST', 2000], ['Breel Embolo', 'ST', 1997], ['Ludovic Blas', 'CAM', 1997]]],
    FRA8: ['Ahmed Kantari', 1985, 2025, 'oldschool', [['Matthis Abline', 'ST', 2003], ['Mostafa Mohamed', 'ST', 1997], ['Ignatius Ganago', 'ST', 1999]]],
    FRA9: ['Vítor Matos', 0, 2026, 'tactician', [['Joaquín Panichelli', 'ST', 2002], ['Julio Enciso', 'CAM', 2004], ['Diego Moreira', 'W', 2004]]],
    // Primeira Liga
    POR0: ['Marco Silva', 1977, 2026, 'tactician', [['Vangelis Pavlidis', 'ST', 1998], ['Andreas Schjelderup', 'W', 2004], ['Franjo Ivanović', 'ST', 2003]]],
    POR1: ['Francesco Farioli', 1989, 2025, 'tactician', [['Samu Aghehowa', 'ST', 2004, 'Samu'], ['William Gomes', 'W', 2006], ['Borja Sainz', 'W', 2001]]],
    POR2: ['Rui Borges', 1981, 2024, 'mentor', [['Luis Suárez', 'ST', 1997], ['Francisco Trincão', 'W', 1999], ['Pedro Gonçalves', 'CAM', 1998]]],
    POR3: ['Franclim Carvalho', 0, 2026, 'mentor', [['Ricardo Horta', 'W', 1994], ['Rodrigo Zalazar', 'CAM', 1999], ['Pau Víctor', 'ST', 2001]]],
    POR4: ['Tiago Margarido', 0, 2026, 'motivator', [['Nélson Oliveira', 'ST', 1991], ['Telmo Arcanjo', 'CAM', 2001], ['Gustavo Silva', 'W', 0]]],
    POR5: [null, 0, 0, 'oldschool', [['Robert Bozeník', 'ST', 1999], ['Salvador Agra', 'W', 1991], ['Ibrahima Camará', 'CM', 1999]]],
    POR6: ['Ricardo Silva', 0, 2026, 'mentor', [['Gustavo Sá', 'CAM', 2004, 'Gustavo Sá'], ['Gil Dias', 'W', 1996], ['Sorriso', 'W', 0]]],
    POR7: ['Vasco Seabra', 1983, 2026, 'motivator', [['Clayton', 'ST', 0], ['André Luiz', 'W', 0], ['Jalen Blesa', 'W', 0]]],
    POR8: ['Luís Pinto', 1989, 2026, 'tactician', [['Félix Correia', 'W', 2001], ['Pablo Felipe', 'ST', 0], ['Agustín Moreira', 'CAM', 0]]],
    POR9: ['João Gião', 0, 2026, 'mentor', [['Yanis Begraoui', 'ST', 2001], ['Rafik Guitane', 'CAM', 1999], ['Alejandro Marqués', 'ST', 2000]]],
    // Eredivisie
    NED0: ['Peter Bosz', 1963, 2024, 'tactician', [['Ricardo Pepi', 'ST', 2003], ['Guus Til', 'CAM', 1997], ['Ismael Saibari', 'CAM', 2001]]],
    NED1: ['Míchel', 1975, 2026, 'tactician', [['Kasper Dolberg', 'ST', 1997], ['Mika Godts', 'W', 2005], ['Wout Weghorst', 'ST', 1992]]],
    NED2: ['Pascal Jansen', 1973, 2026, 'mentor', [['Ayase Ueda', 'ST', 1998], ['Anis Hadj Moussa', 'W', 2002], ['Sem Steijn', 'CAM', 2001]]],
    NED3: ['Leeroy Echteld', 0, 2026, 'mentor', [['Troy Parrott', 'ST', 2002], ['Sven Mijnans', 'CAM', 2000], ['Ibrahim Sadiq', 'W', 2000]]],
    NED4: ['John van den Brom', 1966, 2025, 'motivator', [['Michel Vlap', 'CAM', 1997], ['Daan Rots', 'W', 2001], ['Sam Lammers', 'ST', 1997]]],
    NED5: ['Mark Otten', 0, 2026, 'mentor', [['Sébastien Haller', 'ST', 1994], ['Yoann Cathline', 'W', 2002], ['Miguel Rodríguez', 'W', 0]]],
    NED6: ['Robin Veldman', 0, 2025, 'mentor', [['Jacob Trenskow', 'W', 2000], ['Dylan Vente', 'ST', 1999], ['Levi Smans', 'CAM', 0]]],
    NED7: ['Dick Schreuder', 1971, 2025, 'motivator', [['Koki Ogawa', 'ST', 1997], ['Tjaronn Chery', 'CAM', 1988], ['Sami Ouaissa', 'W', 2004]]],
    NED8: ['Rogier Meijer', 1981, 2026, 'mentor', [['Tobias Lauritsen', 'ST', 1997], ['Mitchell van Bergen', 'W', 1999], ['Joshua Kitolano', 'CM', 2001]]],
    NED9: ['Joseph Oosting', 1972, 2026, 'oldschool', [['Victor Edvardsen', 'ST', 1996], ['Jakob Breum', 'CAM', 2003], ['Milan Smit', 'ST', 0]]],
    // Brasileirão
    BRA0: ['Leonardo Jardim', 1974, 2026, 'tactician', [['Pedro', 'ST', 1997], ['Giorgian de Arrascaeta', 'CAM', 1994, 'Arrascaeta'], ['Bruno Henrique', 'W', 1990]]],
    BRA1: ['Abel Ferreira', 1978, 2020, 'motivator', [['Vitor Roque', 'ST', 2005], ['Flaco López', 'ST', 2001, 'Flaco'], ['Facundo Torres', 'W', 2000]]],
    BRA2: ['Tite', 1961, 2026, 'mentor', [['Arthur Cabral', 'ST', 1998], ['Matheus Martins', 'W', 2003], ['Joaquín Correa', 'ST', 1994]]],
    BRA3: ['Dorival Júnior', 1962, 2026, 'mentor', [['Jonathan Calleri', 'ST', 1993], ['Lucas Moura', 'CAM', 1992], ['Luciano', 'ST', 1993]]],
    BRA4: ['Marcão', 1973, 2026, 'motivator', [['Germán Cano', 'ST', 1988], ['Kevin Serna', 'W', 1997], ['Everaldo', 'ST', 1991]]],
    BRA5: ['Eduardo Domínguez', 1978, 2026, 'oldschool', [['Hulk', 'ST', 1986], ['Rony', 'W', 1995], ['Gustavo Scarpa', 'CAM', 1994]]],
    BRA6: ['Clarence Seedorf', 1976, 2026, 'motivator', [['Yuri Alberto', 'ST', 2001], ['Memphis Depay', 'ST', 1994], ['Rodrigo Garro', 'CAM', 1998]]],
    BRA7: ['Jair Ventura', 1979, 2026, 'mentor', [['Rafael Borré', 'ST', 1995], ['Alan Patrick', 'CAM', 1991], ['Vitinho', 'W', 0]]],
    BRA8: ['Renato Gaúcho', 1962, 2026, 'motivator', [['Carlos Vinícius', 'ST', 1995, 'Carlos Vinícius'], ['Martin Braithwaite', 'ST', 1991], ['Cristian Olivera', 'W', 2002]]],
    BRA9: ['Cuca', 1963, 2026, 'oldschool', [['Neymar', 'W', 1992], ['Guilherme', 'W', 1995], ['Álvaro Barreal', 'W', 2000]]],
    // MLS
    USA0: ['Kily González', 1974, 2026, 'motivator', [['Tadeo Allende', 'W', 1999], ['Germán Berterame', 'ST', 1998], ['Rodrigo De Paul', 'CM', 1994]]],
    USA1: ['Xavi Tamarit', 0, 2026, 'tactician', [['Denis Bouanga', 'W', 1994], ['Timothy Tillman', 'CAM', 1999], ['Mark Delgado', 'CM', 1995]]],
    USA2: ['Greg Vanney', 1974, 2021, 'tactician', [['Gabriel Pec', 'W', 2001], ['Joseph Paintsil', 'W', 1997], ['Marco Reus', 'CAM', 1989]]],
    USA3: ['Laurent Courtois', 1978, 2026, 'mentor', [['Wessam Abou Ali', 'ST', 1999, 'Abou Ali'], ['Diego Rossi', 'W', 1998], ['Dylan Chambost', 'CAM', 1997]]],
    USA4: ['Brian Schmetzer', 1962, 2016, 'mentor', [['Jordan Morris', 'ST', 1994], ['Albert Rusnák', 'CAM', 1994], ['Pedro de la Vega', 'W', 2001, 'de la Vega']]],
    USA5: ['Pat Noonan', 1980, 2022, 'tactician', [['Kévin Denkey', 'ST', 2000], ['Evander', 'CAM', 1998], ['Luca Orellano', 'W', 2000]]],
    USA6: [null, 0, 0, 'tactician', [['Alonso Martínez', 'ST', 1998], ['Hannes Wolf', 'W', 1999], ['Maxi Moralez', 'CAM', 1987]]],
    USA7: ['Gerardo Martino', 1962, 2026, 'tactician', [['Emmanuel Latte Lath', 'ST', 1998, 'Latte Lath'], ['Miguel Almirón', 'W', 1994], ['Aleksei Miranchuk', 'CAM', 1995]]],
    USA8: ['Martín Perelman', 0, 2026, 'mentor', [['Martín Ojeda', 'CAM', 1998], ['Marco Pašalić', 'W', 2000], ['Duncan McGuire', 'ST', 2001]]],
    USA9: ['Michael Bradley', 1987, 2026, 'motivator', [['Emil Forsberg', 'CAM', 1991], ['Lewis Morgan', 'W', 1996], ['Eric Maxim Choupo-Moting', 'ST', 1989, 'Choupo-Moting']]],
    // J1 League
    JPN0: ['Michael Skibbe', 1965, 2026, 'tactician', [['Yoshinori Muto', 'ST', 1992], ['Taisei Miyashiro', 'ST', 2000], ['Daiju Sasaki', 'W', 1999]]],
    JPN1: ['Steve Corica', 1973, 2026, 'motivator', [['Yan Matheus', 'W', 1998], ['Elber', 'W', 1992], ['Kota Watanabe', 'CM', 1998]]],
    JPN2: ['Shigetoshi Hasebe', 1971, 2025, 'oldschool', [['Erison', 'ST', 1995], ['Yasuto Wakizaka', 'CAM', 1995], ['Tatsuya Ito', 'W', 1997]]],
    JPN3: ['Bartosch Gaul', 1987, 2026, 'motivator', [['Ryo Germain', 'ST', 1995], ['Mutsuki Kato', 'CAM', 1997], ['Tolgay Arslan', 'CM', 1990]]],
    JPN4: ['Toru Oniki', 1974, 2025, 'oldschool', [['Léo Ceará', 'ST', 1995, 'Ceará'], ['Yuma Suzuki', 'ST', 1996], ['Gaku Shibasaki', 'CM', 1992]]],
    JPN5: ['Cho Kwi-jae', 0, 2026, 'mentor', [['Yusuke Matsuo', 'W', 1997], ['Matheus Sávio', 'CAM', 1997], ['Takahiro Sekine', 'W', 1995]]],
    JPN6: ['Tomokazu Myojin', 1978, 2026, 'mentor', [['Issam Jebali', 'ST', 1991], ['Takashi Usami', 'W', 1992], ['Welton', 'W', 0]]],
    JPN7: [null, 0, 0, 'mentor', [['Rafael Ratão', 'W', 1995], ['Lucas Fernandes', 'CAM', 1994], ['Shinji Kagawa', 'CAM', 1989]]],
    JPN8: ['Rikizo Matsuhashi', 1968, 2024, 'tactician', [['Marcelo Ryan', 'ST', 2002], ['Teruhito Nakagawa', 'W', 1992], ['Keita Endo', 'W', 1997]]],
    JPN9: ['Mihailo Petrović', 1957, 2025, 'tactician', [['Kasper Junker', 'ST', 1994], ['Sho Inagaki', 'CM', 1991], ['Kensuke Nagai', 'ST', 1989]]]
  };
  // Words that end a name without being the name people use ("Vinícius Júnior" is "Vinícius").
  const TAIL = new Set(['jr', 'jr.', 'júnior', 'junior', 'filho', 'neto']);
  function keyOf(name, key) {
    if (key) return key;
    const parts = name.split(' ');
    while (parts.length > 1 && TAIL.has(parts[parts.length - 1].toLowerCase())) parts.pop();
    return parts[parts.length - 1];
  }
  const CLUB = {};
  for (const [id, [boss, born, since, style, list]] of Object.entries(DATA)) {
    CLUB[id] = {
      manager: boss ? { name: boss, born, since, style } : null,
      players: list.map(([name, pos, year, key]) => ({ name, pos, born: year, key: keyOf(name, key) }))
    };
  }
  const club = id => CLUB[id] || null;
  const players = id => CLUB[id]?.players || [];
  // Everyone by name, for the age and position of a player the manager talks about.
  const BY_NAME = {};
  for (const [id, c] of Object.entries(CLUB)) for (const p of c.players) BY_NAME[p.name] = { ...p, club: id };
  const player = name => BY_NAME[name] || null;
  return { AS_OF, CLUB, club, players, player, keyOf };
})();
if (typeof module !== 'undefined') module.exports = StrikerPeople;
