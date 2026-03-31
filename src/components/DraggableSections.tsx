import React, { useState, useCallback, useRef } from 'react';
import { View, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';

interface SectionConfig {
  id: string;
  render: () => React.ReactNode;
}

interface DraggableSectionsProps {
  sections: SectionConfig[];
  order: string[];
  onReorder: (newOrder: string[]) => void;
}

interface DraggableItemProps {
  section: SectionConfig;
  isActive: boolean;
  onDragStart: (id: string) => void;
  onDragMove: (id: string, translationY: number) => void;
  onDragEnd: (id: string) => void;
  onLayout: (id: string, height: number) => void;
}

const SPRING_CONFIG = { damping: 20, stiffness: 200 };

function DraggableItem({ section, isActive, onDragStart, onDragMove, onDragEnd, onLayout }: DraggableItemProps) {
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const zIndex = useSharedValue(0);
  const opacity = useSharedValue(1);

  const gesture = Gesture.Pan()
    .activateAfterLongPress(400)
    .onStart(() => {
      'worklet';
      scale.value = withSpring(1.03, SPRING_CONFIG);
      zIndex.value = 100;
      opacity.value = 0.9;
      runOnJS(onDragStart)(section.id);
    })
    .onUpdate((e) => {
      'worklet';
      translateY.value = e.translationY;
      runOnJS(onDragMove)(section.id, e.translationY);
    })
    .onEnd(() => {
      'worklet';
      translateY.value = withSpring(0, SPRING_CONFIG);
      scale.value = withSpring(1, SPRING_CONFIG);
      zIndex.value = withTiming(0);
      opacity.value = withTiming(1);
      runOnJS(onDragEnd)(section.id);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
    zIndex: zIndex.value,
    opacity: opacity.value,
  }));

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    onLayout(section.id, e.nativeEvent.layout.height);
  }, [section.id, onLayout]);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.sectionWrap, animatedStyle]} onLayout={handleLayout}>
        {section.render()}
      </Animated.View>
    </GestureDetector>
  );
}

export default function DraggableSections({ sections, order, onReorder }: DraggableSectionsProps) {
  const [currentOrder, setCurrentOrder] = useState(order);
  const heightsRef = useRef<Record<string, number>>({});

  React.useEffect(() => {
    setCurrentOrder(order);
  }, [order]);

  const handleLayout = useCallback((id: string, height: number) => {
    heightsRef.current[id] = height;
  }, []);

  const handleDragStart = useCallback((_id: string) => {
    // noop — visual feedback handled in animated styles
  }, []);

  const handleDragMove = useCallback((id: string, translationY: number) => {
    setCurrentOrder((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;

      const heights = heightsRef.current;
      let offset = 0;

      if (translationY > 0) {
        // Moving down
        for (let i = idx + 1; i < prev.length; i++) {
          offset += heights[prev[i]] || 0;
          if (translationY > offset - (heights[prev[i]] || 0) / 2) {
            const newOrder = [...prev];
            newOrder.splice(idx, 1);
            newOrder.splice(i, 0, id);
            return newOrder;
          }
        }
      } else {
        // Moving up
        for (let i = idx - 1; i >= 0; i--) {
          offset -= heights[prev[i]] || 0;
          if (translationY < offset + (heights[prev[i]] || 0) / 2) {
            const newOrder = [...prev];
            newOrder.splice(idx, 1);
            newOrder.splice(i, 0, id);
            return newOrder;
          }
        }
      }

      return prev;
    });
  }, []);

  const handleDragEnd = useCallback((_id: string) => {
    setCurrentOrder((prev) => {
      onReorder(prev);
      return prev;
    });
  }, [onReorder]);

  const orderedSections = currentOrder
    .map((id) => sections.find((s) => s.id === id))
    .filter(Boolean) as SectionConfig[];

  return (
    <View>
      {orderedSections.map((section) => (
        <DraggableItem
          key={section.id}
          section={section}
          isActive={false}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onLayout={handleLayout}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    width: '100%',
  },
});
