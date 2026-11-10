// src/components/Home/AddressPicker.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Input } from '../../ui';

interface Props {
  value: string;
  onChange: (v: string) => void;
  /**
   * When true (default), the input remounts + caret jumps to position 0
   * whenever `value` changes from outside (not from the user typing). This
   * forces the native viewport to scroll back to the start of a long
   * address so the user always sees the beginning.
   */
  rewindCaretOnProgrammaticChange?: boolean;
}

const AddressPicker: React.FC<Props> = ({
  value,
  onChange,
  rewindCaretOnProgrammaticChange = true,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();

  const inputRef = useRef<TextInput>(null);

  // True while the next render was triggered by a programmatic (external)
  // value change. Cleared as soon as the user types.
  const programmaticRef = useRef(false);

  // Last value we saw, so we can tell a real external change apart from a
  // parent re-render that passes the same value.
  const lastValueRef = useRef(value);

  // Bumping this remounts the underlying TextInput. A remount is the only
  // reliable way to force a single-line TextInput to scroll its viewport
  // back to the start (setNativeProps({ selection }) alone does not scroll
  // on Android).
  const [inputKey, setInputKey] = useState(0);

  // Detect external value changes.
  useEffect(() => {
    if (value === lastValueRef.current) return;
    lastValueRef.current = value;
    programmaticRef.current = true;
  }, [value]);

  // When the change was external, remount + move the caret.
  useEffect(() => {
    if (!rewindCaretOnProgrammaticChange) return;
    if (!programmaticRef.current) return;
    programmaticRef.current = false;

    setInputKey(k => k + 1);

    // Defer so the fresh native input has laid out with the new value.
    const id = setTimeout(() => {
      const input: any = inputRef.current;
      if (!input) return;
      try {
        input.setNativeProps?.({ selection: { start: 0, end: 0 } });
      } catch {
        /* non-fatal */
      }
    }, 30);
    return () => clearTimeout(id);
  }, [value, rewindCaretOnProgrammaticChange]);

  const handleChangeText = useCallback(
    (text: string) => {
      // Any typing is user-driven — never steal the caret back.
      programmaticRef.current = false;
      lastValueRef.current = text;
      onChange(text);
    },
    [onChange],
  );

  return (
    <Input
      // 🔑 Remount key — forces the native input to scroll back to the start.
      key={`addr-input-${inputKey}`}
      ref={inputRef}
      label={t('home.address_label')}
      placeholder={t('home.address_placeholder')}
      leftIcon="map-pin"
      value={value}
      onChangeText={handleChangeText}
    />
  );
};

export default AddressPicker;