import { useTranslation } from "react-i18next";
import { Dialog, List, Portal } from "react-native-paper";

import { isFolder, type Node } from "@/api/tree";

type Props = {
  node: Node;
  onDismiss: () => void;
  onShare: () => void;
  onFavorite: () => void;
  onRename: () => void;
  onDelete: () => void;
};

export function ItemActions({ node, onDismiss, onShare, onFavorite, onRename, onDelete }: Props) {
  const { t } = useTranslation();
  const actions = [
    ...(isFolder(node) ? [] : [{ icon: "share-variant", label: t("browser.shareAction"), run: onShare }]),
    {
      icon: node.metadata.favorite ? "star-off" : "star-outline",
      label: t(node.metadata.favorite ? "browser.unfavorite" : "browser.favorite"),
      run: onFavorite,
    },
    { icon: "pencil-outline", label: t("browser.rename"), run: onRename },
    { icon: "trash-can-outline", label: t("browser.delete"), run: onDelete },
  ];

  return (
    <Portal>
      <Dialog visible onDismiss={onDismiss}>
        <Dialog.Title numberOfLines={2}>{node.name}</Dialog.Title>
        <Dialog.Content>
          {actions.map((action) => (
            <List.Item
              key={action.icon}
              title={action.label}
              left={(props) => <List.Icon {...props} icon={action.icon} />}
              onPress={action.run}
            />
          ))}
        </Dialog.Content>
      </Dialog>
    </Portal>
  );
}
