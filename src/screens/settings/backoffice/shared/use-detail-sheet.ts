import { useCallback, useRef, useState } from 'react';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';

import { toBackofficeError } from './data/client';
import { errorText } from './ui/layout';

/**
 * Sheet that edits one item. The person may swipe it away and open another item
 * while a change is still being saved, so an answer only touches the sheet when
 * it is still open on the item it belongs to.
 */
export function useDetailSheet<Item>(keyOf: (item: Item) => string) {
  const sheet = useRef<SheetRef>(null);
  const openKey = useRef<string | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const open = (item: Item) => {
    openKey.current = keyOf(item);
    setSelected(item);
    setSaveError(null);
    sheet.current?.present();
  };

  const onDismiss = useCallback(() => {
    openKey.current = null;
  }, []);

  const clearError = () => setSaveError(null);

  const update = (item: Item) => {
    if (openKey.current === keyOf(item)) setSelected(item);
  };

  const onSaved = (item: Item) => {
    if (openKey.current === keyOf(item)) sheet.current?.dismiss();
    showToast({ message: i18n.t('BACKOFFICE.SAVED') });
  };

  const onFailed = (item: Item, error: unknown) => {
    const message = `${i18n.t('BACKOFFICE.SAVE_ERROR')} ${errorText(toBackofficeError(error))}`;
    if (openKey.current === keyOf(item)) setSaveError(message);
    else showToast({ message });
  };

  return { sheet, selected, saveError, open, onDismiss, clearError, update, onSaved, onFailed };
}
