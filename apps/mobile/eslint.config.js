import config from '@app/config/eslint/expo';
import { moduleBoundaries } from '@app/config/eslint/modules';

export default [...config, ...moduleBoundaries];
