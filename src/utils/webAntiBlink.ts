import { Platform } from 'react-native';

export function injectWebAntiBlink(): void {
    if (Platform.OS !== 'web') return;
    if (typeof document === 'undefined') return;
    const id = 'bingo-web-reset';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
* {
    -webkit-tap-highlight-color: transparent;
    tap-highlight-color: transparent;
    outline: none !important;
    -webkit-user-select: none;
    user-select: none;
    box-sizing: border-box;
}
input, textarea {
    -webkit-user-select: text;
    user-select: text;
}
::-webkit-scrollbar { display: none; }
* { scrollbar-width: none; }
button, [role="button"] {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
`;
    document.head.appendChild(style);
}
