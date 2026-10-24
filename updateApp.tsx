import React, { useEffect, useRef, useState } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
  Platform,
  AppState,
} from "react-native";
import * as Updates from "expo-updates";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors } from "./helpers/colors";

const { height } = Dimensions.get("window");

export default function UpdateApp() { 
  const darkMode =false

  const [visible, setVisible] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  const dismissedUpdateId = useRef<string | null>(null);
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const appState = useRef(AppState.currentState);
  const [hide, setHide] = useState(false);

  const theme = {
    sheet: darkMode ? "#1C1C1E" : "#FFFFFF",
    bg: "rgba(0,0,0,0.5)",
    text: darkMode ? "#FFFFFF" : "#1A1A1A",
    subText: darkMode ? "#8E8E93" : "#6C6C70",
    card: darkMode ? "#2C2C2E" : "#F2F2F7",
    accent: Colors.light.primary,
    border: darkMode ? "#3A3A3C" : "#E5E5EA",
    success: "#34C759",
    warning: "#FF9500",
    danger: "#FF3B30",
    iconBg: darkMode ? "#3A3A3C" : "#E5E5EA",
  };

  // ── Open Modal ──
  const triggerOpen = () => {
    if (hide) return;
    setVisible(true);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 10,
        tension: 35,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // ── Close Modal ──
  const triggerClose = () => {
    setHide(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setIsDownloading(false);
      setDownloadDone(false);
    });
  };

  // ── Check for Updates ──
  const checkForUpdates = async () => {
    try {
      const update = await Updates.checkForUpdateAsync();

      if (update.isAvailable) {
        await Updates.fetchUpdateAsync();

        const newUpdateId = update.manifest?.id;

        if (dismissedUpdateId.current === newUpdateId) return;

        triggerOpen();
      }
    } catch (e) {
  //    console.log("Update check error:", e);
    }
  };

  // ── Dismiss Update ──
  const handleDismiss = async () => {
    triggerClose();

    try {
      const update = await Updates.checkForUpdateAsync();
      dismissedUpdateId.current = update.manifest?.id ?? null;
    } catch {}
  };

  // ── Apply Update ──
  const handleApply = async () => {
    try {
      setIsDownloading(true);

      await Updates.fetchUpdateAsync();
      setDownloadDone(true);

      await Updates.reloadAsync();
    } catch (e) {
    //  console.log("Update apply error:", e);
      setIsDownloading(false);
    }
  };

  // ── Effect ──
  useEffect(() => {
   // triggerOpen()
    checkForUpdates();
    const interval = setInterval(() => {
      checkForUpdates();
    }, 5000);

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
      sub.remove();
      clearInterval(interval);
    };
  }, []);

  if (!visible) return null;

  return (
    <Modal statusBarTranslucent statusBarTranslucent transparent visible animationType="none">
      <View style={styles.wrapper}>
        <Animated.View
          style={[styles.backdrop, { opacity: fadeAnim, backgroundColor: theme.bg }]}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.sheet,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Handle Bar */}
          <View style={[styles.handle, { backgroundColor: darkMode ? "#3A3A3C" : "#D1D5DB" }]} />

         

          {/* Title */}
          <Text style={[styles.title, { color: theme.text }]}>
            {downloadDone ? "Update Ready!" : "New Version Available"}
          </Text>

          {/* Description */}
          <Text style={[styles.desc, { color: theme.subText }]}>
            {downloadDone
              ? "The update has been installed. Restart the app to apply changes."
              : "A new version of the app is available. Update now for the best experience."}
          </Text>

          {/* Update Features List */}
          {!isDownloading && !downloadDone && (
            <View style={styles.listContainer}>
              <UpdateItem
                theme={theme}
                icon="speedometer-outline"
                iconBg="#FF9500"
                title="Performance Boost"
                desc="Faster navigation and smoother animations"
              />
             
              <UpdateItem
                theme={theme}
                icon="bug-outline"
                iconBg="#FF3B30"
                title="Bug Fixes"
                desc="General stability improvements and crash fixes"
              />
            </View>
          )}

          {/* Downloading State */}
          {isDownloading && !downloadDone && (
            <View style={styles.downloadingContainer}>
              <ActivityIndicator size="large" color={theme.accent} />
              <Text style={[styles.downloadingText, { color: theme.subText }]}>
                Installing update...
              </Text>
              <Text style={[styles.downloadingSubtext, { color: theme.subText }]}>
                You can dismiss and continue using the app
              </Text>
            </View>
          )}

          {/* Buttons */}
          <View style={styles.footer}>
            {!downloadDone && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleApply}
                disabled={isDownloading}
                style={[styles.mainButton, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.buttonText}>
                  {isDownloading ? "Updating..." : "Update Now"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={handleDismiss} style={styles.maybeLater}>
              <Text
                style={[
                  styles.maybeText,
                  { color: theme.accent },
                ]}
              >
                {isDownloading ? "Hide & Continue" : "Remind Me Later"}
              </Text>
            </TouchableOpacity>
          </View>

         
        </Animated.View>
      </View>
    </Modal>
  );
}

// ── Update Item Component ──
const UpdateItem = ({ theme, icon, iconBg, title, desc }: any) => (
  <View style={[styles.itemCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
    <View style={[styles.iconBox, { backgroundColor: iconBg + "15" }]}>
      <Ionicons name={icon} size={20} color={iconBg} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.itemTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.itemDesc, { color: theme.subText }]}>{desc}</Text>
    </View>
  </View>
);

// ── Styles ──
const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
    paddingTop: 16,
    alignItems: "center",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 20,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontFamily: "bold",
    letterSpacing: -0.5,
  },
  desc: {
    marginTop: 6,
    fontSize: 15,
    fontFamily: "regular",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  listContainer: {
    width: "100%",
    marginVertical: 20,
    gap: 8,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  itemTitle: {
    fontSize: 14,
    fontFamily: "bold",
    letterSpacing: -0.3,
  },
  itemDesc: {
    fontSize: 12,
    fontFamily: "regular",
    marginTop: 1,
  },
  downloadingContainer: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 32,
    gap: 12,
  },
  downloadingText: {
    fontSize: 16,
    fontFamily: "bold",
  },
  downloadingSubtext: {
    fontSize: 13,
    fontFamily: "regular",
    textAlign: "center",
  },
  footer: {
    width: "100%",
    gap: 6,
    marginTop: 4,
  },
  mainButton: {
    width: "100%",
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "bold",
    letterSpacing: 0.3,
  },
  maybeLater: {
    paddingVertical: 12,
    alignItems: "center",
  },
  maybeText: {
    fontSize: 15,
    fontFamily: "regular",
  },
  versionText: {
    fontSize: 11,
    fontFamily: "regular",
    marginTop: 12,
    opacity: 0.7,
  },
});