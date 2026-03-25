import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';

interface AdminDrawerProps {
  visible: boolean;
  onClose: () => void;
}

const DRAWER_WIDTH = 260;
const ANIM_MS = 250;

export const AdminDrawer: React.FC<AdminDrawerProps> = ({ visible, onClose }) => {
  const navigation = useNavigation<any>();
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.timing(translateX, {
        toValue: 0,
        duration: ANIM_MS,
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(translateX, {
      toValue: -DRAWER_WIDTH,
      duration: ANIM_MS,
      useNativeDriver: true,
    }).start(() => {
      setRendered(false);
    });
  }, [visible, translateX]);

  if (!rendered) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Overlay */}
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
        pointerEvents="auto"
      />

      {/* Drawer */}
      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={styles.drawerHeader}>
          <View style={styles.headerIconPlaceholder}>
            <MaterialIcons name="menu-open" size={22} color={COLORS.primary} />
          </View>
          <Text style={styles.drawerTitle}>Menu</Text>
          <View style={styles.headerIconPlaceholder} />
        </View>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.item}
          activeOpacity={0.85}
          onPress={() => {
            onClose();
            navigation.navigate('ParentsAssignVolunteerSelect');
          }}
        >
          <MaterialIcons name="group" size={20} color={COLORS.textLight} />
          <Text style={styles.itemText}>Parents Assign</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.item}
          activeOpacity={0.85}
          onPress={() => {
            onClose();
            navigation.navigate('KpiVolunteerSelect');
          }}
        >
          <MaterialIcons name="assignment" size={20} color={COLORS.textLight} />
          <Text style={styles.itemText}>KPI Assignment</Text>
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 1000,
    elevation: 10,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 1001,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerIconPlaceholder: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  itemText: {
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.text,
  },
});

