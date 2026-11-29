require_relative 'tdaPile'

# --- CLASSE ECRAN ---
class Ecran
  attr_reader :afficheur

  def initialize(uc)
    @uc = uc
    raz
  end

  def raz
    @afficheur = ""
    @recouvrir = false
  end

  def activer_recouvrir
    @recouvrir = true
  end

  def saisie_chiffre(chiffre)
    if @recouvrir
      @uc.empiler(valeur)
      @afficheur = ""
      @recouvrir = false
    end
    @afficheur += chiffre.to_s
  end

  # POUR AJOUTER LE TRAITEMENT DES NOMBRE RÉÉL
  def ajoute_point
    if @recouvrir
      saisie_chiffre('0')
    elsif @afficheur.empty?
      @afficheur += '0'
    end
    @afficheur += '.' unless @afficheur.include?('.')
  end

  def valeur
    @afficheur.empty? ? 0.0 : @afficheur.to_f
  end

  def valeur=(val)
    @afficheur = val.to_s
  end

  def to_s
    "-> #{@afficheur}"
  end
end

# --- CLASSE UNITE CENTRALE ---
class UniteCentrale
  # attr_reader :ecran, :pile
  # attr_accessor :memoire

  attr_reader :ecran

  def initialize
    @ecran = Ecran.new(self)
#    @memoire = 0.0
    init
  end

  def init
    @pile = TDAPile.new
    @ecran.raz
  end

  # Méthode appelée par l'écran pour pousser une valeur sur la pile
  def empiler(val)
    @pile.empile(val)
  end

  # Validation de la saisie (touche "Enter")
  # Ne fait qu'activer le mode overwrite pour que la prochaine saisie empile la valeur de l'écran.
  def validation
    @ecran.activer_recouvrir
  end

  # Exécute une opération unaire.
  def operation_unaire(proc)
    valeur = @ecran.valeur()
    resultat = proc.call(valeur)
    @ecran.valeur=resultat
    @ecran.activer_recouvrir
  end

  # Exécute une opération binaire.
  def operation_binaire(proc)
    return if @pile.estVide?()
    a = @pile.depile()
    b = @ecran.valeur()
    resultat = proc.call(a, b)
    @ecran.valeur=resultat
    @ecran.activer_recouvrir
  end
  
end

# --- HIÉRARCHIE DES TOUCHES (Patron Commande) ---
# --- Classe de base pour toutes les touches ---
class Touche
  def initialize(label)
    @label = label
  end
  def activeToi
    raise NotImplementedError
  end
end

# --- Touche pour les chiffres ---
class TNumerique < Touche
  def initialize(label, ecran)
    super(label)
    @ecran = ecran
  end
  def activeToi
    @ecran.saisie_chiffre(@label)
  end
end

# POUR AJOUTER LE TRAITEMENT DES NOMBRE RÉÉL
class TPoint < Touche
  def initialize(label, ecran)
    super(label)
    @ecran = ecran
  end
  def activeToi
    @ecran.ajoute_point
  end
end

# --- Classe de base pour les touches de fonction ---
class TFonction < Touche
  def initialize(label, uc, proc)
    super(label)
    @uc = uc
    @proc = proc
  end
end

# --- Touche pour fonction binaire (+, -, *, /) ---
class TFBinaire < TFonction
  def activeToi
    @uc.operation_binaire(@proc)
  end
end

# --- Touche pour fonction unaire (factorielle, inversion) ---
class TFUnaire < TFonction
  def activeToi
    @uc.operation_unaire(@proc)
  end
end

# --- Touche pour fonction spéciale (Enter, C) ---
class TFSpeciale < Touche
    def initialize(label, proc)
        super(label)
        @proc = proc
    end

    def activeToi
        @proc.call
    end
end



# ===================================================================
# PROGRAMME DE TEST
# ===================================================================

puts "Initialisation de la calculatrice..."
uc = UniteCentrale.new
ecran = uc.ecran

# Création des touches
t0 = TNumerique.new("0", ecran)
t1 = TNumerique.new("1", ecran)
t2 = TNumerique.new("2", ecran)
t3 = TNumerique.new("3", ecran)
t4 = TNumerique.new("4", ecran)
t5 = TNumerique.new("5", ecran)
t6 = TNumerique.new("6", ecran)
t7 = TNumerique.new("7", ecran)
t8 = TNumerique.new("8", ecran)
t9 = TNumerique.new("9", ecran)

# POUR AJOUTER LE TRAITEMENT DES NOMBRE RÉÉL
point = TPoint.new(".", ecran)

# Création des opérations. On passe juste le bloc de calcul.
plus = TFBinaire.new("+", uc, ->(a, b) { a + b })
moins = TFBinaire.new("-", uc, ->(a, b) { a - b })
mult = TFBinaire.new("*", uc, ->(a, b) { a * b })
div = TFBinaire.new("/", uc, ->(a, b) { a / b })

# Fonction factorielle pour l'exemple
def facto(n)
  n.zero? ? 1 : (1..n).inject(:*)
end

fac = TFUnaire.new("!", uc, ->(n) { facto(n.to_i) })
inv = TFUnaire.new("+-", uc, ->(a) { -a })

# Touches spéciales qui appellent directement une méthode de l'UC
valid = TFSpeciale.new("enter", -> { uc.validation })
reset = TFSpeciale.new("C", -> { uc.init })


puts "
--- Test de l'énoncé complexe ---"
print "35 enter 3 + 4 enter 10 * 5 ! + - = "
uc.init
[t3, t5, valid, t3, plus, t4, valid, t1, t0, mult, t5, fac, plus, moins].each(&:activeToi)
puts ecran # Devrait afficher -122.0

puts "
--- Test avec des nombres réels ---"
# Calcul de "3.5 enter 2.1 +"
print "Calcul de 3.5 enter 2.1 + = "
uc.init
[t3, point, t5, valid, t2, point, t1, plus].each(&:activeToi)
puts ecran # Devrait afficher 5.6