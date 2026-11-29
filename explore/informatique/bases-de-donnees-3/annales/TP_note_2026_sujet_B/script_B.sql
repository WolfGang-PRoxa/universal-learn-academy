-- ============================================================
-- SCRIPT SUJET B
-- Dates des terrains et prelevements reparties sur 2024, 2025 et 2026.
-- Differences avec le script du sujet A :
--  * espece.critere_identification (singulier, comme dans le MR)
--  * matos.nom (comme dans le MR)
--  * prelevement : date NOT NULL DEFAULT current_date, heure NOT NULL (correction Q2a)
--  * Vanessa atalanta : nom_fr volontairement faux (Q8), suivi d'octobre 2026 (Q15)
--  * Elanus caeruleus supprime, Cistude d'Europe avec le bon nom scientifique
--  * donnees ajoutees pour lever les ex aequo (Q11, Q12) et creer un ex aequo voulu (Q14)
-- ============================================================
DROP TABLE IF EXISTS adresse CASCADE;
DROP TABLE IF EXISTS station CASCADE;
DROP TABLE IF EXISTS zone CASCADE;
DROP TABLE IF EXISTS scientifique CASCADE;
DROP TABLE IF EXISTS taxon CASCADE;
DROP TABLE IF EXISTS espece CASCADE;
DROP TABLE IF EXISTS terrain CASCADE;
DROP TABLE IF EXISTS prelevement CASCADE;
DROP TABLE IF EXISTS matos CASCADE;
DROP TABLE IF EXISTS consommation CASCADE;
DROP TABLE IF EXISTS observation CASCADE;
DROP SCHEMA IF EXISTS cheerzb CASCADE;

CREATE SCHEMA cheerzb;

SET search_path TO cheerzb;

CREATE TABLE adresse(
    id_adresse SERIAL PRIMARY KEY,
    numero INT,
    voie VARCHAR(100),
    ville VARCHAR(50),
    code_postal INT,
    pays VARCHAR(50)
);

CREATE TABLE station(
    id_station SERIAL PRIMARY KEY,
    nom_station VARCHAR(100),
    id_adresse BIGINT REFERENCES adresse
);

CREATE TABLE zone(
    id_zone SERIAL PRIMARY KEY,
    nom_zone VARCHAR(100),
    type_terrain VARCHAR(50), -- e.g., zone humide, prairie, foret jeune, etc.
    point_gps VARCHAR(20),
    id_station BIGINT REFERENCES station
);

CREATE TABLE scientifique(
    id_scientifique SERIAL PRIMARY KEY,
    nom VARCHAR(20),
    prenom VARCHAR(20),
    email VARCHAR(50),
    specialite VARCHAR(100) -- specialites en biologie animale, e.g., ornithologie, ecologie, ethologie...
);

CREATE TABLE taxon(
    id_taxon SERIAL PRIMARY KEY,
    nom_taxon VARCHAR(50), -- nom du taxon
    desc_taxon TEXT -- description du taxon 
);

CREATE TABLE espece(
    id_espece SERIAL PRIMARY KEY,
    nom_scientifique VARCHAR(50), -- nom scientifique espece
    nom_fr VARCHAR(50), -- nom espece en francais
    critere_identification TEXT, -- critères identification espèce
    id_taxon BIGINT REFERENCES taxon
);

CREATE TABLE terrain(
    id_terrain SERIAL PRIMARY KEY,
    date_terrain DATE NOT NULL DEFAULT current_date,
    heure INT NOT NULL CHECK (heure >= 0 AND heure <= 23), --tranche horaire entre 0 et 23
    id_zone BIGINT REFERENCES zone(id_zone),
    id_scientifique BIGINT REFERENCES scientifique(id_scientifique)
);

CREATE TABLE matos(
    ref SERIAL PRIMARY KEY,
    nom VARCHAR(50),
    marque VARCHAR(50),
    nb_dispo INT
);


CREATE TABLE observation(
    id_terrain BIGINT REFERENCES terrain(id_terrain),
    id_espece BIGINT REFERENCES espece(id_espece),
    nb_obs INT NOT NULL,
    commentaire TEXT,
    PRIMARY KEY (id_terrain, id_espece)
);
-- Insertion des adresses
INSERT INTO adresse (numero, voie, ville, code_postal, pays) VALUES
(12, 'Rue des Naturalistes', 'Nantes', 44000, 'France'),
(45, 'Avenue de la Biodiversité', 'Lyon', 69000, 'France'),
(8, 'Chemin des Marais', 'Angers', 49000, 'France'),
(23, 'Boulevard des Sciences', 'Rennes', 35000, 'France'),
(67, 'Route de la Forêt', 'Tours', 37000, 'France');

-- Insertion des stations
INSERT INTO station (nom_station, id_adresse) VALUES
('Station de Loire-Atlantique', 1),
('Station du Rhône', 2),
('Station du Maine-et-Loire', 3),
('Station d''Ille-et-Vilaine', 4),
('Station d''Indre-et-Loire', 5);

-- Insertion des zones (5 zones par station = 25 zones)
INSERT INTO zone (nom_zone, type_terrain, point_gps, id_station) VALUES
('Zone Humide Nord', 'zone humide', '47.2184,-1.5536', 1),
('Prairie Bocagère', 'prairie', '47.2284,-1.5636', 1),
('Forêt de Chênes', 'foret mature', '47.2384,-1.5736', 1),
('Étang des Libellules', 'plan eau', '47.2484,-1.5836', 1),
('Lande à Bruyères', 'lande', '47.2584,-1.5936', 1),
('Berges du Rhône', 'zone humide', '45.7640,4.8357', 2),
('Plateau Calcaire', 'prairie', '45.7740,4.8457', 2),
('Forêt de Pins', 'foret jeune', '45.7840,4.8557', 2),
('Mare Temporaire', 'plan eau', '45.7940,4.8657', 2),
('Pelouse Sèche', 'pelouse', '45.8040,4.8757', 2),
('Marais de la Loire', 'zone humide', '47.4784,-0.5632', 3),
('Bocage Angevin', 'prairie', '47.4884,-0.5732', 3),
('Bois de Feuillus', 'foret mature', '47.4984,-0.5832', 3),
('Étang de Pêche', 'plan eau', '47.5084,-0.5932', 3),
('Friche Herbacée', 'friche', '47.5184,-0.6032', 3),
('Tourbière Bretonne', 'zone humide', '48.1173,-1.6778', 4),
('Lande Armoricaine', 'lande', '48.1273,-1.6878', 4),
('Forêt de Brocéliande', 'foret mature', '48.1373,-1.6978', 4),
('Réservoir d''Eau', 'plan eau', '48.1473,-1.7078', 4),
('Prairie de Fauche', 'prairie', '48.1573,-1.7178', 4),
('Vallée de la Loire', 'zone humide', '47.3941,0.6848', 5),
('Vignoble en Friche', 'friche', '47.4041,0.6948', 5),
('Forêt de Chinon', 'foret mature', '47.4141,0.7048', 5),
('Lac de Barrage', 'plan eau', '47.4241,0.7148', 5),
('Grande Falaise Calcaire', 'falaise', '45.8140,4.8857', 2),
('Prairie Alluviale', 'prairie', '47.4341,0.7248', 5);


