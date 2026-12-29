import { useCallback, useRef, useState } from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';

import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { ContactService } from '@/store/contact/contactService';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation } from '@/types';
import { showToast } from '@/utils/toastUtils';

export function latestConversationId(conversations: Conversation[]): number | null {
  const [latest] = [...conversations].sort(
    (a, b) => Number(b.lastActivityAt ?? 0) - Number(a.lastActivityAt ?? 0),
  );
  return latest?.id ?? null;
}

interface OpenConversation {
  /** Key of the item being opened, to show progress on it. */
  openingKey: string | null;
  openConversation: (key: string, conversationId: number) => Promise<void>;
  openContact: (key: string, contactId: number) => Promise<void>;
}

export function useOpenConversation(): OpenConversation {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const isOpening = useRef(false);
  const [openingKey, setOpeningKey] = useState<string | null>(null);

  const open = useCallback(
    async (key: string, resolveId: () => Promise<number | null>) => {
      if (isOpening.current) return;
      isOpening.current = true;
      setOpeningKey(key);
      try {
        const conversationId = await resolveId();
        if (conversationId === null) {
          showToast({ message: i18n.t('BACKOFFICE.NO_CONVERSATION') });
          return;
        }
        await dispatch(conversationActions.fetchConversation(conversationId)).unwrap();
        navigation.dispatch(
          StackActions.push('ChatScreen', {
            conversationId,
            isConversationOpenedExternally: true,
          }),
        );
      } catch {
        showToast({ message: i18n.t('BACKOFFICE.CONVERSATION_ERROR') });
      } finally {
        isOpening.current = false;
        setOpeningKey(null);
      }
    },
    [dispatch, navigation],
  );

  const openConversation = useCallback(
    (key: string, conversationId: number) => open(key, async () => conversationId),
    [open],
  );
  const openContact = useCallback(
    (key: string, contactId: number) =>
      open(key, async () => {
        const { payload } = await ContactService.getContactConversations({ contactId });
        return latestConversationId(payload);
      }),
    [open],
  );

  return { openingKey, openConversation, openContact };
}
