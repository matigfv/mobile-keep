import { Image, Modal, View } from "react-native";
import { useTranslation } from "react-i18next";
import { IconButton, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = { image: { uri: string; name: string } | null; onClose: () => void; onShare: () => void };

export function ImageViewer({ image, onClose, onShare }: Props) {
  const { t } = useTranslation();

  return (
    <Modal visible={image !== null} onRequestClose={onClose} animationType="fade">
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <IconButton icon="close" iconColor="#ffffff" accessibilityLabel={t("browser.close")} onPress={onClose} />
          <Text numberOfLines={1} style={{ flex: 1, color: "#ffffff" }}>
            {image?.name}
          </Text>
          <IconButton
            icon="share-variant"
            iconColor="#ffffff"
            accessibilityLabel={t("browser.share", { name: image?.name })}
            onPress={onShare}
          />
        </View>
        {image && (
          <Image
            source={{ uri: image.uri }}
            accessibilityLabel={image.name}
            resizeMode="contain"
            style={{ flex: 1 }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}