-- Insertion des scientifiques
INSERT INTO scientifique (nom, prenom, email, specialite) VALUES
('Dupont', 'Marie', 'marie.dupont@univ.fr', 'ornithologie'),
('Martin', 'Pierre', 'pierre.martin@univ.fr', 'entomologie'),
('Dubois', 'Sophie', 'sophie.dubois@univ.fr', 'herpetologie'),
('Leroy', 'Jean', 'jean.leroy@univ.fr', 'mammalogie'),
('Moreau', 'Anne', 'anne.moreau@univ.fr', 'ecologie'),
('Bernard', 'Luc', 'luc.bernard@univ.fr', 'ornithologie'),
('Petit', 'Claire', 'claire.petit@univ.fr', 'entomologie'),
('Robert', 'Thomas', 'thomas.robert@univ.fr', 'herpetologie'),
('Richard', 'Emma', 'emma.richard@univ.fr', 'mammalogie'),
('Durand', 'Marc', 'marc.durand@univ.fr', 'ecologie');

-- Insertion des taxons
INSERT INTO taxon (nom_taxon, desc_taxon) VALUES
('Aves', 'Classe des oiseaux, vertébrés à plumes, ovipares, homéothermes'),
('Mammalia', 'Classe des mammifères, vertébrés à poils, allaitant leurs petits'),
('Amphibia', 'Classe des amphibiens, vertébrés à peau nue, cycle de vie biphasique'),
('Insecta', 'Classe des insectes, arthropodes à six pattes, corps en trois parties'),
('Reptilia', 'Classe des reptiles, vertébrés à écailles, ectothermes'),
('Odonata', 'Ordre des libellules et demoiselles, insectes prédateurs aquatiques au stade larvaire');

-- Insertion des espèces (8 par taxon = 48 espèces)
INSERT INTO espece (nom_scientifique, nom_fr, critere_identification, id_taxon) VALUES
-- Oiseaux
('Parus major', 'Mésange charbonnière', 'Calotte noire, joues blanches, bande ventrale noire', 1),
('Erithacus rubecula', 'Rouge-gorge familier', 'Poitrine et front orange-rouge', 1),
('Turdus merula', 'Merle noir', 'Plumage noir, bec jaune-orange (mâle)', 1),
('Pica pica', 'Pie bavarde', 'Plumage noir et blanc, longue queue', 1),
('Ardea cinerea', 'Héron cendré', 'Grand échassier gris, long cou en S', 1),
('Anas platyrhynchos', 'Canard colvert', 'Tête verte (mâle), miroir bleu sur ailes', 1),
('Buteo buteo', 'Buse variable', 'Rapace trapu, queue arrondie, plumage variable', 1),
('Motacilla alba', 'Bergeronnette grise', 'Longue queue mobile, plumage gris et blanc', 1),
-- Mammifères
('Vulpes vulpes', 'Renard roux', 'Pelage roux, queue touffue à bout blanc', 2),
('Capreolus capreolus', 'Chevreuil européen', 'Petit cervidé, miroir caudal blanc', 2),
('Sciurus vulgaris', 'Écureuil roux', 'Queue touffue, pelage roux à gris', 2),
('Erinaceus europaeus', 'Hérisson d''Europe', 'Dos couvert de piquants', 2),
('Mustela nivalis', 'Belette d''Europe', 'Petit mustélidé, pelage brun dessus, blanc dessous', 2),
('Myotis myotis', 'Grand murin', 'Grande chauve-souris, oreilles longues', 2),
('Castor fiber', 'Castor d''Europe', 'Rongeur aquatique, queue plate écailleuse', 2),
('Sus scrofa', 'Sanglier', 'Suidé massif, pelage sombre, défenses', 2),
-- Amphibiens
('Bufo bufo', 'Crapaud commun', 'Peau verruqueuse, pupille horizontale', 3),
('Rana temporaria', 'Grenouille rousse', 'Tache sombre temporale, ventre marbré', 3),
('Salamandra salamandra', 'Salamandre tachetée', 'Peau noire à taches jaunes', 3),
('Alytes obstetricans', 'Alyte accoucheur', 'Petit crapaud, yeux dorés verticaux', 3),
('Triturus cristatus', 'Triton crêté', 'Grande crête dorsale dentelée (mâle)', 3),
('Hyla arborea', 'Rainette verte', 'Petite grenouille verte, ventouses digitales', 3),
('Lissotriton vulgaris', 'Triton ponctué', 'Crête ondulée en période nuptiale', 3),
('Pelophylax ridibundus', 'Grenouille rieuse', 'Grande grenouille verte, très aquatique', 3),
-- Insectes
('Apis mellifera', 'Abeille domestique', 'Corps velu, rayures abdominales', 4),
('Coccinella septempunctata', 'Coccinelle à 7 points', 'Élytres rouges à 7 points noirs', 4),
('Pieris brassicae', 'Piéride du chou', 'Papillon blanc à taches noires', 4),
('Lucanus cervus', 'Lucane cerf-volant', 'Grand coléoptère, mandibules en bois de cerf (mâle)', 4),
('Bombus terrestris', 'Bourdon terrestre', 'Gros bourdon, bande jaune et blanche', 4),
-- nom_fr volontairement faux : a corriger en 'Vulcain' (Q8 du sujet B)
('Vanessa atalanta', 'Belle-Dame', 'Papillon noir à bandes rouge-orange', 4),
('Formica rufa', 'Fourmi rousse des bois', 'Grande fourmi, thorax roux', 4),
('Cetonia aurata', 'Cétoine dorée', 'Coléoptère vert métallique', 4),
-- Reptiles
('Lacerta viridis', 'Lézard vert', 'Grand lézard vert brillant', 5),
('Natrix natrix', 'Couleuvre à collier', 'Collier jaune-blanc nucal', 5),
('Podarcis muralis', 'Lézard des murailles', 'Petit lézard agile, variable', 5),
('Anguis fragilis', 'Orvet fragile', 'Lézard sans pattes, aspect de serpent', 5),
('Vipera aspis', 'Vipère aspic', 'Serpent venimeux, tête triangulaire', 5),
('Coronella austriaca', 'Coronelle lisse', 'Petite couleuvre, écailles lisses', 5),
('Zamenis longissimus', 'Couleuvre d''Esculape', 'Grande couleuvre élancée', 5),
('Emys orbicularis', 'Cistude d''Europe', 'Tortue aquatique, carapace sombre', 5),
-- Odonates
('Calopteryx virgo', 'Caloptéryx vierge', 'Libellule bleue métallique (mâle)', 6),
('Aeshna cyanea', 'Aeschne bleue', 'Grande libellule à taches vertes et bleues', 6),
('Ischnura elegans', 'Agrion élégant', 'Petite demoiselle bleue et noire', 6),
('Sympetrum striolatum', 'Sympétrum strié', 'Libellule rouge-orangé', 6),
('Libellula depressa', 'Libellule déprimée', 'Abdomen large et aplati', 6),
('Coenagrion puella', 'Agrion jouvencelle', 'Damoiselle bleue commune', 6),
('Anax imperator', 'Anax empereur', 'Très grande libellule, thorax vert', 6),
('Platycnemis pennipes', 'Agrion à larges pattes', 'Pattes tibias élargis et blancs', 6);

