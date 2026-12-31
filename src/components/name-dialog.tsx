import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, Portal, TextInput } from "react-native-paper";

import { SquishButton as Button } from "@/components/squish-button";

type Props = { title: string; initial: string; onCancel: () => void; onSubmit: (name: string) => void };

export function NameDialog({ title, initial, onCancel, onSubmit }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const valid = name.trim() !== "" && name.trim() !== initial;
  const submit = () => valid && onSubmit(name.trim());

  return (
    <Portal>
      <Dialog visible onDismiss={onCancel}>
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
