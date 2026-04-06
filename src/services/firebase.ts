import { Platform } from "react-native";
import type * as FirebasePlatformModule from "./firebase.native";

const firebaseModule: typeof FirebasePlatformModule =
  Platform.OS === "web"
    ? require("./firebase.web")
    : require("./firebase.native");

export const {
  app,
  auth,
  db,
  storage,
  firebaseBootStatus,
  runFirebasePreflightCheck,
} = firebaseModule;
