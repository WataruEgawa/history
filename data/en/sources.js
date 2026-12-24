// The Japanese originals, gathered so that each can be paired with its English.
import china from '../nations/china.js';
import eastAsia from '../nations/asia-east.js';
import southWest from '../nations/asia-south-west.js';
import europe from '../nations/europe.js';
import africaAmericas from '../nations/africa-americas.js';
import { realms } from '../realms/index.js';
import world from '../world.js';
import { local } from '../country-names.js';
import japan from '../japan.js';
import extra from '../extra.js';
import connections from '../connections.js';
import asia from '../asia.js';
import european from '../europe.js';
import african from '../africa.js';
import pacific from '../pacific.js';
import leadIns from '../lead-ins.js';
import { campaigns } from '../campaigns.js';
import { variantEvents } from '../../assets/game/variants.js';

export { default as places } from '../nations/places.js';
export const nations = [china, eastAsia, southWest, europe, africaAmericas];
export const older = [asia, european, african, pacific, connections, extra, leadIns, campaigns, variantEvents, japan].flat();
export const powers = new Map(realms.map((r) => [r.name, r.note]));
export const codes = Object.keys(world);
export const names = local.en;
export const localNames = local.ja;
