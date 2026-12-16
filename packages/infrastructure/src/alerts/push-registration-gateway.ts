import type { PushRegistrationGateway } from '@app/application';
import { apiCallVoid, type ApiClient } from '../api-client';

export class ApiPushRegistrationGateway implements PushRegistrationGateway {
  constructor(private readonly api: ApiClient) {}

  register(token: string, platform: 'ios' | 'android' | 'web') {
    return apiCallVoid(this.api.POST('/push-tokens', { body: { token, platform } }));
  }
}
