import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";
import { Dialog, Portal, TextInput } from "react-native-paper";

import { SquishButton as Button } from "@/components/squish-button";
import { dialogShape } from "@/theme";

type Props = { title: string; initial: string; onCancel: () => void; onSubmit: (name: string) => void };

export function NameDialog({ title, initial, onCancel, onSubmit }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const valid = name.trim() !== "" && name.trim() !== initial;
  const [keyboard, setKeyboard] = useState(0);

  // The dialog is centered on the whole window; this lifts it to the center of what the keyboard leaves.
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", (e) => setKeyboard(e.endCoordinates.height));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboard(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const submit = () => valid && onSubmit(name.trim());

  return (
    <Portal>
      <Dialog style={[dialogShape, { marginBottom: keyboard }]} visible onDismiss={onCancel}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <TextInput
            mode="outlined"
            autoFocus
            label={t("browser.name")}
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
          />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>{t("browser.cancel")}</Button>
          <Button onPress={submit} disabled={!valid}>
            {t("browser.save")}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
