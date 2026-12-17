import a11y from './pt-BR/a11y.json';
import child from './pt-BR/child.json';
import common from './pt-BR/common.json';
import errors from './pt-BR/errors.json';
import home from './pt-BR/home.json';
import notifications from './pt-BR/notifications.json';
import parents from './pt-BR/parents.json';

export const messages = {
  'pt-BR': { a11y, child, common, errors, home, notifications, parents },
} as const;
