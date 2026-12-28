'use client';

import { t } from '@app/i18n';
import type { ProfileRef } from '@app/application';
import type { Preferences } from '@app/domain';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, useAppMutation, useAppQuery, useToast, useUseCases } from '@/shared';
import { profileKey } from './profiles';

const preferencesKey = (profile: ProfileRef) => [...queryKeys.settings, profileKey(profile)];

export function usePreferences(profile: ProfileRef) {
  const useCases = useUseCases();
  return useAppQuery(preferencesKey(profile), () =>
    useCases.settings.getPreferences.execute({ profile }),
  );
}

/** Saves the whole preference object: the API replaces every field, so a partial one would drop the rest. */
/** `onSaved` gets what was sent, so edits made while the save ran are not dropped. */
export function useSavePreferences(
  profile: ProfileRef,
  onSaved: (sent: Preferences) => void,
  onFailed: () => void,
) {
  const useCases = useUseCases();
  const queryClient = useQueryClient();
  const { show } = useToast();
  return useAppMutation(
    (preferences: Preferences) =>
      useCases.settings.savePreferences.execute({ profile, preferences }),
    {
      onSuccess: (saved, sent) => {
        queryClient.setQueryData(preferencesKey(profile), saved);
        show(t('parents.settings.saved'));
        onSaved(sent);
      },
      onError: () => onFailed(),
    },
  );
}

export function useChildNames() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.children, () => useCases.children.listChildren.execute({}));
}
