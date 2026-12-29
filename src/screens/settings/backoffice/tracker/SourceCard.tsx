import React from 'react';
import { Text } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';

import { DetailRows, type DetailRow } from '../shared/ui/data-display';
import { Card } from '../shared/ui/layout';

/** Results of one campaign or ad. */
export const SourceCard = ({ title, rows }: { title: string; rows: DetailRow[] }) => {
  const tailwind = useTailwind();
  return (
    <Card style="pb-1.5">
      <Text
        numberOfLines={3}
        style={tailwind.style('mb-1 text-base leading-[22px] font-inter-580-24 text-gray-950')}>
        {title}
      </Text>
      <DetailRows rows={rows} />
    </Card>
  );
};