-- Insertion du matériel
INSERT INTO matos (nom, marque, nb_dispo) VALUES
('Filet à papillons', 'BioCapture', 15),
('Jumelles 10x42', 'Zeiss', 12),
('Piege photographique', 'Bushnell', 8),
('Épuisette aquatique', 'AquaNet', 20),
('GPS de terrain', 'Garmin', 10),
('Loupe de terrain', 'OptiView', 25),
('Enregistreur audio', 'Wildlife', 6),
('Thermomètre pH-mètre', 'Hanna', 5),
('Filet troubleau', 'NatureKit', 18),
('Cage piege', 'LiveTrap', 10);

-- Insertion des terrains (observations de terrain)
-- 5 terrains par zone, répartis sur différentes dates et heures
INSERT INTO terrain (date_terrain, heure, id_zone, id_scientifique) VALUES
-- Zone 1 - Zone Humide Nord
('2024-03-15', 8, 1, 1), ('2024-04-20', 14, 1, 6), ('2025-05-10', 6, 1, 1),
('2025-06-05', 18, 1, 5), ('2026-07-12', 10, 1, 6),
-- Zone 2 - Prairie Bocagère
('2024-03-18', 9, 2, 2), ('2024-04-22', 15, 2, 7), ('2025-05-14', 7, 2, 2),
('2025-06-08', 16, 2, 5), ('2026-07-15', 11, 2, 7),
-- Zone 3 - Forêt de Chênes
('2024-03-20', 7, 3, 4), ('2024-04-25', 13, 3, 9), ('2025-05-18', 8, 3, 4),
('2025-06-12', 17, 3, 5), ('2026-07-18', 9, 3, 9),
-- Zone 4 - Étang des Libellules
('2024-03-22', 10, 4, 3), ('2024-04-28', 14, 4, 8), ('2025-05-20', 11, 4, 3),
('2025-06-15', 15, 4, 5), ('2026-07-20', 12, 4, 8),
-- Zone 5 - Lande à Bruyères
('2024-03-25', 8, 5, 2), ('2024-05-01', 16, 5, 7), ('2025-05-22', 9, 5, 2),
('2025-06-18', 14, 5, 10), ('2026-07-22', 10, 5, 7),
-- Zone 6 - Berges du Rhône
('2024-03-16', 7, 6, 1), ('2024-04-21', 13, 6, 6), ('2025-05-12', 8, 6, 1),
('2025-06-06', 17, 6, 5), ('2026-07-13', 11, 6, 6),
-- Zone 7 - Plateau Calcaire
('2024-03-19', 9, 7, 2), ('2024-04-23', 15, 7, 7), ('2025-05-15', 10, 7, 2),
('2025-06-09', 16, 7, 10), ('2026-07-16', 12, 7, 7),
-- Zone 8 - Forêt de Pins
('2024-03-21', 8, 8, 4), ('2024-04-26', 14, 8, 9), ('2025-05-19', 7, 8, 4),
('2025-06-13', 18, 8, 5), ('2026-07-19', 9, 8, 9),
-- Zone 9 - Mare Temporaire
('2024-03-23', 11, 9, 3), ('2024-04-29', 13, 9, 8), ('2025-05-21', 10, 9, 3),
('2025-06-16', 15, 9, 5), ('2026-07-21', 11, 9, 8),
-- Zone 10 - Pelouse Sèche
('2024-03-26', 9, 10, 2), ('2024-05-02', 14, 10, 7), ('2025-05-23', 8, 10, 2),
('2025-06-19', 16, 10, 10), ('2026-07-23', 10, 10, 7),
-- Zone 11 - Marais de la Loire
('2024-03-17', 8, 11, 1), ('2024-04-24', 12, 11, 6), ('2025-05-13', 7, 11, 1),
('2025-06-07', 17, 11, 5), ('2026-07-14', 9, 11, 6),
-- Zone 12 - Bocage Angevin
('2024-03-24', 10, 12, 4), ('2024-04-27', 15, 12, 9), ('2025-05-16', 8, 12, 4),
('2025-06-10', 16, 12, 10), ('2026-07-17', 11, 12, 9),
-- Zone 13 - Bois de Feuillus
('2024-03-27', 7, 13, 4), ('2024-04-30', 13, 13, 9), ('2025-05-24', 9, 13, 4),
('2025-06-20', 17, 13, 5), ('2026-07-24', 8, 13, 9),
-- Zone 14 - Étang de Pêche
('2024-03-28', 11, 14, 3), ('2024-05-03', 14, 14, 8), ('2025-05-25', 10, 14, 3),
('2025-06-21', 15, 14, 5), ('2026-07-25', 12, 14, 8),
-- Zone 15 - Friche Herbacée
('2024-03-29', 9, 15, 2), ('2024-05-04', 16, 15, 7), ('2025-05-26', 8, 15, 2),
('2025-06-22', 14, 15, 10), ('2026-07-26', 10, 15, 7),
-- Zone 16 - Tourbière Bretonne
('2024-03-30', 8, 16, 3), ('2024-05-05', 13, 16, 8), ('2025-05-27', 11, 16, 3),
('2025-06-23', 17, 16, 5), ('2026-07-27', 9, 16, 8),
-- Zone 17 - Lande Armoricaine
('2024-03-31', 9, 17, 2), ('2024-05-06', 15, 17, 7), ('2025-05-28', 10, 17, 2),
('2025-06-24', 16, 17, 10), ('2026-07-28', 11, 17, 7),
-- Zone 18 - Forêt de Brocéliande
('2024-04-01', 7, 18, 4), ('2024-05-07', 14, 18, 9), ('2025-05-29', 8, 18, 4),
('2025-06-25', 18, 18, 5), ('2026-07-29', 9, 18, 9),
-- Zone 19 - Réservoir d'Eau
('2024-04-02', 10, 19, 3), ('2024-05-08', 13, 19, 8), ('2025-05-30', 11, 19, 3),
('2025-06-26', 15, 19, 5), ('2026-07-30', 12, 19, 8),
-- Zone 20 - Prairie de Fauche
('2024-04-03', 9, 20, 1), ('2024-05-09', 14, 20, 6), ('2025-05-31', 8, 20, 1),
('2025-06-27', 16, 20, 10), ('2026-07-31', 10, 20, 6),
-- Zone 21 - Vallée de la Loire
('2024-04-04', 8, 21, 1), ('2024-05-10', 12, 21, 6), ('2025-06-01', 7, 21, 1),
('2025-06-28', 17, 21, 5), ('2026-08-01', 9, 21, 6),
-- Zone 22 - Vignoble en Friche
('2024-04-05', 10, 22, 2), ('2024-05-11', 15, 22, 7), ('2025-06-02', 9, 22, 2),
('2025-06-29', 14, 22, 10), ('2026-08-02', 11, 22, 7),
-- Zone 23 - Forêt de Chinon
('2024-04-06', 7, 23, 4), ('2024-05-12', 13, 23, 9), ('2025-06-03', 8, 23, 4),
('2025-06-30', 18, 23, 5), ('2026-08-03', 9, 23, 9),
-- Zone 24 - Lac de Barrage
('2024-04-07', 11, 24, 3), ('2024-05-13', 14, 24, 8), ('2025-06-04', 10, 24, 3),
('2025-07-01', 15, 24, 5), ('2026-08-04', 12, 24, 8),
-- Zone 25 - Grande Falaise Calcaire
('2024-04-08', 9, 25, 1), ('2024-05-14', 16, 25, 6), ('2025-06-05', 8, 25, 1),
('2025-07-02', 14, 25, 10), ('2026-08-05', 10, 25, 6),
-- suivi intensif du Vulcain, prairie calcaire (question exam Window function)
-- terrains 126 a 140, un par jour, par Pierre Martin (entomologie)
('2026-10-01', 8, 7, 2),
('2026-10-02', 8, 7, 2),
('2026-10-03', 8, 7, 2),
('2026-10-04', 8, 7, 2),
('2026-10-05', 8, 7, 2),
('2026-10-06', 8, 7, 2),
('2026-10-07', 8, 7, 2),
('2026-10-08', 8, 7, 2),
('2026-10-09', 8, 7, 2),
('2026-10-10', 8, 7, 2),
('2026-10-11', 8, 7, 2),
('2026-10-12', 8, 7, 2),
('2026-10-13', 8, 7, 2),
('2026-10-14', 8, 7, 2),
('2026-10-15', 8, 7, 2),
-- sorties supplementaires 2026 (sujet B)
-- 141 : deuxieme sortie le meme jour que le terrain 130 (Q15 : plusieurs sorties par date)
('2026-10-05', 15, 7, 7),
-- 142 a 147 : departagent les stations pour Q12 (Rhone 22, Maine-et-Loire 8, Ille-et-Vilaine 7, Loire-Atlantique 6, Indre-et-Loire 4)
('2026-05-12', 9, 11, 1),
('2026-06-03', 10, 12, 4),
('2026-08-18', 8, 13, 9),
('2026-05-20', 14, 16, 3),
('2026-09-09', 9, 18, 4),
('2026-05-27', 7, 2, 2);

