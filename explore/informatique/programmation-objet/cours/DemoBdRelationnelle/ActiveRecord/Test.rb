# ==============================================================================
# Instructions pour créer la base de données vide (demoL3) :
#
# Option 1 (recommandée - copie directe du fichier modèle) :
#   cp demoL3.Vide demoL3
#
# Option 2 (création via le script SQL avec l'outil sqlite3) :
#   sqlite3 demoL3 < "Structure BD demo.sql"
#
# Ou interactivement dans la console sqlite3 :
#   sqlite3 demoL3
#   sqlite> .read "Structure BD demo.sql"
#   sqlite> .quit
#
# Le nom de la base doit être celui précisé dans connectSqlite3.rb (demoL3).
# Vous pouvez évidemment le changer, mais il faut que ce soit le même partout.
# ==============================================================================

require "active_record"
load "connectSqlite3.rb"

load "Auteur.rb"
load "Article.rb"
load "Commentaire.rb"
print "Je crée un auteur et des articles"
puts 'aut=Auteur.new(:nom=>"Jacoboni",:prenom=> "Pierre")'
puts 'art=Article.new(:titre => "La Vie caché de C. D.", :contenu => "Bla Bla Bla")'
puts 'art1=Article.new(:titre => "La Vie caché de Y. E.", :contenu => "Ouh la la")'

aut=Auteur.new(:nom=>"Jacoboni",:prenom=> "Pierre")
print "# #{aut}\n"
art=Article.new(:titre => "La Vie caché de C. D.", :contenu => "Bla Bla Bla")
print "# \tIl écrit #{art}\n" 
art1=Article.new(:titre => "La Vie caché de Y. E.", :contenu => "Ouh la la")
print "# \tIl écrit aussi #{art1}\n" 

print "#\n# On veut affecter un auteur à l'article en disant 'unArticle.auteur=unAuteur'"
# Est ce que article répond au message auteur ?
print "#\n# \tun article répond t'il au message auteur : '#{art.respond_to? :auteur}'\n"
print "# \tun article répond t'il au message auteur= : '#{art.respond_to? :auteur=}'\n"
gets
puts "#\n# \tnon bien sûr il faut créer la relation entre les tables"
puts "#\n# \tUn article est lié à un auteur et a plusieurs commentaires"
puts "Article.belongs_to :auteur      # singulier\nArticle.has_many :commentaires  # pluriel"
gets
Article.belongs_to :auteur      # singulier
Article.has_many :commentaires  # pluriel
puts "#\n# \tMaintenant c'est Ok"
print "#\n# \tun article répond t'il au message auteur : '#{art.respond_to? :auteur}'\n"
print "# \tun article répond t'il au message auteur= : '#{art.respond_to? :auteur=}'\n#\n"
gets
puts "#\n# \tde même il faut créer le lien  des auteurs vers les articles"
puts "Auteur.has_many :articles"
Auteur.has_many :articles
gets
print "#\n# \tIl s'agit de  #{art}\n"
print "# \tJe lui affecte un auteur\n"
# C'est aut qui a écrit ces articles
puts 'art.auteur=aut'
puts 'art1.auteur=aut'
art.auteur=aut
art1.auteur=aut
print "# \tet maintenant #{art}\n"
print "# \t Bon sang de bois c'est pareil\n"
print "# \t\t et pourtant son auteur est #{art.auteur.nom}, donc bien affecté\n"
puts "# \tLes Id ne sont pas renseigné c'est nul !!"
# Normal on a pas sauvé
puts "# REGARDER LA BD"
gets

art.save
art1.save
aut.save
puts "#\n# BEN OUI !!! SI ON SAUVE PAS LES ID NE SONT PAS MIS A JOUR DANS LA BD"
puts 'art.save'
puts 'art1.save'
puts 'aut.save'
puts "#\n# Résultat après sauvegarde tout est Ok"
print "# L'auteur est #{aut}\n"
print "# \tet ses articles sont :\n"
aut.articles.each{|a| print "# \t\t#{a}\n"}
puts "# REGARDER LA BD"
gets
puts "#\n# Les commentaires sont liés à 1 article"
puts "Commentaire.belongs_to :article"
Commentaire.belongs_to :article
gets
puts 'c1=Commentaire.new(:article => art,:contenu=>"Pas mal")'
puts 'c2=Commentaire.new(:article => art1,:contenu=>"Bof")'
puts 'c3=Commentaire.new(:article => art,:contenu=>"Super")'
puts 'c1.save'
puts 'c2.save'
puts 'c3.save'
c1=Commentaire.new(:article => art,:contenu=>"Pas mal")
c2=Commentaire.new(:article => art1,:contenu=>"Bof")
c3=Commentaire.new(:article => art,:contenu=>"Super")
c1.save
c2.save
c3.save
gets
puts "#\n# Tout est bien qui finit bien"
print "# \tLes Commentaires de #{art.titre}\n"
art.commentaires.each {|c| print "#\t\t #{c}\n"}
print "# \tLes Commentaires de #{art1.titre}\n"
art1.commentaires.each {|c| print "#\t\t #{c}\n"}
print aut.articles