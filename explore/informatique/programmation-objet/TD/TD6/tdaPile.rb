class TDAPile
  def initialize
    @contenu = Array.new
  end
  
  def montreToi
    print "\n# Pile : "
    @contenu.reverse.each {|ele| print "|", ele}
  end
  
  def empile(unTruc)
    @contenu.push(unTruc)
  end
  
  def depile
    @contenu.pop
  end
  
  def estVide?
    @contenu.empty?
  end

  def sommet
    @contenu.last
  end

  def raz
    initialize
  end
end