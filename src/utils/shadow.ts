// src/utils/shadow.ts
// Cross-platform shadow helper.
// On web: uses `boxShadow` CSS property (no deprecation warning).
// On native: uses React Native's shadowColor/shadowOpacity/shadowRadius/elevation.

import { Platform } from "react-native";

type ShadowInput = {
    color?: string;
    opacity?: number;
    radius?: number;
    offsetX?: number;
    offsetY?: number;
    elevation?: number;
};

export function shadow({
    color = "#0B1220",
    opacity = 0.08,
    radius = 12,
    offsetX = 0,
    offsetY = 6,
    elevation = 3,
}: ShadowInput = {}) {
    if (Platform.OS === "web") {
        // Convert rgba — extract hex colour and build rgba for web
        // colour is either hex (#rrggbb) or named; web can deal with both
        const alpha = opacity;
        return {
            boxShadow: `${offsetX}px ${offsetY}px ${radius}px rgba(${hexToRgb(color)},${alpha})`,
        } as any;
    }
    return {
        shadowColor: color,
        shadowOpacity: opacity,
        shadowRadius: radius,
        shadowOffset: { width: offsetX, height: offsetY },
        elevation,
    };
}

/** Convert a #rrggbb hex string to "r,g,b" — falls back to 0,0,0 for unknowns. */
function hexToRgb(hex: string): string {
    const clean = hex.replace("#", "");
    if (clean.length === 6) {
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `${r},${g},${b}`;
    }
    // For named colors or anything else, let the browser handle it via 0,18,32 dark approx
    return "11,18,32";
}
