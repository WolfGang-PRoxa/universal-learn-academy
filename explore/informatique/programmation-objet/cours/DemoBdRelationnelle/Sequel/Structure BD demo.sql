/*
 Navicat SQLite Data Transfer

 Source Server         : monAutreBase
 Source Server Version : 3007006
 Source Database       : main

 Target Server Version : 3007006
 File Encoding         : utf-8

 Date: 11/26/2012 09:45:13 AM
*/

PRAGMA foreign_keys = false;

-- ----------------------------
--  Table structure for "articles"
-- ----------------------------
DROP TABLE IF EXISTS "articles";
CREATE TABLE articles (auteur_id NUMERIC, contenu TEXT, id INTEGER PRIMARY KEY, titre TEXT);

-- ----------------------------
--  Table structure for "auteurs"
-- ----------------------------
DROP TABLE IF EXISTS "auteurs";
CREATE TABLE auteurs (id INTEGER PRIMARY KEY, nom TEXT, prenom TEXT);

-- ----------------------------
--  Table structure for "commentaires"
-- ----------------------------
DROP TABLE IF EXISTS "commentaires";
CREATE TABLE commentaires (article_id NUMERIC, contenu TEXT, id INTEGER PRIMARY KEY);

PRAGMA foreign_keys = true;
