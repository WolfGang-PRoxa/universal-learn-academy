class Article < ActiveRecord::Base

  def to_s
    "<Article> '#{titre}', contenu : '#{contenu}', identifiant : '#{id}',"+
    " identifiant de l'auteur : '#{auteur_id}'"
  end
end