-- Insertion des prélèvements (échantillonnages)
-- 3 prélèvements par zone
INSERT INTO prelevement (date_prelev, heure, id_zone, id_scientifique) VALUES
-- Zones 1-5
('2024-04-10', 9, 1, 3), ('2025-05-15', 10, 1, 8), ('2026-06-20', 11, 1, 3),
('2024-04-12', 10, 2, 2), ('2025-05-18', 11, 2, 7), ('2026-06-22', 12, 2, 2),
('2024-04-14', 8, 3, 4), ('2025-05-20', 9, 3, 9), ('2026-06-24', 10, 3, 4),
('2024-04-16', 11, 4, 3), ('2025-05-22', 12, 4, 8), ('2026-06-26', 13, 4, 3),
('2024-04-18', 10, 5, 2), ('2025-05-24', 11, 5, 7), ('2026-06-28', 12, 5, 2),
-- Zones 6-10
('2024-04-11', 9, 6, 3), ('2025-05-16', 10, 6, 8), ('2026-06-21', 11, 6, 3),
('2024-04-13', 10, 7, 2), ('2025-05-19', 11, 7, 7), ('2026-06-23', 12, 7, 2),
('2024-04-15', 8, 8, 4), ('2025-05-21', 9, 8, 9), ('2026-06-25', 10, 8, 4),
('2024-04-17', 11, 9, 3), ('2025-05-23', 12, 9, 8), ('2026-06-27', 13, 9, 3),
('2024-04-19', 10, 10, 2), ('2025-05-25', 11, 10, 7), ('2026-06-29', 12, 10, 2),
-- Zones 11-15
('2024-04-20', 9, 11, 3), ('2025-05-26', 10, 11, 8), ('2026-06-30', 11, 11, 3),
('2024-04-21', 8, 12, 4), ('2025-05-27', 9, 12, 9), ('2026-07-01', 10, 12, 4),
('2024-04-22', 9, 13, 4), ('2025-05-28', 10, 13, 9), ('2026-07-02', 11, 13, 4),
('2024-04-23', 11, 14, 3), ('2025-05-29', 12, 14, 8), ('2026-07-03', 13, 14, 3),
('2024-04-24', 10, 15, 2), ('2025-05-30', 11, 15, 7), ('2026-07-04', 12, 15, 2),
-- Zones 16-20
('2024-04-25', 9, 16, 3), ('2025-05-31', 10, 16, 8), ('2026-07-05', 11, 16, 3),
('2024-04-26', 10, 17, 2), ('2025-06-01', 11, 17, 7), ('2026-07-06', 12, 17, 2),
('2024-04-27', 8, 18, 4), ('2025-06-02', 9, 18, 9), ('2026-07-07', 10, 18, 4),
('2024-04-28', 11, 19, 3), ('2025-06-03', 12, 19, 8), ('2026-07-08', 13, 19, 3),
('2024-04-29', 10, 20, 1), ('2025-06-04', 11, 20, 6), ('2026-07-09', 12, 20, 1),
-- Zones 21-25
('2024-04-30', 9, 21, 3), ('2025-06-05', 10, 21, 8), ('2026-07-10', 11, 21, 3),
('2024-05-01', 10, 22, 2), ('2025-06-06', 11, 22, 7), ('2026-07-11', 12, 22, 2),
('2024-05-02', 8, 23, 4), ('2025-06-07', 9, 23, 9), ('2026-07-12', 10, 23, 4),
('2024-05-03', 11, 24, 3), ('2025-06-08', 12, 24, 8), ('2026-07-13', 13, 24, 3),
('2024-05-04', 10, 25, 1), ('2025-06-09', 11, 25, 6), ('2026-07-14', 12, 25, 1);

