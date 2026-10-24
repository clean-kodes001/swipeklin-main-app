import React, { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";

// Set global notification handler once


// track processed notifications
const processedNotifications = new Set();

export default function NotificationListener() {
  const notificationListener = useRef(null);
  const responseListener = useRef(null);

  const handlePlay = async () => {
  
  };

  useEffect(() => {
    let isMounted = true;

    // Ask for permission when component mounts
    const requestPermission = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.warn("🚫 Permission not granted for notifications");
      }
    };
    requestPermission();

    //  Foreground notification listener
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        if (!isMounted) return;
        const { title, body } = notification.request.content;
        const notificationId = notification.request.identifier;


        // avoid duplicates
        if (!processedNotifications.has(notificationId)) {
          processedNotifications.add(notificationId);

          // Play custom audio
          handlePlay();

         
        }
      });

    //  Notification response listener (when user taps the notification)
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {

      });

   
  }, []);

  return null;
}
