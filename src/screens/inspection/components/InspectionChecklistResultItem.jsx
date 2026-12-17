import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../../components/common';
import { listItemStyles as styles } from '../../../components/common/listItemStyles';

export default function InspectionChecklistResultItem({
  item,
  isLast = false,
}) {
  const passed = item.result === 'PASS';

  return (
    <View style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text
            style={[styles.title, localStyles.title, styles.labelFlex]}
            numberOfLines={2}
          >
            {item.question ?? item.label}
          </Text>

          <StatusBadge
            size="compact"
            label={passed ? 'Passed' : 'Failed'}
            status={passed ? 'active' : 'danger'}
          />
        </View>

        {item.comment ? (
          <Text style={[styles.remarks, localStyles.remarks]}>
            {item.comment}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
const localStyles = StyleSheet.create({
  title: {
    fontSize: 14,
    lineHeight: 20,
  },
  remarks: {
    fontSize: 13,
    lineHeight: 18,
  },
});
