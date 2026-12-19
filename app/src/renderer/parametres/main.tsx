import { chargerTextes, t } from '../commun/textes';
import * as infobulles from '../commun/infobulles';
import { monter } from '../commun/monter';
import { Parametres } from './Parametres';

const api = window.studies;
const textes = await chargerTextes();
const [info, reglages] = await Promise.all([api.info(), api.reglages()]);
infobulles.installer(reglages.affichage?.infobulle || 0);
document.title = t('p.titreFenetre');
// Changement de langue (ici, dans le paramétrage guidé ou ailleurs) : la page se refait
api.i18n.surChangement(() => location.reload());

monter(<Parametres textes={textes} info={info} reglages={reglages} />);
