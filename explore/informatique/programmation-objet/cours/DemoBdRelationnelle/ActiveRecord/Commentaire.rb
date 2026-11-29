class Commentaire < ActiveRecord::Base
  
  def to_s
    "<Commentaire> contenu : '#{contenu}', identifiant : '#{id}' "+
    "concerne l'article N'#{article_id}'"
  end
end