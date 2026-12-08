import config from '@app/config/eslint/next';
import { moduleBoundaries } from '@app/config/eslint/modules';

export default [...config, ...moduleBoundaries];
