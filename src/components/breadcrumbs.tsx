import { useRef } from "react";
import { ScrollView } from "react-native";
import { Button, Icon, useTheme } from "react-native-paper";

type Props = { root: string; names: string[]; onJump: (depth: number) => void };

export function Breadcrumbs({ root, names, onJump }: Props) {
  const theme = useTheme();
  const scroll = useRef<ScrollView>(null);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      onContentSizeChange={() => scroll.current?.scrollToEnd()}
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ alignItems: "center", paddingHorizontal: 8, paddingBottom: 4 }}
    >
      {[root, ...names].map((name, depth) => (
        <Button
          key={`${depth}:${name}`}
          compact
          disabled={depth === names.length}
          onPress={() => onJump(depth)}
          icon={depth === 0 ? undefined : () => <Icon source="chevron-right" size={18} color={theme.colors.outline} />}
        >
          {name}
        </Button>
      ))}
    </ScrollView>
  );
}
