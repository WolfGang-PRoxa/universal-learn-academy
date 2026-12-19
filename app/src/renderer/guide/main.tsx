import { chargerTextes, t } from '../commun/textes';
import * as infobulles from '../commun/infobulles';
import { monter } from '../commun/monter';
import { Guide, lireProfils } from './Guide';

const api = window.studies;
const textes = await chargerTextes();
api.i18n.surChangement(() => location.reload());
document.title = t('g.titreFenetre');

const [info, reglages, profils, synchro] = await Promise.all([
  api.info(),
  api.reglages(),
  lireProfils(),
  api.synchro.statut().catch(() => null),
]);
infobulles.installer(reglages.affichage?.infobulle || 0);

monter(<Guide textes={textes} info={info} reglages={reglages} profils={profils} synchro={synchro} />);