-- Insertion des consommations de matériel
-- Pour chaque prélèvement, utilisation de 2-4 équipements différents
INSERT INTO consommation (ref_matos, id_prelev, nb_matos) VALUES
-- Prélèvements 1-10
(4, 1, 2), (5, 1, 1), (8, 1, 1),
(1, 2, 3), (6, 2, 2), (9, 2, 2),
(4, 3, 1), (5, 3, 1), (8, 3, 1),
(1, 4, 2), (4, 4, 2), (6, 4, 3),
(4, 5, 2), (5, 5, 1), (9, 5, 1),
(1, 6, 3), (6, 6, 2), (8, 6, 1),
(2, 7, 2), (5, 7, 1), (7, 7, 1),
(1, 8, 2), (4, 8, 1), (6, 8, 2),
(4, 9, 2), (5, 9, 1), (8, 9, 1),
(1, 10, 3), (6, 10, 3), (9, 10, 2),
-- Prélèvements 11-20
(4, 11, 2), (5, 11, 1), (8, 11, 1),
(1, 12, 2), (6, 12, 2), (9, 12, 1),
(4, 13, 1), (5, 13, 1), (8, 13, 1),
(1, 14, 3), (4, 14, 2), (6, 14, 2),
(2, 15, 2), (5, 15, 1), (7, 15, 1),
(4, 16, 2), (5, 16, 1), (9, 16, 1),
(1, 17, 2), (6, 17, 3), (8, 17, 1),
(4, 18, 1), (5, 18, 1), (8, 18, 1),
(1, 19, 3), (4, 19, 2), (6, 19, 2),
(1, 20, 2), (6, 20, 2), (9, 20, 2),
-- Prélèvements 21-30
(4, 21, 2), (5, 21, 1), (8, 21, 1),
(1, 22, 3), (6, 22, 2), (9, 22, 1),
(2, 23, 2), (5, 23, 1), (7, 23, 1),
(4, 24, 1), (5, 24, 1), (8, 24, 1),
(1, 25, 2), (6, 25, 3), (9, 25, 2),
(4, 26, 2), (5, 26, 1), (8, 26, 1),
(1, 27, 3), (4, 27, 2), (6, 27, 2),
(4, 28, 1), (5, 28, 1), (8, 28, 1),
(1, 29, 2), (6, 29, 2), (9, 29, 1),
(1, 30, 3), (4, 30, 2), (6, 30, 3),
-- Prélèvements 31-40
(4, 31, 2), (5, 31, 1), (8, 31, 1),
(1, 32, 2), (6, 32, 2), (9, 32, 2),
(2, 33, 2), (5, 33, 1), (7, 33, 1),
(4, 34, 1), (5, 34, 1), (8, 34, 1),
(1, 35, 3), (4, 35, 2), (6, 35, 2),
(4, 36, 2), (5, 36, 1), (9, 36, 1),
(1, 37, 2), (6, 37, 3), (8, 37, 1),
(4, 38, 1), (5, 38, 1), (8, 38, 1),
(1, 39, 3), (4, 39, 2), (6, 39, 2),
(1, 40, 2), (6, 40, 2), (9, 40, 2),
-- Prélèvements 41-50
(4, 41, 2), (5, 41, 1), (8, 41, 1),
(1, 42, 3), (6, 42, 2), (9, 42, 1),
(2, 43, 2), (5, 43, 1), (7, 43, 1),
(4, 44, 1), (5, 44, 1), (8, 44, 1),
(1, 45, 2), (4, 45, 2), (6, 45, 3),
(4, 46, 2), (5, 46, 1), (8, 46, 1),
(1, 47, 3), (6, 47, 2), (9, 47, 2),
(4, 48, 1), (5, 48, 1), (8, 48, 1),
(1, 49, 2), (4, 49, 2), (6, 49, 2),
(1, 50, 3), (6, 50, 3), (9, 50, 2),
-- Prélèvements 51-60
(4, 51, 2), (5, 51, 1), (8, 51, 1),
(1, 52, 2), (6, 52, 2), (9, 52, 1),
(2, 53, 2), (5, 53, 1), (7, 53, 1),
(4, 54, 1), (5, 54, 1), (8, 54, 1),
(1, 55, 3), (4, 55, 2), (6, 55, 2),
(4, 56, 2), (5, 56, 1), (9, 56, 1),
(1, 57, 2), (6, 57, 3), (8, 57, 1),
(4, 58, 1), (5, 58, 1), (8, 58, 1),
(1, 59, 3), (4, 59, 2), (6, 59, 2),
(1, 60, 2), (6, 60, 2), (9, 60, 2),
-- Prélèvements 61-75
(4, 61, 2), (5, 61, 1), (8, 61, 1),
(1, 62, 3), (6, 62, 2), (9, 62, 1),
(2, 63, 2), (5, 63, 1), (7, 63, 1),
(4, 64, 1), (5, 64, 1), (8, 64, 1),
(1, 65, 2), (4, 65, 2), (6, 65, 3),
(4, 66, 2), (5, 66, 1), (8, 66, 1),
(1, 67, 3), (6, 67, 2), (9, 67, 2),
(4, 68, 1), (5, 68, 1), (8, 68, 1),
(1, 69, 2), (4, 69, 2), (6, 69, 2),
(1, 70, 3), (6, 70, 3), (9, 70, 2),
(4, 71, 2), (5, 71, 1), (8, 71, 1),
(1, 72, 2), (6, 72, 2), (9, 72, 1),
(2, 73, 2), (5, 73, 1), (7, 73, 1),
(4, 74, 1), (5, 74, 1), (8, 74, 1),
(1, 75, 2), (4, 75, 2), (6, 75, 3);

