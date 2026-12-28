export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  /** Delivered without sound, for quiet hours. */
  silent?: boolean;
}

export interface PushGateway {
  send(messages: PushMessage[]): Promise<void>;
}

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

export function createExpoPushGateway(options: {
  accessToken?: string | undefined;
  fetchImpl?: typeof fetch;
  onError?: (error: unknown) => void;
}): PushGateway {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    async send(messages) {
      const expoMessages = messages.filter((message) => message.to.startsWith('ExponentPushToken'));
      for (let index = 0; index < expoMessages.length; index += BATCH_SIZE) {
        const batch = expoMessages
          .slice(index, index + BATCH_SIZE)
          .map(({ silent, ...message }) => (silent ? message : { ...message, sound: 'default' }));
        try {
          const response = await fetchImpl(EXPO_PUSH_URL, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              accept: 'application/json',
              ...(options.accessToken ? { authorization: `Bearer ${options.accessToken}` } : {}),
            },
            body: JSON.stringify(batch),
          });
          if (!response.ok) throw new Error(`Expo push failed with status ${response.status}`);
        } catch (error) {
          options.onError?.(error);
        }
      }
    },
  };
}

export class InMemoryPushGateway implements PushGateway {
  readonly sent: PushMessage[] = [];

  async send(messages: PushMessage[]) {
    this.sent.push(...messages);
  }
}
