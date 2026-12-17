import type { AccountGateway, InviteSummary } from '@app/application';
import { apiCall, apiCallVoid, type ApiClient } from '../api-client';

export class ApiAccountGateway implements AccountGateway {
  constructor(private readonly api: ApiClient) {}

  setGuardianPin(pin: string) {
    return apiCallVoid(this.api.PUT('/guardian-pin', { body: { pin } }));
  }

  async verifyGuardianPin(pin: string) {
    const result = await apiCall(this.api.POST('/guardian-pin/verify', { body: { pin } }));
    return result.success ? ({ success: true, data: undefined } as const) : result;
  }

  createPairingCode(childId: string) {
    return apiCall(
      this.api.POST('/children/{childId}/pairing-codes', { params: { path: { childId } } }),
    );
  }

  redeemPairingCode(code: string) {
    return apiCall(this.api.POST('/pairing/redeem', { body: { code } }));
  }

  revokeDevice(deviceId: string) {
    return apiCallVoid(
      this.api.DELETE('/child-devices/{deviceId}', { params: { path: { deviceId } } }),
    );
  }

  async createInvite(email: string | undefined) {
    const result = await apiCall(this.api.POST('/invites', { body: email ? { email } : {} }));
    return result.success
      ? ({
          success: true,
          data: { id: result.data.id, url: result.data.url, expiresAt: result.data.expiresAt },
        } as const)
      : result;
  }

  async listInvites() {
    const result = await apiCall(this.api.GET('/invites'));
    return result.success
      ? ({ success: true, data: result.data as InviteSummary[] } as const)
      : result;
  }

  cancelInvite(inviteId: string) {
    return apiCallVoid(
      this.api.POST('/invites/{inviteId}/cancel', { params: { path: { inviteId } } }),
    );
  }

  async acceptInvite(token: string, displayName: string) {
    const result = await apiCall(
      this.api.POST('/invites/{token}/accept', {
        params: { path: { token } },
        body: { displayName },
      }),
    );
    return result.success
      ? ({ success: true, data: { familyId: result.data.familyId } } as const)
      : result;
  }

  deleteFamily(pin: string) {
    return apiCallVoid(this.api.DELETE('/family', { body: { pin } }));
  }
}
