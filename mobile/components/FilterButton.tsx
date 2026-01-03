import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FilterButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  activeIconColor?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function FilterButton({
  label,
  active,
  onPress,
  icon,
  iconColor = '#6b7280',
  activeIconColor = '#92400e',
  style,
  textStyle,
}: FilterButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.filterButton,
        active && styles.filterButtonActive,
        style,
      ]}
      onPress={onPress}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={18}
          color={active ? activeIconColor : iconColor}
          style={styles.icon}
        />
      )}
      <Text
        style={[
          styles.filterText,
          active && styles.filterTextActive,
          textStyle,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  filterButtonActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  icon: {
    marginRight: 0,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterTextActive: {
    color: '#92400e',
  },
});


