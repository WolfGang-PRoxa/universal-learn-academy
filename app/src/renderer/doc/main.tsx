import { chargerTextes, t } from '../commun/textes';
import * as infobulles from '../commun/infobulles';
import { monter } from '../commun/monter';
import { Doc } from './Doc';

const api = window.studies;
await chargerTextes();
api
  .reglages()
  .then((r) => infobulles.installer(r.affichage?.infobulle || 0))
  .catch(() => infobulles.installer(0));
api.i18n.surChangement(() => location.reload());
document.title = t('d.titreFenetre');

monter(<Doc groupes={await api.doc.sommaire()} />);
