import React, { useEffect, useRef, useState } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  AppState,
} from "react-native";
import * as Updates from "expo-updates";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { useTheme } from "@theme";

const { height } = Dimensions.get("window");

export default function UpdateApp() {
    const { theme, preference } = useTheme();
  
  const { colors, spacing } = theme;
const P = colors;
  const [visible, setVisible] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isReloading, setIsReloading] = useState(false);

  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const appState = useRef(AppState.currentState);
  const intervalRef = useRef<any>(null);

  /* ================= OPEN SHEET ================= */
  const triggerOpen = () => {
    setVisible(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 9,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  /* ================= UPDATE CHECK ================= */
  const checkForUpdates = async () => {
    if (isChecking || updateReady) return;
    setIsChecking(true);

    try {
      const update = await Updates.checkForUpdateAsync();

      if (update.isAvailable) {
        setUpdateReady(true);
        triggerOpen();
      }
    } catch (e) {
     // console.log("Update check:", e);
    } finally {
      setIsChecking(false);
    }
  };

  /* ================= RELOAD ================= */
  const applyUpdate = async () => {
    if (!updateReady || isReloading) return;
    setIsReloading(true);
    try {
      await Updates.fetchUpdateAsync();
      Updates.reloadAsync();
    } catch {
      setIsReloading(false);
    } finally {
      setIsReloading(false);
    }
  };

  /* ================= LIFECYCLE ================= */
  useEffect(() => {
    checkForUpdates();
    intervalRef.current = setInterval(checkForUpdates, 2000);

    const sub = AppState.addEventListener("change", (next) => {
      if (
        appState.current.match(/inactive|background/) &&
        next === "active"
      ) {
        checkForUpdates();
      }
      appState.current = next;
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
    };
  }, []);

  const closeSheet = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  };

  if (!visible) return null;

  /* ================= UI ================= */
  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[styles.backdrop, { opacity: fadeAnim }]}
      />

      <TouchableOpacity 
        style={styles.dismissArea} 
        activeOpacity={1} 
        onPress={closeSheet}
      />

      <Animated.View
        style={[
          styles.sheet,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.iconBox}>
          <MaterialIcons
            name="arrow-upward"
            size={36}
            color={P.primary}
          />
        </View>

        <Text style={styles.title}>Update Available</Text>
        <Text style={styles.desc}>
         A new update is available for the app. Please install it to enjoy the latest features and improvements.
        </Text>

        <View style={styles.features}>
          <Feature text="Faster performance" color={P.primary} />
          <Feature text="Bug fixes & stability" color={P.primary} />
          <Feature text="Improved user experience" color={P.primary} />
        </View>

        <TouchableOpacity
          onPress={applyUpdate}
          disabled={!updateReady || isReloading}
          style={[
            styles.button,
            {
              backgroundColor: updateReady && !isReloading
                ? P.primary
                : Platform.OS === 'ios' ? "#E5E5EA" : "#E5E5EA",
            },
          ]}
        >
          {isReloading ? (
            <ActivityIndicator color={Platform.OS === 'ios' ? "#FFF" : "#FFF"} />
          ) : (
            <Text style={[
              styles.btnText, 
              { color: updateReady ? "#FFF" : Platform.OS === 'ios' ? "#8E8E93" : "#8E8E93" }
            ]}>
              {updateReady ? "Install Update" : "Downloading..."}
            </Text>
          )}
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
}

/* ================= COMPONENT ================= */
const Feature = ({ text, color }: any) => (
  <View style={styles.feature}>
    <MaterialCommunityIcons name="check" size={18} color={color} />
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  wrapper: { 
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    zIndex: 9999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  dismissArea: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    backgroundColor: Platform.OS === 'ios' ? "#FFFFFF" : "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 30,
    alignItems: "center",
    width: "100%",
  },
  handle: {
    width: 36,
    height: 5,
    backgroundColor: Platform.OS === 'ios' ? "#C6C6C8" : "#C6C6C8",
    borderRadius: 3,
    marginBottom: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontFamily: Platform.OS === 'ios' ? "SF Pro Text" : "System",
    fontWeight: "600",
    textAlign: "center",
    color: "#000000",
    marginBottom: 6,
  },
  desc: {
    marginTop: 4,
    fontSize: 15,
    textAlign: "center",
    color: Platform.OS === 'ios' ? "#3A3A3C" : "#3A3A3C",
    fontFamily: Platform.OS === 'ios' ? "SF Pro Text" : "System",
    fontWeight: "400",
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  features: { 
    width: "100%", 
    marginVertical: 24, 
    gap: 8,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  featureText: { 
    marginLeft: 12, 
    fontSize: 15,
    color: Platform.OS === 'ios' ? "#000000" : "#000000",
    fontFamily: Platform.OS === 'ios' ? "SF Pro Text" : "System",
    fontWeight: "400",
  },
  button: {
    width: "100%",
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  btnText: { 
    fontSize: 17, 
    fontFamily: Platform.OS === 'ios' ? "SF Pro Text" : "System",
    fontWeight: "600",
  },
  laterButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  laterText: {
    fontSize: 16,
    color: Platform.OS === 'ios' ? "#007AFF" : "#007AFF",
    fontFamily: Platform.OS === 'ios' ? "SF Pro Text" : "System",
    fontWeight: "400",
  },
});