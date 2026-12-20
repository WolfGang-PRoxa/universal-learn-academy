/* ==========================================================================
   Atelier · éditeur « sequence » : diagramme de séquence UML (logique)
   --------------------------------------------------------------------------
   Syntaxe :
     acteur Client
     objet g : Guichet            (ou « objet :Guichet », « participant X »)
     Client -> g : retirer(50)    message synchrone
     g ->> journal : noter()      message asynchrone
     g --> Client : billets       retour
     g -> g : verifier()          message à soi-même
     alt solde suffisant          fragments : alt / sinon, boucle, opt,
       g -> c : debiter(50)       fermés par « fin »
     sinon
       g --> Client : refus
     fin
   Un participant utilisé sans être déclaré est ajouté comme objet.
   ========================================================================== */
(function (A: Atelier) {
  'use strict';

  const N = A.noyau,
    S = A.syntaxe,
    msg = N.message,
    ecart = N.ecart,
    tr = A.tr;
  const PART = "[A-Za-zÀ-ÖØ-öø-ÿ0-9_'·]+";
  const RE_MSG = new RegExp('^(' + PART + ')\\s*(->>|-->|->)\\s*(' + PART + ')\\s*(?::\\s*(.*))?$');
  const FRAGMENTS: Record<string, FragmentSequence['genre']> = {
    alt: 'alt',
    alternative: 'alt',
    boucle: 'boucle',
    loop: 'boucle',
    opt: 'opt',
    option: 'opt',
    par: 'par',
  };

  function lire(texte: unknown) {
    const erreurs: ErreurLecture[] = [],
      participants: ParticipantSequence[] = [],
      racine: ElementSequence[] = [],
      pile: { elements: ElementSequence[]; fragment: FragmentSequence | null }[] = [
        { elements: racine, fragment: null },
      ];
    function participant(nom: string, genre?: ParticipantSequence['genre'], classe?: string) {
      let p = participants.find(function (x) {
        return x.nom === nom;
      });
      if (!p) {
        p = { nom: nom, genre: genre || 'objet', classe: classe || '' };
        participants.push(p);
      } else if (genre) {
        p.genre = genre;
        if (classe) p.classe = classe;
      }
      return p;
    }
    function courant() {
      return pile[pile.length - 1].elements;
    }
    S.lignes(texte).forEach(function (l) {
      const t = l.texte;
      let x;
      if ((x = t.match(/^acteur\s+(.+)$/i))) {
        participant(x[1].trim(), 'acteur');
        return;
      }
      if ((x = t.match(/^(objet|participant)\s+(.+)$/i))) {
        const p = x[2].trim(),
          i = p.indexOf(':');
        let nom = i >= 0 ? p.slice(0, i).trim() : p;
        const classe = i >= 0 ? p.slice(i + 1).trim() : '';
        if (!nom) nom = ':' + classe;
        participant(nom, 'objet', classe);
        return;
      }
      if ((x = t.match(/^(alt|alternative|boucle|loop|opt|option|par)\b\s*(.*)$/i))) {
        const f: FragmentSequence = {
          type: 'fragment',
          genre: FRAGMENTS[x[1].toLowerCase()],
          sections: [{ garde: x[2].trim(), elements: [] }],
          ligne: l.num,
        };
        courant().push(f);
        pile.push({ elements: f.sections[0].elements, fragment: f });
        return;
      }
      if ((x = t.match(/^(sinon|else)\b\s*(.*)$/i))) {
        const haut = pile[pile.length - 1];
        if (!haut.fragment || (haut.fragment.genre !== 'alt' && haut.fragment.genre !== 'par')) {
          erreurs.push(S.erreur(l.num, tr("« sinon » hors d'un fragment alt.", '“sinon” outside an alt fragment.')));
          return;
        }
        const s: SectionFragment = { garde: x[2].trim(), elements: [] };
        haut.fragment.sections.push(s);
        haut.elements = s.elements;
        return;
      }
      if (/^(fin|end)$/i.test(t)) {
        if (pile.length === 1)
          erreurs.push(S.erreur(l.num, tr('« fin » sans fragment ouvert.', '“fin” without an open fragment.')));
        else pile.pop();
        return;
      }
      if ((x = t.match(RE_MSG))) {
        participant(x[1]);
        participant(x[3]);
        courant().push({
          type: 'message',
          de: x[1],
          vers: x[3],
          genre: x[2] === '-->' ? 'retour' : x[2] === '->>' ? 'asynchrone' : 'synchrone',
          texte: (x[4] || '').trim(),
          ligne: l.num,
        });
        return;
      }
      erreurs.push(
        S.erreur(
          l.num,
          tr(
            'Ligne illisible : « ' + t + ' ». Exemple : Client -> g : retirer(50)',
            'Unreadable line: “' + t + '”. Example: Client -> g : retirer(50)',
          ),
        ),
      );
    });
    if (pile.length > 1)
      erreurs.push({
        ligne: pile[pile.length - 1].fragment!.ligne!,
        message: tr(
          'Fragment « ' + pile[pile.length - 1].fragment!.genre + ' » non fermé : ajouter « fin ».',
          'Fragment “' + pile[pile.length - 1].fragment!.genre + '” is not closed: add “fin”.',
        ),
      });
    return { modele: { participants: participants, elements: racine }, erreurs: erreurs };
  }

  function ecrire(m: ModeleSequence | null | undefined) {
    if (!m) return '';
    const t: string[] = [];
    m.participants.forEach(function (p) {
      t.push(p.genre === 'acteur' ? 'acteur ' + p.nom : 'objet ' + p.nom + (p.classe ? ' : ' + p.classe : ''));
    });
    (function elements(liste: ElementSequence[], niveau: number) {
      const r = '  '.repeat(niveau);
      liste.forEach(function (e) {
        if (e.type === 'message') {
          t.push(
            r +
              e.de +
              ' ' +
              (e.genre === 'retour' ? '-->' : e.genre === 'asynchrone' ? '->>' : '->') +
              ' ' +
              e.vers +
              (e.texte ? ' : ' + e.texte : ''),
          );
        } else {
          e.sections.forEach(function (s, i) {
            t.push(r + (i === 0 ? e.genre : 'sinon') + (s.garde ? ' ' + s.garde : ''));
            elements(s.elements, niveau + 1);
          });
          t.push(r + 'fin');
        }
      });
    })(m.elements, 0);
    return t.join('\n');
  }

  // Liste à plat des messages, dans l'ordre (fragments compris)
  function messages(m: ModeleSequence) {
    const res: MessageSequence[] = [];
    (function parcourir(liste: ElementSequence[]) {
      liste.forEach(function (e) {
        if (e.type === 'message') res.push(e);
        else
          e.sections.forEach(function (s) {
            parcourir(s.elements);
          });
      });
    })(m.elements);
    return res;
  }

  function controler(m: ModeleSequence | null | undefined) {
    if (!m || !m.participants.length)
      return [msg('info', tr("Le diagramme est vide pour l'instant.", 'The diagram is empty for now.'))];
    const res: MessageControle[] = [],
      appels: Record<string, number> = {};
    messages(m).forEach(function (e, i) {
      const k = e.de + '>' + e.vers;
      if (e.genre === 'synchrone' && e.de !== e.vers)
        appels[e.vers + '>' + e.de] = (appels[e.vers + '>' + e.de] || 0) + 1;
      if (e.genre === 'retour') {
        if (!appels[k])
          res.push(
            msg(
              'info',
              tr(
                'Retour « ' +
                  e.de +
                  ' → ' +
                  e.vers +
                  ' » sans appel préalable de « ' +
                  e.vers +
                  ' » vers « ' +
                  e.de +
                  ' ».',
                'Return “' +
                  e.de +
                  ' → ' +
                  e.vers +
                  '” without an earlier call from “' +
                  e.vers +
                  '” to “' +
                  e.de +
                  '”.',
              ),
              'message ' + (i + 1),
            ),
          );
        else appels[k]--;
      }
      if (!e.texte && e.genre !== 'retour')
        res.push(
          msg(
            'attention',
            tr(
              'Le message ' + (i + 1) + ' (' + e.de + ' → ' + e.vers + ") n'a pas de nom.",
              'Message ' + (i + 1) + ' (' + e.de + ' → ' + e.vers + ') has no name.',
            ),
            'message ' + (i + 1),
          ),
        );
    });
    return res;
  }

  function cleMessage(e: MessageSequence) {
    const texte = N.cle(String(e.texte || '').replace(/\(.*\)/, ''));
    return N.cle(e.de) + '>' + N.cle(e.vers) + ':' + (e.genre === 'retour' ? 'r' : '') + texte;
  }
  // Plus longue sous-suite commune
  function lcs(a: string[], b: string[]) {
    const t: number[][] = [];
    let i: number, j: number;
    for (i = 0; i <= a.length; i++) {
      t.push([]);
      for (j = 0; j <= b.length; j++) t[i].push(0);
    }
    for (i = 1; i <= a.length; i++)
      for (j = 1; j <= b.length; j++) {
        t[i][j] = a[i - 1] === b[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]);
      }
    const commun: [number, number][] = [];
    i = a.length;
    j = b.length;
    while (i && j) {
      if (a[i - 1] === b[j - 1]) {
        commun.unshift([i - 1, j - 1]);
        i--;
        j--;
      } else if (t[i - 1][j] >= t[i][j - 1]) i--;
      else j--;
    }
    return commun;
  }

  function comparer(m: ModeleSequence, sol: ModeleSequence | null | undefined) {
    if (!sol) return null;
    const ecarts: Ecart[] = [];
    const p = N.f1(
      m.participants.map(function (x) {
        return N.cle(x.nom);
      }),
      sol.participants.map(function (x) {
        return N.cle(x.nom);
      }),
    );
    p.manquants.forEach(function (k) {
      const x = sol.participants.find(function (y) {
        return N.cle(y.nom) === k;
      });
      ecarts.push(
        ecart(
          'manque',
          tr('Il manque le participant « ' + x!.nom + ' ».', 'The participant “' + x!.nom + '” is missing.'),
        ),
      );
    });
    p.exces.forEach(function (k) {
      const x = m.participants.find(function (y) {
        return N.cle(y.nom) === k;
      });
      ecarts.push(
        ecart(
          'exces',
          tr(
            'Le participant « ' + x!.nom + " » n'apparaît pas dans la solution.",
            'The participant “' + x!.nom + '” does not appear in the solution.',
          ),
          x!.nom,
        ),
      );
    });
    const me = messages(m),
      ms = messages(sol);
    const commun = lcs(me.map(cleMessage), ms.map(cleMessage));
    const vusE = new Set(
        commun.map(function (c) {
          return c[0];
        }),
      ),
      vusS = new Set(
        commun.map(function (c) {
          return c[1];
        }),
      );
    ms.forEach(function (e, j) {
      if (!vusS.has(j))
        ecarts.push(
          ecart(
            'manque',
            tr(
              'Message attendu en position ' +
                (j + 1) +
                ' : ' +
                e.de +
                ' → ' +
                e.vers +
                (e.texte ? ' : ' + e.texte : '') +
                '.',
              'Message expected at position ' +
                (j + 1) +
                ': ' +
                e.de +
                ' → ' +
                e.vers +
                (e.texte ? ' : ' + e.texte : '') +
                '.',
            ),
          ),
        );
    });
    me.forEach(function (e, i) {
      if (!vusE.has(i))
        ecarts.push(
          ecart(
            'exces',
            tr(
              'Le message ' +
                (i + 1) +
                ' (' +
                e.de +
                ' → ' +
                e.vers +
                (e.texte ? ' : ' + e.texte : '') +
                ") n'est pas à cette place dans la solution.",
              'Message ' +
                (i + 1) +
                ' (' +
                e.de +
                ' → ' +
                e.vers +
                (e.texte ? ' : ' + e.texte : '') +
                ') is not at this position in the solution.',
            ),
            'message ' + (i + 1),
          ),
        );
    });
    const sm = ms.length || me.length ? (2 * commun.length) / (me.length + ms.length) : 1;
    const score = (p.score + 2 * sm) / 3;
    return {
      score: score,
      ecarts: ecarts,
      resume:
        score === 1
          ? tr('Identique à la solution proposée.', 'Identical to the proposed solution.')
          : tr(
              Math.round(score * 100) + ' % de concordance avec la solution · ' + N.pluriel(ecarts.length, 'écart'),
              Math.round(score * 100) + '% match with the solution · ' + N.pluriel(ecarts.length, 'difference'),
            ),
    };
  }

  A.editeurs.sequence = {
    nom: 'sequence',
    options: {},
    get libelle() {
      return tr('Diagramme de séquence', 'Sequence diagram');
    },
    description:
      'Diagramme de séquence UML : participants (acteur, objet nom : Classe), messages A -> B : m() (synchrone), ->> (asynchrone), --> (retour), fragments alt/sinon, boucle, opt fermés par fin.',
    get aide() {
      return tr(
        '<ul><li>Participants : <code>acteur Client</code>, <code>objet g : Guichet</code>.</li>' +
          '<li>Messages : <code>Client -&gt; g : retirer(50)</code> (synchrone), <code>-&gt;&gt;</code> (asynchrone), <code>g --&gt; Client : billets</code> (retour).</li>' +
          '<li>Fragments : <code>alt condition</code> … <code>sinon</code> … <code>fin</code> ; aussi <code>boucle</code> et <code>opt</code>.</li></ul>',
        '<ul><li>Participants: <code>acteur Client</code>, <code>objet g : Guichet</code>.</li>' +
          '<li>Messages: <code>Client -&gt; g : retirer(50)</code> (synchronous), <code>-&gt;&gt;</code> (asynchronous), <code>g --&gt; Client : billets</code> (return).</li>' +
          '<li>Fragments: <code>alt condition</code> … <code>sinon</code> … <code>fin</code>; also <code>boucle</code> (loop) and <code>opt</code>.</li></ul>',
      );
    },
    vide: function () {
      return { participants: [], elements: [] };
    },
    lire: lire,
    ecrire: ecrire,
    controler: controler,
    comparer: comparer,
    messages: messages,
    cibles: function (m) {
      const t = ((m && m.participants) || []).map(function (p) {
        return p.nom;
      });
      if (m)
        messages(m).forEach(function (_, i) {
          t.push('message ' + (i + 1));
        });
      return t;
    },
    estVide: function (m) {
      return !m || !m.participants.length;
    },
  };
})(window.Atelier as Atelier);
