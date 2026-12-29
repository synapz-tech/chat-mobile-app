import React from 'react';
import { ActivityIndicator, Pressable, RefreshControl, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';

import { useTabBarHeight } from '@/utils';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import type { PagedList } from '../use-paged-list';
import { EmptyState, ErrorState, LoadingState } from './layout';

interface PagedListViewProps<Item, Meta> {
  list: PagedList<Item, Meta>;
  keyOf: (item: Item) => string;
  renderItem: (item: Item) => React.ReactElement;
  /** Redraws the rows when something outside the item changes. */
  extraData?: unknown;
  header?: React.ReactElement | null;
  emptyText: string;
  onClearFilters?: () => void;
  onRefresh?: () => void;
}

const Separator = () => {
  const tailwind = useTailwind();
  return <View style={tailwind.style('h-3')} />;
};

export const PagedListView = <Item, Meta>(props: PagedListViewProps<Item, Meta>) => {
  const tailwind = useTailwind();
  const tabBarHeight = useTabBarHeight();
  const { list, keyOf, renderItem, extraData, header, emptyText, onClearFilters, onRefresh } =
    props;

  const renderEmpty = () => {
    if (list.status === 'loading') return <LoadingState />;
    if (list.status === 'error' && list.error) {
      return <ErrorState error={list.error} onRetry={onRefresh ?? list.refresh} />;
    }
    return <EmptyState title={emptyText} onClear={onClearFilters} />;
  };

  const renderFooter = () => {
    if (list.isLoadingMore) {
      return (
        <ActivityIndicator color={tailwind.color('text-gray-900')} style={tailwind.style('py-5')} />
      );
    }
    if (!list.hasMoreFailed) return null;
    return (
      <Pressable
        onPress={list.loadMore}
        accessibilityRole="button"
        style={tailwind.style('min-h-[44px] items-center justify-center py-4')}>
        <Text style={tailwind.style('text-md font-inter-medium-24 text-blue-900')}>
          {i18n.t('BACKOFFICE.LOAD_MORE_ERROR')}
        </Text>
      </Pressable>
    );
  };

  return (
    <FlashList
      data={list.status === 'error' ? [] : list.items}
      extraData={extraData}
      keyExtractor={keyOf}
      renderItem={({ item }) => renderItem(item)}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      ListEmptyComponent={renderEmpty()}
      ListFooterComponent={renderFooter()}
      contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onEndReachedThreshold={0.5}
      onEndReached={list.hasMoreFailed ? undefined : list.loadMore}
      refreshControl={
        <RefreshControl
          refreshing={list.isRefreshing}
          onRefresh={onRefresh ?? list.refresh}
          tintColor={tailwind.color('text-gray-900')}
        />
      }
    />
  );
};
