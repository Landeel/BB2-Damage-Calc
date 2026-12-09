"""Abilities of the forms Pokemon change into in battle (Mega, Primal, Gigantamax...), by (species, form).

Their stat records in the ROM just repeat the base form's abilities; the hack keeps the real ones in its
code. These come from the Boundless Black 2 wiki (pokemonboundlessblack2.com), which matches the ROM for
every other Pokemon."""
FORM_ABILITIES = {
    (3, 1): "Thick Fat",  # Mega Venusaur
    (3, 2): "Canopy",  # Gigantamax Venusaur
    (6, 1): "Tough Claws",  # Mega Charizard X
    (6, 2): "Drought",  # Mega Charizard Y
    (6, 3): "Sheer Force",  # Gigantamax Charizard
    (9, 1): "Mega Launcher",  # Mega Blastoise
    (9, 2): "Drizzle",  # Gigantamax Blastoise
    (12, 1): "Effect Spore",  # Gigantamax Butterfree
    (15, 1): "Adaptability",  # Mega Beedrill
    (18, 1): "No Guard",  # Mega Pidgeot
    (25, 15): "Electric Surge",  # Gigantamax Pikachu
    (26, 2): "Electric Surge",  # Mega Raichu X
    (26, 3): "No Guard",  # Mega Raichu Y
    (36, 1): "Magic Bounce",  # Mega Clefable
    (52, 3): "Good as Gold",  # Gigantamax Meowth
    (65, 1): "Trace",  # Mega Alakazam
    (68, 1): "Super Luck",  # Gigantamax Machamp
    (71, 1): "Innards Out",  # Mega Victreebel
    (80, 2): "Shell Armor",  # Mega Slowbro
    (94, 1): "Shadow Tag",  # Mega Gengar
    (94, 2): "Bad Dreams",  # Gigantamax Gengar
    (99, 1): "Tough Claws",  # Gigantamax Kingler
    (115, 1): "Parental Bond",  # Mega Kangaskhan
    (121, 1): "Huge Power",  # Mega Starmie
    (127, 1): "Aerilate",  # Mega Pinsir
    (130, 1): "Mold Breaker",  # Mega Gyarados
    (131, 1): "Liquid Voice",  # Gigantamax Lapras
    (133, 1): "Fluffy",  # Gigantamax Eevee
    (142, 1): "Tough Claws",  # Mega Aerodactyl
    (143, 1): "Thick Fat",  # Gigantamax Snorlax
    (149, 1): "Multiscale",  # Mega Dragonite
    (150, 1): "Steadfast",  # Mega Mewtwo X
    (150, 2): "Insomnia",  # Mega Mewtwo Y
    (154, 1): "Mega Sol",  # Mega Meganium
    (160, 1): "Dragonize",  # Mega Feraligatr
    (181, 1): "Mold Breaker",  # Mega Ampharos
    (208, 1): "Sand Force",  # Mega Steelix
    (212, 1): "Technician",  # Mega Scizor
    (214, 1): "Skill Link",  # Mega Heracross
    (227, 1): "Stalwart",  # Mega Skarmory
    (229, 1): "Solar Power",  # Mega Houndoom
    (248, 1): "Sand Stream",  # Mega Tyranitar
    (254, 1): "Lightningrod",  # Mega Sceptile
    (257, 1): "Speed Boost",  # Mega Blaziken
    (260, 1): "Swift Swim",  # Mega Swampert
    (282, 1): "Pixilate",  # Mega Gardevoir
    (302, 1): "Magic Bounce",  # Mega Sableye
    (303, 1): "Huge Power",  # Mega Mawile
    (306, 1): "Filter",  # Mega Aggron
    (308, 1): "Pure Power",  # Mega Medicham
    (310, 1): "Intimidate",  # Mega Manectric
    (319, 1): "Strong Jaw",  # Mega Sharpedo
    (323, 1): "Sheer Force",  # Mega Camerupt
    (334, 1): "Pixilate",  # Mega Altaria
    (354, 1): "Prankster",  # Mega Banette
    (359, 1): "Magic Bounce",  # Mega Absol
    (359, 2): "Sharpness",  # Mega Absol Z
    (362, 1): "Refrigerate",  # Mega Glalie
    (373, 1): "Aerilate",  # Mega Salamence
    (376, 1): "Tough Claws",  # Mega Metagross
    (382, 1): "Primordial Sea",  # Primal Kyogre
    (383, 1): "Desolate Land",  # Primal Groudon
    (384, 1): "Delta Stream",  # Mega Rayquaza
    (398, 1): "Contrary",  # Mega Staraptor
    (428, 1): "Scrappy",  # Mega Lopunny
    (445, 1): "Sand Force",  # Mega Garchomp
    (445, 2): "Levitate",  # Mega Garchomp Z
    (448, 1): "Adaptability",  # Mega Lucario
    (448, 2): "Aura Guard",  # Mega Lucario Z
    (460, 1): "Snow Warning",  # Mega Abomasnow
    (475, 1): "Inner Focus",  # Mega Gallade
    (478, 1): "Snow Warning",  # Mega Froslass
    (485, 1): "Molten Core",  # Mega Heatran
    (491, 1): "Endless Nightmare",  # Mega Darkrai
    (500, 1): "Mold Breaker",  # Mega Emboar
    (530, 1): "Piercing Drill",  # Mega Excadrill
    (531, 1): "Healer",  # Mega Audino
    (545, 1): "Shell Armor",  # Mega Scolipede
    (560, 1): "Intimidate",  # Mega Scrafty
    (569, 1): "Toxic Chain",  # Gigantamax Garbodor
    (604, 1): "Eelevate",  # Mega Eelektross
    (609, 1): "Infiltrator",  # Mega Chandelure
    (623, 1): "Unseen Fist",  # Mega Golurk
    (712, 1): "Protean",  # Mega Greninja
    (717, 6): "Fairy Aura",  # Mega Floette
    (738, 1): "Regenerator",  # Mega Dragalge
    (742, 1): "Tough Claws",  # Mega Golisopod
    (744, 1): "Rock Head",  # Gigantamax Drednaw
    (757, 1): "Stamina",  # Gigantamax Corviknight
    (786, 1): "Boiler",  # Gigantamax Coalossal
    (795, 1): "Quicksand",  # Gigantamax Sandaconda
    (802, 1): "Fire Mane",  # Mega Pyroar
    (811, 1): "Bulletproof",  # Mega Chesnaught
    (814, 1): "Levitate",  # Mega Delphox
    (816, 1): "Contrary",  # Mega Malamar
    (828, 1): "Thick Fat",  # Gigantamax Copperajah
    (830, 2): "Stun Shock",  # Gigantamax Amped Toxtricity
    (842, 1): "Misty Surge",  # Gigantamax Hatterene
    (846, 1): "Strong Jaw",  # Gigantamax Centiskorch
    (852, 1): "Adaptability",  # Mega Glimmora
    (856, 1): "Fur Coat",  # Gigantamax Grimmsnarl
    (864, 1): "Defiant",  # Mega Falinks
    (868, 2): "Trace",  # Mega Meowstic (Male)
    (868, 3): "Trace",  # Mega Meowstic (Female)
    (889, 1): "Psychic Surge",  # Gigantamax Orbeetle
    (908, 1): "Iron Fist",  # Mega Crabominable
    (912, 1): "Reckless",  # Gigantamax Cinderace
    (914, 1): "Regenerator",  # Gigantamax Alcremie
    (921, 1): "Spicy Spray",  # Mega Scovillain
    (922, 1): "No Guard",  # Mega Hawlucha
    (932, 1): "Dragon's Maw",  # Gigantamax Duraludon
    (941, 3): "Storm Commander",  # Mega Curly Tatsugiri
    (941, 4): "Storm Commander",  # Mega Droopy Tatsugiri
    (941, 5): "Storm Commander",  # Mega Stretchy Tatsugiri
    (946, 1): "Berserk",  # Mega Drampa
    (948, 1): "Tough Claws",  # Mega Barbaracle
    (962, 2): "One Blow",  # Gigantamax Single Strike Urshifu
    (962, 3): "Rapid Flow",  # Gigantamax Rapid Strike Urshifu
    (967, 1): "Magic Bounce",  # Mega Diancie
    (987, 1): "Mold Breaker",  # Gigantamax Rillaboom
    (990, 1): "Deadeye",  # Gigantamax Inteleon
    (1005, 1): "Thermal Exchange",  # Mega Baxcalibur
    (1008, 5): "Nihil Core",  # Mega Zygarde
    (1013, 1): "Soul Engine",  # Mega Magearna
    (1032, 1): "Thunder Fist",  # Mega Zeraora
    (1046, 1): "Steelworker",  # Gigantamax Melmetal
    (1054, 3): "Neuroforce",  # Ultra Necrozma
    (1084, 2): "Teraform Zero",  # Stellar Form Terapagos
}