-- Insertion des observations
-- Pour chaque terrain, observation de 3-6 espèces différentes avec quantités variables
INSERT INTO observation (id_terrain, id_espece, nb_obs, commentaire) VALUES
-- Terrain 1 (Zone humide)
(1, 1, 3, 'Mésanges actives en recherche de nourriture'),
(1, 2, 2, 'Chant territorial entendu'),
(1, 5, 1, 'Héron en chasse dans la zone humide'),
(1, 6, 4, 'Groupe de canards sur l''étang'),
(1, 17, 1, 'Grenouille rousse en reproduction'),
-- Terrain 2
(2, 1, 2, 'Couple observé'),
(2, 3, 1, 'Mâle chanteur'),
(2, 4, 2, 'Pies en construction de nid'),
(2, 29, 12, 'Groupe d''abeilles butinant'),
-- Terrain 3
(3, 1, 4, 'Famille avec juvéniles'),
(3, 2, 3, 'Individus territoriaux'),
(3, 8, 1, 'Bergeronnette en déplacement'),
-- Terrain 4
(4, 41, 3, 'Caloptéryx en parade nuptiale'),
(4, 42, 2, 'Aeschne en chasse'),
(4, 43, 8, 'Nombreux agrions sur végétation'),
(4, 44, 4, 'Sympétrum en émergence'),
-- Terrain 5
(5, 25, 6, 'Nombreuses piérides observées'),
(5, 27, 4, 'Bourdon sur bruyères'),
(5, 28, 3, 'Vulcain en migration'),
-- Terrain 6
(6, 1, 3, 'Mésanges en nourrissage'),
(6, 2, 2, 'Rouge-gorge chanteur'),
(6, 11, 1, 'Écureuil en quête de nourriture'),
-- Terrain 7
(7, 7, 1, 'Buse en chasse'),
(7, 9, 1, 'Renard observé à distance'),
(7, 10, 2, 'Chevreuils au crépuscule'),
-- Terrain 8
(8, 29, 15, 'Forte activité des pollinisateurs'),
(8, 30, 8, 'Nombreuses coccinelles sur pins'),
(8, 31, 5, 'Vol de papillons blancs'),
-- Terrain 9
(9, 18, 4, 'Chant nuptial entendu'),
(9, 19, 3, 'Salamandres en déplacement nocturne'),
(9, 21, 2, 'Triton crêté en parade'),
-- Terrain 10
(10, 25, 10, 'Grande activité de papillons'),
(10, 27, 6, 'Bourdons très actifs'),
(10, 29, 20, 'Forte densité d''abeilles'),
-- Terrain 11
(11, 5, 2, 'Hérons en pêche'),
(11, 6, 6, 'Groupe familial de canards'),
(11, 24, 5, 'Grenouilles rieuses très vocales'),
-- Terrain 12
(12, 10, 3, 'Famille de chevreuils'),
(12, 11, 2, 'Écureuils en activité'),
(12, 12, 1, 'Hérisson nocturne'),
-- Terrain 13
(13, 3, 2, 'Merles territoriaux'),
(13, 4, 3, 'Pies en groupe'),
(13, 9, 1, 'Renard au crépuscule'),
-- Terrain 14
(14, 41, 5, 'Caloptéryx en forte densité'),
(14, 42, 3, 'Aeschne en patrouille'),
(14, 45, 4, 'Libellules déprimées nombreuses'),
-- Terrain 15
(15, 25, 8, 'Piérides sur crucifères'),
(15, 28, 4, 'Vulcains en passage'),
(15, 32, 3, 'Cétoines sur fleurs'),
-- Terrain 16
(16, 1, 5, 'Groupe familial de mésanges'),
(16, 2, 3, 'Rouge-gorges en territoire'),
(16, 8, 2, 'Bergeronnettes en chasse'),
-- Terrain 17
(17, 7, 2, 'Buses en chasse'),
(17, 9, 1, 'Renard observé'),
(17, 15, 1, 'Castor - traces fraîches'),
-- Terrain 18
(18, 29, 18, 'Très forte activité pollinisateurs'),
(18, 30, 10, 'Coccinelles abondantes'),
(18, 27, 7, 'Bourdons sur toutes fleurs'),
-- Terrain 19
(19, 17, 6, 'Grenouilles rousses en reproduction'),
(19, 18, 3, 'Crapauds en migration'),
(19, 22, 4, 'Rainettes en chant'),
-- Terrain 20
(20, 25, 12, 'Papillons très nombreux'),
(20, 28, 5, 'Vulcains en halte migratoire'),
(20, 31, 7, 'Forte densité de piérides'),
-- Terrain 21
(21, 5, 3, 'Hérons cendrés en pêche'),
(21, 6, 8, 'Colverts en groupe'),
(21, 40, 1, 'Cistude observée en thermorégulation'),
-- Terrain 22
(22, 10, 4, 'Chevreuils en groupe'),
(22, 11, 3, 'Écureuils très actifs'),
(22, 16, 1, 'Grand murin en chasse nocturne'),
-- Terrain 23
(23, 3, 3, 'Merles en nourrissage'),
(23, 4, 4, 'Pies bruyantes'),
(23, 9, 1, 'Renard au petit matin'),
-- Terrain 24
(24, 41, 6, 'Caloptéryx en forte activité'),
(24, 43, 10, 'Agrions en grand nombre'),
(24, 47, 4, 'Anax empereur en patrouille'),
-- Terrain 25
(25, 25, 9, 'Piérides du chou abondantes'),
(25, 29, 15, 'Butinage intense des abeilles'),
(25, 32, 5, 'Cétoines dorées sur fleurs'),
-- Terrains 26-50 (observations variées)
(26, 1, 2, 'Couple nicheur'),
(26, 2, 1, 'Individu isolé'),
(27, 29, 12, 'Pollinisation active'),
(27, 30, 6, 'Coccinelles sur rosiers'),
(28, 7, 1, 'Buse variable en vol'),
(28, 10, 2, 'Chevreuils au repos'),
(29, 17, 4, 'Grenouilles en ponte'),
(29, 19, 2, 'Salamandres nocturnes'),
(30, 25, 11, 'Papillons diurnes nombreux'),
(30, 28, 6, 'Vulcains en migration'),
(31, 5, 2, 'Hérons en pêche'),
(31, 6, 5, 'Canards en nourrissage'),
(32, 10, 3, 'Chevreuils en famille'),
(32, 12, 1, 'Hérisson observé de nuit'),
(33, 3, 2, 'Merles chanteurs'),
(33, 4, 3, 'Groupe de pies'),
(34, 41, 4, 'Libellules en reproduction'),
(34, 42, 2, 'Aeschne en vol'),
(35, 25, 7, 'Piérides sur fleurs'),
(35, 27, 5, 'Bourdons actifs'),
(36, 1, 3, 'Mésanges en groupe'),
(36, 2, 2, 'Rouge-gorges territoriaux'),
(37, 9, 1, 'Renard en chasse'),
(37, 10, 4, 'Famille de chevreuils'),
(38, 29, 16, 'Forte densité abeilles'),
(38, 30, 9, 'Coccinelles abondantes'),
(39, 17, 5, 'Grenouilles rousses nombreuses'),
(39, 18, 3, 'Crapauds communs'),
(40, 25, 10, 'Grande activité lépidoptères'),
(40, 28, 4, 'Vulcains observés'),
(41, 5, 1, 'Héron en chasse'),
(41, 6, 7, 'Groupe de canards'),
(42, 11, 2, 'Écureuils en activité'),
(42, 12, 1, 'Hérisson nocturne'),
(43, 3, 3, 'Merles en recherche nourriture'),
(43, 7, 1, 'Buse en chasse'),
(44, 41, 7, 'Nombreux caloptéryx'),
(44, 45, 5, 'Libellules déprimées'),
(45, 25, 13, 'Papillons très nombreux'),
(45, 29, 18, 'Activité intense pollinisateurs'),
(46, 1, 4, 'Groupe familial mésanges'),
(46, 8, 2, 'Bergeronnettes en chasse'),
(47, 10, 5, 'Chevreuils en grand groupe'),
(47, 15, 1, 'Castor - indices de présence'),
(48, 29, 14, 'Butinage actif'),
(48, 32, 6, 'Cétoines sur ombellifères'),
(49, 17, 6, 'Reproduction amphibiens'),
(49, 22, 3, 'Rainettes vertes en chant'),
(50, 25, 8, 'Piérides du chou'),
(50, 27, 6, 'Bourdons terrestres'),
-- Terrains 51-75 (observations complémentaires)
(51, 5, 2, 'Héron en pêche matinale'),
(51, 6, 9, 'Important groupe de canards'),
(52, 10, 3, 'Chevreuils observés'),
(52, 11, 2, 'Écureuils actifs'),
(53, 3, 2, 'Merles en territoire'),
(53, 4, 4, 'Pies en groupe familial'),
(54, 41, 5, 'Caloptéryx vierge nombreux'),
(54, 43, 12, 'Agrions élégants abondants'),
(55, 25, 9, 'Piérides en vol'),
(55, 28, 7, 'Vulcains en passage'),
(56, 1, 3, 'Mésanges en nourrissage'),
(56, 2, 2, 'Rouge-gorges chanteurs'),
(57, 7, 1, 'Buse variable planant'),
(57, 9, 1, 'Renard au crépuscule'),
(58, 29, 17, 'Forte activité abeilles'),
(58, 30, 11, 'Coccinelles très présentes'),
(59, 17, 7, 'Grenouilles en forte densité'),
(59, 19, 4, 'Salamandres en déplacement'),
(60, 25, 14, 'Lépidoptères très actifs'),
(60, 31, 8, 'Piérides abondantes'),
(61, 5, 3, 'Hérons en groupe'),
(61, 40, 1, 'Cistude en insolation'),
(62, 10, 4, 'Chevreuils en pâture'),
(62, 12, 1, 'Hérisson observé'),
(63, 3, 3, 'Merles noirs actifs'),
(63, 4, 5, 'Pies bavardes nombreuses'),
(64, 41, 8, 'Très nombreux caloptéryx'),
(64, 47, 3, 'Anax empereur territorial'),
(65, 25, 11, 'Papillons blancs abondants'),
(65, 29, 19, 'Pic d''activité pollinisateurs'),
(66, 1, 5, 'Groupe familial complet'),
(66, 2, 3, 'Rouge-gorges en territoire'),
(67, 9, 2, 'Deux renards observés'),
(67, 10, 6, 'Grande famille de chevreuils'),
(68, 29, 20, 'Densité record d''abeilles'),
(68, 32, 7, 'Cétoines en grand nombre'),
(69, 17, 8, 'Reproduction intense amphibiens'),
(69, 24, 6, 'Grenouilles rieuses vocales'),
(70, 25, 15, 'Maximum de papillons observés'),
(70, 28, 8, 'Vulcains en forte migration'),
(71, 1, 4, 'Mésanges en groupe'),
(71, 8, 3, 'Bergeronnettes actives'),
(72, 10, 5, 'Chevreuils en harde'),
(72, 11, 3, 'Écureuils très présents'),
(73, 3, 4, 'Merles en forte densité'),
(73, 7, 2, 'Deux buses en chasse'),
(74, 41, 9, 'Record de caloptéryx'),
(74, 43, 15, 'Agrions en très grand nombre'),
(75, 25, 12, 'Piérides très actives'),
(75, 27, 8, 'Bourdons en butinage intense'),
-- Observations supplémentaires pour diversifier
(76, 34, 2, 'Lézard des murailles au soleil'),
(76, 35, 1, 'Couleuvre à collier observée'),
(77, 26, 4, 'Lucanes cerf-volant en vol crépusculaire'),
(77, 33, 6, 'Fourmis rousses - dôme actif'),
(78, 13, 1, 'Belette en chasse'),
(78, 16, 1, 'Grand murin en sortie de gîte'),
(79, 20, 3, 'Alyte accoucheur - chant caractéristique'),
(79, 21, 2, 'Triton crêté en parade nuptiale'),
(80, 34, 3, 'Lézards en thermorégulation'),
(80, 36, 1, 'Orvet fragile sous abri'),
(81, 14, 1, 'Grand murin en chasse'),
(81, 15, 1, 'Castor - hutte récente'),
(82, 26, 3, 'Lucanes en vol nuptial'),
(82, 32, 8, 'Cétoines dorées sur fleurs'),
(83, 19, 5, 'Salamandres tachetées nombreuses'),
(83, 22, 4, 'Rainettes en chœur nocturne'),
(84, 33, 1, 'Colonie de fourmis rousses'),
(84, 34, 4, 'Lézards des murailles actifs'),
(85, 37, 1, 'Vipère aspic en insolation'),
(85, 38, 1, 'Coronelle lisse observée'),
(86, 46, 6, 'Agrions jouvencelle en émergence'),
(86, 48, 5, 'Agrions à larges pattes nombreux'),
(87, 23, 3, 'Triton ponctué en reproduction'),
(87, 24, 8, 'Grenouilles rieuses très actives'),
(88, 39, 1, 'Couleuvre d''Esculape adulte'),
(88, 40, 1, 'Cistude - femelle en ponte'),
(89, 26, 5, 'Grand nombre de lucanes'),
(89, 27, 9, 'Bourdons terrestres dominant'),
(90, 14, 2, 'Deux grands murins en chasse'),
(90, 16, 1, 'Sanglier - traces fraîches'),
(91, 33, 1, 'Dôme de fourmis actif'),
(91, 34, 5, 'Lézards en forte densité'),
(92, 19, 6, 'Salamandres en migration'),
(92, 20, 4, 'Alytes - mâles porteurs'),
(93, 45, 7, 'Libellules déprimées territoriales'),
(93, 46, 10, 'Agrions en grand nombre'),
(94, 35, 1, 'Couleuvre à collier en chasse'),
(94, 36, 2, 'Orvets sous pierres'),
(95, 26, 4, 'Lucanes - forte année'),
(95, 28, 6, 'Vulcains en halte'),
(96, 13, 1, 'Belette observée brièvement'),
(96, 14, 1, 'Mustélidé en chasse nocturne'),
(97, 21, 3, 'Tritons crêtés en parade'),
(97, 23, 4, 'Tritons ponctués nombreux'),
(98, 37, 1, 'Vipère aspic - attention'),
(98, 39, 1, 'Couleuvre d''Esculape immature'),
(99, 47, 5, 'Anax empereur dominant'),
(99, 48, 8, 'Agrions à larges pattes abondants'),
(100, 22, 5, 'Rainettes en forte densité'),
(100, 24, 10, 'Grenouilles rieuses très vocales'),
-- Observations finales pour terrains restants
(101, 1, 6, 'Grand groupe de mésanges'),
(101, 2, 4, 'Rouge-gorges en forte densité'),
(102, 25, 16, 'Record saisonnier de piérides'),
(102, 29, 22, 'Densité exceptionnelle abeilles'),
(103, 10, 7, 'Harde importante de chevreuils'),
(103, 15, 1, 'Castor adulte observé nageant'),
(104, 41, 10, 'Maximum de caloptéryx enregistré'),
(104, 47, 6, 'Anax empereur très actifs'),
(105, 17, 9, 'Pic de reproduction grenouilles'),
(105, 19, 5, 'Salamandres en grand nombre'),
(106, 5, 4, 'Hérons en pêche collective'),
(106, 6, 12, 'Très grand groupe de canards'),
(107, 25, 14, 'Forte activité lépidoptères'),
(107, 28, 9, 'Migration importante de vulcains'),
(108, 3, 5, 'Merles très actifs'),
(108, 4, 6, 'Pies en grand groupe'),
(109, 29, 21, 'Activité pollinisateurs intense'),
(109, 32, 9, 'Cétoines en très grand nombre'),
(110, 34, 6, 'Lézards en forte densité'),
(110, 35, 2, 'Deux couleuvres observées'),
(111, 9, 2, 'Couple de renards'),
(111, 10, 8, 'Grande harde chevreuils'),
(112, 26, 6, 'Lucanes en vol nuptial nombreux'),
(112, 33, 2, 'Plusieurs dômes de fourmis'),
(113, 19, 7, 'Salamandres en migration massive'),
(113, 22, 6, 'Rainettes - chant intense'),
(114, 41, 11, 'Record absolu caloptéryx'),
(114, 43, 18, 'Agrions en densité exceptionnelle'),
(115, 25, 17, 'Maximum annuel piérides'),
(115, 27, 10, 'Bourdons en très forte densité'),
(116, 1, 7, 'Très grand groupe mésanges'),
(116, 8, 4, 'Bergeronnettes nombreuses'),
(117, 14, 2, 'Deux grands murins chassant'),
(117, 16, 2, 'Groupe de sangliers'),
(118, 37, 1, 'Vipère en thermorégulation'),
(118, 40, 2, 'Deux cistudes observées'),
(119, 45, 9, 'Libellules déprimées abondantes'),
(119, 46, 12, 'Agrions en grand nombre'),
(120, 17, 10, 'Densité record grenouilles rousses'),
(120, 24, 12, 'Grenouilles rieuses exceptionnellement nombreuses'),
(121, 5, 3, 'Hérons en groupe de pêche'),
(121, 6, 10, 'Important groupe familial canards'),
(122, 10, 6, 'Chevreuils - belle observation'),
(122, 11, 4, 'Écureuils très présents'),
(123, 29, 23, 'Record saisonnier abeilles'),
(123, 30, 13, 'Coccinelles en très grand nombre'),
(124, 26, 7, 'Lucanes - année exceptionnelle'),
(124, 28, 10, 'Vulcains - pic migratoire'),
(125, 19, 8, 'Salamandres en grand groupe'),
(125, 21, 4, 'Tritons crêtés nombreux'),
-- ajouts sujet B : richesse specifique hors Aves (Q11 : top 3 sans ex aequo)
-- et ex aequo volontaire entre les zones 2 et 4 (total 89) pour Q14
-- id_espece : 12 Herisson, 26 Coccinelle, 29 Bourdon, 41 Calopteryx
(6, 12, 1, 'Hérisson d''Europe en lisière de prairie'),
(7, 26, 3, 'Coccinelles à 7 points sur graminées'),
(10, 41, 2, 'Caloptéryx vierge en bordure de fossé'),
(11, 29, 4, 'Bourdons terrestres sur fleurs de lisière'),
(13, 26, 2, 'Coccinelles sur ombellifères'),
(16, 41, 3, 'Caloptéryx vierge sur l''étang'),
-- ajout sujet B : 2eme observation de vipere aspic par la meme scientifique (DISTINCT de Q10)
(116, 37, 1, 'Vipère aspic en insolation sur la berge'),
-- suivi du Vulcain (Vanessa atalanta, id_espece 30), terrains 126 a 140
(126, 30, 10, 'Suivi migration : 7 en vol, 3 posés.'),
(127, 30, 14, 'Suivi migration : 10 en vol, 4 posés.'),
(128, 30, 5, 'Suivi migration : 5 en vol'),
(129, 30, 0, 'Bad dayyy :()'),
(130, 30, 2, 'Suivi migration : 2 en vol.'),
(131, 30, 11, 'Suivi migration : 10 en vol, 1 posé.'),
(132, 30, 15, 'Suivi migration : 14 en vol, 3 posés.'),
(133, 30, 8, 'Suivi migration : 8 en vol'),
(134, 30, 21, 'Suivi migration'),
(135, 30, 34, 'Suivi migration'),
(136, 30, 12, 'Suivi migration'),
(137, 30, 6, 'Suivi migration'),
(138, 30, 7, 'Suivi migration'),
(139, 30, 2, 'Suivi migration'),
(140, 30, 0, 'Suivi migration'),
-- terrain 141 : deuxieme sortie du 05/10/2026
(141, 30, 4, 'Suivi migration : seconde sortie de l''après-midi');
